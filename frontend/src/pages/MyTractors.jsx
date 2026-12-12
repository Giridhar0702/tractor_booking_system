import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNavigate, Link } from 'react-router-dom';
import { tractorsApi } from '../services/api';
import {
  Edit2, Trash2, Plus, Tractor, MapPin, Zap, IndianRupee,
  ToggleLeft, ToggleRight, X, Save, AlertCircle
} from 'lucide-react';

const MyTractors = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [tractors, setTractors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editingTractor, setEditingTractor] = useState(null);
  const [editForm, setEditForm] = useState({
    brand: '',
    hp: '',
    pricePerHour: '',
    location: '',
    category: 'General',
    description: ''
  });
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  const fetchTractors = useCallback(async (forceRefresh = false) => {
    if (!user?.uid) return;
    try {
      setLoading(true);
      setError('');
      const myTractors = await tractorsApi.list({ ownerId: user.uid }, { skipCache: forceRefresh });
      setTractors(myTractors);
    } catch (err) {
      console.error('Failed to fetch tractors:', err);
      setError(err.message || 'Failed to load your tractors. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    fetchTractors();
  }, [fetchTractors]);

  const handleDelete = async (tractorId) => {
    if (window.confirm('Are you sure you want to delete this tractor? Associated bookings will also be removed.')) {
      try {
        await tractorsApi.remove(tractorId);
        setTractors(prev => prev.filter(tr => tr.id !== tractorId));
      } catch (err) {
        console.error('Failed to delete tractor:', err);
        setError(err.message || 'Failed to delete tractor.');
      }
    }
  };

  const toggleAvailability = async (tractorId, currentStatus) => {
    try {
      const updated = await tractorsApi.update(tractorId, { available: !currentStatus });
      setTractors(prev => prev.map(tr => (tr.id === tractorId ? updated : tr)));
    } catch (err) {
      console.error('Failed to update availability:', err);
      setError(err.message || 'Failed to update tractor availability.');
    }
  };

  const openEditModal = (tractor) => {
    setEditingTractor(tractor);
    setEditForm({
      brand: tractor.name || tractor.brand || '',
      hp: String(tractor.hp || ''),
      pricePerHour: String(tractor.pricePerHour || ''),
      location: tractor.location || '',
      category: tractor.category || 'General',
      description: tractor.description || ''
    });
    setEditError('');
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    if (!editingTractor) return;

    if (!editForm.brand.trim()) {
      setEditError('Tractor name is required.');
      return;
    }
    if (!editForm.hp || Number(editForm.hp) <= 0) {
      setEditError('Valid horsepower is required.');
      return;
    }
    if (!editForm.pricePerHour || Number(editForm.pricePerHour) <= 0) {
      setEditError('Valid hourly rate is required.');
      return;
    }
    if (!editForm.location.trim()) {
      setEditError('Location is required.');
      return;
    }

    setEditSaving(true);
    setEditError('');
    try {
      const updated = await tractorsApi.update(editingTractor.id, {
        brand: editForm.brand.trim(),
        hp: Number(editForm.hp),
        pricePerHour: Number(editForm.pricePerHour),
        location: editForm.location.trim(),
        category: editForm.category,
        description: editForm.description.trim()
      });
      setTractors(prev => prev.map(tr => (tr.id === updated.id ? updated : tr)));
      setEditingTractor(null);
    } catch (err) {
      setEditError(err.message || 'Failed to save changes.');
    } finally {
      setEditSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="empty-box" style={{ maxWidth: '440px', margin: '2rem auto' }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{t('auth.signInSub')}</p>
        <Link to="/login?redirect=/my-tractors" className="btn btn-primary">{t('nav.signIn')}</Link>
      </div>
    );
  }

  if (user.role !== 'OWNER') {
    return (
      <div className="empty-box" style={{ maxWidth: '460px', margin: '2rem auto' }}>
        <div className="empty-box-icon">
          <Tractor size={24} />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.4rem' }}>{t('roles.owner')}</h2>
        <button type="button" onClick={() => navigate('/dashboard')} className="btn btn-primary" style={{ marginTop: '0.75rem' }}>
          {t('nav.dashboard')}
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">{t('myTractors.title')}</h1>
          <p className="page-subtitle">{t('myTractors.subtitle')}</p>
        </div>
        <Link to="/add-tractor" className="btn btn-primary">
          <Plus size={16} /> {t('myTractors.addNew')}
        </Link>
      </div>

      {error && (
        <div className="alert-banner alert-error">
          <div className="alert-banner-content">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => fetchTractors(true)} className="btn btn-secondary btn-sm">
            {t('common.retry')}
          </button>
        </div>
      )}

      {loading && (
        <div className="empty-box">
          <p style={{ color: 'var(--text-muted)' }}>{t('common.loading')}</p>
        </div>
      )}

      {!loading && tractors.length === 0 && (
        <div className="empty-box">
          <div className="empty-box-icon">
            <Tractor size={24} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.35rem' }}>{t('myTractors.noTractorsTitle')}</h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            {t('myTractors.noTractorsDesc')}
          </p>
          <Link to="/add-tractor" className="btn btn-primary">
            <Plus size={16} /> {t('myTractors.addFirst')}
          </Link>
        </div>
      )}

      {!loading && tractors.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {tractors.map(tractor => (
            <div
              key={tractor.id}
              className="card card-interactive"
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '1.25rem',
                flexWrap: 'wrap',
                opacity: tractor.available ? 1 : 0.78
              }}
            >
              <div style={{ flex: 1, minWidth: '240px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '0.65rem', flexWrap: 'wrap' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-color)' }}>{tractor.name}</h3>
                  <span className={`badge ${tractor.available ? 'badge-approved' : 'badge-neutral'}`}>
                    {tractor.available ? t('status.available') : t('status.unavailable')}
                  </span>
                  <span className="badge badge-neutral">{t(`categories.${tractor.category}`) || tractor.category}</span>
                  {tractor.bookingCount > 0 && (
                    <Link to="/booking-requests" className="badge badge-primary">
                      {tractor.bookingCount} {t('myTractors.activeBookings')}
                    </Link>
                  )}
                </div>

                <div style={{ display: 'flex', gap: '1.35rem', flexWrap: 'wrap' }}>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 600 }}>
                    <Zap size={14} color="var(--primary-color)" /> {tractor.hp} {t('common.hp')}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: 'var(--primary-color)', fontSize: '0.9rem', fontWeight: 700 }}>
                    <IndianRupee size={14} /> {tractor.pricePerHour}{t('common.perHour')}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    <MapPin size={14} color="var(--text-muted)" /> {tractor.location}
                  </span>
                </div>

                {tractor.description && (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginTop: '0.55rem' }}>
                    {tractor.description}
                  </p>
                )}
              </div>

              <div style={{ display: 'flex', gap: '0.55rem', alignItems: 'center', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  onClick={() => toggleAvailability(tractor.id, tractor.available)}
                  className="btn btn-secondary btn-sm"
                >
                  {tractor.available ? (
                    <>
                      <ToggleRight size={17} color="var(--primary-color)" /> {t('status.available')}
                    </>
                  ) : (
                    <>
                      <ToggleLeft size={17} color="var(--text-muted)" /> {t('status.paused')}
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => openEditModal(tractor)}
                  className="btn btn-outline-primary btn-sm"
                >
                  <Edit2 size={14} /> {t('common.edit')}
                </button>

                <button
                  type="button"
                  onClick={() => handleDelete(tractor.id)}
                  className="btn btn-danger btn-sm"
                >
                  <Trash2 size={14} /> {t('common.delete')}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editingTractor && (
        <div className="modal-overlay" onClick={() => !editSaving && setEditingTractor(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{t('myTractors.editTitle')}</h2>
              <button
                type="button"
                onClick={() => setEditingTractor(null)}
                disabled={editSaving}
                className="icon-close-btn"
                aria-label="Close modal"
              >
                <X size={17} />
              </button>
            </div>

            {editError && (
              <div className="alert-banner alert-error" style={{ padding: '0.65rem 0.9rem' }}>
                <div className="alert-banner-content">
                  <AlertCircle size={15} />
                  <span>{editError}</span>
                </div>
              </div>
            )}

            <form onSubmit={handleEditSubmit}>
              <div className="form-group">
                <label className="form-label">{t('addTractor.brandLabel')}</label>
                <input
                  type="text"
                  className="input-field"
                  value={editForm.brand}
                  onChange={(e) => setEditForm({ ...editForm, brand: e.target.value })}
                  disabled={editSaving}
                />
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">{t('addTractor.hpLabel')}</label>
                  <input
                    type="number"
                    min="1"
                    className="input-field"
                    value={editForm.hp}
                    onChange={(e) => setEditForm({ ...editForm, hp: e.target.value })}
                    disabled={editSaving}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">{t('addTractor.rateLabel')}</label>
                  <input
                    type="number"
                    min="1"
                    className="input-field"
                    value={editForm.pricePerHour}
                    onChange={(e) => setEditForm({ ...editForm, pricePerHour: e.target.value })}
                    disabled={editSaving}
                  />
                </div>
              </div>

              <div className="form-grid-2">
                <div className="form-group">
                  <label className="form-label">{t('addTractor.locationLabel')}</label>
                  <input
                    type="text"
                    className="input-field"
                    value={editForm.location}
                    onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                    disabled={editSaving}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">{t('addTractor.categoryLabel')}</label>
                  <select
                    className="input-field"
                    value={editForm.category}
                    onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                    disabled={editSaving}
                  >
                    <option value="General">{t('categories.General')}</option>
                    <option value="Heavy">{t('categories.Heavy')}</option>
                    <option value="Light">{t('categories.Light')}</option>
                    <option value="Specialized">{t('categories.Specialized')}</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label">{t('addTractor.detailsLabel')}</label>
                <textarea
                  rows="3"
                  className="input-field"
                  style={{ resize: 'vertical' }}
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  disabled={editSaving}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', marginTop: '1.25rem', paddingTop: '1rem', borderTop: '1px solid var(--border-color)' }}>
                <button type="button" className="btn btn-secondary" onClick={() => setEditingTractor(null)} disabled={editSaving}>
                  {t('common.cancel')}
                </button>
                <button type="submit" className="btn btn-primary" disabled={editSaving}>
                  <Save size={15} /> {editSaving ? t('common.saving') : t('common.saveChanges')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyTractors;
