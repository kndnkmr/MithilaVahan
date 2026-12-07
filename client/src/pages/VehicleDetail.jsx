// Vehicle detail view — photo gallery + full details, with a Book button.

import { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { vehicleAPI } from '../services/api';
import { useSeo } from '../services/seo';
import { TYPE_IMAGE } from '../data/vehicleImages';
import LoadingBlock from '../components/LoadingBlock';
import VehicleArt from '../ui/VehicleArt';
import ShareButton from '../components/ShareButton';
import { useLang } from '../services/i18n';
import { classLabel, vehicleTypeLabel, FEATURES } from '../data/ride';

const TYPE_EMOJI = { car: '🚗', auto: '🛺', tempo: '🚐', bus: '🚌', truck: '🚚', bike: '🏍️' };

function Stars({ value }) {
  const full = Math.round(value || 0);
  return <span className="text-amber-500">{'★'.repeat(full)}{'☆'.repeat(5 - full)}</span>;
}

export default function VehicleDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const [vehicle, setVehicle] = useState(null);
  const [error, setError] = useState('');
  const [active, setActive] = useState(0); // active gallery image index

  useEffect(() => {
    vehicleAPI.get(id)
      .then((r) => setVehicle(r.data.vehicle))
      .catch(() => setError('gone'));
  }, [id]);

  useSeo(
    vehicle ? `${vehicle.type} · ${vehicle.model} in ${vehicle.city} | MithilaVahan` : 'Vehicle | MithilaVahan',
    vehicle ? `Book a ${vehicle.type} (${vehicle.model}) with a driver in ${vehicle.city}.` : undefined
  );

  if (error) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center text-gray-500">
        {L('This vehicle is not available.', 'यह गाड़ी उपलब्ध नहीं है।')} <Link to="/vehicles" className="text-brand-600">{L('Browse vehicles', 'गाड़ियाँ देखें')}</Link>
      </div>
    );
  }
  if (!vehicle) {
    return <LoadingBlock />;
  }

  // Gallery: owner photos if any, else a single type placeholder.
  const photos = vehicle.photos && vehicle.photos.length > 0
    ? vehicle.photos
    : [TYPE_IMAGE[vehicle.type] || TYPE_IMAGE.car];
  const isSample = !vehicle.photos || vehicle.photos.length === 0;

  const book = () => {
    const path = `/book?vehicleId=${vehicle._id}&type=${vehicle.type}&city=${encodeURIComponent(vehicle.city)}`;
    navigate(path);
  };

  const capUnit = vehicle.type === 'truck' || vehicle.type === 'tempo' ? L('capacity', 'क्षमता') : L('seats', 'सीट');

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <Link to="/vehicles" className="text-brand-700 text-sm font-semibold hover:underline">← {L('Browse vehicles', 'गाड़ियाँ देखें')}</Link>

      {/* Gallery */}
      <div className="mt-3">
        <div className="relative rounded-3xl overflow-hidden bg-brand-100 aspect-video shadow-soft">
          {isSample ? (
            <div className="absolute inset-0 grid place-items-center bg-gradient-to-b from-brand-100 to-paper-100 px-16 text-brand-500">
              <VehicleArt type={vehicle.type} />
              <span className="absolute bottom-3 left-3 text-xs bg-ink-900/70 text-white px-2.5 py-1 rounded-full">
                {L('Owner hasn’t added photos yet', 'मालिक ने अभी फ़ोटो नहीं डाली')}
              </span>
            </div>
          ) : (
            <img src={photos[active]} alt={vehicle.model} className="w-full h-full object-cover"
              onError={(e) => { e.currentTarget.style.display = 'none'; }} />
          )}
        </div>
        {photos.length > 1 && (
          <div className="flex gap-2 mt-2 overflow-x-auto pb-1">
            {photos.map((p, i) => (
              <button key={i} onClick={() => setActive(i)}
                className={`h-16 w-20 rounded-lg overflow-hidden border-2 shrink-0 ${i === active ? 'border-brand-500' : 'border-transparent'}`}>
                <img src={p} alt="" className="w-full h-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Details */}
      <div className="mt-5">
        <div className="flex items-center gap-2">
          <h1 className="font-display text-3xl font-extrabold">{vehicle.model} <span className="text-ink-900/60 text-xl font-semibold">· {vehicleTypeLabel(vehicle.type, lang)}</span></h1>
        </div>
        <div className="text-gray-500 mt-1">{vehicle.city} · {vehicle.capacity} {capUnit}</div>
        <div className="flex flex-wrap gap-1.5 mt-2">
          {vehicle.category && <span className="text-xs font-semibold bg-ink-900/[0.06] text-ink-900/70 rounded-full px-2.5 py-1">{classLabel(vehicle.category, lang)}</span>}
          {vehicle.isLuxury && <span className="text-xs font-semibold bg-amber-100 text-amber-800 rounded-full px-2.5 py-1">✨ {L('Luxury', 'लक्ज़री')}</span>}
          {(vehicle.features || []).map((k) => {
            const ft = FEATURES.find((x) => x.key === k);
            return ft ? <span key={k} className="text-xs font-semibold bg-leaf-50 text-leaf-700 rounded-full px-2.5 py-1">{L(ft.en, ft.hi)}</span> : null;
          })}
        </div>
        <div className="mt-3"><ShareButton title={`${vehicle.type} · ${vehicle.model}`} text={`${vehicle.model} (${vehicle.type}) for rent with a driver in ${vehicle.city}, on MithilaVahan.`} path={`/vehicles/${vehicle._id}`} from="vehicle" /></div>

        {/* Owner */}
        <div className="card p-4 mt-4">
          <div className="text-sm text-gray-500">{L('Owner / driver', 'मालिक / ड्राइवर')}</div>
          <Link to={`/d/${vehicle.owner?._id}`} className="font-medium hover:text-brand-700">{String(vehicle.owner?.name || '').split(' ')[0]} →</Link>
          {vehicle.owner?.ratingCount > 0 ? (
            <div className="text-sm text-gray-500"><Stars value={vehicle.owner.ratingAvg} /> {vehicle.owner.ratingAvg} ({vehicle.owner.ratingCount})</div>
          ) : (
            <div className="text-sm text-gray-500">{L('New on MithilaVahan', 'MithilaVahan पर नए')}</div>
          )}
          {vehicle.owner?.isOnline && <div className="text-xs text-green-600 mt-1">● {L('Online now', 'अभी ऑनलाइन')}</div>}
        </div>

        {/* Rates */}
        <div className="card p-4 mt-4">
          <div className="text-sm text-gray-500 mb-2">{L('Rates (indicative, the driver confirms the final fare)', 'दरें (अनुमानित, अंतिम किराया ड्राइवर तय करता है)')}</div>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div>
              <div className="font-display text-2xl font-extrabold text-brand-600">{vehicle.perKmRate ? `₹${vehicle.perKmRate}` : '—'}</div>
              <div className="text-xs text-gray-500">{L('per km', 'प्रति किमी')}</div>
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold text-brand-600">{vehicle.perDayRate ? `₹${vehicle.perDayRate}` : '—'}</div>
              <div className="text-xs text-gray-500">{L('per day', 'प्रति दिन')}</div>
            </div>
            <div>
              <div className="font-display text-2xl font-extrabold text-brand-600">{vehicle.baseFare ? `₹${vehicle.baseFare}` : '—'}</div>
              <div className="text-xs text-gray-500">{L('base fare', 'न्यूनतम किराया')}</div>
            </div>
          </div>
        </div>

        {/* Supported modes */}
        <div className="text-sm text-gray-600 mt-4">
          {L('Available for:', 'उपलब्ध:')}{' '}
          {[vehicle.supportsTrip && L('in-city trips', 'शहर की यात्रा'), vehicle.supportsHire && L('day hire & outstation', 'दिन भर और बाहर की यात्रा')]
            .filter(Boolean).join(' · ') || L('bookings', 'बुकिंग')}
        </div>

        <button onClick={book} className="btn-primary w-full mt-6 !py-3.5 text-base">{L('Book this vehicle', 'यह गाड़ी बुक करें')}</button>
      </div>
    </div>
  );
}
