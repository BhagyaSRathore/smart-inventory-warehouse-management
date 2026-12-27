import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth as useClerkAuth, useUser as useClerkUser } from '@clerk/react';
import {
  fetchCurrentUser,
  getCurrentUser,
  login as loginRequest,
  logout as clearSession,
  registerAuthTokenGetter,
} from '../services/api';

const AuthContext = createContext(null);

function mapClerkUser(clerkUser) {
  if (!clerkUser) return null;
  const email = clerkUser.primaryEmailAddress?.emailAddress || clerkUser.emailAddresses?.[0]?.emailAddress || '';
  const name = clerkUser.fullName || [clerkUser.firstName, clerkUser.lastName].filter(Boolean).join(' ') || clerkUser.username || email;
  const role = clerkUser.publicMetadata?.role || 'WAREHOUSE_MANAGER';

  return {
    id: clerkUser.id,
    clerkId: clerkUser.id,
    email,
    username: clerkUser.username || email.split('@')[0] || '',
    name,
    role,
    phone: clerkUser.primaryPhoneNumber?.phoneNumber || '',
    imageUrl: clerkUser.imageUrl || '',
  };
}

function ClerkAuthProvider({ children }) {
  const { isLoaded, isSignedIn, getToken, signOut } = useClerkAuth();
  const { user: clerkUser } = useClerkUser();
  const [backendUser, setBackendUser] = useState(null);
  const [syncing, setSyncing] = useState(false);

  useEffect(() => {
    registerAuthTokenGetter(() => getToken());
    return () => registerAuthTokenGetter(null);
  }, [getToken]);

  useEffect(() => {
    let active = true;

    const syncUser = async () => {
      if (!isLoaded) return;

      if (!isSignedIn || !clerkUser) {
        if (active) {
          setBackendUser(null);
          localStorage.removeItem('user');
          localStorage.removeItem('token');
        }
        return;
      }

      const fallbackUser = mapClerkUser(clerkUser);
      if (active) {
        setBackendUser((prev) => prev || fallbackUser);
        localStorage.setItem('user', JSON.stringify(fallbackUser));
        setSyncing(true);
      }

      try {
        const remoteUser = await fetchCurrentUser();
        if (active && remoteUser) {
          const merged = {
            ...fallbackUser,
            ...remoteUser,
            imageUrl: fallbackUser.imageUrl || remoteUser.imageUrl || '',
          };
          setBackendUser(merged);
          localStorage.setItem('user', JSON.stringify(merged));
          window.dispatchEvent(new CustomEvent('auth:login', { detail: merged }));
        }
      } catch {
        // Keep Clerk user profile if backend is temporarily unreachable
      } finally {
        if (active) {
          setSyncing(false);
        }
      }
    };

    syncUser();

    return () => {
      active = false;
    };
  }, [isLoaded, isSignedIn, clerkUser]);

  const logout = async () => {
    clearSession();
    setBackendUser(null);
    await signOut({ redirectUrl: '/login' });
  };

  const value = useMemo(
    () => ({
      user: isSignedIn ? backendUser || mapClerkUser(clerkUser) : null,
      token: null,
      isAuthenticated: Boolean(isLoaded && isSignedIn),
      loading: !isLoaded || (isSignedIn && syncing && !backendUser),
      isClerkEnabled: true,
      getToken,
      login: async () => {
        throw new Error('Please sign in using Clerk.');
      },
      logout,
    }),
    [isLoaded, isSignedIn, backendUser, clerkUser, syncing, getToken],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

function LegacyAuthProvider({ children }) {
  const [user, setUser] = useState(() => getCurrentUser());
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [isAuthenticated, setIsAuthenticated] = useState(() => !!localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    registerAuthTokenGetter(null);
    setUser(getCurrentUser());
    setToken(localStorage.getItem('token'));
    setIsAuthenticated(!!localStorage.getItem('token'));
    setLoading(false);
  }, []);

  useEffect(() => {
    const handleAuthLogin = (event) => {
      if (event?.detail) {
        setUser(event.detail);
        return;
      }

      setUser(getCurrentUser());
      setToken(localStorage.getItem('token'));
      setIsAuthenticated(!!localStorage.getItem('token'));
    };

    const handleAuthLogout = () => {
      setUser(null);
      setToken(null);
      setIsAuthenticated(false);
    };

    window.addEventListener('auth:login', handleAuthLogin);
    window.addEventListener('auth:logout', handleAuthLogout);

    return () => {
      window.removeEventListener('auth:login', handleAuthLogin);
      window.removeEventListener('auth:logout', handleAuthLogout);
    };
  }, []);

  const login = async (credentials) => {
    const response = await loginRequest(credentials);
    const authUser = response.user;
    const authToken = response.token;

    localStorage.setItem('token', authToken);
    localStorage.setItem('user', JSON.stringify(authUser));

    setToken(authToken);
    setUser(authUser);
    setIsAuthenticated(true);

    return response;
  };

  const logout = () => {
    clearSession();
    setToken(null);
    setUser(null);
    setIsAuthenticated(false);
  };

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated,
      loading,
      isClerkEnabled: false,
      getToken: async () => token,
      login,
      logout,
    }),
    [user, token, isAuthenticated, loading],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function AuthProvider({ clerkEnabled = false, children }) {
  if (clerkEnabled) {
    return <ClerkAuthProvider>{children}</ClerkAuthProvider>;
  }
  return <LegacyAuthProvider>{children}</LegacyAuthProvider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
}
