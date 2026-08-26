import React, { useState } from 'react';
import { 
  X, 
  LogIn, 
  Mail, 
  ShieldCheck, 
  Crown
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose }) => {
  const { 
    signInWithGoogle, 
    signInWithCustomEmail,
    authError
  } = useAuth();

  const [emailInput, setEmailInput] = useState('');
  const [nameInput, setNameInput] = useState('');
  const [activeTab, setActiveTab] = useState<'google' | 'email'>('google');

  if (!isOpen) return null;

  const handleCustomLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailInput.trim()) return;
    signInWithCustomEmail(emailInput.trim(), nameInput.trim() || undefined);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-in fade-in duration-200">
      <div 
        className="relative w-full max-w-md rounded-3xl border border-white/15 bg-gradient-to-b from-[#141b2d] to-[#0a0f1d] p-6 shadow-2xl space-y-6 text-white"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="h-9 w-9 rounded-2xl bg-amber-400/20 border border-amber-400/40 flex items-center justify-center text-amber-400">
              <Crown className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Iniciar Sesión en TOP RD</h3>
              <p className="text-[11px] text-slate-400">Acceso oficial a subastas y administración</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-black/40 border border-white/10 text-xs font-bold">
          <button
            onClick={() => setActiveTab('google')}
            className={`py-2 rounded-xl transition-all cursor-pointer ${
              activeTab === 'google' ? 'bg-white/15 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Google
          </button>
          <button
            onClick={() => setActiveTab('email')}
            className={`py-2 rounded-xl transition-all cursor-pointer ${
              activeTab === 'email' ? 'bg-white/15 text-white shadow' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Email / Directo
          </button>
        </div>

        {/* Tab 1: Google */}
        {activeTab === 'google' && (
          <div className="space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed text-center">
              Ingresa con tu cuenta de Google para verificar tus datos de subasta y participar de forma instantánea.
            </p>

            <button
              onClick={async () => {
                await signInWithGoogle();
                if (!authError) onClose();
              }}
              className="w-full flex items-center justify-center gap-3 rounded-2xl bg-white hover:bg-slate-100 text-slate-950 font-black py-3.5 px-4 text-sm shadow-xl transition-all active:scale-98 cursor-pointer"
            >
              <svg className="h-5 w-5" viewBox="0 0 24 24">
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
          </div>
        )}

        {/* Tab 2: Custom Email */}
        {activeTab === 'email' && (
          <form onSubmit={handleCustomLogin} className="space-y-4">
            <p className="text-xs text-slate-300 leading-relaxed">
              Ingresa tu correo para iniciar sesión en TOP RD:
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Correo Electrónico</label>
                <input
                  type="email"
                  required
                  placeholder="tucorreo@ejemplo.com"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-400 mb-1">Nombre o Marca (Opcional)</label>
                <input
                  type="text"
                  placeholder="ej. Mi Negocio RD"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  className="w-full rounded-xl border border-white/15 bg-black/30 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black py-3 px-4 text-xs shadow-lg transition-all cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              <span>Entrar al Sistema</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

