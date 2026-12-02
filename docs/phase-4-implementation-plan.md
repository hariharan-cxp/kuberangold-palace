# Phase 4 implementation plan: fulfilment and after-sales

Status: **built for local review** (2 December 2026). The owner answered D11–D15 in chat and asked for steps 1–7 to be built end to end, which accepted the defaults P1–P9 in section 2. Everything runs on synthetic data with the local test gateway and the local KuberanGold; section 8 lists what the owner and accountant still need to confirm.

Phase 4 takes a paid order from **Release for packing** (Phase 3 step 6) to the customer's door, and handles what can go wrong afterwards: cancellation, failed delivery, returns and refunds. Palace stays a **prototype**: it uses the local test gateway, staff type in shipping details, and customers see updates in My Orders only. The real payment gateway, SMS and email, and a carrier integration belong to launch readiness (Phase 5).

## 1. Decisions made in chat

| # | Question | Owner's decision |
| --- | --- | --- |
| D11 | When a customer can cancel a paid order | **Free until dispatch.** My Orders shows **Cancel order** until the order is dispatched. The stock goes back and the full amount, delivery fee included, is refunded. After dispatch it can only be returned. |
| D12 | Returns | **Within 7 days of delivery**, with a reason. Staff approve, arrange pickup, inspect, then refund and restock, or write the item off if it's damaged. |
| D13 | Where refunds go | **The original payment method.** Card, UPI and net banking refund through the gateway (the test gateway for now). Wallet payments are credited back to the KuberanGold Wallet. Manual payments are refunded by bank transfer, which staff record with its reference. |
| D14 | Shipping in the prototype | **Staff enter the carrier and tracking.** After a pack checklist, staff dispatch with the carrier, tracking (AWB) number and tracking link. They then mark In transit, Out for delivery, Delivered or Delivery failed. A carrier integration can replace this later. |
| D15 | Real payment gateway | **Last**, in Phase 5. The prototype keeps the local test gateway. |

## 2. Defaults (accepted when building was approved)

| # | Question | Proposal |
| --- | --- | --- |
| P1 | Partial returns | A customer can return **some items** of an order. The refund is those items' price. The delivery fee is refunded only when the whole order is cancelled before dispatch. |
| P2 | Return reasons | Wrong size, Not as described, Damaged on arrival, Changed my mind, Other (with a note). Photos come later. |
| P3 | Who pays return pickup | Palace. There is no return fee in the prototype. |
| P4 | Invoice | A **tax invoice** (KP-INV-000001) is issued when the order is dispatched. It covers the seller's legal name, address and GSTIN from **Staff → Settings** (Admin), the billing address, HSN 7113, and GST 3% shown as CGST + SGST for the same state or IGST otherwise, taken from the order's price snapshot. It's a printable page with **Download** (browser print to PDF). A return issues a **credit note** (KP-CRN). Placeholders locally; the owner's accountant must confirm the format before launch. |
| P5 | Hallmark (HUID) | The pack checklist asks for each piece's 6-character **BIS HUID**, which is printed on the invoice. It is optional in the prototype and can be made required later. |
| P6 | Notifications | Shown on the order timeline and as a **New update** badge in My Orders. SMS and email come in Phase 5. |
| P7 | Delivery attempts | After **Delivery failed**, staff choose **Reattempt** (back to In transit) or **Return to Palace**. A parcel back at Palace is restocked and refunded like a cancellation. |
| P8 | Late shipments | Staff enter an expected delivery date at dispatch. An order not delivered by then is flagged **Delayed** in Staff → Orders. Nothing happens automatically. |
| P9 | Refund failures | A gateway refund that fails stays in **Refunds → Failed** for staff to retry. Each retry uses the same KP-REF idempotency key, so the money can never go out twice. |

## 3. Order lifecycle

Payment status (Phase 3) and fulfilment status are separate. `customer_order.status` keeps its payment values plus `cancelled`. A new `fulfilment_status` starts once the order is released.

```
paid ─ Release for packing ─▶ packing ─ Pack checklist ─▶ packed ─ Dispatch ─▶ dispatched ─▶ in_transit ─▶ out_for_delivery ─▶ delivered
                                │                           │                                    │
                                └──── Cancel (customer or staff, D11) ─────┘                       └─▶ delivery_failed ─▶ in_transit (reattempt)
                                        → status cancelled, stock back, full refund                                    └─▶ returned_to_palace → stock back, full refund
delivered ─ within 7 days (D12) ─▶ return requested ─▶ approved / rejected ─▶ picked up ─▶ received & inspected ─▶ refunded (+ restocked or written off)
```

| Customer sees | Fulfilment status |
| --- | --- |
| Being packed | `packing`, `packed` |
| Dispatched | `dispatched` |
| In transit | `in_transit` |
| Out for delivery | `out_for_delivery` |
| Delivered | `delivered` |
| Delivery attempt failed | `delivery_failed` |
| Returned to us | `returned_to_palace` |
| Cancelled | order `status = cancelled` |

## 4. Screens

### 4.1 Customer: order details (extends Phase 3)

- **Timeline:** Order placed → Payment confirmed → Being packed → Dispatched → In transit → Out for delivery → Delivered, each step with its date. Problem steps are red, with what happens next.
- **Shipment card:** carrier, tracking number with **Copy**, **Track shipment** (the carrier's link, opened in a new tab) and the expected delivery date.
- **Invoice:** a **Download invoice** link once the order is dispatched. Only the order's owner can open it.
- **Cancel order:** shown until dispatch. A reason (optional) and a confirmation that states the refund amount and where it goes. The order then shows Cancelled with the refund's progress.
- **Return items:** shown for 7 days after delivery, with the number of days left. Pick items, give a reason and submit. The return then shows its own steps: Requested → Approved → Picked up → Received → Refunded, or Rejected with the reason.
- **Refund card:** the amount, destination ("To your Visa •••• 1111", "To your KuberanGold Wallet", "By bank transfer") and status, with the reference once paid.

### 4.2 Customer: My Orders

Cards show the fulfilment status chip and a **New update** badge when something changed since the customer last opened the order.

### 4.3 Staff: Orders

New stage filters: **Ready to pack**, **Ready to dispatch**, **In transit**, **Delivery problems** (failed or delayed), **Delivered**, **Cancelled**. The order page gains the permitted next action:

- **Pack checklist** (`orders.fulfil`): confirm each piece matches its SKU and size, enter the HUID for each piece (P5), confirm the hallmark and packaging. Then **Mark packed**.
- **Dispatch** (`orders.fulfil`): carrier, tracking number, tracking link and expected delivery date. Issues the invoice.
- **Delivery updates** (`orders.fulfil`): In transit, Out for delivery, Delivered (with date), Delivery failed (with reason), then Reattempt or Return to Palace.
- **Cancel order** (`orders.cancel`): before dispatch only, with a reason. Same effect as the customer's cancel.
- **Shipment and invoice** sections, plus the refund history.

### 4.4 Staff: Returns (`returns.manage`)

A queue with Requested, Approved, Picked up, Received and Closed tabs. **Approve** or **Reject** (with a reason the customer sees), **Mark picked up**, then **Inspect** each item: **Restock** or **Write off** (with a reason). Inspection issues the credit note and starts the refund.

### 4.5 Staff: Refunds (`refunds.issue`)

A queue with Pending, Failed and Done tabs. It also lists Phase 3 payments flagged **Refund needed** (late or duplicate payments). Gateway and wallet refunds go out automatically when created. **Retry** a failed one. For Manual payments, **Record bank transfer** with its UTR and date.

### 4.6 Staff: Settings and overview

- **Settings** gains **Seller details for invoices** (legal name, address, state, GSTIN, PAN), Admin only, with history.
- The **staff overview** shows counts for Ready to pack, Ready to dispatch, Delivery problems, Returns awaiting action and Refunds failed.

### 4.7 Saved addresses (Phase 3 D5 leftover)

A **Home / Work** label on each saved address, shown in the address picker and on the order.

## 5. Data changes (new Flyway migrations)

| Migration | Contents |
| --- | --- |
| `V19__address_type_seller_details_permissions.sql` | `address_type` (`home` / `work`) on `customer_address`, carried in the order's address snapshot; empty seller-detail settings; the new permissions added to the seeded Accounts and Store / fulfilment roles |
| `V20__fulfilment_and_invoices.sql` | `fulfilment_status`, packing and delivery timestamps, and the customer "New update" timestamps on `customer_order`; HUIDs on `customer_order_line`; `shipment` (KP-SHP-…) and `shipment_event` (status, customer text, staff note, staff, time); `invoice` (KP-INV-…) with a frozen JSON snapshot; stock kinds `cancel_restock` and `return_restock` |
| `V21__refunds_returns_credit_notes.sql` | `refund` (KP-REF-…) and `refund_event`, with a trigger that stops refunds for a payment from exceeding it; `test_gateway_refund` (the local gateway's idempotent record); cancellation fields on `customer_order`; `order_return` (KP-RET-…) with one open return per order, `order_return_line` (restock or write-off); `credit_note` (KP-CRN-…) |

KuberanGold has one more migration (`V43__palace_wallet_refund_credits.sql`) and endpoint: `POST /api/v1/integrations/palace/wallet/credits` with `{paymentReference (the original KP-PAY), refundReference (KP-REF), amount}`. It posts a `PALACE_REFUND_CREDIT` ledger entry, is idempotent per KP-REF, and refuses credits that would exceed the original debit. Its decision record and API contract are updated to match.

## 6. Permissions

| Permission | Admin | Accounts | Store / fulfilment | Customer support |
| --- | --- | --- | --- | --- |
| `orders.fulfil` (pack, dispatch, delivery updates) | ✓ | | ✓ | |
| `orders.cancel` | ✓ | ✓ | ✓ | |
| `returns.manage` | ✓ | ✓ | ✓ | |
| `refunds.issue` | ✓ | ✓ | | |

Customer support keeps view-only access and can see returns and refunds. Every action is recorded on the order history with the staff member.

## 7. Build order and acceptance checks

| Step | Builds | Acceptance checks |
| --- | --- | --- |
| 1 | Home / Work label, seller-details settings, new permissions | The label shows in the picker and on the order. Only Admin edits seller details. The new permissions appear in Roles. |
| 2 | Pack checklist, dispatch, delivery updates, shipment and staff queues | A released order can be packed and dispatched only in order. Each update shows on the customer timeline. A failed delivery can be reattempted or returned. Delayed orders are flagged. |
| 3 | Customer tracking card, invoice page and **New update** badge | The tracking link and expected date show. The invoice totals match the order and the GST split follows the billing state. Another customer gets 404 for the order and the invoice. |
| 4 | Refund engine: test-gateway refunds, KuberanGold Wallet credits (tested against local KuberanGold), bank-transfer refunds, Refunds queue | A refund goes out once even if repeated. A failed refund can be retried. Refunds never exceed the payment. Phase 3 "Refund needed" payments can be refunded. The wallet balance goes back up by the refund. |
| 5 | Cancellation before dispatch (customer and staff) | Cancel is offered until dispatch and refused after it. Stock comes back once. The full amount is refunded to the original method. |
| 6 | Returns within 7 days | Return is offered for 7 days after delivery only. Partial returns refund the chosen items. Restock adds stock and write-off doesn't. A credit note is issued. |
| 7 | Overview counts, end-to-end matrix and docs | The acceptance matrix in the implementation overview passes on synthetic data, except real-gateway rows, which wait for Phase 5. |

All steps run locally with synthetic data. Step 4's wallet credits need the KuberanGold change in section 5, made in the local KuberanGold repository as in Phase 3 step 7.

## 8. As built, and what still needs confirming

All seven steps are built. Checks, run from the repository root with both APIs running:

| Script | Covers |
| --- | --- |
| `scripts/fulfilment-check.mjs .env` | Steps 1–2: Home / Work, seller details (Admin only), permissions, pack checklist with HUIDs, dispatch, invoice GST split, delivery updates, failure and reattempt, New update badge |
| `scripts/after-sales-check.mjs .env` | Steps 3–6: owner-only order and invoice, customer and staff cancellation, gateway refunds with a forced failure and retry, bank-transfer refunds, KuberanGold Wallet credits, late-payment refunds, return to Palace, partial returns with restock, write-off and rejection, the 7-day window |

The browser walk-through (address label, pack and dispatch in Staff → Orders, tracking card, invoice, return request and inspection, cancellation, Refunds, phone layout) passed as well. The Phase 3 checks still pass.

Behaviour worth knowing:

- Refunds go out after the change that caused them is committed. If the gateway or KuberanGold fails, the refund sits in **Refunds → Failed**, the customer sees "Processing", and **Retry** reuses the same KP-REF. Staff can make test-gateway refunds fail from the Refunds page to rehearse this.
- A parcel returned to Palace undelivered is restocked, gets a credit note for the whole invoice and a full refund. A return refunds the items' prices only.
- Delayed means not delivered by the expected date. It only flags the order.

To confirm before launch:

- **Invoice format** with the owner's accountant, including the invoice series, and charging delivery as part of the jewellery supply (HSN 7113, GST 3%) rather than as a separate service.
- **Seller details**: the local values are synthetic and must be replaced in Staff → Settings.
- **Refund wording**: "usually 5–7 working days" for card, UPI and net banking.
- Whether the HUID becomes required at packing.
