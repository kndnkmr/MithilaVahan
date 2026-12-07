// Admin "Trips" tab: find any trip by rider/driver name or phone, address or trip id, and act on it.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI, cityAPI } from '../../services/api';
import FilterBar from './FilterBar';
import { ConfirmModal } from '../Modal';
import TripAdminActions from './TripAdminActions';
import LoadingBlock from '../LoadingBlock';

const STATUS = {
  requested: 'bg-amber-50 text-amber-800', accepted: 'bg-sky-50 text-sky-800', started: 'bg-violet-50 text-violet-800',
  completed: 'bg-leaf-50 text-leaf-700', cancelled: 'bg-gray-100 text-gray-600',
};
const digits = (p) => String(p || '').replace(/\D/g, '').slice(-10);

function Person({ role, u }) {
  if (!u) return <div className="text-sm text-ink-900/60">{role}: none yet</div>;
  return (
    <div className="text-sm">
      <span className="text-ink-900/60">{role}:</span> {u.name}{' '}
      <a href={`tel:${u.phone}`} className="text-brand-600">{u.phone}</a>{' '}
      <a href={`https://wa.me/91${digits(u.whatsappNumber || u.phone)}`} target="_blank" rel="noreferrer" className="text-leaf-600">WhatsApp</a>
    </div>
  );
}

export default function TripsTab() {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [mode, setMode] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [city, setCity] = useState('');
  const [range, setRange] = useState('');
  const [limit, setLimit] = useState(50);
  const [counts, setCounts] = useState(null);
  const [cities, setCities] = useState([]);
  useEffect(() => { cityAPI.list().then((r) => setCities(r.data.cities)).catch(() => {}); }, []);
  const [trips, setTrips] = useState(null);
  const [sel, setSel] = useState({});
  const [confirm, setConfirm] = useState(false);

  const load = () => adminAPI.searchTrips({
    search: q.trim() || undefined, status: status || undefined, mode: mode || undefined, vehicleType: vehicleType || undefined,
    city: city || undefined, range: range || undefined, limit,
  }).then((r) => { setTrips(r.data.trips); setCounts(r.data.counts); setSel({}); }).catch(() => setTrips([]));
  // Search as the admin types (short delay), and whenever a filter changes.
  useEffect(() => {
    const t = setTimeout(load, 350);
    return () => clearTimeout(t);
  }, [q, status, mode, vehicleType, city, range, limit]); // eslint-disable-line
  // A new filter starts again from the first page.
  const pick = (setter) => (e) => { setter(e.target.value); setLimit(50); };
  const anyFilter = !!(q || status || mode || vehicleType || city || range);
  const clearAll = () => { setQ(''); setStatus(''); setMode(''); setVehicleType(''); setCity(''); setRange(''); setLimit(50); };
  const chips = [
    { key: '', label: 'All', count: counts?.all ?? 0 },
    { key: 'requested', label: 'Needs driver', count: counts?.requested ?? 0 },
    { key: 'accepted', label: 'Accepted', count: counts?.accepted ?? 0 },
    { key: 'started', label: 'Started', count: counts?.started ?? 0 },
    { key: 'completed', label: 'Completed', count: counts?.completed ?? 0 },
    { key: 'cancelled', label: 'Cancelled', count: counts?.cancelled ?? 0 },
  ];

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
      <FilterBar q={q} onQ={(v) => { setQ(v); setLimit(50); }} placeholder="Search name, phone, address or trip id"
        chips={chips} chip={status} onChip={(k) => { setStatus(k); setLimit(50); }} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
        <select className="input" value={mode} onChange={pick(setMode)} aria-label="Trip type">
          <option value="">All trip types</option><option value="trip">In-city</option><option value="outstation">Outstation</option>
          <option value="airport">Airport</option><option value="hire">Hire by day</option>
        </select>
        <select className="input capitalize" value={vehicleType} onChange={pick(setVehicleType)} aria-label="Vehicle">
          <option value="">All vehicles</option>{['car', 'auto', 'tempo', 'bus', 'truck', 'bike'].map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select className="input" value={city} onChange={pick(setCity)} aria-label="City">
          <option value="">All cities</option>{cities.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
        <select className="input" value={range} onChange={pick(setRange)} aria-label="Date">
          <option value="">Any date</option><option value="today">Today</option><option value="7d">Last 7 days</option>
          <option value="30d">Last 30 days</option><option value="90d">Last 90 days</option>
        </select>
      </div>
      {anyFilter && (
        <button type="button" onClick={clearAll} className="text-sm text-brand-700 font-semibold hover:underline mb-3">Clear all filters</button>
      )}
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
          <span className="text-xs text-ink-900/60">Trips with a driver on the road must be cancelled first.</span>
        </div>
      )}
      {!trips ? <LoadingBlock /> : trips.length === 0 ? (
        <p className="text-sm text-ink-900/60">No trips found.</p>
      ) : (
        <div className="space-y-3">
          {trips.map((t) => (
            <div key={t._id} className="card p-3.5">
              <div className="flex items-center justify-between gap-2">
                {!['accepted', 'started'].includes(t.status) && (
                  <input type="checkbox" aria-label="Select trip" className="w-4 h-4 accent-[#e07a2f] shrink-0" checked={!!sel[t._id]}
                    onChange={(e) => setSel((x) => ({ ...x, [t._id]: e.target.checked }))} />
                )}
                <div className="font-semibold capitalize flex-1 min-w-0">{t.vehicleType} · {t.mode} <span className="text-ink-900/60 font-normal normal-case">· {t.city}</span></div>
                <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${STATUS[t.status]}`}><span className="capitalize">{t.status}</span>{t.assignedBy === 'admin' ? ' · assigned by admin' : ''}</span>
              </div>
              <div className="text-sm mt-1">
                {t.pickup?.address}{t.drop?.address ? ` → ${t.drop.address}` : t.destination ? ` → ${t.destination}` : ''}
              </div>
              <div className="text-xs text-ink-900/60 mb-2">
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
      {trips && counts && trips.length < (status ? counts[status] : counts.all) && (
        <div className="text-center mt-4">
          <button onClick={() => setLimit((l) => l + 50)} className="btn-outline !py-2 !px-5 text-sm">
            Show more ({trips.length} of {status ? counts[status] : counts.all})
          </button>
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
