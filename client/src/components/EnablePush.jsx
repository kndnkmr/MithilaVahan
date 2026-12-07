// A gentle, dismissible prompt asking a logged-in user to enable free phone
// notifications for trip updates (driver assigned, trip started, etc.).
//
// Shows only when:
//   - the user is logged in,
//   - push is supported,
//   - permission is still 'default' (not already granted or blocked),
//   - the user hasn't dismissed it this browser.

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { isPushSupported, pushPermission, subscribeToPush } from '../services/push';
import { useLang } from '../services/i18n';

const DISMISS_KEY = 'mv_push_dismissed';

export default function EnablePush() {
  const lang0 = useLang();
  const L = (en, hi) => (lang0 === 'hi' ? hi : en);
  const { user } = useAuth();
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return setShow(false);
    if (localStorage.getItem(DISMISS_KEY)) return;
    if (!isPushSupported()) return;
    if (pushPermission() !== 'default') return; // granted or blocked → nothing to prompt
    setShow(true);
  }, [user]);

  if (!show) return null;

  const enable = async () => {
    setBusy(true);
    try {
      const res = await subscribeToPush();
      if (res.ok) {
        toast.success(L('Notifications on. You will get trip updates on your phone.', 'नोटिफ़िकेशन चालू। आपको फ़ोन पर ट्रिप अपडेट मिलेंगे।'));
        setShow(false);
      } else if (res.reason === 'denied') {
        toast(L('Notifications blocked. You can allow them again in browser settings.', 'नोटिफ़िकेशन ब्लॉक हैं। ब्राउज़र सेटिंग में फिर से अनुमति दें।'));
        setShow(false);
      } else if (res.reason === 'not-configured' || res.reason === 'no-service-worker') {
        // Push not available in this environment (e.g. dev, or no VAPID keys) — hide quietly.
        setShow(false);
      } else {
        toast.error(L('Could not turn on notifications', 'नोटिफ़िकेशन चालू नहीं हो सके'));
      }
    } catch (_) {
      toast.error(L('Could not turn on notifications', 'नोटिफ़िकेशन चालू नहीं हो सके'));
    } finally {
      setBusy(false);
    }
  };

  const dismiss = () => {
    localStorage.setItem(DISMISS_KEY, '1');
    setShow(false);
  };

  return (
    <div className="bg-brand-50 border-b border-brand-100">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center justify-between gap-3 text-sm">
        <span className="text-brand-800">
          🔔 {L('Get trip updates on your phone, even when the app is closed.', 'ऐप बंद होने पर भी फ़ोन पर ट्रिप अपडेट पाएँ।')}
        </span>
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={enable}
            disabled={busy}
            className="bg-brand-600 text-white px-3 py-1 rounded-md text-xs font-medium disabled:opacity-60"
          >
            {busy ? L('Turning on…', 'चालू हो रहा है…') : L('Turn on', 'चालू करें')}
          </button>
          <button onClick={dismiss} className="text-gray-500 text-xs py-2">{L('Not now', 'अभी नहीं')}</button>
        </div>
      </div>
    </div>
  );
}
