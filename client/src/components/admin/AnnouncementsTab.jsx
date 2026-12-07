// Admin "Announcements" tab — create, pause and delete site-wide banners.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import { ConfirmModal } from '../Modal';
import LoadingBlock from '../LoadingBlock';

const EMPTY = { en: '', hi: '', linkUrl: '', linkEn: '', linkHi: '', severity: 'info', audience: 'all', startsAt: '', endsAt: '' };
const toLocal = (d) => (d ? new Date(d).toISOString().slice(0, 16) : '');

export default function AnnouncementsTab() {
  const [items, setItems] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);
  const [delTarget, setDelTarget] = useState(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const load = () => adminAPI.announcements().then((r) => setItems(r.data.announcements)).catch(() => setItems([]));
  useEffect(() => { load(); }, []);

  const create = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminAPI.createAnnouncement({
        message: { en: form.en, hi: form.hi },
        linkUrl: form.linkUrl,
        linkLabel: { en: form.linkEn, hi: form.linkHi },
        severity: form.severity,
        audience: form.audience,
        startsAt: form.startsAt ? new Date(form.startsAt).toISOString() : null,
        endsAt: form.endsAt ? new Date(form.endsAt).toISOString() : null,
      });
      toast.success('Announcement published');
      setForm(EMPTY);
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };
  const toggle = async (a) => {
    try { await adminAPI.updateAnnouncement(a._id, { active: !a.active }); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };
  const remove = async () => {
    try { await adminAPI.deleteAnnouncement(delTarget._id); toast.success('Deleted'); setDelTarget(null); load(); }
    catch (err) { toast.error(err.response?.data?.message || 'Failed'); }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={create} className="card p-4 space-y-3 max-w-xl">
        <h3 className="font-medium">New announcement</h3>
        <input className="input" placeholder="Message (English)" maxLength={200} value={form.en} onChange={set('en')} required />
        <input className="input" placeholder="संदेश (हिंदी), optional" maxLength={200} value={form.hi} onChange={set('hi')} />
        <div className="grid grid-cols-2 gap-2">
          <input className="input" placeholder="Link, e.g. /fares" value={form.linkUrl} onChange={set('linkUrl')} />
          <div className="grid grid-cols-2 gap-2">
            <input className="input" placeholder="Link text" maxLength={40} value={form.linkEn} onChange={set('linkEn')} />
            <input className="input" placeholder="लिंक टेक्स्ट" maxLength={40} value={form.linkHi} onChange={set('linkHi')} />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <select aria-label="Severity" className="input" value={form.severity} onChange={set('severity')}>
            <option value="info">Info (orange)</option>
            <option value="success">Good news (green)</option>
            <option value="warning">Warning (yellow)</option>
          </select>
          <select aria-label="Who sees it" className="input" value={form.audience} onChange={set('audience')}>
            <option value="all">Everyone</option>
            <option value="guest">Visitors not logged in</option>
            <option value="rider">Riders</option>
            <option value="driver">Drivers</option>
          </select>
        </div>
        <div className="grid grid-cols-2 gap-2 text-xs text-gray-500">
          <label>Starts (optional)<input type="datetime-local" className="input mt-1" value={form.startsAt} onChange={set('startsAt')} /></label>
          <label>Ends (optional)<input type="datetime-local" className="input mt-1" value={form.endsAt} onChange={set('endsAt')} /></label>
        </div>
        <button disabled={saving} className="btn-primary text-sm">{saving ? 'Saving…' : 'Publish'}</button>
      </form>

      {!items ? <LoadingBlock /> : items.length === 0 ? (
        <p className="text-gray-500 text-sm">No announcements yet.</p>
      ) : (
        <div className="space-y-2">
          {items.map((a) => (
            <div key={a._id} className="card p-3 flex items-start gap-3">
              <div className="flex-1 min-w-0">
                <div className="text-sm">{a.message.en}</div>
                {a.message.hi && <div className="text-sm text-gray-500">{a.message.hi}</div>}
                <div className="text-xs text-gray-500 mt-1">
                  {a.audience} · {a.severity}
                  {a.startsAt ? ` · from ${new Date(a.startsAt).toLocaleString('en-IN')}` : ''}
                  {a.endsAt ? ` · until ${new Date(a.endsAt).toLocaleString('en-IN')}` : ''}
                </div>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full shrink-0 ${a.active ? 'bg-green-100 text-green-700' : 'bg-gray-200 text-gray-600'}`}>{a.active ? 'live' : 'paused'}</span>
              <button onClick={() => toggle(a)} className="border text-xs px-2 py-1 rounded shrink-0">{a.active ? 'Pause' : 'Resume'}</button>
              <button onClick={() => setDelTarget(a)} className="border border-red-300 text-red-600 text-xs px-2 py-1 rounded shrink-0">Delete</button>
            </div>
          ))}
        </div>
      )}
      <ConfirmModal
        open={!!delTarget}
        title="Delete this announcement?"
        message="It will disappear for everyone. This can't be undone. To hide it temporarily, use Pause instead."
        confirmText="Delete"
        variant="danger"
        onConfirm={remove}
        onCancel={() => setDelTarget(null)}
      />
    </div>
  );
}
