// Displays a single trip; shows role-appropriate actions.

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { driverAPI } from '../services/api';
import { navLink } from '../services/maps';
import { useLang, useT } from '../services/i18n';
import TripStatusGuide from './TripStatusGuide';
import Icon from '../ui/Icon';
import VehicleArt from '../ui/VehicleArt';

// Render ★ rating compactly.
function Stars({ value }) {
  const full = Math.round(value);
  return (
    <span className="text-amber-500" title={`${value} / 5`}>
      {'★'.repeat(full)}{'☆'.repeat(5 - full)}
    </span>
  );
}

const STATUS_STYLES = {
  requested: 'bg-amber-50 text-amber-800 ring-amber-200',
  accepted: 'bg-sky-50 text-sky-800 ring-sky-200',
  started: 'bg-violet-50 text-violet-800 ring-violet-200',
  completed: 'bg-leaf-50 text-leaf-700 ring-leaf-500/30',
  cancelled: 'bg-gray-100 text-gray-600 ring-gray-200',
};
const STATUS_BAR = {
  requested: 'bg-amber-400', accepted: 'bg-sky-500', started: 'bg-violet-500', completed: 'bg-leaf-500', cancelled: 'bg-gray-300',
};
const STATUS_DOT = {
  requested: 'bg-amber-500 animate-pulse', accepted: 'bg-sky-500', started: 'bg-violet-500 animate-pulse', completed: 'bg-leaf-500', cancelled: 'bg-gray-400',
};

// Build a wa.me click-to-chat link (free, no API).
function waLink(phone, text) {
  const digits = String(phone || '').replace(/\D/g, '').slice(-10);
  return `https://wa.me/91${digits}?text=${encodeURIComponent(text)}`;
}

// Compose an intuitive, role-aware WhatsApp opener so each side sends a message
// that makes sense for who they are and what they need — instead of one bland
// Compose an intuitive, role-aware WhatsApp opener — in the user's chosen
// language (English / हिंदी) so it's natural for the person sending it.
// Vehicle model / names / addresses are never translated (shown as typed).
function waMessage(trip, role, lang = 'en') {
  const senderName = (role === 'rider' ? trip.rider?.name : trip.driver?.name) || '';
  const vt = trip.vehicleType;
  const pickupAddr = trip.pickup?.address || '';

  if (lang === 'hi') {
    const iAm = senderName ? ` मैं ${senderName} हूँ।` : '';
    const where =
      trip.mode === 'outstation' && trip.destination
        ? ` ${trip.destination} के लिए`
        : trip.mode === 'hire'
        ? ' (पूरे दिन के लिए)'
        : '';
    const pickup = pickupAddr ? ` मेरा पिकअप: ${pickupAddr}।` : '';
    if (role === 'rider') {
      if (trip.status === 'accepted')
        return `नमस्ते, आपने मेरी MithilaVahan ${vt} यात्रा${where} स्वीकार की है।${iAm}${pickup} कृपया बताएँ कितनी देर में पहुँचेंगे।`;
      if (trip.status === 'started')
        return `नमस्ते, मेरी चल रही MithilaVahan ${vt} यात्रा${where} के बारे में।${iAm}`;
      return `नमस्ते, मेरी MithilaVahan ${vt} यात्रा${where} के बारे में।${iAm}${pickup}`;
    }
    // driver -> rider
    if (trip.status === 'accepted')
      return `नमस्ते, मैं आपकी MithilaVahan ${vt} यात्रा${where} का ड्राइवर हूँ।${iAm} मैं आपके पिकअप${pickupAddr ? ` (${pickupAddr})` : ''} की ओर आ रहा हूँ। कृपया अपनी सटीक जगह भेजें।`;
    if (trip.status === 'started')
      return `नमस्ते, मैं आपका MithilaVahan ड्राइवर हूँ।${iAm} आपकी यात्रा${where} शुरू हो गई है — मैं आपको अपडेट देता रहूँगा।`;
    return `नमस्ते, आपकी MithilaVahan ${vt} यात्रा${where} के बारे में।${iAm}`;
  }

  // --- English (default) ---
  const iAm = senderName ? ` This is ${senderName}.` : '';
  const where =
    trip.mode === 'outstation' && trip.destination
      ? ` to ${trip.destination}`
      : trip.mode === 'hire'
      ? ' (full-day hire)'
      : '';
  const pickup = pickupAddr ? ` My pickup is: ${pickupAddr}.` : '';

  if (role === 'rider') {
    if (trip.status === 'accepted')
      return `Hi, you accepted my MithilaVahan ${vt} trip${where}.${iAm}${pickup} Please let me know your ETA.`;
    if (trip.status === 'started')
      return `Hi, regarding my ongoing MithilaVahan ${vt} trip${where}.${iAm}`;
    return `Hi, about my MithilaVahan ${vt} trip${where}.${iAm}${pickup}`;
  }
  if (trip.status === 'accepted')
    return `Hi, I'm your MithilaVahan driver for the ${vt} trip${where}.${iAm} I'm heading to your pickup${pickupAddr ? ` at ${pickupAddr}` : ''}. Please share your exact location.`;
  if (trip.status === 'started')
    return `Hi, this is your MithilaVahan driver.${iAm} Your trip${where} is on the way — I'll keep you updated.`;
  return `Hi, regarding your MithilaVahan ${vt} trip${where}.${iAm}`;
}

export default function TripCard({ trip, role, onAction }) {
  const other = role === 'rider' ? trip.driver : trip.rider;
  const lang = useLang();
  const t = useT();
  // An advance ("book for later") trip: scheduled clearly after it was created.
  const isScheduled =
    trip.scheduledAt &&
    new Date(trip.scheduledAt).getTime() - new Date(trip.createdAt || 0).getTime() > 30 * 60 * 1000;
  // status label localized (statuses map to stRequested/stAccepted/... keys)
  const stKey = { requested: 'stRequested', accepted: 'stAccepted', started: 'stStarted', completed: 'stCompleted', cancelled: 'stCancelled' }[trip.status];
  const [reviews, setReviews] = useState(null);
  const [showReviews, setShowReviews] = useState(false);

  const toggleReviews = async () => {
    if (!showReviews && reviews === null && trip.driver?._id) {
      try {
        const res = await driverAPI.reviews(trip.driver._id);
        setReviews(res.data.reviews || []);
      } catch {
        setReviews([]);
      }
    }
    setShowReviews((s) => !s);
  };

  return (
    <div className="card relative overflow-hidden p-4 sm:p-5 pl-5 sm:pl-6">
      <div className={`absolute left-0 top-0 bottom-0 w-1.5 ${STATUS_BAR[trip.status] || 'bg-gray-300'}`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="shrink-0 w-14 rounded-xl bg-brand-50 text-brand-500 px-1.5 pt-1.5 pb-0.5">
            <VehicleArt type={trip.vehicleType} />
          </div>
          <div className="min-w-0">
            <div className="font-display text-lg font-bold capitalize leading-tight truncate">
              {trip.vehicleType} · {trip.mode === 'hire'
                ? `${t('modeHire')} (${trip.days}d)`
                : trip.mode === 'outstation'
                ? t('modeOutstation')
                : trip.mode === 'airport'
                ? t('modeAirport')
                : t('modeTrip')}
            </div>
            <div className="text-xs text-ink-900/60">{trip.city}</div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <span className={`inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full ring-1 ${STATUS_STYLES[trip.status]}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[trip.status]}`} />
            {stKey ? t(stKey) : trip.status}
          </span>
          {isScheduled && ['requested', 'accepted'].includes(trip.status) && (
            <span className="text-[11px] px-2 py-0.5 rounded-full bg-brand-100 text-brand-700 font-medium">
              {lang === 'hi' ? 'शेड्यूल्ड' : 'Scheduled'}
            </span>
          )}
        </div>
      </div>
      {/* Step-by-step guide for the current status + viewer role */}
      <TripStatusGuide status={trip.status} role={role} />
      {/* Route timeline */}
      <div className="flex gap-3 text-sm mt-1">
        <div className="flex flex-col items-center pt-1.5" aria-hidden="true">
          <span className="w-2.5 h-2.5 rounded-full bg-leaf-500" />
          <span className="flex-1 w-px border-l-2 border-dashed border-ink-900/20 my-1 min-h-[1.25rem]" />
          <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
        </div>
        <div className="flex-1 min-w-0 space-y-3">
          <div>
            <div className="text-[11px] uppercase tracking-wider text-ink-900/60 font-semibold">{t('pickup')}</div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-medium text-ink-900">{trip.pickup?.address}</span>
              {navLink(trip.pickup || {}) && (
                <a href={navLink(trip.pickup)} target="_blank" rel="noreferrer"
                  className="inline-flex items-center gap-1 text-brand-600 font-semibold text-xs whitespace-nowrap hover:underline"><Icon name="map" className="w-3.5 h-3.5" />{t('navigate')}</a>
              )}
            </div>
          </div>
          <div>
            {trip.mode === 'outstation' ? (
              <>
                <div className="text-[11px] uppercase tracking-wider text-ink-900/60 font-semibold">{t('toLabel')}</div>
                <div className="font-medium text-ink-900">
                  {trip.destination}{' '}
                  <span className="text-ink-900/60 font-normal">({trip.tripType === 'round-trip' ? t('roundTrip') : t('oneWay')})</span>
                </div>
              </>
            ) : trip.mode === 'trip' && trip.drop?.address ? (
              <>
                <div className="text-[11px] uppercase tracking-wider text-ink-900/60 font-semibold">{t('drop')}</div>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-medium text-ink-900">{trip.drop.address}</span>
                  {navLink(trip.drop || {}) && (
                    <a href={navLink(trip.drop)} target="_blank" rel="noreferrer"
                      className="inline-flex items-center gap-1 text-brand-600 font-semibold text-xs whitespace-nowrap hover:underline"><Icon name="map" className="w-3.5 h-3.5" />{t('navigate')}</a>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="text-[11px] uppercase tracking-wider text-ink-900/60 font-semibold">{t('drop')}</div>
                <div className="text-ink-900/60">{trip.mode === 'airport' && trip.airportName ? trip.airportName : '—'}</div>
              </>
            )}
          </div>
        </div>
        {(trip.status === 'completed' && trip.finalFare > 0) || trip.estimatedFare > 0 ? (
          <div className="text-right shrink-0">
            <div className="text-[11px] uppercase tracking-wider text-ink-900/60 font-semibold">
              {trip.status === 'completed' && trip.finalFare > 0 ? t('fareLabel') : t('estimateLabel')}
            </div>
            <div className="font-display text-2xl font-extrabold text-brand-600 leading-tight">
              ₹{trip.status === 'completed' && trip.finalFare > 0 ? trip.finalFare : trip.estimatedFare}
            </div>
          </div>
        ) : null}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink-900/55">
        {trip.mode === 'outstation' && trip.distanceKm > 0 && <span>{t('approxDistance')}: {trip.distanceKm} km</span>}
        {isScheduled && (
          <span className="inline-flex items-center gap-1 text-brand-700 font-semibold">
            <Icon name="calendar" className="w-3.5 h-3.5" /> {t('whenLabel')}: {new Date(trip.scheduledAt).toLocaleString('en-IN')}
          </span>
        )}
        {/* Platform fee only shown when a commission is actually in effect (> 0) */}
        {trip.status === 'completed' && trip.commissionPercent > 0 && (
          <span>
            {t('platformFee')} ({trip.commissionPercent}%): ₹{trip.platformFee}
            {role === 'driver' && trip.finalFare > 0 && <> · {t('youKeep')} ₹{trip.finalFare - trip.platformFee}</>}
          </span>
        )}
      </div>
      {/* Payment (direct UPI) — shown once the trip is completed and paid by UPI */}
      {trip.status === 'completed' && trip.paymentMode === 'upi' && (
        <div className="mt-3 border-t border-ink-900/10 pt-3 text-sm">
          {role === 'rider' && trip.paymentStatus !== 'paid' && (
            <div className="space-y-1">
              <div className="text-gray-600">
                ₹{trip.finalFare} — {t('payByUpi')}:
              </div>
              {trip.driver?.upiNumber && (
                <div className="font-medium">{t('upiNumberLabel')}: {trip.driver.upiNumber}</div>
              )}
              {trip.driver?.upiId && (
                <div className="font-medium">{t('upiIdLabel')}: {trip.driver.upiId}</div>
              )}
              {trip.driver?.qrImage && (
                <img src={trip.driver.qrImage} alt="Driver UPI QR"
                  className="w-32 h-32 object-contain border rounded-md" />
              )}
              {!trip.driver?.upiNumber && !trip.driver?.upiId && !trip.driver?.qrImage && (
                <div className="text-gray-500 text-xs">
                  {t('noUpiDetails')}
                </div>
              )}
            </div>
          )}
          <div className="mt-1">
            {trip.paymentStatus === 'pending' && role === 'rider' && (
              <button onClick={() => onAction?.('claim-paid', trip)}
                className="btn-primary !py-2 !px-4 text-sm">{t('ivePaid')}</button>
            )}
            {trip.paymentStatus === 'claimed' && role === 'rider' && (
              <span className="text-yellow-700 text-xs">{t('waitingConfirm')}</span>
            )}
            {trip.paymentStatus === 'claimed' && role === 'driver' && (
              <button onClick={() => onAction?.('confirm-payment', trip)}
                className="bg-leaf-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-leaf-700 active:scale-[0.98] transition">{t('paymentReceived')}</button>
            )}
            {trip.paymentStatus === 'pending' && role === 'driver' && (
              <span className="text-gray-500 text-xs">{t('awaitingPayment')}</span>
            )}
            {trip.paymentStatus === 'paid' && (
              <span className="text-green-700 text-xs">{t('paymentConfirmed')}</span>
            )}
          </div>
        </div>
      )}

      {/* The other party once assigned. For riders, a richer driver trust card. */}
      {other && (
        <div className="mt-3 text-sm border-t border-ink-900/10 pt-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {/* Vehicle photo (rider view) */}
              {role === 'rider' && trip.vehicle?.photos?.[0] && (
                <img src={trip.vehicle.photos[0]} alt="" className="w-11 h-11 object-cover rounded-md border" />
              )}
              <div>
                <div>
                  {role === 'rider' ? t('driverLabel') : t('riderLabel')}:{' '}
                  {role === 'rider' && other._id ? (
                    <Link to={`/d/${other._id}`} className="font-bold text-brand-600 hover:underline">{other.name}</Link>
                  ) : (
                    <b>{other.name}</b>
                  )}
                </div>
                {role === 'rider' && (
                  <div className="text-xs text-gray-500">
                    {other.ratingCount > 0 ? (
                      <>
                        <Stars value={other.ratingAvg} /> {other.ratingAvg} ({other.ratingCount})
                      </>
                    ) : (
                      <span className="text-gray-500">{t('newDriver')}</span>
                    )}
                    {trip.vehicle?.model && <> · {trip.vehicle.model}</>}
                    {trip.vehicle?.registrationNumber && <> · {trip.vehicle.registrationNumber}</>}
                  </div>
                )}
              </div>
            </div>
            {other.phone && (
              <div className="flex flex-col items-end gap-1.5 shrink-0">
                <a
                  href={`tel:${other.phone}`}
                  className="inline-flex items-center gap-1 border border-brand-500 text-brand-600 font-medium rounded-full px-3 py-1 text-xs hover:bg-brand-50 transition whitespace-nowrap"
                  title={`${t('call')} ${role === 'rider' ? t('driverLabel') : t('riderLabel')}`}
                >
                  <Icon name="phone" className="w-3.5 h-3.5" /> {t('call')} {role === 'rider' ? t('driverLabel') : t('riderLabel')}
                </a>
                <a
                  href={waLink(other.phone, waMessage(trip, role, lang))}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 bg-green-600 text-white font-medium rounded-full px-3 py-1 text-xs hover:bg-green-700 transition whitespace-nowrap"
                  title={`${t('whatsapp')} ${role === 'rider' ? t('driverLabel') : t('riderLabel')}`}
                >
                  {t('whatsapp')} {role === 'rider' ? t('driverLabel') : t('riderLabel')}
                </a>
              </div>
            )}
          </div>

          {/* See reviews (rider view, when the driver has any rating history) */}
          {role === 'rider' && other.ratingCount > 0 && (
            <div className="mt-1">
              <button onClick={toggleReviews} className="text-brand-600 text-xs font-medium">
                {showReviews ? t('hideReviews') : t('seeReviews')}
              </button>
              {showReviews && (
                <div className="mt-1 space-y-1">
                  {reviews === null && <div className="text-xs text-gray-500">{t('loadingDots')}</div>}
                  {reviews?.length === 0 && <div className="text-xs text-gray-500">{t('noWrittenReviews')}</div>}
                  {reviews?.map((r, i) => (
                    <div key={i} className="text-xs bg-gray-50 rounded p-2">
                      <Stars value={r.rating} /> <span className="text-gray-600">{r.review}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {role === 'rider' && trip.status === 'requested' && trip.dropouts?.length > 0 && (
        <p className="mt-3 text-sm bg-amber-50 border border-amber-200 text-amber-900 rounded-xl px-3 py-2">
          {t('driverDroppedOut')}
        </p>
      )}
      {/* Actions — consistent rounded-lg shape; semantic colors kept */}
      {onAction && (
        <div className="mt-3 flex flex-wrap gap-2">
          {role === 'driver' && trip.status === 'requested' && (
            <button onClick={() => onAction('accept', trip)}
              className="btn-primary !py-2 !px-4 text-sm">{t('accept')}</button>
          )}
          {role === 'driver' && trip.status === 'accepted' && (
            <button onClick={() => onAction('start', trip)}
              className="inline-flex items-center rounded-xl bg-violet-600 text-white text-sm font-semibold px-4 py-2 hover:bg-violet-700 active:scale-[0.98] transition">{t('startTrip')}</button>
          )}
          {role === 'driver' && trip.status === 'started' && (
            <button onClick={() => onAction('complete', trip)}
              className="bg-leaf-600 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-leaf-700 active:scale-[0.98] transition">{t('complete')}</button>
          )}
          {((role === 'rider' && ['requested', 'accepted'].includes(trip.status)) || (role === 'driver' && trip.status === 'accepted')) && (
            <button onClick={() => onAction('cancel', trip)}
              className="border border-ink-900/15 text-ink-900/65 text-sm font-medium px-4 py-2 rounded-xl hover:border-red-300 hover:text-red-600 transition">{role === 'driver' ? t('dropOut') : t('cancel')}</button>
          )}
          {role === 'driver' && trip.status === 'accepted' && (
            <button onClick={() => onAction('noshow', trip)}
              className="border border-ink-900/15 text-ink-900/65 text-sm font-medium px-4 py-2 rounded-xl hover:border-amber-300 hover:text-amber-800 transition">{t('noShow')}</button>
          )}
          {role === 'rider' && trip.status === 'completed' && !trip.rating && (
            <button onClick={() => onAction('rate', trip)}
              className="border border-brand-500 text-brand-700 text-sm font-semibold px-4 py-2 rounded-xl hover:bg-brand-50 transition">{t('rateDriver')}</button>
          )}
          {role === 'rider' && trip.rating && (
            <span className="text-sm text-gray-500">{t('youRated')} ★ {trip.rating}</span>
          )}
        </div>
      )}
    </div>
  );
}
