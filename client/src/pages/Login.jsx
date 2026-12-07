import { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useT, useLang } from '../services/i18n';
import PasswordToggleIcon from '../components/PasswordToggleIcon';
import { safeNext } from '../services/nav';
import AuthLayout from '../components/AuthLayout';

// Where each role lands after login.
const HOME_BY_ROLE = { rider: '/book', driver: '/driver', admin: '/admin' };

export default function Login() {
  const lang0 = useLang();
  const L = (en, hi) => (lang0 === 'hi' ? hi : en);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const t = useT();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const next = safeNext(searchParams.get('next')); // where to return after login (e.g. a prefilled /book)

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.login({ phone, password });
      login(res.data.token, res.data.user);
      toast.success(L('Welcome back!', 'फिर से स्वागत है!'));
      // Return to where they were (mid-booking guest, or an expired session).
      if (next) navigate(next);
      else navigate(HOME_BY_ROLE[res.data.user.role] || '/');
    } catch (err) {
      toast.error(err.response?.data?.message || L('Login failed', 'लॉगिन नहीं हो पाया'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={t('welcomeBack')} subtitle={t('loginSub') !== 'loginSub' ? t('loginSub') : undefined}>

      <form onSubmit={submit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium mb-1">{t('phone')}</label>
          <input
            type="tel"
            inputMode="numeric"
            maxLength={10}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder={L('10-digit mobile', '10 अंकों का मोबाइल नंबर')}
            className="input"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-1">{t('password')}</label>
          <div className="relative">
            <input
              type={showPassword ? 'text' : 'password'}
              aria-label={t('password')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((s) => !s)}
              aria-label={showPassword ? L('Hide password', 'पासवर्ड छिपाएँ') : L('Show password', 'पासवर्ड दिखाएँ')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
            >
              <PasswordToggleIcon visible={showPassword} />
            </button>
          </div>
          <div className="text-right mt-1.5">
            <Link to="/forgot-password" className="text-xs text-brand-600 hover:underline">
              {t('forgotPassword')}
            </Link>
          </div>
        </div>
        <button disabled={loading} className="btn-primary w-full">
          {loading ? t('loggingIn') : t('login')}
        </button>
      </form>

      <p className="text-sm text-gray-500 mt-4 text-center">
        {t('noAccount')}{' '}
        <Link to={next ? `/register?next=${encodeURIComponent(next)}` : '/register'} className="text-brand-600 font-medium">
          {t('createAccount')}
        </Link>
      </p>
    </AuthLayout>
  );
}
