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
import { Quizzes } from '../pages/Quizzes';
import { QuizAttempt } from '../pages/QuizAttempt';
import { QuizResult } from '../pages/QuizResult';
import { QuizLeaderboard } from '../pages/QuizLeaderboard';
import Contact from '../pages/Contact';
import AdminLogin from '../pages/AdminLogin';

// Admin CMS Layout and Pages
import AdminLayout from '../layouts/AdminLayout';
import AdminOverview from '../pages/admin/AdminOverview';
import AdminEvents from '../pages/admin/AdminEvents';
import AdminRegistrations from '../pages/admin/AdminRegistrations';
import AdminAttendance from '../pages/admin/AdminAttendance';
import AdminCertifications from '../pages/admin/AdminCertifications';
import AdminQuizzes from '../pages/admin/AdminQuizzes';
import AdminQuizEditor from '../pages/admin/AdminQuizEditor';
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

// Public Layout Container with Adaptive Dark/Light Background
export const PublicLayout = () => {
  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] dark:bg-[#171C26] text-slate-900 dark:text-white font-sans selection:bg-[#A855F7] selection:text-white transition-colors">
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
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#11151D] gap-4">
        <div className="w-10 h-10 border-2 border-white/20 border-t-[#A855F7] rounded-full animate-spin"></div>
        <p className="font-mono text-xs uppercase tracking-wider text-text-secondary">Validating Admin Credentials...</p>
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
    <div className="min-h-[70vh] flex flex-col items-center justify-center p-6 text-center bg-grid-pattern">
      <div className="inline-block bg-[#1B2230] border border-white/20 px-4 py-1.5 font-mono text-xs uppercase tracking-widest text-[#A855F7] mb-4">
        HTTP 404 • Resource Not Located
      </div>
      <h1 className="text-4xl md:text-6xl font-mono font-bold uppercase text-white mb-4 tracking-tight">
        PAGE LOST IN <span className="text-[#A855F7]">CLOUD.</span>
      </h1>
      <p className="text-text-secondary text-sm max-w-md font-normal mb-8 leading-relaxed">
        The AWS resource, laboratory quest, or route you requested does not exist or has been relocated to another availability zone.
      </p>
      <a
        href="/"
        className="btn-primary"
      >
        <span>Return to Home Station</span>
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
          <Route path="/quizzes" element={<Quizzes />} />
          <Route path="/quizzes/:quizId/result/:attemptId" element={<QuizResult />} />
          <Route path="/quizzes/:quizId/leaderboard" element={<QuizLeaderboard />} />
          <Route path="/contact" element={<Contact />} />
          <Route path="*" element={<NotFound />} />
        </Route>

        {/* Distraction-Free Standalone Quiz Attempt Engine */}
        <Route path="/quizzes/:quizId/attempt/:attemptId" element={<QuizAttempt />} />

        {/* Admin Login Route */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin/dashboard" element={<Navigate to="/admin" replace />} />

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
          <Route path="dashboard" element={<AdminOverview />} />
          <Route path="events" element={<AdminEvents />} />
          <Route path="registrations" element={<AdminRegistrations />} />
          <Route path="attendance" element={<AdminAttendance />} />
          <Route path="certifications" element={<AdminCertifications />} />
          <Route path="quizzes" element={<AdminQuizzes />} />
          <Route path="quizzes/:id" element={<AdminQuizEditor />} />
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
