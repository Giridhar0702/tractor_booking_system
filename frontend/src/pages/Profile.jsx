import { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import {
  User, Mail, Phone, MapPin, Calendar, Shield, Tractor, BookOpen,
  Clock, CheckCircle, IndianRupee, Edit2, Save, X, Settings, AlertCircle, Plus
} from 'lucide-react';

const Profile = () => {
  const { user, refreshUser, updateUserProfile } = useAuth();
  const { t, lang } = useLanguage();
  const navigate = useNavigate();

  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    address: '',
    city: '',
    state: '',
    zipCode: ''
  });

  const syncFormFromUser = useCallback((u) => {
    if (!u) return;
    setFormData({
      name: u.name || '',
      phone: u.phone || '',
      address: u.address || '',
      city: u.city || '',
      state: u.state || '',
      zipCode: u.zipCode || ''
    });
  }, []);

  const currentUid = user?.uid;

  useEffect(() => {
    if (!currentUid) {
      setLoading(false);
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        setError('');
        const fresh = await refreshUser();
        if (!cancelled && fresh) {
          syncFormFromUser(fresh);
          setSummary(fresh.summary || null);
        }
      } catch (err) {
        if (!cancelled) {
          console.error('Failed to load profile:', err);
          setError(err.message || 'Could not refresh profile from server.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [currentUid, refreshUser, syncFormFromUser]);

  if (!user) {
    return (
      <div className="empty-box" style={{ maxWidth: '440px', margin: '2rem auto' }}>
        <div className="empty-box-icon">
          <User size={24} />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.4rem' }}>{t('nav.myProfile')}</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem', fontSize: '0.9rem' }}>
          {t('auth.signInSub')}
        </p>
        <Link to="/login?redirect=/profile" className="btn btn-primary">{t('nav.signIn')}</Link>
      </div>
    );
  }

  const isOwner = user.role === 'OWNER';

  const completionFields = [
    { key: 'name', label: t('auth.fullName').replace(' *', ''), filled: Boolean(user.name) },
    { key: 'email', label: t('auth.emailLabel'), filled: Boolean(user.email) },
    { key: 'phone', label: t('auth.phone'), filled: Boolean(user.phone) },
    { key: 'address', label: t('profile.street'), filled: Boolean(user.address) },
    { key: 'city', label: t('profile.cityDistrict'), filled: Boolean(user.city) },
    { key: 'state', label: t('profile.state'), filled: Boolean(user.state) }
  ];
  const filledCount = completionFields.filter(f => f.filled).length;
  const completionPercent = Math.round((filledCount / completionFields.length) * 100);
  const missingLabels = completionFields.filter(f => !f.filled).map(f => f.label);

  const memberSince = user.createdAt
    ? new Date(user.createdAt).toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
        year: 'numeric',
        month: 'long',
        day: 'numeric'
      })
    : t('profile.activeAccount');

  const startEditing = () => {
    syncFormFromUser(user);
    setError('');
    setSuccess('');
    setIsEditing(true);
  };

  const cancelEditing = () => {
    syncFormFromUser(user);
    setError('');
    setIsEditing(false);
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.name.trim()) {
      setError('Full name is required.');
      return;
    }

    if (formData.phone.trim() && !/^[+\d][\d\s-]{7,15}$/.test(formData.phone.trim())) {
      setError('Please enter a valid phone number (e.g., +91 9876543210).');
      return;
    }

    setSaving(true);
    try {
      await updateUserProfile({
        name: formData.name.trim(),
        phone: formData.phone.trim(),
        address: formData.address.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        zipCode: formData.zipCode.trim()
      });
      setSuccess('Profile saved successfully.');
      setIsEditing(false);
      setTimeout(() => setSuccess(''), 3500);
    } catch (err) {
      setError(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">{t('profile.title')}</h1>
          <p className="page-subtitle">{t('profile.subtitle')}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
          {!isEditing && (
            <button type="button" onClick={startEditing} className="btn btn-primary">
              <Edit2 size={15} /> {t('profile.editProfile')}
            </button>
          )}
          <Link to="/settings" className="btn btn-secondary">
            <Settings size={15} /> {t('profile.securitySettings')}
          </Link>
        </div>
      </div>

      {success && (
        <div className="alert-banner alert-success">
          <div className="alert-banner-content">
            <CheckCircle size={17} />
            <span>{success}</span>
          </div>
        </div>
      )}

      {error && (
        <div className="alert-banner alert-error">
          <div className="alert-banner-content">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: '1.5rem' }}>
        <div style={{ padding: '1.5rem', display: 'flex', alignItems: 'center', gap: '1.25rem', flexWrap: 'wrap' }}>
          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: '50%',
              background: 'var(--primary-color)',
              color: '#ffffff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.65rem',
              fontWeight: 700,
              flexShrink: 0
            }}
          >
            {user.name?.[0]?.toUpperCase() || 'U'}
          </div>
          <div style={{ flex: 1, minWidth: '210px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              <h2 style={{ fontSize: '1.35rem', fontWeight: 700, color: 'var(--text-color)' }}>{user.name}</h2>
              <span className="badge badge-primary">
                <Shield size={12} />
                {isOwner ? t('roles.owner') : t('roles.farmer')}
              </span>
            </div>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.9rem', marginTop: '0.2rem' }}>{user.email}</p>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.15rem' }}>
              {t('profile.memberSince')} {memberSince}
            </p>
          </div>
        </div>

        <div
          style={{
            padding: '1rem 1.5rem',
            background: completionPercent === 100 ? 'var(--primary-subtle)' : 'var(--bg-color)',
            borderTop: '1px solid var(--border-color)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '1rem'
          }}
        >
          <div style={{ flex: '1 1 280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.4rem' }}>
              <CheckCircle size={15} color="var(--primary-color)" />
              <span style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-color)' }}>
                {t('profile.completion')} {completionPercent}%
              </span>
            </div>
            <div style={{ width: '100%', maxWidth: '400px', height: '6px', background: 'var(--border-color)', borderRadius: '999px', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${completionPercent}%`,
                  height: '100%',
                  background: 'var(--primary-color)',
                  transition: 'width 0.3s ease'
                }}
              />
            </div>
            {missingLabels.length > 0 && (
              <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
                {t('profile.remaining')} <strong style={{ color: 'var(--text-secondary)' }}>{missingLabels.join(', ')}</strong>
              </p>
            )}
          </div>

          {completionPercent < 100 && !isEditing && (
            <button type="button" onClick={startEditing} className="btn btn-outline-primary btn-sm">
              {t('profile.completeDetails')}
            </button>
          )}
        </div>
      </div>

      <div className="stats-grid">
        {isOwner ? (
          <>
            <MetricTile
              icon={<Tractor size={20} />}
              label={t('dashboard.listedTractors')}
              value={loading && !summary ? '...' : `${summary?.totalTractors ?? 0}`}
              onClick={() => navigate('/my-tractors')}
            />
            <MetricTile
              icon={<Clock size={20} />}
              label={t('dashboard.pendingRequests')}
              value={loading && !summary ? '...' : `${summary?.pendingRequests ?? 0}`}
              onClick={() => navigate('/booking-requests')}
            />
            <MetricTile
              icon={<CheckCircle size={20} />}
              label={t('dashboard.confirmedRentals')}
              value={loading && !summary ? '...' : `${(summary?.approvedBookings ?? 0) + (summary?.completedBookings ?? 0)}`}
              onClick={() => navigate('/booking-requests')}
            />
            <MetricTile
              icon={<IndianRupee size={20} />}
              label={t('dashboard.totalEarnings')}
              value={loading && !summary ? '...' : `₹${Number(summary?.totalEarnings ?? 0).toLocaleString()}`}
            />
          </>
        ) : (
          <>
            <MetricTile
              icon={<BookOpen size={20} />}
              label={t('dashboard.totalBookings')}
              value={loading && !summary ? '...' : `${summary?.totalBookings ?? 0}`}
              onClick={() => navigate('/my-bookings')}
            />
            <MetricTile
              icon={<Clock size={20} />}
              label={t('dashboard.pendingApproval')}
              value={loading && !summary ? '...' : `${summary?.pendingBookings ?? 0}`}
              onClick={() => navigate('/my-bookings')}
            />
            <MetricTile
              icon={<CheckCircle size={20} />}
              label={t('dashboard.confirmedRentals')}
              value={loading && !summary ? '...' : `${(summary?.approvedBookings ?? 0) + (summary?.completedBookings ?? 0)}`}
              onClick={() => navigate('/my-bookings')}
            />
            <MetricTile
              icon={<IndianRupee size={20} />}
              label={t('dashboard.totalSpend')}
              value={loading && !summary ? '...' : `₹${Number(summary?.totalSpent ?? 0).toLocaleString()}`}
            />
          </>
        )}
      </div>

      {isEditing ? (
        <div className="card" style={{ padding: '1.5rem' }}>
          <div className="modal-header">
            <div>
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{t('profile.editTitle')}</h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginTop: '0.2rem' }}>
                {t('profile.editSub')}
              </p>
            </div>
            <button type="button" onClick={cancelEditing} className="icon-close-btn" aria-label="Close editor">
              <X size={17} />
            </button>
          </div>

          <form onSubmit={handleSaveProfile}>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="prof-name">{t('auth.fullName')}</label>
                <input
                  id="prof-name"
                  type="text"
                  required
                  className="input-field"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-phone">{t('auth.phone')}</label>
                <input
                  id="prof-phone"
                  type="tel"
                  placeholder="+91 9876543210"
                  className="input-field"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  disabled={saving}
                />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="prof-address">{t('profile.street')}</label>
              <input
                id="prof-address"
                type="text"
                className="input-field"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                disabled={saving}
              />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label" htmlFor="prof-city">{t('profile.cityDistrict')}</label>
                <input
                  id="prof-city"
                  type="text"
                  className="input-field"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  disabled={saving}
                />
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="prof-state">{t('profile.state')}</label>
                <input
                  id="prof-state"
                  type="text"
                  className="input-field"
                  value={formData.state}
                  onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                  disabled={saving}
                />
              </div>
            </div>

            <div className="form-group" style={{ maxWidth: '240px' }}>
              <label className="form-label" htmlFor="prof-zip">{t('profile.pinCode')}</label>
              <input
                id="prof-zip"
                type="text"
                className="input-field"
                value={formData.zipCode}
                onChange={(e) => setFormData({ ...formData, zipCode: e.target.value })}
                disabled={saving}
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem', paddingTop: '1.15rem', borderTop: '1px solid var(--border-color)' }}>
              <button type="button" onClick={cancelEditing} className="btn btn-secondary" disabled={saving}>
                {t('common.cancel')}
              </button>
              <button type="submit" className="btn btn-primary" disabled={saving}>
                <Save size={15} /> {saving ? t('common.saving') : t('common.saveChanges')}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="cards-grid">
          <div className="card">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-color)', marginBottom: '1rem' }}>
              <Mail size={17} color="var(--primary-color)" /> {t('profile.contactInfo')}
            </h3>
            <DetailRow label={t('auth.fullName').replace(' *', '')} value={user.name} icon={<User size={14} color="var(--text-muted)" />} missingText={t('common.notProvided')} addLabel={t('common.add')} />
            <DetailRow label={t('auth.emailLabel')} value={user.email} icon={<Mail size={14} color="var(--text-muted)" />} missingText={t('common.notProvided')} addLabel={t('common.add')} />
            <DetailRow label={t('auth.phone')} value={user.phone} icon={<Phone size={14} color="var(--text-muted)" />} missingAction={startEditing} missingText={t('common.notProvided')} addLabel={t('common.add')} isLast />
          </div>

          <div className="card">
            <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-color)', marginBottom: '1rem' }}>
              <MapPin size={17} color="var(--primary-color)" /> {isOwner ? t('profile.ownerAddress') : t('profile.farmerAddress')}
            </h3>
            <DetailRow label={t('profile.street')} value={user.address} missingAction={startEditing} missingText={t('common.notProvided')} addLabel={t('common.add')} />
            <DetailRow label={t('profile.cityDistrict')} value={user.city} missingAction={startEditing} missingText={t('common.notProvided')} addLabel={t('common.add')} />
            <DetailRow label={t('profile.state')} value={user.state} missingAction={startEditing} missingText={t('common.notProvided')} addLabel={t('common.add')} />
            <DetailRow label={t('profile.pinCode')} value={user.zipCode} missingAction={startEditing} missingText={t('common.notProvided')} addLabel={t('common.add')} isLast />
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
            <div>
              <h3 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.98rem', fontWeight: 700, color: 'var(--text-color)', marginBottom: '1rem' }}>
                <Calendar size={17} color="var(--primary-color)" /> {t('profile.accountSummary')}
              </h3>
              <DetailRow label={t('auth.accountType')} value={isOwner ? t('roles.owner') : t('roles.farmerRenter')} missingText={t('common.notProvided')} />
              <DetailRow label={t('profile.memberSince')} value={memberSince} missingText={t('common.notProvided')} />
              <div style={{ paddingTop: '0.65rem' }}>
                <span className="badge badge-primary">
                  <CheckCircle size={12} /> {t('profile.activeAccount')}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.6rem', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
              {isOwner ? (
                <>
                  <Link to="/add-tractor" className="btn btn-primary" style={{ width: '100%' }}>
                    <Plus size={16} /> {t('nav.addTractor')}
                  </Link>
                  <Link to="/booking-requests" className="btn btn-secondary" style={{ width: '100%' }}>
                    {t('nav.bookingRequests')}
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/tractors" className="btn btn-primary" style={{ width: '100%' }}>
                    <Tractor size={16} /> {t('nav.browseTractors')}
                  </Link>
                  <Link to="/my-bookings" className="btn btn-secondary" style={{ width: '100%' }}>
                    {t('nav.myBookings')}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const MetricTile = ({ icon, label, value, onClick }) => (
  <div className={`stat-tile ${onClick ? 'clickable' : ''}`} onClick={onClick}>
    <div className="stat-icon-box">{icon}</div>
    <div>
      <p className="stat-tile-label">{label}</p>
      <p className="stat-tile-value">{value}</p>
    </div>
  </div>
);

const DetailRow = ({ label, value, icon, missingAction, missingText, addLabel, isLast = false }) => (
  <div style={{ padding: '0.65rem 0', borderBottom: isLast ? 'none' : '1px solid var(--border-color)' }}>
    <span style={{ fontSize: '0.73rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '0.2rem' }}>
      {label}
    </span>
    {value ? (
      <span style={{ fontSize: '0.92rem', fontWeight: 500, color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '0.4rem', wordBreak: 'break-word' }}>
        {icon} {value}
      </span>
    ) : (
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: '0.88rem', color: 'var(--text-muted)' }}>{missingText}</span>
        {missingAction && (
          <button
            type="button"
            onClick={missingAction}
            style={{
              background: 'none',
              border: 'none',
              color: 'var(--primary-color)',
              fontSize: '0.8rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            {addLabel}
          </button>
        )}
      </div>
    )}
  </div>
);

export default Profile;
