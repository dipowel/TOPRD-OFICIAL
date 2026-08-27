import React, { useState } from 'react';
import { 
  Menu, 
  Search, 
  Bell, 
  Crown, 
  ShieldAlert, 
  Sparkles, 
  X, 
  Flame, 
  HelpCircle, 
  FileText, 
  PhoneCall, 
  Building2, 
  LogIn, 
  LogOut, 
  ShieldCheck, 
  UserCheck,
  CheckCircle2,
  TrendingUp,
  Inbox
} from 'lucide-react';
import { sounds } from '../utils/audio';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { TopRDLogo } from './TopRDLogo';

interface NavbarProps {
  onOpenBidModal: () => void;
  onOpenAdminPanel: () => void;
  onOpenHowItWorks: () => void;
  onOpenSearch: () => void;
  onOpenTerms: () => void;
  onOpenContact: () => void;
  onOpenHallOfFame?: () => void;
  onOpenAuthModal?: () => void;
  isAdminMode: boolean;
  onToggleAdminMode: () => void;
  unreadNotificationsCount: number;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenBidModal,
  onOpenAdminPanel,
  onOpenHowItWorks,
  onOpenSearch,
  onOpenTerms,
  onOpenContact,
  onOpenHallOfFame,
  onOpenAuthModal,
  isAdminMode,
  onToggleAdminMode,
}) => {
  const [showNotifications, setShowNotifications] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const { currentUser, dbUser, isAdmin, isSuperAdmin, signInWithGoogle, signOut } = useAuth();
  const { notifications, unreadCount, markAllAsRead } = useNotifications();

  const effectiveUser = currentUser ? {
    displayName: currentUser.displayName,
    email: currentUser.email,
    photoUrl: currentUser.photoURL,
  } : dbUser ? {
    displayName: dbUser.displayName,
    email: dbUser.email,
    photoUrl: dbUser.photoUrl,
  } : null;

  const handleToggleNotifications = () => {
    if (!showNotifications) {
      markAllAsRead();
    }
    setShowNotifications(!showNotifications);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-white/[0.08] bg-[#070b14]/90 backdrop-blur-xl transition-all">
      <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Left: Mobile Menu Trigger + Logo */}
        <div className="flex items-center gap-3">
          <button
            id="mobile-menu-btn"
            onClick={() => {
              sounds.playDing();
              setIsMenuOpen(true);
            }}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            title="Abrir menú"
          >
            <Menu className="h-5 w-5" />
          </button>

          <a href="#" className="flex items-center group">
            <TopRDLogo variant="compact" size="sm" showTagline={false} theme="dark" />
          </a>
        </div>

        {/* Center: Live Round Badge */}
        <div className="hidden md:flex items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-950/40 px-3.5 py-1 text-xs text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.15)]">
          <Flame className="h-3.5 w-3.5 text-emerald-400 animate-pulse" />
          <span className="font-bold">Subasta En Vivo: Ronda #34</span>
        </div>

        {/* Right: Auth / Admin / Notifications */}
        <div className="flex items-center gap-2 sm:gap-3">
          
          {/* User Sign In / Profile status */}
          {effectiveUser ? (
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.05] pl-1 pr-3 py-1 text-xs">
                {effectiveUser.photoUrl ? (
                  <img src={effectiveUser.photoUrl} alt="Avatar" className="h-6 w-6 rounded-full object-cover" />
                ) : (
                  <div className="h-6 w-6 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center font-bold text-[10px]">
                    {effectiveUser.email?.[0].toUpperCase()}
                  </div>
                )}
                <div className="hidden sm:flex flex-col text-left">
                  <span className="text-[11px] font-bold text-white leading-tight truncate max-w-[100px]">
                    {effectiveUser.displayName || effectiveUser.email?.split('@')[0]}
                  </span>
                  <span className="text-[9px] text-amber-400 font-semibold leading-tight">
                    {isSuperAdmin ? 'Superadmin' : isAdmin ? 'Admin' : 'Usuario'}
                  </span>
                </div>
              </div>

              {/* Admin Panel button */}
              {isAdmin && (
                <button
                  onClick={onOpenAdminPanel}
                  className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-amber-400/20 border border-amber-400/50 px-2.5 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-400/30 transition-colors cursor-pointer"
                  title="Panel de Control Administrativo"
                >
                  <ShieldCheck className="h-3.5 w-3.5 text-amber-400" />
                  <span>Panel</span>
                </button>
              )}

              <button
                onClick={signOut}
                className="p-2 rounded-xl text-slate-400 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer"
                title="Cerrar Sesión"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => onOpenAuthModal ? onOpenAuthModal() : signInWithGoogle()}
              className="flex items-center gap-1.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 px-3 py-1.5 text-xs font-bold text-white transition-all active:scale-95 shadow-sm cursor-pointer"
              title="Iniciar Sesión"
            >
              <LogIn className="h-3.5 w-3.5 text-emerald-400" />
              <span className="hidden sm:inline">Iniciar Sesión</span>
              <span className="sm:hidden">Entrar</span>
            </button>
          )}

          {/* Search button */}
          <button
            id="nav-search-btn"
            onClick={onOpenSearch}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
            title="Buscar participantes"
          >
            <Search className="h-5 w-5" />
          </button>

          {/* Notification Bell */}
          <div className="relative">
            <button
              id="nav-notifications-btn"
              onClick={handleToggleNotifications}
              className="relative flex h-10 w-10 items-center justify-center rounded-xl text-slate-300 hover:bg-white/[0.08] hover:text-white transition-colors cursor-pointer"
              title="Notificaciones en vivo"
            >
              <Bell className="h-5 w-5" />
              {unreadCount > 0 && (
                <span className="absolute top-2 right-2 flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500 shadow-sm"></span>
                </span>
              )}
            </button>

            {/* Notification Dropdown */}
            {showNotifications && (
              <div 
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-white/15 bg-[#0e1628]/95 backdrop-blur-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.8)] z-50 space-y-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                      Notificaciones en Vivo 🇩🇴
                    </span>
                    {unreadCount > 0 && (
                      <span className="px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30 text-[10px] font-bold">
                        {unreadCount} nuevas
                      </span>
                    )}
                  </div>
                  <button 
                    onClick={() => setShowNotifications(false)}
                    className="text-xs text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                  {notifications.length === 0 ? (
                    <div className="py-8 text-center space-y-2">
                      <Inbox className="h-8 w-8 text-slate-600 mx-auto" />
                      <p className="text-xs text-slate-400">No hay notificaciones recientes</p>
                      <p className="text-[10px] text-slate-500">Aquí verás cuando aprueben tus pujas o cuando alguien supere tu puesto.</p>
                    </div>
                  ) : (
                    notifications.map((n) => (
                      <div 
                        key={n.id} 
                        className={`rounded-xl border p-3 text-xs transition-all ${
                          n.type === 'bid_approved'
                            ? 'border-emerald-500/30 bg-emerald-950/30 hover:bg-emerald-950/40'
                            : n.type === 'bid_created'
                            ? 'border-amber-500/30 bg-amber-950/30 hover:bg-amber-950/40'
                            : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-start gap-2">
                          {n.type === 'bid_approved' ? (
                            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                          ) : n.type === 'bid_created' ? (
                            <Sparkles className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                          ) : (
                            <TrendingUp className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className={`font-bold text-[12px] leading-snug ${
                              n.type === 'bid_approved' ? 'text-emerald-300' : n.type === 'bid_created' ? 'text-amber-300' : 'text-white'
                            }`}>
                              {n.title}
                            </div>
                            <div className="text-slate-300 text-[11px] mt-0.5 leading-relaxed">
                              {n.message}
                            </div>
                            <div className="text-[9px] text-slate-400 mt-1 font-mono">
                              {n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Reciente'}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

        </div>

      </div>

      {/* Slide-out Menu Drawer */}
      {isMenuOpen && (
        <div className="fixed inset-0 z-50 flex bg-black/80 backdrop-blur-md">
          <div className="w-full max-w-xs bg-[#090e1b] border-r border-white/10 p-6 flex flex-col justify-between shadow-2xl overflow-y-auto">
            <div className="space-y-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <TopRDLogo variant="compact" size="sm" showTagline={false} theme="dark" />
                <button
                  onClick={() => setIsMenuOpen(false)}
                  className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>

              {/* User Session Banner in Drawer */}
              {effectiveUser ? (
                <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/30 p-3.5 space-y-1">
                  <div className="flex items-center gap-2">
                    <UserCheck className="h-4 w-4 text-emerald-400" />
                    <span className="text-xs font-bold text-white">{effectiveUser.displayName || effectiveUser.email}</span>
                  </div>
                  <div className="text-[11px] text-amber-300 font-semibold">
                    Rol: {isSuperAdmin ? 'Superadministrador 👑' : isAdmin ? 'Administrador 🛡️' : 'Usuario'}
                  </div>
                </div>
              ) : (
                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    if (onOpenAuthModal) {
                      onOpenAuthModal();
                    } else {
                      signInWithGoogle();
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 rounded-2xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/15 px-4 py-3 text-xs font-bold text-white transition-colors cursor-pointer"
                >
                  <LogIn className="h-4 w-4 text-emerald-400" />
                  <span>Iniciar Sesión</span>
                </button>
              )}

              {/* Primary Action Button inside Drawer */}
              <button
                onClick={() => {
                  setIsMenuOpen(false);
                  onOpenBidModal();
                }}
                className="w-full flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-emerald-500 via-emerald-400 to-green-500 px-4 py-3.5 text-slate-950 font-black text-xs sm:text-sm shadow-[0_10px_25px_rgba(16,185,129,0.3)] transition-transform active:scale-95"
              >
                <Sparkles className="h-4 w-4" />
                <span>💰 Pujar por Visibilidad</span>
              </button>

              {/* Secondary Navigation Options */}
              <div className="space-y-1">
                <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Opciones & Información
                </div>

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenBidModal();
                  }}
                  className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/5 hover:text-emerald-400 transition-colors"
                >
                  <Building2 className="h-4 w-4 text-emerald-400 shrink-0" />
                  <span>Registrar Negocio / Perfil</span>
                </button>

                {onOpenHallOfFame && (
                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenHallOfFame();
                    }}
                    className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-amber-300 hover:bg-white/5 hover:text-amber-200 transition-colors"
                  >
                    <Crown className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>🏆 Hall de la Fama (Ganadores)</span>
                  </button>
                )}

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenHowItWorks();
                  }}
                  className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/5 hover:text-white transition-colors"
                >
                  <HelpCircle className="h-4 w-4 text-blue-400 shrink-0" />
                  <span>¿Cómo Funciona?</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenTerms();
                  }}
                  className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/5 hover:text-white transition-colors"
                >
                  <FileText className="h-4 w-4 text-amber-400 shrink-0" />
                  <span>Términos y Condiciones</span>
                </button>

                <button
                  onClick={() => {
                    setIsMenuOpen(false);
                    onOpenContact();
                  }}
                  className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-slate-200 hover:bg-white/5 hover:text-white transition-colors"
                >
                  <PhoneCall className="h-4 w-4 text-purple-400 shrink-0" />
                  <span>Contacto & Soporte</span>
                </button>
              </div>

              {/* Admin Section (SOLO visible para administradores y propietario) */}
              {isAdmin && (
                <div className="space-y-1 border-t border-white/10 pt-3">
                  <div className="px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                    Control Administrativo
                  </div>

                  <button
                    onClick={() => {
                      setIsMenuOpen(false);
                      onOpenAdminPanel();
                    }}
                    className="w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-amber-300 hover:bg-amber-400/10 transition-colors cursor-pointer"
                  >
                    <ShieldAlert className="h-4 w-4 text-amber-400 shrink-0" />
                    <span>Panel de Control (Auditar Pagos)</span>
                  </button>
                </div>
              )}

            </div>

            <div className="border-t border-white/10 pt-4 text-xs text-slate-400 space-y-1">
              <a 
                href="https://toprd-oficial.vercel.app/" 
                target="_blank" 
                rel="noopener noreferrer" 
                className="font-bold text-white hover:text-amber-300 transition-colors flex items-center gap-1"
              >
                <span>toprd-oficial.vercel.app 🇩🇴</span>
              </a>
              <p className="text-[11px] text-slate-500">Base de Datos PostgreSQL Activa</p>
            </div>
          </div>

          <div className="flex-1" onClick={() => setIsMenuOpen(false)} />
        </div>
      )}
    </header>
  );
};
