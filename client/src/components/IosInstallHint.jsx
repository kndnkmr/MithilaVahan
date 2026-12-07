// iPhone/iPad Safari has no install prompt, so show a small "Add to Home Screen" tip above the bottom bar.
// Hidden once installed, and for 14 days after the user closes it.
import { useEffect, useState } from 'react';
import { usePwa } from '../context/PwaContext';
import { useLang } from '../services/i18n';
import Icon from '../ui/Icon';
const KEY = 'mv_ios_hint_until';
const isIosSafari = () => {
  const ua = window.navigator.userAgent;
  const ios = /iphone|ipad|ipod/i.test(ua) && !window.MSStream;
  return ios && /safari/i.test(ua) && !/crios|fxios|edgios/i.test(ua);
};
export default function IosInstallHint() {
  const { isInstalled } = usePwa();
  const lang = useLang();
  const [show, setShow] = useState(false);
  useEffect(() => {
    if (isInstalled || !isIosSafari()) return;
    let until = 0;
    try { until = Number(localStorage.getItem(KEY)) || 0; } catch { /* private mode */ }
    if (Date.now() < until) return;
    const t = setTimeout(() => setShow(true), 6000);
    return () => clearTimeout(t);
  }, [isInstalled]);
  if (!show || isInstalled) return null;
  const close = () => {
    setShow(false);
    try { localStorage.setItem(KEY, String(Date.now() + 14 * 864e5)); } catch { /* ignore */ }
  };
  return (
    <div role="note" className="absolute bottom-full inset-x-2 mb-2 rounded-2xl bg-ink-900 text-white shadow-lift px-3.5 py-3 flex items-start gap-3 text-[13px] leading-snug">
      <Icon name="download" className="w-5 h-5 text-brand-300 shrink-0 mt-0.5" />
      <div className="flex-1">
        <div className="font-semibold">{lang === 'hi' ? 'MithilaVahan को ऐप की तरह रखें' : 'Keep MithilaVahan as an app'}</div>
        <div className="text-white/75">
          {lang === 'hi'
            ? 'नीचे Safari का शेयर आइकन ⬆ दबाएँ, फिर "Add to Home Screen"।'
            : 'Tap the Share icon ⬆ in Safari, then "Add to Home Screen".'}
        </div>
      </div>
      <button type="button" onClick={close} aria-label="Close" className="grid place-items-center w-8 h-8 -m-1 rounded-full hover:bg-white/10">
        <Icon name="x" className="w-4 h-4" />
      </button>
    </div>
  );
}
