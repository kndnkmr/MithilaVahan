// "Find a ride": pick what you are planning, see the available cars with a price for YOUR trip, and book one.
// Cars and autos come first; tempo, bus, truck and bike sit under "More vehicles".
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { vehicleAPI, cityAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../services/i18n';
import { DESTINATIONS } from '../data/destinations';
import { MAIN_TYPES, MORE_TYPES, CAR_CLASSES, FEATURES, PLANS, bookingLink, classLabel } from '../data/ride';
import { countEvent } from '../services/track';
import SEO from '../components/SEO';
import VerifiedBadge from '../components/VerifiedBadge';
import PageHero from '../ui/PageHero';
import VehicleArt from '../ui/VehicleArt';
import Icon from '../ui/Icon';

const money = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
function Stars({ value }) {
  const full = Math.round(value || 0);
  return <span className="text-amber-500">{'★'.repeat(full)}{'☆'.repeat(5 - full)}</span>;
}
const chip = (on) => `shrink-0 inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-sm font-semibold transition ${
  on ? 'bg-ink-900 text-white border-ink-900' : 'bg-white text-ink-900/70 border-ink-900/15 hover:border-brand-400 hover:text-brand-700'}`;

export default function BrowseVehicles() {
  const { user, loading: authLoading } = useAuth();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const navigate = useNavigate();
  const [sp] = useSearchParams();
  const [cities, setCities] = useState([]);
  const [city, setCity] = useState(sp.get('city') || user?.city || '');
  const [type, setType] = useState(sp.get('type') || 'car');
  const [cls, setCls] = useState(sp.get('class') || ''); // '' | hatchback | sedan | suv | muv
  const [luxury, setLuxury] = useState(sp.get('tag') === 'luxury');
  const [planKey, setPlanKey] = useState(sp.get('plan') || (sp.get('tag') === 'luxury' ? '' : 'outstation'));
  const [to, setTo] = useState(sp.get('to') || 'Patna');
  const [km, setKm] = useState('');
  const [days, setDays] = useState(1);
  const [tripType, setTripType] = useState('one-way');
  const [sort, setSort] = useState('recommended');
  const [showMore, setShowMore] = useState(MORE_TYPES.some((t) => t.key === sp.get('type')));
  const [vehicles, setVehicles] = useState([]);
  const [loading, setLoading] = useState(true);

  const plan = PLANS.find((p) => p.key === planKey) || null;
  const dest = DESTINATIONS.find((d) => d.name === to);
  // Distance behind the price: from the chosen place for outstation, else what the rider typed (or a sensible default).
  const tripKm = plan?.mode === 'outstation' ? (dest?.km || 0) : plan?.askKm ? Number(km) || plan.defaultKm : 0;

  useEffect(() => { if (!authLoading) countEvent('find_view', { once: true, user }); }, [authLoading]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { cityAPI.list().then((r) => setCities(r.data.cities)).catch(() => {}); }, []);
  useEffect(() => {
    setLoading(true);
    const params = { type };
    if (city) params.city = city;
    if (type === 'car' && cls) params.category = cls;
    if (luxury) params.luxury = 'true';
    if (plan?.feature) params.feature = plan.feature;
    if (plan && (tripKm > 0 || plan.mode === 'hire')) {
      params.mode = plan.mode; params.km = tripKm; params.days = days; params.tripType = tripType;
    }
    if (sort !== 'recommended') params.sort = sort;
    vehicleAPI.list(params)
      .then((r) => setVehicles(r.data.vehicles || []))
      .catch(() => setVehicles([]))
      .finally(() => setLoading(false));
  }, [city, type, cls, luxury, planKey, tripKm, days, tripType, sort]); // eslint-disable-line react-hooks/exhaustive-deps

  const link = (v) => bookingLink({ vehicle: v, type, city: v?.city || city, plan, to, km: tripKm || undefined, tripType, days, note: plan?.note });
  const requestLink = bookingLink({
    type, city, plan, to, km: tripKm || undefined, tripType, days,
    note: [plan?.note, type === 'car' && cls ? `Preferred: ${classLabel(cls, 'en')}` : '', luxury ? 'Preferred: luxury' : ''].filter(Boolean).join('. ') || undefined,
  });
  const wantLabel = useMemo(() => [luxury ? L('luxury', 'लक्ज़री') : '', type === 'car' && cls ? classLabel(cls, lang) : ''].filter(Boolean).join(' ') || L('vehicle', 'वाहन'), [luxury, cls, type, lang]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div>
      <SEO path="/vehicles" />
      <PageHero
        eyebrow={L('Find a ride', 'गाड़ी खोजें')}
        title={luxury ? L('Premium & luxury cars', 'प्रीमियम और लक्ज़री कारें') : L('Pick your ride, see the price, book', 'गाड़ी चुनें, किराया देखें, बुक करें')}
        sub={L('Tell us your plan. We show available cars with a price for your trip. Pay the driver directly, no commission.', 'अपना प्लान बताएँ। हम आपकी यात्रा के किराये के साथ उपलब्ध गाड़ियाँ दिखाते हैं। ड्राइवर को सीधे भुगतान, कोई कमीशन नहीं।')}
      />
      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* 1. The plan */}
        <div className="text-xs font-semibold uppercase tracking-wide text-ink-900/60 mb-2">{L('What is your plan?', 'आपका प्लान क्या है?')}</div>
        <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4">
          {PLANS.map((p) => (
            <button key={p.key} type="button" onClick={() => setPlanKey(planKey === p.key ? '' : p.key)} className={chip(planKey === p.key)}>
              <Icon name={p.icon} className="w-4 h-4" /> {L(p.en, p.hi)}
            </button>
          ))}
          <Link to="/tours" className={chip(false)}><Icon name="compass" className="w-4 h-4" /> {L('Tours', 'टूर')}</Link>
        </div>

        {/* Plan details */}
        {plan && (
          <div className="card p-4 mt-3 grid sm:grid-cols-3 gap-3 items-end">
            {plan.askTo && (
              <>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold mb-1 text-ink-900/55">{L('Where to?', 'कहाँ जाना है?')}</label>
                  <select aria-label={L('Where to?', 'कहाँ जाना है?')} value={to} onChange={(e) => setTo(e.target.value)} className="input">
                    {DESTINATIONS.map((d) => <option key={d.slug} value={d.name}>{d.name} (~{d.km} km)</option>)}
                  </select>
                </div>
                <div className="flex rounded-xl border border-ink-900/15 overflow-hidden">
                  {[['one-way', L('One-way', 'वन-वे')], ['round-trip', L('Round trip', 'राउंड ट्रिप')]].map(([val, lbl]) => (
                    <button key={val} type="button" onClick={() => setTripType(val)}
                      className={`flex-1 py-2.5 text-sm font-medium ${tripType === val ? 'bg-brand-600 text-white' : 'bg-white text-ink-900/60'}`}>{lbl}</button>
                  ))}
                </div>
              </>
            )}
            {plan.askKm && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1 text-ink-900/55">{L('Approx. distance (km)', 'लगभग दूरी (किमी)')}</label>
                <input type="number" min={1} value={km} onChange={(e) => setKm(e.target.value)} placeholder={`${plan.defaultKm}`} className="input" />
              </div>
            )}
            {plan.askDays && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1 text-ink-900/55">{L('Number of days', 'कितने दिन')}</label>
                <input type="number" min={1} max={30} value={days} onChange={(e) => setDays(Math.max(1, Number(e.target.value) || 1))} className="input" />
              </div>
            )}
            <div className="text-xs text-ink-900/60 sm:col-span-1">{L('Prices below are for this trip. The driver confirms the final fare.', 'नीचे के किराये इसी यात्रा के हैं। अंतिम किराया ड्राइवर तय करता है।')}</div>
          </div>
        )}

        {/* 2. Vehicle: cars and autos first */}
        <div className="flex gap-2 overflow-x-auto pb-1 mt-5 -mx-4 px-4">
          {MAIN_TYPES.map((t) => (
            <button key={t.key} type="button" onClick={() => { setType(t.key); setCls(''); }} className={chip(type === t.key)}>{L(t.en, t.hi)}</button>
          ))}
          <button type="button" onClick={() => setShowMore((s) => !s)} className={chip(MORE_TYPES.some((t) => t.key === type))}>
            {L('More vehicles', 'और वाहन')} {showMore ? '▴' : '▾'}
          </button>
        </div>
        {showMore && (
          <div className="flex gap-2 overflow-x-auto pb-1 mt-2 -mx-4 px-4">
            {MORE_TYPES.map((t) => (
              <button key={t.key} type="button" onClick={() => { setType(t.key); setCls(''); setLuxury(false); }} className={chip(type === t.key)}>{L(t.en, t.hi)}</button>
            ))}
          </div>
        )}

        {/* 3. Car class */}
        {type === 'car' && (
          <div className="flex gap-2 overflow-x-auto pb-1 mt-2 -mx-4 px-4">
            <button type="button" onClick={() => { setCls(''); setLuxury(false); }} className={chip(!cls && !luxury)}>{L('Any car', 'कोई भी कार')}</button>
            {CAR_CLASSES.map((c) => (
              <button key={c.key} type="button" onClick={() => { setCls(cls === c.key ? '' : c.key); setLuxury(false); }} className={chip(cls === c.key && !luxury)}>{L(c.en, c.hi)}</button>
            ))}
            <button type="button" onClick={() => { setLuxury((v) => !v); setCls(''); }} className={chip(luxury)}>✨ {L('Luxury', 'लक्ज़री')}</button>
          </div>
        )}

        {/* City + sort */}
        <div className="flex flex-wrap gap-3 mt-4 mb-5">
          <select value={city} onChange={(e) => setCity(e.target.value)} className="input max-w-[180px]" aria-label={L('City', 'शहर')}>
            <option value="">{L('All cities', 'सभी शहर')}</option>
            {cities.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="input max-w-[200px]" aria-label={L('Sort', 'क्रम')}>
            <option value="recommended">{L('Recommended', 'सुझाए गए')}</option>
            <option value="price" disabled={!tripKm}>{L('Lowest price', 'सबसे कम किराया')}</option>
            <option value="rating">{L('Best rated', 'सबसे अच्छी रेटिंग')}</option>
          </select>
        </div>

        {loading ? (
          <div className="text-center text-ink-900/60 py-16">{L('Loading vehicles…', 'वाहन लोड हो रहे हैं…')}</div>
        ) : vehicles.length === 0 ? (
          <div className="card p-6 text-center max-w-xl mx-auto">
            <div className="font-display text-xl font-bold mb-1">{L(`No ${wantLabel} listed here yet`, `अभी कोई ${wantLabel} सूचीबद्ध नहीं है`)}</div>
            <p className="text-ink-900/60 text-sm mb-4">
              {L('Send a request instead. Nearby drivers see it and the first one to accept confirms your fare.', 'इसके बजाय रिक्वेस्ट भेजें। पास के ड्राइवर इसे देखते हैं और पहला स्वीकार करने वाला किराया तय करता है।')}
            </p>
            <button onClick={() => { countEvent('find_request', { user }); navigate(requestLink); }} className="btn-primary">{L(`Request a ${wantLabel}`, `${wantLabel} के लिए रिक्वेस्ट करें`)} <Icon name="arrow" className="w-4 h-4" /></button>
          </div>
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {vehicles.map((v) => (
              <div key={v._id} className="card card-hover overflow-hidden flex flex-col">
                <div className="relative h-44 bg-brand-100 cursor-pointer" onClick={() => navigate(`/vehicles/${v._id}`)}>
                  {v.photos && v.photos.length > 0 ? (
                    <img src={v.photos[0]} alt={v.model} loading="lazy" className="w-full h-full object-cover" onError={(e) => { e.currentTarget.style.display = 'none'; }} />
                  ) : (
                    <div className="absolute inset-0 grid place-items-center bg-gradient-to-b from-brand-100 to-paper-100 px-10 text-brand-500"><VehicleArt type={v.type} /></div>
                  )}
                  {(!v.photos || v.photos.length === 0) && (
                    <span className="absolute bottom-2 left-2 text-[10px] bg-black/50 text-white px-1.5 py-0.5 rounded">{L('Photo coming soon', 'फ़ोटो जल्द')}</span>
                  )}
                  {v.owner?.isOnline && <span className="absolute top-2 right-2 text-xs bg-green-500 text-white px-2 py-0.5 rounded-full">● {L('Online', 'ऑनलाइन')}</span>}
                  {v.isLuxury && <span className="absolute bottom-2 right-2 text-[11px] font-semibold bg-amber-500 text-white px-2 py-0.5 rounded-full">✨ {L('Luxury', 'लक्ज़री')}</span>}
                </div>
                <div className="p-4 flex flex-col flex-1">
                  <button onClick={() => navigate(`/vehicles/${v._id}`)} className="text-left font-semibold hover:text-brand-600 py-1.5 -my-1.5">
                    {v.model}
                  </button>
                  <div className="flex flex-wrap items-center gap-1.5 my-1">
                    {v.category && <span className="text-[11px] font-semibold bg-ink-900/[0.06] text-ink-900/70 rounded-full px-2 py-0.5">{classLabel(v.category, lang)}</span>}
                    {(v.features || []).map((f) => (
                      <span key={f} className="text-[11px] font-semibold bg-leaf-50 text-leaf-700 rounded-full px-2 py-0.5">{FEATURES.find((x) => x.key === f)?.[lang === 'hi' ? 'hi' : 'en'] || f}</span>
                    ))}
                    <VerifiedBadge kind="vehicle" />
                  </div>
                  <div className="text-sm text-ink-900/55">
                    {v.city} · {v.capacity} {v.type === 'truck' || v.type === 'tempo' ? L('capacity', 'क्षमता') : L('seats', 'सीट')}
                  </div>
                  <div className="text-sm text-ink-900/55 mt-1">
                    {v.owner?.name}
                    {v.owner?.ratingCount > 0 && <> · <Stars value={v.owner.ratingAvg} /> {v.owner.ratingAvg}</>}
                  </div>
                  {/* Price for this trip */}
                  <div className="mt-3">
                    {v.estimate ? (
                      <>
                        <div className="font-display text-xl font-extrabold text-leaf-700">≈ {money(v.estimate.low)} – {money(v.estimate.high)}</div>
                        <div className="text-[11px] text-ink-900/60">
                          {v.estimate.own ? L('Based on the owner\'s rate for your trip', 'आपकी यात्रा के लिए मालिक की दर के आधार पर') : L('Indicative for your trip', 'आपकी यात्रा के लिए अनुमान')}
                        </div>
                      </>
                    ) : (
                      <div className="text-sm text-ink-900/60 flex flex-wrap gap-x-3">
                        {v.perKmRate > 0 && <span>₹{v.perKmRate}/km</span>}
                        {v.perDayRate > 0 && <span>₹{v.perDayRate}/{L('day', 'दिन')}</span>}
                        {!(v.perKmRate > 0) && !(v.perDayRate > 0) && <span>{L('Price on request', 'किराया पूछने पर')}</span>}
                      </div>
                    )}
                  </div>
                  <button onClick={() => { countEvent('find_book', { user }); navigate(link(v)); }} className="btn-primary mt-4 w-full text-sm">
                    {L('Book this vehicle', 'यह गाड़ी बुक करें')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
        {!loading && vehicles.length > 0 && (
          <p className="text-center text-sm text-ink-900/55 mt-8">
            {L('Not what you want?', 'जो चाहिए वह नहीं मिला?')}{' '}
            <button onClick={() => { countEvent('find_request', { user }); navigate(requestLink); }} className="text-brand-700 font-semibold hover:underline inline-block py-1.5">{L('Send a request to nearby drivers', 'पास के ड्राइवरों को रिक्वेस्ट भेजें')}</button>
          </p>
        )}
      </div>
    </div>
  );
}
