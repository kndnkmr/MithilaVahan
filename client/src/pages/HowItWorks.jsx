// How it works — rider and driver journeys side by side.
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { useLang } from '../services/i18n';

export default function HowItWorks() {
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const rider = [
    [L('Enter your trip', 'अपनी ट्रिप भरें'), L('Choose pickup, drop, date and vehicle type. The fare estimate shows right away.', 'पिकअप, ड्रॉप, तारीख़ और गाड़ी का प्रकार चुनें। किराया तुरंत दिखता है।')],
    [L('Sign in to confirm', 'कन्फ़र्म करने के लिए साइन इन करें'), L('You only log in at the last step. Your details are kept.', 'लॉगिन सिर्फ़ आख़िरी स्टेप पर होता है। आपकी भरी जानकारी सुरक्षित रहती है।')],
    [L('A driver accepts', 'ड्राइवर स्वीकार करता है'), L('Nearby approved drivers see your request. You get the driver and vehicle details.', 'आसपास के अप्रूव्ड ड्राइवर आपकी रिक्वेस्ट देखते हैं। आपको ड्राइवर और गाड़ी की जानकारी मिलती है।')],
    [L('Ride and pay the driver', 'सफ़र करें, ड्राइवर को भुगतान करें'), L('Track the trip live and share it with family. Pay the driver by cash or UPI.', 'ट्रिप लाइव ट्रैक करें और परिवार से शेयर करें। ड्राइवर को नकद या UPI से भुगतान करें।')],
  ];
  const driver = [
    [L('Register and add documents', 'रजिस्टर करें और दस्तावेज़ जोड़ें'), L('Licence, RC book and insurance.', 'लाइसेंस, RC बुक और बीमा।')],
    [L('List your vehicle', 'गाड़ी जोड़ें'), L('Photos, seats and rate per km.', 'फ़ोटो, सीटें और प्रति किमी दर।')],
    [L('Get approved', 'अप्रूवल पाएँ'), L('Our team checks your documents.', 'हमारी टीम आपके दस्तावेज़ जाँचती है।')],
    [L('Go online and accept trips', 'ऑनलाइन हों और ट्रिप लें'), L('Keep 100% of the fare. No commission.', 'पूरा किराया आपका। कोई कमीशन नहीं।')],
  ];
  const Col = ({ title, items, cta, to }) => (
    <div className="card p-6">
      <h2 className="text-lg font-bold mb-4">{title}</h2>
      <ol className="space-y-4">
        {items.map(([t, d], i) => (
          <li key={t} className="flex gap-3 items-start">
            <span className="w-7 h-7 rounded-full bg-brand-100 text-brand-700 font-bold text-sm flex items-center justify-center shrink-0">{i + 1}</span>
            <div>
              <div className="font-semibold text-sm">{t}</div>
              <p className="text-sm text-gray-500">{d}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link to={to} className="btn-primary inline-block mt-5">{cta}</Link>
    </div>
  );
  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <SEO path="/how-it-works" title="How MithilaVahan works"
        description="Book a ride in four steps, or list your vehicle and start earning. How MithilaVahan works for riders and drivers." />
      <h1 className="text-2xl sm:text-3xl font-bold text-center">{L('How MithilaVahan works', 'MithilaVahan कैसे काम करता है')}</h1>
      <p className="text-gray-500 text-center mt-2 mb-8">{L('Simple for riders, fair for drivers.', 'यात्रियों के लिए आसान, ड्राइवरों के लिए न्यायसंगत।')}</p>
      <div className="grid md:grid-cols-2 gap-6">
        <Col title={L('For riders', 'यात्रियों के लिए')} items={rider} cta={L('Book a ride', 'राइड बुक करें')} to="/book" />
        <Col title={L('For drivers & owners', 'ड्राइवर और मालिकों के लिए')} items={driver} cta={L('Become a driver', 'ड्राइवर बनें')} to="/drive" />
      </div>
    </div>
  );
}
