// Per-destination SEO page: /destinations/:slug
// Local content + fare guide + book button + FAQ, targeting searches like
// "Darbhanga to Patna taxi".

import { useNavigate, useParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getDestination, DESTINATIONS } from '../data/destinations';
import SEO from '../components/SEO';
import PageHero from '../ui/PageHero';
import ShareButton from '../components/ShareButton';

// Indicative per-km by class — kept in sync with /fares (Fares.jsx RATES).
const CLASSES = [
  ['Hatchback', 10],
  ['Sedan', 11],
  ['SUV', 14],
];

export default function DestinationDetail() {
  const { slug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const dest = getDestination(slug);

  if (!dest) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-gray-500">
        Destination not found. <Link to="/destinations" className="text-brand-600">See all destinations</Link>
      </div>
    );
  }

  const book = () => {
    const path = `/book?mode=outstation&to=${encodeURIComponent(dest.name)}`;
    navigate(user?.role === 'rider' ? path : '/register');
  };

  // Approx fares at this distance for each class (one-way).
  const fareRows = CLASSES.map(([cls, perKm]) => {
    const one = Math.round((50 + perKm * dest.km) / 10) * 10;
    return [cls, `₹${one.toLocaleString('en-IN')}`, `₹${(one * 2).toLocaleString('en-IN')}`];
  });

  const faqs = [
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
        eyebrow={dest.category}
        title={`Darbhanga to ${dest.name} taxi`}
        sub={`Approx ${dest.km} km · ${dest.time} · with a driver`}
      >
        <div className="mt-5 flex flex-wrap gap-3">
          <button onClick={book} className="btn-primary !px-6 !py-3">Book this trip</button>
          <ShareButton variant="light" title={`Darbhanga to ${dest.name} taxi`} text={`Darbhanga to ${dest.name} taxi with a driver: ${dest.km} km, ${dest.time}. MithilaVahan, no commission.`} path={`/destinations/${slug}`} from="destination" className="!py-3 !px-5" />
          <Link to="/destinations" className="inline-flex items-center rounded-xl border border-white/30 px-5 py-3 font-medium text-white/90 hover:bg-white/10 transition">All destinations</Link>
        </div>
      </PageHero>

      <div className="max-w-4xl mx-auto px-4 py-10 space-y-10">
        <section>
          <h2 className="font-display text-2xl font-bold mb-2">About the trip</h2>
          <p className="text-gray-600 text-sm leading-relaxed">{dest.long}</p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold mb-3">Indicative fares (approx)</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm border border-ink-900/10 rounded-xl overflow-hidden bg-white">
              <thead className="bg-paper-200/70 text-ink-900/70">
                <tr>
                  <th className="text-left px-4 py-3">Vehicle</th>
                  <th className="text-left px-4 py-3">One-way</th>
                  <th className="text-left px-4 py-3">Round-trip</th>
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
          <p className="text-xs text-gray-400 mt-2">
            Indicative only — includes driver. Each owner sets their own rate; the driver confirms the final fare.
          </p>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold mb-3">FAQ</h2>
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
            Book Darbhanga → {dest.name}
          </button>
        </section>

        {/* Internal links to other destinations (SEO + discovery) */}
        <section>
          <h2 className="text-lg font-bold mb-3">Other popular trips</h2>
          <div className="flex flex-wrap gap-2">
            {DESTINATIONS.filter((d) => d.slug !== dest.slug).slice(0, 8).map((d) => (
              <Link key={d.slug} to={`/destinations/${d.slug}`}
                className="border rounded-full px-3 py-1 text-sm text-gray-600 hover:border-brand-400">
                Darbhanga → {d.name}
              </Link>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
