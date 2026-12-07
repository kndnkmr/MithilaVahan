// "Get the App" + Share page. Free — install as PWA + share via WhatsApp/social.

import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import SEO from '../components/SEO';
import { useLang } from '../services/i18n';
import { SITE_URL } from '../services/share';

function isStandalone() {
  return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true;
}
function isIOS() {
  return /iphone|ipad|ipod/i.test(window.navigator.userAgent) && !window.MSStream;
}

const SITE = `${SITE_URL}/?utm_source=share&utm_medium=install_page`;
const SHARE_TEXT =
  'MithilaVahan: book a cab or auto with a driver in Darbhanga & Muzaffarpur, no commission. / दरभंगा और मुज़फ़्फ़रपुर में ड्राइवर के साथ कैब या ऑटो बुक करें।';

export default function InstallApp() {
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const [deferred, setDeferred] = useState(null);
  const [installed, setInstalled] = useState(isStandalone());

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault();
      setDeferred(e);
    };
    const onInstalled = () => setInstalled(true);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
    };
  }, []);

  const install = async () => {
    if (deferred) {
      deferred.prompt();
      await deferred.userChoice;
      setDeferred(null);
    } else if (isIOS()) {
      toast(L('On iPhone: tap the Share button, then "Add to Home Screen".', 'iPhone पर: शेयर बटन दबाएँ, फिर "Add to Home Screen"।'), { duration: 6000, icon: '📲' });
    } else {
      toast(L('Open this site in Chrome on your phone, then tap Install.', 'फ़ोन में Chrome पर यह साइट खोलें, फिर Install दबाएँ।'), { duration: 5000 });
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(SITE);
      toast.success(L('Link copied', 'लिंक कॉपी हो गया'));
    } catch {
      toast.error(L('Could not copy', 'कॉपी नहीं हुआ'));
    }
  };

  const copyMessage = async () => {
    try { await navigator.clipboard.writeText(`${SHARE_TEXT} ${SITE}`); toast.success(L('Message copied', 'संदेश कॉपी हो गया')); }
    catch { toast.error(L('Could not copy', 'कॉपी नहीं हुआ')); }
  };
  const nativeShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'MithilaVahan', text: SHARE_TEXT, url: SITE });
      } catch { /* user cancelled */ }
    } else {
      copyLink();
    }
  };

  const enc = encodeURIComponent(`${SHARE_TEXT} ${SITE}`);
  const shareLinks = [
    ['WhatsApp', `https://wa.me/?text=${enc}`, 'bg-green-500'],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(SITE)}`, 'bg-blue-600'],
    ['Telegram', `https://t.me/share/url?url=${encodeURIComponent(SITE)}&text=${encodeURIComponent(SHARE_TEXT)}`, 'bg-sky-500'],
    ['X', `https://twitter.com/intent/tweet?text=${enc}`, 'bg-black'],
    ['Email', `mailto:?subject=${encodeURIComponent('MithilaVahan')}&body=${enc}`, 'bg-gray-500'],
  ];

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <SEO path="/install" />
      <h1 className="text-2xl font-bold mb-2">{L('Get the MithilaVahan app', 'MithilaVahan ऐप पाएँ')}</h1>
      <p className="text-gray-600 mb-6">
        {L('Install it on your phone for one-tap booking, live tracking and trip alerts.', 'एक टैप में बुकिंग, लाइव ट्रैकिंग और ट्रिप अलर्ट के लिए इसे फ़ोन पर इंस्टॉल करें।')}
      </p>

      {/* Install */}
      <div className="bg-white border rounded-xl p-5 mb-6">
        {installed ? (
          <div className="text-green-700 font-medium">✓ {L('App is installed on this device.', 'इस फ़ोन पर ऐप इंस्टॉल है।')}</div>
        ) : (
          <>
            <button onClick={install} className="bg-brand-500 text-white px-6 py-3 rounded-lg font-semibold w-full sm:w-auto">
              📲 {L('Install app', 'ऐप इंस्टॉल करें')}
            </button>
            <div className="mt-4 text-sm text-gray-600 space-y-2">
              <div><b>Android / Chrome:</b> {L('tap "Install app" above (or the ⋮ menu → "Install app").', 'ऊपर "ऐप इंस्टॉल करें" दबाएँ (या ⋮ मेनू → "Install app")।')}</div>
              <div><b>iPhone / Safari:</b> {L('tap the Share icon', 'शेयर आइकन दबाएँ')} <span className="font-mono">⬆️</span>{L(', then "Add to Home Screen".', ', फिर "Add to Home Screen"।')}</div>
            </div>
          </>
        )}
      </div>

      {/* Share */}
      <div className="bg-white border rounded-xl p-5">
        <h2 className="font-semibold mb-3">{L('Share MithilaVahan', 'MithilaVahan शेयर करें')}</h2>
        <div className="flex flex-wrap gap-2 mb-3">
          {shareLinks.map(([label, url, color]) => (
            <a key={label} href={url} target="_blank" rel="noreferrer"
              className={`${color} text-white px-4 py-2 rounded-md text-sm`}>
              {label}
            </a>
          ))}
        </div>
        <div className="flex gap-2">
          <button onClick={nativeShare} className="border px-4 py-2 rounded-md text-sm">{L('More…', 'और…')}</button>
          <button onClick={copyLink} className="border px-4 py-2 rounded-md text-sm">{L('Copy link', 'लिंक कॉपी करें')}</button>
          <button onClick={copyMessage} className="border px-4 py-2 rounded-md text-sm">{L('Copy message', 'संदेश कॉपी करें')}</button>
        </div>
        <p className="text-xs text-gray-400 mt-3 break-all">{SITE}</p>
      </div>
    </div>
  );
}
