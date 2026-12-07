// Account settings: password link and self-service account deletion (90-day retention).
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLang, setLang } from '../services/i18n';
import { ConfirmModal } from '../components/Modal';
import SEO from '../components/SEO';
import Icon from '../ui/Icon';
import { isPushSupported, pushPermission, subscribeToPush, unsubscribeFromPush } from '../services/push';
import ShareButton from '../components/ShareButton';

// App language: saved on this phone and on the account (components/LanguageSync.jsx).
function Language({ L, lang }) {
  const btn = (on) => `flex-1 rounded-xl py-2.5 font-semibold border transition ${on ? 'bg-ink-900 text-white border-ink-900' : 'bg-white text-ink-900/70 border-ink-900/15 hover:border-brand-400'}`;
  return (
    <div className="card p-5 mb-4">
      <div className="font-display text-lg font-bold">{L('Language', 'भाषा')}</div>
      <div className="text-sm text-ink-900/60 mb-3">{L('The whole app shows in this language, on any phone you log in on.', 'पूरा ऐप इसी भाषा में दिखेगा, जिस भी फ़ोन पर आप लॉगिन करें।')}</div>
      <div className="flex gap-2 max-w-xs" role="radiogroup" aria-label={L('Language', 'भाषा')}>
        <button type="button" role="radio" aria-checked={lang === 'hi'} onClick={() => setLang('hi')} className={btn(lang === 'hi')}>हिंदी</button>
        <button type="button" role="radio" aria-checked={lang === 'en'} onClick={() => setLang('en')} className={btn(lang === 'en')}>English</button>
      </div>
    </div>
  );
}
// Phone notifications (trip updates). On or off for this device.
function Notifications({ L }) {
  const [state, setState] = useState('checking'); // checking | unsupported | blocked | off | on
  const [busy, setBusy] = useState(false);
  const refresh = async () => {
    if (!isPushSupported()) return setState('unsupported');
    if (pushPermission() === 'denied') return setState('blocked');
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && (await reg.pushManager.getSubscription());
    setState(pushPermission() === 'granted' && sub ? 'on' : 'off');
  };
  useEffect(() => { refresh(); }, []);
  const turnOn = async () => {
    setBusy(true);
    try {
      const r = await subscribeToPush();
      if (!r.ok) toast.error(r.reason === 'denied' ? L('Notifications are blocked. Allow them in your browser settings.', 'नोटिफ़िकेशन ब्लॉक हैं। ब्राउज़र सेटिंग में अनुमति दें।') : L('Could not turn on notifications here.', 'यहाँ नोटिफ़िकेशन चालू नहीं हो सके।'));
    } finally { setBusy(false); refresh(); }
  };
  const turnOff = async () => { setBusy(true); try { await unsubscribeFromPush(); } finally { setBusy(false); refresh(); } };
  const text = {
    checking: '', unsupported: L('This browser does not support notifications. On iPhone, add the app to your Home Screen first.', 'यह ब्राउज़र नोटिफ़िकेशन सपोर्ट नहीं करता। iPhone पर पहले ऐप को Home Screen में जोड़ें।'),
    blocked: L('Blocked in your browser settings. Allow notifications for this site, then come back.', 'ब्राउज़र सेटिंग में ब्लॉक हैं। इस साइट के लिए अनुमति दें, फिर वापस आएँ।'),
    off: L('Get a ping when a driver accepts, arrives or finishes your trip.', 'ड्राइवर के स्वीकार करने, पहुँचने या ट्रिप पूरी होने पर सूचना पाएँ।'),
    on: L('On for this device.', 'इस डिवाइस पर चालू है।'),
  }[state];
  return (
    <div className="card p-5 mb-5 flex items-center justify-between gap-3">
      <div className="min-w-0">
        <div className="font-display text-lg font-bold">{L('Notifications', 'नोटिफ़िकेशन')}</div>
        <div className="text-sm text-ink-900/55">{text}</div>
      </div>
      {state === 'off' && <button onClick={turnOn} disabled={busy} className="btn-primary !py-2 !px-4 text-sm shrink-0">{L('Turn on', 'चालू करें')}</button>}
      {state === 'on' && <button onClick={turnOff} disabled={busy} className="btn-outline !py-2 !px-4 text-sm shrink-0">{L('Turn off', 'बंद करें')}</button>}
    </div>
  );
}

export default function Account() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const [password, setPassword] = useState('');
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const canDelete = user.role !== 'admin';

  const doDelete = async () => {
    setBusy(true);
    try {
      const res = await authAPI.deleteAccount(password);
      toast.success(res.data.message, { duration: 7000 });
      logout({ keepDrafts: false });
      navigate('/');
    } catch (err) {
      setConfirming(false);
      toast.error(err.response?.data?.message || L('Could not delete the account', 'अकाउंट डिलीट नहीं हो सका'), { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-10">
      <SEO path="/account" title="Account" description="Manage your MithilaVahan account." />
      <span className="eyebrow">{L('Account', 'अकाउंट')}</span>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold mt-1 mb-6">{user.name}</h1>

      <div className="card p-5 mb-5 flex items-center justify-between gap-3">
        <div>
          <div className="font-display text-lg font-bold">{L('Password', 'पासवर्ड')}</div>
          <div className="text-sm text-ink-900/55">{L('Change it any time. This signs out your other devices.', 'कभी भी बदलें। इससे आपके दूसरे डिवाइस साइन-आउट हो जाते हैं।')}</div>
        </div>
        <Link to="/account/password" className="btn-outline !py-2 !px-4 text-sm shrink-0">{L('Change', 'बदलें')}</Link>
      </div>

      <Language L={L} lang={lang} />
      <Notifications L={L} />

      <div className="card p-5 mb-5 flex items-center justify-between gap-3">
        <div>
          <div className="font-display text-lg font-bold">{L('Invite friends', 'दोस्तों को बुलाएँ')}</div>
          <div className="text-sm text-ink-900/55">{L('Share MithilaVahan. Friends who join through your link are counted under Invite friends.', 'MithilaVahan शेयर करें। आपके लिंक से जुड़ने वाले दोस्त "दोस्तों को बुलाएँ" में गिने जाते हैं।')}</div>
        </div>
        <ShareButton app from="account" />
      </div>

      {canDelete && (
        <div className="rounded-2xl border border-red-200 bg-red-50/60 p-5">
          <div className="flex items-center gap-2.5">
            <span className="grid place-items-center w-9 h-9 rounded-xl bg-red-100 text-red-600"><Icon name="alert" className="w-5 h-5" /></span>
            <h2 className="font-display text-xl font-bold text-red-700">{L('Delete my account', 'मेरा अकाउंट डिलीट करें')}</h2>
          </div>
          <ul className="mt-3 text-sm text-ink-900/70 space-y-1.5 list-disc pl-5">
            <li>{L('You are signed out everywhere and can no longer log in.', 'आप हर जगह साइन-आउट हो जाएँगे और लॉगिन नहीं कर पाएँगे।')}</li>
            <li>{L('Your name, phone, email, payment details and documents are removed after 90 days. Until then we can restore the account if you ask.', '90 दिन बाद आपका नाम, फ़ोन, ईमेल, भुगतान विवरण और दस्तावेज़ हटा दिए जाते हैं। तब तक आप कहें तो अकाउंट वापस हो सकता है।')}</li>
            <li>{L('Trip records are kept for safety and operations, without your name.', 'सुरक्षा और संचालन के लिए ट्रिप रिकॉर्ड आपके नाम के बिना रखे जाते हैं।')}</li>
            {user.role === 'driver' && <li>{L('Your vehicles are hidden from riders right away.', 'आपकी गाड़ियाँ यात्रियों से तुरंत छिप जाती हैं।')}</li>}
          </ul>
          <label className="block text-sm font-semibold mt-4 mb-1.5">{L('Enter your password to confirm', 'पुष्टि के लिए पासवर्ड डालें')}</label>
          <input type="password" aria-label={L('Enter your password to confirm', 'पुष्टि के लिए पासवर्ड डालें')} value={password} onChange={(e) => setPassword(e.target.value)} className="input" autoComplete="current-password" />
          <button
            disabled={!password}
            onClick={() => setConfirming(true)}
            className="mt-4 inline-flex items-center justify-center rounded-xl bg-red-600 text-white font-semibold px-5 py-2.5 hover:bg-red-700 active:scale-[0.98] transition disabled:opacity-50"
          >
            {L('Delete my account', 'मेरा अकाउंट डिलीट करें')}
          </button>
        </div>
      )}

      <ConfirmModal
        open={confirming}
        title={L('Delete your account?', 'अकाउंट डिलीट करें?')}
        message={L('You will be signed out now and your details are removed after 90 days.', 'आप अभी साइन-आउट हो जाएँगे और आपकी जानकारी 90 दिन बाद हटा दी जाएगी।')}
        confirmText={busy ? '…' : L('Yes, delete', 'हाँ, डिलीट करें')}
        cancelText={L('Keep my account', 'अकाउंट रखें')}
        variant="danger"
        onConfirm={doDelete}
        onCancel={() => setConfirming(false)}
      />
    </div>
  );
}
