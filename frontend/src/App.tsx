import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { PageSkeleton } from "@/components/ui/feedback";
import { homeFor, useAuth } from "@/hooks/useAuth";
import { AppShell } from "@/layouts/AppShell";
import { RequireRole } from "@/layouts/RequireRole";
import { AttemptPage } from "@/pages/AttemptPage";
import { CatalogPage } from "@/pages/CatalogPage";
import { CertificatePage } from "@/pages/CertificatePage";
import { CourseDetailPage } from "@/pages/CourseDetailPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { LandingPage } from "@/pages/LandingPage";
import { LearningPage } from "@/pages/LearningPage";
import { LessonPage } from "@/pages/LessonPage";
import { LoginPage } from "@/pages/LoginPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { ProfilePage } from "@/pages/ProfilePage";
import { QuizPage } from "@/pages/QuizPage";

const TrainerDashboard = lazy(() => import("@/pages/trainer/TrainerDashboard"));
const TrainerCourses = lazy(() => import("@/pages/trainer/TrainerCourses"));
const CourseEditor = lazy(() => import("@/pages/trainer/CourseEditor"));
const LessonEditor = lazy(() => import("@/pages/trainer/LessonEditor"));
const QuizBuilder = lazy(() => import("@/pages/trainer/QuizBuilder"));
const CourseReportPage = lazy(() => import("@/pages/trainer/CourseReportPage"));
const AdminOverview = lazy(() => import("@/pages/admin/AdminOverview"));
const AdminUsers = lazy(() => import("@/pages/admin/AdminUsers"));
const AdminCourses = lazy(() => import("@/pages/admin/AdminCourses"));
const AdminCategories = lazy(() => import("@/pages/admin/AdminCategories"));
const AdminAudit = lazy(() => import("@/pages/admin/AdminAudit"));
const AdminSettings = lazy(() => import("@/pages/admin/AdminSettings"));

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <div className="p-8"><PageSkeleton /></div>;
  return user ? <Navigate to={homeFor(user.role)} replace /> : <LandingPage />;
}

export function App() {
  return (
    <Suspense fallback={<div className="p-8"><PageSkeleton /></div>}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireRole />}>
          <Route path="/certificates/:id" element={<CertificatePage />} />
          <Route path="/learn/:lessonId" element={<LessonPage />} />
          <Route element={<AppShell />}>
            <Route path="/courses" element={<CatalogPage />} />
            <Route path="/courses/:slug" element={<CourseDetailPage />} />
            <Route path="/quiz/:quizId" element={<QuizPage />} />
            <Route path="/attempts/:id" element={<AttemptPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
        </Route>
        <Route element={<RequireRole roles={["learner"]} />}>
          <Route element={<AppShell />}>
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/learning" element={<LearningPage />} />
          </Route>
        </Route>
        <Route element={<RequireRole roles={["trainer", "admin"]} />}>
          <Route element={<AppShell />}>
            <Route path="/trainer" element={<TrainerDashboard />} />
            <Route path="/trainer/courses" element={<TrainerCourses />} />
            <Route path="/trainer/courses/:id" element={<CourseEditor />} />
            <Route path="/trainer/courses/:id/report" element={<CourseReportPage />} />
            <Route path="/trainer/lessons/:id" element={<LessonEditor />} />
            <Route path="/trainer/quizzes/:id" element={<QuizBuilder />} />
          </Route>
        </Route>
        <Route element={<RequireRole roles={["admin"]} />}>
          <Route element={<AppShell />}>
            <Route path="/admin" element={<AdminOverview />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/courses" element={<AdminCourses />} />
            <Route path="/admin/categories" element={<AdminCategories />} />
            <Route path="/admin/audit" element={<AdminAudit />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
