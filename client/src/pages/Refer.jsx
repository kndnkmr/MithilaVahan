// Refer & Earn — a user shares their referral code/link; friends who register
// with it credit the referrer. (Rewards are tracked as a count for now; actual
// reward payout is an admin/business decision to layer on later.)

import toast from 'react-hot-toast';
import { useAuth } from '../context/AuthContext';

export default function Refer() {
  const { user } = useAuth();
  const code = user?.referralCode || '';
  const count = user?.referralCount || 0;
  const link = `${window.location.origin}/register?ref=${code}`;

  const shareText = `Use MithilaVahan for cabs, tempos & buses in Darbhanga/Muzaffarpur. Sign up with my code ${code}: ${link}`;

  const copy = async (text, label) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${label} copied`);
    } catch {
      toast.error('Could not copy');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-10">
      <span className="eyebrow">Invite</span>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold mb-2 mt-1">Refer & Earn</h1>
      <p className="text-ink-900/70 mb-6">
        Invite friends and family in Mithilanchal. When they join with your code, it counts
        towards your referrals.
      </p>

      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-500 to-brand-700 text-white p-6 text-center mb-4 shadow-lift">
        <div className="absolute inset-0 pattern-gold opacity-[0.12]" aria-hidden="true" />
        <div className="relative">
        <div className="text-sm text-white/80">Your referral code</div>
        <div className="font-display text-4xl font-extrabold tracking-[0.2em] my-2">{code}</div>
        <button onClick={() => copy(code, 'Code')} className="btn-light !py-1.5 !px-4 text-sm">
          Copy code
        </button>
        </div>
      </div>

      <div className="card p-5 mb-4">
        <div className="text-sm text-gray-500 mb-1">Your invite link</div>
        <div className="text-xs text-gray-600 break-all mb-3">{link}</div>
        <div className="flex flex-wrap gap-2">
          <a
            href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 bg-[#25D366] text-white px-4 py-2 rounded-xl text-sm font-semibold hover:brightness-95 transition"
          >
            Share on WhatsApp
          </a>
          <button onClick={() => copy(link, 'Link')} className="btn-outline !py-2 !px-4 text-sm">
            Copy link
          </button>
        </div>
      </div>

      <div className="bg-leaf-50 border border-leaf-500/25 rounded-2xl p-5 text-center">
        <div className="font-display text-4xl font-extrabold text-leaf-700">{count}</div>
        <div className="text-sm text-gray-600">friends joined with your code</div>
      </div>
    </div>
  );
}
