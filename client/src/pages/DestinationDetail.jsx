// Per-destination SEO page: /destinations/:slug
// Local content + fare guide + book button + FAQ, targeting searches like
// "Darbhanga to Patna taxi".

import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDestination, DESTINATIONS } from '../data/destinations';
import SEO from '../components/SEO';
import PageHero from '../ui/PageHero';
import ShareButton from '../components/ShareButton';
import { useLang } from '../services/i18n';
import { DEST_HI } from '../data/destinationsHi';
import { PHOTOS } from '../data/placePhotos';
import { PhotoCredit } from '../components/PhotoCredit';

// Indicative per-km by class — kept in sync with /fares (Fares.jsx RATES).
const CLASSES = [
  ['Hatchback', 10],
  ['Sedan', 11],
  ['SUV', 14],
];

export default function DestinationDetail() {
  const { slug } = useParams();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const { user } = useAuth();
  const navigate = useNavigate();
  const dest = getDestination(slug);

  if (!dest) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-gray-500">
        {L('Destination not found.', 'जगह नहीं मिली।')} <Link to="/destinations" className="text-brand-600">{L('See all destinations', 'सभी जगहें देखें')}</Link>
      </div>
    );
  }

  const book = () => {
    const path = `/book?mode=outstation&to=${encodeURIComponent(dest.name)}`;
    navigate(path);
  };

  // Approx fares at this distance for each class (one-way).
  const fareRows = CLASSES.map(([cls, perKm]) => {
    const one = Math.round((50 + perKm * dest.km) / 10) * 10;
    return [cls, `₹${one.toLocaleString('en-IN')}`, `₹${(one * 2).toLocaleString('en-IN')}`];
  });

  const faqs = lang === 'hi' ? [
    [`दरभंगा से ${dest.name} कितनी दूर है?`, `सड़क से लगभग ${dest.km} किमी, एक तरफ़ लगभग ${dest.time}, ट्रैफ़िक और रास्ते के अनुसार।`],
    ['वन-वे या राउंड-ट्रिप?', 'दोनों। सिर्फ़ छोड़ने के लिए वन-वे चुनें, या ड्राइवर रुककर वापस लाए तो राउंड-ट्रिप।'],
    ['भुगतान कैसे करें?', 'ड्राइवर को सीधे नकद या UPI से। MithilaVahan कोई कमीशन नहीं लेता।'],
    ['क्या कैब को ट्रैक कर सकते हैं?', 'हाँ, आप ड्राइवर को मैप पर लाइव देख सकते हैं और परिवार से ट्रिप लिंक साझा कर सकते हैं।'],
  ] : [
    [`How far is Darbhanga to ${dest.name}?`, `It is approximately ${dest.km} km by road and takes around ${dest.time} one-way, depending on traffic and route.`],
    ['One-way or round-trip?', `Both. Choose one-way for a drop, or round-trip if you want the driver to wait and bring you back.`],
    ['How do I pay?', 'You pay the driver directly by cash or UPI — MithilaVahan takes no commission.'],
    ['Can I track the cab?', 'Yes, you can watch your driver live on a map and share your trip link with family.'],
  ];

  return (
    <div>
      <SEO path={`/destinations/${slug}`} />
      <PageHero
        align="left"
        eyebrow={L(dest.category, { 'Nearby': 'आसपास', 'Pilgrimage & Tourism': 'तीर्थ और पर्यटन', 'Major Cities': 'बड़े शहर', 'Nepal': 'नेपाल' }[dest.category] || dest.category)}
        title={L(`Darbhanga to ${dest.name} taxi`, `दरभंगा से ${dest.name} टैक्सी`)}
        sub={L(`Approx ${dest.km} km · ${dest.time} · with a driver`, `लगभग ${dest.km} किमी · ${dest.time} · ड्राइवर के साथ`)}
      >
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={book} className="btn-primary !px-6 !py-3">{L('Book this trip', 'यह ट्रिप बुक करें')}</button>
          <ShareButton variant="light" title={`Darbhanga to ${dest.name} taxi`} text={`Darbhanga to ${dest.name} taxi with a driver: ${dest.km} km, ${dest.time}. MithilaVahan, no commission.`} path={`/destinations/${slug}`} from="destination" className="!py-3 !px-5" />
          <Link to="/destinations" className="inline-flex items-center rounded-xl border border-white/30 px-5 py-3 font-medium text-white/90 hover:bg-white/10 transition">{L('All destinations', 'सभी जगहें')}</Link>
        </div>
      </PageHero>

      <div className="max-w-4xl mx-auto px-4 py-10 space-y-10">
        {PHOTOS[dest.slug] && (
          <figure>
            <img src={PHOTOS[dest.slug].src} alt={PHOTOS[dest.slug].alt} width="1200" height="675" className="w-full rounded-2xl object-cover aspect-video shadow-soft" />
            <PhotoCredit k={dest.slug} />
          </figure>
        )}
        <section>
          <h2 className="font-display text-2xl font-bold mb-2">{L('About the trip', 'यात्रा के बारे में')}</h2>
          <p className="text-gray-600 text-sm leading-relaxed">{lang === 'hi' && DEST_HI[dest.name] ? DEST_HI[dest.name].long : dest.long}</p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold mb-3">{L('Indicative fares (approx)', 'अनुमानित किराया')}</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-ink-900/10 rounded-xl overflow-hidden bg-white">
              <thead className="bg-paper-200/70 text-ink-900/70">
                <tr>
                  <th className="text-left px-4 py-3">{L('Vehicle', 'गाड़ी')}</th>
                  <th className="text-left px-4 py-3">{L('One-way', 'वन-वे')}</th>
                  <th className="text-left px-4 py-3">{L('Round-trip', 'राउंड-ट्रिप')}</th>
                </tr>
              </thead>
              <tbody>
                {fareRows.map(([cls, one, round]) => (
                  <tr key={cls} className="border-t">
                    <td className="px-4 py-3 font-medium">{cls}</td>
                    <td className="px-4 py-3">{one}</td>
                    <td className="px-4 py-3">{round}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-gray-500 mt-2">
            {L('Indicative only, includes driver. Each owner sets their own rate; the driver confirms the final fare.', 'सिर्फ़ अनुमान, ड्राइवर सहित। हर मालिक अपनी दर तय करता है; अंतिम किराया ड्राइवर तय करता है।')}
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold mb-3">{L('FAQ', 'अक्सर पूछे जाने वाले सवाल')}</h2>
          <div className="space-y-3">
            {faqs.map(([q, a], i) => (
              <div key={i}>
                <div className="font-medium">{q}</div>
                <p className="text-gray-600 text-sm">{a}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="text-center">
          <button onClick={book} className="btn-primary !px-8 !py-3">
            {L('Book', 'बुक करें:')} {L('Darbhanga', 'दरभंगा')} → {dest.name}
          </button>
        </section>

        {/* Internal links to other destinations (SEO + discovery) */}
        <section>
          <h2 className="text-lg font-bold mb-3">{L('Other popular trips', 'दूसरी लोकप्रिय ट्रिप')}</h2>
          <div className="flex flex-wrap gap-2">
            {DESTINATIONS.filter((d) => d.slug !== dest.slug).slice(0, 8).map((d) => (
              <Link key={d.slug} to={`/destinations/${d.slug}`}
                className="border rounded-full px-3 py-1 text-sm text-gray-600 hover:border-brand-400">
                {L('Darbhanga', 'दरभंगा')} → {d.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
