// Car class + features for a vehicle form (driver dashboard and admin "add vehicle").
// Only cars have a class. Value shape: { category: '', features: [] }.
import { CAR_CLASSES, FEATURES } from '../data/ride';
export default function VehicleClassFields({ type, category, features = [], onChange }) {
  const toggle = (k) => onChange({ category, features: features.includes(k) ? features.filter((x) => x !== k) : [...features, k] });
  return (
    <div className="space-y-3">
      {type === 'car' && (
        <div>
          <label className="block text-xs font-semibold mb-1 text-ink-900/55">Car class</label>
          <select aria-label="Car class" className="input" value={category || ''} onChange={(e) => onChange({ category: e.target.value, features })}>
            <option value="">Not sure / let the app guess</option>
            {CAR_CLASSES.map((c) => <option key={c.key} value={c.key}>{c.en}</option>)}
          </select>
        </div>
      )}
      <div>
        <div className="block text-xs font-semibold mb-1 text-ink-900/55">Features</div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {FEATURES.map((f) => (
            <label key={f.key} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-[#e07a2f]" checked={features.includes(f.key)} onChange={() => toggle(f.key)} /> {f.en}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
