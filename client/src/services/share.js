// One place for every "share" action. Uses the phone's share sheet when there is one, and falls back
// to a WhatsApp message (works on desktop too). Each share is counted in analytics with where it came from.
import { trackEvent } from '../components/Analytics';

export const SITE_URL = 'https://www.mithilavahan.in';
export const WHATSAPP_NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');

// Share any link. Returns 'shared' | 'whatsapp' | 'cancelled'.
export async function shareLink({ title, text, url, from = 'app' }) {
  trackEvent('share_click', { from });
  const data = { title, text, url };
  if (navigator.share) {
    try { await navigator.share(data); return 'shared'; } catch { return 'cancelled'; } // cancelled by the user
  }
  window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank', 'noopener');
  return 'whatsapp';
}

// The link to share for the app itself. A logged-in person's link carries their referral code,
// so friends who sign up through it are counted for them (Invite friends).
export function appShareUrl(user, from = 'app') {
  const base = user?.referralCode
    ? `${SITE_URL}/register?ref=${encodeURIComponent(user.referralCode)}`
    : `${SITE_URL}/?`;
  const sep = base.includes('?') && !base.endsWith('?') ? '&' : '';
  return `${base}${sep}utm_source=share&utm_medium=${encodeURIComponent(from)}`;
}

export function shareApp(user, from = 'app') {
  return shareLink({
    title: 'MithilaVahan',
    text: 'MithilaVahan: book a car, auto, tempo or truck with a driver in Darbhanga & Muzaffarpur. No commission.\nदरभंगा और मुज़फ़्फ़रपुर में कार, ऑटो, टेम्पो या ट्रक बुक करें।',
    url: appShareUrl(user, from),
    from,
  });
}
