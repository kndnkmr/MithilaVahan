// Admin "Needs help" tab — trips that look stuck. The list and the reasons come
// from the server (utils/needsHelp.js), so new rules appear here automatically.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import LoadingBlock from '../LoadingBlock';
import TripAdminActions from './TripAdminActions';

const TONE = {
  critical: 'bg-red-100 text-red-700',
  high: 'bg-orange-100 text-orange-700',
  medium: 'bg-yellow-100 text-yellow-700',
};
const digits = (p) => String(p || '').replace(/\D/g, '').slice(-10);
const ago = (ts) => {
  const m = Math.max(0, Math.round((Date.now() - ts) / 60000));
  if (m < 60) return `${m} min`;
  if (m < 60 * 48) return `${Math.round(m / 60)} h`;
  return `${Math.round(m / 1440)} d`;
};

function Person({ role, u }) {
  if (!u) return <div className="text-sm text-gray-500">{role}: none yet</div>;
  const num = digits(u.whatsappNumber || u.phone);
  return (
    <div className="text-sm">
      <span className="text-gray-500">{role}:</span> {u.name}{' '}
      <a href={`tel:${u.phone}`} className="text-brand-600">{u.phone}</a>{' '}
      <a href={`https://wa.me/91${num}`} target="_blank" rel="noreferrer" className="text-green-600">WhatsApp</a>
    </div>
  );
}

export default function NeedsHelpTab({ onCount }) {
  const [items, setItems] = useState(null);

  const load = () => adminAPI.needsHelp()
    .then((r) => { setItems(r.data.items); onCount?.(r.data.count); })
    .catch(() => setItems([]));
  useEffect(() => { load(); const t = setInterval(load, 60000); return () => clearInterval(t); }, []); // eslint-disable-line

  const ack = async (tripId, rule) => {
    try {
      await adminAPI.ackNeedsHelp(tripId, rule);
      toast.success('Marked as handled');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    }
  };

  if (!items) return <LoadingBlock />;
  if (items.length === 0) return <p className="text-gray-500 text-sm">Nothing needs attention. 🎉</p>;

  return (
    <div className="space-y-3">
      {items.map(({ trip, rules, severity, since }) => (
        <div key={trip._id} className={`card p-3 border-l-4 ${severity === 'critical' ? 'border-red-500' : severity === 'high' ? 'border-orange-400' : 'border-yellow-400'}`}>
          <div className="flex flex-wrap gap-1.5 mb-1">
            {rules.map((r) => (
              <span key={r.key} className={`text-xs px-2 py-0.5 rounded-full ${TONE[r.severity]}`}>{r.label.en} · {r.label.hi}</span>
            ))}
            <span className="text-xs text-gray-500 ml-auto">{ago(since)} ago</span>
          </div>
          <div className="font-medium text-sm">
            {trip.pickup?.address}{trip.drop?.address ? ` → ${trip.drop.address}` : trip.destination ? ` → ${trip.destination}` : ''}
          </div>
          <div className="text-xs text-gray-500 mb-2 capitalize">
            {trip.city} · {trip.mode} · {trip.vehicleType} · {trip.status}
            {trip.scheduledAt ? ` · for ${new Date(trip.scheduledAt).toLocaleString('en-IN')}` : ''}
          </div>
          <Person role="Rider" u={trip.rider} />
          <Person role="Driver" u={trip.driver} />
          <div className="mt-2 flex flex-wrap gap-2 items-center">
            <TripAdminActions trip={trip} onChanged={load} />
            {rules.map((r) => (
              <button key={r.key} onClick={() => ack(trip._id, r.key)} className="border text-xs px-3 py-1 rounded"
                title={r.hint.en}>
                Handled: {r.label.en}
              </button>
            ))}
          </div>
          <p className="text-xs text-gray-500 mt-1">{rules.map((r) => r.hint.en).join(' ')}</p>
        </div>
      ))}
    </div>
  );
}
