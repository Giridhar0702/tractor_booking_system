import { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { tractorsApi, bookingsApi } from '../services/api';
import {
  Search, MapPin, Zap, IndianRupee, Tractor, X, Calendar,
  Clock, FileText, Plus, CheckCircle, AlertCircle, Send
} from 'lucide-react';

const BrowseTractors = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [tractors, setTractors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filter states
  const [searchQuery, setSearchQuery] = useState(() => searchParams.get('search') || '');
  const [selectedCategory, setSelectedCategory] = useState(() => searchParams.get('category') || 'all');
  const [maxPrice, setMaxPrice] = useState('');
  const [minHp, setMinHp] = useState('');
  const [sortBy, setSortBy] = useState('newest');

  // Booking modal
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedTractor, setSelectedTractor] = useState(null);
  const [booking, setBooking] = useState({ date: '', duration: '4', notes: '' });
  const [bookingLoading, setBookingLoading] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState('');
  const [availabilityError, setAvailabilityError] = useState('');

  const isOwner = user?.role === 'OWNER';

  const fetchTractors = useCallback(async (forceRefresh = false) => {
    try {
      setLoading(true);
      setError('');
      const formattedTractors = await tractorsApi.list({}, { skipCache: forceRefresh });
      setTractors(formattedTractors);
    } catch (err) {
      console.error('Failed to fetch tractors:', err);
      setError(err.message || 'Failed to load tractors from backend.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTractors();
  }, [fetchTractors]);

  const filteredTractors = tractors
    .filter(tractor => {
      const q = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !q ||
        tractor.name?.toLowerCase().includes(q) ||
        tractor.location?.toLowerCase().includes(q) ||
        tractor.ownerName?.toLowerCase().includes(q);
      const matchesCategory = selectedCategory === 'all' || tractor.category === selectedCategory;
      const matchesPrice = !maxPrice || Number(tractor.pricePerHour) <= Number(maxPrice);
      const matchesHp = !minHp || Number(tractor.hp) >= Number(minHp);
      const isAvailable = tractor.available !== false;
      return matchesSearch && matchesCategory && matchesPrice && matchesHp && isAvailable;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'price-low':
          return (a.pricePerHour || 0) - (b.pricePerHour || 0);
        case 'price-high':
          return (b.pricePerHour || 0) - (a.pricePerHour || 0);
        case 'hp-high':
          return (b.hp || 0) - (a.hp || 0);
        case 'newest':
          return (b.createdAt || '').localeCompare(a.createdAt || '');
        default:
          return 0;
      }
    });

  const hasActiveFilters = Boolean(searchQuery || selectedCategory !== 'all' || maxPrice || minHp);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('all');
    setMaxPrice('');
    setMinHp('');
  };

  const openBookingModal = (tractor) => {
    if (!user) {
      navigate('/login?redirect=/tractors');
      return;
    }
    if (isOwner) {
      if (tractor.ownerId === user.uid) {
        navigate('/my-tractors');
      }
      return;
    }
    setSelectedTractor(tractor);
    setBooking({ date: '', duration: '4', notes: '' });
    setBookingSuccess('');
    setAvailabilityError('');
    setShowBookingModal(true);
  };

  const todayStr = new Date().toISOString().split('T')[0];
  const upcomingBookedDates = (selectedTractor?.bookedDates || [])
    .filter(d => d >= todayStr)
    .sort();

  const handleDateChange = (nextDate) => {
    setBooking(prev => ({ ...prev, date: nextDate }));
    if (selectedTractor?.bookedDates?.includes(nextDate)) {
      setAvailabilityError('This tractor is already reserved on that date. Please pick another date.');
    } else {
      setAvailabilityError('');
    }
  };

  const handleBookingSubmit = async () => {
    if (!booking.date) {
      setAvailabilityError('Please select a booking date.');
      return;
    }
    if (selectedTractor?.bookedDates?.includes(booking.date)) {
      setAvailabilityError('This tractor is already reserved on that date. Please choose a different date.');
      return;
    }
    if (!booking.duration || Number(booking.duration) <= 0) {
      setAvailabilityError('Please enter a valid duration in hours.');
      return;
    }

    setBookingLoading(true);
    setAvailabilityError('');
    try {
      const totalAmount = Number(booking.duration) * Number(selectedTractor.pricePerHour);

      await bookingsApi.create({
        tractorId: selectedTractor.id,
        renterId: user.uid,
        date: booking.date,
        duration: Number(booking.duration),
        totalAmount,
        notes: booking.notes.trim()
      });

      setTractors(prev =>
        prev.map(tr =>
          tr.id === selectedTractor.id
            ? { ...tr, bookedDates: [...(tr.bookedDates || []), booking.date] }
            : tr
        )
      );

      setBookingSuccess(`${booking.date} • ₹${totalAmount.toLocaleString()}`);
    } catch (err) {
      console.error('Booking failed:', err);
      setAvailabilityError(err.message || 'Failed to create booking. Please try again.');
    } finally {
      setBookingLoading(false);
    }
  };

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">{isOwner ? t('browse.ownerTitle') : t('browse.farmerTitle')}</h1>
          <p className="page-subtitle">{isOwner ? t('browse.ownerSub') : t('browse.farmerSub')}</p>
        </div>
        {isOwner && (
          <Link to="/add-tractor" className="btn btn-primary">
            <Plus size={16} /> {t('nav.addTractor')}
          </Link>
        )}
      </div>

      {/* Responsive Search & Filter Panel */}
      <div className="card" style={{ padding: '1.25rem', marginBottom: '1.5rem' }}>
        <div className="filter-grid">
          <div className="filter-search-span">
            <Search size={17} color="var(--text-muted)" style={{ position: 'absolute', left: '0.85rem', pointerEvents: 'none' }} />
            <input
              type="text"
              className="input-field"
              placeholder={t('browse.searchPlaceholder')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '2.35rem', paddingRight: searchQuery ? '2.2rem' : '0.85rem' }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                style={{
                  position: 'absolute',
                  right: '0.65rem',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--text-muted)',
                  display: 'flex'
                }}
              >
                <X size={16} />
              </button>
            )}
          </div>

          <input
            type="number"
            min="1"
            className="input-field"
            placeholder={t('browse.minHp')}
            value={minHp}
            onChange={(e) => setMinHp(e.target.value)}
          />

          <input
            type="number"
            min="1"
            className="input-field"
            placeholder={t('browse.maxRate')}
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="input-field"
            aria-label="Sort listings"
          >
            <option value="newest">{t('browse.sortNewest')}</option>
            <option value="price-low">{t('browse.sortLow')}</option>
            <option value="price-high">{t('browse.sortHigh')}</option>
            <option value="hp-high">{t('browse.sortHp')}</option>
          </select>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', paddingTop: '0.85rem', borderTop: '1px solid var(--border-color)' }}>
          <div className="pill-tabs">
            {['all', 'General', 'Heavy', 'Light', 'Specialized'].map(cat => (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`pill-tab ${selectedCategory === cat ? 'active' : ''}`}
              >
                {t(`categories.${cat}`) || cat}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
            {!loading && (
              <span style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                {t('browse.showing')} <strong style={{ color: 'var(--text-color)' }}>{filteredTractors.length}</strong>{' '}
                {filteredTractors.length === 1 ? t('browse.listing') : t('browse.listings')}
              </span>
            )}
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearAllFilters}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--primary-color)',
                  fontSize: '0.84rem',
                  fontWeight: 600,
                  cursor: 'pointer'
                }}
              >
                {t('browse.resetFilters')}
              </button>
            )}
          </div>
        </div>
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

      {!loading && !error && filteredTractors.length === 0 && (
        <div className="empty-box">
          <div className="empty-box-icon">
            <Tractor size={24} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.35rem' }}>
            {hasActiveFilters ? t('browse.noMatchTitle') : t('browse.noTractorsTitle')}
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            {hasActiveFilters ? t('browse.noMatchDesc') : t('browse.noTractorsDesc')}
          </p>
          {hasActiveFilters && (
            <button type="button" onClick={clearAllFilters} className="btn btn-secondary">
              {t('browse.clearFilters')}
            </button>
          )}
        </div>
      )}

      {!loading && filteredTractors.length > 0 && (
        <div className="cards-grid">
          {filteredTractors.map(tractor => {
            const isMyTractor = Boolean(user?.uid && tractor.ownerId === user.uid);
            return (
              <div
                key={tractor.id}
                className="card card-interactive"
                style={{
                  padding: 0,
                  overflow: 'hidden',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div>
                  <div
                    style={{
                      background: 'var(--primary-subtle)',
                      padding: '1.15rem 1.35rem',
                      borderBottom: '1px solid var(--border-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '0.75rem'
                    }}
                  >
                    <div>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-color)' }}>
                        {tractor.name}
                      </h3>
                      <p style={{ fontSize: '0.83rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        {t('common.owner')}: <strong style={{ color: 'var(--text-secondary)' }}>{tractor.ownerName}</strong>
                      </p>
                    </div>
                    <span className="badge badge-primary">{t(`categories.${tractor.category}`) || tractor.category}</span>
                  </div>

                  <div className="specs-grid" style={{ padding: '1.15rem 1.35rem' }}>
                    <div>
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '0.2rem' }}>
                        {t('common.power')}
                      </p>
                      <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-color)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <Zap size={14} color="var(--primary-color)" /> {tractor.hp} {t('common.hp')}
                      </p>
                    </div>

                    <div>
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '0.2rem' }}>
                        {t('common.rate')}
                      </p>
                      <p style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--primary-color)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                        <IndianRupee size={14} /> {tractor.pricePerHour}{t('common.perHour')}
                      </p>
                    </div>

                    <div>
                      <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 600, marginBottom: '0.2rem' }}>
                        {t('common.location')}
                      </p>
                      <p style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
                        <MapPin size={14} color="var(--text-muted)" /> {tractor.location}
                      </p>
                    </div>
                  </div>

                  {tractor.description && (
                    <div style={{ padding: '0 1.35rem 1rem' }}>
                      <p style={{ fontSize: '0.86rem', color: 'var(--text-muted)', lineHeight: 1.55 }}>
                        {tractor.description.length > 110 ? tractor.description.substring(0, 110) + '...' : tractor.description}
                      </p>
                    </div>
                  )}
                </div>

                <div
                  style={{
                    padding: '0.95rem 1.35rem',
                    borderTop: '1px solid var(--border-color)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center'
                  }}
                >
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary-color)', display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--primary-color)' }} />
                    {t('status.available')}
                  </span>

                  {!user ? (
                    <button type="button" onClick={() => openBookingModal(tractor)} className="btn btn-primary btn-sm">
                      {t('browse.signInToBook')}
                    </button>
                  ) : isMyTractor ? (
                    <Link to="/my-tractors" className="btn btn-secondary btn-sm">
                      {t('browse.manageListing')}
                    </Link>
                  ) : isOwner ? (
                    <span className="badge badge-neutral">{t('browse.farmerOnly')}</span>
                  ) : (
                    <button type="button" onClick={() => openBookingModal(tractor)} className="btn btn-primary btn-sm">
                      {t('browse.bookTractor')}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Booking Modal */}
      {showBookingModal && selectedTractor && (
        <div className="modal-overlay" onClick={() => !bookingLoading && setShowBookingModal(false)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700 }}>{t('browse.modalTitle')}</h2>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginTop: '0.15rem' }}>
                  {selectedTractor.name} • {t('common.owner')}: {selectedTractor.ownerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowBookingModal(false)}
                disabled={bookingLoading}
                className="icon-close-btn"
                aria-label="Close booking dialog"
              >
                <X size={17} />
              </button>
            </div>

            {bookingSuccess ? (
              <div style={{ textAlign: 'center', padding: '0.75rem 0' }}>
                <div
                  style={{
                    width: 52,
                    height: 52,
                    borderRadius: '50%',
                    background: 'var(--primary-subtle)',
                    color: 'var(--primary-color)',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    margin: '0 auto 1rem'
                  }}
                >
                  <CheckCircle size={28} />
                </div>
                <h3 style={{ fontSize: '1.12rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                  {t('browse.bookingSentTitle')}
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.4rem' }}>
                  {bookingSuccess}
                </p>
                <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBookingModal(false);
                      navigate('/my-bookings');
                    }}
                    className="btn btn-primary"
                  >
                    {t('browse.viewMyBookings')}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowBookingModal(false);
                      setBookingSuccess('');
                    }}
                    className="btn btn-secondary"
                  >
                    {t('browse.continueBrowsing')}
                  </button>
                </div>
              </div>
            ) : (
              <>
                <div
                  style={{
                    background: 'var(--bg-color)',
                    border: '1px solid var(--border-color)',
                    borderRadius: 'var(--radius)',
                    padding: '0.9rem 1rem',
                    marginBottom: '1.1rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    gap: '0.75rem',
                    flexWrap: 'wrap'
                  }}
                >
                  <div>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('common.rate')}</p>
                    <p style={{ fontWeight: 700, color: 'var(--primary-color)' }}>₹{selectedTractor.pricePerHour}{t('common.perHour')}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('common.power')}</p>
                    <p style={{ fontWeight: 700 }}>{selectedTractor.hp} {t('common.hp')}</p>
                  </div>
                  <div>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontWeight: 600 }}>{t('common.location')}</p>
                    <p style={{ fontWeight: 700 }}>{selectedTractor.location}</p>
                  </div>
                </div>

                {upcomingBookedDates.length > 0 && (
                  <div className="alert-banner alert-warning" style={{ marginBottom: '1rem', padding: '0.65rem 0.9rem' }}>
                    <div className="alert-banner-content">
                      <Calendar size={15} />
                      <span>
                        <strong>{t('browse.reservedDates')}</strong> {upcomingBookedDates.join(', ')}
                      </span>
                    </div>
                  </div>
                )}

                <div className="form-grid-2">
                  <div className="form-group">
                    <label className="form-label" htmlFor="book-date">
                      <Calendar size={14} /> {t('browse.bookingDate')}
                    </label>
                    <input
                      id="book-date"
                      type="date"
                      value={booking.date}
                      onChange={(e) => handleDateChange(e.target.value)}
                      className="input-field"
                      min={todayStr}
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="book-hours">
                      <Clock size={14} /> {t('browse.durationHours')}
                    </label>
                    <input
                      id="book-hours"
                      type="number"
                      value={booking.duration}
                      onChange={(e) => {
                        setBooking({ ...booking, duration: e.target.value });
                        setAvailabilityError('');
                      }}
                      placeholder="4"
                      className="input-field"
                      min="1"
                      max="24"
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="book-notes">
                    <FileText size={14} /> {t('browse.workNotes')}
                  </label>
                  <textarea
                    id="book-notes"
                    value={booking.notes}
                    onChange={(e) => setBooking({ ...booking, notes: e.target.value })}
                    placeholder={t('browse.notesPlaceholder')}
                    className="input-field"
                    rows="2"
                    style={{ resize: 'vertical' }}
                  />
                </div>

                {availabilityError && (
                  <div className="alert-banner alert-error" style={{ padding: '0.65rem 0.9rem' }}>
                    <div className="alert-banner-content">
                      <AlertCircle size={15} />
                      <span>{availabilityError}</span>
                    </div>
                  </div>
                )}

                {Number(booking.duration) > 0 && (
                  <div
                    style={{
                      background: 'var(--primary-subtle)',
                      border: '1px solid var(--primary-border)',
                      borderRadius: 'var(--radius)',
                      padding: '0.9rem 1rem',
                      marginBottom: '1.15rem',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem'
                    }}
                  >
                    <span style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                      {t('browse.estimatedTotal')} ({booking.duration} × ₹{selectedTractor.pricePerHour})
                    </span>
                    <span style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--primary-color)' }}>
                      ₹{(Number(booking.duration) * Number(selectedTractor.pricePerHour)).toLocaleString()}
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleBookingSubmit}
                  className="btn btn-primary"
                  style={{ width: '100%', padding: '0.75rem' }}
                  disabled={bookingLoading}
                >
                  <Send size={15} /> {bookingLoading ? t('browse.sending') : t('browse.sendRequest')}
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default BrowseTractors;
