import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/layout/AppLayout';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import ClientDetail from './pages/ClientDetail';
import Dossiers from './pages/Dossiers';
import Calendrier from './pages/Calendrier';
import Appels from './pages/Appels';
import Taches from './pages/Taches';
import Documents from './pages/Documents';
import Statistiques from './pages/Statistiques';
import Assistant from './pages/Assistant';
import Parametres from './pages/Parametres';
import NotFound from './pages/NotFound';
import { RequireAuth, RequireGuest, RequireWorkspace } from './components/auth/ProtectedRoute';
import AdminLayout from './components/admin/AdminLayout';
import WorkspaceLayout from './components/layout/WorkspaceLayout';
import LoginPortal from './pages/auth/LoginPortal';
import { ChangePasswordPage, InvitationPage, ResetPasswordPage, SetupPasswordPage } from './pages/auth/AuthFlows';
import AdminDashboard from './pages/admin/AdminDashboard';
import WorkspacesPage from './pages/admin/Workspaces';
import CreateWorkspacePage from './pages/admin/CreateWorkspace';
import WorkspaceCustomizationPage from './pages/admin/WorkspaceCustomization';
import { AdministratorsPage, UsersPage } from './pages/admin/Users';
import AccessManagementPage from './pages/admin/AccessManagement';
import ActivityLogsPage from './pages/admin/ActivityLogs';
import GlobalStatisticsPage from './pages/admin/GlobalStatistics';
import PlatformSettingsPage from './pages/admin/PlatformSettings';
import GenericModulePage from './pages/GenericModulePage';
import { useAuth } from './store/auth';

const workspaceRoles = ['WORKSPACE OWNER', 'WORKSPACE ADMIN', 'STANDARD USER'] as const;

function AppRoutes() {
  const initialize = useAuth((state) => state.initialize);

  useEffect(() => {
    initialize();
  }, [initialize]);

  return (
    <Routes>
      <Route path="/login" element={<RequireGuest><LoginPortal /></RequireGuest>} />
      <Route path="/setup-password/:token" element={<SetupPasswordPage />} />
      <Route path="/reset-password/:token" element={<ResetPasswordPage />} />
      <Route path="/invitation/:token" element={<InvitationPage />} />
      <Route path="/change-password" element={<RequireAuth><ChangePasswordPage /></RequireAuth>} />

      <Route element={<RequireAuth roles={['SUPER ADMIN']}><AdminLayout /></RequireAuth>}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/workspaces" element={<WorkspacesPage />} />
        <Route path="/admin/create-workspace" element={<CreateWorkspacePage />} />
        <Route path="/admin/customization" element={<WorkspaceCustomizationPage />} />
        <Route path="/admin/administrators" element={<AdministratorsPage />} />
        <Route path="/admin/users" element={<UsersPage />} />
        <Route path="/admin/access" element={<AccessManagementPage />} />
        <Route path="/admin/logs" element={<ActivityLogsPage />} />
        <Route path="/admin/statistics" element={<GlobalStatisticsPage />} />
        <Route path="/admin/settings" element={<PlatformSettingsPage />} />
      </Route>

      <Route path="/workspace/:slug" element={<RequireWorkspace><WorkspaceLayout /></RequireWorkspace>}>
        <Route index element={<GenericModulePage />} />
        <Route path=":module" element={<GenericModulePage />} />
      </Route>

      <Route element={<RequireAuth roles={[...workspaceRoles]} tenantSlug="cabinet-fatma-arfaoui"><AppLayout /></RequireAuth>}>
        <Route index element={<Dashboard />} />
        <Route path="clients" element={<Clients />} />
        <Route path="clients/:clientId" element={<ClientDetail />} />
        <Route path="dossiers" element={<Dossiers />} />
        <Route path="calendrier" element={<Calendrier />} />
        <Route path="appels" element={<Appels />} />
        <Route path="taches" element={<Taches />} />
        <Route path="documents" element={<Documents />} />
        <Route path="statistiques" element={<Statistiques />} />
        <Route path="assistant" element={<Assistant />} />
        <Route path="parametres" element={<Parametres />} />
        <Route path="404" element={<NotFound />} />
        <Route path="*" element={<Navigate to="/404" replace />} />
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AppRoutes />
    </BrowserRouter>
  );
}
