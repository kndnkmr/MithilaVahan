// Car class + features for a vehicle form (driver dashboard and admin "add vehicle").
// Only cars have a class. Value shape: { category: '', features: [] }.
import { CAR_CLASSES, FEATURES } from '../data/ride';
import { useLang } from '../services/i18n';
export default function VehicleClassFields({ type, category, features = [], onChange }) {
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const toggle = (k) => onChange({ category, features: features.includes(k) ? features.filter((x) => x !== k) : [...features, k] });
  return (
    <div className="space-y-3">
      {type === 'car' && (
        <div>
          <label className="block text-xs font-semibold mb-1 text-ink-900/55">{L('Car class', 'कार की श्रेणी')}</label>
          <select aria-label={L('Car class', 'कार की श्रेणी')} className="input" value={category || ''} onChange={(e) => onChange({ category: e.target.value, features })}>
            <option value="">{L('Not sure / let the app guess', 'पता नहीं / ऐप अंदाज़ा लगाए')}</option>
            {CAR_CLASSES.map((c) => <option key={c.key} value={c.key}>{L(c.en, c.hi)}</option>)}
          </select>
        </div>
      )}
      <div>
        <div className="block text-xs font-semibold mb-1 text-ink-900/55">{L('Features', 'सुविधाएँ')}</div>
        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
          {FEATURES.map((f) => (
            <label key={f.key} className="flex items-center gap-2 text-sm">
              <input type="checkbox" className="accent-[#e07a2f]" checked={features.includes(f.key)} onChange={() => toggle(f.key)} /> {L(f.en, f.hi)}
            </label>
          ))}
        </div>
      </div>
    </div>
  );
}
