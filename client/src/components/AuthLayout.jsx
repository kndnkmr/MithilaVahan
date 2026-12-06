// AuthLayout — split-panel shell for Login / Register (pattern from Promedicoz).
// Desktop: brand panel with trust points on the left, form on the right.
// Mobile: brand panel hidden, form centered as before. Presentational only.
import { Link } from 'react-router-dom';
import { useLang } from '../services/i18n';
import Logo from './Logo';

const POINTS = [
  { icon: '✅', en: ['Verified drivers', 'Driver documents are checked by our team before they can accept trips.'],
    hi: ['जाँचे-परखे ड्राइवर', 'ड्राइवर के दस्तावेज़ हमारी टीम जाँचती है, उसके बाद ही वे ट्रिप ले सकते हैं।'] },
  { icon: '🧾', en: ['Clear per-km fares', 'See the fare before you book. No surprise charges.'],
    hi: ['साफ़ प्रति-किमी किराया', 'बुक करने से पहले किराया देखें। कोई छिपा शुल्क नहीं।'] },
  { icon: '✈️', en: ['Airport, outstation, local', 'Darbhanga, Muzaffarpur, Patna and nearby routes.'],
    hi: ['एयरपोर्ट, आउटस्टेशन, लोकल', 'दरभंगा, मुज़फ़्फ़रपुर, पटना और आसपास के रूट।'] },
  { icon: '📍', en: ['Live trip sharing', 'Share your trip with family so they can follow along.'],
    hi: ['लाइव ट्रिप शेयरिंग', 'अपनी ट्रिप परिवार से शेयर करें ताकि वे साथ-साथ देख सकें।'] },
];

export default function AuthLayout({ title, subtitle, children }) {
  const lang = useLang();
  return (
    <div className="min-h-[80vh] flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-brand-500 to-brand-700 text-white p-10 xl:p-14 flex-col justify-between relative overflow-hidden">
        <div className="absolute -top-16 -right-16 w-64 h-64 bg-white/10 rounded-full blur-2xl" aria-hidden="true" />
        <div className="absolute -bottom-20 -left-10 w-72 h-72 bg-white/10 rounded-full blur-2xl" aria-hidden="true" />
        <div className="relative z-10">
          <Link to="/" className="inline-flex items-center gap-2 text-xl font-bold">
            <span className="bg-white rounded-xl px-3 py-1.5"><Logo size={26} /></span>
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
                <span className="text-2xl leading-none shrink-0">{p.icon}</span>
                <div>
                  <p className="font-semibold leading-snug">{t}</p>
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
          <h1 className="text-2xl font-bold">{title}</h1>
          {subtitle && <p className="text-gray-500 text-sm mt-1">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}
