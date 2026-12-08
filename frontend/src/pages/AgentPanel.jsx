import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

const FLOW = ['booked', 'in-transit', 'out-for-delivery', 'delivered'];

const STATUS_BADGE_MAP = {
  booked: { bg: '#dbeafe', text: '#1d4ed8', border: '#93c5fd' },
  'in-transit': { bg: '#ffedd5', text: '#c2410c', border: '#fdba74' },
  'out-for-delivery': { bg: '#f3e8ff', text: '#7e22ce', border: '#d8b4fe' },
  delivered: { bg: '#dcfce7', text: '#15803d', border: '#86efac' },
  cancelled: { bg: '#f3f4f6', text: '#4b5563', border: '#d1d5db' },
};

const getNextAllowedStatus = (currentStatus) => {
  const idx = FLOW.indexOf(currentStatus);
  if (idx === -1 || idx >= FLOW.length - 1) return null;
  return FLOW[idx + 1];
};

export default function AgentPanel() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();

  const [parcels, setParcels] = useState([]);
  const [hubs, setHubs] = useState([]);
  const [hubCacheStatus, setHubCacheStatus] = useState('');
  const [selectedStatuses, setSelectedStatuses] = useState({});

  const [loading, setLoading] = useState(true);
  const [updatingParcelId, setUpdatingParcelId] = useState('');
  const [togglingHubId, setTogglingHubId] = useState('');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const fetchParcels = useCallback(async () => {
    const res = await fetch(`${API_URL}/api/v1/parcels`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (res.status === 401) {
      logout();
      navigate('/');
      return null;
    }

    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || 'Unable to load parcels');
    }

    const list = json.data || [];
    setParcels(list);

    const defaults = {};
    list.forEach((p) => {
      const next = getNextAllowedStatus(p.status);
      if (next) defaults[p._id] = next;
    });
    setSelectedStatuses(defaults);
    return list;
  }, [token, logout, navigate]);

  const fetchHubs = useCallback(async () => {
    const res = await fetch(`${API_URL}/api/v1/hubs`);
    const cacheHeader = res.headers.get('X-Cache') || '';
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.message || 'Unable to load hubs');
    }
    setHubs(json.data || []);
    setHubCacheStatus(cacheHeader);
  }, []);

  useEffect(() => {
    let active = true;

    const loadAll = async () => {
      try {
        setLoading(true);
        setError('');
        await Promise.all([fetchParcels(), fetchHubs()]);
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load agent dashboard');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    loadAll();
    return () => {
      active = false;
    };
  }, [fetchParcels, fetchHubs]);

  const handleUpdateStatus = async (parcel) => {
    const nextStatus = selectedStatuses[parcel._id];
    const expectedNext = getNextAllowedStatus(parcel.status);

    setError('');
    setSuccessMsg('');

    if (!expectedNext) {
      setError(`Parcel ${parcel.trackingId} is '${parcel.status}' and cannot be progressed further.`);
      return;
    }

    if (!nextStatus || nextStatus !== expectedNext) {
      setError(
        `Invalid transition from '${parcel.status}' to '${nextStatus || 'none'}'. Next allowed status is '${expectedNext}'.`
      );
      return;
    }

    setUpdatingParcelId(parcel._id);
    try {
      const res = await fetch(`${API_URL}/api/v1/parcels/${parcel._id}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: nextStatus }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to update parcel status');
      }

      await fetchParcels();
      setSuccessMsg(`Parcel ${parcel.trackingId} updated to '${nextStatus}'.`);
    } catch (err) {
      setError(err.message || 'Unable to update parcel status');
    } finally {
      setUpdatingParcelId('');
    }
  };

  const handleToggleHub = async (hub) => {
    setError('');
    setSuccessMsg('');
    setTogglingHubId(hub._id);

    try {
      const res = await fetch(`${API_URL}/api/v1/hubs/${hub._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isOperational: !hub.isOperational }),
      });

      if (res.status === 401) {
        logout();
        navigate('/');
        return;
      }

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.message || 'Failed to toggle hub availability');
      }

      await fetchHubs();
      setSuccessMsg(
        `Hub '${hub.name}' marked as ${json.data.isOperational ? 'Operational' : 'Non-Operational'} (cache invalidated).`
      );
    } catch (err) {
      setError(err.message || 'Unable to update hub availability');
    } finally {
      setTogglingHubId('');
    }
  };

  return (
    <section className="page-container">
      <div className="page-header-row">
        <div>
          <h1>Agent Panel</h1>
          <p className="muted">
            Manage parcel delivery progression (booked &rarr; in-transit &rarr; out-for-delivery
            &rarr; delivered) and hub availability.
          </p>
        </div>
        {hubCacheStatus && (
          <span className="cache-pill">
            Hubs Cache: <strong>{hubCacheStatus}</strong>
          </span>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {loading ? (
        <div className="loading-box">Loading agent operations console...</div>
      ) : (
        <div className="agent-sections">
          {/* Parcel Status Management */}
          <div className="card">
            <div className="section-header-row">
              <h2>Parcel Status Management ({parcels.length})</h2>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setError('');
                  fetchParcels().catch((err) => setError(err.message));
                }}
              >
                Refresh Parcels
              </button>
            </div>

            {parcels.length === 0 ? (
              <div className="empty-box">No parcels found in the system.</div>
            ) : (
              <div className="table-responsive">
                <table className="agent-table">
                  <thead>
                    <tr>
                      <th>Parcel ID</th>
                      <th>Sender</th>
                      <th>Receiver</th>
                      <th>Source Hub</th>
                      <th>Destination</th>
                      <th>Current Status</th>
                      <th>Update Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {parcels.map((parcel) => {
                      const badge = STATUS_BADGE_MAP[parcel.status] || STATUS_BADGE_MAP.cancelled;
                      const nextAllowed = getNextAllowedStatus(parcel.status);
                      const isUpdating = updatingParcelId === parcel._id;

                      return (
                        <tr key={parcel._id}>
                          <td>
                            <span className="mono-highlight">{parcel.trackingId}</span>
                            <div className="table-subtext">
                              {parcel.weightKg} kg · {parcel.serviceType}
                            </div>
                          </td>
                          <td>
                            <div>{parcel.senderName || parcel.customerId?.name || 'Customer'}</div>
                            <div className="table-subtext">
                              {parcel.senderPhone || parcel.customerId?.phone || parcel.customerId?.email || ''}
                            </div>
                          </td>
                          <td>
                            <div>{parcel.receiverName || '—'}</div>
                            <div className="table-subtext">{parcel.receiverPhone || ''}</div>
                          </td>
                          <td>
                            <div>{parcel.originHubId?.name || '—'}</div>
                            <div className="table-subtext">{parcel.originHubId?.city || ''}</div>
                          </td>
                          <td>
                            <div>{parcel.destinationHubId?.name || parcel.destinationCity}</div>
                            {parcel.destinationHubId && (
                              <div className="table-subtext">{parcel.destinationCity}</div>
                            )}
                          </td>
                          <td>
                            <span
                              className="status-badge"
                              style={{
                                backgroundColor: badge.bg,
                                color: badge.text,
                                borderColor: badge.border,
                              }}
                            >
                              {parcel.status}
                            </span>
                          </td>
                          <td>
                            {nextAllowed ? (
                              <div className="status-control-group">
                                <select
                                  aria-label={`Next status for ${parcel.trackingId}`}
                                  value={selectedStatuses[parcel._id] || nextAllowed}
                                  onChange={(e) =>
                                    setSelectedStatuses((prev) => ({
                                      ...prev,
                                      [parcel._id]: e.target.value,
                                    }))
                                  }
                                  disabled={isUpdating}
                                >
                                  {FLOW.map((step) => (
                                    <option
                                      key={step}
                                      value={step}
                                      disabled={step !== nextAllowed}
                                    >
                                      {step}
                                      {step === nextAllowed ? ' (Next)' : ''}
                                    </option>
                                  ))}
                                </select>
                                <button
                                  type="button"
                                  className="btn-primary btn-sm"
                                  onClick={() => handleUpdateStatus(parcel)}
                                  disabled={isUpdating}
                                >
                                  {isUpdating ? 'Updating...' : 'Update'}
                                </button>
                              </div>
                            ) : (
                              <span className="muted">
                                {parcel.status === 'delivered' ? 'Completed' : 'Cancelled'}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Hub Availability Management */}
          <div className="card">
            <div className="section-header-row">
              <h2>Hub Availability Management ({hubs.length})</h2>
              <button
                type="button"
                className="btn-outline"
                onClick={() => {
                  setError('');
                  fetchHubs().catch((err) => setError(err.message));
                }}
              >
                Refresh Hubs
              </button>
            </div>

            {hubs.length === 0 ? (
              <div className="empty-box">No hubs configured.</div>
            ) : (
              <div className="hub-grid">
                {hubs.map((hub) => {
                  const isToggling = togglingHubId === hub._id;
                  return (
                    <div key={hub._id} className="hub-item">
                      <div className="hub-item-info">
                        <h3>{hub.name}</h3>
                        <p className="muted">
                          {hub.city} — {hub.pincode}
                        </p>
                      </div>
                      <div className="hub-item-actions">
                        <span
                          className={`status-badge ${
                            hub.isOperational ? 'hub-op-badge' : 'hub-down-badge'
                          }`}
                        >
                          {hub.isOperational ? 'Operational' : 'Non-Operational'}
                        </span>
                        <button
                          type="button"
                          className={hub.isOperational ? 'btn-outline btn-sm' : 'btn-primary btn-sm'}
                          onClick={() => handleToggleHub(hub)}
                          disabled={isToggling}
                        >
                          {isToggling
                            ? 'Saving...'
                            : hub.isOperational
                            ? 'Set Non-Operational'
                            : 'Set Operational'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
