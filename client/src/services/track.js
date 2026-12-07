// Anonymous funnel counts for the admin dashboard (no personal data). Views count once per browser session.
// Click events count every time. Admins are never counted. Failures are ignored.
import { eventAPI } from './api';
const seen = new Set();
export function countEvent(name, { once = false, user } = {}) {
  if (user?.role === 'admin') return;
  if (once) {
    if (seen.has(name)) return;
    seen.add(name);
  }
  eventAPI.send(name);
}
