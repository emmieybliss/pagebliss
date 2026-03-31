import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import api from '@/lib/api';

const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      accessToken: null,
      refreshToken: null,
      loading: false,

      setTokens: (accessToken, refreshToken) => set({ accessToken, refreshToken }),

      login: async (email, password) => {
        set({ loading: true });
        try {
          const { data } = await api.post('/auth/login', { email, password });
          set({
            user: data.user,
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
            loading: false
          });
          return { success: true };
        } catch (err) {
          set({ loading: false });
          return { success: false, error: err.response?.data?.error || 'Login failed' };
        }
      },

      register: async (email, password, full_name) => {
        set({ loading: true });
        try {
          await api.post('/auth/register', { email, password, full_name });
          set({ loading: false });
          return { success: true };
        } catch (err) {
          set({ loading: false });
          return { success: false, error: err.response?.data?.error || 'Registration failed' };
        }
      },

      logout: async () => {
        try { await api.post('/auth/logout'); } catch (_) {}
        set({ user: null, accessToken: null, refreshToken: null });
      },

      fetchMe: async () => {
        try {
          const { data } = await api.get('/auth/me');
          set({ user: data });
          return data;
        } catch (_) {
          set({ user: null, accessToken: null, refreshToken: null });
        }
      },

      isAuthenticated: () => !!get().accessToken,
      isPro: () => ['pro', 'business'].includes(get().user?.plan),
      isBusiness: () => get().user?.plan === 'business'
    }),
    {
      name: 'pagebliss-auth',
      partialize: (state) => ({
        accessToken: state.accessToken,
        refreshToken: state.refreshToken,
        user: state.user
      })
    }
  )
);

export default useAuthStore;
