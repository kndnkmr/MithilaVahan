// Ready-made tours from Darbhanga. Data only: add an entry to add a tour.
// `km` is the approximate round-trip distance by road. The price range comes from the same estimate as the
// fare widget, for a car, so it follows any fare change you make in Admin. The driver confirms the final fare.
export const TOURS = [
  { key: 'sita', photo: 'sitamarhi', emoji: '🛕', days: '1 day', daysHi: '1 दिन', to: 'Sitamarhi', km: 180,
    en: 'Sita trail: Sitamarhi', hi: 'सीता यात्रा: सीतामढ़ी',
    stopsEn: 'Janaki Kund and nearby temples', stopsHi: 'जानकी कुंड और आसपास के मंदिर' },
  { key: 'madhubani', photo: 'madhubani', emoji: '🎨', days: '1 day', daysHi: '1 दिन', to: 'Madhubani', km: 80,
    en: 'Madhubani art day', hi: 'मधुबनी कला दिवस',
    stopsEn: 'Painting villages, workshops and markets', stopsHi: 'पेंटिंग गाँव, वर्कशॉप और बाज़ार' },
  { key: 'vaishali', photo: 'vaishali', emoji: '☸', days: '1 day', daysHi: '1 दिन', to: 'Vaishali', km: 180,
    en: 'Vaishali day trip', hi: 'वैशाली डे ट्रिप',
    stopsEn: 'Ancient Buddhist and Jain heritage sites', stopsHi: 'प्राचीन बौद्ध और जैन धरोहर स्थल' },
  { key: 'janakpur', photo: 'janakpur', emoji: '🙏', days: '1–2 days', daysHi: '1–2 दिन', to: 'Janakpur', km: 120,
    en: 'Janakpur Dham, Nepal', hi: 'जनकपुर धाम, नेपाल',
    stopsEn: 'Janaki Mandir. Carry a valid photo ID for the border.', stopsHi: 'जानकी मंदिर। सीमा के लिए वैध फ़ोटो आईडी साथ रखें।' },
  { key: 'buddhist', photo: 'bodh-gaya', emoji: '☸', days: '2–3 days', daysHi: '2–3 दिन', to: 'Bodh Gaya', km: 550,
    en: 'Buddhist circuit: Bodh Gaya, Rajgir, Nalanda', hi: 'बौद्ध सर्किट: बोधगया, राजगीर, नालंदा',
    stopsEn: 'Mahabodhi Temple, Rajgir hills, Nalanda ruins', stopsHi: 'महाबोधि मंदिर, राजगीर की पहाड़ियाँ, नालंदा खंडहर' },
  { key: 'deoghar', photo: 'deoghar', emoji: '🔱', days: '2 days', daysHi: '2 दिन', to: 'Deoghar', km: 460,
    en: 'Baba Baidyanath, Deoghar', hi: 'बाबा बैद्यनाथ, देवघर',
    stopsEn: 'Baidyanath Dham darshan', stopsHi: 'बैद्यनाथ धाम दर्शन' },
  { key: 'kathmandu', photo: 'kathmandu', emoji: '🏔', days: '3–4 days', daysHi: '3–4 दिन', to: 'Kathmandu', km: 760,
    en: 'Kathmandu by road', hi: 'सड़क मार्ग से काठमांडू',
    stopsEn: 'Pashupatinath, Boudhanath and the old city. Carry a valid photo ID.', stopsHi: 'पशुपतिनाथ, बौद्धनाथ और पुराना शहर। वैध फ़ोटो आईडी साथ रखें।' },
];
