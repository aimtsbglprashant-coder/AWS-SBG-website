import React, { useEffect } from 'react';
import { Routes, Route, Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Common Public Layout Components
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';

// Public Pages
import { Home } from '../pages/Home';
import { About } from '../pages/About';
import { Events } from '../pages/Events';
import { EventDetail } from '../pages/EventDetail';
import { QRVerifyAttendance } from '../pages/QRVerifyAttendance';
import { Team } from '../pages/Team';
import { Achievements } from '../pages/Achievements';
import { Gallery } from '../pages/Gallery';
import { Certifications } from '../pages/Certifications';
import Contact from '../pages/Contact';
import AdminLogin from '../pages/AdminLogin';

// Admin CMS Layout and Pages
import AdminLayout from '../layouts/AdminLayout';
import AdminOverview from '../pages/admin/AdminOverview';
import AdminEvents from '../pages/admin/AdminEvents';
import AdminRegistrations from '../pages/admin/AdminRegistrations';
import AdminAttendance from '../pages/admin/AdminAttendance';
import AdminCertifications from '../pages/admin/AdminCertifications';
import AdminTeam from '../pages/admin/AdminTeam';
import AdminAchievements from '../pages/admin/AdminAchievements';
import AdminGallery from '../pages/admin/AdminGallery';
import AdminMessages from '../pages/admin/AdminMessages';
import AdminContentSettings from '../pages/admin/AdminContentSettings';

// Scroll to top helper
export const ScrollToTop = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

// Public Layout Container
export const PublicLayout = () => {
  return (
    <div className="flex flex-col min-h-screen bg-bg-offwhite text-dark font-sans selection:bg-accent-lime selection:text-dark">
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

// Protected Admin Route Guard
export const ProtectedAdminRoute = ({ children }) => {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-bg-offwhite gap-3">
        <div className="w-12 h-12 border-4 border-primary border-t-accent-lime rounded-full animate-spin"></div>
        <p className="font-black text-xs uppercase tracking-wider text-dark">Validating Admin Access...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  return children;
};

// 404 Not Found Page
export const NotFound = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center">
      <div className="inline-block bg-accent-yellow border-2 border-dark px-4 py-1.5 rounded-full font-black text-xs uppercase tracking-wider shadow-neo-sm mb-4">
        HTTP 404
      </div>
      <h1 className="text-5xl md:text-7xl font-black uppercase text-dark mb-4">
        Page <span className="text-primary underline decoration-accent-lime">Lost in Cloud</span>
      </h1>
      <p className="text-dark/70 text-sm max-w-md font-medium mb-8">
        The AWS resource or route you requested does not exist or has been relocated to another availability zone.
      </p>
      <a
        href="/"
        className="bg-primary hover:bg-primary-dark text-white font-black uppercase text-xs tracking-wider px-6 py-3.5 rounded-xl border-3 border-dark shadow-neo hover:translate-x-0.5 hover:translate-y-0.5 transition-all"
      >
        Return to Home Station
      </a>
    </div>
  );
};

export const AppRoutes = () => {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public Website Routes */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Home />} />
          <Route path="/about" element={<About />} />
          <Route path="/events" element={<Events />} />
          <Route path="/events/:slug" element={<EventDetail />} />
          <Route path="/attendance/verify" element={<QRVerifyAttendance />} />
          <Route path="/team" element={<Team />} />
          <Route path="/achievements" element={<Achievements />} />
          <Route path="/gallery" element={<Gallery />} />
          <Route path="/certifications" element={<Certifications />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Admin Login Route */}
        <Route path="/admin/login" element={<AdminLogin />} />

        {/* Protected Admin CMS Routes */}
        <Route
          path="/admin"
          element={
            <ProtectedAdminRoute>
              <AdminLayout />
            </ProtectedAdminRoute>
          }
        >
          <Route index element={<AdminOverview />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="registrations" element={<AdminRegistrations />} />
          <Route path="attendance" element={<AdminAttendance />} />
          <Route path="certifications" element={<AdminCertifications />} />
          <Route path="team" element={<AdminTeam />} />
          <Route path="achievements" element={<AdminAchievements />} />
          <Route path="gallery" element={<AdminGallery />} />
          <Route path="messages" element={<AdminMessages />} />
          <Route path="settings" element={<AdminContentSettings />} />
        </Route>
      </Routes>
    </>
  );
};

export default AppRoutes;
