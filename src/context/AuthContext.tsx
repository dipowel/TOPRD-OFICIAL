import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut, 
  onAuthStateChanged 
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';
import { sounds } from '../utils/audio';
import { clearLocalUserSessionData } from '../utils/helpers';

export interface DbUserProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  photoUrl: string | null;
  role: 'superadmin' | 'admin' | 'user';
  createdAt: string;
}

interface AuthContextType {
  currentUser: User | null;
  dbUser: DbUserProfile | null;
  token: string | null;
  loading: boolean;
  isAuthenticating: boolean;
  authError: string | null;
  unauthorizedDomain: string | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signInAsOwnerDemo: () => void;
  signInWithCustomEmail: (email: string, displayName?: string) => void;
  signOut: () => Promise<void>;
  refreshToken: () => Promise<string | null>;
  clearAuthError: () => void;
}

const LOCAL_DEMO_USER_KEY = 'toprd_demo_user_session_v1';

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<DbUserProfile | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  // Sync token and db user details
  const syncUserData = async (user: User | null) => {
    if (!user) {
      setCurrentUser(null);
      setDbUser(null);
      setToken(null);
      setLoading(false);
      setIsAuthenticating(false);
      return;
    }

    try {
      const idToken = await user.getIdToken();
      setToken(idToken);
      setCurrentUser(user);

      // Verify or register with backend with a 6-second timeout to prevent hanging
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 6000);

      const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
      const res = await fetch(`${apiBase}/api/auth/me`, {
        headers: {
          Authorization: `Bearer ${idToken}`,
        },
        signal: controller.signal,
      }).catch((fetchErr) => {
        console.warn('Backend sync unreachable, using client auth state:', fetchErr);
        return null;
      });

      clearTimeout(timeoutId);

      if (res && res.ok) {
        const data = await res.json();
        setDbUser(data.user);
      } else {
        // Fallback profile if server sync is offline/slow
        const isOwner = user.email?.toLowerCase() === 'dipowelsantana15@gmail.com';
        setDbUser({
          id: 1,
          uid: user.uid,
          email: user.email || '',
          displayName: user.displayName || 'Usuario',
          photoUrl: user.photoURL || null,
          role: isOwner ? 'superadmin' : 'user',
          createdAt: new Date().toISOString(),
        });
      }
    } catch (err) {
      console.error('Error syncing auth user state:', err);
    } finally {
      setLoading(false);
      setIsAuthenticating(false);
    }
  };

  useEffect(() => {
    // Check if there is a local session (e.g. demo session or stored owner session)
    try {
      const savedDemo = localStorage.getItem(LOCAL_DEMO_USER_KEY);
      if (savedDemo) {
        const parsed = JSON.parse(savedDemo);
        if (parsed && parsed.email) {
          setDbUser(parsed);
          setLoading(false);
        }
      }
    } catch {}

    // Check if returning from a redirect authentication flow
    getRedirectResult(auth)
      .then((result) => {
        if (result && result.user) {
          syncUserData(result.user);
        }
      })
      .catch((err) => {
        console.warn('Redirect sign-in error:', err);
        if (err?.code === 'auth/unauthorized-domain') {
          const hostname = window.location.hostname;
          setUnauthorizedDomain(hostname);
          setAuthError(`El dominio "${hostname}" no está en los Dominios Autorizados de Firebase. Agrégalo en Authentication > Settings > Authorized domains.`);
        }
      });

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        try {
          localStorage.removeItem(LOCAL_DEMO_USER_KEY);
        } catch {}
        syncUserData(user);
      } else {
        // If no firebase user, but demo session active, don't clear
        const savedDemo = localStorage.getItem(LOCAL_DEMO_USER_KEY);
        if (savedDemo) {
          try {
            setDbUser(JSON.parse(savedDemo));
          } catch {}
        } else {
          syncUserData(null);
        }
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const signInAsOwnerDemo = () => {
    sounds.playSuccess();
    const demoOwner: DbUserProfile = {
      id: 1,
      uid: 'owner-local-admin-uid',
      email: 'dipowelsantana15@gmail.com',
      displayName: 'Dipowel Santana (Propietario / Superadmin)',
      photoUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
      role: 'superadmin',
      createdAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(LOCAL_DEMO_USER_KEY, JSON.stringify(demoOwner));
    } catch {}
    setDbUser(demoOwner);
    setAuthError(null);
    setUnauthorizedDomain(null);
  };

  const signInWithCustomEmail = (email: string, displayName?: string) => {
    sounds.playSuccess();
    const isOwner = email.trim().toLowerCase() === 'dipowelsantana15@gmail.com';
    const profile: DbUserProfile = {
      id: Date.now(),
      uid: `custom-${Date.now()}`,
      email: email.trim(),
      displayName: displayName || (isOwner ? 'Dipowel Santana (Propietario)' : email.split('@')[0]),
      photoUrl: null,
      role: isOwner ? 'superadmin' : 'user',
      createdAt: new Date().toISOString(),
    };
    try {
      localStorage.setItem(LOCAL_DEMO_USER_KEY, JSON.stringify(profile));
    } catch {}
    setDbUser(profile);
    setAuthError(null);
    setUnauthorizedDomain(null);
  };

  const signInWithGoogle = async () => {
    setAuthError(null);
    setUnauthorizedDomain(null);
    setIsAuthenticating(true);

    const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);

    try {
      sounds.playDing();

      // On mobile devices or within restrictive frames, redirect is smoother and does not freeze popups
      if (isMobile) {
        await signInWithRedirect(auth, googleAuthProvider);
        return;
      }

      // Try popup on desktop
      const result = await signInWithPopup(auth, googleAuthProvider);
      await syncUserData(result.user);
      sounds.playSuccess();
    } catch (err: any) {
      setIsAuthenticating(false);

      // User closed the popup or cancelled the sign-in request
      if (
        err?.code === 'auth/popup-closed-by-user' ||
        err?.code === 'auth/cancelled-popup-request' ||
        err?.code === 'auth/user-cancelled' ||
        err?.message?.includes('popup-closed-by-user') ||
        err?.message?.includes('cancelled-popup-request')
      ) {
        return;
      }

      // If popup was blocked or failed due to browser restrictions, fallback automatically to redirect
      if (
        err?.code === 'auth/popup-blocked' ||
        err?.code === 'auth/operation-not-supported-in-this-environment' ||
        err?.message?.includes('popup')
      ) {
        console.warn('Popup blocked/failed, falling back to redirect flow...');
        try {
          await signInWithRedirect(auth, googleAuthProvider);
          return;
        } catch (redirectErr: any) {
          console.error('Redirect sign-in error:', redirectErr);
          setAuthError('No se pudo abrir la autenticación. Verifica si el navegador bloquea redirecciones.');
        }
        return;
      }

      if (err?.code === 'auth/unauthorized-domain') {
        const hostname = window.location.hostname;
        const msg = `El dominio "${hostname}" no está en los Dominios Autorizados de Firebase. Agrégalo en Authentication > Settings > Authorized domains.`;
        setUnauthorizedDomain(hostname);
        setAuthError(msg);
        console.error(msg);
        return;
      }

      console.warn('Google Sign-In:', err?.message || err);
      setAuthError(err?.message || 'Error al iniciar sesión con Google.');
    }
  };

  const signOut = async () => {
    try {
      await firebaseSignOut(auth).catch(() => {});
      localStorage.removeItem(LOCAL_DEMO_USER_KEY);
      clearLocalUserSessionData();
      setCurrentUser(null);
      setDbUser(null);
      setToken(null);
      sounds.playDing();
    } catch (err) {
      console.error('Sign Out Error:', err);
    }
  };

  const refreshToken = async () => {
    if (!auth.currentUser) return null;
    const newToken = await auth.currentUser.getIdToken(true);
    setToken(newToken);
    return newToken;
  };

  const clearAuthError = () => {
    setAuthError(null);
    setUnauthorizedDomain(null);
  };

  const isOwnerEmail = (currentUser?.email || dbUser?.email)?.toLowerCase() === 'dipowelsantana15@gmail.com';
  const isAdmin = isOwnerEmail || dbUser?.role === 'admin' || dbUser?.role === 'superadmin';
  const isSuperAdmin = isOwnerEmail || dbUser?.role === 'superadmin';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        dbUser,
        token,
        loading,
        isAuthenticating,
        authError,
        unauthorizedDomain,
        isAdmin,
        isSuperAdmin,
        signInWithGoogle,
        signInAsOwnerDemo,
        signInWithCustomEmail,
        signOut,
        refreshToken,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

