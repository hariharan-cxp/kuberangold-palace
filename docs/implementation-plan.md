# Palace implementation plan

## Project boundaries

- Palace owns its storefront, customer profiles, orders, catalog, shipping rates, payments, and order fulfillment.
- A Palace-only signup creates a Palace account. These customers pay using the payment gateway.
- Existing Kuberangold customers can sign in with Kuberangold. Palace creates a linked profile and can prefill authorized customer details for checkout.
- Linked customers can use the same INR wallet they see in Kuberangold. Kuberangold owns the balance and ledger. Palace stores the order payment reference.
- Palace staff use their own login, accounts, roles, and permissions.

## Build sequence

1. Scaffold Palace as an independent repository.
2. Set up the web and API applications, Palace database, theme, and separate customer and staff sign-in.
3. Bring over the approved catalog, cart, PIN-based shipping, checkout, payment review, and fulfillment workflows.
4. Confirm the payment gateway integration and implement linked customer sign-in and wallet payment. Verify ownership and idempotency so a retried request cannot debit the wallet twice.
5. Test both customer paths and staff operations. Plan the cutover for new jewellery orders and preserve historical Kuberangold order and ledger records.

## Open decisions

Confirm the gateway integration, customer details permitted for prefilling, wallet debit timing, refund handling, and treatment of open orders before cutover.

## Foundation status

The local foundation includes the Palace storefront shell, separate sign-in routes, Spring Boot health checks, and an independent PostgreSQL database managed by Flyway. Authentication and commerce behavior are pending implementation.

The Palace React homepage preview and its pending route decisions are recorded in [the homepage refactor plan](homepage-react-refactor-plan.md).
