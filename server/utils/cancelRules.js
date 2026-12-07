// What happens when someone cancels a trip. There are no fees (riders pay drivers directly),
// so the rules protect the other person instead:
//  - Before a driver accepts, the rider cancels freely.
//  - After a driver accepts, a reason is required (rider or driver).
//  - A driver who drops out of an accepted trip does NOT cancel it: the request goes back to other drivers,
//    so the rider keeps their booking. The drop-out is recorded against the driver.
//  - "Rider did not show up" lets the driver close the trip, but only 15 minutes after the pickup time.
//  - A trip that already started can be cancelled with a reason; the admin is told.
const NO_SHOW_WAIT_MS = 15 * 60 * 1000;
const NO_SHOW = 'rider_no_show';
const DRIVER_DROPOUT_ALERT = 3; // drop-outs in 30 days before the admin is warned

const hasReason = (r) => String(r || '').trim().length >= 3;

// actor: 'rider' | 'driver' | 'admin'. Returns { action: 'cancel' | 'reopen' | 'refuse', message?, late?, noShow?, alertAdmin? }
function decideCancel({ trip, actor, reason, now = Date.now() }) {
  if (['completed', 'cancelled'].includes(trip.status)) return { action: 'refuse', message: `Trip already ${trip.status}` };
  if (actor === 'admin') return { action: 'cancel' };

  if (trip.status === 'requested') {
    if (actor !== 'rider') return { action: 'refuse', message: 'Only the rider can cancel a request that no driver has accepted yet.' };
    return { action: 'cancel' };
  }

  if (!hasReason(reason)) {
    return { action: 'refuse', message: 'Please give a short reason. The other person will see it. / कृपया छोटा सा कारण लिखें, दूसरे व्यक्ति को दिखेगा।' };
  }

  if (trip.status === 'started') return { action: 'cancel', late: true, alertAdmin: true };

  // accepted
  if (actor === 'rider') return { action: 'cancel', late: true };
  if (reason === NO_SHOW) {
    const pickup = new Date(trip.scheduledAt || trip.acceptedAt || trip.createdAt).getTime();
    const waitFrom = Math.max(pickup, new Date(trip.acceptedAt || 0).getTime());
    if (now - waitFrom < NO_SHOW_WAIT_MS) {
      const mins = Math.ceil((NO_SHOW_WAIT_MS - (now - waitFrom)) / 60000);
      return { action: 'refuse', message: `Please wait for the rider and call them first. You can mark a no-show in ${mins} min. / कृपया यात्री का इंतज़ार करें और कॉल करें। ${mins} मिनट बाद नो-शो चुन सकते हैं।` };
    }
    return { action: 'cancel', noShow: true };
  }
  return { action: 'reopen', late: true };
}

module.exports = { decideCancel, NO_SHOW, NO_SHOW_WAIT_MS, DRIVER_DROPOUT_ALERT };
