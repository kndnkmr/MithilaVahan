import { useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { driverAPI, tripAPI, vehicleAPI, cityAPI, uploadAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useT, pickLang } from '../services/i18n';
import { getSocket } from '../services/socket';
import { watchCoordinates } from '../services/location';
import TripCard from '../components/TripCard';
import OnboardingChecklist from '../components/OnboardingChecklist';
import PromoteMe from '../components/PromoteMe';
import VehicleClassFields from '../components/VehicleClassFields';
import { PromptModal } from '../components/Modal';
import VehicleArt from '../ui/VehicleArt';
import useAutoDraft from '../services/useAutoDraft';
import { loadDraft, clearDraft, HOUR } from '../services/drafts';

const VEHICLE_TYPES = ['car', 'auto', 'tempo', 'bus', 'truck', 'bike'];

// Tiny inline SVG shown if an uploaded image fails to load (so it degrades to a
// neat "image" glyph instead of a broken-image icon). Data URI = always loads.
const FALLBACK_DOC =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="56" height="56"><rect width="56" height="56" fill="%23f3f4f6"/><text x="28" y="34" font-size="22" text-anchor="middle" fill="%239ca3af">🖼️</text></svg>'
  );

export default function DriverDashboard() {
  const { user, updateUser } = useAuth();
  const L = useT();
  const [tab, setTab] = useState('requests');
  const [online, setOnline] = useState(user?.isOnline || false);
  const [togglingOnline, setTogglingOnline] = useState(false);
  const contentRef = useRef(null);

  // Switch tab AND scroll the content into view — so tapping a tab or an
  // onboarding "Do this" button brings the relevant form onto the screen
  // (important on mobile, where the form otherwise appears below the fold).
  const goToTab = (key) => {
    setTab(key);
    // wait for the new tab content to render, then scroll to it
    setTimeout(() => {
      contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  const [available, setAvailable] = useState([]);
  const [myTrips, setMyTrips] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [vehiclesLoaded, setVehiclesLoaded] = useState(false);
  const [cities, setCities] = useState([]);
  // Modal targets (null when closed)
  const [completeTrip, setCompleteTrip] = useState(null);
  const [cancelTrip, setCancelTrip] = useState(null);

  const approved = user?.driverStatus === 'approved';

  const loadAll = () => {
    tripAPI.mine().then((r) => setMyTrips(r.data.trips)).catch(() => {});
    vehicleAPI
      .mine()
      .then((r) => setVehicles(r.data.vehicles))
      .catch(() => {})
      .finally(() => setVehiclesLoaded(true));
    if (approved) tripAPI.available().then((r) => setAvailable(r.data.trips)).catch(() => {});
  };

  useEffect(() => {
    cityAPI.list().then((r) => setCities(r.data.cities)).catch(() => {});
    loadAll();

    // Real-time: new trip requests in the driver's city.
    const socket = getSocket();
    if (socket) {
      const addToAvailable = (trip) =>
        setAvailable((prev) => (prev.some((t) => t._id === trip._id) ? prev : [trip, ...prev]));

      // City-wide broadcast (fallback / keeps list fresh for everyone).
      const onNew = (trip) => addToAvailable(trip);
      // Targeted nearest-driver ping — louder toast since it's meant for you.
      const onNearby = (trip) => {
        addToAvailable(trip);
        toast(pickLang("Trip request near you. Accept fast! / आपके पास ट्रिप रिक्वेस्ट। जल्दी स्वीकार करें!"), { icon: '📍', duration: 6000 });
      };
      const onUpdate = (updated) => {
        setMyTrips((prev) => prev.map((t) => (t._id === updated._id ? updated : t)));
        // If a request was taken/cancelled, drop it from the available list.
        setAvailable((prev) => prev.filter((t) => t._id !== updated._id || updated.status === 'requested'));
      };
      socket.on('trip:new', onNew);
      socket.on('trip:nearby', onNearby);
      socket.on('trip:updated', onUpdate);
      return () => {
        socket.off('trip:new', onNew);
        socket.off('trip:nearby', onNearby);
        socket.off('trip:updated', onUpdate);
      };
    }
  }, []);

  // Stream location to the server (via driver:location) whenever it's useful:
  //  - while ONLINE, so nearest-driver dispatch has fresh coordinates
  //  - while on an ACTIVE trip (accepted/started), so the rider can watch the
  //    vehicle move on their map — even if the driver toggled offline meanwhile.
  const hasActiveTrip = myTrips.some((t) => ['accepted', 'started'].includes(t.status));
  useEffect(() => {
    if (!online && !hasActiveTrip) return;
    const socket = getSocket();
    if (!socket) return;
    const stop = watchCoordinates(([lng, lat]) => {
      socket.emit('driver:location', { lng, lat });
    });
    return stop;
  }, [online, hasActiveTrip]);

  const toggleOnline = async () => {
    if (togglingOnline) return; // guard against rapid double-clicks
    setTogglingOnline(true);
    try {
      const res = await driverAPI.setOnline(!online);
      setOnline(res.data.isOnline);
      updateUser({ isOnline: res.data.isOnline });
      toast.success(res.data.message);
      // Going online: pull open requests right away so the driver sees them
      // without waiting for the next socket ping.
      if (res.data.isOnline) loadAll();
      else setAvailable([]); // going offline: clear the stale requests list
    } catch (err) {
      toast.error(err.response?.data?.message || pickLang("Failed / नहीं हो पाया"));
    } finally {
      setTogglingOnline(false);
    }
  };

  const handleTripAction = async (action, trip) => {
    // Actions needing input open a modal.
    if (action === 'complete') return setCompleteTrip(trip);
    if (action === 'cancel') return setCancelTrip(trip);
    if (action === 'noshow') {
      if (!window.confirm(L('noShowConfirm'))) return;
      try {
        await tripAPI.cancel(trip._id, { reason: 'rider_no_show' });
        toast.success(L('noShow'));
        loadAll();
      } catch (err) {
        toast.error(err.response?.data?.message || pickLang("Failed / नहीं हो पाया"));
      }
      return;
    }
    try {
      if (action === 'accept') {
        // Prefer a matching approved vehicle if the driver has one.
        const match = vehicles.find((v) => v.type === trip.vehicleType && v.approvalStatus === 'approved');
        await tripAPI.accept(trip._id, { vehicleId: match?._id });
        setAvailable((prev) => prev.filter((t) => t._id !== trip._id));
        // Jump to "My trips" so the driver immediately sees Start/Complete for it.
        setTab('active');
        setTimeout(() => contentRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
        toast.success(pickLang("Trip accepted. Head to the pickup point. / ट्रिप स्वीकार हुई। पिकअप पर जाएँ।"));
      } else if (action === 'start') {
        await tripAPI.updateStatus(trip._id, { status: 'started' });
        toast.success(pickLang("Trip started. Drive to the drop, then tap Complete. / यात्रा शुरू। ड्रॉप तक जाएँ, फिर पूरा करें दबाएँ।"));
      } else if (action === 'confirm-payment') {
        await tripAPI.confirmPayment(trip._id);
        toast.success(pickLang("Payment confirmed / भुगतान की पुष्टि हुई"));
      }
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || pickLang("Action failed / नहीं हो पाया"));
    }
  };

  const doComplete = async (values) => {
    const trip = completeTrip;
    setCompleteTrip(null);
    try {
      const finalFare = Number(values.finalFare) || undefined;
      await tripAPI.updateStatus(trip._id, { status: 'completed', finalFare });
      toast.success(pickLang("Trip completed. Collect the fare, then confirm payment. / यात्रा पूरी। किराया लें, फिर भुगतान की पुष्टि करें।"));
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || pickLang("Failed / नहीं हो पाया"));
    }
  };

  const doCancel = async (values) => {
    const trip = cancelTrip;
    setCancelTrip(null);
    try {
      const r = await tripAPI.cancel(trip._id, { reason: values.reason || '' });
      toast.success(r.data.message || pickLang("Done / हो गया"));
      loadAll();
    } catch (err) {
      toast.error(err.response?.data?.message || pickLang("Failed / नहीं हो पाया"));
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 sm:py-8">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900 text-white p-5 sm:p-6 mb-6 shadow-lift">
        <div className="absolute inset-0 pattern-gold opacity-[0.07]" aria-hidden="true" />
        <div className="absolute -top-16 -right-10 w-48 h-48 rounded-full bg-brand-500/25 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center justify-between gap-4">
          <div className="min-w-0">
            <span className="eyebrow !text-brand-300">{user.name}</span>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold leading-tight mt-0.5">{L('driverDashboard')}</h1>
            {approved && (
              <p className="text-sm text-brand-100/75 mt-1">
                {online ? L('onlineHint') : L('offlineHint')}
              </p>
            )}
          </div>
          <button
            onClick={toggleOnline}
            disabled={!approved || togglingOnline}
            title={!approved ? pickLang("Available once your account is approved / अकाउंट मंज़ूर होने के बाद") : online ? pickLang("Tap to go offline / ऑफ़लाइन होने के लिए दबाएँ") : pickLang("Tap to go online / ऑनलाइन होने के लिए दबाएँ")}
            className={`shrink-0 pl-2 pr-4 py-2 rounded-full text-sm font-bold transition inline-flex items-center gap-2.5 disabled:opacity-50 disabled:cursor-not-allowed ${
              online ? 'bg-leaf-500 text-white shadow-[0_0_0_4px_rgba(47,158,99,.25)]' : 'bg-white/15 text-white hover:bg-white/25'
            }`}
          >
            <span className={`relative grid place-items-center w-6 h-6 rounded-full ${online ? 'bg-white' : 'bg-white/30'}`} aria-hidden="true">
              <span className={`w-2.5 h-2.5 rounded-full ${online ? 'bg-leaf-500' : 'bg-white/70'}`} />
              {online && <span className="absolute inset-0 rounded-full bg-white/60 animate-ping" />}
            </span>
            {togglingOnline ? L('saving') : online ? L('online') : L('goOnline')}
          </button>
        </div>
      </div>
      {/* Guided onboarding — shows until the driver is fully set up + approved.
          Wait for the vehicle list to load first, otherwise the checklist
          briefly shows "Add a vehicle" as incomplete on the empty initial
          state and then flickers away once vehicles arrive. */}
      {vehiclesLoaded && (
        <OnboardingChecklist user={user} vehicles={vehicles} onGoToTab={goToTab} />
      )}

      {/* Tabs — horizontally scrollable so they never clip on small phones */}
      <div className="flex gap-2 mb-4 text-sm overflow-x-auto pb-1">
        {[
          ['requests', L('tabRequests')],
          ['active', L('tabActive')],
          ['profile', L('tabProfile')],
          ['vehicles', L('tabVehicles')],
          ['payment', L('tabPayment')],
          ['promote', L('tabPromote')],
        ].map(([key, label]) => (
          <button
            key={key}
            onClick={() => goToTab(key)}
            className={`px-4 py-2 rounded-full whitespace-nowrap shrink-0 font-semibold transition ${
              tab === key ? 'bg-ink-900 text-white shadow-soft' : 'bg-white border border-ink-900/10 text-ink-900/65 hover:border-brand-400 hover:text-brand-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div ref={contentRef} className="scroll-mt-16">
      {tab === 'requests' && (
        <div className="space-y-3">
          {!approved ? (
            <p className="text-gray-500 text-sm">{L('approvalPending')}</p>
          ) : !online ? (
            <div className="card text-center px-6 py-10">
              <div className="mx-auto w-36 text-ink-900/25 mb-3"><VehicleArt type="car" /></div>
              <p className="text-ink-900/65 text-sm mb-4 max-w-xs mx-auto">{L('offlinePrompt')}</p>
              <button
                onClick={toggleOnline}
                disabled={togglingOnline}
                className="inline-flex items-center gap-2 bg-leaf-600 text-white px-6 py-2.5 rounded-full text-sm font-bold hover:bg-leaf-700 disabled:opacity-50 shadow-soft transition"
              >
                {togglingOnline ? L('saving') : L('goOnline')}
              </button>
            </div>
          ) : available.length === 0 ? (
            <div className="card text-center px-6 py-10">
              <div className="mx-auto w-36 text-brand-500 mb-3"><VehicleArt type="car" /></div>
              <p className="font-display text-lg font-bold">{L('noOpenRequests')}</p>
              <p className="text-ink-900/55 text-sm mt-1">{pickLang("New requests appear here instantly. / नई रिक्वेस्ट यहाँ तुरंत दिखेंगी।")}</p>
            </div>
          ) : (
            available.map((t) => (
              <TripCard key={t._id} trip={t} role="driver" onAction={handleTripAction} />
            ))
          )}
        </div>
      )}

      {tab === 'active' && (
        <div className="space-y-3">
          {myTrips.length === 0 ? (
            <p className="text-gray-500 text-sm">{L('noTripsYet')}</p>
          ) : (
            myTrips.map((t) => (
              <TripCard key={t._id} trip={t} role="driver" onAction={handleTripAction} />
            ))
          )}
        </div>
      )}

      {tab === 'vehicles' && (
        <VehiclesTab
          vehicles={vehicles}
          cities={cities}
          onChange={loadAll}
          onAdded={(v) => setVehicles((prev) => [v, ...prev])}
          defaultCity={user.city}
        />
      )}

      {tab === 'profile' && <ProfileTab user={user} updateUser={updateUser} cities={cities} />}

      {tab === 'payment' && <PaymentTab user={user} updateUser={updateUser} />}
      {tab === 'promote' && <PromoteMe />}
      </div>

      {/* Modals */}
      <PromptModal
        open={!!completeTrip}
        title={L('completeTripTitle')}
        description={L('completeTripDesc')}
        fields={[{
          name: 'finalFare', label: L('finalFare'), type: 'number', min: 0,
          defaultValue: completeTrip?.estimatedFare || '',
          placeholder: 'e.g. 150',
        }]}
        submitText={L('completeTripTitle')}
        onCancel={() => setCompleteTrip(null)}
        onSubmit={doComplete}
      />
      <PromptModal
        open={!!cancelTrip}
        title={L('dropOut')}
        description={L('dropOutDesc')}
        fields={[{ name: 'reason', label: L('reasonRequired'), type: 'textarea', placeholder: 'e.g. Vehicle issue', required: true }]}
        submitText={L('dropOut')}
        cancelText={L('keepTrip')}
        onCancel={() => setCancelTrip(null)}
        onSubmit={doCancel}
      />
    </div>
  );
}

// --- Profile & Documents sub-tab: city, WhatsApp, and verification documents ---
function ProfileTab({ user, updateUser, cities }) {
  const L = useT();
  // Restore unsaved edits (e.g. the driver left to take a photo of a document).
  const [saved] = useState(() => loadDraft('driverProfile', user.id, 7 * 24 * HOUR)?.data || {});
  const [restored] = useState(() => Object.keys(saved).length > 0);
  const [city, setCity] = useState(saved.city ?? (user.city || ''));
  const [whatsappNumber, setWhatsappNumber] = useState(saved.whatsappNumber ?? (user.whatsappNumber || ''));
  const [email, setEmail] = useState(saved.email ?? (user.email || ''));
  const [docs, setDocs] = useState({
    drivingLicense: saved.docs?.drivingLicense ?? (user.documents?.drivingLicense || ''),
    rcBook: saved.docs?.rcBook ?? (user.documents?.rcBook || ''),
    insurance: saved.docs?.insurance ?? (user.documents?.insurance || ''),
  });
  const draft = { city, whatsappNumber, email, docs };
  const unchanged =
    city === (user.city || '') && whatsappNumber === (user.whatsappNumber || '') &&
    email === (user.email || '') &&
    docs.drivingLicense === (user.documents?.drivingLicense || '') &&
    docs.rcBook === (user.documents?.rcBook || '') &&
    docs.insurance === (user.documents?.insurance || '');
  useAutoDraft('driverProfile', draft, { userId: user.id, isEmpty: () => unchanged });
  // Profile strength: what a rider/admin needs to see before approval.
  const strengthItems = [
    [L('city'), !!city],
    [L('whatsappNumber'), /^\d{10}$/.test(String(whatsappNumber).replace(/\s/g, ''))],
    [L('emailOptional'), !!email],
    [L('drivingLicence'), !!docs.drivingLicense],
    [L('rcBook'), !!docs.rcBook],
    [L('insurance'), !!docs.insurance],
  ];
  const strength = Math.round((strengthItems.filter(([, ok]) => ok).length / strengthItems.length) * 100);
  const [uploading, setUploading] = useState('');
  const [saving, setSaving] = useState(false);

  const uploadDoc = async (key, file) => {
    if (!file) return;
    setUploading(key);
    try {
      const res = await uploadAPI.image(file);
      setDocs((d) => ({ ...d, [key]: res.data.url }));
      toast.success(pickLang("Uploaded / अपलोड हो गया"));
    } catch (err) {
      toast.error(err.response?.data?.message || pickLang("Upload failed / अपलोड नहीं हुआ"));
    } finally {
      setUploading('');
    }
  };

  const save = async (e) => {
    e.preventDefault();
    if (!city) return toast.error(pickLang("Please select your city / कृपया अपना शहर चुनें"));
    setSaving(true);
    try {
      const res = await driverAPI.submitDocuments({
        city,
        whatsappNumber,
        email,
        drivingLicense: docs.drivingLicense,
        rcBook: docs.rcBook,
        insurance: docs.insurance,
      });
      // Update the cached user so the onboarding checklist ticks these off.
      updateUser({
        city,
        whatsappNumber,
        email,
        documents: res.data.documents,
      });
      clearDraft('driverProfile', user.id);
      toast.success(pickLang("Profile & documents saved / प्रोफ़ाइल और दस्तावेज़ सेव हुए"));
    } catch (err) {
      toast.error(err.response?.data?.message || pickLang("Failed to save / सेव नहीं हुआ"));
    } finally {
      setSaving(false);
    }
  };

  const DOC_FIELDS = [
    ['drivingLicense', L('drivingLicence'), pickLang('Your DL card (front). / आपका ड्राइविंग लाइसेंस।')],
    ['rcBook', L('rcBook'), pickLang('Vehicle registration paper. / गाड़ी का RC (रजिस्ट्रेशन)।')],
    ['insurance', L('insurance'), pickLang('Valid insurance paper. / बीमा (इंश्योरेंस) कागज़।')],
  ];

  return (
    <form onSubmit={save} className="card p-4 space-y-4 max-w-md">
      <div>
        <div className="flex justify-between text-sm mb-1">
          <span className="font-medium">{pickLang("Profile strength / प्रोफ़ाइल पूर्णता")}</span>
          <span className={strength === 100 ? 'text-green-600 font-semibold' : 'text-gray-500'}>{strength}%</span>
        </div>
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className={`h-full rounded-full transition-all ${strength === 100 ? 'bg-green-500' : 'bg-brand-500'}`} style={{ width: `${strength}%` }} />
        </div>
        {strength < 100 && (
          <p className="text-xs text-gray-500 mt-1">
            {pickLang('Missing / बाकी')}: {strengthItems.filter(([, ok]) => !ok).map(([n]) => n).join(', ')}
          </p>
        )}
        {restored && !unchanged && (
          <p className="text-xs text-amber-600 mt-1">{pickLang("Your unsaved changes were restored. Tap Save to keep them. / आपके बिना सहेजे बदलाव वापस आ गए हैं। सहेजने के लिए Save दबाएँ।")}</p>
        )}
      </div>
      <div>
        <h3 className="font-medium">{L('yourDetails')}</h3>
        <p className="text-sm text-gray-500 mb-3">{L('yourDetailsSub')}</p>
        <label className="block text-sm font-medium mb-1">{L('city')}</label>
        <select aria-label={L('city')} value={city} onChange={(e) => setCity(e.target.value)} className="input mb-1" required>
          <option value="">{L('selectYourCity')}</option>
          {cities.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
        </select>
        <p className="text-xs text-gray-500 mb-3">{pickLang("Where you drive. / आप कहाँ चलाते हैं।")}</p>
        <label className="block text-sm font-medium mb-1">{L('whatsappNumber')}</label>
        <input
          type="tel" inputMode="numeric" maxLength={10}
          value={whatsappNumber}
          onChange={(e) => setWhatsappNumber(e.target.value)}
          placeholder="98765 43210"
          className="input"
        />
        <p className="text-xs text-gray-500 mt-1">{pickLang("Riders reach you here on WhatsApp. / यात्री यहाँ WhatsApp पर संपर्क करेंगे।")}</p>

        <label className="block text-sm font-medium mb-1 mt-3">{L('emailOptional')}</label>
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          className="input"
        />
        <p className="text-xs text-gray-500 mt-1">
          {L('emailHint')}
        </p>
      </div>

      <div>
        <h3 className="font-medium">{L('documents')}</h3>
        <p className="text-sm text-gray-500 mb-1">
          {L('documentsSub')}
        </p>
        <p className="text-xs text-gray-500 mb-3">
          हर कागज़ की साफ़ फ़ोटो खींचकर अपलोड करें। अप्रूवल के लिए ज़रूरी है।
        </p>
        <div className="space-y-3">
          {DOC_FIELDS.map(([key, label, hint]) => (
            <div key={key} className="flex items-center gap-3">
              {docs[key] ? (
                <img src={docs[key]} alt="" className="w-14 h-14 object-cover rounded-md border"
                  onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_DOC; }} />
              ) : (
                <div className="w-14 h-14 rounded-md border-2 border-dashed flex items-center justify-center text-gray-300 text-xl">📄</div>
              )}
              <div className="flex-1">
                <div className="text-sm font-medium">{label}</div>
                <div className="text-xs text-gray-500">{hint}</div>
                <label className="text-brand-600 text-sm font-medium cursor-pointer">
                  {uploading === key ? L('uploading') : docs[key] ? L('replacePhoto') : L('uploadPhoto')}
                  <input type="file" accept="image/*" className="hidden"
                    onChange={(e) => uploadDoc(key, e.target.files?.[0])} disabled={uploading === key} />
                </label>
              </div>
              {docs[key] && <span className="text-green-600 text-sm">✓</span>}
            </div>
          ))}
        </div>
      </div>

      <button disabled={saving || uploading}
        className="btn-primary text-sm">
        {saving ? L('saving') : L('saveDetails')}
      </button>
    </form>
  );
}

// --- Payment details sub-tab: driver's UPI number/ID + optional QR image ---
function PaymentTab({ user, updateUser }) {
  const L = useT();
  const [upiNumber, setUpiNumber] = useState(user.upiNumber || '');
  const [upiId, setUpiId] = useState(user.upiId || '');
  const [qrImage, setQrImage] = useState(user.qrImage || '');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const onQr = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const res = await uploadAPI.image(file);
      setQrImage(res.data.url);
      toast.success(pickLang("QR uploaded / QR अपलोड हुआ"));
    } catch (err) {
      toast.error(err.response?.data?.message || pickLang("Upload failed / अपलोड नहीं हुआ"));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await driverAPI.submitDocuments({ upiNumber, upiId, qrImage });
      updateUser({ upiNumber: res.data.upiNumber, upiId: res.data.upiId, qrImage: res.data.qrImage });
      toast.success(pickLang("Payment details saved / भुगतान जानकारी सेव हुई"));
    } catch (err) {
      toast.error(err.response?.data?.message || pickLang("Failed to save / सेव नहीं हुआ"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="card p-4 space-y-3 max-w-md">
      <h3 className="font-medium">{L('yourPaymentDetails')}</h3>
      <p className="text-sm text-gray-500">
        {L('paymentSub')}
      </p>

      <div>
        <label className="block text-sm font-medium mb-1">{L('upiNumberField')}</label>
        <input
          type="tel" inputMode="numeric" maxLength={10}
          value={upiNumber} onChange={(e) => setUpiNumber(e.target.value)}
          placeholder="98765 43210" className="input" />
        <p className="text-xs text-gray-500 mt-1">
          {pickLang("The mobile number where you receive UPI payments (PhonePe/GPay/Paytm). / आप जिस मोबाइल नंबर पर UPI पैसे लेते हैं।")}
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium mb-1">{L('upiIdField')}</label>
        <input value={upiId} onChange={(e) => setUpiId(e.target.value)}
          placeholder="yourname@okhdfcbank" className="input" />
        <p className="text-xs text-gray-500 mt-1">
          {pickLang("Only if you know it — otherwise the UPI number above is enough. / नहीं पता तो छोड़ दें।")}
        </p>
      </div>
      <div>
        <label className="block text-sm font-medium mb-1">{L('upiQrField')}</label>
        {qrImage && (
          <img src={qrImage} alt="Your UPI QR" className="w-32 h-32 object-contain border rounded-md mb-2"
            onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_DOC; }} />
        )}
        <label className="inline-block border-2 border-dashed rounded-md px-4 py-2 text-sm text-gray-500 cursor-pointer hover:border-brand-400">
          {uploading ? L('uploading') : qrImage ? L('replaceQr') : L('uploadQr')}
          <input type="file" accept="image/*" className="hidden" onChange={onQr} disabled={uploading} />
        </label>
        <p className="text-xs text-gray-500 mt-1">{L('qrScanHint')}</p>
      </div>
      <button disabled={saving || uploading} className="btn-primary text-sm">
        {saving ? L('saving') : L('save')}
      </button>
    </form>
  );
}

// A single vehicle row in the driver's list. Tracks whether its photo failed
// to load so we can prompt the driver to re-upload — older photos were stored
// inline (base64) before image hosting was set up and can look broken; a fresh
// upload now goes to proper image hosting.
function VehicleRow({ v, onEdit }) {
  const L = useT();
  const [photoBroken, setPhotoBroken] = useState(false);
  return (
    <div className="card p-3 flex justify-between items-center">
      <div className="flex items-center gap-3">
        {v.photos?.[0] && (
          <img
            src={v.photos[0]}
            alt=""
            className="w-12 h-12 object-cover rounded-md border"
            onError={(e) => {
              e.currentTarget.onerror = null;
              e.currentTarget.src = FALLBACK_DOC;
              setPhotoBroken(true);
            }}
          />
        )}
        <div>
          <div className="font-medium capitalize">{v.type} · {v.model}</div>
          <div className="text-sm text-gray-500">{v.registrationNumber} · {v.city}</div>
          {photoBroken && (
            <div className="text-xs text-amber-600 mt-0.5">
              {pickLang("Photo didn’t load — edit this vehicle and re-upload it. / फोटो लोड नहीं हुई — दोबारा अपलोड करें।")}
            </div>
          )}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1 shrink-0">
        <span className={`text-xs px-2 py-0.5 rounded-full ${
          v.approvalStatus === 'approved' ? 'bg-green-100 text-green-700'
            : v.approvalStatus === 'rejected' ? 'bg-red-100 text-red-700'
            : 'bg-yellow-100 text-yellow-700'
        }`}>
          {v.approvalStatus}
        </span>
        {onEdit && (
          <button onClick={() => onEdit(v)} className="text-xs text-brand-600 font-medium hover:underline">
            ✏️ {L('editLabel')}
          </button>
        )}
      </div>
    </div>
  );
}

// --- Vehicles sub-tab: list + add form ---
function VehiclesTab({ vehicles, cities, onChange, onAdded, defaultCity }) {
  const L = useT();
  const blankForm = {
    type: 'car', model: '', registrationNumber: '', capacity: 4,
    city: defaultCity || '', perKmRate: '', perDayRate: '', baseFare: '', isLuxury: false,
    category: '', features: [],
  };
  const [form, setForm] = useState(blankForm);
  const [photos, setPhotos] = useState([]); // uploaded image URLs
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [editingId, setEditingId] = useState(null); // vehicle _id being edited (null = add mode)
  const formRef = useRef(null);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  // Load a vehicle into the form for editing, and scroll to the form.
  const editVehicle = (v) => {
    setEditingId(v._id);
    setForm({
      type: v.type, model: v.model || '', registrationNumber: v.registrationNumber || '',
      capacity: v.capacity || 4, city: v.city || defaultCity || '',
      perKmRate: v.perKmRate || '', perDayRate: v.perDayRate || '', baseFare: v.baseFare || '',
      isLuxury: !!v.isLuxury, category: v.category || '', features: v.features || [],
    });
    setPhotos(v.photos || []);
    setTimeout(() => formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(blankForm);
    setPhotos([]);
  };

  // Upload selected image files, appending returned URLs to photos[].
  const onPhotos = async (e) => {
    const files = Array.from(e.target.files || []).slice(0, 4);
    if (files.length === 0) return;
    setUploading(true);
    try {
      for (const file of files) {
        const res = await uploadAPI.image(file);
        setPhotos((prev) => [...prev, res.data.url]);
      }
      toast.success(pickLang("Photo added / फ़ोटो जुड़ गई"));
    } catch (err) {
      toast.error(err.response?.data?.message || pickLang("Upload failed / अपलोड नहीं हुआ"));
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addVehicle = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      ...form,
      photos,
      capacity: Number(form.capacity) || 1,
      perKmRate: Number(form.perKmRate) || 0,
      perDayRate: Number(form.perDayRate) || 0,
      baseFare: Number(form.baseFare) || 0,
      isLuxury: !!form.isLuxury,
    };
    try {
      if (editingId) {
        // Editing an existing vehicle — re-submits it for approval on the backend.
        await vehicleAPI.update(editingId, payload);
        toast.success(pickLang("Vehicle updated. Waiting for approval again. / गाड़ी अपडेट हुई। फिर से मंज़ूरी का इंतज़ार।"));
        setEditingId(null);
        setForm(blankForm);
        setPhotos([]);
        onChange();
      } else {
        const res = await vehicleAPI.create(payload);
        toast.success(pickLang("Vehicle added. Waiting for approval. / गाड़ी जुड़ गई। मंज़ूरी का इंतज़ार।"));
        if (res.data?.vehicle && onAdded) onAdded(res.data.vehicle);
        setForm(blankForm);
        setPhotos([]);
        onChange();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || (editingId ? pickLang("Failed to update / अपडेट नहीं हुआ") : pickLang("Failed to add / नहीं जुड़ी")));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        {vehicles.length === 0 ? (
          <p className="text-gray-500 text-sm">{L('noVehiclesYet')}</p>
        ) : (
          vehicles.map((v) => <VehicleRow key={v._id} v={v} onEdit={editVehicle} />)
        )}
      </div>

      <form ref={formRef} onSubmit={addVehicle} className="card p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-medium">{editingId ? L('editVehicle') : L('addVehicle')}</h3>
          {editingId && (
            <button type="button" onClick={cancelEdit} className="text-xs text-gray-500 hover:text-red-600">
              {L('cancelEdit')}
            </button>
          )}
        </div>

        {/* Plain-language intro so first-time drivers know what this is */}
        <div className="bg-brand-50 border border-brand-100 rounded-lg p-3 text-sm text-brand-800">
          {pickLang("Add your vehicle so riders can find and book it. Fill the details below; most are on your vehicle papers (RC book). Not sure about a rate? Leave it and set it later. / अपनी गाड़ी जोड़ें ताकि यात्री उसे बुक कर सकें। नीचे दी गई जानकारी भरें, ज़्यादातर आपके RC बुक पर है। दर पता नहीं? अभी छोड़ दें, बाद में भरें।")}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-sm font-medium mb-1">{L('vehicleType')}</label>
            <select aria-label={L('vehicleType')} value={form.type} onChange={set('type')} className="input capitalize">
              {VEHICLE_TYPES.map((vtype) => <option key={vtype} value={vtype}>{vtype}</option>)}
            </select>
            <p className="text-xs text-gray-500 mt-1">{pickLang("What kind of vehicle is it? / गाड़ी किस प्रकार की है?")}</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{L('city')}</label>
            <select aria-label={L('city')} value={form.city} onChange={set('city')} className="input" required>
              <option value="">{L('selectCityShort')}</option>
              {cities.map((c) => <option key={c._id} value={c.name}>{c.name}</option>)}
            </select>
            <p className="text-xs text-gray-500 mt-1">{pickLang("Where you drive most. / आप कहाँ चलाते हैं।")}</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{L('vehicleModel')}</label>
            <input value={form.model} onChange={set('model')} placeholder="Maruti Swift"
              className="input" required />
            <p className="text-xs text-gray-500 mt-1">{pickLang("The vehicle’s name/model. / गाड़ी का नाम।")}</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{L('registrationNo')}</label>
            <input value={form.registrationNumber} onChange={set('registrationNumber')} placeholder="BR06 AB 1234"
              className="input" required />
            <p className="text-xs text-gray-500 mt-1">{pickLang("Number plate — on your RC book. / नंबर प्लेट (RC बुक पर)।")}</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">
              {L('seatingCapacity')} {(form.type === 'truck' || form.type === 'tempo') ? '/ load' : ''}
            </label>
            <input type="number" min={1} value={form.capacity} onChange={set('capacity')}
              className="input" />
            <p className="text-xs text-gray-500 mt-1">{pickLang("How many passengers can sit. / कितने यात्री बैठ सकते हैं।")}</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{L('baseFareField')}</label>
            <input type="number" min={0} value={form.baseFare} onChange={set('baseFare')}
              className="input" />
            <p className="text-xs text-gray-500 mt-1">{pickLang("Minimum/pickup charge. / न्यूनतम शुल्क।")}</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{L('perKmField')}</label>
            <input type="number" min={0} value={form.perKmRate} onChange={set('perKmRate')}
              className="input" />
            <p className="text-xs text-gray-500 mt-1">{pickLang("Rate for each km. / प्रति किलोमीटर दर।")}</p>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">{L('perDayField')}</label>
            <input type="number" min={0} value={form.perDayRate} onChange={set('perDayRate')}
              className="input" />
            <p className="text-xs text-gray-500 mt-1">{pickLang("Full-day hire rate. / पूरे दिन का किराया।")}</p>
          </div>
        </div>

        {/* Luxury / premium toggle (only makes sense for cars/tempo/bus) */}
        <label className="flex items-center gap-2 text-sm cursor-pointer">
          <input
            type="checkbox"
            checked={form.isLuxury}
            onChange={(e) => setForm((f) => ({ ...f, isLuxury: e.target.checked }))}
            className="w-4 h-4"
          />
          <span>{L('markLuxury')}</span>
        </label>

        <VehicleClassFields type={form.type} category={form.category} features={form.features}
          onChange={(c) => setForm((x) => ({ ...x, ...c }))} />
        {/* Vehicle photos */}
        <div>
          <label className="block text-sm font-medium mb-1">{L('vehiclePhotos')}</label>
          <div className="flex flex-wrap gap-2 mb-2">
            {photos.map((url, i) => (
              <div key={i} className="relative">
                <img src={url} alt="" className="w-20 h-20 object-cover rounded-md border"
                  onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = FALLBACK_DOC; }} />
                <button
                  type="button"
                  onClick={() => setPhotos((p) => p.filter((_, idx) => idx !== i))}
                  className="absolute -top-1.5 -right-1.5 bg-red-600 text-white rounded-full w-5 h-5 text-xs leading-none"
                >
                  ×
                </button>
              </div>
            ))}
            <label className="w-20 h-20 border-2 border-dashed rounded-md flex items-center justify-center cursor-pointer text-gray-500 hover:border-brand-400">
              {uploading ? '…' : '＋'}
              <input type="file" accept="image/*" multiple className="hidden" onChange={onPhotos} disabled={uploading} />
            </label>
          </div>
          <p className="text-xs text-gray-500">{L('photosHint')}</p>
        </div>

        <button disabled={saving || uploading} className="btn-primary text-sm">
          {saving ? L('addingBtn') : (editingId ? L('saveChanges') : L('addVehicleBtn'))}
        </button>
      </form>
    </div>
  );
}
