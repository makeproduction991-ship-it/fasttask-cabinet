export type PlatformRole = 'SUPER ADMIN' | 'WORKSPACE OWNER' | 'WORKSPACE ADMIN' | 'STANDARD USER';
export type WorkspaceStatus = 'Active' | 'Pending' | 'Suspended' | 'Archived';

export interface Tenant {
  id: string;
  slug: string;
  name: string;
  displayName: string;
  industry: string;
  description: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  country: string;
  status: WorkspaceStatus;
  logo: string | null;
  favicon: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  welcomeMessage: string;
  language: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  modules: string[];
  settings: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface PlatformUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: PlatformRole;
  status: 'Active' | 'Suspended' | 'Pending Setup';
  tenantId: string | null;
  tenantSlug: string | null;
  tenantName: string | null;
  mustChangePassword: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthResponse {
  user: PlatformUser | null;
  tenant: Tenant | null;
  redirect: string | null;
}

export interface Invitation {
  id: string;
  tenantId: string;
  tenantName?: string;
  tenantSlug?: string;
  email: string;
  name: string;
  role: PlatformRole;
  status: 'Pending' | 'Accepted' | 'Revoked' | 'Expired';
  expiresAt: string;
  createdAt: string;
  acceptedAt: string | null;
  token?: string;
}

export interface ActivityLog {
  id: string;
  actorId: string | null;
  actorName: string | null;
  actorEmail: string | null;
  tenantId: string | null;
  tenantName: string | null;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminOverview {
  totalWorkspaces: number;
  activeWorkspaces: number;
  pendingWorkspaces: number;
  suspendedWorkspaces: number;
  totalUsers: number;
  superAdmins: number;
  pendingInvitations: number;
  activityToday: number;
  recentWorkspaces: Tenant[];
  recentActivity: ActivityLog[];
}

export interface WorkspacePayload {
  name: string;
  slug: string;
  industry: string;
  description: string;
  email: string;
  adminEmail: string;
  adminName: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  country: string;
  status: WorkspaceStatus;
  logo: string | null;
  favicon: string | null;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  displayName: string;
  welcomeMessage: string;
  language: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  modules: string[];
  settings: Record<string, unknown>;
}

export interface TenantRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  [key: string]: unknown;
}
