// Credit lines for the Wikimedia Commons photos (their licences ask for the author, licence and a link).
//   <PhotoCredit k="patna" />            one line under a big photo
//   <PhotoCredits keys={['patna', ...]} /> a folded list at the bottom of a page of cards
import { PHOTOS } from '../data/placePhotos';
import { useLang } from '../services/i18n';

function Line({ p }) {
  return (
    <>
      {p.alt}: <a href={p.source} target="_blank" rel="noreferrer" className="underline hover:text-brand-700">{p.author || 'Wikimedia Commons'}</a>
      {', '}
      {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-brand-700">{p.license}</a> : p.license}
      {', via Wikimedia Commons'}
    </>
  );
}

export function PhotoCredit({ k, className = '' }) {
  const p = PHOTOS[k];
  if (!p) return null;
  return <p className={`text-[11px] text-ink-900/60 mt-1.5 ${className}`}>Photo: <Line p={p} /></p>;
}

export function PhotoCredits({ keys, className = '' }) {
  const lang = useLang();
  const list = [...new Set(keys)].map((k) => PHOTOS[k]).filter(Boolean);
  if (!list.length) return null;
  return (
    <details className={`text-xs text-ink-900/60 ${className}`}>
      <summary className="cursor-pointer py-1.5 font-semibold">{lang === 'hi' ? 'फ़ोटो का श्रेय' : 'Photo credits'}</summary>
      <ul className="mt-1 space-y-1">
        {list.map((p) => <li key={p.src}><Line p={p} /></li>)}
      </ul>
    </details>
  );
}
