// Change password for a logged-in user (requires the current password).
// Useful after an admin reset, where the temporary password was shared on WhatsApp.
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';
import { useLang } from '../services/i18n';
import { useAuth } from '../context/AuthContext';
import PasswordToggleIcon from '../components/PasswordToggleIcon';
import SEO from '../components/SEO';

export default function ChangePassword() {
  const navigate = useNavigate();
  const lang = useLang();
  const { login } = useAuth();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (next.length < 6) return toast.error(L('New password must be at least 6 characters', 'नया पासवर्ड कम से कम 6 अक्षर का हो'));
    if (next !== confirm) return toast.error(L('Passwords do not match', 'पासवर्ड मेल नहीं खाते'));
    setLoading(true);
    try {
      const res = await authAPI.changePassword({ currentPassword: current, newPassword: next });
      login(res.data.token, res.data.user); // old token is now invalid; keep this device signed in
      toast.success(L('Password changed', 'पासवर्ड बदल गया'));
      navigate(-1);
    } catch (err) {
      toast.error(err.response?.data?.message || L('Could not change password', 'पासवर्ड नहीं बदल सका'));
    } finally {
      setLoading(false);
    }
  };

  const type = show ? 'text' : 'password';
  return (
    <div className="max-w-sm mx-auto px-4 py-12">
      <SEO path="/account/password" title="Change password" description="Change your MithilaVahan password." />
      <h1 className="text-2xl font-bold mb-6">{L('Change password', 'पासवर्ड बदलें')}</h1>
      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">{L('Current password', 'वर्तमान पासवर्ड')}</label>
          <div className="relative">
            <input type={type} value={current} onChange={(e) => setCurrent(e.target.value)}
              className="input pr-11" required autoComplete="current-password" />
            <button type="button" onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700">
              <PasswordToggleIcon visible={show} />
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">{L('New password', 'नया पासवर्ड')}</label>
          <input type={type} value={next} onChange={(e) => setNext(e.target.value)}
            className="input" required minLength={6} autoComplete="new-password" />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">{L('Confirm new password', 'नया पासवर्ड दोबारा डालें')}</label>
          <input type={type} value={confirm} onChange={(e) => setConfirm(e.target.value)}
            className="input" required minLength={6} autoComplete="new-password" />
        </div>
        <button disabled={loading} className="btn-primary w-full">
          {loading ? L('Saving…', 'सहेजा जा रहा है…') : L('Change password', 'पासवर्ड बदलें')}
        </button>
      </form>
    </div>
  );
}
