import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export default function BookParcelPage() {
  const { customer, token, logout } = useAuth();
  const navigate = useNavigate();

  const [hubs, setHubs] = useState([]);
  const [hubsLoading, setHubsLoading] = useState(true);

  const [senderName, setSenderName] = useState(customer?.name || '');
  const [senderPhone, setSenderPhone] = useState(customer?.phone || '');
  const [receiverName, setReceiverName] = useState('');
  const [receiverPhone, setReceiverPhone] = useState('');

  const [originHubId, setOriginHubId] = useState('');
  const [destinationHubId, setDestinationHubId] = useState('');
  const [destinationCity, setDestinationCity] = useState('');
  const [weightKg, setWeightKg] = useState('1');
  const [serviceType, setServiceType] = useState('standard');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [bookedParcel, setBookedParcel] = useState(null);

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
          const operationalHubs = list.filter((h) => h.isOperational);
          if (operationalHubs.length > 0) {
            setOriginHubId(operationalHubs[0]._id);
            if (operationalHubs.length > 1) {
              setDestinationHubId(operationalHubs[1]._id);
              setDestinationCity(operationalHubs[1].city);
            }
          } else if (list.length > 0) {
            setOriginHubId(list[0]._id);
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

  const handleDestinationHubChange = (hubId) => {
    setDestinationHubId(hubId);
    const matchedHub = hubs.find((h) => h._id === hubId);
    if (matchedHub) {
      setDestinationCity(matchedHub.city);
    }
  };

  const validateForm = () => {
    if (!senderName.trim()) return 'Sender name is required.';
    if (!/^\d{10}$/.test(senderPhone.trim())) return 'Sender phone must be a valid 10-digit number.';
    if (!receiverName.trim()) return 'Receiver name is required.';
    if (!/^\d{10}$/.test(receiverPhone.trim())) return 'Receiver phone must be a valid 10-digit number.';
    if (!originHubId) return 'Please select a source hub.';
    const selectedOrigin = hubs.find((h) => h._id === originHubId);
    if (selectedOrigin && !selectedOrigin.isOperational) {
      return 'Selected source hub is currently not operational. Please choose an operational hub.';
    }
    if (!destinationCity.trim()) return 'Destination city is required.';
    if (!Number.isFinite(numericWeight) || numericWeight < 0.1 || numericWeight > 30) {
      return 'Parcel weight must be between 0.1 kg and 30 kg.';
    }
    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBookedParcel(null);

    const validationError = validateForm();
    if (validationError) {
      setError(validationError);
      return;
    }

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
          destinationHubId: destinationHubId || undefined,
          destinationCity: destinationCity.trim(),
          senderName: senderName.trim(),
          senderPhone: senderPhone.trim(),
          receiverName: receiverName.trim(),
          receiverPhone: receiverPhone.trim(),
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
      setReceiverName('');
      setReceiverPhone('');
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
        <p className="muted">
          Enter sender and receiver details, select hubs, and review live charges before booking.
        </p>
      </div>

      <div className="card">
        {error && <div className="alert alert-error">{error}</div>}

        {bookedParcel && (
          <div className="alert alert-success confirmation-card">
            <strong>Parcel booked successfully!</strong>
            <div className="confirmation-grid">
              <span>
                Tracking ID: <strong className="mono-highlight">{bookedParcel.trackingId}</strong>
              </span>
              <span>Status: {bookedParcel.status}</span>
              <span>Destination: {bookedParcel.destinationCity}</span>
              <span>Final Charge: ₹{bookedParcel.charge}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="form-stack" noValidate>
          <div className="form-section-title">Sender Details</div>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="senderName">Sender Name</label>
              <input
                id="senderName"
                type="text"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
                placeholder="e.g. Mahi Patel"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="senderPhone">Sender Phone</label>
              <input
                id="senderPhone"
                type="tel"
                value={senderPhone}
                onChange={(e) => setSenderPhone(e.target.value)}
                placeholder="10-digit mobile number"
                required
              />
            </div>
          </div>

          <div className="form-section-title">Receiver Details</div>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="receiverName">Receiver Name</label>
              <input
                id="receiverName"
                type="text"
                value={receiverName}
                onChange={(e) => setReceiverName(e.target.value)}
                placeholder="e.g. Aarav Mehta"
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="receiverPhone">Receiver Phone</label>
              <input
                id="receiverPhone"
                type="tel"
                value={receiverPhone}
                onChange={(e) => setReceiverPhone(e.target.value)}
                placeholder="10-digit mobile number"
                required
              />
            </div>
          </div>

          <div className="form-section-title">Route &amp; Package Details</div>
          <div className="form-row">
            <div className="form-field">
              <label htmlFor="originHub">Source Hub</label>
              {hubsLoading ? (
                <p className="muted">Loading hubs...</p>
              ) : (
                <select
                  id="originHub"
                  value={originHubId}
                  onChange={(e) => setOriginHubId(e.target.value)}
                  required
                >
                  <option value="">-- Select source hub --</option>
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
              <label htmlFor="destinationHub">Destination Hub (optional)</label>
              {hubsLoading ? (
                <p className="muted">Loading hubs...</p>
              ) : (
                <select
                  id="destinationHub"
                  value={destinationHubId}
                  onChange={(e) => handleDestinationHubChange(e.target.value)}
                >
                  <option value="">-- Custom destination city --</option>
                  {hubs.map((hub) => (
                    <option key={hub._id} value={hub._id}>
                      {hub.name} — {hub.city} ({hub.pincode})
                    </option>
                  ))}
                </select>
              )}
            </div>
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
              <label htmlFor="serviceType">Delivery Type</label>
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
