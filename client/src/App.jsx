import { Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { lazyPage } from './services/lazyPage';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import BottomNav from './components/BottomNav';
import ScrollToTop from './components/ScrollToTop';
import ErrorBoundary from './components/ErrorBoundary';
import Analytics from './components/Analytics';
import SessionExpired from './components/SessionExpired';
import WhatsAppHelp from './components/WhatsAppHelp';
import EnablePush from './components/EnablePush';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import AnnouncementBanner from './components/AnnouncementBanner';
import LanguageChooser from './components/LanguageChooser';
import LanguageSync from './components/LanguageSync';
import LoadingBlock from './components/LoadingBlock';
const ForDrivers = lazyPage(() => import('./pages/ForDrivers'));
const HowItWorks = lazyPage(() => import('./pages/HowItWorks'));
const ChangePassword = lazyPage(() => import('./pages/ChangePassword'));
const Account = lazyPage(() => import('./pages/Account'));
import RiderBook from './pages/RiderBook';
const MyTrips = lazyPage(() => import('./pages/MyTrips'));
const DriverDashboard = lazyPage(() => import('./pages/DriverDashboard'));
const AdminDashboard = lazyPage(() => import('./pages/AdminDashboard'));
const SharedTrip = lazyPage(() => import('./pages/SharedTrip'));
const InstallApp = lazyPage(() => import('./pages/InstallApp'));
const Destinations = lazyPage(() => import('./pages/Destinations'));
const Refer = lazyPage(() => import('./pages/Refer'));
const DestinationDetail = lazyPage(() => import('./pages/DestinationDetail'));
const Terms = lazyPage(() => import('./pages/legal/Terms'));
const Privacy = lazyPage(() => import('./pages/legal/Privacy'));
const CancellationRefund = lazyPage(() => import('./pages/legal/CancellationRefund'));
const AboutUs = lazyPage(() => import('./pages/legal/AboutUs'));
const Support = lazyPage(() => import('./pages/Support'));
const BlogList = lazyPage(() => import('./pages/BlogList'));
const BlogArticle = lazyPage(() => import('./pages/BlogArticle'));
const BrowseVehicles = lazyPage(() => import('./pages/BrowseVehicles'));
const VehicleDetail = lazyPage(() => import('./pages/VehicleDetail'));
const Services = lazyPage(() => import('./pages/Services'));
const Enquire = lazyPage(() => import('./pages/Enquire'));
const RoutesHub = lazyPage(() => import('./pages/Routes'));
const Fares = lazyPage(() => import('./pages/Fares'));
const Fleet = lazyPage(() => import('./pages/Fleet'));
const Tours = lazyPage(() => import('./pages/Tours'));
const Contact = lazyPage(() => import('./pages/Contact'));
const DriverProfile = lazyPage(() => import('./pages/DriverProfile'));

// Guards a route by auth + optional role list.
function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingBlock />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  const location = useLocation();
  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      <Analytics />
      <SessionExpired />
      <Navbar />
      <LanguageSync />
      {!location.pathname.startsWith('/t/') && <LanguageChooser />}
      <AnnouncementBanner />
      <EnablePush />
      <main className="flex-1 pb-16 md:pb-0">
        <ErrorBoundary resetKey={location.pathname}>
        <Suspense fallback={<LoadingBlock />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          {/* Public, no-login shared trip tracking */}
          <Route path="/t/:token" element={<SharedTrip />} />
          <Route path="/install" element={<InstallApp />} />
          <Route path="/vehicles" element={<BrowseVehicles />} />
          <Route path="/vehicles/:id" element={<VehicleDetail />} />
          <Route path="/drive" element={<ForDrivers />} />
          <Route path="/how-it-works" element={<HowItWorks />} />
          <Route path="/services" element={<Services />} />
          <Route path="/enquire" element={<Enquire />} />
          <Route path="/routes" element={<RoutesHub />} />
          <Route path="/fares" element={<Fares />} />
          <Route path="/fleet" element={<Fleet />} />
          <Route path="/tours" element={<Tours />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="/d/:id" element={<DriverProfile />} />
          <Route path="/destinations" element={<Destinations />} />
          <Route path="/destinations/:slug" element={<DestinationDetail />} />
          <Route path="/terms" element={<Terms />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="/cancellation-refund" element={<CancellationRefund />} />
          <Route path="/about" element={<AboutUs />} />
          <Route path="/blog" element={<BlogList />} />
          <Route path="/blog/:slug" element={<BlogArticle />} />
          <Route
            path="/refer"
            element={
              <Protected>
                <Refer />
              </Protected>
            }
          />
          <Route
            path="/account"
            element={
              <Protected>
                <Account />
              </Protected>
            }
          />
          <Route
            path="/account/password"
            element={
              <Protected>
                <ChangePassword />
              </Protected>
            }
          />
          <Route
            path="/support"
            element={
              <Protected>
                <Support />
              </Protected>
            }
          />

          {/* Public: guests can build a booking + see fares. Auth is required
              only at the final "Request trip" submit (handled inside RiderBook). */}
          <Route path="/book" element={<RiderBook />} />
          <Route
            path="/trips"
            element={
              <Protected>
                <MyTrips />
              </Protected>
            }
          />
          <Route
            path="/driver"
            element={
              <Protected roles={['driver']}>
                <DriverDashboard />
              </Protected>
            }
          />
          <Route
            path="/admin"
            element={
              <Protected roles={['admin']}>
                <AdminDashboard />
              </Protected>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </Suspense>
        </ErrorBoundary>
      </main>
      <Footer />
      <BottomNav />
      <WhatsAppHelp />
    </div>
  );
}
