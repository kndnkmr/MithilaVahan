// Public, no-login trip-tracking page. Opened from a shared link (/t/:token).
// Shows minimal safe info + a live map, polling the public endpoint.

import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { tripAPI } from '../services/api';
import LiveTripMap from '../components/LiveTripMap';
import LoadingBlock from '../components/LoadingBlock';

// Whoever opens a shared link has not chosen a language, so labels show English and Hindi together.
const STATUS_LABEL = {
  accepted: 'Driver on the way / ड्राइवर रास्ते में है',
  started: 'Trip in progress / यात्रा चल रही है',
  completed: 'Trip completed / यात्रा पूरी हुई',
  cancelled: 'Trip cancelled / यात्रा रद्द हुई',
  requested: 'Finding a driver / ड्राइवर ढूँढ रहे हैं',
};

export default function SharedTrip() {
  const { token } = useParams();
  const [trip, setTrip] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let stop = false;
    const load = () =>
      tripAPI
        .shared(token)
        .then((res) => !stop && setTrip(res.data.trip))
        .catch(() => !stop && setError('This trip link is invalid or has expired. / यह ट्रिप लिंक गलत है या इसकी अवधि खत्म हो गई है।'));

    load();
    // Poll every 8s (public page has no socket auth).
    const id = setInterval(load, 8000);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [token]);

  if (error) {
    return <div className="max-w-md mx-auto px-4 py-16 text-center text-gray-500">{error}</div>;
  }
  if (!trip) {
    return <LoadingBlock label="Loading trip… / ट्रिप लोड हो रही है…" />;
  }

  const active = ['accepted', 'started'].includes(trip.status);

  return (
    <div className="max-w-md mx-auto px-4 py-8">
      <div className="text-center mb-4">
        <div className="text-brand-600 font-bold text-lg">MithilaVahan</div>
        <div className="text-gray-500 text-sm">Live trip tracking / लाइव ट्रिप ट्रैकिंग</div>
      </div>

      {trip.sosActive && (
        <div className="bg-red-600 text-white text-center text-sm font-medium rounded-md p-2 mb-3">
          🚨 The rider has raised an SOS on this trip. / यात्री ने इस ट्रिप पर SOS दबाया है।
        </div>
      )}

      <div className="bg-white border rounded-lg p-4 mb-3">
        <div className="text-lg font-semibold">{STATUS_LABEL[trip.status] || trip.status}</div>
        <div className="text-sm text-gray-600 mt-2 space-y-0.5">
          <div className="capitalize">Vehicle / गाड़ी: {trip.vehicleType}
            {trip.vehicle?.model ? ` · ${trip.vehicle.model}` : ''}
            {trip.vehicle?.plate ? ` (${trip.vehicle.plate})` : ''}
          </div>
          {trip.driverName && (
            <div>
              Driver / ड्राइवर: {trip.driverName}
              {trip.driverRating > 0 && <span className="text-gray-400"> · ★ {trip.driverRating}</span>}
            </div>
          )}
          {trip.pickup && <div>Pickup / पिकअप: {trip.pickup}</div>}
          {trip.mode === 'outstation' && trip.destination && <div>To / गंतव्य: {trip.destination}</div>}
        </div>
      </div>

      {active && (
        <LiveTripMap driver={trip.driverLocation || null} pickup={trip.pickupCoordinates || null} />
      )}

      <p className="text-center text-xs text-gray-400 mt-4">
        Shared for safety. This page shows only trip status and live location.<br />सुरक्षा के लिए साझा किया गया। इस पेज पर सिर्फ़ ट्रिप की स्थिति और लाइव लोकेशन है।
      </p>
    </div>
  );
}
