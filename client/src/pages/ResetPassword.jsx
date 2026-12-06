// Reset password — opened from the emailed link (/reset-password/:token).
// Sets a new password and logs the user straight in.

import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useLang } from '../services/i18n';
import PasswordToggleIcon from '../components/PasswordToggleIcon';
import SEO from '../components/SEO';

const HOME_BY_ROLE = { rider: '/book', driver: '/driver', admin: '/admin' };

export default function ResetPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { login } = useAuth();
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const [expired, setExpired] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 6) return toast.error(L('Password must be at least 6 characters', 'पासवर्ड कम से कम 6 अक्षर का हो'));
    if (password !== confirm) return toast.error(L('Passwords do not match', 'पासवर्ड मेल नहीं खाते'));
    setLoading(true);
    try {
      const res = await authAPI.resetPassword(token, password);
      login(res.data.token, res.data.user);
      toast.success(L('Password updated', 'पासवर्ड बदल गया'));
      navigate(HOME_BY_ROLE[res.data.user.role] || '/');
    } catch (err) {
      if (err.response?.status === 400) setExpired(true);
      toast.error(err.response?.data?.message || L('Could not reset password', 'पासवर्ड रीसेट नहीं हो सका'));
    } finally {
      setLoading(false);
    }
  };

  if (expired) {
    return (
      <div className="max-w-sm mx-auto px-4 py-12 text-center">
        <div className="text-4xl mb-2">⏳</div>
        <h1 className="text-xl font-bold mb-2">{L('This link has expired', 'यह लिंक समाप्त हो चुका है')}</h1>
        <p className="text-gray-500 text-sm mb-5">
          {L('Reset links work once and last 30 minutes. Request a fresh one.', 'रीसेट लिंक एक बार चलता है और 30 मिनट तक वैध रहता है। नया लिंक मँगवाएँ।')}
        </p>
        <Link to="/forgot-password" className="btn-primary inline-block">{L('Get a new link', 'नया लिंक पाएँ')}</Link>
      </div>
    );
  }

  return (
    <div className="max-w-sm mx-auto px-4 py-12">
      <SEO path="/reset-password" title="Set a new password" description="Choose a new MithilaVahan password." />
      <h1 className="text-2xl font-bold mb-1">{L('Set a new password', 'नया पासवर्ड बनाएँ')}</h1>
      <p className="text-gray-500 text-sm mb-6">{L('Choose something you’ll remember.', 'ऐसा पासवर्ड चुनें जो आपको याद रहे।')}</p>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">{L('New password', 'नया पासवर्ड')}</label>
          <div className="relative">
            <input
              type={show ? 'text' : 'password'} value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input pr-11" required minLength={6}
            />
            <button type="button" onClick={() => setShow((s) => !s)}
              aria-label={show ? 'Hide password' : 'Show password'}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700">
              <PasswordToggleIcon visible={show} />
            </button>
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">{L('Confirm password', 'पासवर्ड दोबारा डालें')}</label>
          <input
            type={show ? 'text' : 'password'} value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="input" required minLength={6}
          />
        </div>
        <button disabled={loading} className="btn-primary w-full">
          {loading ? L('Saving…', 'सहेजा जा रहा है…') : L('Update password', 'पासवर्ड बदलें')}
        </button>
      </form>
    </div>
  );
}
