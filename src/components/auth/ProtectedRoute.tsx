import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../../store/auth';
import type { PlatformRole } from '../../types/platform';

export function LoadingScreen() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F6F7F9]">
      <div className="text-center">
        <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-[#E7EAF0] border-t-[#B99A62]" />
        <p className="mt-3 text-sm text-[#7B8493]">Chargement de votre espace…</p>
      </div>
    </div>
  );
}

interface RequireAuthProps {
  children?: ReactNode;
  roles?: PlatformRole[];
  tenantSlug?: string;
}

function destinationFor(role: PlatformRole | undefined, tenantSlug: string | null): string {
  if (role === 'SUPER ADMIN') return '/admin';
  if (tenantSlug === 'cabinet-fatma-arfaoui') return '/';
  if (tenantSlug) return `/workspace/${tenantSlug}`;
  return '/login';
}

export function RequireAuth({ children, roles, tenantSlug }: RequireAuthProps) {
  const { user, ready } = useAuth();
  const location = useLocation();

  if (!ready) return <LoadingScreen />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (user.mustChangePassword && location.pathname !== '/change-password') {
    return <Navigate to="/change-password" replace />;
  }
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={destinationFor(user.role, user.tenantSlug)} replace />;
  }
  if (tenantSlug && user.tenantSlug !== tenantSlug) {
    return <Navigate to={destinationFor(user.role, user.tenantSlug)} replace />;
  }

  return <>{children ?? <Outlet />}</>;
}

export function RequireWorkspace({ children }: { children?: ReactNode }) {
  const { slug = '' } = useParams();
  return (
    <RequireAuth roles={['WORKSPACE OWNER', 'WORKSPACE ADMIN', 'STANDARD USER']} tenantSlug={slug}>
      {children}
    </RequireAuth>
  );
}

export function RequireGuest({ children }: { children: ReactNode }) {
  const { user, ready } = useAuth();
  if (!ready) return <LoadingScreen />;
  if (user) return <Navigate to={destinationFor(user.role, user.tenantSlug)} replace />;
  return <>{children}</>;
}
