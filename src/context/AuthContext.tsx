import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { 
  User, 
  onAuthStateChanged, 
  signInWithPopup, 
  signInWithRedirect, 
  getRedirectResult, 
  GoogleAuthProvider, 
  signOut as firebaseSignOut,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updateProfile
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { api } from '../services/api';

interface DbUser {
  uid: string;
  email: string;
  displayName?: string;
  role?: string;
}

interface AuthContextType {
  currentUser: User | null;
  dbUser: DbUser | null;
  isAdmin: boolean;
  isSuperAdmin: boolean;
  loading: boolean;
  isAuthenticating: boolean;
  authError: string | null;
  unauthorizedDomain: string | null;
  signInWithGoogle: () => Promise<User | void>;
  registerWithEmailPassword: (email: string, pass: string, name: string) => Promise<{ success: boolean; error?: string }>;
  loginWithEmailPassword: (email: string, pass: string) => Promise<{ success: boolean; error?: string }>;
  signOut: () => Promise<void>;
  clearAuthError: () => void;
  signInAsOwnerDemo: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [dbUser, setDbUser] = useState<DbUser | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [unauthorizedDomain, setUnauthorizedDomain] = useState<string | null>(null);

  const clearAuthError = () => {
    setAuthError(null);
    setUnauthorizedDomain(null);
  };

  // Manejo de retorno de redirección para Safari
  useEffect(() => {
    getRedirectResult(auth)
      .then((result) => {
        if (result?.user) {
          setCurrentUser(result.user);
        }
      })
      .catch((err) => {
        console.warn('Redirect auth notice:', err);
      });
  }, []);

  // Escuchar estado de sesión de Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          // Token para el backend
          const token = await user.getIdToken();
          localStorage.setItem('toprd_token', token);

          // Verificar si es el correo Superadmin oficial
          const isSuperAdminEmail = 
            user.email === 'dipowelsantana15@gmail.com' || 
            user.email === 'dipoweldiego@gmail.com';

          setDbUser({
            uid: user.uid,
            email: user.email || '',
            displayName: user.displayName || '',
            role: isSuperAdminEmail ? 'superadmin' : 'user',
          });
        } catch (error) {
          console.error('Error fetching user token:', error);
        }
      } else {
        setDbUser(null);
        localStorage.removeItem('toprd_token');
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Inicio de sesión rápido con Google (Optimizado para Safari & Chrome)
  const signInWithGoogle = async () => {
    setIsAuthenticating(true);
    clearAuthError();
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      
      const result = await signInWithPopup(auth, provider);
      return result.user;
    } catch (err: any) {
      console.error('Google Auth Error:', err);

      // Si el navegador (Safari) bloquea el popup por seguridad ITP, ejecuta redirect instantáneo
      if (
        err.code === 'auth/popup-blocked' || 
        err.code === 'auth/popup-closed-by-user' || 
        err.code === 'auth/cancelled-popup-request'
      ) {
        const provider = new GoogleAuthProvider();
        await signInWithRedirect(auth, provider);
        return;
      }

      if (err.code === 'auth/unauthorized-domain') {
        const currentHostname = window.location.hostname;
        setUnauthorizedDomain(currentHostname);
        setAuthError(`El dominio "${currentHostname}" no está autorizado en Firebase Authentication.`);
      } else {
        setAuthError(err.message || 'Error al iniciar sesión con Google.');
      }
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Registro con Email y Contraseña
  const registerWithEmailPassword = async (email: string, pass: string, name: string) => {
    setIsAuthenticating(true);
    clearAuthError();
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, pass);
      await updateProfile(userCredential.user, { displayName: name });
      setCurrentUser(userCredential.user);
      return { success: true };
    } catch (err: any) {
      let msg = 'Error al registrar la cuenta.';
      if (err.code === 'auth/email-already-in-use') msg = 'Este correo electrónico ya está registrado.';
      if (err.code === 'auth/weak-password') msg = 'La contraseña debe tener al menos 6 caracteres.';
      if (err.code === 'auth/invalid-email') msg = 'El formato del correo es inválido.';
      setAuthError(msg);
      return { success: false, error: msg };
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Login con Email y Contraseña
  const loginWithEmailPassword = async (email: string, pass: string) => {
    setIsAuthenticating(true);
    clearAuthError();
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, pass);
      setCurrentUser(userCredential.user);
      return { success: true };
    } catch (err: any) {
      let msg = 'Error al iniciar sesión.';
      if (err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential') {
        msg = 'Correo electrónico o contraseña incorrectos.';
      }
      setAuthError(msg);
      return { success: false, error: msg };
    } finally {
      setIsAuthenticating(false);
    }
  };

  // Cerrar Sesión
  const signOut = async () => {
    try {
      await firebaseSignOut(auth);
      setCurrentUser(null);
      setDbUser(null);
      localStorage.removeItem('toprd_token');
    } catch (err) {
      console.error('Error signing out:', err);
    }
  };

  // Acceso de respaldo para el Propietario en caso de fallos de red
  const signInAsOwnerDemo = () => {
    const ownerUser = {
      uid: 'superadmin-dipowel',
      email: 'dipowelsantana15@gmail.com',
      displayName: 'Dipowel Santana',
      role: 'superadmin',
    };
    setDbUser(ownerUser);
    clearAuthError();
  };

  const isAdmin = dbUser?.role === 'admin' || dbUser?.role === 'superadmin';
  const isSuperAdmin = dbUser?.role === 'superadmin';

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        dbUser,
        isAdmin,
        isSuperAdmin,
        loading,
        isAuthenticating,
        authError,
        unauthorizedDomain,
        signInWithGoogle,
        registerWithEmailPassword,
        loginWithEmailPassword,
        signOut,
        clearAuthError,
        signInAsOwnerDemo,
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
