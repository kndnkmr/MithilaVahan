// Flat vehicle illustrations in the brand colours (one style for all types), replacing emoji.
// <VehicleArt type="car" className="w-full" />. The body takes the CSS `color` of the element,
// so a parent can recolour it (e.g. text-brand-500). Types: car, auto, tempo, bus, truck, bike.
const WHEEL = '#2b1b14';
const GLASS = '#fff3df';

const Wheel = ({ cx, cy = 86, r = 14 }) => (
  <g>
    <circle cx={cx} cy={cy} r={r} fill={WHEEL} />
    <circle cx={cx} cy={cy} r={r * 0.45} fill="#d9d2c8" />
    <circle cx={cx} cy={cy} r={r * 0.15} fill={WHEEL} />
  </g>
);

const ART = {
  car: (
    <>
      <path d="M52 56 L68 30 Q70 26 77 26 L127 26 Q133 26 137 30 L158 56 Z" fill="currentColor" />
      <rect x="12" y="54" width="178" height="32" rx="11" fill="currentColor" />
      <path d="M63 54 L75 34 H98 V54 Z" fill={GLASS} />
      <path d="M104 54 V34 H126 Q130 34 133 38 L148 54 Z" fill={GLASS} />
      <rect x="182" y="62" width="9" height="7" rx="2" fill="#ffd966" />
      <rect x="10" y="62" width="7" height="7" rx="2" fill="#ff6b57" />
      <rect x="96" y="66" width="14" height="3" rx="1.5" fill="#fff" opacity=".55" />
      <Wheel cx={54} /><Wheel cx={148} />
    </>
  ),
  auto: (
    <>
      <path d="M46 24 Q46 12 60 12 H118 Q130 12 133 24 L138 42 H46 Z" fill="currentColor" />
      <rect x="52" y="26" width="64" height="20" rx="3" fill="#2b1b14" opacity=".85" />
      <rect x="58" y="34" width="52" height="10" rx="3" fill="#ffd9a8" />
      <path d="M122 24 L134 24 L140 44 L124 44 Z" fill={GLASS} />
      <path d="M40 46 H140 Q152 46 156 58 V80 Q156 86 150 86 H46 Q40 86 40 80 Z" fill="currentColor" />
      <rect x="150" y="60" width="9" height="6" rx="2" fill="#ffd966" />
      <rect x="40" y="62" width="6" height="6" rx="2" fill="#ff6b57" />
      <rect x="64" y="58" width="40" height="3" rx="1.5" fill="#fff" opacity=".4" />
      <Wheel cx={64} cy={86} r={13} /><Wheel cx={142} cy={88} r={11} />
    </>
  ),
  suv: (
    <>
      <path d="M44 58 L50 30 Q52 24 60 24 H138 Q146 24 150 30 L166 58 Z" fill="currentColor" />
      <rect x="62" y="17" width="76" height="4" rx="2" fill="#2b1b14" opacity=".6" />
      <rect x="10" y="54" width="180" height="34" rx="10" fill="currentColor" />
      <path d="M56 54 L60 32 H96 V54 Z" fill={GLASS} />
      <path d="M102 54 V32 H134 Q138 32 140 36 L148 54 Z" fill={GLASS} />
      <rect x="182" y="62" width="9" height="7" rx="2" fill="#ffd966" />
      <rect x="9" y="62" width="7" height="7" rx="2" fill="#ff6b57" />
      <rect x="10" y="72" width="180" height="3" fill="#2b1b14" opacity=".18" />
      <Wheel cx={52} cy={88} r={15} /><Wheel cx={150} cy={88} r={15} />
    </>
  ),
  tempo: (
    <>
      <path d="M10 44 Q10 34 20 34 H150 Q158 34 164 42 L184 58 Q190 62 190 70 V80 Q190 86 184 86 H16 Q10 86 10 80 Z" fill="currentColor" />
      {[24, 54, 84, 114].map((x) => <rect key={x} x={x} y="42" width="24" height="18" rx="3" fill={GLASS} />)}
      <path d="M146 60 V42 H156 Q160 42 164 46 L178 60 Z" fill={GLASS} />
      <rect x="10" y="66" width="180" height="4" fill="#fff" opacity=".25" />
      <rect x="184" y="68" width="8" height="7" rx="2" fill="#ffd966" />
      <Wheel cx={52} cy={88} r={14} /><Wheel cx={152} cy={88} r={14} />
    </>
  ),
  bus: (
    <>
      <rect x="6" y="22" width="188" height="64" rx="11" fill="currentColor" />
      {[18, 46, 74, 102, 130].map((x) => <rect key={x} x={x} y="32" width="22" height="20" rx="3" fill={GLASS} />)}
      <path d="M160 32 H182 Q186 32 186 36 V62 H160 Z" fill={GLASS} />
      <rect x="18" y="58" width="130" height="4" fill="#fff" opacity=".28" />
      <rect x="187" y="66" width="8" height="7" rx="2" fill="#ffd966" />
      <rect x="7" y="66" width="6" height="7" rx="2" fill="#ff6b57" />
      <Wheel cx={46} cy={88} r={13} /><Wheel cx={152} cy={88} r={13} />
    </>
  ),
  truck: (
    <>
      <rect x="6" y="22" width="120" height="58" rx="6" fill="currentColor" />
      <rect x="6" y="40" width="120" height="4" fill="#fff" opacity=".3" />
      <path d="M130 40 H158 Q165 40 169 47 L188 62 Q192 66 192 72 V80 H130 Z" fill="currentColor" opacity=".92" />
      <path d="M138 62 V47 H156 Q159 47 162 51 L174 62 Z" fill={GLASS} />
      <rect x="185" y="66" width="8" height="7" rx="2" fill="#ffd966" />
      <rect x="6" y="78" width="188" height="8" rx="3" fill="#2b1b14" opacity=".35" />
      <Wheel cx={40} cy={88} r={13} /><Wheel cx={92} cy={88} r={13} /><Wheel cx={158} cy={88} r={13} />
    </>
  ),
  bike: (
    <>
      <g fill="none" stroke={WHEEL} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="50" cy="74" r="18" />
        <circle cx="152" cy="74" r="18" />
      </g>
      <circle cx="50" cy="74" r="5" fill="#d9d2c8" /><circle cx="152" cy="74" r="5" fill="#d9d2c8" />
      <path d="M50 74 L78 50 H112 L152 74 M112 50 L130 34 H146 M96 50 L88 74 H120" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M78 50 Q84 38 100 38 H116 L112 50 Z" fill="currentColor" />
      <rect x="70" y="40" width="30" height="8" rx="4" fill={WHEEL} />
      <circle cx="148" cy="38" r="5" fill="#ffd966" />
    </>
  ),
};

export default function VehicleArt({ type = 'car', className = 'w-full h-auto' }) {
  const art = ART[type] || ART.car;
  return (
    <svg viewBox="0 0 200 104" className={className} role="img" aria-label={type}>
      <ellipse cx="100" cy="97" rx="86" ry="5" fill="#2b1b14" opacity=".12" />
      {art}
    </svg>
  );
}
export const VEHICLE_TYPES_ART = Object.keys(ART);
