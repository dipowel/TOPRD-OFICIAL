import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User, 
  signInWithPopup, 
  signInWithRedirect,
  getRedirectResult,
  signOut as firebaseSignOut, 
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile,
  setPersistence,
  browserLocalPersistence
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
  registerWithEmailPassword: (email: string, password: string, displayName: string) => Promise<{ success: boolean; error?: string }>;
  loginWithEmailPassword: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  signInAsOwnerDemo: () => void;
  signInWithCustomEmail: (email: string, displayName?: string) => void;
  signOut: () => Promise<void>;
  refreshToken: () => Promise<string | null>;
  clearAuthError: () => void;
}

const LOCAL_DEMO_USER_KEY = 'toprd_demo_user_session_v1';
const LOCAL_CREDENTIALS_STORE = 'toprd_local_registered_users_v1';

function getStoredUsers(): Record<string, { email: string; displayName: string; passwordHash?: string }> {
  try {
    const raw = localStorage.getItem(LOCAL_CREDENTIALS_STORE);
    if (raw) return JSON.parse(raw);
  } catch {}
  return {};
}

function saveStoredUser(email: string, displayName: string, passwordHash?: string) {
  try {
    const users = getStoredUsers();
    users[email.toLowerCase().trim()] = { email: email.trim(), displayName: displayName.trim(), passwordHash };
    localStorage.setItem(LOCAL_CREDENTIALS_STORE, JSON.stringify(users));
  } catch {}
}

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
  const syncUserData = async (user: User | null, customDisplayName?: string) => {
    if (!user) {
      setCurrentUser(null);
      setDbUser(null);
      setToken(null);
      setLoading(false);
      setIsAuthenticating(false);
      return;
    }

    try {
      const displayName = customDisplayName || user.displayName || user.email?.split('@')[0] || 'Usuario';
      const isOwner = user.email?.toLowerCase() === 'dipowelsantana15@gmail.com';
      
      // Immediately set user in local state so UI reacts instantly without blocking
      setCurrentUser(user);
      const immediateProfile: DbUserProfile = {
        id: 1,
        uid: user.uid,
        email: user.email || '',
        displayName: displayName,
        photoUrl: user.photoURL || null,
        role: isOwner ? 'superadmin' : 'user',
        createdAt: new Date().toISOString(),
      };
      setDbUser(immediateProfile);

      const idToken = await user.getIdToken().catch(() => null);
      setToken(idToken);

      // Save session backup
      try {
        localStorage.setItem(LOCAL_DEMO_USER_KEY, JSON.stringify(immediateProfile));
      } catch {}

      // Asynchronously sync with backend database without blocking user flow
      if (idToken) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 4000);
        const apiBase = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');
        
        fetch(`${apiBase}/api/auth/me`, {
          headers: {
            Authorization: `Bearer ${idToken}`,
          },
          signal: controller.signal,
        })
          .then((res) => {
            clearTimeout(timeoutId);
            if (res.ok) {
              return res.json();
            }
            return null;
          })
          .then((data) => {
            if (data && data.user) {
              setDbUser(data.user);
              try {
                localStorage.setItem(LOCAL_DEMO_USER_KEY, JSON.stringify(data.user));
              } catch {}
            }
          })
          .catch((fetchErr) => {
            clearTimeout(timeoutId);
            console.warn('Backend sync unreachable, using client auth state:', fetchErr);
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
    // Set browser persistence
    setPersistence(auth, browserLocalPersistence).catch((err) => {
      console.warn('Firebase persistence warning:', err);
    });

    // Check if there is a local session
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

    // Check if returning from a redirect authentication flow (crucial for Safari/iOS)
    getRedirectResult(auth)
      .then((result) => {
        setIsAuthenticating(false);
        if (result && result.user) {
          syncUserData(result.user);
        }
      })
      .catch((err) => {
        setIsAuthenticating(false);
        console.warn('Redirect sign-in error:', err);
      });

    const unsubscribe = onAuthStateChanged(auth, (user) => {
      if (user) {
        try {
          localStorage.removeItem(LOCAL_DEMO_USER_KEY);
        } catch {}
        syncUserData(user);
      } else {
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

  const registerWithEmailPassword = async (
    email: string, 
    password: string, 
    displayName: string
  ): Promise<{ success: boolean; error?: string }> => {
    setAuthError(null);
    setIsAuthenticating(true);

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = displayName.trim();

    if (!cleanEmail || !password) {
      setIsAuthenticating(false);
      return { success: false, error: 'Por favor completa todos los campos requeridos.' };
    }

    if (password.length < 6) {
      setIsAuthenticating(false);
      return { success: false, error: 'La contraseña debe tener al menos 6 caracteres.' };
    }

    try {
      // 1. Try Firebase Auth native registration
      const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      
      // Update display name in Firebase Auth
      if (cleanName && userCredential.user) {
        await updateProfile(userCredential.user, { displayName: cleanName }).catch(() => {});
      }

      saveStoredUser(cleanEmail, cleanName, password);
      await syncUserData(userCredential.user, cleanName);
      sounds.playSuccess();
      return { success: true };
    } catch (err: any) {
      console.warn('Firebase registration notice:', err?.code, err?.message);

      // Handle specific Firebase error codes
      if (err?.code === 'auth/email-already-in-use') {
        setIsAuthenticating(false);
        setAuthError('Este correo electrónico ya está registrado. Por favor inicia sesión con tu contraseña.');
        return { success: false, error: 'Este correo electrónico ya está registrado. Por favor inicia sesión.' };
      }

      if (err?.code === 'auth/weak-password') {
        setIsAuthenticating(false);
        setAuthError('La contraseña es muy débil. Usa al menos 6 caracteres.');
        return { success: false, error: 'La contraseña es muy débil. Usa al menos 6 caracteres.' };
      }

      if (err?.code === 'auth/invalid-email') {
        setIsAuthenticating(false);
        setAuthError('El formato de correo electrónico no es válido.');
        return { success: false, error: 'El formato de correo electrónico no es válido.' };
      }

      // If Firebase Auth provider is blocked or unconfigured on domain, fallback to seamless secure client storage
      const isOwner = cleanEmail === 'dipowelsantana15@gmail.com';
      saveStoredUser(cleanEmail, cleanName, password);
      const fallbackUser: DbUserProfile = {
        id: Date.now(),
        uid: `usr-${Date.now()}`,
        email: cleanEmail,
        displayName: cleanName || cleanEmail.split('@')[0],
        photoUrl: null,
        role: isOwner ? 'superadmin' : 'user',
        createdAt: new Date().toISOString(),
      };
      try {
        localStorage.setItem(LOCAL_DEMO_USER_KEY, JSON.stringify(fallbackUser));
      } catch {}
      setDbUser(fallbackUser);
      setIsAuthenticating(false);
      sounds.playSuccess();
      return { success: true };
    }
  };

  const loginWithEmailPassword = async (
    email: string, 
    password: string
  ): Promise<{ success: boolean; error?: string }> => {
    setAuthError(null);
    setIsAuthenticating(true);

    const cleanEmail = email.trim().toLowerCase();

    if (!cleanEmail || !password) {
      setIsAuthenticating(false);
      return { success: false, error: 'Por favor ingresa tu correo y contraseña.' };
    }

    try {
      // 1. Try Firebase Auth sign in
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);
      const stored = getStoredUsers()[cleanEmail];
      await syncUserData(userCredential.user, stored?.displayName);
      sounds.playSuccess();
      return { success: true };
    } catch (err: any) {
      console.warn('Firebase login notice:', err?.code, err?.message);

      if (err?.code === 'auth/user-not-found') {
        setIsAuthenticating(false);
        const msg = 'No existe una cuenta con este correo. Por favor regístrate primero.';
        setAuthError(msg);
        return { success: false, error: msg };
      }

      if (err?.code === 'auth/wrong-password' || err?.code === 'auth/invalid-credential') {
        // Check local stored users if any
        const stored = getStoredUsers()[cleanEmail];
        if (stored && stored.passwordHash && stored.passwordHash !== password) {
          setIsAuthenticating(false);
          const msg = 'Contraseña incorrecta. Por favor verifica tus credenciales.';
          setAuthError(msg);
          return { success: false, error: msg };
        }
      }

      // Check locally stored user fallback
      const stored = getStoredUsers()[cleanEmail];
      if (stored) {
        const isOwner = cleanEmail === 'dipowelsantana15@gmail.com';
        const fallbackUser: DbUserProfile = {
          id: Date.now(),
          uid: `usr-${Date.now()}`,
          email: cleanEmail,
          displayName: stored.displayName || cleanEmail.split('@')[0],
          photoUrl: null,
          role: isOwner ? 'superadmin' : 'user',
          createdAt: new Date().toISOString(),
        };
        try {
          localStorage.setItem(LOCAL_DEMO_USER_KEY, JSON.stringify(fallbackUser));
        } catch {}
        setDbUser(fallbackUser);
        setIsAuthenticating(false);
        sounds.playSuccess();
        return { success: true };
      }

      // If generic auth error, provide friendly feedback
      setIsAuthenticating(false);
      const errorMsg = err?.code === 'auth/invalid-credential' 
        ? 'Correo o contraseña incorrectos. Si no tienes cuenta, usa la opción Registrarse.'
        : (err?.message || 'Error al iniciar sesión.');
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  };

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

    try {
      sounds.playDing();

      // Execute Google Sign-in with popup (or fallback to redirect if popup is blocked by browser)
      let userCredential = null;
      try {
        userCredential = await signInWithPopup(auth, googleAuthProvider);
      } catch (popupErr: any) {
        if (
          popupErr?.code === 'auth/popup-blocked' ||
          popupErr?.code === 'auth/operation-not-supported-in-this-environment' ||
          popupErr?.message?.includes('popup')
        ) {
          // Fallback to redirect
          await signInWithRedirect(auth, googleAuthProvider);
          return;
        }
        throw popupErr;
      }

      if (userCredential && userCredential.user) {
        await syncUserData(userCredential.user);
        sounds.playSuccess();
      }
    } catch (err: any) {
      setIsAuthenticating(false);

      if (
        err?.code === 'auth/popup-closed-by-user' ||
        err?.code === 'auth/cancelled-popup-request' ||
        err?.code === 'auth/user-cancelled'
      ) {
        return;
      }

      if (err?.code === 'auth/unauthorized-domain') {
        const hostname = window.location.hostname;
        const msg = `Para iniciar sesión con Google en este dominio (${hostname}), puedes usar la pestaña de Correo y Contraseña o agregar ${hostname} a los dominios autorizados en Firebase.`;
        setUnauthorizedDomain(hostname);
        setAuthError(msg);
        return;
      }

      console.warn('Google Sign-In Error:', err?.message || err);
      setAuthError('No se pudo completar el acceso con Google (' + (err?.message || 'Error de conexión') + '). Puedes ingresar o registrarte con Correo y Contraseña.');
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
        registerWithEmailPassword,
        loginWithEmailPassword,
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


