import { Link } from 'react-router-dom';
import LegalLayout, { H2, P, useLegalT } from './LegalLayout';
export default function AboutUs() {
  const t = useLegalT();
  return (
    <LegalLayout
      path="/about"
      title={t('About MithilaVahan', 'MithilaVahan के बारे में')}
      subtitle={t('Local transport, run by locals, for Mithilanchal.', 'स्थानीय लोगों द्वारा, मिथिलांचल के लिए स्थानीय परिवहन।')}
    >
      <P>{t('MithilaVahan (मिथिला + वाहन, “vehicles of Mithila”) is a local ride and vehicle-rental platform built for Mithilanchal. We connect people who need to travel with local vehicle owners and drivers across Darbhanga, Muzaffarpur and the towns around them.', 'MithilaVahan (मिथिला + वाहन) मिथिलांचल के लिए बना स्थानीय राइड और वाहन किराया प्लेटफ़ॉर्म है। हम यात्रा करने वालों को दरभंगा, मुज़फ़्फ़रपुर और आसपास के शहरों के स्थानीय वाहन मालिकों और ड्राइवरों से जोड़ते हैं।')}</P>
      <H2>{t('Why we exist', 'हम क्यों हैं')}</H2>
      <P>{t('Big national apps focus on metros and leave smaller cities underserved: no easy way to book a tempo for goods, hire a bus for a wedding, or get a reliable car for an outstation trip to Patna or Kathmandu. MithilaVahan is built specifically for these local needs, in your region and your language.', 'बड़े राष्ट्रीय ऐप महानगरों पर ध्यान देते हैं और छोटे शहर पीछे रह जाते हैं: सामान के लिए टेम्पो, शादी के लिए बस, या पटना-काठमांडू जैसी बाहर की यात्रा के लिए भरोसेमंद कार बुक करना आसान नहीं। MithilaVahan इन्हीं स्थानीय ज़रूरतों के लिए, आपके इलाक़े और आपकी भाषा में बना है।')}</P>
      <H2>{t('What makes us different', 'हम अलग क्यों हैं')}</H2>
      <P>{t('We connect riders directly with local, verified drivers. You pay the driver directly by cash or UPI, with no commission taken by us. You get live tracking so you can watch your ride arrive, safety features like SOS and trip sharing, and support for everything from a quick in-city auto to a full-day bus hire or a long outstation trip.', 'हम यात्रियों को सीधे स्थानीय, सत्यापित ड्राइवरों से जोड़ते हैं। आप ड्राइवर को सीधे नकद या UPI से भुगतान करते हैं, हम कोई कमीशन नहीं लेते। आपको लाइव ट्रैकिंग, SOS और ट्रिप शेयरिंग जैसी सुरक्षा सुविधाएँ मिलती हैं, और शहर में छोटी ऑटो सवारी से लेकर पूरे दिन की बस या लंबी बाहर की यात्रा तक सब कुछ।')}</P>
      <H2>{t('For vehicle owners', 'वाहन मालिकों के लिए')}</H2>
      <P>
        {t('If you own a car, auto, tempo, bus or truck, you can list it on MithilaVahan and earn from local rides, day hires and outstation trips, keeping 100% of your fare.', 'अगर आपके पास कार, ऑटो, टेम्पो, बस या ट्रक है, तो उसे MithilaVahan पर जोड़ें और लोकल राइड, दिन भर के किराये और बाहर की यात्रा से कमाएँ। पूरा किराया आपका।')}{' '}
        <Link to="/drive" className="text-brand-600 font-medium">{t('Become a driver', 'ड्राइवर बनें')}</Link>.
      </P>
      <H2>{t('Where we operate', 'हम कहाँ हैं')}</H2>
      <P>{t('We’re starting in Darbhanga and Muzaffarpur, and growing across Mithilanchal from there.', 'हम दरभंगा और मुज़फ़्फ़रपुर से शुरू कर रहे हैं, और वहाँ से पूरे मिथिलांचल में बढ़ रहे हैं।')}</P>
    </LegalLayout>
  );
}
