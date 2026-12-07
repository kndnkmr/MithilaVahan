// Admin edits a vehicle: model, registration, seats, rates, class, features, luxury/active, and photo removal.
// It does not change the approval status (use Approve / Reject for that).
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI } from '../../services/api';
import { ModalWrapper } from '../Modal';
import VehicleClassFields from '../VehicleClassFields';
export default function EditVehicleModal({ vehicle, onClose, onDone }) {
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!vehicle) return;
    setF({
      model: vehicle.model || '', registrationNumber: vehicle.registrationNumber || '', city: vehicle.city || '',
      capacity: vehicle.capacity || 1, perKmRate: vehicle.perKmRate || '', perDayRate: vehicle.perDayRate || '', baseFare: vehicle.baseFare || '',
      isLuxury: !!vehicle.isLuxury, isActive: vehicle.isActive !== false, category: vehicle.category || '', features: vehicle.features || [],
      photos: vehicle.photos || [],
    });
  }, [vehicle]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    try {
      await adminAPI.editVehicle(vehicle._id, {
        ...f, capacity: Number(f.capacity) || 1, perKmRate: Number(f.perKmRate) || 0, perDayRate: Number(f.perDayRate) || 0, baseFare: Number(f.baseFare) || 0,
      });
      toast.success('Vehicle updated');
      onDone?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save');
    } finally { setBusy(false); }
  };
  const Field = ({ label, children }) => <label className="block"><span className="block text-xs font-semibold mb-1 text-ink-900/55">{label}</span>{children}</label>;
  return (
    <ModalWrapper open={!!vehicle} onClose={onClose}>
      {vehicle && f && (
        <form onSubmit={save} className="p-5 space-y-3">
          <h3 className="font-display text-xl font-bold capitalize">Edit {vehicle.type} · {vehicle.model}</h3>
          <p className="text-xs text-ink-900/60">Owner: {vehicle.owner?.name}. Changes show to riders straight away; the approval status stays as it is.</p>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Model"><input className="input" value={f.model} onChange={set('model')} required /></Field>
            <Field label="Registration no."><input className="input uppercase" value={f.registrationNumber} onChange={set('registrationNumber')} required /></Field>
            <Field label="City"><input className="input" value={f.city} onChange={set('city')} required /></Field>
            <Field label="Seats"><input className="input" type="number" min={1} value={f.capacity} onChange={set('capacity')} /></Field>
            <Field label="₹ per km"><input className="input" type="number" min={0} value={f.perKmRate} onChange={set('perKmRate')} /></Field>
            <Field label="₹ per day"><input className="input" type="number" min={0} value={f.perDayRate} onChange={set('perDayRate')} /></Field>
            <Field label="₹ base fare"><input className="input" type="number" min={0} value={f.baseFare} onChange={set('baseFare')} /></Field>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-1.5">
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#e07a2f]" checked={f.isLuxury} onChange={set('isLuxury')} /> Premium / luxury</label>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="accent-[#e07a2f]" checked={f.isActive} onChange={set('isActive')} /> Listed (uncheck to hide)</label>
          </div>
          <VehicleClassFields type={vehicle.type} category={f.category} features={f.features} onChange={(c) => setF((x) => ({ ...x, ...c }))} />
          {f.photos.length > 0 && (
            <div>
              <div className="text-xs font-semibold mb-1 text-ink-900/55">Photos (tap × to remove a bad one)</div>
              <div className="flex flex-wrap gap-2">
                {f.photos.map((p) => (
                  <div key={p} className="relative">
                    <img src={p} alt="" className="w-20 h-16 object-cover rounded-lg border border-ink-900/10" />
                    <button type="button" aria-label="Remove photo" onClick={() => setF((x) => ({ ...x, photos: x.photos.filter((y) => y !== p) }))}
                      className="absolute -top-1.5 -right-1.5 w-6 h-6 rounded-full bg-red-600 text-white text-sm leading-none">×</button>
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={onClose} className="btn-outline !py-2 !px-4 text-sm">Cancel</button>
            <button disabled={busy} className="btn-primary !py-2 !px-4 text-sm">{busy ? 'Saving…' : 'Save changes'}</button>
          </div>
        </form>
      )}
    </ModalWrapper>
  );
}
