// "Places to Explore" — popular destinations from Darbhanga/Muzaffarpur.
// Each card prefills an outstation booking. Public page (also good for SEO).

import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { DESTINATIONS, CATEGORIES } from '../data/destinations';
import SEO from '../components/SEO';
import PageHero from '../ui/PageHero';
import DestinationArt from '../ui/DestinationArt';

export default function Destinations() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const book = (name) => {
    const path = `/book?mode=outstation&to=${encodeURIComponent(name)}`;
    if (user?.role === 'rider') navigate(path);
    else navigate('/register');
  };

  return (
    <div>
      <SEO path="/destinations" />
      <PageHero
        eyebrow="Outstation"
        title="Places to explore"
        sub="Book an outstation trip from Darbhanga or Muzaffarpur, with a driver, one-way or round-trip. From nearby towns to pilgrimage sites, big cities and Nepal."
      />

      <div className="max-w-6xl mx-auto px-4 py-12 space-y-12">
        {CATEGORIES.map((cat) => {
          const items = DESTINATIONS.filter((d) => d.category === cat);
          if (items.length === 0) return null;
          return (
            <div key={cat}>
              <h2 className="font-display text-2xl font-bold mb-4">{cat}</h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((d) => (
                  <div key={d.slug} className="card card-hover overflow-hidden flex flex-col">
                    <Link to={`/destinations/${d.slug}`} className="block">
                      <DestinationArt dest={d} />
                    </Link>
                    <div className="p-5 flex flex-col flex-1">
                      <Link to={`/destinations/${d.slug}`} className="font-display font-bold text-xl hover:text-brand-600">
                        Darbhanga → {d.name}
                      </Link>
                      <div className="text-gray-400 text-sm mb-2">{d.km} km · {d.time}</div>
                      <p className="text-gray-600 text-sm flex-1">{d.desc}</p>
                      <div className="mt-4 flex gap-2">
                        <button
                          onClick={() => book(d.name)}
                          className="flex-1 btn-primary !py-2 text-sm"
                        >
                          Book this trip
                        </button>
                        <Link
                          to={`/destinations/${d.slug}`}
                          className="btn-outline !py-2 !px-3 text-sm"
                        >
                          Details
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        <p className="text-xs text-gray-400 text-center">
          Distances and times are approximate (by road, from Darbhanga) and shown as a guide.
          The driver confirms the route and final fare.
        </p>
      </div>
    </div>
  );
}
