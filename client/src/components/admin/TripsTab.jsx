// Admin "Trips" tab: find any trip by rider/driver name or phone, address or trip id, and act on it.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import { ConfirmModal } from '../Modal';
import TripAdminActions from './TripAdminActions';
import LoadingBlock from '../LoadingBlock';

const STATUS = {
  requested: 'bg-amber-50 text-amber-800', accepted: 'bg-sky-50 text-sky-800', started: 'bg-violet-50 text-violet-800',
  completed: 'bg-leaf-50 text-leaf-700', cancelled: 'bg-gray-100 text-gray-600',
};
const digits = (p) => String(p || '').replace(/\D/g, '').slice(-10);

function Person({ role, u }) {
  if (!u) return <div className="text-sm text-ink-900/40">{role}: none yet</div>;
  return (
    <div className="text-sm">
      <span className="text-ink-900/40">{role}:</span> {u.name}{' '}
      <a href={`tel:${u.phone}`} className="text-brand-600">{u.phone}</a>{' '}
      <a href={`https://wa.me/91${digits(u.whatsappNumber || u.phone)}`} target="_blank" rel="noreferrer" className="text-leaf-600">WhatsApp</a>
    </div>
  );
}

export default function TripsTab() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [trips, setTrips] = useState(null);
  const [sel, setSel] = useState({});
  const [confirm, setConfirm] = useState(false);

  const load = () => adminAPI.searchTrips({ search: q.trim() || undefined, status: status || undefined })
    .then((r) => { setTrips(r.data.trips); setSel({}); }).catch(() => setTrips([]));
  // Search as the admin types (short delay), and when the status filter changes.
  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [q, status]); // eslint-disable-line

  const ids = Object.keys(sel).filter((k) => sel[k]);
  const deletable = (trips || []).filter((t) => !['accepted', 'started'].includes(t.status));
  const allOn = deletable.length > 0 && deletable.every((t) => sel[t._id]);
  const del = async () => {
    setConfirm(false);
    try {
      const r = await adminAPI.deleteTrips(ids);
      toast.success(r.data.message, { duration: 7000 });
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete');
    }
  };

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-2 mb-3">
        <input className="input" value={q} onChange={(e) => setQ(e.target.value)}
          placeholder="Search name, phone, address or trip id" />
        <select className="input sm:max-w-[10rem]" value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {Object.keys(STATUS).map((s) => <option key={s} value={s} className="capitalize">{s}</option>)}
        </select>
      </div>
      {trips && deletable.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 mb-3 text-sm">
          <label className="inline-flex items-center gap-2 cursor-pointer font-medium">
            <input type="checkbox" className="w-4 h-4 accent-[#e07a2f]" checked={allOn}
              onChange={(e) => setSel(e.target.checked ? Object.fromEntries(deletable.map((t) => [t._id, true])) : {})} />
            Select all shown ({deletable.length})
          </label>
          {ids.length > 0 && (
            <button onClick={() => setConfirm(true)} className="rounded-xl bg-red-600 text-white text-sm font-semibold px-3.5 py-1.5 hover:bg-red-700 transition">
              Delete {ids.length} selected
            </button>
          )}
          <span className="text-xs text-ink-900/45">Trips with a driver on the road must be cancelled first.</span>
        </div>
      )}
      {!trips ? <LoadingBlock /> : trips.length === 0 ? (
        <p className="text-sm text-ink-900/50">No trips found.</p>
      ) : (
        <div className="space-y-3">
          {trips.map((t) => (
            <div key={t._id} className="card p-3.5">
              <div className="flex items-center justify-between gap-2">
                {!['accepted', 'started'].includes(t.status) && (
                  <input type="checkbox" aria-label="Select trip" className="w-4 h-4 accent-[#e07a2f] shrink-0" checked={!!sel[t._id]}
                    onChange={(e) => setSel((x) => ({ ...x, [t._id]: e.target.checked }))} />
                )}
                <div className="font-semibold capitalize flex-1 min-w-0">{t.vehicleType} · {t.mode} <span className="text-ink-900/40 font-normal normal-case">· {t.city}</span></div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS[t.status]}`}><span className="capitalize">{t.status}</span>{t.assignedBy === 'admin' ? ' · assigned by admin' : ''}</span>
              </div>
              <div className="text-sm mt-1">
                {t.pickup?.address}{t.drop?.address ? ` → ${t.drop.address}` : t.destination ? ` → ${t.destination}` : ''}
              </div>
              <div className="text-xs text-ink-900/45 mb-2">
                {new Date(t.scheduledAt || t.createdAt).toLocaleString('en-IN')}
                {t.status === 'completed' && t.finalFare ? ` · ₹${t.finalFare}` : t.estimatedFare ? ` · est. ₹${t.estimatedFare}` : ''}
                {t.cancellationReason ? ` · ${t.cancellationReason}` : ''}
              </div>
              <Person role="Rider" u={t.rider} />
              <Person role="Driver" u={t.driver} />
              <div className="mt-2 flex flex-wrap gap-2">
                <TripAdminActions trip={t} onChanged={load} />
                {!['accepted', 'started'].includes(t.status) && (
                  <button onClick={() => { setSel({ [t._id]: true }); setConfirm(true); }}
                    className="border border-red-200 text-red-600 text-xs font-semibold px-3 py-1.5 rounded-xl hover:bg-red-50 transition">Delete</button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmModal
        open={confirm}
        title={`Delete ${ids.length} trip${ids.length === 1 ? '' : 's'}?`}
        message="They are removed for good and cannot be undone. This does not notify anyone. Completed trips lose their fare record."
        confirmText="Yes, delete"
        variant="danger"
        onConfirm={del}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
}
