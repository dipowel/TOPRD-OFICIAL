import React from 'react';
import { 
  ShieldCheck, 
  Sparkles, 
  Building2, 
  ExternalLink, 
  MessageCircle, 
  HelpCircle, 
  LogIn, 
  LogOut, 
  Crown,
  Database,
  CheckCircle2,
  KeyRound,
  Bell,
  TrendingUp,
  Inbox
} from 'lucide-react';
import { sounds } from '../utils/audio';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { TopRDLogo } from './TopRDLogo';

interface UserProfileViewProps {
  onOpenBidModal: () => void;
  onOpenAdminPanel: () => void;
  onOpenHowItWorks: () => void;
  onOpenAuthModal?: () => void;
  myBidsCount: number;
}

export const UserProfileView: React.FC<UserProfileViewProps> = ({
  onOpenBidModal,
  onOpenAdminPanel,
  onOpenHowItWorks,
  onOpenAuthModal,
  myBidsCount,
}) => {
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

  return (
    <div className="space-y-6 max-w-xl mx-auto">
      
      {/* Official Brand Header */}
      <div className="flex justify-center pt-2">
        <TopRDLogo variant="full" size="md" showTagline={true} theme="dark" />
      </div>

      {/* User Header */}
      <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-[#141c2e] to-[#0a0f1c] p-6 text-center space-y-4">
        {effectiveUser ? (
          <>
            <div className="relative inline-block">
              {effectiveUser.photoUrl ? (
                <img
                  src={effectiveUser.photoUrl}
                  alt={effectiveUser.displayName || 'Usuario'}
                  className="h-20 w-20 rounded-full mx-auto shadow-xl border-2 border-emerald-400 object-cover"
                />
              ) : (
                <div className="h-20 w-20 rounded-full bg-gradient-to-tr from-emerald-500 to-amber-400 p-1 mx-auto shadow-xl">
                  <div className="h-full w-full rounded-full bg-[#0c1220] flex items-center justify-center text-white font-black text-2xl">
                    {effectiveUser.email?.[0].toUpperCase()}
                  </div>
                </div>
              )}
              <span className="absolute bottom-0 right-0 h-6 w-6 rounded-full bg-emerald-500 border-2 border-[#0a0f1c] flex items-center justify-center text-xs text-slate-950 font-bold">
                ✓
              </span>
            </div>

            <div>
              <div className="flex items-center justify-center gap-2">
                <h2 className="text-xl font-black text-white">
                  {effectiveUser.displayName || 'Dipowel Santana'}
                </h2>
                {isSuperAdmin && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-black text-amber-300 border border-amber-400/40">
                    <Crown className="h-3 w-3" /> SUPERADMIN
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 mt-0.5">{effectiveUser.email}</p>
            </div>

            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-white/10 text-center font-mono">
              <div className="rounded-2xl bg-white/[0.03] p-3 border border-white/5">
                <span className="text-[10px] text-slate-400 font-sans block">Pujas en Subasta</span>
                <span className="text-lg font-black text-amber-400">{myBidsCount}</span>
              </div>

              <div className="rounded-2xl bg-white/[0.03] p-3 border border-white/5">
                <span className="text-[10px] text-slate-400 font-sans block">Rol en Base de Datos</span>
                <span className="text-xs font-bold text-emerald-400 font-sans block mt-1">
                  {isSuperAdmin ? 'Propietario / Superadmin' : isAdmin ? 'Administrador' : 'Usuario'}
                </span>
              </div>
            </div>

            <div className="pt-2">
              <button
                onClick={signOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-300 px-4 py-2 text-xs font-bold transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                <span>Cerrar Sesión</span>
              </button>
            </div>
          </>
        ) : (
          <div className="py-4 space-y-4">
            <div className="h-16 w-16 rounded-3xl bg-white/[0.05] border border-white/10 flex items-center justify-center mx-auto text-amber-400">
              <Crown className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-lg font-black text-white">Inicia Sesión o Regístrate en TopRD</h2>
              <p className="text-xs text-slate-400 max-w-xs mx-auto mt-1">
                Regístrate con tu nombre comercial, correo y contraseña para gestionar tus marcas y pujar por visibilidad.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
              <button
                onClick={() => onOpenAuthModal ? onOpenAuthModal() : signInWithGoogle()}
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-6 py-3 text-xs shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                <LogIn className="h-4 w-4" />
                <span>Registrarse o Iniciar Sesión</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Real-time Notifications for User */}
      <div className="rounded-3xl border border-white/10 bg-[#0c1220] p-5 space-y-3">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-amber-400/10 text-amber-400 flex items-center justify-center">
              <Bell className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-black text-white">Notificaciones en Vivo</h3>
              <p className="text-[10px] text-slate-400">Actualizaciones instantáneas de tus pujas y posiciones</p>
            </div>
          </div>
          {unreadCount > 0 && (
            <button
              onClick={markAllAsRead}
              className="text-[10px] text-amber-400 hover:text-amber-300 font-bold px-2 py-1 rounded-lg bg-amber-400/10 transition-colors"
            >
              Marcar leídas ({unreadCount})
            </button>
          )}
        </div>

        <div className="space-y-2.5">
          {notifications.length === 0 ? (
            <div className="py-6 text-center space-y-1.5">
              <Inbox className="h-6 w-6 text-slate-600 mx-auto" />
              <p className="text-xs text-slate-400">No hay notificaciones aún</p>
              <p className="text-[10px] text-slate-500 max-w-xs mx-auto">
                Cuando el administrador apruebe tu puja o alguien supere tu lugar en el ranking, lo verás aquí en vivo.
              </p>
            </div>
          ) : (
            notifications.slice(0, 5).map((n) => (
              <div
                key={n.id}
                className={`rounded-2xl border p-3 text-xs transition-all ${
                  n.type === 'bid_approved'
                    ? 'border-emerald-500/30 bg-emerald-950/25'
                    : n.type === 'bid_created'
                    ? 'border-amber-500/30 bg-amber-950/25'
                    : 'border-white/10 bg-white/[0.02]'
                }`}
              >
                <div className="flex items-start gap-2.5">
                  {n.type === 'bid_approved' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : n.type === 'bid_created' ? (
                    <Sparkles className="h-4 w-4 text-amber-400 shrink-0 mt-0.5" />
                  ) : (
                    <TrendingUp className="h-4 w-4 text-sky-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className={`font-bold text-xs ${
                      n.type === 'bid_approved' ? 'text-emerald-300' : n.type === 'bid_created' ? 'text-amber-300' : 'text-white'
                    }`}>
                      {n.title}
                    </div>
                    <p className="text-slate-300 text-[11px] mt-0.5 leading-relaxed">{n.message}</p>
                    <span className="text-[9px] text-slate-500 mt-1 block font-mono">
                      {n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Reciente'}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Cloud SQL Status Banner */}
      <div className="rounded-2xl border border-emerald-500/20 bg-emerald-950/20 p-4 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
          <Database className="h-5 w-5" />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
            <CheckCircle2 className="h-3.5 w-3.5" />
            <span>Cloud SQL PostgreSQL Conectado</span>
          </div>
          <p className="text-[11px] text-slate-400 mt-0.5">
            Las pujas, perfiles de participantes y transferencias bancarias se persisten en tiempo real en la base de datos oficial de Google Cloud.
          </p>
        </div>
      </div>

      {/* Shortcuts List */}
      <div className="rounded-3xl border border-white/10 bg-[#0c1220] p-4 space-y-2 text-xs sm:text-sm">
        
        <button
          onClick={() => {
            sounds.playDing();
            onOpenBidModal();
          }}
          className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-white/5 text-slate-200 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <Sparkles className="h-5 w-5 text-emerald-400" />
            <span className="font-bold">Nueva Puja de Visibilidad</span>
          </div>
          <span className="text-xs text-emerald-400 font-bold font-mono">+ RD$</span>
        </button>

        <button
          onClick={onOpenHowItWorks}
          className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-white/5 text-slate-200 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-3">
            <HelpCircle className="h-5 w-5 text-amber-400" />
            <span className="font-semibold">Reglas y Funcionamiento de Subasta</span>
          </div>
        </button>

        {/* Panel Administrativo shortcut (SOLO visible para administradores y propietario) */}
        {isAdmin && (
          <button
            onClick={onOpenAdminPanel}
            className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-amber-400/10 text-amber-300 transition-colors border border-amber-500/20 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <ShieldCheck className="h-5 w-5 text-amber-400" />
              <span className="font-bold">Panel Administrativo & Verificación</span>
            </div>
            <span className="text-xs bg-amber-400/20 px-2 py-0.5 rounded-full font-bold">
              {isSuperAdmin ? '👑 Superadmin' : 'Admin'}
            </span>
          </button>
        )}

        <a
          href="https://wa.me/18095550101?text=Hola,%20necesito%20soporte%20con%20mi%20puja%20en%20https://toprd-oficial.vercel.app/"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-white/5 text-slate-200 transition-colors"
        >
          <div className="flex items-center gap-3">
            <MessageCircle className="h-5 w-5 text-emerald-400" />
            <span className="font-semibold">Soporte por WhatsApp</span>
          </div>
          <ExternalLink className="h-4 w-4 text-slate-500" />
        </a>

        {currentUser && (
          <button
            onClick={signOut}
            className="w-full flex items-center justify-between p-3 rounded-2xl hover:bg-red-500/10 text-red-400 transition-colors border border-red-500/10 cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <LogOut className="h-5 w-5" />
              <span className="font-semibold">Cerrar Sesión</span>
            </div>
          </button>
        )}

      </div>

    </div>
  );
};
