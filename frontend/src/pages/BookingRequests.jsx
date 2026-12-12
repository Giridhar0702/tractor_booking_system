import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Link } from 'react-router-dom';
import { bookingsApi } from '../services/api';
import {
  Check, X, Clock, Tractor, Calendar, IndianRupee, User,
  MapPin, CheckCircle, Phone, Mail, RefreshCw, AlertCircle, FileText
} from 'lucide-react';

const BookingRequests = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [error, setError] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  const fetchBookingRequests = useCallback(async (forceRefresh = false) => {
    if (!user?.uid) return;
    try {
      setLoading(true);
      setError('');
      const requestList = await bookingsApi.list({ ownerId: user.uid }, { skipCache: forceRefresh });
      setRequests(requestList);
    } catch (err) {
      console.error('Failed to fetch booking requests:', err);
      setError(err.message || 'Failed to load booking requests.');
    } finally {
      setLoading(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    fetchBookingRequests();
  }, [fetchBookingRequests]);

  const handleStatusUpdate = async (requestId, nextStatus) => {
    if (nextStatus === 'CANCELLED' && !window.confirm('Cancel this approved booking? The date will become open again.')) {
      return;
    }
    try {
      setUpdatingId(requestId);
      setError('');
      const updated = await bookingsApi.updateStatus(requestId, nextStatus);
      setRequests(prev => prev.map(r => (r.id === requestId ? updated : r)));
    } catch (err) {
      console.error(`Failed to set status ${nextStatus}:`, err);
      setError(err.message || 'Failed to update booking status.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (!user) {
    return (
      <div className="empty-box" style={{ maxWidth: '440px', margin: '2rem auto' }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{t('auth.signInSub')}</p>
        <Link to="/login?redirect=/booking-requests" className="btn btn-primary">{t('nav.signIn')}</Link>
      </div>
    );
  }

  if (user.role !== 'OWNER') {
    return (
      <div className="empty-box" style={{ maxWidth: '460px', margin: '2rem auto' }}>
        <div className="empty-box-icon">
          <Tractor size={24} />
        </div>
        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '0.4rem' }}>{t('roles.farmer')}</h2>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
          {t('bookings.subtitle')}
        </p>
        <Link to="/my-bookings" className="btn btn-primary">{t('nav.myBookings')}</Link>
      </div>
    );
  }

  const filteredRequests = requests.filter(r => {
    if (filter === 'all') return true;
    return r.status === filter;
  });

  const renderStatusBadge = (status) => {
    const map = {
      pending: { cls: 'badge-pending', label: t('status.pendingReview'), Icon: Clock },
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
          <h1 className="page-title">{t('requests.title')}</h1>
          <p className="page-subtitle">{t('requests.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => fetchBookingRequests(true)}
          className="btn btn-secondary btn-sm"
          disabled={loading}
        >
          <RefreshCw size={14} /> {t('common.refresh')}
        </button>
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
              ? `${t('bookings.all')} (${requests.length})`
              : `${t(`status.${f}`)} (${requests.filter(r => r.status === f).length})`}
          </button>
        ))}
      </div>

      {error && (
        <div className="alert-banner alert-error">
          <div className="alert-banner-content">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
          <button type="button" onClick={() => fetchBookingRequests(true)} className="btn btn-secondary btn-sm">
            {t('common.retry')}
          </button>
        </div>
      )}

      {loading && (
        <div className="empty-box">
          <p style={{ color: 'var(--text-muted)' }}>{t('common.loading')}</p>
        </div>
      )}

      {!loading && filteredRequests.length === 0 && (
        <div className="empty-box">
          <div className="empty-box-icon">
            <Clock size={24} />
          </div>
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.35rem' }}>
            {filter === 'all' ? t('requests.noRequestsTitle') : t(`status.${filter}`)}
          </h3>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1.25rem' }}>
            {t('requests.noRequestsDesc')}
          </p>
          {filter === 'all' && (
            <Link to="/my-tractors" className="btn btn-secondary">
              {t('nav.myTractors')}
            </Link>
          )}
        </div>
      )}

      {!loading && filteredRequests.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {filteredRequests.map(request => {
            const isBusy = updatingId === request.id;
            return (
              <div key={request.id} className="card">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.85rem', flexWrap: 'wrap', gap: '0.5rem' }}>
                  <div>
                    <h3 style={{ fontWeight: 700, fontSize: '1.08rem', color: 'var(--text-color)', marginBottom: '0.3rem' }}>
                      {request.tractorName}
                    </h3>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                        <User size={14} color="var(--text-muted)" /> {t('common.farmer')}: <strong>{request.farmerName}</strong>
                      </span>
                      {request.farmerPhone && (
                        <a href={`tel:${request.farmerPhone}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--primary-color)', fontWeight: 600 }}>
                          <Phone size={14} /> {request.farmerPhone}
                        </a>
                      )}
                      {request.farmerEmail && (
                        <a href={`mailto:${request.farmerEmail}`} style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)' }}>
                          <Mail size={14} /> {request.farmerEmail}
                        </a>
                      )}
                      {request.farmerLocation && (
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem', color: 'var(--text-muted)' }}>
                          <MapPin size={14} /> {request.farmerLocation}
                        </span>
                      )}
                    </div>
                  </div>
                  {renderStatusBadge(request.status)}
                </div>

                <div
                  style={{
                    display: 'flex',
                    gap: '1.35rem',
                    flexWrap: 'wrap',
                    padding: '0.75rem 0',
                    borderTop: '1px solid var(--border-color)'
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 500 }}>
                    <Calendar size={14} color="var(--primary-color)" /> {request.bookingDate}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 500 }}>
                    <Clock size={14} color="var(--primary-color)" /> {request.duration} {t('common.hours')}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', color: 'var(--primary-color)', fontSize: '0.9rem', fontWeight: 700 }}>
                    <IndianRupee size={14} /> {Number(request.totalAmount).toLocaleString()}
                  </span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                    <MapPin size={14} color="var(--text-muted)" /> {request.location}
                  </span>
                </div>

                {request.notes && (
                  <p
                    style={{
                      color: 'var(--text-secondary)',
                      fontSize: '0.86rem',
                      marginTop: '0.5rem',
                      background: 'var(--bg-color)',
                      padding: '0.6rem 0.85rem',
                      borderRadius: 'var(--radius-sm)',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '0.45rem'
                    }}
                  >
                    <FileText size={15} color="var(--text-muted)" style={{ marginTop: '0.1rem', flexShrink: 0 }} />
                    <span>
                      <strong>{t('requests.farmerNote')}</strong> {request.notes}
                    </span>
                  </p>
                )}

                {request.status === 'pending' && (
                  <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(request.id, 'APPROVED')}
                      disabled={isBusy}
                      className="btn btn-primary btn-sm"
                    >
                      <Check size={15} /> {t('requests.approve')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(request.id, 'REJECTED')}
                      disabled={isBusy}
                      className="btn btn-danger btn-sm"
                    >
                      <X size={15} /> {t('requests.reject')}
                    </button>
                  </div>
                )}

                {request.status === 'approved' && (
                  <div style={{ display: 'flex', gap: '0.65rem', marginTop: '0.85rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)', flexWrap: 'wrap' }}>
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(request.id, 'COMPLETED')}
                      disabled={isBusy}
                      className="btn btn-primary btn-sm"
                    >
                      <CheckCircle size={15} /> {t('requests.markCompleted')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStatusUpdate(request.id, 'CANCELLED')}
                      disabled={isBusy}
                      className="btn btn-danger btn-sm"
                    >
                      {t('requests.cancelRental')}
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default BookingRequests;
