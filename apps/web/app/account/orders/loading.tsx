/** Skeleton cards while My Orders loads. */
export default function OrdersLoading() {
  return <main className="sf-main sf-width sf-account" aria-busy="true">
    <div className="sf-account-layout">
      <div className="sf-skeleton sf-skeleton--nav" />
      <section className="sf-account-main">
        <h1>My Orders</h1>
        <div className="sf-order-cards">{[0, 1, 2].map((i) => <div key={i} className="sf-skeleton sf-skeleton--card" />)}</div>
        <span className="sf-visually-hidden">Loading your orders</span>
      </section>
    </div>
  </main>;
}
