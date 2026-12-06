// Site-wide announcement strip, managed from Admin > Announcements.
// Shows the newest live announcement that matches the viewer's role. Dismissal
// is remembered per announcement id, so a new announcement shows again.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useBi } from '../services/i18n';

const TONE = {
  info: 'bg-brand-50 text-brand-700 border-brand-100',
  success: 'bg-green-50 text-green-800 border-green-200',
  warning: 'bg-yellow-50 text-yellow-800 border-yellow-200',
};
const KEY = 'mv_ann_dismissed';
const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch { return []; } };

export default function AnnouncementBanner() {
  const { user } = useAuth();
  const B = useBi();
  const [items, setItems] = useState([]);
  const [dismissed, setDismissed] = useState(read);

  useEffect(() => {
    api.get('/announcements').then((r) => setItems(r.data.announcements || [])).catch(() => {});
  }, []);

  const audience = user ? user.role : 'guest';
  const a = items.find((x) => !dismissed.includes(x._id) && (x.audience === 'all' || x.audience === audience));
  if (!a) return null;

  const close = () => {
    const next = [...dismissed, a._id].slice(-30);
    setDismissed(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* ignore */ }
  };
  const label = B({ en: a.linkLabel?.en, hi: a.linkLabel?.hi }) || 'Learn more';
  const link = !a.linkUrl ? null : a.linkUrl.startsWith('/')
    ? <Link to={a.linkUrl} className="underline font-medium ml-2">{label}</Link>
    : <a href={a.linkUrl} target="_blank" rel="noreferrer" className="underline font-medium ml-2">{label}</a>;

  return (
    <div role="status" className={`border-b text-sm px-4 py-2 flex items-center justify-center gap-3 ${TONE[a.severity] || TONE.info}`}>
      <span className="text-center">{B(a.message)}{link}</span>
      <button onClick={close} aria-label="Dismiss" className="shrink-0 opacity-60 hover:opacity-100 text-lg leading-none">×</button>
    </div>
  );
}
