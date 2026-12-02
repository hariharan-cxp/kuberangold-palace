package com.kuberangold.palace.payment;

import com.kuberangold.palace.order.OrderService;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;

/**
 * Pays a Palace order in full from the customer's KuberanGold Wallet. The attempt is recorded first, then
 * KuberanGold is asked to debit it, outside any database transaction so no lock is held across the call.
 * If the answer is lost, the attempt stays pending (keeping the items reserved) and {@link #reconcile()}
 * asks KuberanGold by KP-PAY reference until it knows whether the debit happened.
 */
@Service
public class WalletPaymentService {
    static final String PROVIDER = "kuberangold_wallet";
    private static final Logger LOG = LoggerFactory.getLogger(WalletPaymentService.class);
    private final JdbcTemplate db;
    private final OrderService orders;
    private final PaymentService payments;
    private final KuberanGoldWalletClient wallet;
    private final TransactionTemplate transaction;

    WalletPaymentService(JdbcTemplate db, OrderService orders, PaymentService payments, KuberanGoldWalletClient wallet, TransactionTemplate transaction) {
        this.db = db;
        this.orders = orders;
        this.payments = payments;
        this.wallet = wallet;
        this.transaction = transaction;
    }

    /** What the payment page shows for the wallet. Null when the customer isn't linked or wallet payments are off. */
    public record Option(String available, boolean eligible, String reason) {}

    private record Link(UUID kuberangoldId, boolean eligible) {}

    public Option option(UUID customerId) {
        if (!wallet.enabled()) return null;
        Link link = link(customerId);
        if (link == null) return null;
        try {
            KuberanGoldWalletClient.Balance balance = wallet.balance(link.kuberangoldId(), customerId);
            // KuberanGold's live answer is authoritative; keep the cached flag (used by My Palace) in step with it.
            if (balance.eligible() != link.eligible()) {
                db.update("update palace.customer_link set wallet_eligible = ? where customer_id = ? and status = 'linked'", balance.eligible(), customerId);
            }
            return new Option(balance.available(), balance.eligible(), balance.eligible() ? null : customerMessage(balance.reason()));
        } catch (KuberanGoldWalletClient.Refused refused) {
            return new Option(null, false, customerMessage(refused.code));
        } catch (KuberanGoldWalletClient.Unavailable unavailable) {
            return new Option(null, false, "Your KuberanGold Wallet can't be reached right now. Try again in a few minutes, or choose another method.");
        }
    }

    public PaymentService.StartResult pay(UUID customerId, String orderNumber, String idempotencyKey) {
        if (!wallet.enabled()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "KuberanGold Wallet payments aren't available yet.");
        String key = idempotencyKey == null ? "" : idempotencyKey.strip();
        if (!key.matches("[A-Za-z0-9-]{8,64}")) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Reload the page and try again.");
        // A repeat of a request already made (for example a double click after it succeeded) gets the same attempt back.
        List<String> repeat = db.queryForList("""
            select p.reference from palace.payment p join palace.customer_order o on o.id = p.order_id
            where o.customer_id = ? and upper(o.number) = upper(?) and p.idempotency_key = ?
            """, String.class, customerId, orderNumber, key);
        if (!repeat.isEmpty()) return payments.resultFor(customerId, repeat.getFirst());
        Link link = link(customerId);
        // Eligibility (active account, verified KYC, balance) is KuberanGold's to decide on each debit.
        if (link == null) throw new ResponseStatusException(HttpStatus.CONFLICT, "Your KuberanGold Wallet isn't available for this account.");

        record Started(String reference, String orderNumber, String amount, boolean fresh) {}
        Started started = transaction.execute(status -> {
            OrderService.PayableOrder order = orders.lockForPayment(customerId, orderNumber);
            List<String> existing = db.queryForList("select reference from palace.payment where order_id = ? and idempotency_key = ?", String.class, order.id(), key);
            if (!existing.isEmpty()) return new Started(existing.getFirst(), orderNumber, order.amount().toPlainString(), false);
            db.update("update palace.payment set status = 'cancelled', hold_until = null, updated_at = now() where order_id = ? and status in ('started', 'pending')", order.id());
            String reference;
            try {
                reference = db.queryForObject("""
                    insert into palace.payment (order_id, method, status, amount, provider, idempotency_key, instrument, hold_until)
                    values (?, 'wallet', 'pending', ?, ?, ?, 'Wallet balance', now() + interval '30 minutes') returning reference
                    """, String.class, order.id(), order.amount(), PROVIDER, key);
            } catch (DuplicateKeyException exception) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "A payment is already starting. Reload the page.");
            }
            UUID paymentId = db.queryForObject("select id from palace.payment where reference = ?", UUID.class, reference);
            db.update("insert into palace.payment_event (payment_id, type, detail) values (?, 'started', 'KuberanGold Wallet')", paymentId);
            orders.markAwaitingPayment(order);
            String number = db.queryForObject("select number from palace.customer_order where id = ?", String.class, order.id());
            return new Started(reference, number, order.amount().toPlainString(), true);
        });
        if (started.fresh()) {
            try {
                KuberanGoldWalletClient.Debit debit = wallet.debit(link.kuberangoldId(), customerId, started.reference(), started.orderNumber(), started.amount());
                settled(started.reference(), debit);
            } catch (KuberanGoldWalletClient.Refused refused) {
                payments.applyCallback("kgw-" + started.reference() + "-refused", started.reference(), "failure", customerMessage(refused.code) + " No money was taken.");
            } catch (KuberanGoldWalletClient.Unavailable unavailable) {
                LOG.warn("KuberanGold Wallet debit for {} unanswered ({}); will check again", started.reference(), unavailable.getMessage());
            }
        }
        return payments.resultFor(customerId, started.reference());
    }

    /** Settles wallet attempts whose debit answer was lost. KuberanGold's lookup by KP-PAY reference is authoritative. */
    @Scheduled(fixedDelayString = "${palace.wallet.reconcile-ms:30000}", initialDelay = 15000)
    public void reconcile() {
        if (!wallet.enabled()) return;
        List<String> pending = db.queryForList("""
            select reference from palace.payment where provider = ? and status = 'pending'
                and created_at < now() - interval '1 minute' and created_at > now() - interval '7 days' order by created_at limit 50
            """, String.class, PROVIDER);
        for (String reference : pending) {
            try {
                var found = wallet.find(reference);
                if (found.isPresent()) settled(reference, found.get());
                else payments.applyCallback("kgw-" + reference + "-absent", reference, "failure",
                    "KuberanGold didn't take this payment. No money was taken.");
            } catch (KuberanGoldWalletClient.Unavailable unavailable) {
                LOG.info("KuberanGold Wallet still unreachable for {} ({})", reference, unavailable.getMessage());
                return;
            } catch (RuntimeException exception) {
                LOG.warn("Couldn't settle wallet payment {}", reference, exception);
            }
        }
    }

    private void settled(String reference, KuberanGoldWalletClient.Debit debit) {
        db.update("update palace.payment set provider_reference = ? where reference = ? and provider_reference is null", debit.transactionId(), reference);
        payments.applyCallback("kgw-" + reference + "-debited", reference, "success", "KuberanGold transaction " + debit.transactionId());
    }

    private Link link(UUID customerId) {
        return db.query("""
            select kuberangold_customer_id, coalesce(wallet_eligible, false) from palace.customer_link
            where customer_id = ? and status = 'linked' and kuberangold_customer_id is not null
            """, (rs, i) -> new Link(rs.getObject(1, UUID.class), rs.getBoolean(2)), customerId).stream().findFirst().orElse(null);
    }

    static String customerMessage(String code) {
        return switch (code == null ? "" : code) {
            case "INSUFFICIENT_FUNDS" -> "Your available KuberanGold Wallet balance is less than the order total.";
            case "KYC_NOT_VERIFIED" -> "Complete your KuberanGold KYC to pay with your wallet.";
            case "CUSTOMER_INACTIVE" -> "Your KuberanGold account is inactive.";
            case "NOT_LINKED" -> "Your KuberanGold account isn't linked to Palace yet.";
            default -> "KuberanGold couldn't take this payment.";
        };
    }
}
