// Driver onboarding checklist — shows the steps a driver must complete before
// they can accept trips, with a progress bar and deep links to each step.
// Mirrors the server-side getDriverSetup rule so it stays consistent.

import { useT } from '../services/i18n';
import Icon from '../ui/Icon';

// Compute the steps from the current user + their vehicles.
function computeSteps(user, vehicles, L) {
  const docs = user?.documents || {};
  const hasVehicle = Array.isArray(vehicles) && vehicles.length > 0;
  return [
    { key: 'details', label: L('obDetails'), hint: L('obDetailsHint'), tab: 'profile',
      done: !!(user?.city && user?.whatsappNumber) },
    { key: 'documents', label: L('obDocs'), hint: L('obDocsHint'), tab: 'profile',
      done: !!(docs.drivingLicense && docs.rcBook && docs.insurance) },
    { key: 'vehicle', label: L('obVehicle'), hint: L('obVehicleHint'), tab: 'vehicles',
      done: hasVehicle },
    { key: 'payment', label: L('obPayment'), hint: L('obPaymentHint'), tab: 'payment',
      done: !!(user?.upiNumber || user?.upiId) },
    { key: 'approval', label: L('obApproval'), hint: L('obApprovalHint'), tab: null,
      done: user?.driverStatus === 'approved' },
  ];
}

export default function OnboardingChecklist({ user, vehicles, onGoToTab }) {
  const L = useT();
  const steps = computeSteps(user, vehicles, L);
  const done = steps.filter((s) => s.done).length;
  const total = steps.length;
  const allDone = done === total;

  // Once fully set up, don't clutter the dashboard.
  if (allDone) return null;

  const pct = Math.round((done / total) * 100);

  return (
    <div className="card p-5 sm:p-6 mb-6 border-brand-200 bg-gradient-to-br from-white to-brand-50/60">
      <div className="flex items-center justify-between mb-1">
        <h3 className="font-display text-xl font-bold">{L('obTitle')}</h3>
        <span className="text-sm font-bold text-brand-700 bg-brand-100 rounded-full px-2.5 py-0.5">{done}/{total}</span>
      </div>
      <p className="text-sm text-gray-500 mb-3">
        {L('obSub')}
      </p>

      {/* Progress bar */}
      <div className="h-2.5 bg-ink-900/10 rounded-full overflow-hidden mb-5">
        <div className="h-full bg-gradient-to-r from-brand-400 to-brand-600 rounded-full transition-all" style={{ width: `${pct}%` }} />
      </div>

      <ol className="space-y-2">
        {steps.map((s, i) => (
          <li key={s.key} className="flex items-center gap-3">
            <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs shrink-0 ${
              s.done ? 'bg-leaf-500 text-white' : 'bg-ink-900/10 text-ink-900/55 font-semibold'
            }`}>
              {s.done ? <Icon name="check" className="w-4 h-4" strokeWidth={3} /> : i + 1}
            </span>
            <div className="flex-1">
              <div className={`text-sm font-medium ${s.done ? 'text-ink-900/60 line-through' : 'text-ink-900'}`}>
                {s.label}
              </div>
              <div className="text-xs text-ink-900/60">{s.hint}</div>
            </div>
            {!s.done && s.tab && (
              <button
                onClick={() => onGoToTab(s.tab)}
                className="shrink-0 inline-flex items-center gap-1 rounded-full bg-brand-600 text-white text-xs font-semibold px-3 py-1.5 hover:bg-brand-700 transition"
              >
                {L('obDoThis')} <Icon name="arrow" className="w-3.5 h-3.5" />
              </button>
            )}
            {!s.done && !s.tab && (
              <span className="text-xs text-yellow-600 shrink-0">{L('obPendingStep')}</span>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}
