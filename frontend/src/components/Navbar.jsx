import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Tractor, Menu, X, LogOut, User, Settings, LayoutGrid,
  Home, BookOpen, Plus, List, ChevronDown, Globe
} from 'lucide-react';
import { useState, useRef, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';

const Navbar = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userDropdownOpen, setUserDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);
  const { user, logout } = useAuth();
  const { lang, toggleLanguage, t } = useLanguage();

  const userRole = user?.role || 'FARMER';
  const isOwner = userRole === 'OWNER';
  const isLoggedIn = !!user;

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setUserDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    setUserDropdownOpen(false);
    setMobileMenuOpen(false);
    navigate('/');
  };

  const closeMenus = () => {
    setMobileMenuOpen(false);
    setUserDropdownOpen(false);
  };

  return (
    <nav className="navbar">
      <div className="nav-container">
        <div className="nav-wrapper">
          <Link to="/" className="nav-logo" onClick={closeMenus}>
            <Tractor size={26} />
            <span>{t('brand')}</span>
          </Link>

          {/* Desktop Navigation */}
          <div className="nav-links-desktop">
            {isLoggedIn ? (
              <NavLink to="/dashboard" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <LayoutGrid size={16} />
                {t('nav.dashboard')}
              </NavLink>
            ) : (
              <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <Home size={16} />
                {t('nav.home')}
              </NavLink>
            )}

            <NavLink to="/tractors" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              <Tractor size={16} />
              {t('nav.browseTractors')}
            </NavLink>

            {isLoggedIn && !isOwner && (
              <NavLink to="/my-bookings" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                <BookOpen size={16} />
                {t('nav.myBookings')}
              </NavLink>
            )}

            {isLoggedIn && isOwner && (
              <>
                <NavLink to="/my-tractors" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <Tractor size={16} />
                  {t('nav.myTractors')}
                </NavLink>
                <NavLink to="/booking-requests" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <List size={16} />
                  {t('nav.requests')}
                </NavLink>
                <NavLink to="/add-tractor" className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
                  <Plus size={16} />
                  {t('nav.addTractor')}
                </NavLink>
              </>
            )}

            <div className="nav-auth-section">
              <button
                type="button"
                onClick={toggleLanguage}
                className="btn btn-secondary btn-sm"
                title={lang === 'en' ? 'Switch to Tamil' : 'Switch to English'}
              >
                <Globe size={14} /> {t('nav.language')}
              </button>

              {!isLoggedIn ? (
                <>
                  <Link to="/login" className="btn btn-secondary btn-sm">{t('nav.signIn')}</Link>
                  <Link to="/register" className="btn btn-primary btn-sm">{t('nav.createAccount')}</Link>
                </>
              ) : (
                <div className="user-dropdown" ref={dropdownRef}>
                  <button
                    type="button"
                    className="user-menu-btn"
                    onClick={() => setUserDropdownOpen(!userDropdownOpen)}
                    aria-expanded={userDropdownOpen}
                  >
                    <div className="user-avatar">{user?.name?.[0]?.toUpperCase() || 'U'}</div>
                    <span className="user-name">{user?.name || 'Account'}</span>
                    <ChevronDown size={15} color="#64748b" />
                  </button>

                  {userDropdownOpen && (
                    <div className="dropdown-menu">
                      <div className="dropdown-header">
                        <p style={{ fontWeight: 600, fontSize: '0.86rem', color: 'var(--text-color)' }}>
                          {user?.name}
                        </p>
                        <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)', marginBottom: '0.35rem' }}>
                          {user?.email}
                        </p>
                        <span className="badge badge-primary">
                          {isOwner ? t('roles.owner') : t('roles.farmer')}
                        </span>
                      </div>
                      <Link to="/profile" className="dropdown-item" onClick={() => setUserDropdownOpen(false)}>
                        <User size={16} /> {t('nav.myProfile')}
                      </Link>
                      <Link to="/settings" className="dropdown-item" onClick={() => setUserDropdownOpen(false)}>
                        <Settings size={16} /> {t('nav.accountSettings')}
                      </Link>
                      <button type="button" className="dropdown-item logout-btn" onClick={handleLogout}>
                        <LogOut size={16} /> {t('nav.signOut')}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              type="button"
              onClick={toggleLanguage}
              className="mobile-menu-btn"
              style={{ padding: '0.4rem 0.65rem', fontSize: '0.8rem', fontWeight: 600, gap: '0.3rem' }}
              aria-label="Toggle language"
            >
              <Globe size={15} /> {t('nav.language')}
            </button>
            <button
              type="button"
              className="mobile-menu-btn"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              aria-label="Toggle menu"
            >
              {mobileMenuOpen ? <X size={22} /> : <Menu size={22} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {mobileMenuOpen && (
          <div className="nav-links-mobile">
            {isLoggedIn ? (
              <NavLink to="/dashboard" className={({ isActive }) => `nav-link-mobile ${isActive ? 'active' : ''}`} onClick={closeMenus}>
                <LayoutGrid size={16} /> {t('nav.dashboard')}
              </NavLink>
            ) : (
              <NavLink to="/" end className={({ isActive }) => `nav-link-mobile ${isActive ? 'active' : ''}`} onClick={closeMenus}>
                <Home size={16} /> {t('nav.home')}
              </NavLink>
            )}

            <NavLink to="/tractors" className={({ isActive }) => `nav-link-mobile ${isActive ? 'active' : ''}`} onClick={closeMenus}>
              <Tractor size={16} /> {t('nav.browseTractors')}
            </NavLink>

            {isLoggedIn && !isOwner && (
              <NavLink to="/my-bookings" className={({ isActive }) => `nav-link-mobile ${isActive ? 'active' : ''}`} onClick={closeMenus}>
                <BookOpen size={16} /> {t('nav.myBookings')}
              </NavLink>
            )}

            {isLoggedIn && isOwner && (
              <>
                <NavLink to="/my-tractors" className={({ isActive }) => `nav-link-mobile ${isActive ? 'active' : ''}`} onClick={closeMenus}>
                  <Tractor size={16} /> {t('nav.myTractors')}
                </NavLink>
                <NavLink to="/booking-requests" className={({ isActive }) => `nav-link-mobile ${isActive ? 'active' : ''}`} onClick={closeMenus}>
                  <List size={16} /> {t('nav.bookingRequests')}
                </NavLink>
                <NavLink to="/add-tractor" className={({ isActive }) => `nav-link-mobile ${isActive ? 'active' : ''}`} onClick={closeMenus}>
                  <Plus size={16} /> {t('nav.addTractor')}
                </NavLink>
              </>
            )}

            <div className="nav-mobile-auth">
              {!isLoggedIn ? (
                <>
                  <Link to="/login" className="btn btn-secondary" onClick={closeMenus}>{t('nav.signIn')}</Link>
                  <Link to="/register" className="btn btn-primary" onClick={closeMenus}>{t('nav.createAccount')}</Link>
                </>
              ) : (
                <>
                  <NavLink to="/profile" className={({ isActive }) => `nav-link-mobile ${isActive ? 'active' : ''}`} onClick={closeMenus}>
                    <User size={16} /> {t('nav.myProfile')}
                  </NavLink>
                  <NavLink to="/settings" className={({ isActive }) => `nav-link-mobile ${isActive ? 'active' : ''}`} onClick={closeMenus}>
                    <Settings size={16} /> {t('nav.accountSettings')}
                  </NavLink>
                  <button type="button" className="nav-link-mobile logout-btn" onClick={handleLogout}>
                    <LogOut size={16} /> {t('nav.signOut')}
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
};

export default Navbar;
