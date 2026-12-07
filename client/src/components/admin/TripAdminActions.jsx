// Admin actions on one trip: assign (or reassign) a driver, or cancel it.
// Used by the "Needs help" tab and the "Trips" tab, so both stay identical.
import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { adminAPI, tripAPI } from '../../services/api';
import { ModalWrapper, PromptModal } from '../Modal';
import LoadingBlock from '../LoadingBlock';

function AssignModal({ trip, onClose, onDone }) {
  const [data, setData] = useState(null);
  const [driverId, setDriverId] = useState('');
  const [vehicleId, setVehicleId] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminAPI.tripCandidates(trip._id).then((r) => setData(r.data)).catch(() => setData({ drivers: [], vehicleType: trip.vehicleType }));
  }, [trip._id, trip.vehicleType]);

  const chosen = data?.drivers.find((d) => d._id === driverId);
  const pick = (d) => {
    setDriverId(d._id);
    const match = d.vehicles.find((v) => v.type === data.vehicleType);
    setVehicleId(match ? match._id : '');
  };
  const assign = async () => {
    setBusy(true);
    try {
      const r = await adminAPI.assignTrip(trip._id, { driverId, vehicleId: vehicleId || undefined });
      toast.success(r.data.message);
      onDone();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not assign');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="p-5">
      <h3 className="font-display text-xl font-bold">Assign a driver</h3>
      <p className="text-sm text-ink-900/60 mt-0.5 capitalize">{trip.vehicleType} · {trip.city} · {trip.pickup?.address}</p>
      <div className="mt-4 space-y-2">
        {!data && <LoadingBlock className="py-6" />}
        {data && data.drivers.length === 0 && (
          <p className="text-sm text-ink-900/60">No approved drivers in {trip.city} yet. Call a driver and ask them to accept it, or cancel the trip.</p>
        )}
        {data?.drivers.map((d) => {
          const fits = d.vehicles.some((v) => v.type === data.vehicleType);
          const on = driverId === d._id;
          return (
            <button key={d._id} type="button" onClick={() => pick(d)}
              className={`w-full text-left rounded-xl border p-3 transition ${on ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/25' : 'border-ink-900/10 hover:border-brand-400'}`}>
              <div className="flex items-center justify-between gap-2">
                <div className="font-semibold">{d.name}</div>
                <div className="flex items-center gap-1.5 text-xs">
                  {fits && <span className="rounded-full bg-leaf-50 text-leaf-700 px-2 py-0.5 font-semibold">has {data.vehicleType}</span>}
                  <span className={`inline-flex items-center gap-1 ${d.isOnline ? 'text-leaf-600' : 'text-ink-900/60'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${d.isOnline ? 'bg-leaf-500' : 'bg-ink-900/30'}`} />{d.isOnline ? 'online' : 'offline'}
                  </span>
                </div>
              </div>
              <div className="text-xs text-ink-900/55 mt-0.5">{d.phone} · {d.vehicles.length} vehicle{d.vehicles.length === 1 ? '' : 's'}</div>
            </button>
          );
        })}
      </div>
      {chosen && chosen.vehicles.length > 0 && (
        <div className="mt-3">
          <label className="block text-sm font-semibold mb-1.5">Vehicle (optional)</label>
          <select aria-label="Vehicle (optional)" className="input" value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
            <option value="">Driver chooses later</option>
            {chosen.vehicles.map((v) => <option key={v._id} value={v._id}>{v.type} · {v.model} · {v.registrationNumber}</option>)}
          </select>
        </div>
      )}
      <p className="text-xs text-ink-900/60 mt-3">The rider and the driver are notified. Call the driver to confirm they can take it.</p>
      <div className="flex justify-end gap-2 mt-4">
        <button onClick={onClose} className="btn-outline !py-2 !px-4 text-sm">Close</button>
        <button onClick={assign} disabled={!driverId || busy} className="btn-primary !py-2 !px-4 text-sm">{busy ? 'Assigning…' : 'Assign driver'}</button>
      </div>
    </div>
  );
}

export default function TripAdminActions({ trip, onChanged }) {
  const [assigning, setAssigning] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const open = ['requested', 'accepted'].includes(trip.status);
  if (!open) return null;

  const doCancel = async ({ reason }) => {
    setCancelling(false);
    try {
      await tripAPI.cancel(trip._id, { reason: reason || 'Cancelled by MithilaVahan support' });
      toast.success('Trip cancelled. Rider and driver were told.');
      onChanged?.();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not cancel');
    }
  };

  return (
    <>
      <button onClick={() => setAssigning(true)} className="btn-primary !py-1.5 !px-3 text-xs">
        {trip.status === 'accepted' ? 'Reassign driver' : 'Assign driver'}
      </button>
      <button onClick={() => setCancelling(true)} className="border border-red-300 text-red-600 text-xs font-semibold px-3 py-1.5 rounded-xl hover:bg-red-50 transition">Cancel trip</button>
      <ModalWrapper open={assigning} onClose={() => setAssigning(false)}>
        {assigning && <AssignModal trip={trip} onClose={() => setAssigning(false)} onDone={() => { setAssigning(false); onChanged?.(); }} />}
      </ModalWrapper>
      <PromptModal
        open={cancelling}
        title="Cancel this trip?"
        description="Both the rider and the driver (if any) are notified."
        fields={[{ name: 'reason', label: 'Reason (shown to them)', type: 'textarea', placeholder: 'e.g. No driver available at this time' }]}
        submitText="Cancel trip"
        cancelText="Keep trip"
        onCancel={() => setCancelling(false)}
        onSubmit={doCancel}
      />
    </>
  );
}
