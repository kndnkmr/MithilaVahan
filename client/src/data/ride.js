// What riders can choose when finding a ride. Data only, so a new class or plan is one more entry.
// Car and Auto are the main vehicles; the rest sit under "More vehicles".
export const MAIN_TYPES = [
  { key: 'car', en: 'Car / Cab', hi: 'कार / कैब' },
  { key: 'auto', en: 'Auto', hi: 'ऑटो' },
];
export const MORE_TYPES = [
  { key: 'tempo', en: 'Tempo', hi: 'टेम्पो' },
  { key: 'bus', en: 'Bus', hi: 'बस' },
  { key: 'truck', en: 'Truck', hi: 'ट्रक' },
  { key: 'bike', en: 'Bike', hi: 'बाइक' },
];
// Car classes. `key` matches the server (category). Seats are a rough guide.
export const CAR_CLASSES = [
  { key: 'hatchback', en: 'Hatchback', hi: 'हैचबैक', seats: '4' },
  { key: 'sedan', en: 'Sedan', hi: 'सेडान', seats: '4' },
  { key: 'suv', en: 'SUV', hi: 'SUV', seats: '6-7' },
  { key: 'muv', en: '7-seater (Innova, Ertiga)', hi: '7 सीटर (इनोवा, अर्टिगा)', seats: '7' },
];
export const FEATURES = [
  { key: 'ac', en: 'AC', hi: 'AC' },
  { key: 'carrier', en: 'Luggage carrier', hi: 'कैरियर' },
  { key: 'decorated', en: 'Wedding-ready (decorated)', hi: 'शादी के लिए सजी' },
];
// "What's your plan?" Each plan sets the kind of trip and any filter. `mode` matches the booking form.
export const PLANS = [
  { key: 'city', mode: 'trip', icon: 'pin', en: 'City ride', hi: 'शहर में', askKm: true, defaultKm: 8 },
  { key: 'airport', mode: 'airport', icon: 'plane', en: 'Airport', hi: 'एयरपोर्ट', askKm: true, defaultKm: 70 },
  { key: 'outstation', mode: 'outstation', icon: 'route', en: 'Outstation', hi: 'बाहर की यात्रा', askTo: true },
  { key: 'hire', mode: 'hire', icon: 'calendar', en: 'Full-day hire', hi: 'पूरे दिन के लिए', askDays: true },
  { key: 'wedding', mode: 'hire', icon: 'heart', en: 'Wedding', hi: 'शादी', askDays: true, feature: 'decorated', note: 'Wedding booking' },
];
export const vehicleTypeLabel = (key, lang) => {
  const t = [...MAIN_TYPES, ...MORE_TYPES].find((x) => x.key === key);
  return t ? (lang === 'hi' ? t.hi : t.en) : key;
};
export const classLabel = (key, lang) => {
  const c = CAR_CLASSES.find((x) => x.key === key);
  return c ? (lang === 'hi' ? c.hi : c.en) : '';
};
// Booking link for a chosen plan (and optionally a chosen vehicle). Guests can open it; login happens at the end.
export function bookingLink({ vehicle, type, city, plan, to, km, tripType, days, note }) {
  const q = new URLSearchParams();
  if (vehicle) q.set('vehicleId', vehicle._id);
  q.set('type', vehicle?.type || type || 'car');
  const c = vehicle?.city || city;
  if (c) q.set('city', c);
  if (plan?.mode) q.set('mode', plan.mode);
  if (plan?.mode === 'outstation' && to) q.set('to', to);
  if (plan?.mode === 'outstation' && tripType) q.set('tripType', tripType);
  if (km) q.set('km', String(km));
  if (plan?.mode === 'hire' && days) q.set('days', String(days));
  if (note) q.set('note', note);
  return `/book?${q.toString()}`;
}
