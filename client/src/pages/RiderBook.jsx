import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { cityAPI, tripAPI, vehicleAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { getCoordinates } from '../services/location';
import { haversineKm } from '../services/maps';
import { useT, useLang, pickLang } from '../services/i18n';
import { trackEvent } from '../components/Analytics';
import useAutoDraft from '../services/useAutoDraft';
import { loadDraft, clearDraft, DRAFT_TTL } from '../services/drafts';
import Icon from '../ui/Icon';
import VehicleArt from '../ui/VehicleArt';
import { countEvent } from '../services/track';
import PlaceInput from '../components/PlaceInput';
import { DESTINATIONS } from '../data/destinations';

const TYPE_EMOJI = { car: '🚗', auto: '🛺', tempo: '🚐', bus: '🚌', truck: '🚚', bike: '🏍️' };

const VEHICLE_TYPES = ['car', 'auto', 'tempo', 'bus', 'truck', 'bike'];

// Airports MithilaVahan serves. Darbhanga (DBR) is the local one; nearby
// airports are common outstation airport-transfer destinations.
const AIRPORTS = [
  'Darbhanga Airport (DBR)',
  'Patna Airport (PAT)',
  'Gaya Airport (GAY)',
];
const BOOKING_MODES = ['trip', 'hire', 'outstation', 'airport'];

// A sensible default schedule value (~1 hour from now) in the local
// "YYYY-MM-DDTHH:mm" format that <input type="datetime-local"> expects.
function defaultSchedule() {
  const d = new Date(Date.now() + 60 * 60 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export default function RiderBook() {
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const t = useT();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const [searchParams] = useSearchParams();
  // Prefill from query params set when tapping cards/routes on Home.
  const preType = VEHICLE_TYPES.includes(searchParams.get('type')) ? searchParams.get('type') : 'car';
  const preMode = BOOKING_MODES.includes(searchParams.get('mode'))
    ? searchParams.get('mode')
    : 'trip';
  const preTo = searchParams.get('to') || '';
  const preVehicleId = searchParams.get('vehicleId') || '';
  const preCity = searchParams.get('city') || '';
  const preKm = Number(searchParams.get('km')) > 0 ? String(Math.round(Number(searchParams.get('km')))) : '';
  const preNote = (searchParams.get('note') || '').slice(0, 200);
  const preDays = Math.min(30, Math.max(1, Number(searchParams.get('days')) || 1));
  const preTripType = searchParams.get('tripType') === 'round-trip' ? 'round-trip' : 'one-way';
  const preAirportDir = searchParams.get('airportDir') === 'pickup' ? 'pickup' : 'drop';
  const preAirportName = searchParams.get('airportName') || '';

  const [cities, setCities] = useState([]);
  // The specific vehicle the rider picked from Browse (if any).
  const [selectedVehicle, setSelectedVehicle] = useState(null);
  useEffect(() => { if (!authLoading) countEvent('book_view', { once: true, user }); }, [authLoading]); // eslint-disable-line react-hooks/exhaustive-deps
  const [form, setForm] = useState({
    city: preCity || user?.city || '',
    mode: preMode,
    vehicleType: preType,
    pickup: '',
    drop: '',
    days: preDays,
    // Outstation fields
    destination: preTo,
    tripType: preTripType,
    scheduledAt: '',
    distanceKm: preKm,
    paymentMode: 'cash',
    notes: preNote,
    // Airport fields
    airportDirection: preAirportDir, // 'drop' = to the airport, 'pickup' = from the airport
    airportName: preAirportName && AIRPORTS.includes(preAirportName) ? preAirportName : AIRPORTS[0],
  });
  // Pickup/drop GPS coords [lng, lat] — power dispatch + approx distance. Optional.
  const [pickupCoords, setPickupCoords] = useState(null);
  const [dropCoords, setDropCoords] = useState(null);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(false);

  // --- Draft: keep what the person typed so a login detour / tab switch / phone
  // lock never costs them their booking. Local to this device; 12h max age.
  // Restore rule: fields the URL never sets (pickup, drop, notes…) always come
  // back; trip-shape fields (mode, destination…) come back only when the URL
  // carries no prefill of its own, so a tapped "Airport → Patna" link wins.
  const draftRestored = useRef(false);
  const [draftReady, setDraftReady] = useState(false);
  useEffect(() => {
    if (authLoading || draftRestored.current) return;
    draftRestored.current = true;
    const found = loadDraft('book', user?.id, DRAFT_TTL.book) || (user ? loadDraft('book', null, DRAFT_TTL.book) : null);
    if (found) {
      const d = found.data || {};
      const urlHasPrefill = [...searchParams.keys()].length > 0;
      const stillFuture = d.scheduledAt && new Date(d.scheduledAt).getTime() > Date.now();
      const keep = {
        pickup: d.pickup || '', drop: d.drop || '', distanceKm: preKm || d.distanceKm || '',
        notes: preNote || d.notes || '', paymentMode: d.paymentMode || 'cash', days: urlHasPrefill && searchParams.get('days') ? preDays : (d.days || 1),
        scheduledAt: stillFuture ? d.scheduledAt : '',
        ...(urlHasPrefill ? {} : {
          mode: d.mode, vehicleType: d.vehicleType, city: d.city, destination: d.destination || '',
          tripType: d.tripType, airportDirection: d.airportDirection, airportName: d.airportName,
        }),
      };
      Object.keys(keep).forEach((k) => keep[k] === undefined && delete keep[k]);
      if (d.pickup || d.drop || d.destination || d.notes) {
        setForm((f) => ({ ...f, ...keep }));
        toast(lang === 'hi' ? 'आपकी अधूरी बुकिंग वापस ले आए' : 'Restored your unfinished booking', { icon: '📝' });
      }
      if (user) clearDraft('book', null); // a guest draft is now this account's
    }
    setDraftReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading]);

  useAutoDraft('book', form, {
    userId: user?.id,
    enabled: draftReady && !authLoading,
    isEmpty: (d) => !d.pickup && !d.drop && !d.destination && !d.notes,
  });
  // Live fare estimate range { low, high }
  const [estimate, setEstimate] = useState(null);

  useEffect(() => {
    cityAPI.list().then((res) => setCities(res.data.cities)).catch(() => {});
    // Try to grab location up front so the nearest driver is found automatically.
    getCoordinates().then((c) => c && setPickupCoords(c));

    // If the rider picked a specific vehicle on the Browse page, load it to show
    // a summary and lock the vehicle type to match.
    if (preVehicleId) {
      vehicleAPI.list(preCity ? { city: preCity } : {})
        .then((res) => {
          const v = (res.data.vehicles || []).find((x) => x._id === preVehicleId);
          if (v) {
            setSelectedVehicle(v);
            setForm((f) => ({ ...f, vehicleType: v.type, city: v.city }));
          } else {
            // The linked vehicle is no longer listed/approved — let the rider
            // know instead of silently showing a blank selection.
            toast(L('That vehicle is no longer available. You can still book by type.', 'वह गाड़ी अब उपलब्ध नहीं है। आप प्रकार चुनकर बुक कर सकते हैं।'), { icon: 'ℹ️' });
          }
        })
        .catch(() => {});
    }
  }, []);

  // Recompute the instant estimate whenever the inputs that affect fare change.
  useEffect(() => {
    const params = {
      mode: form.mode,
      vehicleType: form.vehicleType,
      distanceKm: form.distanceKm || 0,
      days: form.days || 1,
      tripType: form.tripType,
    };
    // For hire we don't need distance; for trip/outstation we need a distance to be useful.
    const canEstimate = form.mode === 'hire' || Number(form.distanceKm) > 0;
    if (!canEstimate) {
      setEstimate(null);
      return;
    }
    let active = true;
    tripAPI
      .estimate(params)
      .then((res) => active && setEstimate(res.data.estimate))
      .catch(() => active && setEstimate(null));
    return () => {
      active = false;
    };
  }, [form.mode, form.vehicleType, form.distanceKm, form.days, form.tripType]);

  const useMyLocation = async () => {
    setLocating(true);
    const c = await getCoordinates();
    setLocating(false);
    if (c) {
      setPickupCoords(c);
      toast.success(L('Location captured. The nearest drivers will be told first.', 'लोकेशन मिल गई। सबसे पास के ड्राइवरों को पहले बताया जाएगा।'));
    } else {
      toast.error(L('Could not get location. Your request still goes to all city drivers.', 'लोकेशन नहीं मिली। आपकी रिक्वेस्ट फिर भी शहर के सभी ड्राइवरों को जाएगी।'));
    }
  };

  // Fare slabs for the selected city (used as a helpful hint for point-to-point).
  const selectedCity = cities.find((c) => c.name === form.city);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Auto-fill an approximate distance when we have both pickup + drop coords
  // (straight-line; the driver confirms the final fare). Rider can override.
  useEffect(() => {
    if (form.mode === 'hire') return;
    if (pickupCoords && dropCoords) {
      const km = haversineKm(pickupCoords, dropCoords);
      if (km > 0) {
        // Bump straight-line up ~25% as a rough road-distance approximation.
        const approx = Math.max(1, Math.round(km * 1.25));
        setForm((f) => ({ ...f, distanceKm: String(approx) }));
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pickupCoords, dropCoords, form.mode]);

  // Outstation to a town we know: fill the road distance so the fare estimate shows (the rider can change it).
  const autoKm = useRef('');
  useEffect(() => {
    if (form.mode !== 'outstation') return;
    const name = String(form.destination || '').split(',')[0].trim().toLowerCase();
    const d = DESTINATIONS.find((x) => x.name.toLowerCase() === name);
    if (!d) return;
    if (!form.distanceKm || form.distanceKm === autoKm.current) {
      autoKm.current = String(d.km);
      setForm((f) => ({ ...f, distanceKm: String(d.km) }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.destination, form.mode]);
  const submit = async (e) => {
    e.preventDefault();
    if (!form.city || !form.pickup) {
      toast.error(t('cityPickupRequired'));
      return;
    }
    // Guests can fill everything and see fares; we ask them to sign in only
    // at the final submit — and return them right back here with their choices.
    if (!user) {
      const next = `/book${window.location.search || ''}`;
      toast(t('signInToBook'), { icon: '🔐' });
      navigate(`/login?next=${encodeURIComponent(next)}`);
      return;
    }
    if (user.role !== 'rider') {
      toast.error(t('ridersOnlyBook'));
      return;
    }
    if (form.mode === 'outstation' && !form.destination) {
      toast.error(t('enterDestination'));
      return;
    }
    if (form.mode === 'hire' && Number(form.days) < 1) {
      toast.error(t('atLeastOneDay'));
      return;
    }
    setLoading(true);
    try {
      // For airport mode, one end is the airport and the other is the rider's
      // location (entered in the pickup field). We map them to pickup/drop by
      // direction so the driver sees a clear from → to.
      let pickupPayload = { address: form.pickup, coordinates: pickupCoords || undefined };
      let dropPayload;
      if (form.mode === 'airport') {
        if (form.airportDirection === 'pickup') {
          // From the airport → to the rider's location.
          pickupPayload = { address: form.airportName };
          dropPayload = { address: form.pickup, coordinates: pickupCoords || undefined };
        } else {
          // From the rider's location → to the airport.
          dropPayload = { address: form.airportName };
        }
      } else if (form.mode === 'trip') {
        dropPayload = { address: form.drop, coordinates: dropCoords || undefined };
      }

      await tripAPI.request({
        city: form.city,
        mode: form.mode,
        vehicleType: form.vehicleType,
        pickup: pickupPayload,
        drop: dropPayload,
        destination: form.mode === 'outstation' ? form.destination : undefined,
        tripType: form.mode === 'outstation' ? form.tripType : undefined,
        airportDirection: form.mode === 'airport' ? form.airportDirection : undefined,
        airportName: form.mode === 'airport' ? form.airportName : undefined,
        distanceKm: form.distanceKm ? Number(form.distanceKm) : undefined,
        scheduledAt: form.scheduledAt || undefined,
        days: form.mode === 'hire' ? Number(form.days) : 1,
        paymentMode: form.paymentMode,
        notes: form.notes,
        vehicleId: selectedVehicle?._id || undefined,
      });
      toast.success(
        form.mode === 'outstation'
          ? L('Outstation trip requested! Finding a driver…', 'बाहर की यात्रा की रिक्वेस्ट हो गई! ड्राइवर ढूँढ रहे हैं…')
          : form.mode === 'airport'
          ? L('Airport transfer requested! Finding a driver…', 'एयरपोर्ट ट्रांसफ़र की रिक्वेस्ट हो गई! ड्राइवर ढूँढ रहे हैं…')
          : L('Trip requested! Finding a driver…', 'रिक्वेस्ट हो गई! ड्राइवर ढूँढ रहे हैं…')
      );
      clearDraft('book', user?.id);
      clearDraft('book', null);
      trackEvent('booking_requested', { mode: form.mode, vehicle_type: form.vehicleType, city: form.city });
      navigate('/trips');
    } catch (err) {
      toast.error(err.response?.data?.message || L('Could not request trip', 'रिक्वेस्ट नहीं हो पाई'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8 sm:py-10">
      <span className="eyebrow">{lang === 'hi' ? 'बुकिंग' : 'Booking'}</span>
      <h1 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight mb-5 mt-1">{t('bookTitle')}</h1>

      {!user && (
        <div className="flex gap-2.5 items-start bg-brand-50 border border-brand-100 rounded-xl p-3.5 mb-4 text-sm text-brand-800"><Icon name="lock" className="w-4 h-4 mt-0.5 shrink-0" /><span>
          {lang === 'hi'
            ? 'सब कुछ भरें और किराया देखें — बुकिंग पक्की करते समय ही साइन इन करना होगा।'
            : 'Fill everything and see the fare — you only need to sign in when you confirm the booking.'}
        </span></div>
      )}

      {/* Selected vehicle summary (when booking a specific vehicle from Browse) */}
      {selectedVehicle && (
        <div className="card p-3 mb-4 flex items-center gap-3">
          {selectedVehicle.photos?.[0] ? (
            <img src={selectedVehicle.photos[0]} alt="" className="w-16 h-16 object-cover rounded-lg" />
          ) : (
            <div className="w-16 h-16 rounded-lg bg-brand-100 flex items-center justify-center text-2xl">
              {TYPE_EMOJI[selectedVehicle.type] || '🚗'}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="font-semibold capitalize">{selectedVehicle.type} · {selectedVehicle.model}</div>
            <div className="text-sm text-gray-500">
              {selectedVehicle.city}
              {selectedVehicle.owner?.name ? ` · ${selectedVehicle.owner.name}` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() => { setSelectedVehicle(null); navigate('/book'); }}
            className="text-gray-500 text-sm hover:text-red-600"
          >
            Change
          </button>
        </div>
      )}

      <form onSubmit={submit} className="space-y-5 card p-5 sm:p-7 shadow-lift">
        {/* City */}
        <div>
          <label className="block text-sm font-semibold text-ink-900 mb-1.5">{t('city')}</label>
          <select aria-label={t('city')} value={form.city} onChange={set('city')} className="input" required>
            <option value="">{t('selectCity')}</option>
            {cities.map((c) => (
              <option key={c._id} value={c.name}>{c.name}</option>
            ))}
          </select>
        </div>

        {/* Mode */}
        <div>
          <label className="block text-sm font-semibold text-ink-900 mb-1.5">{t('bookingType')}</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              ['trip', t('inCity'), t('modeTrip'), 'pin'],
              ['hire', t('hire'), t('modeHire'), 'calendar'],
              ['outstation', t('outstation'), t('modeOutstation'), 'route'],
              ['airport', t('airport'), t('modeAirport'), 'plane'],
            ].map(([val, label, sub, icon]) => (
              <button
                key={val}
                type="button"
                onClick={() => setForm((f) => ({ ...f, mode: val }))}
                className={`rounded-xl border py-3 px-1 text-center transition flex flex-col items-center gap-0.5 ${
                  form.mode === val
                    ? 'bg-brand-600 text-white border-brand-600 shadow-[0_8px_18px_-8px_rgba(201,97,27,.8)]'
                    : 'bg-white text-ink-900/70 border-ink-900/15 hover:border-brand-400 hover:text-brand-700'
                }`}
              >
                <Icon name={icon} className="w-5 h-5 mb-0.5" />
                <div className="text-sm font-semibold leading-tight">{label}</div>
                <div className={`text-[11px] leading-tight ${form.mode === val ? 'text-white/90' : 'text-ink-900/60'}`}>{sub}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Vehicle type */}
        <div>
          <label className="block text-sm font-semibold text-ink-900 mb-1.5">{t('vehicleType')}</label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2" role="radiogroup" aria-label={t('vehicleType')}>
            {VEHICLE_TYPES.map((vt) => {
              const on = form.vehicleType === vt;
              return (
                <button
                  key={vt}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setForm((f) => ({ ...f, vehicleType: vt }))}
                  className={`rounded-xl border px-1.5 pt-2 pb-1.5 transition ${on ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/25 text-brand-600' : 'border-ink-900/15 bg-white text-ink-900/60 hover:border-brand-400'}`}
                >
                  <VehicleArt type={vt} />
                  <div className={`text-xs font-semibold capitalize mt-0.5 ${on ? 'text-brand-700' : 'text-ink-900/70'}`}>{vt}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Airport transfer options */}
        {form.mode === 'airport' && (
          <div className="space-y-3 bg-brand-50 border border-brand-100 rounded-lg p-3">
            <div>
              <label className="block text-sm font-semibold text-ink-900 mb-1.5">{t('direction')}</label>
              <div className="flex rounded-xl border border-ink-900/15 overflow-hidden">
                {[
                  ['drop', t('goingToAirport')],
                  ['pickup', t('comingFromAirport')],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, airportDirection: val }))}
                    className={`flex-1 py-2 text-sm ${
                      form.airportDirection === val ? 'bg-brand-600 text-white' : 'bg-white text-gray-600'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-900 mb-1.5">{t('airportField')}</label>
              <select aria-label={t('airportField')} value={form.airportName} onChange={set('airportName')} className="input">
                {AIRPORTS.map((a) => <option key={a} value={a}>{a}</option>)}
              </select>
              <p className="text-xs text-ink-900/60 mt-1">
                {form.airportDirection === 'drop'
                  ? pickLang('We’ll drop you at this airport. / हम आपको इस एयरपोर्ट पर छोड़ेंगे।')
                  : pickLang('We’ll pick you up from this airport. / हम आपको इस एयरपोर्ट से लेंगे।')}
              </p>
            </div>
          </div>
        )}

        {/* Pickup / Drop */}
        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="block text-sm font-medium">
              {form.mode === 'airport'
                ? (form.airportDirection === 'drop' ? t('yourPickupFrom') : t('yourDropTo'))
                : t('pickup')}
            </label>
            <button
              type="button"
              onClick={useMyLocation}
              className="text-xs text-brand-600 font-medium disabled:opacity-50 py-2 -my-2 pl-3"
              disabled={locating}
            >
              {locating ? `📍 ${t('locating')}` : pickupCoords ? `📍 ${t('locationOn')}` : `📍 ${t('useMyLocation')}`}
            </button>
          </div>
          <PlaceInput value={form.pickup} onChange={(v) => setForm((f) => ({ ...f, pickup: v }))}
            onPick={(s) => setPickupCoords(s && s.lat != null ? [s.lng, s.lat] : null)}
            city={form.city} placeholder={L('e.g. Tower Chowk, Darbhanga', 'जैसे: टावर चौक, दरभंगा')} ariaLabel={t('pickup')} required />
          {pickupCoords && (
            <p className="text-xs text-ink-900/60 mt-1">
              📍 {t('locationSet')}
            </p>
          )}
        </div>

        {/* In-city point-to-point: drop location + approx distance */}
        {form.mode === 'trip' && (
          <>
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-sm font-medium">{t('drOp')}</label>
                <button type="button"
                  onClick={async () => {
                    const c = await getCoordinates();
                    if (c) { setDropCoords(c); toast.success(t('locationSet')); }
                    else toast.error(L('Could not get location', 'लोकेशन नहीं मिली'));
                  }}
                  className="text-xs text-brand-600 font-medium py-2 -my-2 pl-3">
                  {dropCoords ? `📍 ${t('dropSet')}` : `📍 ${t('useMyLocation')}`}
                </button>
              </div>
              <PlaceInput value={form.drop} onChange={(v) => setForm((f) => ({ ...f, drop: v }))}
                onPick={(s) => setDropCoords(s && s.lat != null ? [s.lng, s.lat] : null)}
                city={form.city} placeholder={L('e.g. Darbhanga Junction', 'जैसे: दरभंगा जंक्शन')} ariaLabel={t('drOp')} />
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-900 mb-1.5">{t('approxDistanceKm')} <span className="text-gray-500 font-normal">({t('optional')})</span></label>
              <input type="number" min={0} value={form.distanceKm} onChange={set('distanceKm')}
                placeholder="e.g. 6" className="input" />
              <p className="text-xs text-ink-900/60 mt-1">
                {pickupCoords && dropCoords
                  ? L('Worked out from your two places. You can change it. The driver confirms the final fare.', 'आपकी दोनों जगहों से निकाली गई। आप बदल सकते हैं। अंतिम किराया ड्राइवर तय करता है।')
                  : L('Pick both places from the suggestions, or type the distance, to see an instant fare estimate.', 'तुरंत किराया अनुमान के लिए दोनों जगहें सुझाव से चुनें, या दूरी लिखें।')}
              </p>
            </div>
          </>
        )}

        {/* Hire: number of days */}
        {form.mode === 'hire' && (
          <>
            <div className="bg-brand-50 border border-brand-100 rounded-lg p-3">
              <div className="text-sm font-medium mb-2">{t('localPackages')}</div>
              <div className="grid grid-cols-3 gap-2">
                {[
                  ['4 hr', '40 km'],
                  ['8 hr', '80 km'],
                  ['12 hr', '120 km'],
                ].map(([hrs, km]) => (
                  <button
                    key={hrs}
                    type="button"
                    onClick={() => setForm((f) => ({
                      ...f,
                      notes: `${f.notes ? f.notes + ' · ' : ''}Local package: ${hrs} / ${km}`.trim(),
                    }))}
                    className="rounded-md border bg-white py-2 text-center hover:border-brand-400"
                  >
                    <div className="text-sm font-semibold">{hrs}</div>
                    <div className="text-[11px] text-gray-500">{km}</div>
                  </button>
                ))}
              </div>
              <p className="text-xs text-gray-500 mt-2">
                {L('Tap a package to add it to your notes, or set full days below. The driver confirms the final fare.', 'पैकेज चुनें या नीचे दिन तय करें। अंतिम किराया ड्राइवर तय करता है।')}
              </p>
            </div>
            <div>
              <label className="block text-sm font-semibold text-ink-900 mb-1.5">{t('numberOfDays')}</label>
              <input type="number" min={1} value={form.days} onChange={set('days')}
                className="input" />
            </div>
          </>
        )}

        {/* Outstation: destination, one-way/round-trip, when, approx distance */}
        {form.mode === 'outstation' && (
          <>
            <div>
              <label className="block text-sm font-semibold text-ink-900 mb-1.5">{L('Destination (where to?)', 'कहाँ जाना है?')}</label>
              <PlaceInput value={form.destination} onChange={(v) => setForm((f) => ({ ...f, destination: v }))}
                city={form.city} kind="town" placeholder={L('e.g. Patna, Kathmandu, Sitamarhi', 'जैसे: पटना, काठमांडू, सीतामढ़ी')} ariaLabel={L('Destination', 'गंतव्य')} required />
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink-900 mb-1.5">{L('Trip type', 'यात्रा का प्रकार')}</label>
              <div className="flex rounded-xl border border-ink-900/15 overflow-hidden">
                {[
                  ['one-way', L('One way', 'वन-वे')],
                  ['round-trip', L('Round trip', 'राउंड ट्रिप')],
                ].map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setForm((f) => ({ ...f, tripType: val }))}
                    className={`flex-1 py-2 text-sm ${
                      form.tripType === val ? 'bg-brand-600 text-white' : 'bg-white text-gray-600'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              {form.tripType === 'round-trip' && (
                <p className="text-xs text-ink-900/60 mt-1">
                  {L('Driver waits at the destination and brings you back.', 'ड्राइवर गंतव्य पर रुकेगा और आपको वापस लाएगा।')}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-semibold text-ink-900 mb-1.5">{L('Approx. distance (km, optional)', 'लगभग दूरी (किमी, वैकल्पिक)')}</label>
              <input type="number" min={0} value={form.distanceKm} onChange={set('distanceKm')}
                placeholder="e.g. 130"
                className="input" />
              <p className="text-xs text-ink-900/60 mt-1">
                {L('Filled in for known towns. Add or change it for an instant estimate. The driver confirms the final fare.', 'जानी-पहचानी जगहों के लिए अपने-आप भरती है। तुरंत अनुमान के लिए दूरी लिखें या बदलें। अंतिम किराया ड्राइवर तय करता है।')}
              </p>
            </div>
          </>
        )}

        {/* When — Now vs Schedule (all modes) */}
        <div>
          <label className="block text-sm font-semibold text-ink-900 mb-1.5">{t('when')}</label>
          <div className="flex rounded-xl border border-ink-900/15 overflow-hidden mb-2">
            {[
              ['now', t('now')],
              ['later', t('schedule')],
            ].map(([val, label]) => {
              const isLater = val === 'later';
              const activeLater = !!form.scheduledAt;
              const active = isLater ? activeLater : !activeLater;
              return (
                <button
                  key={val}
                  type="button"
                  onClick={() =>
                    setForm((f) => ({
                      ...f,
                      // switching to Now clears the schedule; Schedule seeds a sensible default
                      scheduledAt: isLater ? f.scheduledAt || defaultSchedule() : '',
                    }))
                  }
                  className={`flex-1 py-2 text-sm ${active ? 'bg-brand-600 text-white' : 'bg-white text-ink-900/60 hover:bg-brand-50'}`}
                >
                  {label}
                </button>
              );
            })}
          </div>
          {form.scheduledAt && (
            <>
              <input type="datetime-local" value={form.scheduledAt} onChange={set('scheduledAt')}
                min={defaultSchedule().slice(0, 16)} className="input" />
              <p className="text-xs text-ink-900/60 mt-1">
                {pickLang("Book ahead for flights, trains & outstation trips. / फ्लाइट, ट्रेन व आउटस्टेशन के लिए पहले से बुक करें।")}
              </p>
            </>
          )}
        </div>

        {/* Instant fare estimate */}
        {estimate && estimate.high > 0 && (
          <div className="bg-leaf-50 border border-leaf-500/25 rounded-xl p-4 text-center">
            <div className="text-sm text-leaf-700 font-medium">{t('estFare')}</div>
            <div className="font-display text-3xl font-extrabold text-leaf-700">
              ₹{estimate.low} – ₹{estimate.high}
            </div>
            <div className="text-xs text-ink-900/55 mt-0.5">
              {lang === 'hi' ? 'ड्राइवर सहित · अंतिम किराया यात्रा पर तय होता है' : 'Includes driver · final fare confirmed on the trip'}
            </div>
          </div>
        )}

        {/* Fare slab hint */}
        {form.mode === 'trip' && selectedCity?.fareSlabs?.length > 0 && (
          <div className="bg-brand-50 border border-brand-100 rounded-md p-3 text-sm">
            <div className="font-medium text-brand-700 mb-1">Typical fares in {selectedCity.name}</div>
            <ul className="text-gray-600 space-y-0.5">
              {selectedCity.fareSlabs.map((s, i) => (
                <li key={i} className="flex justify-between">
                  <span>{s.label}</span>
                  <span>₹{s.fare}</span>
                </li>
              ))}
            </ul>
            <p className="text-xs text-ink-900/60 mt-1">{L('Final fare is confirmed by the driver.', 'अंतिम किराया ड्राइवर तय करता है।')}</p>
          </div>
        )}

        {/* Payment */}
        <div>
          <label className="block text-sm font-semibold text-ink-900 mb-1.5">{t('paymentMethod')}</label>
          <div className="grid grid-cols-2 gap-2">
            {[['cash', t('cash')], ['upi', t('upi')]].map(([p, lbl]) => (
              <label key={p} className={`flex items-center justify-center gap-2 rounded-xl border py-2.5 text-sm font-semibold cursor-pointer transition ${form.paymentMode === p ? 'border-brand-500 bg-brand-50 text-brand-700 ring-2 ring-brand-500/25' : 'border-ink-900/15 bg-white text-ink-900/65 hover:border-brand-400'}`}>
                <input type="radio" name="pay" className="sr-only" checked={form.paymentMode === p}
                  onChange={() => setForm((f) => ({ ...f, paymentMode: p }))} />
                <Icon name={p === 'cash' ? 'rupee' : 'phoneApp'} className="w-4 h-4" />
                {lbl}
              </label>
            ))}
          </div>
        </div>

        <textarea value={form.notes} onChange={set('notes')} rows={2}
          placeholder={t('notesPlaceholder')}
          className="input" />

        <button disabled={loading} className="btn-primary w-full !py-3.5 text-base">
          {loading ? t('requesting') : (!user ? t('signInToBook') : t('requestTrip'))}
        </button>
      </form>
    </div>
  );
}
