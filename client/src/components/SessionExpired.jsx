// SessionExpired — "Please log in again. Your work is saved."
// services/api.js fires 'mv:session-expired' when a logged-in request is
// rejected because the login expired (401) or the account was deactivated.
// Instead of a stream of error toasts we show ONE clear banner. "Log in" ends
// the session WITHOUT deleting form drafts and sends the person back to this
// page after logging in, where their booking draft restores itself.

import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../services/i18n';

const AUTH_PAGES = ['/login', '/register', '/forgot-password', '/reset-password'];

export default function SessionExpired() {
  const [info, setInfo] = useState(null);
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const lang = useLang();

  useEffect(() => {
    const onExpired = (e) => setInfo((prev) => prev || { message: e.detail?.message || '', deactivated: !!e.detail?.deactivated });
    window.addEventListener('mv:session-expired', onExpired);
    return () => window.removeEventListener('mv:session-expired', onExpired);
  }, []);

  // Logged out (or back in as someone) → nothing to show.
  useEffect(() => { if (!user) setInfo(null); }, [user]);

  if (!info || AUTH_PAGES.some((p) => location.pathname.startsWith(p))) return null;

  const goLogin = () => {
    const next = `${location.pathname}${location.search}`;
    logout({ keepDrafts: !info.deactivated });
    setInfo(null);
    navigate(info.deactivated ? '/login' : `/login?next=${encodeURIComponent(next)}`, { replace: true });
  };

  const text = info.deactivated
    ? info.message
    : lang === 'hi'
      ? '🔒 कृपया फिर से लॉग इन करें। इस पेज पर आपका भरा हुआ काम सुरक्षित है, लॉग इन के बाद यहीं मिलेगा।'
      : '🔒 Please log in again. Your work on this page is saved and will be right here after you log in.';

  return (
    <div className="fixed inset-x-0 top-0 z-[80] p-3" role="alert">
      <div className="max-w-2xl mx-auto bg-red-50 border border-red-200 rounded-xl shadow-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-sm text-red-900">{text}</p>
        <button
          type="button"
          onClick={goLogin}
          className="px-4 py-2 bg-red-600 text-white rounded-lg text-sm font-semibold hover:bg-red-700 whitespace-nowrap"
        >
          {info.deactivated ? (lang === 'hi' ? 'ठीक है' : 'OK') : (lang === 'hi' ? 'लॉग इन →' : 'Log in →')}
        </button>
      </div>
    </div>
  );
}
