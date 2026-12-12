import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { user, loginWithEmail } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();

  const params = new URLSearchParams(location.search);
  const redirectTo = params.get('redirect') || '/dashboard';

  useEffect(() => {
    const prefillEmail = new URLSearchParams(location.search).get('email');
    if (prefillEmail) setEmail(prefillEmail);
  }, [location.search]);

  useEffect(() => {
    if (user && user.role) {
      navigate(redirectTo, { replace: true });
    }
  }, [user, navigate, redirectTo]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await loginWithEmail(email, password);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
        const regQuery = new URLSearchParams();
        if (email) regQuery.set('email', email);
        if (redirectTo !== '/dashboard') regQuery.set('redirect', redirectTo);
        setError(
          <span>
            Invalid email or password.{' '}
            <Link
              to={`/register?${regQuery.toString()}`}
              style={{ color: 'var(--danger-text)', fontWeight: 700, textDecoration: 'underline' }}
            >
              {t('auth.createAccountLink')}
            </Link>
          </span>
        );
      } else {
        setError(err.message || 'Login failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const registerLink =
    redirectTo !== '/dashboard' ? `/register?redirect=${encodeURIComponent(redirectTo)}` : '/register';

  return (
    <div className="auth-container">
      <div className="card" style={{ padding: '2rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '1.5rem' }}>
          <h1 style={{ fontSize: '1.55rem', fontWeight: 700, color: 'var(--text-color)' }}>
            {t('auth.signInTitle')}
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginTop: '0.3rem' }}>
            {t('auth.signInSub')}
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

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="login-email">{t('auth.emailLabel')}</label>
            <input
              id="login-email"
              type="email"
              required
              className="input-field"
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
            />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="login-password">{t('auth.passwordLabel')}</label>
            <input
              id="login-password"
              type="password"
              required
              className="input-field"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '0.5rem', padding: '0.75rem' }}
            disabled={loading}
          >
            {loading ? t('auth.signingIn') : t('auth.signInBtn')}
          </button>

          <p style={{ marginTop: '1.25rem', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
            {t('auth.noAccount')}{' '}
            <Link to={registerLink} style={{ color: 'var(--primary-color)', fontWeight: 600 }}>
              {t('auth.createAccountLink')}
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
