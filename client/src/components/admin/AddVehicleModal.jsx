// Admin adds a vehicle for a driver (e.g. a driver who sent photos on WhatsApp). It is approved straight away.
import { useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import { ModalWrapper } from '../Modal';
import VehicleClassFields from '../VehicleClassFields';

const TYPES = ['car', 'auto', 'tempo', 'bus', 'truck', 'bike'];

export default function AddVehicleModal({ driver, onClose, onDone }) {
  const [f, setF] = useState({ type: 'car', model: '', registrationNumber: '', capacity: 4, city: driver?.city || '', perKmRate: '', perDayRate: '', baseFare: '', isLuxury: false, category: '', features: [] });
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      const r = await adminAPI.addVehicleForDriver(driver._id, f);
      toast.success(r.data.message);
      onDone?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not add');
    } finally {
      setBusy(false);
    }
  };
  return (
    <ModalWrapper open={!!driver} onClose={onClose}>
      {driver && (
        <form onSubmit={save} className="p-5 space-y-3">
          <h3 className="font-display text-xl font-bold">Add a vehicle for {driver.name}</h3>
          <div className="grid grid-cols-2 gap-3">
            <select aria-label="Vehicle type" className="input capitalize" value={f.type} onChange={set('type')}>{TYPES.map((t) => <option key={t} value={t}>{t}</option>)}</select>
            <input className="input" value={f.model} onChange={set('model')} placeholder="Model, e.g. Swift Dzire" required />
            <input className="input uppercase" value={f.registrationNumber} onChange={set('registrationNumber')} placeholder="Registration no." required />
            <input className="input" type="number" min={1} value={f.capacity} onChange={set('capacity')} placeholder="Seats" />
            <input className="input" value={f.city} onChange={set('city')} placeholder="City" required />
            <input className="input" type="number" min={0} value={f.perKmRate} onChange={set('perKmRate')} placeholder="₹ per km" />
            <input className="input" type="number" min={0} value={f.perDayRate} onChange={set('perDayRate')} placeholder="₹ per day" />
            <input className="input" type="number" min={0} value={f.baseFare} onChange={set('baseFare')} placeholder="₹ base fare" />
          </div>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#e07a2f]" checked={f.isLuxury} onChange={set('isLuxury')} /> Premium / luxury</label>
          <VehicleClassFields type={f.type} category={f.category} features={f.features} onChange={(c) => setF((x) => ({ ...x, ...c }))} />
          <p className="text-xs text-ink-900/60">It is approved immediately and shows to riders. The driver can add photos later.</p>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-outline !py-2 !px-4 text-sm">Cancel</button>
            <button disabled={busy} className="btn-primary !py-2 !px-4 text-sm">{busy ? 'Adding…' : 'Add vehicle'}</button>
          </div>
        </form>
      )}
    </ModalWrapper>
  );
}
