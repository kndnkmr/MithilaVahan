// AuthLayout — split-panel shell for Login / Register (pattern from Promedicoz).
// Desktop: brand panel with trust points on the left, form on the right.
// Mobile: brand panel hidden, form centered as before. Presentational only.
import { Link } from 'react-router-dom';
import { useLang } from '../services/i18n';
import Logo from './Logo';
import Icon from '../ui/Icon';

const POINTS = [
  { icon: 'shield', en: ['Verified drivers', 'Driver documents are checked by our team before they can accept trips.'],
    hi: ['जाँचे-परखे ड्राइवर', 'ड्राइवर के दस्तावेज़ हमारी टीम जाँचती है, उसके बाद ही वे ट्रिप ले सकते हैं।'] },
  { icon: 'receipt', en: ['Clear per-km fares', 'See the fare before you book. No surprise charges.'],
    hi: ['साफ़ प्रति-किमी किराया', 'बुक करने से पहले किराया देखें। कोई छिपा शुल्क नहीं।'] },
  { icon: 'plane', en: ['Airport, outstation, local', 'Darbhanga, Muzaffarpur, Patna and nearby routes.'],
    hi: ['एयरपोर्ट, आउटस्टेशन, लोकल', 'दरभंगा, मुज़फ़्फ़रपुर, पटना और आसपास के रूट।'] },
  { icon: 'pin', en: ['Live trip sharing', 'Share your trip with family so they can follow along.'],
    hi: ['लाइव ट्रिप शेयरिंग', 'अपनी ट्रिप परिवार से शेयर करें ताकि वे साथ-साथ देख सकें।'] },
];

export default function AuthLayout({ title, subtitle, children }) {
  const lang = useLang();
  return (
    <div className="min-h-[80vh] flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900 text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div className="absolute inset-0 pattern-gold opacity-[0.07]" aria-hidden="true" />
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-brand-500/25 rounded-full blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-20 -left-10 w-72 h-72 bg-brand-500/15 rounded-full blur-3xl" aria-hidden="true" />
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2 text-xl font-bold">
            <span className="bg-white rounded-xl px-3 py-1.5"><Logo size={28} textClass="text-[20px]" /></span>
          </Link>
          <p className="text-brand-100 mt-3 text-sm">
            {lang === 'hi' ? 'मिथिला की अपनी गाड़ी सेवा।' : 'Rides and rentals across Mithila.'}
          </p>
        </div>
        <ul className="relative z-10 space-y-5 my-10">
          {POINTS.map((p) => {
            const [t, d] = lang === 'hi' ? p.hi : p.en;
            return (
              <li key={p.icon} className="flex items-start gap-3">
                <span className="grid place-items-center w-10 h-10 rounded-xl bg-white/10 text-brand-300 shrink-0"><Icon name={p.icon} className="w-5 h-5" /></span>
                <div>
                  <p className="font-display font-bold text-lg leading-snug">{t}</p>
                  <p className="text-brand-100 text-sm leading-snug mt-0.5">{d}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="relative z-10 text-brand-100 text-xs">mithilavahan.in</p>
      </div>
      <div className="flex-1 flex items-center justify-center px-4 py-10">
        <div className="w-full max-w-sm">
          <h1 className="font-display text-3xl font-extrabold">{title}</h1>
          {subtitle && <p className="text-ink-900/55 text-sm mt-1">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
