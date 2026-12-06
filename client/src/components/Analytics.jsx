// ============================================
// Analytics — Google Analytics 4 for a single-page app
// ============================================
// Mirrors the ProMedicoz setup, with one difference: the Measurement ID comes
// from an env var (VITE_GA_MEASUREMENT_ID) and the gtag script is injected from
// here, so analytics is completely OFF until the ID is set — nothing loads,
// nothing is sent, nothing can break.
//
// Why page views are sent manually: React Router swaps pages without a full
// reload, so GA4's automatic page_view only fires on the very first load. We
// turn that off (send_page_view: false) and send one page_view per route change.
//
// Safe by design: ad-blockers, a missing ID, or a failed script load all just
// result in no-ops — never an error in the app.

import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

const GA_ID = import.meta.env.VITE_GA_MEASUREMENT_ID || '';

let initialised = false;
function initGA() {
  if (initialised || !GA_ID || typeof window === 'undefined') return;
  initialised = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { send_page_view: false });
  // Load the real script when the browser is idle so it never competes with the
  // page for bandwidth on slow phones. Events queue in dataLayer meanwhile.
  const load = () => {
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
    document.head.appendChild(s);
  };
  if ('requestIdleCallback' in window) window.requestIdleCallback(load, { timeout: 4000 });
  else setTimeout(load, 2500);
}

// Record a meaningful action ("what did people DO"). Safe no-op if GA is off.
export function trackEvent(name, params = {}) {
  try {
    if (!GA_ID || typeof window.gtag !== 'function' || !name) return;
    window.gtag('event', name, { ...params, send_to: GA_ID });
  } catch {
    /* never let analytics interfere with the app */
  }
}

export default function Analytics() {
  const { pathname, search } = useLocation();
  // Google's Enhanced measurement already records the first page load, so we send page views only for
  // later route changes. (Sending the first one too counted every visit's first page twice.)
  const firstRender = useRef(true);

  useEffect(() => { initGA(); }, []);

  useEffect(() => {
    if (!GA_ID) return undefined;
    if (firstRender.current) { firstRender.current = false; return undefined; }
    // react-helmet updates document.title just after the route renders, so wait
    // a tick — otherwise GA records the previous page's title.
    const t = setTimeout(() => {
      trackEvent('page_view', {
        page_path: pathname + search,
        page_location: window.location.href,
        page_title: document.title,
      });
    }, 50);
    return () => clearTimeout(t);
  }, [pathname, search]);

  return null;
}
