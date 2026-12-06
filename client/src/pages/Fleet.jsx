// Fleet / vehicle-type guide — helps riders pick the right vehicle (seats,
// luggage, best-for) and is good SEO. Each card can jump into booking prefilled.
// Content is data ({ en, hi } pairs): add a vehicle by adding one entry to FLEET.
import { useNavigate } from 'react-router-dom';
import SEO from '../components/SEO';
import { useBi, useLang } from '../services/i18n';
const FLEET = [
  { emoji: '🚗', type: 'car', name: { en: 'Car (hatchback / sedan)', hi: 'कार (हैचबैक / सेडान)' }, short: { en: 'Car', hi: 'कार' },
    seats: { en: '4 passengers', hi: '4 यात्री' }, luggage: { en: '2–3 bags', hi: '2–3 बैग' },
    bestFor: { en: 'City rides, airport runs, small-family outstation trips.', hi: 'शहर की सवारी, एयरपोर्ट, छोटे परिवार की आउटस्टेशन यात्रा।' } },
  { emoji: '🚙', type: 'car', tag: 'luxury', name: { en: 'SUV', hi: 'SUV' }, short: { en: 'SUV', hi: 'SUV' },
    seats: { en: '6–7 passengers', hi: '6–7 यात्री' }, luggage: { en: '4–5 bags', hi: '4–5 बैग' },
    bestFor: { en: 'Bigger families, rough roads, comfortable long outstation journeys.', hi: 'बड़े परिवार, ख़राब सड़कें, आरामदायक लंबी आउटस्टेशन यात्रा।' } },
  { emoji: '🛺', type: 'auto', name: { en: 'Auto', hi: 'ऑटो' }, short: { en: 'Auto', hi: 'ऑटो' },
    seats: { en: '3 passengers', hi: '3 यात्री' }, luggage: { en: '1 bag', hi: '1 बैग' },
    bestFor: { en: 'Short, quick and cheap trips within the city.', hi: 'शहर के भीतर छोटी, तेज़ और सस्ती यात्रा।' } },
  { emoji: '🚐', type: 'tempo', name: { en: 'Tempo Traveller', hi: 'टेंपो ट्रैवलर' }, short: { en: 'Tempo', hi: 'टेंपो' },
    seats: { en: '9–12 passengers', hi: '9–12 यात्री' }, luggage: { en: 'Plenty', hi: 'काफ़ी' },
    bestFor: { en: 'Group tours, pilgrimages and family functions.', hi: 'ग्रुप टूर, तीर्थयात्रा और पारिवारिक कार्यक्रम।' } },
  { emoji: '🚌', type: 'bus', name: { en: 'Bus', hi: 'बस' }, short: { en: 'Bus', hi: 'बस' },
    seats: { en: '20+ passengers', hi: '20+ यात्री' }, luggage: { en: 'Large', hi: 'ज़्यादा' },
    bestFor: { en: 'Big groups, weddings and event transport.', hi: 'बड़े समूह, शादी और आयोजनों के लिए।' } },
  { emoji: '🚚', type: 'truck', name: { en: 'Truck / goods carrier', hi: 'ट्रक / माल वाहक' }, short: { en: 'Truck', hi: 'ट्रक' },
    seats: { en: 'Driver + goods', hi: 'ड्राइवर + सामान' }, luggage: { en: 'Cargo', hi: 'माल' },
    bestFor: { en: 'Moving goods, furniture and materials across Mithilanchal.', hi: 'मिथिलांचल में सामान, फ़र्नीचर और माल ढुलाई।' } },
];
export default function Fleet() {
  const navigate = useNavigate();
  const B = useBi();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  return (
    <div>
      <SEO
        path="/fleet"
        title="Our Fleet — Cars, SUVs, Tempo Traveller, Bus & Trucks"
        description="Choose the right vehicle for your trip in Darbhanga & Muzaffarpur — cars, SUVs, autos, tempo travellers, buses and goods trucks, each with seats, luggage and best-for guidance."
      />

      <section className="bg-gradient-to-br from-brand-500 to-brand-700 text-white">
        <div className="max-w-6xl mx-auto px-4 py-12 text-center">
          <h1 className="text-3xl sm:text-4xl font-bold mb-2">{L('Our fleet', 'हमारी गाड़ियाँ')}</h1>
          <p className="text-brand-50 max-w-2xl mx-auto">
            {L('From a quick auto to a full bus — pick the vehicle that fits your trip. Every one comes with a verified local driver.',
               'छोटे ऑटो से लेकर पूरी बस तक — अपनी यात्रा के हिसाब से गाड़ी चुनें। हर गाड़ी के साथ सत्यापित स्थानीय ड्राइवर मिलता है।')}
          </p>
        </div>
      </section>

      <section className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {FLEET.map((f) => (
            <div key={f.name.en} className="card p-5 flex flex-col">
              <div className="text-4xl mb-2">{f.emoji}</div>
              <h3 className="font-semibold text-lg mb-2">{B(f.name)}</h3>
              <dl className="text-sm text-gray-600 space-y-1 flex-1">
                <div className="flex gap-2"><dt className="text-gray-400 w-20">{L('Seats', 'सीटें')}</dt><dd>{B(f.seats)}</dd></div>
                <div className="flex gap-2"><dt className="text-gray-400 w-20">{L('Luggage', 'सामान')}</dt><dd>{B(f.luggage)}</dd></div>
                <div className="flex gap-2"><dt className="text-gray-400 w-20">{L('Best for', 'किसके लिए')}</dt><dd>{B(f.bestFor)}</dd></div>
              </dl>
              <button
                onClick={() => navigate(f.tag === 'luxury' ? '/vehicles?tag=luxury' : `/book?type=${f.type}`)}
                className="mt-4 self-start bg-brand-500 text-white text-sm font-medium px-4 py-2 rounded-lg hover:bg-brand-600"
              >
                {f.tag === 'luxury' ? L('Browse luxury cars', 'लग्ज़री कारें देखें') : `${L('Book', 'बुक करें:')} ${B(f.short)}`} →
              </button>
            </div>
          ))}
        </div>

        <p className="text-xs text-gray-400 mt-6">
          {L('Availability depends on what local owners have listed in your city. Seats and luggage are typical figures and can vary by the specific vehicle.',
             'उपलब्धता इस पर निर्भर है कि आपके शहर में स्थानीय मालिकों ने क्या जोड़ा है। सीटें और सामान सामान्य अनुमान हैं, गाड़ी के अनुसार बदल सकते हैं।')}
        </p>
      </section>
    </div>
  );
}
