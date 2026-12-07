import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { tripAPI } from '../services/api';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useT, useLang } from '../services/i18n';
import { getSocket } from '../services/socket';
import { getCoordinates } from '../services/location';
import TripCard from '../components/TripCard';
import LiveTripMap from '../components/LiveTripMap';
import EmergencyContact from '../components/EmergencyContact';
import { ConfirmModal, PromptModal } from '../components/Modal';
import Icon from '../ui/Icon';
import VehicleArt from '../ui/VehicleArt';

// Build a wa.me link (free, no API).
function waLink(phone, text) {
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);
  return `https://wa.me/91${digits}?text=${encodeURIComponent(text)}`;
}

// Shown during a slow load — after a few seconds, explains the free-tier wake-up.
function SlowHint() {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setShow(true), 4000);
    return () => clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <p className="text-center text-xs text-gray-500 mt-4">
      Taking a little longer than usual — starting up the server. This is quick after the first load.
    </p>
  );
}

export default function MyTrips() {
  const lang0 = useLang();
  const L = (en, hi) => (lang0 === 'hi' ? hi : en);
  const { user } = useAuth();
  const t = useT();
  const navigate = useNavigate();
  const [trips, setTrips] = useState([]);
  // Latest driver location per trip: { [tripId]: [lng, lat] }
  const [driverLocations, setDriverLocations] = useState({});
  const [loading, setLoading] = useState(true);
  // Modal state — each holds the target trip (or null when closed).
  const [cancelTrip, setCancelTrip] = useState(null);
  const [rateTrip, setRateTrip] = useState(null);
  const [sosTrip, setSosTrip] = useState(null);
  const [sosBusy, setSosBusy] = useState(false);

  const load = () => {
    tripAPI.mine()
      .then((res) => setTrips(res.data.trips))
      .catch(() => toast.error(L('Could not load trips', 'यात्राएँ लोड नहीं हुईं')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // Live updates: when a trip we're involved in changes, refresh it.
    const socket = getSocket();
    if (socket) {
      const onUpdate = (updated) => {
        setTrips((prev) => {
          const exists = prev.some((t) => t._id === updated._id);
          return exists ? prev.map((t) => (t._id === updated._id ? updated : t)) : [updated, ...prev];
        });
      };
      // Live driver location for a trip this rider is on.
      const onDriverLocation = ({ tripId, lng, lat }) => {
        setDriverLocations((prev) => ({ ...prev, [tripId]: [lng, lat] }));
      };
      socket.on('trip:updated', onUpdate);
      socket.on('trip:driver-location', onDriverLocation);
      return () => {
        socket.off('trip:updated', onUpdate);
        socket.off('trip:driver-location', onDriverLocation);
      };
    }
  }, []);

  const handleAction = async (action, trip) => {
    // Actions that need input/confirmation open a modal instead of blocking prompts.
    if (action === 'cancel') return setCancelTrip(trip);
    if (action === 'rate') return setRateTrip(trip);
    try {
      if (action === 'claim-paid') {
        await tripAPI.claimPaid(trip._id);
        toast.success(L('Marked as paid. The driver will confirm.', 'भुगतान दर्ज हुआ। ड्राइवर पुष्टि करेगा।'));
      } else if (action === 'confirm-payment') {
        await tripAPI.confirmPayment(trip._id);
        toast.success(L('Payment confirmed.', 'भुगतान की पुष्टि हुई।'));
      }
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || L('Action failed', 'नहीं हो पाया'));
    }
  };

  // --- Modal confirm handlers ---
  const doCancel = async (values) => {
    const trip = cancelTrip;
    setCancelTrip(null);
    try {
      await tripAPI.cancel(trip._id, { reason: values.reason || '' });
      toast.success(L('Trip cancelled', 'यात्रा रद्द हुई'));
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || L('Failed to cancel', 'रद्द नहीं हो पाई'));
    }
  };

  const doRate = async (values) => {
    const trip = rateTrip;
    const rating = Number(values.rating);
    if (!rating || rating < 1 || rating > 5) return toast.error(L('Enter a rating 1-5', '1 से 5 के बीच रेटिंग दें'));
    setRateTrip(null);
    try {
      await tripAPI.rate(trip._id, { rating, review: values.review || '' });
      toast.success(L('Thanks for rating!', 'रेटिंग के लिए धन्यवाद!'));
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || L('Failed to rate', 'रेटिंग नहीं हो पाई'));
    }
  };

  const shareUrl = (trip) => `${window.location.origin}/t/${trip.shareToken}`;

  // Open a WhatsApp share of the live trip link (to anyone).
  const shareTrip = (trip) => {
    if (!trip.shareToken) return toast.error(L('Trip link not ready yet', 'ट्रिप लिंक अभी तैयार नहीं'));
    const msg = `Follow my MithilaVahan trip live: ${shareUrl(trip)}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  };

  // SOS: confirmed via modal, then flag the trip on the server (alerts admin)
  // and open a pre-filled WhatsApp alert to the rider's emergency contact.
  const doSos = async () => {
    if (sosBusy) return; // guard against double-taps on a safety action
    const trip = sosTrip;
    setSosTrip(null);
    setSosBusy(true);
    const coords = await getCoordinates();
    const [lng, lat] = coords || [];
    try {
      await tripAPI.sos(trip._id, coords ? { lng, lat } : {});
      toast.success(L('SOS raised. Alerting your contact…', 'SOS दबाया गया। आपके संपर्क को बता रहे हैं…'));
      const link = shareUrl(trip);
      const locLine = coords ? ` My location: https://maps.google.com/?q=${lat},${lng}` : '';
      const msg = `🚨 SOS — I need help. I'm on a MithilaVahan ${trip.vehicleType} trip. Track me: ${link}.${locLine}`;
      if (user.emergencyContactPhone) {
        window.open(waLink(user.emergencyContactPhone, msg), '_blank');
      } else {
        toast(L('Set an emergency contact below to alert them automatically next time.', 'अगली बार अपने-आप सूचना के लिए नीचे आपातकालीन संपर्क जोड़ें।'), { duration: 5000 });
      }
    } catch (err) {
      toast.error(err.response?.data?.message || L('Could not raise SOS', 'SOS नहीं हो पाया'));
    } finally {
      setSosBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold mb-6">{t('myTripsTitle')}</h1>
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="card p-4 animate-pulse">
              <div className="h-4 bg-gray-200 rounded w-1/3 mb-3" />
              <div className="h-3 bg-gray-100 rounded w-2/3 mb-2" />
              <div className="h-3 bg-gray-100 rounded w-1/2" />
            </div>
          ))}
        </div>
        <SlowHint />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold mb-6">{t('myTripsTitle')}</h1>

      {/* Rider safety: emergency contact (used by the SOS button) */}
      {user.role === 'rider' && <EmergencyContact user={user} />}

      {trips.length === 0 ? (
        <div className="card text-center px-6 py-12">
          <div className="mx-auto w-40 text-brand-500 mb-4"><VehicleArt type="car" /></div>
          <p className="font-display text-xl font-bold mb-1">{t('noTripsYet')}</p>
          <p className="text-ink-900/55 text-sm mb-5">{L('Your rides will show up here, with live status.', 'आपकी यात्राएँ यहाँ लाइव स्थिति के साथ दिखेंगी।')}</p>
          {user.role === 'rider' && (
            <button onClick={() => navigate('/book')} className="btn-primary inline-flex">
              {t('bookYourFirstRide')} <Icon name="arrow" className="w-4 h-4" />
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {trips.map((tr) => {
            const active = ['accepted', 'started'].includes(tr.status);
            const showMap = user.role === 'rider' && active;
            return (
              <div key={tr._id} className="space-y-2">
                <TripCard trip={tr} role={user.role} onAction={handleAction} />

                {/* Safety controls: only for the rider, only on an active trip */}
                {user.role === 'rider' && active && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => shareTrip(tr)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 border border-brand-500 text-brand-700 text-sm py-2.5 rounded-xl font-semibold hover:bg-brand-50 transition"
                    >
                      <Icon name="share" className="w-4 h-4" /> {t('shareTrip')}
                    </button>
                    <button
                      onClick={() => setSosTrip(tr)}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 bg-red-600 text-white text-sm py-2.5 rounded-xl font-semibold hover:bg-red-700 active:scale-[0.98] transition"
                    >
                      <Icon name="alert" className="w-4 h-4" /> {t('sos')}
                    </button>
                  </div>
                )}

                {showMap && (
                  <LiveTripMap
                    driver={driverLocations[tr._id] || null}
                    pickup={
                      tr.pickup?.coordinates &&
                      !(tr.pickup.coordinates[0] === 0 && tr.pickup.coordinates[1] === 0)
                        ? tr.pickup.coordinates
                        : null
                    }
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Modals */}
      <PromptModal
        open={!!cancelTrip}
        title={t('cancelTripTitle')}
        description={cancelTrip?.status === 'accepted' ? t('cancelAcceptedDesc') : t('cancelTripDesc')}
        fields={[cancelTrip?.status === 'accepted'
          ? { name: 'reason', label: t('reasonRequired'), type: 'textarea', placeholder: 'e.g. Plan changed', required: true }
          : { name: 'reason', label: t('reasonOptional'), type: 'textarea', placeholder: 'e.g. Plan changed' }]}
        submitText={t('cancelTripTitle')}
        cancelText={t('keepTrip')}
        onCancel={() => setCancelTrip(null)}
        onSubmit={doCancel}
      />

      <PromptModal
        open={!!rateTrip}
        title={t('rateYourDriver')}
        description={t('howWasTrip')}
        fields={[
          { name: 'rating', label: t('ratingField'), type: 'number', min: 1, max: 5, required: true, placeholder: '5' },
          { name: 'review', label: t('commentOptional'), type: 'textarea', placeholder: 'Anything to add?' },
        ]}
        submitText={t('submitRating')}
        onCancel={() => setRateTrip(null)}
        onSubmit={doRate}
      />

      <ConfirmModal
        open={!!sosTrip}
        title={t('raiseSosTitle')}
        message={t('sosWarning')}
        confirmText={t('raiseSos')}
        cancelText={t('cancel')}
        variant="danger"
        onCancel={() => setSosTrip(null)}
        onConfirm={doSos}
      />
    </div>
  );
}
