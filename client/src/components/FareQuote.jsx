// Standalone "Estimate my fare" widget — no login needed. Uses the public
// estimate API. Visitors pick a vehicle + trip type + distance (or a quick
// route preset) and see an instant range, then can jump to booking.

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { tripAPI } from '../services/api';
import { useLang } from '../services/i18n';
import Icon from '../ui/Icon';
import { shareLink, SITE_URL } from '../services/share';

const VEHICLE_TYPES = ['car', 'auto', 'tempo', 'bus', 'truck', 'bike'];

// A few popular routes with approx one-way km, for quick presets. Includes
// airport runs (Darbhanga & Muzaffarpur → Darbhanga Airport) that people search.
const PRESETS = [
  ['Patna', 140],
  ['Madhubani', 40],
  ['Muzaffarpur', 65],
  ['Janakpur', 60],
  ['Muzaffarpur → DBR Airport', 70],
  ['DBR Airport (city)', 8],
];

export default function FareQuote() {
  const navigate = useNavigate();
  const lang = useLang();
  const [vehicleType, setVehicleType] = useState('car');
  const [tripType, setTripType] = useState('one-way');
  const [distanceKm, setDistanceKm] = useState('');
  const [estimate, setEstimate] = useState(null);

  useEffect(() => {
    const km = Number(distanceKm);
    if (!km || km <= 0) { setEstimate(null); return; }
    let active = true;
    tripAPI
      .estimate({ mode: 'outstation', vehicleType, distanceKm: km, tripType })
      .then((r) => active && setEstimate(r.data.estimate))
      .catch(() => active && setEstimate(null));
    return () => { active = false; };
  }, [vehicleType, tripType, distanceKm]);

  const shareFare = () => {
    const range = `₹${estimate.low.toLocaleString('en-IN')} – ₹${estimate.high.toLocaleString('en-IN')}`;
    const text = `MithilaVahan: ${vehicleType} ${tripType}, ${distanceKm} km, approx. ${range}. Indicative; the driver confirms the final fare.`;
    return shareLink({ title: 'MithilaVahan fare', text, url: `${SITE_URL}/fares?utm_source=share&utm_medium=fare`, from: 'fare' });
  };
  const label = lang === 'hi'
    ? { title: 'किराया अनुमान लगाएँ', vehicle: 'वाहन', dist: 'दूरी (किमी, एक तरफ़)', oneway: 'वन-वे', round: 'राउंड-ट्रिप', book: 'बुक करें', hint: 'त्वरित रूट:' }
    : { title: 'Estimate your fare', vehicle: 'Vehicle', dist: 'Distance (km, one-way)', oneway: 'One-way', round: 'Round-trip', book: 'Book now', hint: 'Quick routes:' };

  return (
    <div className="card p-5 sm:p-6 max-w-md mx-auto shadow-lift">
      <h3 className="font-display font-bold text-xl mb-3 flex items-center gap-2"><span className="grid place-items-center w-8 h-8 rounded-lg bg-brand-50 text-brand-600"><Icon name="rupee" className="w-4 h-4" /></span>{label.title}</h3>

      {/* Quick route presets */}
      <div className="flex flex-wrap gap-2 mb-3">
        <span className="text-xs text-ink-900/60 self-center">{label.hint}</span>
        {PRESETS.map(([name, km]) => (
          <button
            key={name}
            type="button"
            onClick={() => setDistanceKm(String(km))}
            className="chip !py-1.5 !text-[13px]"
          >
            {lang === 'hi' ? ({ 'Muzaffarpur → DBR Airport': 'मुज़फ़्फ़रपुर → DBR एयरपोर्ट', 'DBR Airport (city)': 'DBR एयरपोर्ट (शहर से)' }[name] || name) : name} ({km}km)
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold mb-1 text-ink-900/55">{label.vehicle}</label>
          <select aria-label={label.vehicle} value={vehicleType} onChange={(e) => setVehicleType(e.target.value)} className="input capitalize">
            {VEHICLE_TYPES.map((t) => <option key={t} value={t} className="capitalize">{t}</option>)}
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold mb-1 text-ink-900/55">{label.dist}</label>
          <input type="number" min={1} value={distanceKm} onChange={(e) => setDistanceKm(e.target.value)}
            placeholder="e.g. 140" className="input" />
        </div>
      </div>

      <div className="flex rounded-xl border border-ink-900/15 overflow-hidden mt-3">
        {[['one-way', label.oneway], ['round-trip', label.round]].map(([val, lbl]) => (
          <button key={val} type="button" onClick={() => setTripType(val)}
            className={`flex-1 py-2 text-sm font-medium transition ${tripType === val ? 'bg-brand-600 text-white' : 'bg-white text-ink-900/60 hover:bg-brand-50'}`}>
            {lbl}
          </button>
        ))}
      </div>

      {estimate && estimate.high > 0 && (
        <div className="bg-leaf-50 border border-leaf-500/25 rounded-xl p-3.5 text-center mt-3">
          <div className="font-display text-3xl font-extrabold text-leaf-700">
            ₹{estimate.low.toLocaleString('en-IN')} – ₹{estimate.high.toLocaleString('en-IN')}
          </div>
          <div className="text-xs text-ink-900/55 mt-0.5">
            {lang === 'hi' ? 'अनुमानित — ड्राइवर अंतिम किराया तय करता है' : 'Indicative — the driver confirms the final fare'}
          </div>
        </div>
      )}

      {estimate && estimate.high > 0 && (
        <button type="button" className="btn-outline w-full mt-3" onClick={shareFare}>
          <Icon name="share" className="w-4 h-4" /> {lang === 'hi' ? 'यह किराया शेयर करें' : 'Share this fare'}
        </button>
      )}
      <button
        onClick={() => navigate('/book?mode=outstation')}
        className="btn-primary w-full mt-3"
      >
        {label.book} <Icon name="arrow" className="w-4 h-4" />
      </button>
    </div>
  );
}
