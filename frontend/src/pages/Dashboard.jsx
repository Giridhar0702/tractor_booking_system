import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { Link, useNavigate } from 'react-router-dom';
import { tractorsApi, bookingsApi } from '../services/api';
import {
  Clock, Check, X, AlertCircle, Tractor, Plus, BookOpen,
  Settings, IndianRupee, UserCheck, ArrowRight, FileText, Compass
} from 'lucide-react';

const Dashboard = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    totalTractors: 0,
    totalBookings: 0,
    pendingRequests: 0,
    completedBookings: 0,
    totalMoney: 0
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async (forceRefresh = false) => {
    if (!user?.uid || !user?.role) return;

    try {
      setLoading(true);
      setError('');
      const isOwner = user.role === 'OWNER';
      const opts = { skipCache: forceRefresh };

      if (isOwner) {
        const [tractors, bookings] = await Promise.all([
          tractorsApi.list({ ownerId: user.uid }, opts),
          bookingsApi.list({ ownerId: user.uid }, opts)
        ]);

        const pending = bookings.filter(b => b.status === 'pending').length;
        const confirmedList = bookings.filter(b => b.status === 'approved' || b.status === 'completed');
        const earnings = confirmedList.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

        setStats({
          totalTractors: tractors.length,
          totalBookings: bookings.length,
          pendingRequests: pending,
          completedBookings: confirmedList.length,
          totalMoney: earnings
        });
        setRecentBookings(bookings.slice(0, 5));
      } else {
        const bookings = await bookingsApi.list({ renterId: user.uid }, opts);
        const pending = bookings.filter(b => b.status === 'pending').length;
        const confirmedList = bookings.filter(b => b.status === 'approved' || b.status === 'completed');
        const spent = confirmedList.reduce((sum, b) => sum + Number(b.totalAmount || 0), 0);

        setStats({
          totalTractors: 0,
          totalBookings: bookings.length,
          pendingRequests: pending,
          completedBookings: confirmedList.length,
          totalMoney: spent
        });
        setRecentBookings(bookings.slice(0, 5));
      }
    } catch (err) {
      console.error('Dashboard data error:', err);
      setError(err.message || 'Failed to load dashboard data.');
    } finally {
      setLoading(false);
    }
  }, [user?.uid, user?.role]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  useEffect(() => {
    if (user && !user.role) {
      navigate('/register', { replace: true });
    }
  }, [user, navigate]);

  if (!user) {
    return (
      <div className="empty-box" style={{ maxWidth: '440px', margin: '2rem auto' }}>
        <p style={{ color: 'var(--text-muted)', marginBottom: '1.25rem' }}>{t('auth.signInSub')}</p>
        <Link to="/login" className="btn btn-primary">{t('nav.signIn')}</Link>
      </div>
    );
  }

  if (!user.role) return null;

  const isOwner = user.role === 'OWNER';
  const needsProfileContact = !user.phone || !user.city;

  const renderStatusBadge = (status) => {
    const map = {
      pending: { cls: 'badge-pending', label: t('status.pending'), Icon: Clock },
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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
            <h1 className="page-title">{t('dashboard.welcome')}, {user.name}</h1>
            <span className="badge badge-primary">{isOwner ? t('roles.owner') : t('roles.farmer')}</span>
          </div>
          <p className="page-subtitle">
            {isOwner ? t('dashboard.ownerSub') : t('dashboard.farmerSub')}
          </p>
        </div>

        <Link to={isOwner ? '/add-tractor' : '/tractors'} className="btn btn-primary">
          {isOwner ? <><Plus size={16} /> {t('nav.addTractor')}</> : <><Tractor size={16} /> {t('nav.browseTractors')}</>}
        </Link>
      </div>

      {needsProfileContact && (
        <div className="alert-banner alert-warning">
          <div className="alert-banner-content">
            <UserCheck size={18} style={{ flexShrink: 0 }} />
            <span>
              {t('dashboard.profileTip')}{' '}
              {isOwner ? t('dashboard.profileTipFarmers') : t('dashboard.profileTipOwners')}{' '}
              {t('dashboard.profileTipEnd')}
            </span>
          </div>
          <Link to="/profile" style={{ fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
            {t('dashboard.completeProfile')} <ArrowRight size={15} />
          </Link>
        </div>
      )}

      {!loading && isOwner && stats.totalTractors === 0 && (
        <div className="alert-banner alert-info">
          <div className="alert-banner-content">
            <Tractor size={18} style={{ flexShrink: 0 }} />
            <span>{t('dashboard.noTractorsTip')}</span>
          </div>
          <Link to="/add-tractor" className="btn btn-primary btn-sm">
            {t('dashboard.listFirstTractor')}
          </Link>
        </div>
      )}

      {error && (
        <div className="alert-banner alert-error">
          <div className="alert-banner-content">
            <AlertCircle size={17} />
            <span>{error}</span>
          </div>
          <button onClick={() => fetchDashboardData(true)} className="btn btn-secondary btn-sm">
            {t('common.retry')}
          </button>
        </div>
      )}

      <div className="stats-grid">
        {isOwner ? (
          <>
            <StatTile icon={<Tractor size={20} />} label={t('dashboard.listedTractors')} value={stats.totalTractors} onClick={() => navigate('/my-tractors')} />
            <StatTile icon={<Clock size={20} />} label={t('dashboard.pendingRequests')} value={stats.pendingRequests} onClick={() => navigate('/booking-requests')} />
            <StatTile icon={<Check size={20} />} label={t('dashboard.confirmedRentals')} value={stats.completedBookings} onClick={() => navigate('/booking-requests')} />
            <StatTile icon={<IndianRupee size={20} />} label={t('dashboard.totalEarnings')} value={`₹${stats.totalMoney.toLocaleString()}`} />
          </>
        ) : (
          <>
            <StatTile icon={<BookOpen size={20} />} label={t('dashboard.totalBookings')} value={stats.totalBookings} onClick={() => navigate('/my-bookings')} />
            <StatTile icon={<Clock size={20} />} label={t('dashboard.pendingApproval')} value={stats.pendingRequests} onClick={() => navigate('/my-bookings')} />
            <StatTile icon={<Check size={20} />} label={t('dashboard.confirmedRentals')} value={stats.completedBookings} onClick={() => navigate('/my-bookings')} />
            <StatTile icon={<IndianRupee size={20} />} label={t('dashboard.totalSpend')} value={`₹${stats.totalMoney.toLocaleString()}`} />
          </>
        )}
      </div>

      <div className="two-col-grid">
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div
            style={{
              padding: '1.1rem 1.35rem',
              borderBottom: '1px solid var(--border-color)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <h2 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <FileText size={17} color="var(--primary-color)" />
              {isOwner ? t('dashboard.recentRequests') : t('dashboard.recentBookings')}
            </h2>
            <Link
              to={isOwner ? '/booking-requests' : '/my-bookings'}
              style={{ fontSize: '0.84rem', color: 'var(--primary-color)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.25rem' }}
            >
              {t('common.viewAll')} <ArrowRight size={14} />
            </Link>
          </div>

          <div style={{ padding: '1rem 1.35rem' }}>
            {loading ? (
              <p style={{ color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0', fontSize: '0.9rem' }}>
                {t('common.loading')}
              </p>
            ) : recentBookings.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '2.25rem 1rem' }}>
                <div className="empty-box-icon">
                  <BookOpen size={22} />
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: '1rem' }}>
                  {isOwner ? t('dashboard.noRequestsYet') : t('dashboard.noBookingsYet')}
                </p>
                <Link to={isOwner ? '/my-tractors' : '/tractors'} className="btn btn-primary btn-sm">
                  {isOwner ? t('dashboard.manageTractors') : t('nav.browseTractors')}
                </Link>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}>
                {recentBookings.map(b => (
                  <div
                    key={b.id}
                    onClick={() => navigate(isOwner ? '/booking-requests' : '/my-bookings')}
                    className="card-interactive"
                    style={{
                      padding: '0.8rem 0.95rem',
                      borderRadius: 'var(--radius-sm)',
                      border: '1px solid var(--border-color)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.75rem',
                      cursor: 'pointer'
                    }}
                  >
                    <div>
                      <p style={{ fontWeight: 600, fontSize: '0.92rem', color: 'var(--text-color)' }}>{b.tractorName}</p>
                      <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '0.1rem' }}>
                        {isOwner ? `${b.farmerName} • ` : `${b.ownerName} • `}
                        {b.bookingDate} • {b.duration} {t('common.hours')} • ₹{Number(b.totalAmount).toLocaleString()}
                      </p>
                    </div>
                    {renderStatusBadge(b.status)}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div style={{ padding: '1.1rem 1.35rem', borderBottom: '1px solid var(--border-color)' }}>
            <h2 style={{ fontSize: '1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Compass size={17} color="var(--primary-color)" />
              {t('dashboard.quickNav')}
            </h2>
          </div>

          <div style={{ padding: '1rem 1.35rem', display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            {isOwner ? (
              <>
                <ActionLink to="/add-tractor" icon={<Plus size={17} />} title={t('nav.addTractor')} desc={t('dashboard.addTractorDesc')} />
                <ActionLink to="/my-tractors" icon={<Tractor size={17} />} title={t('nav.myTractors')} desc={t('dashboard.myTractorsDesc')} />
                <ActionLink to="/booking-requests" icon={<Clock size={17} />} title={t('nav.bookingRequests')} desc={t('dashboard.requestsDesc')} />
                <ActionLink to="/profile" icon={<UserCheck size={17} />} title={t('nav.myProfile')} desc={t('dashboard.profileDesc')} />
                <ActionLink to="/settings" icon={<Settings size={17} />} title={t('nav.accountSettings')} desc={t('dashboard.settingsDesc')} />
              </>
            ) : (
              <>
                <ActionLink to="/tractors" icon={<Tractor size={17} />} title={t('nav.browseTractors')} desc={t('dashboard.browseDesc')} />
                <ActionLink to="/my-bookings" icon={<BookOpen size={17} />} title={t('nav.myBookings')} desc={t('dashboard.myBookingsDesc')} />
                <ActionLink to="/profile" icon={<UserCheck size={17} />} title={t('nav.myProfile')} desc={t('dashboard.profileDesc')} />
                <ActionLink to="/settings" icon={<Settings size={17} />} title={t('nav.accountSettings')} desc={t('dashboard.settingsDesc')} />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const StatTile = ({ icon, label, value, onClick }) => (
  <div className={`stat-tile ${onClick ? 'clickable' : ''}`} onClick={onClick}>
    <div className="stat-icon-box">{icon}</div>
    <div>
      <p className="stat-tile-label">{label}</p>
      <p className="stat-tile-value">{value}</p>
    </div>
  </div>
);

const ActionLink = ({ to, icon, title, desc }) => (
  <Link
    to={to}
    className="card-interactive"
    style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '0.75rem',
      padding: '0.75rem 0.9rem',
      borderRadius: 'var(--radius-sm)',
      border: '1px solid var(--border-color)'
    }}
  >
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      <div
        style={{
          width: 36,
          height: 36,
          borderRadius: 'var(--radius-sm)',
          background: 'var(--primary-subtle)',
          color: 'var(--primary-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0
        }}
      >
        {icon}
      </div>
      <div>
        <p style={{ fontWeight: 600, fontSize: '0.88rem', color: 'var(--text-color)' }}>{title}</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{desc}</p>
      </div>
    </div>
    <ArrowRight size={15} color="var(--text-muted)" />
  </Link>
);

export default Dashboard;
