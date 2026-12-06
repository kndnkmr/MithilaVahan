// Fare transparency page — explains exactly how fares are worked out and shows
// an indicative rate table, so riders trust the numbers. Bilingual (EN / हिंदी).
import { Link } from 'react-router-dom';
import LegalLayout, { H2, P, UL } from './legal/LegalLayout';
import { useBi } from '../services/i18n';
// Indicative rates (mirror server/utils/fare.js INDICATIVE). "From" guidance only.
const RATES = [
  [{ en: 'Auto', hi: 'ऑटो' }, '₹30', '₹9', '₹1,200'],
  [{ en: 'Hatchback / small car', hi: 'हैचबैक / छोटी कार' }, '₹50', '₹10', '₹2,200'],
  [{ en: 'Sedan', hi: 'सेडान' }, '₹50', '₹11', '₹2,500'],
  [{ en: 'SUV', hi: 'SUV' }, '₹80', '₹14', '₹3,200'],
  [{ en: 'Tempo Traveller', hi: 'टेंपो ट्रैवलर' }, '₹80', '₹18', '₹3,500'],
  [{ en: 'Bus', hi: 'बस' }, '₹500', '₹35', '₹9,000'],
  [{ en: 'Truck / goods', hi: 'ट्रक / माल' }, '₹300', '₹30', '₹6,000'],
];
// Page text as { en, hi } so a new paragraph is one more entry.
const T = {
  title: { en: 'Fares & pricing', hi: 'किराया और दरें' },
  subtitle: { en: 'Simple, transparent, no commission — here’s exactly how it works.', hi: 'सरल, पारदर्शी, बिना कमीशन — ठीक ऐसे काम करता है।' },
  intro: { en: 'MithilaVahan doesn’t set a hidden meter or take a cut from your fare. Each vehicle owner sets their own rate, the app shows you an indicative estimate up front, and the driver confirms the final fare before you go. You pay the driver directly by cash or UPI.',
    hi: 'MithilaVahan कोई छिपा मीटर नहीं लगाता और आपके किराए से हिस्सा नहीं लेता। हर गाड़ी मालिक अपनी दर तय करता है, ऐप पहले से अनुमानित किराया दिखाता है और जाने से पहले ड्राइवर अंतिम किराया तय करता है। भुगतान सीधे ड्राइवर को नकद या UPI से करें।' },
  how: { en: 'How the fare is worked out', hi: 'किराया कैसे तय होता है' },
  howItems: [
    { en: 'Local / in-city ride: a base fare (pickup charge) + a per-kilometre rate for the distance.', hi: 'लोकल / शहर की सवारी: बेस किराया (पिकअप चार्ज) + दूरी के हिसाब से प्रति किलोमीटर दर।' },
    { en: 'Airport transfer: same per-km basis, between your location and the airport.', hi: 'एयरपोर्ट ट्रांसफ़र: आपकी जगह और एयरपोर्ट के बीच वही प्रति किमी आधार।' },
    { en: 'Outstation: base fare + per-km over the journey. A round-trip covers the distance both ways, so it’s roughly double a one-way.', hi: 'आउटस्टेशन: बेस किराया + पूरी यात्रा का प्रति किमी। राउंड-ट्रिप में दोनों तरफ़ की दूरी लगती है, इसलिए यह वन-वे का लगभग दोगुना होता है।' },
    { en: 'Local hire: an hourly package (e.g. 4hr/40km, 8hr/80km) or a full-day rate.', hi: 'लोकल हायर: घंटे का पैकेज (जैसे 4 घंटे/40 किमी, 8 घंटे/80 किमी) या पूरे दिन की दर।' },
  ],
  rates: { en: 'Indicative rates (guide)', hi: 'अनुमानित दरें (गाइड)' },
  cols: [{ en: 'Vehicle', hi: 'गाड़ी' }, { en: 'Base fare', hi: 'बेस किराया' }, { en: 'Per km', hi: 'प्रति किमी' }, { en: 'Per day', hi: 'प्रति दिन' }],
  guide: { en: 'These are typical local rates shown as a guide — the actual owner’s rate and the driver’s confirmed fare are what apply.',
    hi: 'ये सामान्य स्थानीय दरें सिर्फ़ गाइड के लिए हैं। असल में मालिक की दर और ड्राइवर का तय किया अंतिम किराया ही लागू होता है।' },
  extra: { en: 'What may be extra', hi: 'अलग से क्या लग सकता है' },
  extraItems: [
    { en: 'Tolls, state permits and parking, where applicable, are usually paid as actuals.', hi: 'टोल, राज्य परमिट और पार्किंग, जहाँ लागू हों, आमतौर पर वास्तविक खर्च के अनुसार देने होते हैं।' },
    { en: 'Night travel (late-night/early-morning) may carry a small extra, agreed with the driver.', hi: 'रात की यात्रा (देर रात/सुबह तड़के) पर थोड़ा अतिरिक्त लग सकता है, जो ड्राइवर से तय होता है।' },
    { en: 'Waiting time beyond what’s reasonable on a round-trip may be charged.', hi: 'राउंड-ट्रिप में सामान्य से ज़्यादा इंतज़ार का समय जोड़ा जा सकता है।' },
    { en: 'Nepal trips (Janakpur, Kathmandu): border and permit fees are extra.', hi: 'नेपाल यात्रा (जनकपुर, काठमांडू): सीमा और परमिट शुल्क अलग से लगेंगे।' },
  ],
  noComm: { en: 'No commission, ever', hi: 'कभी कोई कमीशन नहीं' },
  noCommBody: { en: 'Unlike large aggregators, MithilaVahan does not add a booking commission on top of your fare. The money goes to the local driver — which is fairer for them and often cheaper for you.',
    hi: 'बड़े एग्रीगेटर की तरह MithilaVahan आपके किराए पर बुकिंग कमीशन नहीं जोड़ता। पैसा स्थानीय ड्राइवर को जाता है, जो उनके लिए न्यायसंगत है और अक्सर आपके लिए सस्ता भी।' },
  cta: { en: 'Get an instant estimate →', hi: 'तुरंत अनुमान पाएँ →' },
};
export default function Fares() {
  const B = useBi();
  return (
    <LegalLayout path="/fares" title={B(T.title)} subtitle={B(T.subtitle)}>
      <P>{B(T.intro)}</P>
      <H2>{B(T.how)}</H2>
      <UL items={T.howItems.map(B)} />
      <H2>{B(T.rates)}</H2>
      <div className="overflow-x-auto not-prose">
        <table className="w-full text-sm border rounded-lg overflow-hidden bg-white">
          <thead className="bg-gray-50 text-gray-600">
            <tr>
              {T.cols.map((c) => <th key={c.en} className="text-left px-4 py-3">{B(c)}</th>)}
            </tr>
          </thead>
          <tbody>
            {RATES.map(([v, base, km, day]) => (
              <tr key={v.en} className="border-t">
                <td className="px-4 py-3 font-medium">{B(v)}</td>
                <td className="px-4 py-3">{base}</td>
                <td className="px-4 py-3">{km}</td>
                <td className="px-4 py-3">{day}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <P>{B(T.guide)}</P>
      <H2>{B(T.extra)}</H2>
      <UL items={T.extraItems.map(B)} />
      <H2>{B(T.noComm)}</H2>
      <P>{B(T.noCommBody)}</P>
      <div className="not-prose mt-6">
        <Link to="/book" className="btn-primary inline-block">{B(T.cta)}</Link>
      </div>
    </LegalLayout>
  );
}
