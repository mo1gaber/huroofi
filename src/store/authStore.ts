import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Profile, UserRole } from '../types';

interface AuthState {
  user: Profile | null;
  role: UserRole | null;
  isLoading: boolean;
  setUser: (user: Profile | null) => void;
  setRole: (role: UserRole | null) => void;
  setLoading: (loading: boolean) => void;
  clearAuth: () => void;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      role: null,
      isLoading: true,
      setUser: (user) => set({ user, role: user?.role ?? null }),
      setRole: (role) => set({ role }),
      setLoading: (isLoading) => set({ isLoading }),
      clearAuth: () => set({ user: null, role: null, isLoading: false }),
    }),
    {
      name: 'edu-auth-storage',
      partialize: (state) => ({ user: state.user, role: state.role }),
    }
  )
);
