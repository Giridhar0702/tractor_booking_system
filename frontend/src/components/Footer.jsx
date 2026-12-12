import { Tractor, Mail, MapPin, Phone } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const { t } = useLanguage();

  return (
    <footer className="footer">
      <div className="footer-main">
        <div className="container">
          <div className="footer-grid">
            <div className="footer-section">
              <div className="footer-logo">
                <Tractor size={22} color="#22c55e" />
                <span>{t('brand')}</span>
              </div>
              <p className="footer-description">{t('footer.tagline')}</p>
              <div className="footer-contact">
                <div className="contact-item">
                  <MapPin size={15} />
                  <span>123 Farm Road, Agricultural District</span>
                </div>
                <div className="contact-item">
                  <Phone size={15} />
                  <span>+91 9360772070</span>
                </div>
                <div className="contact-item">
                  <Mail size={15} />
                  <span>support@agrirent.com</span>
                </div>
              </div>
            </div>

            <div className="footer-section">
              <h4 className="footer-title">{t('footer.marketplace')}</h4>
              <ul className="footer-links">
                <li><Link to="/tractors">{t('nav.browseTractors')}</Link></li>
                <li><Link to="/register?role=FARMER">{t('auth.createFarmerBtn')}</Link></li>
                <li><Link to="/register?role=OWNER">{t('home.listTractorBtn')}</Link></li>
                <li><Link to="/login">{t('nav.signIn')}</Link></li>
              </ul>
            </div>

            <div className="footer-section">
              <h4 className="footer-title">{t('footer.account')}</h4>
              <ul className="footer-links">
                <li><Link to="/dashboard">{t('nav.dashboard')}</Link></li>
                <li><Link to="/profile">{t('nav.myProfile')}</Link></li>
                <li><Link to="/settings">{t('nav.accountSettings')}</Link></li>
              </ul>
            </div>

            <div className="footer-section">
              <h4 className="footer-title">{t('footer.support')}</h4>
              <ul className="footer-links">
                <li><a href="mailto:support@agrirent.com">{t('footer.help')}</a></li>
                <li><Link to="/tractors">{t('footer.categories')}</Link></li>
                <li><Link to="/">{t('footer.howItWorks')}</Link></li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="container">
          <div className="footer-bottom-content">
            <div className="footer-copyright">
              &copy; {currentYear} {t('footer.rights')}
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
