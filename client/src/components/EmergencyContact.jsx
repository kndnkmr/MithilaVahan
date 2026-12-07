// Rider's emergency contact editor — the number the SOS button alerts.
// Collapsed by default; shows a gentle nudge if not yet set.

import { useState } from 'react';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import Icon from '../ui/Icon';
import { useLang } from '../services/i18n';

export default function EmergencyContact({ user }) {
  const lang0 = useLang();
  const L = (en, hi) => (lang0 === 'hi' ? hi : en);
  const { updateUser } = useAuth();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(user.emergencyContactName || '');
  const [phone, setPhone] = useState(user.emergencyContactPhone || '');
  const [saving, setSaving] = useState(false);

  const hasContact = !!user.emergencyContactPhone;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authAPI.setEmergencyContact({ name, phone });
      updateUser({
        emergencyContactName: res.data.emergencyContactName,
        emergencyContactPhone: res.data.emergencyContactPhone,
      });
      toast.success(L('Emergency contact saved', 'आपातकालीन संपर्क सेव हुआ'));
      setOpen(false);
    } catch (err) {
      toast.error(err.response?.data?.message || L('Failed to save', 'सेव नहीं हुआ'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mb-5 card p-3.5">
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center justify-between text-sm"
      >
        <span className="font-semibold inline-flex items-center gap-2 flex-wrap">
          <span className="grid place-items-center w-8 h-8 rounded-lg bg-red-50 text-red-500"><Icon name="alert" className="w-4 h-4" /></span> {L('Emergency contact', 'आपातकालीन संपर्क')}{' '}
          {hasContact ? (
            <span className="text-gray-500 font-normal">
              — {user.emergencyContactName || user.emergencyContactPhone}
            </span>
          ) : (
            <span className="text-red-700 font-normal">— {L('not set', 'नहीं जोड़ा')}</span>
          )}
        </span>
        <span className="text-gray-500">{open ? '▲' : '▼'}</span>
      </button>

      {open && (
        <form onSubmit={save} className="mt-3 space-y-2">
          <p className="text-xs text-gray-500">
            {L('The SOS button on an active trip alerts this person on WhatsApp with your live trip link.', 'चल रही ट्रिप पर SOS दबाने से इस व्यक्ति को WhatsApp पर आपका लाइव ट्रिप लिंक जाता है।')}
          </p>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={L('Contact name (e.g. Papa, Bhaiya)', 'नाम (जैसे पापा, भैया)')}
            className="w-full border rounded-md px-3 py-2 text-sm"
          />
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={L('10-digit mobile', '10 अंकों का मोबाइल नंबर')}
            className="w-full border rounded-md px-3 py-2 text-sm"
          />
          <button
            disabled={saving}
            className="bg-brand-600 text-white text-sm px-4 py-1.5 rounded-md disabled:opacity-60"
          >
            {saving ? L('Saving…', 'सेव हो रहा है…') : L('Save', 'सेव करें')}
          </button>
        </form>
      )}
    </div>
  );
}
