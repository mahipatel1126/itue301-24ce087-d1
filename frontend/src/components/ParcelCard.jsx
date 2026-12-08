const STATUS_COLOR_MAP = {
  booked: { bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd' },
  'in-transit': { bg: '#ffedd5', text: '#c2410c', border: '#fdba74' },
  'out-for-delivery': { bg: '#f3e8ff', text: '#7e22ce', border: '#d8b4fe' },
  delivered: { bg: '#dcfce7', text: '#15803d', border: '#86efac' },
  cancelled: { bg: '#f3f4f6', text: '#4b5563', border: '#d1d5db' },
};

const TRACKING_STEPS = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const formatDate = (isoDate) => {
  if (!isoDate) return null;
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export default function ParcelCard({
  trackingId,
  destinationCity,
  weightKg,
  serviceType,
  status,
  charge,
  onCancel,
  createdAt,
  originHub,
  destinationHub,
  receiverName,
}) {
  const badgeStyle = STATUS_COLOR_MAP[status] || STATUS_COLOR_MAP.cancelled;
  const currentStepIndex = TRACKING_STEPS.indexOf(status);
  const formattedDate = formatDate(createdAt);

  return (
    <article className="parcel-card">
      <div className="parcel-card-header">
        <div>
          <span className="tracking-label">Tracking ID</span>
          <h3 className="tracking-id">{trackingId}</h3>
          {formattedDate && <span className="booking-date">Booked on {formattedDate}</span>}
        </div>
        <div className="badge-group">
          {serviceType === 'express' && <span className="express-tag">EXPRESS</span>}
          <span
            className="status-badge"
            style={{
              backgroundColor: badgeStyle.bg,
              color: badgeStyle.text,
              borderColor: badgeStyle.border,
            }}
          >
            {status}
          </span>
        </div>
      </div>

      <div className="parcel-details">
        {originHub && (
          <div className="detail-row">
            <span className="detail-label">Source Hub</span>
            <span className="detail-value">{originHub.name}</span>
          </div>
        )}
        <div className="detail-row">
          <span className="detail-label">Destination</span>
          <span className="detail-value">
            {destinationHub ? `${destinationHub.name} (${destinationCity})` : destinationCity}
          </span>
        </div>
        {receiverName && (
          <div className="detail-row">
            <span className="detail-label">Receiver</span>
            <span className="detail-value">{receiverName}</span>
          </div>
        )}
        <div className="detail-row">
          <span className="detail-label">Weight</span>
          <span className="detail-value">{weightKg} kg</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Delivery Type</span>
          <span className="detail-value capitalize">{serviceType}</span>
        </div>
        <div className="detail-row">
          <span className="detail-label">Charge</span>
          <span className="detail-value charge-value">₹{charge}</span>
        </div>
      </div>

      {/* Visual tracking progression bar */}
      {status === 'cancelled' ? (
        <div className="tracking-cancelled-bar">Shipment cancelled before dispatch</div>
      ) : (
        <div className="tracking-stepper" aria-label="Parcel progression">
          {TRACKING_STEPS.map((step, idx) => {
            const isCompleted = currentStepIndex > idx || status === 'delivered';
            const isCurrent = currentStepIndex === idx && status !== 'delivered';
            return (
              <div
                key={step}
                className={`step-node ${isCompleted ? 'completed' : ''} ${isCurrent ? 'current' : ''}`}
              >
                <span className="step-dot" />
                <span className="step-label">{step}</span>
              </div>
            );
          })}
        </div>
      )}

      {status === 'booked' && (
        <div className="parcel-card-actions">
          <button
            type="button"
            className="btn-danger"
            onClick={() => onCancel(trackingId)}
          >
            Cancel
          </button>
        </div>
      )}
    </article>
  );
}
