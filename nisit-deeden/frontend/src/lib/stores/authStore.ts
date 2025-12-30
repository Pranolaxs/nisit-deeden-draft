import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { User, RoleCode } from '@/types';
import authApi from '@/lib/api/auth';

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // Actions
  setUser: (user: User | null) => void;
  setToken: (token: string | null) => void;
  login: (provider: 'google' | 'ku') => Promise<void>;
  handleCallback: (provider: string, code: string) => Promise<void>;
  logout: () => Promise<void>;
  fetchCurrentUser: () => Promise<void>;
  hasRole: (roleCode: RoleCode) => boolean;
  hasAnyRole: (roleCodes: RoleCode[]) => boolean;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      setUser: (user) => set({ user, isAuthenticated: !!user }),

      setToken: (token) => {
        if (token) {
          localStorage.setItem('token', token);
        } else {
          localStorage.removeItem('token');
        }
        set({ token });
      },

      login: async (provider) => {
        try {
          set({ isLoading: true, error: null });
          const url = await authApi.getLoginUrl(provider);
          window.location.href = url;
        } catch (error) {
          set({ error: 'Failed to initiate login', isLoading: false });
          throw error;
        }
      },

      handleCallback: async (provider, code) => {
        try {
          set({ isLoading: true, error: null });
          const { user, token } = await authApi.handleCallback(provider, code);
          set({
            user,
            token,
            isAuthenticated: true,
            isLoading: false,
          });
        } catch (error) {
          set({ error: 'Login failed', isLoading: false });
          throw error;
        }
      },

      logout: async () => {
        try {
          await authApi.logout();
        } catch {
          // Ignore logout errors
        } finally {
          localStorage.removeItem('token');
          set({
            user: null,
            token: null,
            isAuthenticated: false,
          });
        }
      },

      fetchCurrentUser: async () => {
        const token = get().token || localStorage.getItem('token');
        if (!token) {
          set({ isAuthenticated: false, user: null });
          return;
        }

        try {
          set({ isLoading: true });
          const user = await authApi.getCurrentUser();
          set({ user, isAuthenticated: true, isLoading: false });
        } catch {
          localStorage.removeItem('token');
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
          });
        }
      },

      hasRole: (roleCode) => {
        const user = get().user;
        if (!user) return false;
        return user.roles.some((ur) => ur.role.code === roleCode);
      },

      hasAnyRole: (roleCodes) => {
        const user = get().user;
        if (!user) return false;
        return user.roles.some((ur) => roleCodes.includes(ur.role.code));
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'auth-storage',
      partialize: (state) => ({ token: state.token }),
    }
  )
);

export default useAuthStore;
