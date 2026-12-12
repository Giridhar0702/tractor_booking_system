import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { tractorsApi } from '../services/api';
import {
  ArrowRight, CheckCircle, Shield, Truck, Users, Clock,
  MapPin, Star, Zap, Phone, TrendingUp, Wheat, Tractor, Search, IndianRupee
} from 'lucide-react';

const Home = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [heroSearch, setHeroSearch] = useState('');
  const [heroCategory, setHeroCategory] = useState('all');
  const [featuredTractors, setFeaturedTractors] = useState([]);

  useEffect(() => {
    let active = true;
    tractorsApi
      .list({ available: true })
      .then((list) => {
        if (active) {
          setFeaturedTractors(list.filter(t => t.available !== false).slice(0, 3));
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const handleHeroSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (heroSearch.trim()) params.set('search', heroSearch.trim());
    if (heroCategory !== 'all') params.set('category', heroCategory);
    const qs = params.toString();
    navigate(`/tractors${qs ? `?${qs}` : ''}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
      {/* ═══════════════ Hero Section ═══════════════ */}
      <section className="hero" style={{ marginBottom: 0 }}>
        <div className="hero-content">
          <span className="badge badge-primary" style={{ marginBottom: '1.1rem', padding: '0.35rem 0.85rem', fontSize: '0.8rem' }}>
            <Wheat size={14} /> {t('home.badge')}
          </span>

          <h1>
            {t('home.heroTitleStart')} <span style={{ color: 'var(--primary-color)' }}>{t('home.heroTitleAccent')}</span> {t('home.heroTitleEnd')}
          </h1>
          <p>{t('home.heroSubtitle')}</p>

          {/* Hero Quick Search Bar */}
          <form
            onSubmit={handleHeroSearch}
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              gap: '0.6rem',
              background: 'var(--bg-color)',
              padding: '0.55rem',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border-strong)',
              marginBottom: '1.5rem'
            }}
          >
            <div style={{ flex: '1 1 210px', display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0 0.65rem', background: '#fff', borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-color)' }}>
              <Search size={17} color="#64748b" />
              <input
                type="text"
                placeholder={t('home.searchPlaceholder')}
                value={heroSearch}
                onChange={(e) => setHeroSearch(e.target.value)}
                style={{
                  width: '100%',
                  border: 'none',
                  outline: 'none',
                  fontSize: '0.92rem',
                  padding: '0.6rem 0',
                  color: 'var(--text-color)',
                  background: 'transparent'
                }}
              />
            </div>
            <select
              value={heroCategory}
              onChange={(e) => setHeroCategory(e.target.value)}
              aria-label="Tractor category"
              className="input-field"
              style={{ flex: '1 1 150px', background: '#fff' }}
            >
              <option value="all">{t('categories.all')}</option>
              <option value="General">{t('categories.General')}</option>
              <option value="Heavy">{t('categories.Heavy')}</option>
              <option value="Light">{t('categories.Light')}</option>
              <option value="Specialized">{t('categories.Specialized')}</option>
            </select>
            <button type="submit" className="btn btn-primary" style={{ flex: '0 1 auto' }}>
              {t('home.searchBtn')}
            </button>
          </form>

          <div className="hero-actions">
            <Link to={user ? '/dashboard' : '/register'} className="btn btn-primary btn-lg">
              {user ? t('home.openDashboard') : t('home.getStarted')} <ArrowRight size={18} />
            </Link>
            <Link to="/tractors" className="btn btn-secondary btn-lg">
              {t('home.browseAll')}
            </Link>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '1.5rem', marginTop: '2rem', flexWrap: 'wrap' }}>
            {[t('home.trust1'), t('home.trust2'), t('home.trust3')].map((point, idx) => (
              <div key={idx} style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-secondary)', fontSize: '0.88rem', fontWeight: 500 }}>
                <CheckCircle size={16} color="var(--primary-color)" /> {point}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ Platform Metrics ═══════════════ */}
      <section
        style={{
          background: 'var(--primary-color)',
          borderRadius: 'var(--radius-lg)',
          padding: '2rem 1.5rem',
          color: '#ffffff'
        }}
      >
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
            gap: '1.5rem',
            textAlign: 'center'
          }}
        >
          {[
            { value: '5,000+', label: t('home.statFarmers'), icon: <Users size={22} /> },
            { value: '1,200+', label: t('home.statTractors'), icon: <Tractor size={22} /> },
            { value: '15,000+', label: t('home.statHours'), icon: <TrendingUp size={22} /> },
            { value: '50+', label: t('home.statDistricts'), icon: <MapPin size={22} /> }
          ].map((stat, i) => (
            <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.35rem' }}>
              <div style={{ opacity: 0.85 }}>{stat.icon}</div>
              <span style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em' }}>{stat.value}</span>
              <span style={{ opacity: 0.85, fontSize: '0.86rem' }}>{stat.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════ Featured Tractors ═══════════════ */}
      {featuredTractors.length > 0 && (
        <section>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '1.5rem', flexWrap: 'wrap', gap: '1rem' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-color)' }}>
                {t('home.availableTitle')}
              </h2>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', marginTop: '0.2rem' }}>
                {t('home.availableSubtitle')}
              </p>
            </div>
            <Link to="/tractors" style={{ color: 'var(--primary-color)', fontWeight: 600, fontSize: '0.9rem', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
              {t('home.viewAllListings')} <ArrowRight size={16} />
            </Link>
          </div>

          <div className="cards-grid">
            {featuredTractors.map((tr) => (
              <div key={tr.id} className="card card-interactive" style={{ padding: 0, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  <div style={{ padding: '1.15rem 1.35rem', borderBottom: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', background: 'var(--primary-subtle)' }}>
                    <div>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>{tr.name}</h3>
                      <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
                        {t('common.owner')}: {tr.ownerName}
                      </p>
                    </div>
                    <span className="badge badge-primary">{t(`categories.${tr.category}`) || tr.category}</span>
                  </div>
                  <div style={{ padding: '1.15rem 1.35rem', display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.88rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                      <Zap size={15} color="var(--primary-color)" /> {tr.hp} {t('common.hp')}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.2rem', fontSize: '0.92rem', fontWeight: 700, color: 'var(--primary-color)' }}>
                      <IndianRupee size={14} /> {tr.pricePerHour}{t('common.perHour')}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.88rem', color: 'var(--text-muted)' }}>
                      <MapPin size={15} color="var(--text-muted)" /> {tr.location}
                    </span>
                  </div>
                </div>
                <div style={{ padding: '0.9rem 1.35rem', borderTop: '1px solid var(--border-color)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--primary-color)' }}>{t('status.available')}</span>
                  <Link to={`/tractors?search=${encodeURIComponent(tr.name)}`} className="btn btn-primary btn-sm">
                    {t('home.viewListing')}
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ═══════════════ Why Choose AgriRent ═══════════════ */}
      <section>
        <div style={{ marginBottom: '1.5rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.35rem' }}>
            {t('home.featuresTitle')}
          </h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>
            {t('home.featuresSubtitle')}
          </p>
        </div>

        <div className="features-grid">
          <FeatureCard icon={<Truck size={22} />} title={t('home.f1Title')} description={t('home.f1Desc')} />
          <FeatureCard icon={<Shield size={22} />} title={t('home.f2Title')} description={t('home.f2Desc')} />
          <FeatureCard icon={<Clock size={22} />} title={t('home.f3Title')} description={t('home.f3Desc')} />
          <FeatureCard icon={<MapPin size={22} />} title={t('home.f4Title')} description={t('home.f4Desc')} />
          <FeatureCard icon={<Star size={22} />} title={t('home.f5Title')} description={t('home.f5Desc')} />
          <FeatureCard icon={<Phone size={22} />} title={t('home.f6Title')} description={t('home.f6Desc')} />
        </div>
      </section>

      {/* ═══════════════ How It Works ═══════════════ */}
      <section className="card" style={{ padding: '2.25rem 1.75rem' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.35rem' }}>{t('home.howTitle')}</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.94rem' }}>{t('home.howSubtitle')}</p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '1.5rem' }}>
          {[
            { step: '01', title: t('home.s1Title'), desc: t('home.s1Desc') },
            { step: '02', title: t('home.s2Title'), desc: t('home.s2Desc') },
            { step: '03', title: t('home.s3Title'), desc: t('home.s3Desc') }
          ].map((item, i) => (
            <div key={i} style={{ padding: '1.25rem', borderRadius: 'var(--radius)', background: 'var(--bg-color)', border: '1px solid var(--border-color)' }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 'var(--radius-sm)',
                  background: 'var(--primary-subtle)',
                  border: '1px solid var(--primary-border)',
                  color: 'var(--primary-color)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontWeight: 700,
                  fontSize: '0.9rem',
                  marginBottom: '0.9rem'
                }}
              >
                {item.step}
              </div>
              <h3 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: '0.45rem' }}>{item.title}</h3>
              <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ═══════════════ Unified Owner CTA ═══════════════ */}
      <section
        style={{
          background: 'var(--primary-subtle)',
          border: '1px solid var(--primary-border)',
          borderRadius: 'var(--radius-lg)',
          padding: '2.25rem 1.75rem',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))',
          gap: '2rem',
          alignItems: 'center'
        }}
      >
        <div>
          <span className="badge badge-primary" style={{ marginBottom: '0.9rem' }}>
            <Tractor size={13} /> {t('home.ownerBadge')}
          </span>
          <h2 style={{ fontSize: '1.55rem', fontWeight: 700, color: 'var(--text-color)', marginBottom: '0.75rem' }}>
            {t('home.ownerTitle')}
          </h2>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.94rem', marginBottom: '1.25rem', lineHeight: 1.65 }}>
            {t('home.ownerDesc')}
          </p>
          <ul style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.5rem' }}>
            {[t('home.ownerPoint1'), t('home.ownerPoint2'), t('home.ownerPoint3')].map((item, i) => (
              <li key={i} style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                <CheckCircle size={16} color="var(--primary-color)" style={{ flexShrink: 0 }} /> {item}
              </li>
            ))}
          </ul>
          <Link to={user?.role === 'OWNER' ? '/add-tractor' : '/register?role=OWNER'} className="btn btn-primary btn-lg">
            {t('home.listTractorBtn')} <ArrowRight size={17} />
          </Link>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.9rem' }}>
          {[
            { label: t('home.earnLabel'), value: '₹45,000', sub: t('home.earnSub') },
            { label: t('home.respLabel'), value: '< 2 hrs', sub: t('home.respSub') },
            { label: t('home.feeLabel'), value: '₹0', sub: t('home.feeSub') }
          ].map((stat, i) => (
            <div key={i} className="card" style={{ padding: '1.1rem 1.25rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '1rem' }}>
              <div>
                <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', fontWeight: 500 }}>{stat.label}</p>
                <p style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{stat.sub}</p>
              </div>
              <span style={{ fontSize: '1.3rem', fontWeight: 800, color: 'var(--primary-color)', whiteSpace: 'nowrap' }}>{stat.value}</span>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};

const FeatureCard = ({ icon, title, description }) => (
  <div className="feature-card">
    <div className="feature-icon">{icon}</div>
    <h3 style={{ fontSize: '1.02rem', fontWeight: 700, marginBottom: '0.4rem', color: 'var(--text-color)' }}>{title}</h3>
    <p style={{ color: 'var(--text-muted)', fontSize: '0.88rem', lineHeight: 1.6 }}>{description}</p>
  </div>
);

export default Home;
