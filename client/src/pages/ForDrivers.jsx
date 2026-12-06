// Recruitment page for vehicle owners / drivers (pattern from Promedicoz "ForDoctors").
import { Link } from 'react-router-dom';
import SEO from '../components/SEO';
import { useLang } from '../services/i18n';
import PageHero from '../ui/PageHero';
import Icon from '../ui/Icon';

export default function ForDrivers() {
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const benefits = [
    ['rupee', L('Keep 100% of your fare', 'पूरा किराया आपका'), L('We take no commission. The rider pays you directly by cash or UPI.', 'हम कोई कमीशन नहीं लेते। यात्री सीधे आपको नकद या UPI से भुगतान करता है।')],
    ['route', L('List any vehicle', 'कोई भी गाड़ी जोड़ें'), L('Cars, SUVs, autos, tempos, buses and trucks are all welcome.', 'कार, SUV, ऑटो, टेंपो, बस और ट्रक सभी चलेंगे।')],
    ['phoneApp', L('Trips come to you', 'ट्रिप आपके पास आती है'), L('Get ride requests on your phone and accept the ones that suit you.', 'फ़ोन पर राइड रिक्वेस्ट पाएँ और अपनी पसंद की स्वीकार करें।')],
    ['clock', L('Work when you want', 'जब चाहें तब काम'), L('Go online or offline any time. No fixed shifts.', 'जब चाहें ऑनलाइन या ऑफ़लाइन हों। कोई तय शिफ़्ट नहीं।')],
    ['shield', L('A verified profile', 'सत्यापित प्रोफ़ाइल'), L('Approved drivers get a public profile that riders can trust.', 'अप्रूव हुए ड्राइवर की पब्लिक प्रोफ़ाइल बनती है जिस पर यात्री भरोसा कर सकते हैं।')],
    ['gift', L('Free to join', 'जुड़ना मुफ़्त'), L('MithilaVahan is currently free for drivers.', 'अभी ड्राइवरों के लिए MithilaVahan मुफ़्त है।')],
  ];
  const steps = [
    [L('Create your account', 'अकाउंट बनाएँ'), L('Sign up as a driver / vehicle owner with your mobile number.', 'मोबाइल नंबर से ड्राइवर / वाहन मालिक के रूप में साइन अप करें।')],
    [L('Add details and documents', 'जानकारी और दस्तावेज़ जोड़ें'), L('Upload your driving licence, RC book and insurance.', 'ड्राइविंग लाइसेंस, RC बुक और बीमा अपलोड करें।')],
    [L('List your vehicle', 'गाड़ी जोड़ें'), L('Add photos, seats and your rate per km.', 'फ़ोटो, सीटें और प्रति किमी दर जोड़ें।')],
    [L('Get approved and go online', 'अप्रूवल लें और ऑनलाइन हों'), L('Our team reviews your documents. Once approved, you can accept trips.', 'हमारी टीम दस्तावेज़ जाँचती है। अप्रूव होते ही आप ट्रिप ले सकते हैं।')],
  ];
  return (
    <div>
      <SEO path="/drive" />
      <PageHero
        title={<>{L('Earn with your vehicle', 'अपनी गाड़ी से कमाएँ')}</>}
        sub={<>{L('Join MithilaVahan, accept rides in Darbhanga, Muzaffarpur and beyond, and keep every rupee of the fare.',
               'MithilaVahan से जुड़ें, दरभंगा, मुज़फ़्फ़रपुर और आगे की राइड लें, और किराए का पूरा पैसा अपने पास रखें।')}</>}
      >
        <Link to="/register?role=driver" className="btn-light mt-6 !px-6 !py-3">
            {L('Register as a driver', 'ड्राइवर के रूप में रजिस्टर करें')}
          </Link>
      </PageHero>
      <section className="max-w-4xl mx-auto px-4 py-12">
        <h2 className="font-display text-3xl font-extrabold mb-8 text-center">{L('Why drivers join', 'ड्राइवर क्यों जुड़ते हैं')}</h2>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {benefits.map(([icon, t, d]) => (
            <div key={t} className="card p-5">
              <span className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 grid place-items-center"><Icon name={icon} className="w-6 h-6" /></span>
              <div className="font-display text-lg font-bold mt-3">{t}</div>
              <p className="text-sm text-ink-900/60 mt-1">{d}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="bg-white">
        <div className="max-w-3xl mx-auto px-4 py-12">
          <h2 className="font-display text-3xl font-extrabold mb-8 text-center">{L('How to get started', 'शुरुआत कैसे करें')}</h2>
          <ol className="space-y-4">
            {steps.map(([t, d], i) => (
              <li key={t} className="flex gap-4 items-start">
                <span className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-400 to-brand-600 text-white font-bold flex items-center justify-center shrink-0 shadow-soft">{i + 1}</span>
                <div>
                  <div className="font-semibold">{t}</div>
                  <p className="text-sm text-ink-900/60">{d}</p>
                </div>
              </li>
            ))}
          </ol>
          <div className="text-center mt-8">
            <Link to="/register?role=driver" className="btn-primary inline-block">{L('Register as a driver', 'ड्राइवर के रूप में रजिस्टर करें')}</Link>
            <p className="text-xs text-gray-400 mt-3">
              {L('Questions? ', 'सवाल? ')}<Link to="/contact" className="text-brand-600 underline">{L('Contact us', 'हमसे संपर्क करें')}</Link>
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
