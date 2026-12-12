import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../services/api';
import {
  Clock, Check, X, Tractor, Calendar, MapPin, IndianRupee,
  Phone, Mail, FileText, RefreshCw, Printer, AlertCircle, Plus
} from 'lucide-react';

const MyBookings = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState([]);
  const [error, setError] = useState('');
  const [filter, setFilter] = useState('all');
  const [receiptBooking, setReceiptBooking] = useState(null);

  const fetchBookings = useCallback(async (forceRefresh = false) => {
    if (!user?.uid) return;
    try {
      setLoading(true);
      setError('');
      const bookingList = await bookingsApi.list({ renterId: user.uid }, { skipCache: forceRefresh });
      setBookings(bookingList);
    } catch (err) {
      console.error('Failed to fetch bookings:', err);
      setError(err.message || 'Failed to load bookings.');
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  const handleCancel = async (bookingId) => {
    if (!window.confirm('Are you sure you want to cancel this booking request?')) return;
    try {
      const updated = await bookingsApi.updateStatus(bookingId, 'CANCELLED');
      setBookings(prev => prev.map(b => (b.id === bookingId ? updated : b)));
    } catch (err) {
      console.error('Failed to cancel:', err);
      setError(err.message || 'Failed to cancel booking.');
    }
  };

  if (!user) {
    return (
      <div className="empty-box" style={{ maxWidth: '440px', margin: '2rem auto' }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{t('auth.signInSub')}</p>
        <Link to="/login?redirect=/my-bookings" className="btn btn-primary">{t('nav.signIn')}</Link>
      </div>
    );
  }

  if (user.role === 'OWNER') {
    return (
      <div className="empty-box" style={{ maxWidth: '460px', margin: '2rem auto' }}>
        <div className="empty-box-icon">
          <Tractor size={24} />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.4rem' }}>{t('roles.owner')}</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          {t('requests.subtitle')}
        </p>
        <Link to="/booking-requests" className="btn btn-primary">{t('nav.bookingRequests')}</Link>
      </div>
    );
  }

  const filteredBookings = bookings.filter(b => {
    if (filter === 'all') return true;
    return b.status === filter;
  });

  const renderStatusBadge = (status) => {
    const map = {
      pending: { cls: 'badge-pending', label: t('status.pendingApproval'), Icon: Clock },
      approved: { cls: 'badge-approved', label: t('status.approved'), Icon: Check },
      completed: { cls: 'badge-completed', label: t('status.completed'), Icon: Check },
      rejected: { cls: 'badge-rejected', label: t('status.rejected'), Icon: X },
      cancelled: { cls: 'badge-cancelled', label: t('status.cancelled'), Icon: X }
    };
    const item = map[status] || map.pending;
    const StatusIcon = item.Icon;
    return (
      <span className={`badge ${item.cls}`}>
        <StatusIcon size={12} /> {item.label}
      </span>
    );
  };

  return (
    <div>
      <div className="page-header-bar">
        <div>
          <h1 className="page-title">{t('bookings.title')}</h1>
          <p className="page-subtitle">{t('bookings.subtitle')}</p>
        </div>
        <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={() => fetchBookings(true)}
            className="btn btn-secondary btn-sm"
            disabled={loading}
          >
            <RefreshCw size={14} /> {t('common.refresh')}
          </button>
          <Link to="/tractors" className="btn btn-primary btn-sm">
            <Plus size={15} /> {t('bookings.newBooking')}
          </Link>
        </div>
      </div>

      <div className="pill-tabs" style={{ marginBottom: '1.5rem' }}>
        {['all', 'pending', 'approved', 'completed', 'rejected', 'cancelled'].map(f => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            className={`pill-tab ${filter === f ? 'active' : ''}`}
          >
            {f === 'all'
              ? `${t('bookings.all')} (${bookings.length})`
              : `${t(`status.${f}`)} (${bookings.filter(b => b.status === f).length})`}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert-banner alert-error">
          <div className="alert-banner-content">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => fetchBookings(true)} className="btn btn-secondary btn-sm">
            {t('common.retry')}
          </button>
        </div>
      )}

      {loading && (
        <div className="empty-box">
          <p style={{ color: 'var(--text-muted)' }}>{t('common.loading')}</p>
        </div>
      )}

      {!loading && filteredBookings.length === 0 && (
        <div className="empty-box">
          <div className="empty-box-icon">
            <Calendar size={24} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.35rem' }}>
            {filter === 'all' ? t('bookings.noBookingsTitle') : t(`status.${filter}`)}
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            {filter === 'all' ? t('bookings.noBookingsDesc') : t('bookings.noFilteredDesc')}
          </p>
          {filter === 'all' && (
            <Link to="/tractors" className="btn btn-primary">
              <Tractor size={16} /> {t('nav.browseTractors')}
            </Link>
          )}
        </div>
      )}

      {!loading && filteredBookings.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredBookings.map(b => (
            <div key={b.id} className="card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                <div>
                  <h3 style={{ fontWeight: 700, fontSize: '1.08rem', color: 'var(--text-color)' }}>{b.tractorName}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.86rem', marginTop: '0.15rem' }}>
                    {t('common.owner')}: <strong style={{ color: 'var(--text-secondary)' }}>{b.ownerName}</strong>
                  </p>
                </div>
                {renderStatusBadge(b.status)}
              </div>

              <div style={{ display: 'flex', gap: '1.35rem', flexWrap: 'wrap', padding: '0.75rem 0', borderTop: '1px solid var(--border-color)' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 500 }}>
                  <Calendar size={14} color="var(--primary-color)" /> {b.bookingDate}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 500 }}>
                  <Clock size={14} color="var(--primary-color)" /> {b.duration} {t('common.hours')}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: 'var(--primary-color)', fontSize: '0.9rem', fontWeight: 700 }}>
                  <IndianRupee size={14} /> {Number(b.totalAmount).toLocaleString()}
                </span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                  <MapPin size={14} color="var(--text-muted)" /> {b.location}
                </span>
              </div>

              {(b.status === 'approved' || b.status === 'completed') && (b.ownerPhone || b.ownerEmail) && (
                <div
                  style={{
                    background: 'var(--primary-subtle)',
                    border: '1px solid var(--primary-border)',
                    borderRadius: 'var(--radius-sm)',
                    padding: '0.7rem 0.95rem',
                    marginTop: '0.5rem',
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: '1rem',
                    alignItems: 'center',
                    fontSize: '0.85rem'
                  }}
                >
                  <span style={{ fontWeight: 700, color: 'var(--primary-hover)' }}>{t('bookings.ownerContact')}</span>
                  {b.ownerPhone && (
                    <a href={`tel:${b.ownerPhone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--primary-color)', fontWeight: 600 }}>
                      <Phone size={14} /> {b.ownerPhone}
                    </a>
                  )}
                  {b.ownerEmail && (
                    <a href={`mailto:${b.ownerEmail}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)' }}>
                      <Mail size={14} /> {b.ownerEmail}
                    </a>
                  )}
                </div>
              )}

              {b.notes && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: '0.6rem', background: 'var(--bg-color)', padding: '0.55rem 0.85rem', borderRadius: 'var(--radius-sm)' }}>
                  <strong style={{ color: 'var(--text-secondary)' }}>{t('bookings.notes')}</strong> {b.notes}
                </p>
              )}

              <div style={{ marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)', display: 'flex', gap: '0.65rem', flexWrap: 'wrap' }}>
                {b.status === 'pending' && (
                  <button type="button" onClick={() => handleCancel(b.id)} className="btn btn-danger btn-sm">
                    {t('bookings.cancelRequest')}
                  </button>
                )}

                {(b.status === 'approved' || b.status === 'completed') && (
                  <button type="button" onClick={() => setReceiptBooking(b)} className="btn btn-secondary btn-sm">
                    <FileText size={14} /> {t('bookings.viewReceipt')}
                  </button>
                )}

                {b.status === 'rejected' && (
                  <Link to="/tractors" className="btn btn-outline-primary btn-sm">
                    {t('bookings.findAnother')}
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {receiptBooking && (
        <div className="modal-overlay" onClick={() => setReceiptBooking(null)}>
          <div className="modal-card" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--text-color)' }}>
                  {t('bookings.summaryTitle')}
                </h2>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                  #{receiptBooking.id.slice(0, 8).toUpperCase()}
                </p>
              </div>
              <button type="button" onClick={() => setReceiptBooking(null)} className="icon-close-btn" aria-label="Close summary">
                <X size={17} />
              </button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem', fontSize: '0.9rem', marginBottom: '1.5rem' }}>
              <ReceiptRow label="Status" value={t(`status.${receiptBooking.status}`)} />
              <ReceiptRow label="Tractor" value={`${receiptBooking.tractorName}${receiptBooking.tractorHp ? ` (${receiptBooking.tractorHp} HP)` : ''}`} />
              <ReceiptRow label={t('common.location')} value={receiptBooking.location} />
              <ReceiptRow label="Date" value={receiptBooking.bookingDate} />
              <ReceiptRow label="Duration" value={`${receiptBooking.duration} ${t('common.hours')}`} />
              <ReceiptRow label={t('common.farmer')} value={user.name} />
              <ReceiptRow label={t('common.owner')} value={receiptBooking.ownerName} />
              {receiptBooking.ownerPhone && <ReceiptRow label={t('auth.phone')} value={receiptBooking.ownerPhone} />}
              <div style={{ borderTop: '1px dashed var(--border-strong)', paddingTop: '0.85rem', marginTop: '0.35rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '0.98rem' }}>Total</span>
                <span style={{ fontWeight: 800, fontSize: '1.25rem', color: 'var(--primary-color)' }}>
                  ₹{Number(receiptBooking.totalAmount).toLocaleString()}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '0.65rem', justifyContent: 'flex-end' }}>
              <button type="button" onClick={() => window.print()} className="btn btn-primary btn-sm">
                <Printer size={14} /> {t('bookings.printReceipt')}
              </button>
              <button type="button" onClick={() => setReceiptBooking(null)} className="btn btn-secondary btn-sm">
                {t('common.close')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

const ReceiptRow = ({ label, value }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', gap: '1rem' }}>
    <span style={{ color: 'var(--text-muted)' }}>{label}</span>
    <span style={{ fontWeight: 600, color: 'var(--text-color)', textAlign: 'right' }}>{value}</span>
  </div>
);

export default MyBookings;
