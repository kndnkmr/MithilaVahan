import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useT, useLang } from '../services/i18n';
import { settingsAPI } from '../services/api';
import { usePwa } from '../context/PwaContext';
import { trackEvent } from '../components/Analytics';
import { shareApp } from '../services/share';
import SEO from '../components/SEO';
import Testimonials from '../components/Testimonials';
import FareQuote from '../components/FareQuote';
import HeroBookingWidget from '../components/HeroBookingWidget';
import Icon from '../ui/Icon';
import VehicleArt from '../ui/VehicleArt';
import { Section, SectionHead } from '../ui/Section';
import { HOME_FAQS, HOME_FAQS_HI } from '../data/faqs';
import { DESTINATIONS } from '../data/destinations';

// Vehicle cards: type, labels, a one-line "best for", and a tint for the illustration panel.
const VEHICLES = [
  { key: 'car', en: 'Car', hi: 'कार', bestEn: '4 seats · city and outstation', bestHi: '4 सीट · शहर और आउटस्टेशन', tint: 'from-brand-100 to-brand-50', art: 'text-brand-500' },
  { key: 'auto', en: 'Auto', hi: 'ऑटो', bestEn: '3 seats · short city hops', bestHi: '3 सीट · शहर में छोटी दूरी', tint: 'from-leaf-50 to-white', art: 'text-leaf-600' },
  { key: 'tempo', en: 'Tempo', hi: 'टेम्पो', bestEn: '9–12 seats · family groups', bestHi: '9–12 सीट · परिवार और समूह', tint: 'from-sky-100 to-white', art: 'text-sky-600' },
  { key: 'bus', en: 'Bus', hi: 'बस', bestEn: '20+ seats · weddings, events', bestHi: '20+ सीट · शादी, आयोजन', tint: 'from-amber-100 to-white', art: 'text-amber-500' },
  { key: 'truck', en: 'Truck', hi: 'ट्रक', bestEn: 'Goods and shifting', bestHi: 'सामान और शिफ्टिंग', tint: 'from-rose-100 to-white', art: 'text-rose-600' },
  { key: 'bike', en: 'Bike', hi: 'बाइक', bestEn: 'Quick solo rides', bestHi: 'अकेले की तेज़ सवारी', tint: 'from-violet-100 to-white', art: 'text-violet-600' },
];

// Main tiles lead with cars and autos. Everything else sits under "More vehicles".
const MAIN_TILES = [
  { ...VEHICLES.find((v) => v.key === 'car'), to: '/vehicles?type=car', bestEn: 'Hatchback, sedan, SUV · city and outstation', bestHi: 'हैचबैक, सेडान, SUV · शहर और आउटस्टेशन' },
  { ...VEHICLES.find((v) => v.key === 'auto'), to: '/vehicles?type=auto' },
  { ...VEHICLES.find((v) => v.key === 'car'), key: 'luxury', en: 'Luxury', hi: 'लक्ज़री', bestEn: 'SUVs and premium sedans', bestHi: 'SUV और प्रीमियम सेडान', tint: 'from-amber-100 to-white', art: 'text-amber-500', to: '/vehicles?tag=luxury' },
  { ...VEHICLES.find((v) => v.key === 'car'), key: 'wedding', en: 'Wedding', hi: 'शादी', bestEn: 'Decorated cars and buses', bestHi: 'सजी हुई कार और बस', tint: 'from-rose-100 to-white', art: 'text-rose-500', to: '/vehicles?plan=wedding' },
];
const MORE_VEHICLES = VEHICLES.filter((v) => !['car', 'auto'].includes(v.key));
// Indicative price guide. Mirrors the /fares page; admin fareGuide (server settings) overrides it.
const PRICE_GUIDE = [
  ['Hatchback', 'WagonR, Alto or similar', '₹10/km', '₹2,200'],
  ['Sedan', 'Dzire, Etios or similar', '₹11/km', '₹2,500'],
  ['SUV', 'Ertiga, Bolero, Innova', '₹14/km', '₹3,200'],
  ['Tempo / Van', 'Pickup, mini goods', '₹18/km', '₹3,500'],
];

// Routes shown as photo cards (names must match src/data/destinations.js).
const ROUTE_NAMES = ['Patna', 'Madhubani', 'Saharsa', 'Muzaffarpur', 'Sitamarhi', 'Janakpur'];
const ROUTE_ACCENTS = [
  'from-brand-600 to-ink-800', 'from-leaf-600 to-ink-800', 'from-sky-700 to-ink-800',
  'from-rose-700 to-ink-800', 'from-violet-700 to-ink-800', 'from-amber-600 to-ink-800',
];
// Same "from" formula as the Routes page: base 50 + 11/km, rounded to 50.
const fromFare = (km) => `₹${(Math.round((50 + 11 * km) / 50) * 50).toLocaleString('en-IN')}`;

export default function Home() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const t = useT();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const { canInstall, isInstalled, promptInstall } = usePwa();
  const [openFaq, setOpenFaq] = useState(0);

  const handleShare = () => shareApp(user, 'home');

  const [fareGuide, setFareGuide] = useState(null);
  useEffect(() => {
    settingsAPI.get().then((r) => setFareGuide(r.data.settings.fareGuide)).catch(() => {});
  }, []);

  const go = (path) => {
    navigate(path); // guests can fill the form; login happens when they submit
  };

  const CLASS_HI = { Hatchback: 'हैचबैक', Sedan: 'सेडान', SUV: 'SUV', Auto: 'ऑटो', 'Tempo / Van': 'टेम्पो / वैन', Bus: 'बस', Truck: 'ट्रक', Bike: 'बाइक' };
  const clsLabel = (c) => (lang === 'hi' && CLASS_HI[c] ? CLASS_HI[c] : c);
  const routes = ROUTE_NAMES.map((n) => DESTINATIONS.find((d) => d.name === n)).filter(Boolean);
  const rates = fareGuide && fareGuide.length > 0
    ? fareGuide.map((r) => [r.label, `₹${r.perKm}/km`, `₹${(r.perDay || 0).toLocaleString('en-IN')}`])
    : PRICE_GUIDE.map(([cls, , perKm, day]) => [cls, perKm, day]);

  return (
    <div>
      <SEO path="/" />

      {/* ============ HERO ============ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900 text-white">
        <div className="absolute inset-0 pattern-gold opacity-[0.07]" aria-hidden="true" />
        <div className="absolute -top-32 -left-24 w-[28rem] h-[28rem] rounded-full bg-brand-500/20 blur-3xl" aria-hidden="true" />
        <div className="absolute -bottom-40 right-0 w-[32rem] h-[32rem] rounded-full bg-brand-500/15 blur-3xl" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-4 pt-10 pb-14 sm:pt-16 sm:pb-20 grid lg:grid-cols-[1.1fr_0.9fr] gap-10 items-center">
          <div className="animate-rise">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/15 px-3.5 py-1.5 text-sm backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60 animate-ping" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-green-400" />
              </span>
              {L('Now serving Darbhanga & Muzaffarpur', 'दरभंगा व मुजफ्फरपुर में उपलब्ध')}
            </span>
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl leading-[1.05] mt-5">
              {lang === 'hi' ? (
                <>मिथिलांचल में <span className="text-brand-400">ईमानदार किराये</span> पर सवारी</>
              ) : (
                <>Rides across Mithilanchal, at an <span className="text-brand-400">honest fare</span></>
              )}
            </h1>
            <p className="mt-5 text-lg text-brand-100/85 max-w-xl">{t('heroSub')}</p>

            <div className="mt-7 max-w-xl">
              <HeroBookingWidget />
            </div>

            <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2.5 text-sm text-brand-50/90">
              {[
                ['shield', L('Verified drivers', 'जाँचे-परखे ड्राइवर')],
                ['pin', L('Live tracking', 'लाइव ट्रैकिंग')],
                ['rupee', L('0% commission', '0% कमीशन')],
                ['alert', L('SOS & trip sharing', 'SOS व ट्रिप शेयरिंग')],
              ].map(([icon, label]) => (
                <li key={label} className="inline-flex items-center gap-2">
                  <span className="grid place-items-center w-7 h-7 rounded-full bg-white/10"><Icon name={icon} className="w-4 h-4 text-brand-300" /></span>
                  {label}
                </li>
              ))}
            </ul>
          </div>

          {/* Visual: a sample route ticket over an illustrated car (large screens) */}
          <div className="hidden lg:block relative h-[28rem] animate-rise" style={{ animationDelay: '.15s' }} aria-hidden="true">
            <div className="absolute inset-x-0 top-10 bottom-0 rounded-[2.5rem] bg-gradient-to-b from-white/10 to-white/0 border border-white/10" />
            <div className="absolute inset-x-6 bottom-14 text-brand-500 animate-floaty drop-shadow-[0_24px_30px_rgba(0,0,0,.45)]">
              <VehicleArt type="car" />
            </div>
            <div className="absolute left-0 right-0 bottom-10 border-t-2 border-dashed border-white/25" />
            <div className="absolute top-0 right-2 w-72 rounded-2xl bg-white text-ink-900 shadow-lift p-4 -rotate-2">
              <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-brand-600">
                <span>{L('Sample trip', 'नमूना ट्रिप')}</span><span>{L('One-way', 'वन-वे')}</span>
              </div>
              <div className="mt-2 flex items-center gap-3">
                <div className="flex flex-col items-center">
                  <span className="w-2.5 h-2.5 rounded-full bg-leaf-500" />
                  <span className="w-px h-7 bg-ink-900/20" />
                  <span className="w-2.5 h-2.5 rounded-full bg-brand-500" />
                </div>
                <div className="flex-1">
                  <div className="font-display font-bold leading-tight">Darbhanga</div>
                  <div className="text-xs text-ink-900/60 my-1.5">140 km · ~3.5 {L('hrs', 'घंटे')}</div>
                  <div className="font-display font-bold leading-tight">Patna</div>
                </div>
                <div className="text-right">
                  <div className="text-[11px] text-ink-900/60">{L('from', 'शुरू')}</div>
                  <div className="font-display font-extrabold text-2xl text-brand-600">{fromFare(140)}</div>
                </div>
              </div>
            </div>
            <div className="absolute top-44 left-0 rounded-xl bg-white/95 text-ink-900 shadow-lift px-3.5 py-2.5 flex items-center gap-2.5 rotate-2">
              <span className="grid place-items-center w-9 h-9 rounded-full bg-leaf-50 text-leaf-600"><Icon name="check" className="w-5 h-5" /></span>
              <div className="leading-tight">
                <div className="text-sm font-bold">{L('Driver verified', 'ड्राइवर सत्यापित')}</div>
                <div className="text-xs text-ink-900/60">{L('Documents checked', 'दस्तावेज़ जाँचे गए')}</div>
              </div>
            </div>
          </div>
        </div>
        <div className="border-strip" aria-hidden="true" />
      </section>

      {/* ============ POPULAR SEARCHES ============ */}
      <section className="bg-paper-100">
        <div className="max-w-6xl mx-auto px-4 py-5 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-ink-900/60 mr-1">{L('Popular:', 'लोकप्रिय:')}</span>
          {[
            ['plane', L('Airport cab', 'एयरपोर्ट कैब'), '/book?mode=airport'],
            ['plane', L('Muzaffarpur → Airport', 'मुजफ्फरपुर → एयरपोर्ट'), '/book?mode=airport&airportDir=drop&airportName=Darbhanga%20Airport%20(DBR)'],
            ['sparkles', L('Luxury car', 'लक्ज़री कार'), '/vehicles?tag=luxury'],
            ['heart', L('Wedding car', 'शादी की कार'), '/vehicles?plan=wedding'],
            ['route', L('Darbhanga → Patna', 'दरभंगा → पटना'), '/destinations/patna'],
          ].map(([icon, label, path]) => (
            <button key={label} onClick={() => navigate(path)} className="chip">
              <Icon name={icon} className="w-4 h-4 text-brand-600" /> {label}
            </button>
          ))}
        </div>
      </section>

      {/* ============ PICK YOUR RIDE ============ */}
      <Section tone="paper" className="!pt-0">
        <SectionHead
          eyebrow={L('Vehicles', 'वाहन')}
          title={t('whatNeed')}
          sub={<>{t('tapVehicle')} · <Link to="/vehicles" className="text-brand-700 font-semibold hover:underline">{L('Browse listed vehicles with photos', 'फ़ोटो सहित सूचीबद्ध वाहन देखें')} →</Link></>}
        />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
          {MAIN_TILES.map((v) => (
            <button
              key={v.key}
              onClick={() => go(v.to)}
              className="group card card-hover overflow-hidden text-left"
            >
              <div className={`bg-gradient-to-b ${v.tint} px-5 pt-6 pb-2`}>
                <div className={`${v.art} transition-transform duration-300 group-hover:translate-x-1.5`}>
                  <VehicleArt type={v.key} />
                </div>
              </div>
              <div className="p-4 sm:p-5 flex items-end justify-between gap-2">
                <div>
                  <div className="font-display text-xl font-bold leading-tight">{v.en} <span className="text-ink-900/60 text-base font-medium">· {v.hi}</span></div>
                  <div className="text-sm text-ink-900/55 mt-0.5">{L(v.bestEn, v.bestHi)}</div>
                </div>
                <span className="shrink-0 grid place-items-center w-9 h-9 rounded-full bg-brand-50 text-brand-600 group-hover:bg-brand-600 group-hover:text-white transition">
                  <Icon name="arrow" className="w-4 h-4" />
                </span>
              </div>
            </button>
          ))}
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold text-ink-900/60 mr-1">{L('More vehicles:', 'और वाहन:')}</span>
          {MORE_VEHICLES.map((v) => (
            <button key={v.key} onClick={() => go(`/vehicles?type=${v.key}`)} className="chip">{L(v.en, v.hi)}</button>
          ))}
          <Link to="/tours" className="chip"><Icon name="compass" className="w-4 h-4 text-brand-600" /> {L('Tours', 'टूर')}</Link>
        </div>

      </Section>
      {/* ============ HOW IT WORKS ============ */}
      <Section tone="white">
        <SectionHead
          eyebrow={L('How it works', 'कैसे काम करता है')}
          title={L('Booked in three simple steps', 'तीन आसान स्टेप में बुकिंग')}
        />
        <ol className="grid md:grid-cols-3 gap-6 md:gap-8 relative">
          <div className="hidden md:block absolute top-9 left-[16%] right-[16%] border-t-2 border-dashed border-brand-200" aria-hidden="true" />
          {[
            ['search', L('Tell us your trip', 'अपनी ट्रिप बताएँ'), L('Pick pickup, drop, date and vehicle. See the fare estimate before you commit.', 'पिकअप, ड्रॉप, तारीख़ और गाड़ी चुनें। पक्का करने से पहले किराया अनुमान देखें।')],
            ['users', L('A local driver accepts', 'स्थानीय ड्राइवर स्वीकार करता है'), L('Nearby approved drivers see your request. You get their details and can follow them live.', 'आसपास के अप्रूव्ड ड्राइवर रिक्वेस्ट देखते हैं। आपको उनकी जानकारी मिलती है और आप उन्हें लाइव देख सकते हैं।')],
            ['rupee', L('Ride, then pay the driver', 'सफ़र करें, फिर ड्राइवर को भुगतान'), L('Cash or UPI straight to the driver. We take no commission and never hold your money.', 'नकद या UPI से सीधे ड्राइवर को। हम कोई कमीशन नहीं लेते और आपका पैसा नहीं रखते।')],
          ].map(([icon, title, desc], i) => (
            <li key={title} className="relative text-center">
              <div className="relative mx-auto w-[4.5rem] h-[4.5rem] rounded-2xl bg-gradient-to-br from-brand-400 to-brand-600 text-white grid place-items-center shadow-[0_12px_24px_-10px_rgba(201,97,27,.8)]">
                <Icon name={icon} className="w-8 h-8" />
                <span className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-ink-900 text-white text-sm font-bold grid place-items-center border-2 border-white">{i + 1}</span>
              </div>
              <h3 className="font-display text-xl font-bold mt-5">{title}</h3>
              <p className="text-ink-900/60 mt-2 max-w-xs mx-auto">{desc}</p>
            </li>
          ))}
        </ol>
        <div className="text-center mt-10">
          <Link to="/how-it-works" className="btn-outline">{L('See the full guide', 'पूरी गाइड देखें')} <Icon name="arrow" className="w-4 h-4" /></Link>
        </div>
      </Section>

      {/* ============ POPULAR ROUTES (photo cards) ============ */}
      <Section tone="paper">
        <SectionHead
          eyebrow={L('Outstation', 'आउटस्टेशन')}
          title={t('popularRoutes')}
          sub={t('tapToBook')}
        />
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {routes.map((d, i) => (
            <button
              key={d.slug}
              onClick={() => go(`/book?mode=outstation&to=${encodeURIComponent(d.name)}`)}
              className={`group relative overflow-hidden rounded-2xl text-left text-white p-5 min-h-[11.5rem] bg-gradient-to-br ${ROUTE_ACCENTS[i % ROUTE_ACCENTS.length]} shadow-soft hover:shadow-lift hover:-translate-y-1 transition duration-200`}
            >
              <div className="absolute inset-0 pattern-gold opacity-[0.08]" aria-hidden="true" />
              <div className="relative flex items-start justify-between gap-3">
                <span className="rounded-full bg-white/15 backdrop-blur px-2.5 py-1 text-xs font-semibold">{d.km} km · {d.time}</span>
                <span className="grid place-items-center w-8 h-8 rounded-full bg-white/15 group-hover:bg-white group-hover:text-ink-900 transition"><Icon name="arrow" className="w-4 h-4" /></span>
              </div>
              <div className="relative mt-5 flex items-center gap-2 text-xs text-white/75">
                <span className="w-2.5 h-2.5 rounded-full bg-white" />
                <span className="flex-1 border-t-2 border-dashed border-white/40" />
                <span className="w-2.5 h-2.5 rounded-full border-2 border-white" />
              </div>
              <div className="relative flex justify-between text-xs text-white/75 mt-1.5"><span>Darbhanga</span><span>{d.name}</span></div>
              <div className="relative mt-3 flex items-end justify-between gap-3">
                <div className="font-display text-3xl font-extrabold leading-none">{d.name}</div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] text-white/70">{L('from', 'शुरू')}</div>
                  <div className="font-display text-xl font-bold">{fromFare(d.km)}</div>
                </div>
              </div>
            </button>
          ))}
        </div>
        <div className="text-center mt-8 flex flex-wrap justify-center gap-3">
          <Link to="/routes" className="btn-outline">{L('All routes & airport transfers', 'सभी रूट और एयरपोर्ट ट्रांसफ़र')}</Link>
          <Link to="/destinations" className="btn-outline">{L('Places to explore', 'घूमने की जगहें')}</Link>
        </div>
      </Section>

      {/* ============ MORE THAN A RIDE ============ */}
      <Section tone="white">
        <SectionHead
          eyebrow={L('Services', 'सेवाएँ')}
          title={L('More than a ride', 'सिर्फ़ सवारी से ज़्यादा')}
          sub={L('Airport pickups, weddings, office travel and tours, planned with a local team.', 'एयरपोर्ट पिकअप, शादी, ऑफ़िस यात्रा और टूर, स्थानीय टीम के साथ।')}
        />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            ['plane', L('Airport transfers', 'एयरपोर्ट ट्रांसफ़र'), L('To and from Darbhanga Airport (DBR)', 'दरभंगा एयरपोर्ट (DBR) आना-जाना'), '/book?mode=airport'],
            ['heart', L('Weddings & events', 'शादी और आयोजन'), L('Decorated cars, buses and tempos', 'सजी हुई कार, बस और टेम्पो'), '/enquire?type=wedding'],
            ['briefcase', L('Corporate travel', 'कॉर्पोरेट यात्रा'), L('Staff pickup and monthly plans', 'स्टाफ़ पिकअप और मासिक प्लान'), '/enquire?type=corporate'],
            ['compass', L('Tour packages', 'टूर पैकेज'), L('Bodh Gaya, Janakpur, Kathmandu and more', 'बोधगया, जनकपुर, काठमांडू और अन्य'), '/enquire?type=tour'],
            ['calendar', L('Hourly & daily rental', 'घंटे/दिन का किराया'), L('A car and driver for as long as you need', 'जितना चाहें उतनी देर कार और ड्राइवर'), '/book?mode=hire'],
            ['sparkles', L('Luxury cars', 'लक्ज़री कारें'), L('SUVs and premium sedans', 'SUV और प्रीमियम सेडान'), '/vehicles?tag=luxury'],
          ].map(([icon, title, sub, to]) => (
            <Link key={title} to={to} className="group card card-hover p-5 flex flex-col">
              <span className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 grid place-items-center group-hover:bg-brand-600 group-hover:text-white transition">
                <Icon name={icon} className="w-6 h-6" />
              </span>
              <div className="font-display text-lg font-bold mt-3 leading-tight">{title}</div>
              <p className="text-sm text-ink-900/55 mt-1 flex-1">{sub}</p>
            </Link>
          ))}
        </div>
        <div className="text-center mt-8">
          <Link to="/services" className="inline-block py-2 text-brand-700 font-semibold hover:underline">
            {L('View all services', 'सभी सेवाएँ देखें')} →
          </Link>
        </div>
      </Section>

      {/* ============ FARES ============ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink-700 via-ink-800 to-ink-900 text-white">
        <div className="absolute inset-0 pattern-gold opacity-[0.06]" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-4 py-16 sm:py-20 grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="eyebrow !text-brand-300">{L('Fares', 'किराया')}</span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight mt-1.5">{L('Know the fare before you ride', 'सफ़र से पहले किराया जानें')}</h2>
            <p className="mt-3 text-brand-100/80 text-lg">
              {L('Each owner sets a per-km rate. You see an estimate up front and the driver confirms the final fare. No surge, no hidden charges.', 'हर मालिक प्रति किमी दर तय करता है। आपको पहले अनुमान दिखता है और ड्राइवर अंतिम किराया बताता है। कोई सर्ज या छिपा शुल्क नहीं।')}
            </p>
            <div className="mt-6 grid grid-cols-2 gap-3">
              {rates.slice(0, 4).map(([cls, perKm, day]) => (
                <div key={cls} className="rounded-xl bg-white/[0.07] border border-white/10 p-3.5 backdrop-blur">
                  <div className="text-sm text-brand-100/70">{clsLabel(cls)}</div>
                  <div className="font-display text-2xl font-extrabold text-brand-300 leading-tight">{perKm}</div>
                  <div className="text-xs text-brand-100/60">{L('Full day', 'पूरा दिन')} {day}</div>
                </div>
              ))}
            </div>
            <p className="text-xs text-brand-100/50 mt-3">{L('Indicative rates, driver included.', 'अनुमानित दरें, ड्राइवर सहित।')} <Link to="/fares" className="underline hover:text-white inline-block py-1.5">{L('How fares work', 'किराया कैसे तय होता है')}</Link></p>
          </div>
          <div className="text-ink-900"><FareQuote /></div>
        </div>
      </section>

      {/* ============ WHY ============ */}
      <Section tone="paper">
        <SectionHead
          eyebrow={L('Why MithilaVahan', 'क्यों MithilaVahan')}
          title={L('Local, fair and safe', 'स्थानीय, न्यायसंगत और सुरक्षित')}
        />
        <div className="grid md:grid-cols-3 gap-4 sm:gap-5">
          <div className="md:row-span-2 card p-7 bg-gradient-to-br from-brand-500 to-brand-700 text-white border-0 relative overflow-hidden">
            <div className="absolute inset-0 pattern-gold opacity-[0.09]" aria-hidden="true" />
            <div className="relative h-full flex flex-col">
              <span className="w-12 h-12 rounded-2xl bg-white/20 grid place-items-center"><Icon name="rupee" className="w-6 h-6" /></span>
              <div className="font-display text-6xl font-extrabold mt-6 leading-none">0%</div>
              <div className="font-display text-2xl font-bold mt-1">{L('commission', 'कमीशन')}</div>
              <p className="mt-3 text-white/85 flex-1">{L('Riders pay the driver directly. Drivers keep every rupee of the fare. We never hold your money.', 'यात्री सीधे ड्राइवर को भुगतान करते हैं। ड्राइवर को पूरा किराया मिलता है। हम आपका पैसा नहीं रखते।')}</p>
              <Link to="/drive" className="btn-light mt-6 self-start">{L('Drive with us', 'हमारे साथ चलाएँ')} <Icon name="arrow" className="w-4 h-4" /></Link>
            </div>
          </div>
          {[
            ['pin', L('Live tracking', 'लाइव ट्रैकिंग'), L('Watch your driver approach on a live map, and follow the trip all the way.', 'अपने ड्राइवर को लाइव मैप पर आते देखें और पूरी ट्रिप फ़ॉलो करें।')],
            ['alert', L('SOS and trip sharing', 'SOS और ट्रिप शेयरिंग'), L('Share your trip with family and raise an SOS that alerts our team.', 'परिवार से ट्रिप शेयर करें और SOS दबाकर हमारी टीम को अलर्ट करें।')],
            ['shield', L('Local and verified', 'स्थानीय और सत्यापित'), L('Mithilanchal drivers and vehicles, documents checked by our team.', 'मिथिलांचल के ड्राइवर और गाड़ियाँ, दस्तावेज़ हमारी टीम ने जाँचे।')],
            ['globe', L('In your language', 'आपकी भाषा में'), L('The whole app works in Hindi and English, with one tap to switch.', 'पूरा ऐप हिंदी और अंग्रेज़ी में चलता है, एक टैप में बदलें।')],
          ].map(([icon, title, desc]) => (
            <div key={title} className="card p-6">
              <span className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 grid place-items-center"><Icon name={icon} className="w-6 h-6" /></span>
              <div className="font-display text-lg font-bold mt-3">{title}</div>
              <p className="text-sm text-ink-900/60 mt-1">{desc}</p>
            </div>
          ))}
        </div>
      </Section>

      {/* ============ LOCAL STORY ============ */}
      <section className="bg-white">
        <div className="max-w-4xl mx-auto px-4 py-14 sm:py-16">
          <span className="eyebrow">{L('Our home', 'हमारा घर')}</span>
          <h2 className="font-display text-3xl font-extrabold mt-1.5">{L('Travelling in and around Darbhanga', 'दरभंगा और आसपास की यात्रा')}</h2>
          <div className="text-ink-900/70 space-y-3 mt-4 leading-relaxed">
            <p>
              {L("Darbhanga, the cultural heart of Mithilanchal, is known for Mithila (Madhubani) painting, Dhrupad music and the heritage of the Darbhanga Raj. Whether you're visiting the Raj Qila, Shyama Temple, or heading out to Madhubani for art, MithilaVahan makes it easy to get a car, tempo or bus with a trusted local driver.", 'मिथिलांचल का सांस्कृतिक दिल दरभंगा मिथिला (मधुबनी) पेंटिंग, ध्रुपद संगीत और दरभंगा राज की विरासत के लिए जाना जाता है। राज किला, श्यामा मंदिर जाना हो या कला के लिए मधुबनी, MithilaVahan से भरोसेमंद स्थानीय ड्राइवर के साथ कार, टेम्पो या बस लेना आसान है।')}
            </p>
            <p>
              {L("Need to reach Patna for work, the airport for a flight, or a wedding a few towns over? Book an outstation trip one-way or round-trip. Moving goods? Hire a tempo or truck by the day. It's local transport, run by locals, for Mithilanchal.", 'काम के लिए पटना, फ़्लाइट के लिए एयरपोर्ट, या पास के शहर में शादी? वन-वे या राउंड-ट्रिप बुक करें। सामान ले जाना है? दिन भर के लिए टेम्पो या ट्रक लें। स्थानीय लोगों द्वारा, मिथिलांचल के लिए स्थानीय परिवहन।')}
            </p>
          </div>
        </div>
      </section>

      <Testimonials limit={6} />

      {/* ============ FAQ ============ */}
      <Section tone="paper" inner="max-w-6xl">
        <div className="grid lg:grid-cols-[0.8fr_1.2fr] gap-10">
          <div>
            <SectionHead align="left" eyebrow={L('FAQ', 'सवाल-जवाब')} title={t('faq')} sub={L('Everything you need to know before booking.', 'बुकिंग से पहले जो कुछ जानना ज़रूरी है।')} className="!mb-6" />
            <p className="text-sm text-ink-900/60">{L('Still stuck?', 'अब भी सवाल है?')} <Link to="/contact" className="text-brand-700 font-semibold hover:underline inline-block py-1.5">{L('Talk to us', 'हमसे बात करें')}</Link></p>
          </div>
          <div className="space-y-3">
            {(lang === 'hi' ? HOME_FAQS_HI : HOME_FAQS).map(([q, a], i) => {
              const open = openFaq === i;
              return (
                <div key={i} className={`card overflow-hidden transition ${open ? 'border-brand-300 shadow-lift' : ''}`}>
                  <button
                    onClick={() => setOpenFaq(open ? null : i)}
                    aria-expanded={open}
                    className="w-full flex justify-between items-center gap-3 px-5 py-4 text-left font-semibold"
                  >
                    <span>{q}</span>
                    <span className={`shrink-0 grid place-items-center w-7 h-7 rounded-full transition ${open ? 'bg-brand-600 text-white rotate-180' : 'bg-brand-50 text-brand-600'}`}>
                      <Icon name="chevron" className="w-4 h-4" />
                    </span>
                  </button>
                  {open && <p className="px-5 pb-5 text-ink-900/65 leading-relaxed">{a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </Section>

      {/* ============ DRIVER CTA ============ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-500 to-brand-700 text-white">
        <div className="absolute inset-0 pattern-gold opacity-[0.1]" aria-hidden="true" />
        <div className="relative max-w-6xl mx-auto px-4 py-14 sm:py-16 grid md:grid-cols-[1fr_auto] gap-8 items-center">
          <div>
            <span className="eyebrow !text-white/80">{L('For vehicle owners', 'वाहन मालिकों के लिए')}</span>
            <h2 className="font-display text-3xl sm:text-4xl font-extrabold leading-tight mt-1.5">{t('ownVehicle')}</h2>
            <p className="mt-3 text-white/85 text-lg max-w-xl">
              {L('List your car, tempo, bus or truck and earn from local rides, day hires and outstation trips. Keep 100% of your fare.', 'अपनी कार, टेम्पो, बस या ट्रक जोड़ें और लोकल राइड, दिन के किराये और आउटस्टेशन ट्रिप से कमाएँ। पूरा किराया आपका।')}
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              {!user && <Link to="/drive" className="btn-light">{t('registerDriver')} <Icon name="arrow" className="w-4 h-4" /></Link>}
              <Link to={user ? '/drive' : '/how-it-works'} className="inline-flex items-center gap-2 rounded-xl border border-white/40 px-5 py-2.5 font-medium hover:bg-white/10 transition">
                {user ? L('How driving works', 'ड्राइविंग कैसे काम करती है') : L('How it works', 'कैसे काम करता है')}
              </Link>
            </div>
          </div>
          <div className="hidden md:block w-72 text-white/95 animate-drive" aria-hidden="true"><VehicleArt type="tempo" /></div>
        </div>
      </section>

      {/* ============ APP STRIP ============ */}
      <section className="bg-white border-t">
        <div className="max-w-6xl mx-auto px-4 py-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <span className="hidden sm:grid w-12 h-12 rounded-2xl bg-brand-50 text-brand-600 place-items-center"><Icon name="phoneApp" className="w-6 h-6" /></span>
            <div>
              <div className="font-display text-lg font-bold">{L('Keep MithilaVahan on your phone', 'MithilaVahan को फ़ोन में रखें')}</div>
              <div className="text-sm text-ink-900/55">{L('No app store needed. Opens like an app.', 'ऐप स्टोर की ज़रूरत नहीं। ऐप की तरह खुलता है।')}</div>
            </div>
          </div>
          <div className="flex gap-2">
            {!isInstalled && (
              <button
                onClick={() => { trackEvent('install_click', { native: canInstall }); if (canInstall) promptInstall(); else navigate('/install'); }}
                className="btn-primary"
              >
                <Icon name="download" className="w-4 h-4" /> {L('Install app', 'ऐप इंस्टॉल करें')}
              </button>
            )}
            <button onClick={handleShare} className="btn-outline">
              <Icon name="share" className="w-4 h-4" /> {L('Share', 'साझा करें')}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
