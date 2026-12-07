import { useEffect, useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { authAPI, cityAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useT, useLang } from '../services/i18n';
import { trackEvent } from '../components/Analytics';
import { safeNext } from '../services/nav';
import AuthLayout from '../components/AuthLayout';
import PasswordToggleIcon from '../components/PasswordToggleIcon';

const HOME_BY_ROLE = { rider: '/book', driver: '/driver', admin: '/admin' };

export default function Register() {
  const lang0 = useLang();
  const L = (en, hi) => (lang0 === 'hi' ? hi : en);
  const [searchParams] = useSearchParams();
  const refFromUrl = searchParams.get('ref') || '';
  const [form, setForm] = useState({
    name: '', phone: '', email: '', password: '', role: searchParams.get('role') === 'driver' ? 'driver' : 'rider', city: '',
    referralCode: refFromUrl,
  });
  const [cities, setCities] = useState([]);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const t = useT();
  const navigate = useNavigate();

  useEffect(() => {
    cityAPI.list().then((res) => setCities(res.data.cities)).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await authAPI.register(form);
      login(res.data.token, res.data.user);
      toast.success(L('Account created!', 'अकाउंट बन गया!'));
      trackEvent('sign_up', { role: res.data.user.role });
      const next = safeNext(searchParams.get('next'));
      if (next) navigate(next);
      else navigate(HOME_BY_ROLE[res.data.user.role] || '/');
    } catch (err) {
      toast.error(err.response?.data?.message || L('Registration failed', 'रजिस्ट्रेशन नहीं हो पाया'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout title={t('createAccount')}>

      <form onSubmit={submit} className="space-y-4">
        {/* Role toggle */}
        <div className="flex rounded-lg border overflow-hidden">
          {['rider', 'driver'].map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setForm((f) => ({ ...f, role: r }))}
              className={`flex-1 py-2.5 text-sm capitalize transition ${
                form.role === r ? 'bg-brand-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'
              }`}
            >
              {r === 'rider' ? t('rider') : t('driverOwner')}
            </button>
          ))}
        </div>

        <input value={form.name} onChange={set('name')} placeholder={t('name')} className="input" required />
        <input
          type="tel" inputMode="numeric" maxLength={10}
          value={form.phone} onChange={set('phone')} placeholder={L('10-digit mobile', '10 अंकों का मोबाइल नंबर')} className="input" required
        />
        <input
          type="email" value={form.email} onChange={set('email')}
          placeholder={L('Email (optional)', 'ईमेल (वैकल्पिक)')} className="input"
        />
        <select aria-label={t("city")} value={form.city} onChange={set('city')} className="input" required>
          <option value="">{L('Select your city', 'अपना शहर चुनें')}</option>
          {cities.map((c) => (
            <option key={c._id} value={c.name}>{c.name}</option>
          ))}
        </select>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'} value={form.password} onChange={set('password')}
            placeholder={L('Password (min 6 characters)', 'पासवर्ड (कम से कम 6 अक्षर)')} className="input pr-11" required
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

        {/* Referral code (prefilled from a ?ref= link, editable) */}
        <input
          value={form.referralCode} onChange={set('referralCode')}
          placeholder={L('Invite code (optional)', 'इनवाइट कोड (वैकल्पिक)')}
          className="input uppercase"
        />
        {refFromUrl && (
          <p className="text-xs text-green-600">🎉 You were invited with code {refFromUrl}</p>
        )}

        {form.role === 'driver' && (
          <p className="text-xs text-gray-500">
            Driver accounts need admin approval (license, RC, insurance) before you can accept trips.
          </p>
        )}

        <button disabled={loading} className="btn-primary w-full">
          {loading ? t('creatingAccount') : t('createAccount')}
        </button>
      </form>

      <p className="text-sm text-gray-500 mt-4 text-center">
        {t('haveAccount')}{' '}
        <Link to={safeNext(searchParams.get('next')) ? `/login?next=${encodeURIComponent(safeNext(searchParams.get('next')))}` : '/login'} className="text-brand-600 font-medium">{t('login')}</Link>
      </p>
    </AuthLayout>
  );
}
