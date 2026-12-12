import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import AddTractor from './pages/AddTractor';
import MyTractors from './pages/MyTractors';
import BookingRequests from './pages/BookingRequests';
import BrowseTractors from './pages/BrowseTractors';
import MyBookings from './pages/MyBookings';
import { AuthProvider } from './context/AuthContext';
import { LanguageProvider } from './context/LanguageContext';
import Settings from './pages/Settings';
import Profile from './pages/Profile';

const NotFound = () => (
  <div className="container" style={{ padding: '4rem 1rem', textAlign: 'center' }}>
    <div className="card" style={{ maxWidth: '480px', margin: '0 auto', padding: '3rem' }}>
      <h1 style={{ fontSize: '3rem', fontWeight: 800, color: 'var(--primary-color)', marginBottom: '0.5rem' }}>404</h1>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '0.75rem' }}>Page Not Found</h2>
      <p style={{ color: '#6b7280', marginBottom: '1.5rem' }}>
        The page you are looking for doesn&apos;t exist or has been moved.
      </p>
      <Link to="/" className="btn btn-primary">
        Back to Home
      </Link>
    </div>
  </div>
);

function App() {
  return (
    <LanguageProvider>
      <AuthProvider>
        <Router>
          <Routes>
            <Route path="/" element={<Layout />}>
              <Route index element={<Home />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="tractors" element={<BrowseTractors />} />
              <Route path="my-bookings" element={<MyBookings />} />
              <Route path="add-tractor" element={<AddTractor />} />
              <Route path="my-tractors" element={<MyTractors />} />
              <Route path="booking-requests" element={<BookingRequests />} />
              <Route path="settings" element={<Settings />} />
              <Route path="profile" element={<Profile />} />
              <Route path="*" element={<NotFound />} />
            </Route>
          </Routes>
        </Router>
      </AuthProvider>
    </LanguageProvider>
  );
}

export default App;
