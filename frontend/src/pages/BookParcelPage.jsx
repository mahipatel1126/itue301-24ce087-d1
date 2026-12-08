import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function BookParcelPage() {
  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);
  const [originHubId, setOriginHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

  const { token, logout } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    let active = true;

    const loadHubs = async () => {
      try {
        setHubsLoading(true);
        const res = await fetch(`${API_URL}/api/v1/hubs`);
        const json = await res.json();
        if (!res.ok) {
          throw new Error(json.message || 'Unable to load hubs');
        }
        if (active) {
          const list = json.data || [];
          setHubs(list);
          const firstOperational = list.find((h) => h.isOperational) || list[0];
          if (firstOperational) {
            setOriginHubId(firstOperational._id);
          }
        }
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load origin hubs');
        }
      } finally {
        if (active) {
          setHubsLoading(false);
        }
      }
    };

    loadHubs();
    return () => {
      active = false;
    };
  }, []);

  // Derived during render rather than stored in separate state
  const numericWeight = parseFloat(weightKg);
  const estimatedCharge =
    Number.isFinite(numericWeight) && numericWeight > 0
      ? Math.round((50 + 20 * numericWeight) * (serviceType === 'express' ? 1.5 : 1))
      : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);
    setSubmitting(true);

    try {
      const res = await fetch(`${API_URL}/api/v1/parcels`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          originHubId,
          destinationCity: destinationCity.trim(),
          weightKg: Number(weightKg),
          serviceType,
        }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.message || 'Failed to book parcel');
      }

      setBookedParcel(data.data);
      setDestinationCity('');
      setWeightKg('1');
      setServiceType('standard');
    } catch (err) {
      setError(err.message || 'Unable to book parcel');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="page-container narrow">
      <div className="page-header">
        <h1>Book a Parcel</h1>
        <p className="muted">Enter shipment details to compute shipping charges and generate a tracking ID.</p>
      </div>

      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}

        {bookedParcel && (
          <div className="alert alert-success">
            <strong>Parcel booked successfully!</strong> Tracking ID:{' '}
            <span className="mono-highlight">{bookedParcel.trackingId}</span> (Charge: ₹
            {bookedParcel.charge})
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack">
          <div className="form-field">
            <label htmlFor="originHub">Origin Hub</label>
            {hubsLoading ? (
              <p className="muted">Loading hubs...</p>
            ) : (
              <select
                id="originHub"
                value={originHubId}
                onChange={(e) => setOriginHubId(e.target.value)}
                required
              >
                <option value="">-- Select an origin hub --</option>
                {hubs.map((hub) => (
                  <option key={hub._id} value={hub._id}>
                    {hub.name} — {hub.city} ({hub.pincode}){' '}
                    {hub.isOperational ? '' : '[Not Operational]'}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="destinationCity">Destination City</label>
            <input
              id="destinationCity"
              type="text"
              value={destinationCity}
              onChange={(e) => setDestinationCity(e.target.value)}
              placeholder="e.g. Mumbai"
              required
            />
          </div>

          <div className="form-row">
            <div className="form-field">
              <label htmlFor="weightKg">Weight (kg)</label>
              <input
                id="weightKg"
                type="number"
                step="0.1"
                min="0.1"
                max="30"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="serviceType">Service Type</label>
              <select
                id="serviceType"
                value={serviceType}
                onChange={(e) => setServiceType(e.target.value)}
              >
                <option value="standard">Standard</option>
                <option value="express">Express (1.5x)</option>
              </select>
            </div>
          </div>

          <div className="estimate-box">
            <span>Estimated charge: ₹{estimatedCharge}</span>
            <small className="muted">
              Formula: ₹50 base + ₹20/kg{serviceType === 'express' ? ' × 1.5 (Express)' : ''}
            </small>
          </div>

          <button type="submit" className="btn-primary" disabled={submitting || hubsLoading}>
            {submitting ? 'Booking Parcel...' : 'Confirm & Book Parcel'}
          </button>
        </form>
      </div>
    </section>
  );
}
