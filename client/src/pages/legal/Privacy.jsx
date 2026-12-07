import LegalLayout, { H2, P, UL, useLegalT } from './LegalLayout';
export default function Privacy() {
  const t = useLegalT();
  return (
    <LegalLayout
      path="/privacy"
      title={t('Privacy Policy', 'गोपनीयता नीति')}
      subtitle={t('How MithilaVahan handles your information.', 'MithilaVahan आपकी जानकारी कैसे संभालता है।')}
      updated={t('December 2026', 'दिसंबर 2026')}
    >
      <P>{t('This policy explains what information MithilaVahan collects, why, and how we use it. We aim to collect only what we need to run the service.', 'यह नीति बताती है कि MithilaVahan कौन सी जानकारी लेता है, क्यों, और उसका उपयोग कैसे करता है। हम सिर्फ़ उतनी जानकारी लेते हैं जितनी सेवा चलाने के लिए ज़रूरी है।')}</P>
      <H2>{t('What we collect', 'हम क्या जानकारी लेते हैं')}</H2>
      <UL items={[
        t('Account details: your name, phone number, city, and optional email.', 'अकाउंट जानकारी: आपका नाम, फ़ोन नंबर, शहर और (चाहें तो) ईमेल।'),
        t('For drivers: vehicle details, documents (licence, RC, insurance) for verification, and payment details (UPI ID / QR) you choose to add.', 'ड्राइवरों के लिए: वाहन की जानकारी, जाँच के लिए दस्तावेज़ (लाइसेंस, RC, बीमा), और भुगतान जानकारी (UPI ID / QR) जो आप जोड़ें।'),
        t('Trip details: pickup/drop, destination, timing, and status.', 'ट्रिप की जानकारी: पिकअप/ड्रॉप, गंतव्य, समय और स्थिति।'),
        t('Location: your device location (only when you allow it) to find nearby drivers and enable live tracking during a trip.', 'लोकेशन: आपके फ़ोन की लोकेशन (सिर्फ़ आपकी अनुमति से), पास के ड्राइवर ढूँढने और यात्रा के दौरान लाइव ट्रैकिंग के लिए।'),
        t('Emergency contact: if you add one, it is used only for the SOS feature.', 'आपातकालीन संपर्क: अगर आप जोड़ें, तो सिर्फ़ SOS के लिए उपयोग होता है।'),
        t('When you type a pickup or drop place, the letters you type are sent to OpenStreetMap search (Photon by komoot) to suggest places. Nothing else about you is sent.', 'पिकअप या ड्रॉप लिखते समय आपके लिखे अक्षर जगह सुझाने के लिए OpenStreetMap खोज (komoot का Photon) को भेजे जाते हैं। आपके बारे में और कुछ नहीं भेजा जाता।'),
        t('Anonymous page counts (how many people open Find a ride, the booking form or Tours), with no personal details.', 'गुमनाम गिनती (कितने लोग गाड़ी खोजें, बुकिंग फ़ॉर्म या टूर खोलते हैं), बिना किसी निजी जानकारी के।'),
      ]} />
      <H2>{t('How we use it', 'हम इसका उपयोग कैसे करते हैं')}</H2>
      <UL items={[
        t('To connect riders with drivers and run trips.', 'यात्रियों को ड्राइवरों से जोड़ने और ट्रिप चलाने के लिए।'),
        t('To show live tracking and enable safety features (SOS, trip sharing).', 'लाइव ट्रैकिंग और सुरक्षा सुविधाओं (SOS, ट्रिप शेयरिंग) के लिए।'),
        t('To send trip updates and notifications.', 'ट्रिप अपडेट और सूचनाएँ भेजने के लिए।'),
        t('To keep the platform safe and prevent misuse.', 'प्लेटफ़ॉर्म को सुरक्षित रखने और दुरुपयोग रोकने के लिए।'),
      ]} />
      <H2>{t('What we do NOT do', 'हम क्या नहीं करते')}</H2>
      <UL items={[
        t('We do not sell your personal data.', 'हम आपकी निजी जानकारी नहीं बेचते।'),
        t('We do not collect or process your payment money. Payments are made directly between rider and driver by cash/UPI.', 'हम आपका भुगतान नहीं लेते। भुगतान सीधे यात्री और ड्राइवर के बीच नकद/UPI से होता है।'),
        t('Drivers see only your first name until they accept your trip. Your phone number is shared only with the driver who accepts.', 'ट्रिप स्वीकार करने तक ड्राइवर को सिर्फ़ आपका पहला नाम दिखता है। आपका फ़ोन नंबर सिर्फ़ स्वीकार करने वाले ड्राइवर को मिलता है।'),
        t('The public trip-share link shows only trip status, the driver’s first name, vehicle and live location, never phone numbers.', 'सार्वजनिक ट्रिप-शेयर लिंक पर सिर्फ़ ट्रिप की स्थिति, ड्राइवर का पहला नाम, वाहन और लाइव लोकेशन दिखती है, फ़ोन नंबर कभी नहीं।'),
      ]} />
      <H2>{t('Location', 'लोकेशन')}</H2>
      <P>{t('Location is used only while relevant: to find nearby drivers when you book, and to show the driver moving during an active trip. You can deny location access; the app still works (it falls back to city-wide matching).', 'लोकेशन सिर्फ़ ज़रूरत पर उपयोग होती है: बुकिंग के समय पास के ड्राइवर ढूँढने और चल रही ट्रिप में ड्राइवर को दिखाने के लिए। आप अनुमति न दें तो भी ऐप चलता है (तब पूरे शहर के ड्राइवरों से मिलान होता है)।')}</P>
      <H2>{t('Data retention & your choices', 'जानकारी कितने समय रहती है और आपके विकल्प')}</H2>
      <P>{t('You can update your details in your account. You can delete your account yourself from Account settings. You are signed out at once. If you ask us within 90 days we can restore it. After 90 days we remove your name, phone number, email, payment details, documents and vehicle photos. Trip records may be kept for operational and safety purposes, without your name.', 'आप अपनी जानकारी अकाउंट में बदल सकते हैं। आप Account सेटिंग से खुद अकाउंट हटा सकते हैं, और तुरंत साइन आउट हो जाते हैं। 90 दिन के अंदर कहें तो हम उसे वापस ला सकते हैं। 90 दिन बाद हम आपका नाम, फ़ोन नंबर, ईमेल, भुगतान जानकारी, दस्तावेज़ और वाहन फ़ोटो हटा देते हैं। संचालन और सुरक्षा के लिए ट्रिप रिकॉर्ड आपके नाम के बिना रखे जा सकते हैं।')}</P>
      <H2>{t('Contact', 'संपर्क')}</H2>
      <P>{t('For any privacy questions, reach us through the website’s contact options.', 'गोपनीयता से जुड़े किसी भी सवाल के लिए वेबसाइट पर दिए संपर्क विकल्पों से हमसे बात करें।')}</P>
    </LegalLayout>
  );
}
