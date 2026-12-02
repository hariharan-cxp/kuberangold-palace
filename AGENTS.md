# Palace repository instructions

Read docs/implementation-plan.md before starting work. Implement the approved phase and keep project decisions there.

Palace owns its customer profiles, staff accounts, roles, catalog, orders, and fulfillment. KuberanGold owns the KuberanGold Wallet and its ledger. Use an authenticated integration to connect linked customers and wallet payments.

Keep customer and staff authentication separate. Keep secrets, customer documents, and real order data out of the repository.
