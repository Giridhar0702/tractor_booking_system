import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { tractorsApi } from '../services/api';
import { Tractor, MapPin, Zap, IndianRupee, CheckCircle, AlertCircle, Plus } from 'lucide-react';

const AddTractor = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    name: '',
    hp: '',
    pricePerHour: '',
    location: '',
    description: '',
    category: 'General'
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.name.trim()) {
      setError('Tractor model/name is required.');
      return;
    }

    if (!formData.hp || Number(formData.hp) <= 0) {
      setError('Valid horsepower (HP) is required.');
      return;
    }

    if (!formData.pricePerHour || Number(formData.pricePerHour) <= 0) {
      setError('Valid hourly rental rate is required.');
      return;
    }

    if (!formData.location.trim()) {
      setError('Service location is required.');
      return;
    }

    setLoading(true);
    try {
      await tractorsApi.create({
        brand: formData.name.trim(),
        hp: Number(formData.hp),
        pricePerHour: Number(formData.pricePerHour),
        location: formData.location.trim(),
        description: formData.description.trim(),
        category: formData.category,
        ownerId: user.uid
      });

      setSuccess('Tractor listed successfully.');
      setFormData({
        name: '',
        hp: '',
        pricePerHour: '',
        location: '',
        description: '',
        category: 'General'
      });

      setTimeout(() => {
        navigate('/my-tractors');
      }, 900);
    } catch (err) {
      console.error('Failed to add tractor:', err);
      setError(err.message || 'Failed to add tractor. Make sure the backend server is running.');
    } finally {
      setLoading(false);
    }
  };

  if (!user) {
    return (
      <div className="empty-box" style={{ maxWidth: '440px', margin: '2rem auto' }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{t('auth.signInSub')}</p>
        <Link to="/login?redirect=/add-tractor" className="btn btn-primary">{t('nav.signIn')}</Link>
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
    <div style={{ maxWidth: '680px', margin: '0 auto' }}>
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">{t('addTractor.title')}</h1>
          <p className="page-subtitle">{t('addTractor.subtitle')}</p>
        </div>
        <Link to="/my-tractors" className="btn btn-secondary btn-sm">
          {t('nav.myTractors')}
        </Link>
      </div>

      {error && (
        <div className="alert-banner alert-error">
          <div className="alert-banner-content">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
        </div>
      )}

      {success && (
        <div className="alert-banner alert-success">
          <div className="alert-banner-content">
            <CheckCircle size={17} />
            <span>{success}</span>
          </div>
        </div>
      )}

      <div className="card" style={{ padding: '1.75rem' }}>
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="name" className="form-label">
              <Tractor size={15} color="var(--primary-color)" /> {t('addTractor.brandLabel')}
            </label>
            <input
              type="text"
              id="name"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder={t('addTractor.brandPlaceholder')}
              className="input-field"
              disabled={loading}
            />
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="hp" className="form-label">
                <Zap size={15} color="var(--primary-color)" /> {t('addTractor.hpLabel')}
              </label>
              <input
                type="number"
                id="hp"
                name="hp"
                value={formData.hp}
                onChange={handleChange}
                placeholder="50"
                className="input-field"
                disabled={loading}
                min="1"
              />
            </div>

            <div className="form-group">
              <label htmlFor="pricePerHour" className="form-label">
                <IndianRupee size={15} color="var(--primary-color)" /> {t('addTractor.rateLabel')}
              </label>
              <input
                type="number"
                id="pricePerHour"
                name="pricePerHour"
                value={formData.pricePerHour}
                onChange={handleChange}
                placeholder="550"
                className="input-field"
                disabled={loading}
                min="1"
              />
            </div>
          </div>

          <div className="form-grid-2">
            <div className="form-group">
              <label htmlFor="location" className="form-label">
                <MapPin size={15} color="var(--primary-color)" /> {t('addTractor.locationLabel')}
              </label>
              <input
                type="text"
                id="location"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder={t('addTractor.locationPlaceholder')}
                className="input-field"
                disabled={loading}
              />
            </div>

            <div className="form-group">
              <label htmlFor="category" className="form-label">{t('addTractor.categoryLabel')}</label>
              <select
                id="category"
                name="category"
                value={formData.category}
                onChange={handleChange}
                className="input-field"
                disabled={loading}
              >
                <option value="General">{t('categories.General')}</option>
                <option value="Heavy">{t('categories.Heavy')}</option>
                <option value="Light">{t('categories.Light')}</option>
                <option value="Specialized">{t('categories.Specialized')}</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label htmlFor="description" className="form-label">{t('addTractor.detailsLabel')}</label>
            <textarea
              id="description"
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder={t('addTractor.detailsPlaceholder')}
              className="input-field"
              disabled={loading}
              rows="3"
              style={{ resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1.25rem', paddingTop: '1.15rem', borderTop: '1px solid var(--border-color)' }}>
            <Link to="/my-tractors" className="btn btn-secondary">
              {t('common.cancel')}
            </Link>
            <button type="submit" className="btn btn-primary" disabled={loading}>
              <Plus size={16} /> {loading ? t('addTractor.publishing') : t('addTractor.publishBtn')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddTractor;
