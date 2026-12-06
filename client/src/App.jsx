import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import BottomNav from './components/BottomNav';
import ScrollToTop from './components/ScrollToTop';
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
import LoadingBlock from './components/LoadingBlock';
import ForDrivers from './pages/ForDrivers';
import HowItWorks from './pages/HowItWorks';
import ChangePassword from './pages/ChangePassword';
import Account from './pages/Account';
import RiderBook from './pages/RiderBook';
import MyTrips from './pages/MyTrips';
import DriverDashboard from './pages/DriverDashboard';
import AdminDashboard from './pages/AdminDashboard';
import SharedTrip from './pages/SharedTrip';
import InstallApp from './pages/InstallApp';
import Destinations from './pages/Destinations';
import Refer from './pages/Refer';
import DestinationDetail from './pages/DestinationDetail';
import Terms from './pages/legal/Terms';
import Privacy from './pages/legal/Privacy';
import CancellationRefund from './pages/legal/CancellationRefund';
import AboutUs from './pages/legal/AboutUs';
import Support from './pages/Support';
import BlogList from './pages/BlogList';
import BlogArticle from './pages/BlogArticle';
import BrowseVehicles from './pages/BrowseVehicles';
import VehicleDetail from './pages/VehicleDetail';
import Services from './pages/Services';
import Enquire from './pages/Enquire';
import RoutesHub from './pages/Routes';
import Fares from './pages/Fares';
import Fleet from './pages/Fleet';
import Contact from './pages/Contact';
import DriverProfile from './pages/DriverProfile';

// Guards a route by auth + optional role list.
function Protected({ children, roles }) {
  const { user, loading } = useAuth();
  if (loading) return <LoadingBlock />;
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <div className="min-h-screen flex flex-col">
      <ScrollToTop />
      <Analytics />
      <SessionExpired />
      <Navbar />
      <AnnouncementBanner />
      <EnablePush />
      <main className="flex-1 pb-16 md:pb-0">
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
      </main>
      <Footer />
      <BottomNav />
      <WhatsAppHelp />
    </div>
  );
}
