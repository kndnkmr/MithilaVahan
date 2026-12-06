// One badge component for every "checked by us" claim.
// Add a kind in KINDS to introduce a new badge; nothing else needs to change.
import { useLang } from '../services/i18n';

const KINDS = {
  driver: { en: 'Verified', hi: 'सत्यापित', title: { en: 'Documents checked by MithilaVahan', hi: 'दस्तावेज़ MithilaVahan ने जाँचे हैं' } },
  vehicle: { en: 'Approved vehicle', hi: 'अप्रूव्ड गाड़ी', title: { en: 'Vehicle papers checked by MithilaVahan', hi: 'गाड़ी के कागज़ MithilaVahan ने जाँचे हैं' } },
};

// tone: 'light' (on white) | 'onDark' (on a coloured header)
export default function VerifiedBadge({ kind = 'driver', tone = 'light', className = '' }) {
  const lang = useLang();
  const k = KINDS[kind] || KINDS.driver;
  const colours = tone === 'onDark' ? 'bg-white/20 text-white' : 'bg-green-50 text-green-700 border border-green-200';
  return (
    <span title={k.title[lang] || k.title.en}
      className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full ${colours} ${className}`}>
      <svg width="12" height="12" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
        <path fillRule="evenodd" d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0L3.3 9.7a1 1 0 1 1 1.4-1.4l3.8 3.8 6.8-6.8a1 1 0 0 1 1.4 0z" clipRule="evenodd" />
      </svg>
      {k[lang] || k.en}
    </span>
  );
}
