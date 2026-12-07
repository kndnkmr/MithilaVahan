// Credit lines for the Wikimedia Commons photos (their licences ask for the author, licence and a link).
//   <PhotoCredit k="patna" />            one line under a big photo
//   <PhotoCredits keys={['patna', ...]} /> a folded list at the bottom of a page of cards
import { PHOTOS } from '../data/placePhotos';
import { useLang } from '../services/i18n';

// Hindi names of the photographed places (the photographer's name and licence stay as written).
const ALT_HI = {
  darbhanga: 'राज किला, दरभंगा', 'darbhanga-station': 'दरभंगा जंक्शन रेलवे स्टेशन', 'darbhanga-airport': 'दरभंगा एयरपोर्ट (DBR)',
  madhubani: 'मधुबनी रेलवे स्टेशन की दीवारों पर मधुबनी पेंटिंग', muzaffarpur: 'मुज़फ़्फ़रपुर जंक्शन रेलवे स्टेशन', samastipur: 'समस्तीपुर जंक्शन रेलवे स्टेशन',
  sitamarhi: 'पुनौरा धाम, सीतामढ़ी, सीता की जन्मभूमि', saharsa: 'चंडिका स्थान मंदिर, सहरसा के पास', 'bodh-gaya': 'महाबोधि मंदिर, बोधगया',
  vaishali: 'वैशाली में स्तूप और अशोक स्तंभ', rajgir: 'विश्व शांति स्तूप, राजगीर', nalanda: 'नालंदा महाविहार के खंडहर', deoghar: 'बैद्यनाथ मंदिर परिसर, देवघर',
  patna: 'गोलघर, पटना', ranchi: 'हुंडरू फ़ॉल्स, रांची के पास', kolkata: 'हावड़ा ब्रिज, कोलकाता', janakpur: 'जानकी मंदिर, जनकपुर, नेपाल',
  kathmandu: 'बौद्धनाथ स्तूप, काठमांडू', chhath: 'बिहार में घाट पर छठ पूजा', highway: 'मुज़फ़्फ़रपुर–पटना हाईवे (NH 22), बिहार',
};

function Line({ p, hi }) {
  const key = p.src.replace(/^\/places\/|\.webp$/g, '');
  return (
    <>
      {(hi && ALT_HI[key]) || p.alt}: <a href={p.source} target="_blank" rel="noreferrer" className="underline hover:text-brand-700">{p.author || 'Wikimedia Commons'}</a>
      {', '}
      {p.licenseUrl ? <a href={p.licenseUrl} target="_blank" rel="noreferrer" className="underline hover:text-brand-700">{p.license}</a> : p.license}
      {hi ? ', विकिमीडिया कॉमन्स से' : ', via Wikimedia Commons'}
    </>
  );
}

export function PhotoCredit({ k, className = '' }) {
  const hi = useLang() === 'hi';
  const p = PHOTOS[k];
  if (!p) return null;
  return <p className={`text-[11px] text-ink-900/60 mt-1.5 ${className}`}>{hi ? 'फ़ोटो' : 'Photo'}: <Line p={p} hi={hi} /></p>;
}

export function PhotoCredits({ keys, className = '' }) {
  const lang = useLang();
  const list = [...new Set(keys)].map((k) => PHOTOS[k]).filter(Boolean);
  if (!list.length) return null;
  return (
    <details className={`text-xs text-ink-900/60 ${className}`}>
      <summary className="cursor-pointer py-1.5 font-semibold">{lang === 'hi' ? 'फ़ोटो का श्रेय' : 'Photo credits'}</summary>
      <ul className="mt-1 space-y-1">
        {list.map((p) => <li key={p.src}><Line p={p} hi={lang === 'hi'} /></li>)}
      </ul>
    </details>
  );
}
