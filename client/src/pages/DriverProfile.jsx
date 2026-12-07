// Public driver trust profile — privacy-safe: first name, rating, trips done,
// their approved vehicles, and recent reviews. No phone/exact identity. Builds
// trust in a specific local driver — something aggregators don't offer.

import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { driverAPI } from '../services/api';
import { vehicleImage } from '../data/vehicleImages';
import SEO from '../components/SEO';
import VerifiedBadge from '../components/VerifiedBadge';
import LoadingBlock from '../components/LoadingBlock';
import ShareButton from '../components/ShareButton';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../services/i18n';
import { vehicleTypeLabel } from '../data/ride';

function Stars({ value }) {
  const full = Math.round(value || 0);
  return <span className="text-amber-500">{'★'.repeat(full)}{'☆'.repeat(5 - full)}</span>;
}

const TYPE_EMOJI = { car: '🚗', auto: '🛺', tempo: '🚐', bus: '🚌', truck: '🚚', bike: '🏍️' };

export default function DriverProfile() {
  const { id } = useParams();
  const { user, loading: authLoading } = useAuth();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (authLoading) return; // wait to know whether the viewer is the driver (their own visits are not counted)
    let counted = false;
    try { counted = sessionStorage.getItem(`mv_pv_${id}`) === '1'; } catch { /* ignore */ }
    const count = !counted && user?.id !== id;
    if (count) { try { sessionStorage.setItem(`mv_pv_${id}`, '1'); } catch { /* ignore */ } }
    driverAPI.profile(id, count)
      .then((r) => setData(r.data))
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [id, authLoading, user?.id]);

  if (loading) return <LoadingBlock />;
  if (notFound || !data) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-gray-500">
        {L('Driver not found.', 'ड्राइवर नहीं मिला।')} <Link to="/vehicles" className="text-brand-600">{L('Browse vehicles', 'गाड़ियाँ देखें')}</Link>
      </div>
    );
  }

  const { driver, vehicles, reviews } = data;

  return (
    <div>
      <SEO
        path={`/d/${id}`}
        title={`${driver.name} — Driver on MithilaVahan`}
        description={`${driver.name} is a verified MithilaVahan driver${driver.city ? ` in ${driver.city}` : ''} with ${driver.tripsCompleted} trips completed.`}
      />

      {/* Header */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900 text-white">
        <div className="absolute inset-0 pattern-gold opacity-[0.07]" aria-hidden="true" />
        <div className="relative max-w-3xl mx-auto px-4 py-10 flex flex-wrap items-center gap-4">
          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 flex items-center justify-center text-2xl font-display font-extrabold shadow-soft">
            {driver.name?.[0] || 'D'}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-extrabold flex items-center gap-2 flex-wrap">
              {driver.name}
              {driver.verified && <VerifiedBadge tone="onDark" />}
            </h1>
            <div className="text-brand-100/80 text-sm mt-1">
              {driver.ratingCount > 0 ? (
                <><Stars value={driver.ratingAvg} /> {driver.ratingAvg} ({driver.ratingCount}) · </>
              ) : null}
              {driver.tripsCompleted} {L('trips', 'ट्रिप')}{driver.city ? ` · ${driver.city}` : ''}
            </div>
          </div>
          <ShareButton variant="light" title={`${driver.name} on MithilaVahan`} text={`Book ${driver.name}, a verified MithilaVahan driver${driver.city ? ` in ${driver.city}` : ''}.`} path={`/d/${id}`} from="driver-profile" />
        </div>
        <div className="border-strip" aria-hidden="true" />
      </section>

      <div className="max-w-3xl mx-auto px-4 py-8 space-y-8">
        {vehicles?.length > 0 && (
          <button onClick={() => navigate(`/book?vehicleId=${vehicles[0]._id}&type=${vehicles[0].type}&city=${encodeURIComponent(vehicles[0].city)}`)} className="btn-primary w-full !py-3.5 text-base">
            {L(`Book ${driver.name}`, `${driver.name} को बुक करें`)}{vehicles.length > 1 ? ` · ${vehicles[0].model}` : ''}
          </button>
        )}
        {/* Vehicles */}
        {vehicles?.length > 0 && (
          <section>
            <h2 className="font-bold text-lg mb-3">{L('Vehicles', 'गाड़ियाँ')}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {vehicles.map((v) => (
                <button key={v._id} onClick={() => navigate(`/vehicles/${v._id}`)}
                  className="card overflow-hidden text-left hover:border-brand-400 transition">
                  <div className="h-32 bg-brand-100 relative">
                    <img src={vehicleImage(v)} alt={v.model} className="w-full h-full object-cover"
                      onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                    <span className="absolute top-2 left-2 text-xl bg-white/85 rounded-lg w-9 h-9 flex items-center justify-center">
                      {TYPE_EMOJI[v.type] || '🚗'}
                    </span>
                    {v.isLuxury && (
                      <span className="absolute bottom-2 right-2 text-[11px] font-semibold bg-amber-500 text-white px-2 py-0.5 rounded-full">✨ {L('Luxury', 'लक्ज़री')}</span>
                    )}
                  </div>
                  <div className="p-3">
                    <div className="font-medium">{v.model} <span className="text-ink-900/60">· {vehicleTypeLabel(v.type, lang)}</span></div>
                    <div className="text-sm text-gray-500">{v.city} · {v.capacity} {L('seats', 'सीट')}</div>
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Reviews */}
        <section>
          <h2 className="font-bold text-lg mb-3">{L('Rider reviews', 'यात्रियों की समीक्षा')}</h2>
          {reviews?.length > 0 ? (
            <div className="space-y-3">
              {reviews.map((r, i) => (
                <div key={i} className="card p-4">
                  <Stars value={r.rating} />
                  <p className="text-gray-700 text-sm mt-1">“{r.review}”</p>
                  <div className="text-xs text-gray-500 mt-1">
                    {r.at ? new Date(r.at).toLocaleDateString('en-IN') : ''}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-gray-500 text-sm">{L('No written reviews yet.', 'अभी कोई लिखित समीक्षा नहीं।')}</p>
          )}
        </section>
      </div>
    </div>
  );
}
