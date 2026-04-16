import { create } from 'zustand';
import type { User } from './mockDb';

interface AuthState {
    user: Omit<User, 'password'> | null;
    token: string | null;
    isAuthenticated: boolean;
    loginState: (user: Omit<User, 'password'>, token: string) => void;
    logoutState: () => void;
}

export const useAuthStore = create<AuthState>((set) => {
    // Try to load auth from localStorage
    const storedAuth = localStorage.getItem('savvyspaces_auth');
    const initialData = storedAuth ? JSON.parse(storedAuth) : { user: null, token: null };

    return {
        ...initialData,
        isAuthenticated: !!initialData.token,

        loginState: (user, token) => {
            localStorage.setItem('savvyspaces_auth', JSON.stringify({ user, token }));
            set({ user, token, isAuthenticated: true });
        },

        logoutState: () => {
            localStorage.removeItem('savvyspaces_auth');
            set({ user: null, token: null, isAuthenticated: false });
        }
    };
});
