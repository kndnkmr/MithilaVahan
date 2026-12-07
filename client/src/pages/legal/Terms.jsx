import LegalLayout, { H2, P, UL, useLegalT } from './LegalLayout';
export default function Terms() {
  const t = useLegalT();
  return (
    <LegalLayout
      path="/terms"
      title={t('Terms & Conditions', 'नियम और शर्तें')}
      subtitle={t('The rules for using MithilaVahan.', 'MithilaVahan के उपयोग के नियम।')}
      updated={t('December 2026', 'दिसंबर 2026')}
    >
      <P>{t('Welcome to MithilaVahan. By using our website or app, you agree to these terms. Please read them carefully. MithilaVahan is operated as a local transport marketplace serving Darbhanga, Muzaffarpur and nearby areas of Mithilanchal, Bihar.', 'MithilaVahan में आपका स्वागत है। हमारी वेबसाइट या ऐप का उपयोग करके आप इन शर्तों से सहमत होते हैं। कृपया इन्हें ध्यान से पढ़ें। MithilaVahan दरभंगा, मुज़फ़्फ़रपुर और मिथिलांचल, बिहार के आसपास के इलाकों के लिए एक स्थानीय परिवहन मार्केटप्लेस है।')}</P>
      <H2>{t('1. What MithilaVahan is', '1. MithilaVahan क्या है')}</H2>
      <P>{t('MithilaVahan is an intermediary platform that connects riders who need transport with local vehicle owners and drivers who offer it. We do not own the vehicles, employ the drivers, or operate the trips ourselves. Each trip is a direct arrangement between the rider and the driver/owner.', 'MithilaVahan एक मध्यस्थ प्लेटफ़ॉर्म है जो यात्रियों को स्थानीय वाहन मालिकों और ड्राइवरों से जोड़ता है। हम वाहनों के मालिक नहीं हैं, ड्राइवरों को नौकरी पर नहीं रखते, और ट्रिप खुद नहीं चलाते। हर ट्रिप यात्री और ड्राइवर/मालिक के बीच सीधी व्यवस्था है।')}</P>
      <H2>{t('2. Accounts', '2. अकाउंट')}</H2>
      <UL items={[
        t('You must provide accurate details when registering (name, phone number, city).', 'रजिस्टर करते समय सही जानकारी दें (नाम, फ़ोन नंबर, शहर)।'),
        t('You are responsible for keeping your login secure.', 'अपना लॉगिन सुरक्षित रखना आपकी ज़िम्मेदारी है।'),
        t('Drivers must be approved by our team, with valid documents, before accepting trips.', 'ट्रिप स्वीकार करने से पहले ड्राइवरों को वैध दस्तावेज़ों के साथ हमारी टीम से मंज़ूरी लेनी होगी।'),
        t('You must be legally allowed to use the service and, for drivers, to operate the vehicle.', 'आपको सेवा का उपयोग करने की, और ड्राइवरों को वाहन चलाने की, क़ानूनी अनुमति होनी चाहिए।'),
      ]} />
      <H2>{t('3. Bookings & fares', '3. बुकिंग और किराया')}</H2>
      <UL items={[
        t('Fare estimates shown are indicative. The driver confirms the final fare for the trip.', 'दिखाए गए किराये अनुमानित हैं। अंतिम किराया ड्राइवर तय करता है।'),
        t('Payment is made directly to the driver by cash or UPI. MithilaVahan does not collect fares or hold your money.', 'भुगतान सीधे ड्राइवर को नकद या UPI से होता है। MithilaVahan किराया नहीं लेता और आपका पैसा नहीं रखता।'),
        t('You are responsible for paying the agreed fare after the trip.', 'यात्रा के बाद तय किराया चुकाना आपकी ज़िम्मेदारी है।'),
        t('Cancellations follow our Cancellation & Refund Policy.', 'रद्दीकरण हमारी रद्दीकरण और रिफ़ंड नीति के अनुसार होता है।'),
      ]} />
      <H2>{t('4. Conduct & safety', '4. व्यवहार और सुरक्षा')}</H2>
      <UL items={[
        t('Riders and drivers must behave respectfully and lawfully.', 'यात्री और ड्राइवर सम्मान और क़ानून के अनुसार व्यवहार करें।'),
        t('Do not use the platform for anything illegal or unsafe.', 'प्लेटफ़ॉर्म का उपयोग किसी ग़ैरक़ानूनी या असुरक्षित काम के लिए न करें।'),
        t('Use the SOS and trip-sharing features responsibly; misuse may lead to account suspension.', 'SOS और ट्रिप शेयरिंग का ज़िम्मेदारी से उपयोग करें; दुरुपयोग पर अकाउंट निलंबित हो सकता है।'),
        t('We may suspend or remove any account that violates these terms.', 'इन शर्तों का उल्लंघन करने वाले किसी भी अकाउंट को हम निलंबित या हटा सकते हैं।'),
      ]} />
      <H2>{t('5. Our role & liability', '5. हमारी भूमिका और ज़िम्मेदारी')}</H2>
      <P>{t('Because MithilaVahan only connects riders and drivers, we are not liable for the conduct of any rider or driver, the condition of any vehicle, delays, disputes, or any loss during a trip. Riders and drivers deal with each other at their own discretion. We work to verify drivers and vehicles, but we cannot guarantee any outcome.', 'क्योंकि MithilaVahan सिर्फ़ यात्रियों और ड्राइवरों को जोड़ता है, हम किसी यात्री या ड्राइवर के व्यवहार, किसी वाहन की हालत, देरी, विवाद या यात्रा के दौरान किसी नुक़सान के लिए ज़िम्मेदार नहीं हैं। यात्री और ड्राइवर अपने विवेक से एक-दूसरे से लेन-देन करते हैं। हम ड्राइवरों और वाहनों की जाँच करते हैं, पर किसी परिणाम की गारंटी नहीं दे सकते।')}</P>
      <H2>{t('6. Changes', '6. बदलाव')}</H2>
      <P>{t('We may update these terms as the service grows. Continued use after changes means you accept the updated terms.', 'सेवा बढ़ने के साथ हम इन शर्तों को बदल सकते हैं। बदलाव के बाद उपयोग जारी रखने का मतलब है कि आप नई शर्तें मानते हैं।')}</P>
      <H2>{t('7. Contact', '7. संपर्क')}</H2>
      <P>{t('Questions about these terms? Reach us through the contact options on the website.', 'इन शर्तों के बारे में सवाल? वेबसाइट पर दिए संपर्क विकल्पों से हमसे बात करें।')}</P>
    </LegalLayout>
  );
}
