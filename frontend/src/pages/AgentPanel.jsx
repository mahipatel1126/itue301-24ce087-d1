export default function AgentPanel() {
  return (
    <section className="page-container narrow">
      <div className="page-header">
        <h1>Agent Panel</h1>
        <p className="muted">Delivery Agent Operations &amp; Parcel Status Console</p>
      </div>

      <div className="card">
        <h2>Parcel Status Updates</h2>
        <p className="muted">
          Placeholder for parcel status updates. Delivery agents advance parcels forward along the
          permitted workflow:
        </p>
        <div className="flow-steps">
          <span className="flow-pill">booked</span>
          <span>&rarr;</span>
          <span className="flow-pill">in-transit</span>
          <span>&rarr;</span>
          <span className="flow-pill">out-for-delivery</span>
          <span>&rarr;</span>
          <span className="flow-pill">delivered</span>
        </div>
        <p className="muted" style={{ marginTop: '1rem' }}>
          Use <code>PATCH /api/v1/parcels/:id/status</code> or{' '}
          <code>PATCH /api/v1/hubs/:id</code> with an agent token to update parcel progression or
          toggle hub operational availability.
        </p>
      </div>
    </section>
  );
}
