// Forgot password — enter your mobile number; if the account has an email on
// file we send a reset link there. People with no email are told how to get help
// (the server returns the same message either way, so it never reveals whether
// a number is registered).

import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';
import { useLang } from '../services/i18n';
import SEO from '../components/SEO';

export default function ForgotPassword() {
  const lang = useLang();
  const L = (en, hi) => (lang === 'hi' ? hi : en);
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.forgotPassword({ phone });
      setMessage(res.data.message);
    } catch (err) {
      toast.error(err.response?.data?.message || L('Could not send. Try again.', 'भेज नहीं सके। फिर कोशिश करें।'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-sm mx-auto px-4 py-12">
      <SEO path="/forgot-password" title="Forgot password" description="Reset your MithilaVahan password." />
      <h1 className="text-2xl font-bold mb-1">{L('Forgot your password?', 'पासवर्ड भूल गए?')}</h1>
      <p className="text-gray-500 text-sm mb-6">
        {L('Enter your mobile number. If your account has an email, we’ll send a reset link there.',
          'अपना मोबाइल नंबर डालें। अगर आपके खाते में ईमेल है, तो रीसेट लिंक वहीं भेजा जाएगा।')}
      </p>

      {message ? (
        <div className="card p-4 text-sm text-gray-700 space-y-3">
          <p>✅ {message}</p>
          <Link to="/login" className="text-brand-600 font-medium inline-block">
            ← {L('Back to login', 'लॉगिन पर वापस')}
          </Link>
        </div>
      ) : (
        <form onSubmit={submit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">{L('Mobile number', 'मोबाइल नंबर')}</label>
            <input
              type="tel" inputMode="numeric" maxLength={10}
              value={phone} onChange={(e) => setPhone(e.target.value)}
              placeholder={L('10-digit mobile', '10 अंकों का मोबाइल')}
              className="input" required
            />
          </div>
          <button disabled={loading} className="btn-primary w-full">
            {loading ? L('Sending…', 'भेजा जा रहा है…') : L('Send reset link', 'रीसेट लिंक भेजें')}
          </button>
          <p className="text-sm text-gray-500 text-center">
            <Link to="/login" className="text-brand-600 font-medium">← {L('Back to login', 'लॉगिन पर वापस')}</Link>
          </p>
        </form>
      )}
    </div>
  );
}
