import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Edit2, User, Lock, FileText, Save, Shield, Mail,
  Phone, MapPin, CheckCircle, AlertCircle, LogOut, Globe
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const Settings = () => {
  const { user, updateUserProfile, changePassword, deleteAccount, logout } = useAuth();
  const { lang, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('personal');
  const [editingField, setEditingField] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState('');
  const [saveError, setSaveError] = useState('');

  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [profile, setProfile] = useState({
    name: '',
    phone: '',
    email: '',
    role: '',
    address: '',
    city: '',
    state: '',
    zipCode: ''
  });

  const [tempValue, setTempValue] = useState('');

  useEffect(() => {
    if (user) {
      setProfile({
        name: user.name || '',
        phone: user.phone || '',
        email: user.email || '',
        role: user.role || 'FARMER',
        address: user.address || '',
        city: user.city || '',
        state: user.state || '',
        zipCode: user.zipCode || ''
      });
    }
  }, [user]);

  useEffect(() => {
    if (!user) {
      navigate('/login', { replace: true });
    }
  }, [user, navigate]);

  if (!user) return null;

  const isOwner = profile.role === 'OWNER';

  const handleEditClick = (field) => {
    setTempValue(profile[field] || '');
    setEditingField(field);
    setSaveSuccess('');
    setSaveError('');
  };

  const handleSave = async (field) => {
    if (field === 'name' && !tempValue.trim()) {
      setSaveError('Full Name cannot be empty.');
      return;
    }
    setSaving(true);
    setSaveError('');
    try {
      const updates = { [field]: tempValue.trim() };
      await updateUserProfile(updates);
      setProfile(prev => ({ ...prev, ...updates }));
      setSaveSuccess('Changes saved successfully.');
      setEditingField(null);
    } catch (err) {
      setSaveError(err.message || 'Failed to save changes.');
    } finally {
      setSaving(false);
      setTimeout(() => setSaveSuccess(''), 3000);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setSaveError('');
    setSaveSuccess('');

    if (passwordForm.newPassword.length < 6) {
      setSaveError('New password must be at least 6 characters long.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setSaveError('New passwords do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      await changePassword(passwordForm.currentPassword, passwordForm.newPassword);
      setSaveSuccess('Password updated successfully.');
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setShowPasswordForm(false);
    } catch (err) {
      setSaveError(err.message || 'Failed to update password.');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleDeleteAccount = async () => {
    const confirmed = window.confirm(
      'Are you sure you want to permanently delete your account and all associated tractors and bookings? This cannot be undone.'
    );
    if (!confirmed) return;

    setDeleting(true);
    setSaveError('');
    try {
      await deleteAccount();
      navigate('/');
    } catch (err) {
      setSaveError(err.message || 'Failed to delete account.');
      setDeleting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const renderEditableField = ({ label, field, value, Icon, type = 'text', readOnly = false }) => (
    <div style={{ padding: '1rem 0', borderBottom: '1px solid var(--border-color)' }} key={field}>
      {editingField === field ? (
        <div>
          <label className="form-label">{label}</label>
          <input
            type={type}
            value={tempValue}
            onChange={(e) => setTempValue(e.target.value)}
            className="input-field"
            autoFocus
            style={{ marginBottom: '0.75rem', maxWidth: '460px' }}
          />
          <div style={{ display: 'flex', gap: '0.6rem' }}>
            <button
              type="button"
              onClick={() => handleSave(field)}
              className="btn btn-primary btn-sm"
              disabled={saving}
            >
              <Save size={14} /> {saving ? t('common.saving') : t('common.save')}
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingField(null);
                setSaveError('');
              }}
              className="btn btn-secondary btn-sm"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      ) : (
        <div
          onClick={() => !readOnly && handleEditClick(field)}
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            cursor: readOnly ? 'default' : 'pointer'
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            {Icon && <Icon size={17} color="var(--text-muted)" />}
            <div>
              <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, letterSpacing: '0.04em' }}>
                {label}
              </p>
              <p style={{ fontSize: '0.95rem', fontWeight: 500, color: value ? 'var(--text-color)' : 'var(--text-muted)', marginTop: '0.1rem' }}>
                {value || t('common.notProvided')}
              </p>
            </div>
          </div>
          {!readOnly && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.82rem', fontWeight: 600, color: 'var(--primary-color)' }}>
              <Edit2 size={14} /> {t('common.edit')}
            </span>
          )}
        </div>
      )}
    </div>
  );

  return (
    <div style={{ maxWidth: '820px', margin: '0 auto' }}>
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">{t('settings.title')}</h1>
          <p className="page-subtitle">{t('settings.subtitle')}</p>
        </div>
        <Link to="/profile" className="btn btn-secondary btn-sm">
          {t('settings.viewProfile')}
        </Link>
      </div>

      <div className="pill-tabs" style={{ marginBottom: '1.5rem' }}>
        {[
          { id: 'personal', label: t('settings.tabPersonal'), Icon: User },
          { id: 'security', label: t('settings.tabSecurity'), Icon: Lock },
          { id: 'privacy', label: t('settings.tabPrivacy'), Icon: FileText }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => {
              setActiveTab(tab.id);
              setEditingField(null);
              setSaveSuccess('');
              setSaveError('');
            }}
            className={`pill-tab ${activeTab === tab.id ? 'active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.45rem' }}
          >
            <tab.Icon size={15} /> {tab.label}
          </button>
        ))}
      </div>

      {saveSuccess && (
        <div className="alert-banner alert-success">
          <div className="alert-banner-content">
            <CheckCircle size={17} />
            <span>{saveSuccess}</span>
          </div>
        </div>
      )}

      {saveError && (
        <div className="alert-banner alert-error">
          <div className="alert-banner-content">
            <AlertCircle size={17} />
            <span>{saveError}</span>
          </div>
        </div>
      )}

      {/* Language Selector Card (Always accessible in Settings) */}
      <div className="card" style={{ marginBottom: '1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem' }}>
        <div>
          <h2 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem' }}>
            <Globe size={17} color="var(--primary-color)" /> {t('settings.languageTitle')}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginTop: '0.15rem' }}>
            {t('settings.languageDesc')}
          </p>
        </div>
        <div className="pill-tabs">
          <button
            type="button"
            onClick={() => setLanguage('en')}
            className={`pill-tab ${lang === 'en' ? 'active' : ''}`}
          >
            English
          </button>
          <button
            type="button"
            onClick={() => setLanguage('ta')}
            className={`pill-tab ${lang === 'ta' ? 'active' : ''}`}
          >
            தமிழ் (Tamil)
          </button>
        </div>
      </div>

      {activeTab === 'personal' && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ marginBottom: '0.75rem' }}>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700 }}>{t('profile.contactInfo')}</h2>
          </div>

          {renderEditableField({ label: t('auth.fullName').replace(' *', ''), field: 'name', value: profile.name, Icon: User })}
          {renderEditableField({ label: t('auth.phone'), field: 'phone', value: profile.phone, Icon: Phone, type: 'tel' })}
          {renderEditableField({ label: t('auth.emailLabel'), field: 'email', value: profile.email, Icon: Mail, readOnly: true })}
          {renderEditableField({ label: t('profile.street'), field: 'address', value: profile.address, Icon: MapPin })}
          {renderEditableField({ label: t('profile.cityDistrict'), field: 'city', value: profile.city, Icon: MapPin })}
          {renderEditableField({ label: t('profile.state'), field: 'state', value: profile.state, Icon: MapPin })}
          {renderEditableField({ label: t('profile.pinCode'), field: 'zipCode', value: profile.zipCode, Icon: MapPin })}

          <div style={{ paddingTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            <Shield size={17} color="var(--text-muted)" />
            <div>
              <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600 }}>
                {t('auth.accountType')}
              </p>
              <span className="badge badge-primary" style={{ marginTop: '0.25rem' }}>
                {isOwner ? t('roles.owner') : t('roles.farmer')}
              </span>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'security' && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ paddingBottom: '1.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
              <Lock size={17} color="var(--primary-color)" /> {t('auth.passwordLabel')}
            </h2>

            {!showPasswordForm ? (
              <button type="button" onClick={() => setShowPasswordForm(true)} className="btn btn-primary" style={{ marginTop: '0.5rem' }}>
                Change Password
              </button>
            ) : (
              <form onSubmit={handlePasswordSubmit} style={{ maxWidth: '400px', marginTop: '1rem' }}>
                <div className="form-group">
                  <label className="form-label" htmlFor="cur-pw">Current Password</label>
                  <input
                    id="cur-pw"
                    type="password"
                    required
                    className="input-field"
                    value={passwordForm.currentPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, currentPassword: e.target.value })}
                    disabled={passwordLoading}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="new-pw">New Password</label>
                  <input
                    id="new-pw"
                    type="password"
                    required
                    minLength={6}
                    placeholder="At least 6 characters"
                    className="input-field"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                    disabled={passwordLoading}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label" htmlFor="conf-pw">Confirm New Password</label>
                  <input
                    id="conf-pw"
                    type="password"
                    required
                    className="input-field"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                    disabled={passwordLoading}
                  />
                </div>
                <div style={{ display: 'flex', gap: '0.65rem' }}>
                  <button type="submit" className="btn btn-primary" disabled={passwordLoading}>
                    {passwordLoading ? t('common.saving') : 'Update Password'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setShowPasswordForm(false);
                      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
                      setSaveError('');
                    }}
                    disabled={passwordLoading}
                  >
                    {t('common.cancel')}
                  </button>
                </div>
              </form>
            )}
          </div>

          <div>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '0.35rem' }}>{t('nav.signOut')}</h2>
            <button type="button" onClick={handleLogout} className="btn btn-secondary" style={{ marginTop: '0.5rem' }}>
              <LogOut size={15} /> {t('nav.signOut')}
            </button>
          </div>
        </div>
      )}

      {activeTab === 'privacy' && (
        <div className="card" style={{ padding: '1.5rem' }}>
          <div style={{ paddingBottom: '1.5rem', marginBottom: '1.5rem', borderBottom: '1px solid var(--border-color)' }}>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, marginBottom: '0.85rem' }}>Email Preferences</h2>
            {['Booking status updates', 'Rental reminders', 'Account security alerts'].map((item, i) => (
              <label
                key={i}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.65rem',
                  cursor: 'pointer',
                  marginBottom: '0.65rem',
                  fontSize: '0.9rem',
                  color: 'var(--text-secondary)'
                }}
              >
                <input type="checkbox" defaultChecked style={{ width: 16, height: 16, accentColor: 'var(--primary-color)' }} />
                <span>{item}</span>
              </label>
            ))}
          </div>

          <div>
            <h2 style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--danger-text)', marginBottom: '0.35rem' }}>
              Delete Account
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', marginBottom: '1rem' }}>
              Permanently remove your account along with all associated tractor listings and booking records.
            </p>
            <button type="button" onClick={handleDeleteAccount} disabled={deleting} className="btn btn-danger">
              {deleting ? 'Deleting Account...' : 'Delete My Account'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Settings;
