// Admin "Tidy" tab: clean up old data, with a preview first. Nothing changes until you confirm.
//   1. Old requests and stuck trips, and old enquiries (rules in server/utils/tidyOld.js)
//   2. Test data: accounts, trips, vehicles and enquiries that look like test records
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import { ConfirmModal } from '../Modal';
import LoadingBlock from '../LoadingBlock';

const ago = (ms) => {
  const d = Math.round((Date.now() - ms) / 86400000);
  return d <= 0 ? 'today' : `${d} day${d === 1 ? '' : 's'} ago`;
};

function OldData({ onDone }) {
  const [groups, setGroups] = useState(null);
  const [picked, setPicked] = useState({});
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => adminAPI.tidyPreview().then((r) => {
    setGroups(r.data.groups);
    setPicked(Object.fromEntries(r.data.groups.map((g) => [g.key, true])));
  }).catch(() => setGroups([]));
  useEffect(() => { load(); }, []);

  const keys = Object.keys(picked).filter((k) => picked[k]);
  const total = (groups || []).filter((g) => picked[g.key]).reduce((a, g) => a + g.count, 0);

  const apply = async () => {
    setConfirm(false);
    setBusy(true);
    try {
      const r = await adminAPI.tidyApply(keys);
      toast.success(r.data.message);
      await load();
      onDone?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not tidy');
    } finally {
      setBusy(false);
    }
  };

  if (!groups) return <LoadingBlock className="py-8" />;
  return (
    <section className="card p-5">
      <h3 className="font-display text-xl font-bold">Old requests and enquiries</h3>
      <p className="text-sm text-ink-900/60 mt-0.5">Items nobody closed. Riders are not told about old ones. Tick what to clean, then confirm.</p>
      {groups.length === 0 ? (
        <p className="text-sm text-leaf-700 mt-4">Nothing old is left open. 🎉</p>
      ) : (
        <>
          <div className="mt-4 space-y-3">
            {groups.map((g) => (
              <label key={g.key} className="block rounded-xl border border-ink-900/10 p-3 cursor-pointer hover:border-brand-300">
                <div className="flex items-start gap-3">
                  <input type="checkbox" className="mt-1 w-4 h-4 accent-[#e07a2f]" checked={!!picked[g.key]} onChange={(e) => setPicked((p) => ({ ...p, [g.key]: e.target.checked }))} />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold">{g.count} · {g.label}</div>
                    <ul className="text-xs text-ink-900/55 mt-1.5 space-y-0.5">
                      {g.sample.map((s) => (
                        <li key={s.id} className="truncate">{s.who ? `${s.who}: ` : ''}{s.text} <span className="text-ink-900/35">({ago(s.when)})</span></li>
                      ))}
                      {g.count > g.sample.length && <li className="text-ink-900/35">and {g.count - g.sample.length} more</li>}
                    </ul>
                  </div>
                </div>
              </label>
            ))}
          </div>
          <button disabled={!total || busy} onClick={() => setConfirm(true)} className="btn-primary mt-4 !py-2 text-sm">
            {busy ? 'Tidying…' : `Tidy ${total} item${total === 1 ? '' : 's'}`}
          </button>
        </>
      )}
      <ConfirmModal
        open={confirm}
        title={`Tidy ${total} item${total === 1 ? '' : 's'}?`}
        message="Old requests and trips are cancelled with a reason, old open enquiries are closed, and closed enquiries older than 90 days are deleted. Riders are not notified."
        confirmText="Yes, tidy up"
        onConfirm={apply}
        onCancel={() => setConfirm(false)}
      />
    </section>
  );
}

function TestData({ onDone }) {
  const [data, setData] = useState(null);
  const [picked, setPicked] = useState({});
  const [withEnq, setWithEnq] = useState(true);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = () => adminAPI.testData().then((r) => {
    setData(r.data);
    setPicked(Object.fromEntries(r.data.users.map((u) => [u._id, true])));
  }).catch(() => setData({ users: [], enquiries: [], tripCount: 0, vehicleCount: 0 }));
  useEffect(() => { load(); }, []);

  const ids = Object.keys(picked).filter((k) => picked[k]);
  const clean = async () => {
    setConfirm(false);
    setBusy(true);
    try {
      const r = await adminAPI.testDataClean({ userIds: ids, includeEnquiries: withEnq });
      toast.success(r.data.message, { duration: 8000 });
      await load();
      onDone?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not clean');
    } finally {
      setBusy(false);
    }
  };

  if (!data) return <LoadingBlock className="py-8" />;
  const nothing = data.users.length === 0 && data.enquiries.length === 0;
  return (
    <section className="card p-5">
      <h3 className="font-display text-xl font-bold">Test data</h3>
      <p className="text-sm text-ink-900/60 mt-0.5">Accounts named "test" or using the test phone numbers, with their trips, vehicles and complaints. Real people are never listed here. Admins are never removed.</p>
      {nothing ? (
        <p className="text-sm text-leaf-700 mt-4">No test data found. 🎉</p>
      ) : (
        <>
          <div className="mt-4 space-y-2">
            {data.users.map((u) => (
              <label key={u._id} className="flex items-center gap-3 rounded-xl border border-ink-900/10 p-2.5 cursor-pointer hover:border-brand-300">
                <input type="checkbox" className="w-4 h-4 accent-[#e07a2f]" checked={!!picked[u._id]} onChange={(e) => setPicked((p) => ({ ...p, [u._id]: e.target.checked }))} />
                <span className="font-medium">{u.name}</span>
                <span className="text-xs text-ink-900/45">{u.phone} · {u.role}{u.isDeleted ? ' · deleted' : ''}</span>
              </label>
            ))}
            {data.enquiries.length > 0 && (
              <label className="flex items-center gap-3 rounded-xl border border-ink-900/10 p-2.5 cursor-pointer hover:border-brand-300">
                <input type="checkbox" className="w-4 h-4 accent-[#e07a2f]" checked={withEnq} onChange={(e) => setWithEnq(e.target.checked)} />
                <span className="font-medium">{data.enquiries.length} test enquiry{data.enquiries.length === 1 ? '' : 'ies'}</span>
                <span className="text-xs text-ink-900/45">{data.enquiries.map((e) => e.name).slice(0, 3).join(', ')}</span>
              </label>
            )}
          </div>
          <p className="text-xs text-ink-900/45 mt-2">These accounts own {data.tripCount} trip(s) and {data.vehicleCount} vehicle(s) in total.</p>
          <button disabled={busy || (ids.length === 0 && !(withEnq && data.enquiries.length))} onClick={() => setConfirm(true)}
            className="mt-3 inline-flex items-center rounded-xl bg-red-600 text-white text-sm font-semibold px-4 py-2 hover:bg-red-700 active:scale-[0.98] transition disabled:opacity-50">
            {busy ? 'Removing…' : 'Remove selected test data'}
          </button>
        </>
      )}
      <ConfirmModal
        open={confirm}
        title="Remove this test data?"
        message="The selected accounts are wiped at once (no 90-day wait). Trips booked by test riders and the test accounts' vehicles and complaints are deleted. This cannot be undone."
        confirmText="Yes, remove"
        variant="danger"
        onConfirm={clean}
        onCancel={() => setConfirm(false)}
      />
    </section>
  );
}

export default function TidyTab({ onChanged }) {
  return (
    <div className="space-y-5 max-w-3xl">
      <OldData onDone={onChanged} />
      <TestData onDone={onChanged} />
    </div>
  );
}
