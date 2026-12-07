// Tour packages from Darbhanga: ready-made trips with a price RANGE (never a fixed price).
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { tripAPI } from '../services/api';
import { useLang } from '../services/i18n';
import { TOURS } from '../data/tours';
import { bookingLink } from '../data/ride';
import { countEvent } from '../services/track';
import { useAuth } from '../context/AuthContext';
import SEO from '../components/SEO';
import PageHero from '../ui/PageHero';
import Icon from '../ui/Icon';
import { PHOTOS } from '../data/placePhotos';
import { PhotoCredits } from '../components/PhotoCredit';
const money = (n) => `₹${Number(n).toLocaleString('en-IN')}`;
export default function Tours() {
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [ranges, setRanges] = useState({});
  useEffect(() => { if (!authLoading) countEvent('tour_view', { once: true, user }); }, [authLoading]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    // The estimate API takes one-way distance and doubles it for a round trip, so ask for half.
    TOURS.forEach((t) => {
      tripAPI.estimate({ mode: 'outstation', vehicleType: 'car', distanceKm: t.km / 2, tripType: 'round-trip' })
        .then((r) => setRanges((m) => ({ ...m, [t.key]: r.data.estimate })))
        .catch(() => {});
    });
  }, []);
  const plan = (t) => { countEvent('tour_plan', { user }); navigate(bookingLink({
    type: 'car', plan: { mode: 'outstation' }, to: t.to, km: t.km / 2, tripType: 'round-trip', note: `Tour: ${t.en}`,
  })); };
  return (
    <div>
      <SEO path="/tours" />
      <PageHero
        eyebrow={L('Tours', 'टूर')}
        title={L('Tours from Darbhanga', 'दरभंगा से टूर')}
        sub={L('Pilgrimage, heritage and city trips with a local driver. Prices are ranges for a car, round trip. The driver confirms the final fare.', 'स्थानीय ड्राइवर के साथ तीर्थ, धरोहर और शहर की यात्राएँ। किराया कार, राउंड ट्रिप के लिए एक रेंज है। अंतिम किराया ड्राइवर तय करता है।')}
      />
      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {TOURS.map((t) => {
            const r = ranges[t.key];
            return (
              <div key={t.key} className="card card-hover overflow-hidden flex flex-col">
                <div className="relative aspect-video bg-brand-100">
                  {PHOTOS[t.photo] && <img src={PHOTOS[t.photo].src} alt={PHOTOS[t.photo].alt} loading="lazy" width="1200" height="675" className="w-full h-full object-cover" />}
                  <span className="absolute top-3 right-3 text-xs font-semibold bg-white/95 text-brand-700 rounded-full px-2.5 py-1 shadow-soft">{L(t.days, t.daysHi)}</span>
                </div>
                <div className="p-5 flex flex-col flex-1">
                <h2 className="font-display text-xl font-bold leading-snug">{L(t.en, t.hi)}</h2>
                <p className="text-sm text-ink-900/60 mt-1 flex-1">{L(t.stopsEn, t.stopsHi)}</p>
                <div className="text-xs text-ink-900/60 mt-3">~{t.km} km {L('round trip', 'राउंड ट्रिप')}</div>
                <div className="mt-1 min-h-[2.75rem]">
                  {r && r.high > 0 ? (
                    <div className="font-display text-2xl font-extrabold text-leaf-700">{money(r.low)} – {money(r.high)}</div>
                  ) : (
                    <div className="text-sm text-ink-900/60">{L('Price range loading…', 'किराया रेंज लोड हो रही है…')}</div>
                  )}
                </div>
                <div className="flex gap-2 mt-3">
                  <button onClick={() => plan(t)} className="btn-primary flex-1 !py-2.5 text-sm">{L('Plan this tour', 'यह टूर प्लान करें')}</button>
                  <Link to="/enquire?type=tour" className="btn-outline !py-2.5 !px-3.5 text-sm">{L('Ask', 'पूछें')}</Link>
                </div>
                </div>
              </div>
            );
          })}
        </div>
        <p className="text-xs text-ink-900/60 mt-6 max-w-2xl">
          {L('Ranges are for a car, round trip. Tolls, parking and, on multi-day tours, the driver\'s night stay can be extra. Bigger groups can ask for an SUV, 7-seater, tempo or bus.', 'रेंज कार, राउंड ट्रिप के लिए है। टोल, पार्किंग और कई दिन के टूर में ड्राइवर का रात का ठहराव अलग से लग सकता है। बड़े समूह के लिए SUV, 7-सीटर, टेम्पो या बस माँग सकते हैं।')}{' '}
          <Link to="/vehicles" className="text-brand-700 font-semibold hover:underline">{L('Browse cars', 'कारें देखें')} <Icon name="arrow" className="w-3.5 h-3.5 inline" /></Link>
        </p>
        <PhotoCredits keys={TOURS.map((t) => t.photo)} className="mt-4" />
      </div>
    </div>
  );
}
