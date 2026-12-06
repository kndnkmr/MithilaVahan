// Floating "Need help? WhatsApp us" button — shown to GUESTS only (mirrors
// ProMedicoz). Visitors who haven't signed up yet are the ones who get stuck;
// once logged in they have trip chat/call, SOS and the Support page, so a
// floating button would just add clutter on mobile.
//
// The number comes from VITE_WHATSAPP_NUMBER (digits with country code, e.g.
// 919876543210). If it isn't set the button simply doesn't render — we never
// guess a number.

import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../services/i18n';
import { trackEvent } from './Analytics';

const NUMBER = (import.meta.env.VITE_WHATSAPP_NUMBER || '').replace(/\D/g, '');

// Pages where the button gets in the way (focused forms, reading, or the page
// already has its own sticky bar).
const HIDE_ON = ['/login', '/register', '/forgot-password', '/reset-password', '/book', '/enquire', '/blog'];

export default function WhatsAppHelp() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const lang = useLang();
  const [scrolling, setScrolling] = useState(false);

  // On phones, fade out while scrolling so it never sits over text being read.
  useEffect(() => {
    let t;
    const onScroll = () => {
      setScrolling(true);
      clearTimeout(t);
      t = setTimeout(() => setScrolling(false), 1000);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => { window.removeEventListener('scroll', onScroll); clearTimeout(t); };
  }, []);

  if (!NUMBER || loading || user) return null;
  if (HIDE_ON.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null;

  const message = lang === 'hi'
    ? 'नमस्ते MithilaVahan, मुझे मदद चाहिए:\n\n1. गाड़ी बुक करना\n2. किराया जानना\n3. कुछ और\n\nकृपया मदद करें।'
    : 'Hi MithilaVahan, I need help with:\n\n1. Booking a vehicle\n2. Fare details\n3. Something else\n\nPlease assist me.';

  return (
    <a
      href={`https://wa.me/${NUMBER}?text=${encodeURIComponent(message)}`}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => trackEvent('whatsapp_click', { page: pathname })}
      aria-label={lang === 'hi' ? 'WhatsApp पर मदद लें' : 'Get help on WhatsApp'}
      className={`fixed bottom-20 md:bottom-4 right-4 z-50 flex items-center gap-2 bg-green-500 hover:bg-green-600 text-white rounded-full pl-3 pr-4 py-2.5 shadow-lg transition-all duration-300 ${
        scrolling ? 'max-md:opacity-0 max-md:pointer-events-none max-md:translate-y-2' : 'opacity-100'
      }`}
    >
      <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
        <path d="M17.5 14.4c-.3-.1-1.7-.8-1.9-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.8-.7-1.4-1.6-1.6-1.9-.2-.3 0-.4.1-.6.1-.1.3-.3.4-.5.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.1-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5.7.3 1.3.5 1.7.6.7.2 1.4.2 1.9.1.6-.1 1.7-.7 2-1.4.2-.7.2-1.3.2-1.4-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 00-8.6 15L2 22l5.2-1.4A10 10 0 1012 2z" />
      </svg>
      <span className="text-sm font-medium">{lang === 'hi' ? 'मदद चाहिए?' : 'Need help?'}</span>
    </a>
  );
}
