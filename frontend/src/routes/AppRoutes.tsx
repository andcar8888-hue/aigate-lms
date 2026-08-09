import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import HomePage from '../pages/HomePage';
import LoginPage from '../pages/LoginPage';
import ContactPage from '../pages/ContactPage';
import StudentDashboardPage from '../pages/StudentDashboardPage';
import ProfilePage from '../pages/ProfilePage';
import ProtectedRoute from '../components/ProtectedRoute';
import AdminRoute from '../components/AdminRoute';

// Code-split the two heaviest, least-visited branches: the course player
// (pulls in the YouTube IFrame API) and the whole admin section (only ever
// loaded by admins) — everyone else's initial bundle skips both.
const CourseDetailPage = lazy(() => import('../pages/CourseDetailPage'));
const LessonPlayerPage = lazy(() => import('../pages/LessonPlayerPage'));
const AdminLayout = lazy(() => import('../components/admin/AdminLayout'));
const AdminDashboardPage = lazy(() => import('../pages/admin/AdminDashboardPage'));
const AdminUsersPage = lazy(() => import('../pages/admin/AdminUsersPage'));
const AdminCoursesPage = lazy(() => import('../pages/admin/AdminCoursesPage'));
const AdminLessonsPage = lazy(() => import('../pages/admin/AdminLessonsPage'));
const AdminCategoriesPage = lazy(() => import('../pages/admin/AdminCategoriesPage'));
const AdminAnnouncementsPage = lazy(() => import('../pages/admin/AdminAnnouncementsPage'));
const AdminPricingPage = lazy(() => import('../pages/admin/AdminPricingPage'));
const AdminPromptCollectionPage = lazy(() => import('../pages/admin/AdminPromptCollectionPage'));

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center text-slate-400">Loading…</div>
  );
}

export default function AppRoutes() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute>
              <StudentDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/courses/:id"
          element={
            <ProtectedRoute>
              <CourseDetailPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lessons/:id/player"
          element={
            <ProtectedRoute>
              <LessonPlayerPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute>
              <ProfilePage />
            </ProtectedRoute>
          }
        />

        <Route
          path="/admin"
          element={
            <AdminRoute>
              <AdminLayout />
            </AdminRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="courses" element={<AdminCoursesPage />} />
          <Route path="courses/:courseId/lessons" element={<AdminLessonsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="announcements" element={<AdminAnnouncementsPage />} />
          <Route path="pricing" element={<AdminPricingPage />} />
          <Route path="prompt-collection" element={<AdminPromptCollectionPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
