// Invite friends — a user shares their referral code/link; friends who register
// with it credit the referrer. (Rewards are tracked as a count for now; actual
// reward payout is an admin/business decision to layer on later.)

import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../services/i18n';

export default function Refer() {
  const { user } = useAuth();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const code = user?.referralCode || '';
  const count = user?.referralCount || 0;
  const link = `${window.location.origin}/register?ref=${code}`;

  const shareText = `Use MithilaVahan for cabs, tempos & buses in Darbhanga/Muzaffarpur. Sign up with my code ${code}: ${link}`;

  const copy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} ${L('copied', 'कॉपी हो गया')}`);
    } catch {
      toast.error(L('Could not copy', 'कॉपी नहीं हुआ'));
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <span className="eyebrow">{L('Invite', 'आमंत्रण')}</span>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold mb-2 mt-1">{L('Invite friends', 'दोस्तों को बुलाएँ')}</h1>
      <p className="text-ink-900/70 mb-6">
        {L('Bring a friend, help Mithilanchal travel easier. Share your code and see how many friends joined.', 'किसी दोस्त को बुलाएँ, मिथिलांचल का सफ़र आसान बनाएँ। अपना कोड शेयर करें और देखें कितने दोस्त जुड़े।')}
      </p>

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 text-white p-6 text-center mb-4 shadow-lift">
        <div className="absolute inset-0 pattern-gold opacity-[0.12]" aria-hidden="true" />
        <div className="relative">
        <div className="text-sm text-white/80">{L('Your invite code', 'आपका इनवाइट कोड')}</div>
        <div className="font-display text-4xl font-extrabold tracking-[0.2em] my-2">{code}</div>
        <button onClick={() => copy(code, 'Code')} className="btn-light !py-1.5 !px-4 text-sm">{L('Copy code', 'कोड कॉपी करें')}</button>
        </div>
      </div>

      <div className="card p-5 mb-4">
        <div className="text-sm text-gray-500 mb-1">{L('Your invite link', 'आपका इनवाइट लिंक')}</div>
        <div className="text-xs text-gray-600 break-all mb-3">{link}</div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-[#0F7A41] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:brightness-95 transition"
          >{L('Share on WhatsApp', 'WhatsApp पर शेयर करें')}</a>
          <button onClick={() => copy(link, 'Link')} className="btn-outline !py-2 !px-4 text-sm">{L('Copy link', 'लिंक कॉपी करें')}</button>
        </div>
      </div>

      <div className="bg-leaf-50 border border-leaf-500/25 rounded-2xl p-5 text-center">
        <div className="font-display text-4xl font-extrabold text-leaf-700">{count}</div>
        <div className="text-sm text-gray-600">{L('friends joined with your code', 'दोस्त आपके कोड से जुड़े')}</div>
      </div>
    </div>
  );
}
