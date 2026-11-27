import { create } from 'zustand';
import { api } from '../lib/api';
import type { AuthResponse, PlatformUser, Tenant } from '../types/platform';

interface AuthState {
  user: PlatformUser | null;
  tenant: Tenant | null;
  ready: boolean;
  loading: boolean;
  error: string;

  initialize: () => Promise<void>;
  refresh: () => Promise<void>;
  login: (email: string, password: string, area: string, remember: boolean) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  setupPassword: (token: string, password: string) => Promise<AuthResponse>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  requestReset: (email: string) => Promise<string>;
  resetPassword: (token: string, password: string) => Promise<void>;
  acceptInvitation: (token: string, name: string, password: string) => Promise<AuthResponse>;
  clearError: () => void;
}

function messageOf(error: unknown): string {
  if (error instanceof Error) return error.message;
  return 'Une erreur est survenue.';
}

export const useAuth = create<AuthState>()((set, get) => {
  const applyAuth = (response: AuthResponse) => {
    set({ user: response.user, tenant: response.tenant, ready: true, error: '' });
    return response;
  };

  return {
    user: null,
    tenant: null,
    ready: false,
    loading: false,
    error: '',

    initialize: async () => {
      if (get().ready) return;
      set({ loading: true });
      try {
        applyAuth(await api.get<AuthResponse>('/api/auth/me'));
      } catch (error) {
        set({ user: null, tenant: null, error: messageOf(error) });
      } finally {
        set({ ready: true, loading: false });
      }
    },

    refresh: async () => {
      applyAuth(await api.get<AuthResponse>('/api/auth/me'));
    },

    login: async (email, password, area, remember) => {
      set({ loading: true, error: '' });
      try {
        const response = await api.post<AuthResponse>('/api/auth/login', { email, password, area, remember });
        return applyAuth(response);
      } catch (error) {
        set({ error: messageOf(error) });
        throw error;
      } finally {
        set({ loading: false });
      }
    },

    logout: async () => {
      try {
        await api.post('/api/auth/logout');
      } finally {
        set({ user: null, tenant: null, error: '' });
      }
    },

    setupPassword: async (token, password) => {
      set({ loading: true, error: '' });
      try {
        const response = await api.post<AuthResponse>('/api/auth/setup-password', { token, password });
        return applyAuth(response);
      } catch (error) {
        set({ error: messageOf(error) });
        throw error;
      } finally {
        set({ loading: false });
      }
    },

    changePassword: async (currentPassword, newPassword) => {
      set({ loading: true, error: '' });
      try {
        await api.post('/api/auth/change-password', { currentPassword, newPassword });
        await get().refresh();
      } catch (error) {
        set({ error: messageOf(error) });
        throw error;
      } finally {
        set({ loading: false });
      }
    },

    requestReset: async (email) => {
      const response = await api.post<{ message: string }>('/api/auth/request-reset', { email });
      return response.message;
    },

    resetPassword: async (token, password) => {
      set({ loading: true, error: '' });
      try {
        await api.post('/api/auth/reset-password', { token, password });
        set({ user: null, tenant: null });
      } catch (error) {
        set({ error: messageOf(error) });
        throw error;
      } finally {
        set({ loading: false });
      }
    },

    acceptInvitation: async (token, name, password) => {
      set({ loading: true, error: '' });
      try {
        const response = await api.post<AuthResponse>(`/api/invitations/${encodeURIComponent(token)}/accept`, { name, password });
        return applyAuth(response);
      } catch (error) {
        set({ error: messageOf(error) });
        throw error;
      } finally {
        set({ loading: false });
      }
    },

    clearError: () => set({ error: '' })
  };
});
