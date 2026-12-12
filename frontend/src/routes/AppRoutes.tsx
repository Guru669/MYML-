import { lazy, Suspense, type ReactNode } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { FullPageLoader } from '../components/ui';
import { useAuth } from '../context/AuthContext';
import type { JSX } from 'react';

const LandingPage = lazy(() => import('../pages/LandingPage'));
const LoginPage = lazy(() => import('../pages/auth/LoginPage'));
const RegisterPage = lazy(() => import('../pages/auth/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('../pages/auth/ForgotPasswordPage'));
const ResetPasswordPage = lazy(() => import('../pages/auth/ResetPasswordPage'));
const VerifyOtpPage = lazy(() => import('../pages/auth/VerifyOtpPage'));
const ProfilePage = lazy(() => import('../pages/auth/ProfilePage'));
const DashboardPage = lazy(() => import('../pages/dashboard/DashboardPage'));
const DatasetsPage = lazy(() => import('../pages/datasets/DatasetsPage'));
const PreprocessingPage = lazy(() => import('../pages/preprocessing/PreprocessingPage'));
const TrainingPage = lazy(() => import('../pages/training/TrainingPage'));
const PythonLabPage = lazy(() => import('../pages/training/PythonLabPage'));
const AutoMLPage = lazy(() => import('../pages/training/AutoMLPage'));
const EvaluationPage = lazy(() => import('../pages/evaluation/EvaluationPage'));
const PredictionPage = lazy(() => import('../pages/prediction/PredictionPage'));
const VisualizationPage = lazy(() => import('../pages/visualization/VisualizationPage'));
const ReportsPage = lazy(() => import('../pages/reports/ReportsPage'));
const ModelsPage = lazy(() => import('../pages/models/ModelsPage'));
const MonitoringPage = lazy(() => import('../pages/models/MonitoringPage'));
const RecommendationPage = lazy(() => import('../pages/models/RecommendationPage'));
const SyntheticDataPage = lazy(() => import('../pages/labs/SyntheticDataPage'));
const StressTestingPage = lazy(() => import('../pages/labs/StressTestingPage'));
const FairnessPage = lazy(() => import('../pages/labs/FairnessPage'));
const ResearchScientistPage = lazy(() => import('../pages/labs/ResearchScientistPage'));
const KnowledgeGraphPage = lazy(() => import('../pages/labs/KnowledgeGraphPage'));
const DigitalTwinPage = lazy(() => import('../pages/labs/DigitalTwinPage'));
const MarketplacePage = lazy(() => import('../pages/labs/MarketplacePage'));
const AdminPage = lazy(() => import('../pages/admin/AdminPage'));
const SettingsPage = lazy(() => import('../pages/settings/SettingsPage'));

function Lazy({ children }: { children: ReactNode }) {
  return <Suspense fallback={<FullPageLoader />}>{children}</Suspense>;
}

function RequireAuth({ children }: { children: JSX.Element }) {
  const { isAuthenticated } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return children;
}

function PublicOnly({ children }: { children: JSX.Element }) {
  const { isAuthenticated } = useAuth();
  if (isAuthenticated) return <Navigate to="/app/dashboard" replace />;
  return children;
}

function RequireAdmin({ children }: { children: JSX.Element }) {
  const { user } = useAuth();
  if (user?.role !== 'Admin') return <Navigate to="/app/dashboard" replace />;
  return children;
}

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Lazy><LandingPage /></Lazy>} />

      <Route path="/login" element={<PublicOnly><Lazy><LoginPage /></Lazy></PublicOnly>} />
      <Route path="/register" element={<PublicOnly><Lazy><RegisterPage /></Lazy></PublicOnly>} />
      <Route path="/forgot-password" element={<Lazy><ForgotPasswordPage /></Lazy>} />
      <Route path="/reset-password" element={<Lazy><ResetPasswordPage /></Lazy>} />
      <Route path="/verify-otp" element={<Lazy><VerifyOtpPage /></Lazy>} />

      <Route
        path="/app"
        element={
          <RequireAuth>
            <DashboardLayout />
          </RequireAuth>
        }
      >
        <Route index element={<Navigate to="/app/dashboard" replace />} />
        <Route path="dashboard" element={<Lazy><DashboardPage /></Lazy>} />
        <Route path="datasets" element={<Lazy><DatasetsPage /></Lazy>} />
        <Route path="preprocessing" element={<Lazy><PreprocessingPage /></Lazy>} />
        <Route path="training" element={<Lazy><TrainingPage /></Lazy>} />
        <Route path="python-lab" element={<Lazy><PythonLabPage /></Lazy>} />
        <Route path="automl" element={<Lazy><AutoMLPage /></Lazy>} />
        <Route path="evaluation" element={<Lazy><EvaluationPage /></Lazy>} />
        <Route path="prediction" element={<Lazy><PredictionPage /></Lazy>} />
        <Route path="visualization" element={<Lazy><VisualizationPage /></Lazy>} />
        <Route path="reports" element={<Lazy><ReportsPage /></Lazy>} />
        <Route path="models" element={<Lazy><ModelsPage /></Lazy>} />
        <Route path="monitoring/:modelId" element={<Lazy><MonitoringPage /></Lazy>} />
        <Route path="recommendations" element={<Lazy><RecommendationPage /></Lazy>} />
        <Route path="synthetic-data" element={<Lazy><SyntheticDataPage /></Lazy>} />
        <Route path="stress-testing" element={<Lazy><StressTestingPage /></Lazy>} />
        <Route path="fairness" element={<Lazy><FairnessPage /></Lazy>} />
        <Route path="research" element={<Lazy><ResearchScientistPage /></Lazy>} />
        <Route path="knowledge-graph" element={<Lazy><KnowledgeGraphPage /></Lazy>} />
        <Route path="digital-twin" element={<Lazy><DigitalTwinPage /></Lazy>} />
        <Route path="marketplace" element={<Lazy><MarketplacePage /></Lazy>} />
        <Route path="admin" element={<RequireAdmin><Lazy><AdminPage /></Lazy></RequireAdmin>} />
        <Route path="settings" element={<Lazy><SettingsPage /></Lazy>} />
        <Route path="profile" element={<Lazy><ProfilePage /></Lazy>} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
