package com.kuberangold.palace.payment;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/**
 * KuberanGold's wallet API for Palace. KuberanGold owns the balance, eligibility (active account, verified KYC)
 * and the ledger; Palace asks for a full-amount debit keyed by its KP-PAY reference and records the
 * KuberanGold transaction ID. Off unless PALACE_WALLET_PAYMENTS_ENABLED is true.
 */
@Component
class KuberanGoldWalletClient {
    private static final Duration CONNECT = Duration.ofSeconds(2);
    private static final Duration REQUEST = Duration.ofSeconds(6);
    private final HttpClient http = HttpClient.newBuilder().connectTimeout(CONNECT).build();
    private final boolean enabled;
    private final String base;
    private final String secret;
    private final ObjectMapper json;

    KuberanGoldWalletClient(ObjectMapper json, @Value("${PALACE_WALLET_PAYMENTS_ENABLED:false}") boolean enabled,
            @Value("${PALACE_KUBERANGOLD_WALLET_URL:}") String base, @Value("${PALACE_KUBERANGOLD_LOOKUP_SECRET:}") String secret) {
        this.json = json;
        this.enabled = enabled;
        this.base = base.endsWith("/") ? base.substring(0, base.length() - 1) : base;
        this.secret = secret;
        if (enabled && (base.isBlank() || secret.length() < 32)) {
            throw new IllegalStateException("Wallet payments need PALACE_KUBERANGOLD_WALLET_URL and a PALACE_KUBERANGOLD_LOOKUP_SECRET of at least 32 characters.");
        }
    }

    boolean enabled() {
        return enabled;
    }

    record Balance(String available, boolean eligible, String reason) {}
    record Debit(String transactionId, String amount) {}

    /** KuberanGold refused with a stable code, for example INSUFFICIENT_FUNDS or KYC_NOT_VERIFIED. Nothing was debited. */
    static final class Refused extends RuntimeException {
        final String code;
        Refused(String code) { super(code); this.code = code; }
    }

    /** No answer, or one Palace can't read. The debit may or may not have happened: look it up by reference. */
    static final class Unavailable extends RuntimeException {
        Unavailable(String reason) { super(reason); }
    }

    Balance balance(UUID kuberangoldCustomerId, UUID palaceCustomerId) {
        JsonNode answer = post("/balance", Map.of("customerId", kuberangoldCustomerId.toString(), "palaceCustomerId", palaceCustomerId.toString()));
        return new Balance(answer.path("available").asString("0"), answer.path("eligible").asBoolean(false), answer.path("reason").asString(null));
    }

    Debit debit(UUID kuberangoldCustomerId, UUID palaceCustomerId, String paymentReference, String orderNumber, String amount) {
        JsonNode answer = post("/debits", Map.of("customerId", kuberangoldCustomerId.toString(), "palaceCustomerId", palaceCustomerId.toString(),
            "paymentReference", paymentReference, "orderNumber", orderNumber, "amount", amount));
        return debit(answer);
    }

    Optional<Debit> find(String paymentReference) {
        HttpResponse<String> response = send(HttpRequest.newBuilder(URI.create(base + "/debits/" + URLEncoder.encode(paymentReference, StandardCharsets.UTF_8))).GET());
        if (response.statusCode() == 404) return Optional.empty();
        if (response.statusCode() != 200) throw new Unavailable("http_" + response.statusCode());
        return Optional.of(debit(read(response.body())));
    }

    record Credit(String transactionId, String amount) {}

    /** Refund credit keyed by KP-REF; KuberanGold returns the original credit if it already made it. */
    Credit credit(String paymentReference, String refundReference, String amount) {
        JsonNode answer = post("/credits", Map.of("paymentReference", paymentReference, "refundReference", refundReference, "amount", amount));
        return credit(answer);
    }

    Optional<Credit> findCredit(String refundReference) {
        HttpResponse<String> response = send(HttpRequest.newBuilder(URI.create(base + "/credits/" + URLEncoder.encode(refundReference, StandardCharsets.UTF_8))).GET());
        if (response.statusCode() == 404) return Optional.empty();
        if (response.statusCode() != 200) throw new Unavailable("http_" + response.statusCode());
        return Optional.of(credit(read(response.body())));
    }

    private static Credit credit(JsonNode answer) {
        String id = answer.path("transactionId").asString("");
        if (id.isBlank()) throw new Unavailable("unreadable_response");
        return new Credit(id, answer.path("amount").asString(""));
    }

    private JsonNode post(String path, Map<String, String> body) {
        HttpResponse<String> response = send(HttpRequest.newBuilder(URI.create(base + path)).header("Content-Type", "application/json")
            .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(body))));
        if (response.statusCode() == 200) return read(response.body());
        if (response.statusCode() == 409 || response.statusCode() == 404) {
            throw new Refused(read(response.body()).path("code").asString("REFUSED"));
        }
        throw new Unavailable("http_" + response.statusCode());
    }

    private HttpResponse<String> send(HttpRequest.Builder request) {
        try {
            return http.send(request.timeout(REQUEST).header("Authorization", "Bearer " + secret).build(), HttpResponse.BodyHandlers.ofString());
        } catch (IOException exception) {
            throw new Unavailable("network_error");
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new Unavailable("interrupted");
        }
    }

    private JsonNode read(String body) {
        try {
            return json.readTree(body);
        } catch (RuntimeException exception) {
            throw new Unavailable("unreadable_response");
        }
    }

    private static Debit debit(JsonNode answer) {
        String id = answer.path("transactionId").asString("");
        if (id.isBlank()) throw new Unavailable("unreadable_response");
        return new Debit(id, answer.path("amount").asString(""));
    }
}
