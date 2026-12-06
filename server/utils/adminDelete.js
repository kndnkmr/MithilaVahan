// Rules for what an admin may delete. The rule that matters: nothing with a driver on the road.
//   - A trip that is accepted or started has people depending on it: cancel it first, then delete.
//   - Everything else (requested with no driver, cancelled, completed) can be deleted.
// Deleting a trip also unlinks any complaint that pointed at it.
const ACTIVE_WITH_DRIVER = ['accepted', 'started'];

const canDeleteTrip = (t) => !!t && !ACTIVE_WITH_DRIVER.includes(t.status);

// Split ids into the ones that may be deleted and the ones that must be cancelled first.
function partitionTrips(trips) {
  const ok = []; const blocked = [];
  for (const t of trips) (canDeleteTrip(t) ? ok : blocked).push(t._id);
  return { ok, blocked };
}

module.exports = { canDeleteTrip, partitionTrips, ACTIVE_WITH_DRIVER };
