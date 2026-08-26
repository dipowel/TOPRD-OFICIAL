import React, { useState } from 'react';
import { 
  X, 
  LogIn, 
  UserPlus,
  Mail, 
  Lock,
  Building2,
  Eye,
  EyeOff,
  Crown,
  AlertCircle,
  CheckCircle2,
  Loader2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { 
    signInWithGoogle, 
    registerWithEmailPassword,
    loginWithEmailPassword,
    authError,
    clearAuthError,
    isAuthenticating
  } = useAuth();

  // Mode: 'register' vs 'login'
  const [authMode, setAuthMode] = useState<'login' | 'register'>('register');
  
  // Form fields
  const [email, setEmail] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  
  // Local validation error
  const [formError, setFormError] = useState<string | null>(null);
  const [formSuccess, setFormSuccess] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleClose = () => {
    setFormError(null);
    setFormSuccess(null);
    clearAuthError();
    onClose();
  };

  const handleModeSwitch = (mode: 'login' | 'register') => {
    setAuthMode(mode);
    setFormError(null);
    setFormSuccess(null);
    clearAuthError();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFormSuccess(null);
    clearAuthError();

    if (!email.trim() || !email.includes('@')) {
      setFormError('Por favor ingresa un correo electrónico válido.');
      return;
    }

    if (!password) {
      setFormError('Por favor ingresa tu contraseña.');
      return;
    }

    if (password.length < 6) {
      setFormError('La contraseña debe tener un mínimo de 6 caracteres.');
      return;
    }

    if (authMode === 'register') {
      if (!displayName.trim()) {
        setFormError('Por favor ingresa tu nombre o nombre comercial de tu marca.');
        return;
      }
      if (password !== confirmPassword) {
        setFormError('Las contraseñas no coinciden. Por favor verifícalas.');
        return;
      }

      setSubmitting(true);
      const res = await registerWithEmailPassword(email.trim(), password, displayName.trim());
      setSubmitting(false);

      if (res.success) {
        setFormSuccess('¡Cuenta registrada exitosamente!');
        setTimeout(() => {
          handleClose();
        }, 600);
      } else if (res.error) {
        setFormError(res.error);
      }
    } else {
      // Login mode
      setSubmitting(true);
      const res = await loginWithEmailPassword(email.trim(), password);
      setSubmitting(false);

      if (res.success) {
        setFormSuccess('¡Sesión iniciada correctamente!');
        setTimeout(() => {
          handleClose();
        }, 600);
      } else if (res.error) {
        setFormError(res.error);
      }
    }
  };

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setFormSuccess(null);
    clearAuthError();
    try {
      await signInWithGoogle();
      handleClose();
    } catch (err: any) {
      setFormError(err?.message || 'Error al conectar con Google');
    }
  };

  return (
    <div 
      id="auth-modal-overlay"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div 
        id="auth-modal-container"
        className="relative w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl border border-white/15 bg-gradient-to-b from-[#131b2e] to-[#0a0e1a] p-5 sm:p-6 shadow-2xl space-y-5 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-10 w-10 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-400 shrink-0">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                {authMode === 'register' ? 'Crear Cuenta en TOP RD' : 'Iniciar Sesión'}
              </h3>
              <p className="text-[11px] text-slate-400">
                {authMode === 'register' 
                  ? 'Registra tu marca o perfil comercial para participar' 
                  : 'Ingresa con tu correo y contraseña'}
              </p>
            </div>
          </div>
          <button
            id="auth-modal-close-btn"
            onClick={handleClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Switch Mode: Iniciar Sesión vs Registrarse */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/50 border border-white/10 text-xs font-black">
          <button
            id="tab-auth-register"
            type="button"
            onClick={() => handleModeSwitch('register')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl transition-all cursor-pointer ${
              authMode === 'register' 
                ? 'bg-amber-400 text-slate-950 shadow-md font-black' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Registrarse</span>
          </button>

          <button
            id="tab-auth-login"
            type="button"
            onClick={() => handleModeSwitch('login')}
            className={`flex items-center justify-center gap-1.5 py-2.5 rounded-xl transition-all cursor-pointer ${
              authMode === 'login' 
                ? 'bg-amber-400 text-slate-950 shadow-md font-black' 
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <LogIn className="h-3.5 w-3.5" />
            <span>Iniciar Sesión</span>
          </button>
        </div>

        {/* Alerts / Error feedback */}
        {(formError || authError) && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-300 animate-in fade-in">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <div className="leading-relaxed">{formError || authError}</div>
          </div>
        )}

        {formSuccess && (
          <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-300 animate-in fade-in">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
            <div className="font-bold">{formSuccess}</div>
          </div>
        )}

        {/* Registration or Login Form */}
        <form onSubmit={handleSubmit} className="space-y-3.5">
          {/* Nombre o Nombre Comercial (only on register) */}
          {authMode === 'register' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Nombre o Nombre Comercial <span className="text-amber-400">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Building2 className="h-4 w-4" />
                </div>
                <input
                  id="auth-input-display-name"
                  type="text"
                  required
                  placeholder="ej. Chimi El Patriarca / Juan Pérez"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/40 pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              </div>
            </div>
          )}

          {/* Correo Electrónico */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Correo Electrónico <span className="text-amber-400">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Mail className="h-4 w-4" />
              </div>
              <input
                id="auth-input-email"
                type="email"
                required
                placeholder="ej. contacto@mimarcade.do"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
            </div>
          </div>

          {/* Contraseña */}
          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
              Contraseña {authMode === 'register' && <span className="text-slate-400 font-normal">(mínimo 6 caracteres)</span>} <span className="text-amber-400">*</span>
            </label>
            <div className="relative">
              <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <Lock className="h-4 w-4" />
              </div>
              <input
                id="auth-input-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-white/15 bg-black/40 pl-9 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-white cursor-pointer"
                title={showPassword ? 'Ocultar contraseña' : 'Ver contraseña'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Confirmar Contraseña (only on register) */}
          {authMode === 'register' && (
            <div className="space-y-1">
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-300">
                Confirmar Contraseña <span className="text-amber-400">*</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                  <Lock className="h-4 w-4" />
                </div>
                <input
                  id="auth-input-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/40 pl-9 pr-3 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none focus:ring-1 focus:ring-amber-400"
                />
              </div>
            </div>
          )}

          {/* Submit Button */}
          <button
            id="auth-submit-btn"
            type="submit"
            disabled={submitting || isAuthenticating}
            className="w-full flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-slate-950 font-black py-3 px-4 text-xs shadow-lg transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed mt-2"
          >
            {submitting || isAuthenticating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Procesando...</span>
              </>
            ) : authMode === 'register' ? (
              <>
                <UserPlus className="h-4 w-4" />
                <span>Registrarme y Entrar</span>
              </>
            ) : (
              <>
                <LogIn className="h-4 w-4" />
                <span>Entrar a TOP RD</span>
              </>
            )}
          </button>
        </form>

        {/* Separator */}
        <div className="relative flex items-center justify-center">
          <div className="w-full border-t border-white/10"></div>
          <span className="absolute bg-[#111728] px-3 text-[10px] font-bold uppercase tracking-wider text-slate-400">
            o también
          </span>
        </div>

        {/* Google Sign In option */}
        <button
          id="btn-google-signin"
          type="button"
          onClick={handleGoogleSignIn}
          disabled={isAuthenticating || submitting}
          className="w-full flex items-center justify-center gap-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-black py-3 px-4 text-xs shadow-md transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
            />
          </svg>
          <span>Continuar con Google</span>
        </button>

        {/* Toggle between register and login link */}
        <div className="text-center text-xs text-slate-400 pt-1">
          {authMode === 'register' ? (
            <p>
              ¿Ya tienes una cuenta registrada?{' '}
              <button
                type="button"
                onClick={() => handleModeSwitch('login')}
                className="text-amber-400 hover:text-amber-300 font-bold underline ml-1 cursor-pointer"
              >
                Inicia sesión aquí
              </button>
            </p>
          ) : (
            <p>
              ¿No tienes cuenta?{' '}
              <button
                type="button"
                onClick={() => handleModeSwitch('register')}
                className="text-amber-400 hover:text-amber-300 font-bold underline ml-1 cursor-pointer"
              >
                Regístrate gratis aquí
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
};


