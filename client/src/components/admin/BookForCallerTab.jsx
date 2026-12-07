// Admin "Book for caller": take a booking over the phone. If the caller has no account, one is created
// and the admin gets a temporary password to pass on (shown once). The trip is dispatched like any other.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI, cityAPI } from '../../services/api';
import PlaceInput from '../PlaceInput';

const MODES = [['trip', 'In-city'], ['outstation', 'Outstation'], ['airport', 'Airport'], ['hire', 'Hire by day']];
const TYPES = ['car', 'auto', 'tempo', 'bus', 'truck', 'bike'];
const AIRPORTS = ['Darbhanga Airport (DBR)', 'Patna Airport (PAT)', 'Gaya Airport (GAY)'];
const EMPTY = { phone: '', name: '', city: '', mode: 'trip', vehicleType: 'car', pickup: '', drop: '', destination: '', tripType: 'one-way',
  airportDirection: 'drop', airportName: AIRPORTS[0], days: 1, distanceKm: '', scheduledAt: '', paymentMode: 'cash', notes: '' };

export default function BookForCallerTab({ onChanged }) {
  const [cities, setCities] = useState([]);
  const [f, setF] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.value }));
  useEffect(() => { cityAPI.list().then((r) => setCities(r.data.cities)).catch(() => {}); }, []);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const body = {
        phone: f.phone, name: f.name || undefined, city: f.city, mode: f.mode, vehicleType: f.vehicleType,
        pickup: { address: f.pickup }, drop: f.drop ? { address: f.drop } : undefined,
        destination: f.mode === 'outstation' ? f.destination : undefined, tripType: f.tripType,
        airportDirection: f.mode === 'airport' ? f.airportDirection : undefined, airportName: f.mode === 'airport' ? f.airportName : undefined,
        days: f.mode === 'hire' ? Number(f.days) || 1 : undefined, distanceKm: f.distanceKm ? Number(f.distanceKm) : undefined,
        scheduledAt: f.scheduledAt ? new Date(f.scheduledAt).toISOString() : undefined, paymentMode: f.paymentMode, notes: f.notes,
      };
      const r = await adminAPI.bookForCaller(body);
      setResult(r.data);
      toast.success(r.data.message);
      onChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not book');
    } finally {
      setBusy(false);
    }
  };

  if (result) {
    const digits = String(result.rider.phone).replace(/\D/g, '').slice(-10);
    const msg = result.newAccount
      ? `Hi ${result.rider.name}, your MithilaVahan ride is booked. Track it at https://www.mithilavahan.in/login with phone ${digits} and password ${result.tempPassword} (please change it after logging in). We will contact you shortly.`
      : `Hi ${result.rider.name}, your MithilaVahan ride is booked. Track it in My Trips at https://www.mithilavahan.in/trips. We will contact you shortly.`;
    return (
      <div className="card p-5 max-w-xl">
        <h3 className="font-display text-xl font-bold text-leaf-700">{result.message}</h3>
        <p className="text-sm mt-2">{result.rider.name} · {result.rider.phone}</p>
        {result.newAccount && (
          <div className="mt-3 rounded-xl bg-amber-50 border border-amber-200 p-3 text-sm">
            Temporary password: <b className="font-mono text-base">{result.tempPassword}</b>
            <div className="text-xs text-amber-800 mt-1">Shown only now. Share it by WhatsApp below.</div>
          </div>
        )}
        <div className="mt-4 flex flex-wrap gap-2">
          <a href={`https://wa.me/91${digits}?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer" className="inline-flex items-center rounded-xl bg-[#0F7A41] text-white text-sm font-semibold px-4 py-2">Send on WhatsApp</a>
          <button onClick={() => { setResult(null); setF(EMPTY); }} className="btn-outline !py-2 !px-4 text-sm">Book another</button>
        </div>
        <p className="text-xs text-ink-900/60 mt-3">The trip is now open to drivers. Find it in Needs help or Trips to assign a driver.</p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} className="card p-5 space-y-3.5 max-w-xl">
      <div>
        <h3 className="font-display text-xl font-bold">Book for a caller</h3>
        <p className="text-sm text-ink-900/60">For people who phone or WhatsApp instead of using the site.</p>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className="block text-sm font-semibold mb-1">Caller's mobile</label>
          <input className="input" inputMode="numeric" maxLength={10} value={f.phone} onChange={set('phone')} placeholder="10-digit mobile" required /></div>
        <div><label className="block text-sm font-semibold mb-1">Name <span className="text-ink-900/60 font-normal">(needed for a new caller)</span></label>
          <input className="input" value={f.name} onChange={set('name')} /></div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className="block text-sm font-semibold mb-1">City</label>
          <select aria-label="City" className="input" value={f.city} onChange={set('city')} required>
            <option value="">Select city</option>{cities.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
          </select></div>
        <div><label className="block text-sm font-semibold mb-1">Vehicle</label>
          <select aria-label="Vehicle type" className="input capitalize" value={f.vehicleType} onChange={set('vehicleType')}>{TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select></div>
      </div>
      <div className="flex rounded-xl border border-ink-900/15 overflow-hidden">
        {MODES.map(([v, l]) => (
          <button key={v} type="button" onClick={() => setF((x) => ({ ...x, mode: v }))}
            className={`flex-1 py-2 text-sm font-medium transition ${f.mode === v ? 'bg-brand-600 text-white' : 'bg-white text-ink-900/60 hover:bg-brand-50'}`}>{l}</button>
        ))}
      </div>
      {f.mode === 'airport' && (
        <div className="grid sm:grid-cols-2 gap-3">
          <select aria-label="Airport direction" className="input" value={f.airportDirection} onChange={set('airportDirection')}><option value="drop">Going to the airport</option><option value="pickup">Coming from the airport</option></select>
          <select aria-label="Airport" className="input" value={f.airportName} onChange={set('airportName')}>{AIRPORTS.map((a) => <option key={a}>{a}</option>)}</select>
        </div>
      )}
      <div><label className="block text-sm font-semibold mb-1">Pickup address</label>
        <PlaceInput value={f.pickup} onChange={(v) => setF((x) => ({ ...x, pickup: v }))} city={f.city} required placeholder="e.g. Tower Chowk, Darbhanga" ariaLabel="Pickup" /></div>
      {f.mode === 'trip' && <div><label className="block text-sm font-semibold mb-1">Drop address</label><input className="input" value={f.drop} onChange={set('drop')} /></div>}
      {f.mode === 'outstation' && (
        <div className="grid sm:grid-cols-2 gap-3">
          <PlaceInput value={f.destination} onChange={(v) => setF((x) => ({ ...x, destination: v }))} city={f.city} kind="town" placeholder="Destination, e.g. Patna" ariaLabel="Destination" required />
          <select aria-label="Trip type" className="input" value={f.tripType} onChange={set('tripType')}><option value="one-way">One-way</option><option value="round-trip">Round-trip</option></select>
        </div>
      )}
      {f.mode === 'hire' && <div><label className="block text-sm font-semibold mb-1">Number of days</label><input className="input" type="number" min={1} value={f.days} onChange={set('days')} /></div>}
      <div className="grid sm:grid-cols-2 gap-3">
        <div><label className="block text-sm font-semibold mb-1">When <span className="text-ink-900/60 font-normal">(blank = now)</span></label>
          <input className="input" type="datetime-local" value={f.scheduledAt} onChange={set('scheduledAt')} /></div>
        <div><label className="block text-sm font-semibold mb-1">Approx. distance, km <span className="text-ink-900/60 font-normal">(optional)</span></label>
          <input className="input" type="number" min={0} value={f.distanceKm} onChange={set('distanceKm')} /></div>
      </div>
      <div className="grid sm:grid-cols-2 gap-3">
        <select aria-label="Payment" className="input" value={f.paymentMode} onChange={set('paymentMode')}><option value="cash">Pays cash</option><option value="upi">Pays by UPI</option></select>
        <input className="input" value={f.notes} onChange={set('notes')} placeholder="Notes for the driver (optional)" />
      </div>
      <button disabled={busy} className="btn-primary !py-3 w-full">{busy ? 'Booking…' : 'Book this ride'}</button>
    </form>
  );
}
