import React, { useEffect, Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useLocation, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// Common Public Layout Components
import Navbar from '../components/common/Navbar';
import Footer from '../components/common/Footer';

// Landing Page (Eager for instant LCP)
import { Home } from '../pages/Home';

// Lazy-loaded Secondary Public Pages
const About = lazy(() => import('../pages/About'));
const Events = lazy(() => import('../pages/Events'));
const EventDetail = lazy(() => import('../pages/EventDetail'));
const QRVerifyAttendance = lazy(() => import('../pages/QRVerifyAttendance'));
const Team = lazy(() => import('../pages/Team'));
const Achievements = lazy(() => import('../pages/Achievements'));
const Gallery = lazy(() => import('../pages/Gallery'));
const GalleryDetail = lazy(() => import('../pages/GalleryDetail'));
const Certifications = lazy(() => import('../pages/Certifications'));
const Quizzes = lazy(() => import('../pages/Quizzes'));
const QuizAttempt = lazy(() => import('../pages/QuizAttempt'));
const QuizResult = lazy(() => import('../pages/QuizResult'));
const QuizLeaderboard = lazy(() => import('../pages/QuizLeaderboard'));
const Contact = lazy(() => import('../pages/Contact'));
const AdminLogin = lazy(() => import('../pages/AdminLogin'));

// Lazy-loaded Admin CMS Bundle (never downloaded by public visitors)
const AdminLayout = lazy(() => import('../layouts/AdminLayout'));
const AdminOverview = lazy(() => import('../pages/admin/AdminOverview'));
const AdminEvents = lazy(() => import('../pages/admin/AdminEvents'));
const AdminReportsDashboard = lazy(() => import('../pages/admin/AdminReportsDashboard'));
const AdminReportEditor = lazy(() => import('../pages/admin/AdminReportEditor'));
const AdminReportPreview = lazy(() => import('../pages/admin/AdminReportPreview'));
const AdminReportHistory = lazy(() => import('../pages/admin/AdminReportHistory'));
const AdminReportDetail = lazy(() => import('../pages/admin/AdminReportDetail'));
const AdminRegistrations = lazy(() => import('../pages/admin/AdminRegistrations'));
const AdminAttendance = lazy(() => import('../pages/admin/AdminAttendance'));
const AdminRefreshment = lazy(() => import('../pages/admin/AdminRefreshment'));
const AdminCertifications = lazy(() => import('../pages/admin/AdminCertifications'));
const AdminQuizzes = lazy(() => import('../pages/admin/AdminQuizzes'));
const AdminQuizEditor = lazy(() => import('../pages/admin/AdminQuizEditor'));
const AdminTeam = lazy(() => import('../pages/admin/AdminTeam'));
const AdminAchievements = lazy(() => import('../pages/admin/AdminAchievements'));
const AdminGallery = lazy(() => import('../pages/admin/AdminGallery'));
const AdminMessages = lazy(() => import('../pages/admin/AdminMessages'));

// Lazy-loaded Isolated Scan Desk Bundle (never downloaded by public visitors or main admin)
const DeskLogin = lazy(() => import('../pages/desk/DeskLogin'));
const DeskPortal = lazy(() => import('../pages/desk/DeskPortal'));

// Set to true whenever you want to re-enable the /admin/certifications route
const SHOW_CERTIFYHUB_ROUTE = false;

const RouteLoader = () => (
  <div
    className="min-h-[60vh] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-10 animate-pulse"
    aria-busy="true"
    aria-label="Loading page"
  >
    <span className="sr-only">Loading module...</span>

    {/* Heading skeleton */}
    <div className="space-y-3 max-w-2xl">
      <div className="h-3.5 w-28 rounded bg-slate-200 dark:bg-white/10" />
      <div className="h-9 w-3/4 rounded bg-slate-200 dark:bg-white/10" />
      <div className="h-4 w-full max-w-lg rounded bg-slate-200/80 dark:bg-white/5" />
    </div>

    {/* 3-column cards skeleton */}
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[0, 1, 2].map((item) => (
        <div
          key={item}
          className="border border-slate-200 dark:border-white/10 bg-white dark:bg-[#1B2230] p-6 space-y-4"
        >
          <div className="aspect-[16/9] w-full bg-slate-200 dark:bg-white/10" />
          <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-white/10" />
          <div className="space-y-2">
            <div className="h-3 w-full rounded bg-slate-200/80 dark:bg-white/5" />
            <div className="h-3 w-4/5 rounded bg-slate-200/80 dark:bg-white/5" />
          </div>
          <div className="h-9 w-32 bg-slate-200 dark:bg-white/10" />
        </div>
      ))}
    </div>
  </div>
);

// Scroll to top helper (preserve hash anchor scrolling when navigating to a specific section)
export const ScrollToTop = () => {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (!hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash]);
  return null;
};

// Public Layout Container with Adaptive Dark/Light Background
export const PublicLayout = () => {
  return (
    <div className="flex flex-col min-h-screen bg-[#F8FAFC] dark:bg-[#171C26] text-slate-900 dark:text-white font-sans selection:bg-[#A855F7] selection:text-white transition-colors">
      <Navbar />
      <main className="flex-1">
        <Suspense fallback={<RouteLoader />}>
          <Outlet />
        </Suspense>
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
        <p className="font-sans text-xs text-text-secondary">Validating admin credentials...</p>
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
      <div className="inline-block bg-[#1B2230] border border-white/20 px-4 py-1.5 font-sans text-xs font-semibold text-[#A855F7] mb-4">
        HTTP 404 • Resource not located
      </div>
      <h1 className="text-4xl md:text-6xl font-display font-bold text-white mb-4 tracking-tight">
        Page lost in <span className="text-[#A855F7]">cloud.</span>
      </h1>
      <p className="text-text-secondary text-sm max-w-md font-normal mb-8 leading-relaxed">
        The AWS resource, laboratory quest, or route you requested does not exist or has been relocated to another availability zone.
      </p>
      <a href="/" className="btn-primary">
        <span>Return to home station</span>
      </a>
    </div>
  );
};

export const AppRoutes = () => {
  return (
    <>
      <ScrollToTop />
      <Suspense fallback={<RouteLoader />}>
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
            <Route path="/gallery/:albumId" element={<GalleryDetail />} />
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
            <Route path="reports" element={<AdminReportsDashboard />} />
            <Route path="reports/new" element={<AdminReportEditor />} />
            <Route path="reports/history" element={<AdminReportHistory />} />
            <Route path="reports/:id" element={<AdminReportDetail />} />
            <Route path="reports/:id/edit" element={<AdminReportEditor />} />
            <Route path="reports/:id/preview" element={<AdminReportPreview />} />
            <Route path="registrations" element={<AdminRegistrations />} />
            <Route path="attendance" element={<AdminAttendance />} />
            <Route path="refreshment" element={<AdminRefreshment />} />
            <Route
              path="certifications"
              element={
                SHOW_CERTIFYHUB_ROUTE
                  ? <AdminCertifications />
                  : <Navigate to="/admin" replace />
              }
            />
            <Route path="quizzes" element={<AdminQuizzes />} />
            <Route path="quizzes/:id" element={<AdminQuizEditor />} />
            <Route path="team" element={<AdminTeam />} />
            <Route path="achievements" element={<AdminAchievements />} />
            <Route path="gallery" element={<AdminGallery />} />
            <Route path="messages" element={<AdminMessages />} />
          </Route>

          {/* Isolated Team Scan Desk Routes (auth validated inside DeskPortal via deskApi) */}
          <Route path="/desk/login" element={<DeskLogin />} />
          <Route path="/desk" element={<DeskPortal />} />
          <Route path="/desk/*" element={<Navigate to="/desk" replace />} />
        </Routes>
      </Suspense>
    </>
  );
};

export default AppRoutes;