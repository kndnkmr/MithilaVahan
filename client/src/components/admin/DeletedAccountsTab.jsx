// Admin "Deleted" tab: accounts their owners deleted, still inside the 90-day window. Restore undoes a mistake.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import LoadingBlock from '../LoadingBlock';

export default function DeletedAccountsTab() {
  const [data, setData] = useState(null);
  const load = () => adminAPI.deletedUsers().then((r) => setData(r.data)).catch(() => setData({ users: [], retentionDays: 90 }));
  useEffect(() => { load(); }, []);

  const restore = async (u) => {
    try { await adminAPI.restoreUser(u._id); toast.success(`${u.name} restored`); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  if (!data) return <LoadingBlock />;
  return (
    <div className="space-y-2">
      <p className="text-sm text-ink-900/60 mb-2">
        Accounts deleted by their owners. Their details are removed {data.retentionDays} days after deletion. Restore only if the person asks.
      </p>
      {data.users.length === 0 && <p className="text-sm text-ink-900/60">No deleted accounts right now.</p>}
      {data.users.map((u) => {
        const left = Math.max(0, data.retentionDays - Math.floor((Date.now() - new Date(u.deletedAt).getTime()) / 86400000));
        return (
          <div key={u._id} className="card p-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="font-semibold">{u.name} <span className="text-ink-900/60 text-sm font-normal capitalize">· {u.role}</span></div>
              <div className="text-sm text-ink-900/55">{u.phone} · deleted {new Date(u.deletedAt).toLocaleDateString('en-IN')} · {left} days left</div>
            </div>
            <button onClick={() => restore(u)} className="btn-outline !py-1.5 !px-3 text-sm shrink-0">Restore</button>
          </div>
        );
      })}
    </div>
  );
}
