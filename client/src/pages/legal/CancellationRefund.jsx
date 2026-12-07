import LegalLayout, { H2, P, UL, useLegalT } from './LegalLayout';
export default function CancellationRefund() {
  const t = useLegalT();
  return (
    <LegalLayout
      path="/cancellation-refund"
      title={t('Cancellation & Refund Policy', 'रद्दीकरण और रिफ़ंड नीति')}
      subtitle={t('How cancellations and refunds work on MithilaVahan.', 'MithilaVahan पर रद्दीकरण और रिफ़ंड कैसे काम करते हैं।')}
      updated={t('December 2026', 'दिसंबर 2026')}
    >
      <H2>{t('Cancellations', 'रद्दीकरण')}</H2>
      <P>{t('There are no cancellation fees, because MithilaVahan does not collect fares. These rules protect the other person instead.', 'कोई रद्दीकरण शुल्क नहीं है, क्योंकि MithilaVahan किराया नहीं लेता। ये नियम दूसरे व्यक्ति के समय की रक्षा के लिए हैं।')}</P>
      <UL
        items={[
          t('Before a driver accepts: the rider can cancel at any time from My Trips, no reason needed.', 'ड्राइवर के स्वीकार करने से पहले: यात्री My Trips से कभी भी रद्द कर सकता है, कारण ज़रूरी नहीं।'),
          t('After a driver accepts: the rider must give a short reason, which the driver sees.', 'ड्राइवर के स्वीकार करने के बाद: यात्री को छोटा सा कारण देना होगा, जो ड्राइवर को दिखेगा।'),
          t('If a driver cannot do an accepted trip, the booking is not cancelled. It goes back to other nearby drivers and the rider is told. The driver must give a reason.', 'अगर ड्राइवर स्वीकार की हुई ट्रिप नहीं कर पाता, तो बुकिंग रद्द नहीं होती। वह दूसरे नज़दीकी ड्राइवरों को जाती है और यात्री को बताया जाता है। ड्राइवर को कारण देना होगा।'),
          t('If the rider does not come, the driver can close the trip as a no-show 15 minutes after the pickup time, after trying to call the rider.', 'अगर यात्री नहीं आता, तो ड्राइवर पिकअप समय के 15 मिनट बाद, कॉल करने की कोशिश के बाद, ट्रिप को नो-शो के रूप में बंद कर सकता है।'),
          t('A trip that has already started can be cancelled only with a reason, and our team is told.', 'शुरू हो चुकी ट्रिप सिर्फ़ कारण के साथ रद्द हो सकती है, और हमारी टीम को सूचना जाती है।'),
          t('Late cancellations, driver drop-outs and no-shows are recorded. Accounts that do this often may be suspended.', 'देर से रद्द करना, ड्राइवर का ट्रिप छोड़ना और नो-शो दर्ज होते हैं। बार-बार ऐसा करने वाले अकाउंट निलंबित हो सकते हैं।'),
        ]}
      />
      <H2>{t('Refunds', 'रिफ़ंड')}</H2>
      <P>{t('MithilaVahan does not collect fares and never holds your money. Payment is made directly to the driver by cash or UPI, only after the trip. Because of this, there is normally nothing for MithilaVahan to refund.', 'MithilaVahan किराया नहीं लेता और आपका पैसा कभी नहीं रखता। भुगतान यात्रा के बाद सीधे ड्राइवर को नकद या UPI से होता है। इसलिए आमतौर पर MithilaVahan के पास रिफ़ंड करने के लिए कुछ नहीं होता।')}</P>
      <UL
        items={[
          t('If you cancel before paying, no money has changed hands, so there is nothing to refund.', 'अगर आप भुगतान से पहले रद्द करते हैं, तो कोई पैसा नहीं दिया गया, इसलिए रिफ़ंड की ज़रूरत नहीं।'),
          t('If any advance or payment was made directly to a driver and a dispute arises, it is settled directly between the rider and the driver.', 'अगर ड्राइवर को सीधे कोई अग्रिम या भुगतान दिया गया और विवाद हो, तो उसे यात्री और ड्राइवर आपस में सुलझाते हैं।'),
          t('MithilaVahan does not take any commission, so we do not deduct or hold any part of your fare.', 'MithilaVahan कोई कमीशन नहीं लेता, इसलिए हम आपके किराये का कोई हिस्सा नहीं काटते या रखते।'),
        ]}
      />
      <H2>{t('Disputes', 'विवाद')}</H2>
      <P>{t('If you have a problem with a driver or a trip, contact us. While we are not a party to the payment, we take conduct seriously and can suspend accounts that misuse the platform.', 'अगर किसी ड्राइवर या ट्रिप से परेशानी है, तो हमसे संपर्क करें। हम भुगतान में शामिल नहीं हैं, फिर भी व्यवहार को गंभीरता से लेते हैं और दुरुपयोग करने वाले अकाउंट निलंबित कर सकते हैं।')}</P>
    </LegalLayout>
  );
}
