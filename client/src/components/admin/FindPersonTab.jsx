// Admin "Find person": search a rider or driver, see their recent activity, and fix their profile details.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import LoadingBlock from '../LoadingBlock';
const date = (d) => (d ? new Date(d).toLocaleDateString('en-IN') : '');
function Person({ id, onBack, onChanged }) {
  const [d, setD] = useState(null);
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = () => adminAPI.userOverview(id).then((r) => {
    setD(r.data);
    const u = r.data.user;
    setF({ name: u.name || '', city: u.city || '', whatsappNumber: u.whatsappNumber || '', upiId: u.upiId || '', upiNumber: u.upiNumber || '' });
  }).catch(() => { toast.error('Could not load'); onBack(); });
  useEffect(() => { load(); }, [id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!d || !f) return <LoadingBlock />;
  const u = d.user; const isDriver = u.role === 'driver';
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  const save = async (e) => {
    e.preventDefault(); setBusy(true);
    try {
      const payload = isDriver ? f : { name: f.name, city: f.city };
      await adminAPI.editProfile(id, payload);
      toast.success('Profile updated'); await load(); onChanged?.();
    } catch (err) { toast.error(err.response?.data?.message || 'Could not save'); } finally { setBusy(false); }
  };
  return (
    <div className="space-y-3">
      <button onClick={onBack} className="text-sm font-semibold text-brand-700 hover:underline">← Back to results</button>
      <div className="card p-4">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <div className="font-display text-xl font-bold">{u.name} <span className="text-sm font-medium text-ink-900/60 capitalize">· {u.role}{isDriver && u.driverStatus ? ` · ${u.driverStatus}` : ''}</span></div>
            <div className="text-sm text-ink-900/60">{u.phone}{u.email ? ` · ${u.email}` : ''} · joined {date(u.createdAt)}</div>
            <div className="flex gap-2 mt-1.5">
              {u.isSuspended && <span className="text-xs font-semibold bg-red-100 text-red-700 rounded-full px-2 py-0.5">Suspended</span>}
              {u.isDeleted && <span className="text-xs font-semibold bg-ink-900/10 text-ink-900/70 rounded-full px-2 py-0.5">Deleted account</span>}
            </div>
          </div>
          <div className="text-right text-sm text-ink-900/60">
            <div>{d.tripCount} trips</div>
            {d.reliability && (
              <div className="text-xs mt-1">
                Last 30 days: {d.reliability.lateCancels} late cancels{isDriver ? ` · ${d.reliability.dropouts} drop-outs` : ` · ${d.reliability.noShows} no-shows`}
              </div>
            )}
          </div>
        </div>
      </div>
      {!u.isDeleted && u.role !== 'admin' && (
        <form onSubmit={save} className="card p-4 space-y-3">
          <div className="font-semibold">Edit details {isDriver ? '(on the driver\'s behalf)' : ''}</div>
          <div className="grid sm:grid-cols-2 gap-3">
            <label className="block"><span className="block text-xs font-semibold mb-1 text-ink-900/55">Name</span><input className="input" value={f.name} onChange={set('name')} required /></label>
            <label className="block"><span className="block text-xs font-semibold mb-1 text-ink-900/55">City</span><input className="input" value={f.city} onChange={set('city')} /></label>
            {isDriver && (
              <>
                <label className="block"><span className="block text-xs font-semibold mb-1 text-ink-900/55">WhatsApp number</span><input className="input" inputMode="tel" value={f.whatsappNumber} onChange={set('whatsappNumber')} /></label>
                <label className="block"><span className="block text-xs font-semibold mb-1 text-ink-900/55">UPI number</span><input className="input" inputMode="tel" value={f.upiNumber} onChange={set('upiNumber')} /></label>
                <label className="block sm:col-span-2"><span className="block text-xs font-semibold mb-1 text-ink-900/55">UPI ID</span><input className="input" value={f.upiId} onChange={set('upiId')} placeholder="name@bank" /></label>
              </>
            )}
          </div>
          <p className="text-xs text-ink-900/60">The login phone number cannot be changed here.</p>
          <button disabled={busy} className="btn-primary !py-2 !px-4 text-sm">{busy ? 'Saving…' : 'Save'}</button>
        </form>
      )}
      {d.vehicles.length > 0 && (
        <div className="card p-4">
          <div className="font-semibold mb-1.5">Vehicles</div>
          {d.vehicles.map((v) => <div key={v._id} className="text-sm text-ink-900/70 capitalize">{v.type} · {v.model} · {v.registrationNumber} · {v.city} · {v.approvalStatus}{v.isActive === false ? ' · hidden' : ''}</div>)}
        </div>
      )}
      <div className="card p-4">
        <div className="font-semibold mb-1.5">Recent trips</div>
        {d.trips.length === 0 && <div className="text-sm text-ink-900/60">None yet.</div>}
        {d.trips.map((t) => (
          <div key={t._id} className="text-sm py-1.5 border-t first:border-t-0 border-ink-900/[0.07]">
            <span className="font-medium capitalize">{t.mode} · {t.vehicleType}</span> · {t.status} · {date(t.createdAt)}
            <div className="text-ink-900/55">{t.pickup?.address}{t.destination ? ` → ${t.destination}` : t.drop?.address ? ` → ${t.drop.address}` : ''}{t.finalFare || t.estimatedFare ? ` · ₹${t.finalFare || t.estimatedFare}` : ''}</div>
          </div>
        ))}
      </div>
      {(d.enquiries.length > 0 || d.complaints.length > 0) && (
        <div className="card p-4 text-sm">
          {d.enquiries.map((e) => <div key={e._id} className="py-1">Enquiry · <span className="capitalize">{e.type}</span> · {e.status} · {date(e.createdAt)}</div>)}
          {d.complaints.map((c) => <div key={c._id} className="py-1">Complaint · {c.subject} · {c.status} · {date(c.createdAt)}</div>)}
        </div>
      )}
    </div>
  );
}
export default function FindPersonTab() {
  const [q, setQ] = useState('');
  const [users, setUsers] = useState(null);
  const [openId, setOpenId] = useState(null);
  useEffect(() => {
    if (q.trim().length < 2) { setUsers(null); return undefined; }
    const t = setTimeout(() => adminAPI.searchUsers(q.trim()).then((r) => setUsers(r.data.users)).catch(() => setUsers([])), 300);
    return () => clearTimeout(t);
  }, [q]);
  if (openId) return <Person id={openId} onBack={() => setOpenId(null)} onChanged={() => adminAPI.searchUsers(q.trim()).then((r) => setUsers(r.data.users)).catch(() => {})} />;
  return (
    <div className="space-y-3">
      <input className="input" autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Type a name, phone number, email or city" />
      {users === null && <p className="text-sm text-ink-900/60">Type at least 2 characters. You will see their trips, vehicles and enquiries, and can fix their details.</p>}
      {users && users.length === 0 && <p className="text-sm text-ink-900/60">No one found.</p>}
      {users && users.map((u) => (
        <button key={u._id} onClick={() => setOpenId(u._id)} className="card card-hover p-3 w-full text-left flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="font-semibold truncate">{u.name} <span className="text-sm font-normal text-ink-900/60 capitalize">· {u.role}{u.role === 'driver' && u.driverStatus ? ` · ${u.driverStatus}` : ''}</span></div>
            <div className="text-sm text-ink-900/55 truncate">{u.phone}{u.city ? ` · ${u.city}` : ''}</div>
          </div>
          {(u.isSuspended || u.isDeleted) && <span className="shrink-0 text-xs font-semibold bg-red-100 text-red-700 rounded-full px-2 py-0.5">{u.isDeleted ? 'Deleted' : 'Suspended'}</span>}
        </button>
      ))}
    </div>
  );
}
