import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Tractor, Wheat, AlertCircle } from 'lucide-react';

const Register = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    city: '',
    password: '',
    confirmPassword: '',
    role: 'FARMER'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const { user, registerWithEmail } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const params = new URLSearchParams(location.search);
  const redirectTo = params.get('redirect') || '/dashboard';

  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const prefillEmail = q.get('email');
    const prefillRole = q.get('role');
    setFormData(prev => ({
      ...prev,
      ...(prefillEmail ? { email: prefillEmail } : {}),
      ...(prefillRole === 'OWNER' || prefillRole === 'FARMER' ? { role: prefillRole } : {})
    }));
  }, [location.search]);

  useEffect(() => {
    if (user && user.role) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) {
      setError('Full name is required.');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    if (formData.password.length < 6) {
      setError('Password must be at least 6 characters long.');
      return;
    }

    setLoading(true);

    try {
      await registerWithEmail(
        formData.email,
        formData.password,
        formData.name,
        formData.role,
        {
          phone: formData.phone.trim(),
          city: formData.city.trim()
        }
      );
      navigate(formData.role === 'OWNER' ? '/add-tractor' : redirectTo, { replace: true });
    } catch (err) {
      if (err.code === 'auth/email-already-in-use') {
        setError(
          <span>
            An account with this email already exists.{' '}
            <Link
              to={`/login?email=${encodeURIComponent(formData.email)}`}
              style={{ color: 'var(--danger-text)', fontWeight: 700, textDecoration: 'underline' }}
            >
              {t('auth.signInBtn')}
            </Link>
          </span>
        );
      } else {
        setError(err.message || 'Registration failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container" style={{ maxWidth: '520px' }}>
      <div className="card" style={{ padding: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.55rem', fontWeight: 700, color: 'var(--text-color)' }}>
            {t('auth.registerTitle')}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
            {t('auth.registerSub')}
          </p>
        </div>

        {error && (
          <div className="alert-banner alert-error">
            <div className="alert-banner-content">
              <AlertCircle size={17} style={{ flexShrink: 0 }} />
              <div>{error}</div>
            </div>
          </div>
        )}

        {/* Unified Role Toggle */}
        <div style={{ marginBottom: '1.25rem' }}>
          <label className="form-label">{t('auth.accountType')}</label>
          <div className="form-grid-2">
            {[
              { id: 'FARMER', label: t('roles.farmer'), desc: t('auth.rentTractors'), Icon: Wheat },
              { id: 'OWNER', label: t('roles.owner'), desc: t('auth.listEquipment'), Icon: Tractor }
            ].map((roleOpt) => {
              const selected = formData.role === roleOpt.id;
              return (
                <button
                  key={roleOpt.id}
                  type="button"
                  onClick={() => setFormData({ ...formData, role: roleOpt.id })}
                  disabled={loading}
                  style={{
                    padding: '0.9rem 0.75rem',
                    borderRadius: 'var(--radius)',
                    border: selected ? '2px solid var(--primary-color)' : '1px solid var(--border-strong)',
                    background: selected ? 'var(--primary-subtle)' : 'var(--surface-color)',
                    cursor: loading ? 'not-allowed' : 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '0.3rem',
                    transition: 'all 0.15s ease',
                    fontFamily: 'inherit'
                  }}
                >
                  <roleOpt.Icon size={20} color={selected ? 'var(--primary-color)' : 'var(--text-muted)'} />
                  <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-color)' }}>{roleOpt.label}</span>
                  <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{roleOpt.desc}</span>
                </button>
              );
            })}
          </div>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="reg-name">{t('auth.fullName')}</label>
            <input
              id="reg-name"
              type="text"
              required
              className="input-field"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="reg-email">{t('auth.emailLabel')} *</label>
            <input
              id="reg-email"
              type="email"
              required
              className="input-field"
              placeholder="you@example.com"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              disabled={loading}
            />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="reg-phone">{t('auth.phone')}</label>
              <input
                id="reg-phone"
                type="tel"
                className="input-field"
                placeholder="+91 9876543210"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-city">{t('auth.city')}</label>
              <input
                id="reg-city"
                type="text"
                className="input-field"
                value={formData.city}
                onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                disabled={loading}
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label" htmlFor="reg-password">{t('auth.passwordLabel')} *</label>
              <input
                id="reg-password"
                type="password"
                required
                className="input-field"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                disabled={loading}
              />
            </div>
            <div className="form-group">
              <label className="form-label" htmlFor="reg-confirm">{t('auth.confirmPassword')}</label>
              <input
                id="reg-confirm"
                type="password"
                required
                className="input-field"
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                disabled={loading}
              />
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem' }}
            disabled={loading}
          >
            {loading
              ? t('auth.creatingAccount')
              : formData.role === 'OWNER'
                ? t('auth.createOwnerBtn')
                : t('auth.createFarmerBtn')}
          </button>

          <p style={{ marginTop: '1.25rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {t('auth.haveAccount')}{' '}
            <Link to="/login" style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
              {t('auth.signInBtn')}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Register;
