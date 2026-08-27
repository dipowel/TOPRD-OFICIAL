import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNotifications } from '../context/NotificationContext';
import { api } from '../services/api';
import { firestoreSync } from '../services/firestoreSync';
import { PaymentRecord, DominicanBankConfig, AuctionRoundConfig } from '../types';
import { formatDOP, timeAgo, clearAllAppCookiesAndStorage } from '../utils/helpers';
import { sounds } from '../utils/audio';
import { TopRDLogo } from './TopRDLogo';
import { 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Building2, 
  ExternalLink, 
  FileText, 
  RefreshCw, 
  LogIn, 
  Crown, 
  ArrowLeft, 
  AlertCircle, 
  Database,
  Sparkles,
  Search,
  Filter,
  Eye,
  X,
  Edit3,
  Plus,
  Trash2,
  Save,
  RotateCcw,
  Trophy,
  Calendar,
  Bell
} from 'lucide-react';

interface AdminPageViewProps {
  onBackToApp: () => void;
}

export const AdminPageView: React.FC<AdminPageViewProps> = ({ onBackToApp }) => {
  const { currentUser, dbUser, isAdmin, isSuperAdmin, signInWithGoogle, signOut, loading: authLoading } = useAuth();
  
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [banks, setBanks] = useState<DominicanBankConfig[]>([]);
  const [round, setRound] = useState<AuctionRoundConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'verified' | 'rejected'>('pending');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [showAdminNotifs, setShowAdminNotifs] = useState(false);
  const { notifications: adminNotifs, unreadCount: adminUnreadCount, markAllAsRead: markAdminNotifsRead } = useNotifications();

  // Bank Editor State
  const [bankModalOpen, setBankModalOpen] = useState(false);
  const [editingBankId, setEditingBankId] = useState<string | null>(null);
  const [bankForm, setBankForm] = useState({
    name: '',
    shortName: '',
    accountNumber: '',
    accountType: 'Corriente DOP',
    accountHolder: '',
    rnc: '',
    instructions: '',
  });

  // Restart Round State
  const [restartModalOpen, setRestartModalOpen] = useState(false);
  const [restartForm, setRestartForm] = useState({
    roundNumber: 1,
    title: 'Subasta de Visibilidad Semanal — Ronda Oficial #1',
    durationDays: 7,
    resetRankings: true,
  });

  const loadData = () => {
    setLoading(true);
    Promise.all([api.getAdminPayments(), api.getAdminConfig()])
      .then(([payRes, cfgRes]) => {
        setPayments(payRes.payments || []);
        setBanks(cfgRes.banks || []);
        setRound(cfgRes.round || null);
      })
      .catch((err) => {
        console.error('Error fetching admin data:', err);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isAdmin) {
      loadData();
      const unsub = firestoreSync.subscribePayments((livePayments) => {
        if (livePayments && livePayments.length > 0) {
          setPayments(livePayments);
        }
      });
      return () => {
        if (typeof unsub === 'function') unsub();
      };
    }
  }, [isAdmin]);

  const handleVerify = async (paymentId: string) => {
    try {
      setActionLoading(paymentId);
      const res = await api.verifyPayment(paymentId, 'Validado y aprobado por Superadministrador');
      sounds.playSuccess();
      setActionMessage(res.message);
      loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Error al validar el pago');
    } finally {
      setActionLoading(null);
    }
  };

  const handleReject = async (paymentId: string) => {
    const reason = prompt('Motivo del rechazo de la transferencia (ej: Comprobante no coincide, fondos no recibidos):');
    if (reason === null) return;

    try {
      setActionLoading(paymentId);
      const res = await api.rejectPayment(paymentId, reason || 'Comprobante rechazado por administración');
      setActionMessage(res.message);
      loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Error al rechazar el pago');
    } finally {
      setActionLoading(null);
    }
  };

  const handleDeletePayment = async (paymentId: string, profileName: string, amountDop: number) => {
    if (!confirm(`¿Estás seguro de que deseas eliminar esta subasta/puja de ${formatDOP(amountDop)} de "${profileName}"? Esta acción borrará el registro de la base de datos.`)) {
      return;
    }

    try {
      setActionLoading(paymentId);
      const res = await api.deletePayment(paymentId);
      sounds.playDing();
      setActionMessage(res.message || 'Puja eliminada exitosamente.');
      loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert(err.message || 'Error al eliminar la puja');
    } finally {
      setActionLoading(null);
    }
  };

  // Open Bank Form for Edit
  const handleOpenEditBank = (bank: DominicanBankConfig) => {
    setEditingBankId(bank.id);
    setBankForm({
      name: bank.name,
      shortName: bank.shortName,
      accountNumber: bank.accountNumber,
      accountType: bank.accountType,
      accountHolder: bank.accountHolder,
      rnc: bank.rnc,
      instructions: bank.instructions || '',
    });
    setBankModalOpen(true);
  };

  // Open Bank Form for New
  const handleOpenNewBank = () => {
    setEditingBankId(null);
    setBankForm({
      name: '',
      shortName: '',
      accountNumber: '',
      accountType: 'Corriente DOP',
      accountHolder: 'TopRD Media & Subastas SRL',
      rnc: '1-32-45678-9',
      instructions: 'Transferencia directa o vía Pagos al Instante BCRD',
    });
    setBankModalOpen(true);
  };

  // Save Bank Account
  const handleSaveBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bankForm.name || !bankForm.accountNumber || !bankForm.accountHolder || !bankForm.rnc) {
      alert('Por favor completa los campos requeridos del banco.');
      return;
    }

    try {
      setLoading(true);
      if (editingBankId) {
        const res = await api.updateBankAccount(editingBankId, {
          name: bankForm.name,
          shortName: bankForm.shortName || bankForm.name,
          accountNumber: bankForm.accountNumber,
          accountType: bankForm.accountType,
          accountHolder: bankForm.accountHolder,
          rnc: bankForm.rnc,
          instructions: bankForm.instructions,
        });
        sounds.playSuccess();
        setActionMessage(res.message || 'Datos bancarios actualizados correctamente.');
      } else {
        const res = await api.createBankAccount({
          name: bankForm.name,
          shortName: bankForm.shortName || bankForm.name,
          accountNumber: bankForm.accountNumber,
          accountType: bankForm.accountType,
          accountHolder: bankForm.accountHolder,
          rnc: bankForm.rnc,
          instructions: bankForm.instructions,
        });
        sounds.playSuccess();
        setActionMessage(res.message || 'Cuenta bancaria agregada exitosamente.');
      }
      setBankModalOpen(false);
      loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert('Error al guardar datos bancarios: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Delete Bank Account
  const handleDeleteBank = async (bankId: string, bankName: string) => {
    if (!confirm(`¿Estás seguro de que deseas desactivar la cuenta bancaria de ${bankName}?`)) return;
    try {
      setLoading(true);
      const res = await api.deleteBankAccount(bankId);
      sounds.playDing();
      setActionMessage(res.message || 'Cuenta bancaria desactivada.');
      loadData();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert('Error al eliminar cuenta: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // Execute Restart Round from #1
  const handleExecuteRestartRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!confirm(`⚠️ ATENCIÓN: Esta acción archivará la ronda actual, registrará al ganador en el Salón de la Fama y comenzará la ${restartForm.title} desde el puesto #1. ¿Deseas continuar?`)) {
      return;
    }

    try {
      setLoading(true);
      const res = await api.restartAuctionRound({
        roundNumber: Number(restartForm.roundNumber) || 1,
        title: restartForm.title,
        durationDays: Number(restartForm.durationDays) || 7,
        resetRankings: restartForm.resetRankings,
      });

      sounds.playSuccess();
      setActionMessage(res.message || '¡Ronda reiniciada con éxito!');
      setRestartModalOpen(false);
      loadData();
      setTimeout(() => setActionMessage(null), 6000);
    } catch (err: any) {
      alert('Error al reiniciar la ronda: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  // If still loading auth state
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#070b14] flex items-center justify-center text-slate-300">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="h-8 w-8 text-amber-400 animate-spin" />
          <span className="text-sm font-semibold">Verificando credenciales de acceso...</span>
        </div>
      </div>
    );
  }

  // Not logged in -> Show Google Login
  if (!currentUser) {
    return (
      <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-white/10 bg-[#0e1628] p-8 shadow-2xl text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-amber-400/10 border border-amber-400/30 text-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.2)]">
            <ShieldCheck className="h-8 w-8" />
          </div>

          <div>
            <h1 className="text-2xl font-black text-white">Panel de Administración</h1>
            <p className="text-sm text-slate-400 mt-1">
              TopRD.do — Verificación de transferencias bancarias locales
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.03] border border-white/5 p-4 text-xs text-slate-300 text-left space-y-2">
            <p className="font-bold text-amber-300 flex items-center gap-1.5">
              <Crown className="h-4 w-4" /> Acceso Restringido a Administradores
            </p>
            <p className="text-slate-400">
              Inicia sesión con tu cuenta de Google (<span className="text-slate-200 font-mono">dipowelsantana15@gmail.com</span>) para validar o rechazar comprobantes de Banreservas, Popular, BHD y Qik.
            </p>
          </div>

          <button
            onClick={signInWithGoogle}
            className="w-full flex items-center justify-center gap-3 rounded-2xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black py-3.5 px-6 shadow-lg transition-transform active:scale-95 cursor-pointer"
          >
            <LogIn className="h-5 w-5" />
            <span>Iniciar Sesión con Google</span>
          </button>

          <button
            onClick={onBackToApp}
            className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Volver al Ranking Público</span>
          </button>
        </div>
      </div>
    );
  }

  // Logged in but not admin
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col items-center justify-center p-4">
        <div className="w-full max-w-md rounded-3xl border border-red-500/20 bg-[#0e1628] p-8 shadow-2xl text-center space-y-6">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 border border-red-500/30 text-red-400">
            <AlertCircle className="h-8 w-8" />
          </div>

          <div>
            <h1 className="text-2xl font-black text-white">Acceso Denegado</h1>
            <p className="text-xs text-slate-400 mt-1">
              Tu cuenta ({currentUser.email}) no cuenta con permisos de administrador en la base de datos.
            </p>
          </div>

          <div className="flex gap-3">
            <button
              onClick={signOut}
              className="flex-1 rounded-xl bg-white/10 hover:bg-white/15 py-2.5 text-xs font-bold text-white transition-colors"
            >
              Cambiar Cuenta
            </button>
            <button
              onClick={onBackToApp}
              className="flex-1 rounded-xl bg-amber-400 hover:bg-amber-300 py-2.5 text-xs font-bold text-slate-950 transition-colors"
            >
              Ir al Ranking
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Filtered Payments
  const filteredPayments = payments.filter((p) => {
    const matchesStatus = statusFilter === 'all' || p.status === statusFilter;
    const matchesSearch =
      !searchQuery ||
      p.profile_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.bank_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.reference_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.id.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const pendingCount = payments.filter((p) => p.status === 'pending').length;
  const verifiedCount = payments.filter((p) => p.status === 'verified').length;
  const totalVerifiedDop = payments
    .filter((p) => p.status === 'verified')
    .reduce((acc, curr) => acc + (curr.amount_dop || 0), 0);

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 selection:bg-amber-400 selection:text-slate-950 pb-20">
      
      {/* Top Admin Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090e1b]/95 backdrop-blur-xl px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            onClick={onBackToApp}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Volver a la App"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400 text-slate-950 font-black">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-black text-white">Panel Administrativo</span>
                <span className="rounded-md bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-300 border border-amber-400/40">
                  {isSuperAdmin ? 'SUPERADMIN' : 'ADMIN'}
                </span>
              </div>
              <span className="text-[11px] text-slate-400 block -mt-0.5">
                TopRD.do • Validación de Transferencias RD
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 text-xs text-slate-300">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
            <span className="font-mono">{currentUser.email}</span>
          </div>

          {/* Admin Live Notifications Bell */}
          <div className="relative">
            <button
              onClick={() => {
                if (!showAdminNotifs) markAdminNotifsRead();
                setShowAdminNotifs(!showAdminNotifs);
              }}
              className="relative flex h-8 w-8 items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
              title="Notificaciones en vivo del Admin"
            >
              <Bell className="h-4 w-4" />
              {adminUnreadCount > 0 && (
                <span className="absolute -top-1 -right-1 flex h-3 w-3">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75"></span>
                  <span className="relative inline-flex h-3 w-3 rounded-full bg-amber-500 text-[8px] font-bold text-slate-950 items-center justify-center">
                    {adminUnreadCount}
                  </span>
                </span>
              )}
            </button>

            {showAdminNotifs && (
              <div 
                className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-white/15 bg-[#0e1628]/95 backdrop-blur-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.8)] z-50 space-y-3"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-200">
                    Alertas Administrativas en Vivo 🔔
                  </span>
                  <button 
                    onClick={() => setShowAdminNotifs(false)}
                    className="text-xs text-slate-400 hover:text-white p-1 rounded hover:bg-white/10"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="max-h-72 overflow-y-auto space-y-2 pr-1">
                  {adminNotifs.length === 0 ? (
                    <p className="text-xs text-slate-400 py-6 text-center">No hay alertas recientes</p>
                  ) : (
                    adminNotifs.map((n) => (
                      <div
                        key={n.id}
                        className={`rounded-xl border p-2.5 text-xs transition-all ${
                          n.type === 'bid_created'
                            ? 'border-amber-500/30 bg-amber-950/30'
                            : 'border-white/10 bg-white/[0.03]'
                        }`}
                      >
                        <div className="font-bold text-amber-300 text-[11px]">{n.title}</div>
                        <div className="text-slate-300 text-[11px] mt-0.5">{n.message}</div>
                        <div className="text-[9px] text-slate-500 mt-1 font-mono">
                          {n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Reciente'}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          <button
            onClick={async () => {
              const confirmMsg = 
                '⚠️ PURGA TOTAL DEL SISTEMA\n\n' +
                'Esta acción realizará una limpieza profunda:\n' +
                '• Eliminará todas las publicaciones y participantes de prueba.\n' +
                '• Eliminará todas las pujas y comprobantes.\n' +
                '• Borrará todas las cookies del navegador y caché local.\n' +
                '• Reiniciará la subasta a la Ronda #1 desde RD$ 0.\n\n' +
                '¿Confirmas que deseas limpiar todo completamente?';
              
              if (!confirm(confirmMsg)) return;
              try {
                setLoading(true);
                clearAllAppCookiesAndStorage();
                const res = await api.resetRankingsToZero();
                sounds.playSuccess();
                setActionMessage('✨ ' + (res.message || 'Sistema, cookies y base de datos limpiados completamente desde 0.'));
                loadData();
              } catch (err: any) {
                alert('Error al reiniciar: ' + err.message);
              } finally {
                setLoading(false);
              }
            }}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 text-amber-300 px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer"
            title="Eliminar datos de prueba, limpiar cookies y empezar desde 0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Limpiar Todo (Cookies & BD)</span>
          </button>

          <button
            onClick={loadData}
            disabled={loading}
            className="flex items-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </button>

          <button
            onClick={signOut}
            className="rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-400 px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer"
          >
            Salir
          </button>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Action Alert Banner */}
        {actionMessage && (
          <div className="rounded-2xl border border-emerald-500/40 bg-emerald-950/60 p-4 text-emerald-300 flex items-center justify-between text-xs font-bold animate-in fade-in slide-in-from-top-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
              <span>{actionMessage}</span>
            </div>
            <button onClick={() => setActionMessage(null)} className="text-slate-400 hover:text-white">
              <X className="h-4 w-4" />
            </button>
          </div>
        )}

        {/* Metrics Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-1 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider">Pendientes por Auditar</span>
              <Clock className="h-5 w-5 text-amber-400 animate-pulse" />
            </div>
            <div className="text-3xl font-black text-amber-400 font-mono">{pendingCount}</div>
            <p className="text-[11px] text-amber-200/80">Comprobantes bancarios esperando verificación</p>
          </div>

          <div className="rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-5 space-y-1 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-300 uppercase tracking-wider">Total Recaudado (RD$)</span>
              <Sparkles className="h-5 w-5 text-emerald-400" />
            </div>
            <div className="text-3xl font-black text-emerald-400 font-mono">{formatDOP(totalVerifiedDop)}</div>
            <p className="text-[11px] text-emerald-200/80">{verifiedCount} transferencias y pagos verificados</p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#0e1628] p-5 space-y-1 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Base de Datos SQL</span>
              <Database className="h-5 w-5 text-blue-400" />
            </div>
            <div className="text-lg font-black text-white">Cloud SQL PostgreSQL</div>
            <p className="text-[11px] text-slate-400">Instancia activa en región us-east1</p>
          </div>

        </div>

        {/* Filters and Controls */}
        <div className="rounded-2xl border border-white/10 bg-[#0e1628] p-4 flex flex-col sm:flex-row gap-3 items-center justify-between">
          
          <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto pb-1 sm:pb-0">
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                statusFilter === 'pending'
                  ? 'bg-amber-400 text-slate-950 shadow-md'
                  : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              Pendientes ({pendingCount})
            </button>
            <button
              onClick={() => setStatusFilter('verified')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                statusFilter === 'verified'
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              Verificados ({verifiedCount})
            </button>
            <button
              onClick={() => setStatusFilter('rejected')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                statusFilter === 'rejected'
                  ? 'bg-red-500 text-white shadow-md'
                  : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              Rechazados
            </button>
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                statusFilter === 'all'
                  ? 'bg-white/20 text-white'
                  : 'bg-white/5 text-slate-400 hover:bg-white/10'
              }`}
            >
              Todos ({payments.length})
            </button>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar por negocio o referencia..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 pl-9 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>

        </div>

        {/* Payments Table / List */}
        <div className="rounded-3xl border border-white/10 bg-[#0e1628] overflow-hidden shadow-2xl">
          
          <div className="border-b border-white/10 px-6 py-4 flex items-center justify-between">
            <h2 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
              <FileText className="h-4 w-4 text-amber-400" />
              Auditoría de Comprobantes de Transferencia
            </h2>
            <span className="text-xs text-slate-400">
              Mostrando {filteredPayments.length} de {payments.length}
            </span>
          </div>

          {filteredPayments.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <div className="h-12 w-12 rounded-2xl bg-white/5 flex items-center justify-center mx-auto text-slate-500">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-300">
                {statusFilter === 'pending'
                  ? '¡No hay transferencias pendientes por validar!'
                  : 'No se encontraron registros con los filtros actuales.'}
              </p>
              <p className="text-xs text-slate-500">
                Las nuevas pujas bancarias aparecerán automáticamente aquí para su aprobación.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/5">
              {filteredPayments.map((item) => {
                const isPending = item.status === 'pending';
                const isVerified = item.status === 'verified';
                const isRejected = item.status === 'rejected';

                return (
                  <div 
                    key={item.id} 
                    className={`p-5 transition-colors ${
                      isPending ? 'bg-amber-400/[0.02] hover:bg-amber-400/[0.05]' : 'hover:bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      
                      {/* Left: Participant info & amount */}
                      <div className="flex items-start gap-4">
                        {item.profile_image ? (
                          <img
                            src={item.profile_image}
                            alt={item.profile_name || 'Perfil'}
                            className="h-12 w-12 rounded-2xl object-cover border border-white/10 shrink-0"
                          />
                        ) : (
                          <div className="h-12 w-12 rounded-2xl bg-white/5 flex items-center justify-center text-amber-400 shrink-0">
                            <Building2 className="h-6 w-6" />
                          </div>
                        )}

                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="text-base font-black text-white">
                              {item.profile_name || 'Perfil sin nombre'}
                            </h3>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                              isVerified 
                                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                : isRejected
                                ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                                : 'bg-amber-400/20 text-amber-300 border border-amber-400/40 animate-pulse'
                            }`}>
                              {isVerified ? '✓ Verificado' : isRejected ? '✗ Rechazado' : '⏳ Pendiente'}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                            <span className="text-white font-black font-mono text-sm">
                              {formatDOP(item.amount_dop)}
                            </span>
                            <span>•</span>
                            <span className="text-slate-300 font-medium">
                              Banco: <strong className="text-white">{item.bank_name || 'Transferencia'}</strong>
                            </span>
                            <span>•</span>
                            <span className="font-mono text-slate-300">
                              Ref: <strong className="text-amber-300">{item.reference_number || 'S/N'}</strong>
                            </span>
                          </div>

                          {item.notes && (
                            <p className="text-xs text-slate-400 italic">
                              Nota: "{item.notes}"
                            </p>
                          )}

                          <div className="text-[10px] text-slate-500">
                            Registrado: {item.created_at ? timeAgo(item.created_at) : 'Recientemente'}
                          </div>
                        </div>
                      </div>

                      {/* Right: Actions & Comprobante Button */}
                      <div className="flex items-center gap-2.5 self-end md:self-center shrink-0">
                        
                        {/* View Receipt Button */}
                        {item.receipt_url ? (
                          <button
                            onClick={() => setSelectedReceipt(item.receipt_url || null)}
                            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors cursor-pointer"
                          >
                            <Eye className="h-4 w-4 text-blue-400" />
                            <span>Ver Comprobante</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-500 italic px-2">Sin imagen adjunta</span>
                        )}

                        {/* If Pending: Approve or Reject buttons */}
                        {isPending && (
                          <>
                            <button
                              onClick={() => handleVerify(item.id)}
                              disabled={actionLoading === item.id}
                              className="flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-4 py-2 text-xs shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                              <span>{actionLoading === item.id ? 'Validando...' : 'Aprobar Puja'}</span>
                            </button>

                            <button
                              onClick={() => handleReject(item.id)}
                              disabled={actionLoading === item.id}
                              className="flex items-center gap-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 font-bold px-3 py-2 text-xs transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <XCircle className="h-4 w-4" />
                              <span>Rechazar</span>
                            </button>
                          </>
                        )}

                        {/* If already verified */}
                        {isVerified && (
                          <div className="flex items-center gap-2">
                            <div className="flex items-center gap-1 text-xs font-bold text-emerald-400 bg-emerald-500/10 px-3 py-1.5 rounded-xl border border-emerald-500/20">
                              <CheckCircle2 className="h-4 w-4" />
                              <span>Ranking Activo</span>
                            </div>
                            <button
                              onClick={() => handleReject(item.id)}
                              disabled={actionLoading === item.id}
                              className="flex items-center gap-1 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 text-amber-300 px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                              title="Revocar aprobación y quitar del ranking"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Revocar</span>
                            </button>
                          </div>
                        )}

                        {/* Delete auction/bid button */}
                        <button
                          onClick={() => handleDeletePayment(item.id, item.profile_name || 'Participante', item.amount_dop)}
                          disabled={actionLoading === item.id}
                          className="flex items-center gap-1 rounded-xl bg-red-500/10 hover:bg-red-500/20 border border-red-500/30 text-red-400 hover:text-red-300 px-2.5 py-1.5 text-xs font-bold transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                          title="Eliminar permanentemente esta puja"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span className="hidden sm:inline">Eliminar</span>
                        </button>
                      </div>

                    </div>
                  </div>
                );
              })}
            </div>
          )}

        </div>

        {/* Dominican Bank Accounts Management Accordion */}
        <div className="rounded-3xl border border-white/10 bg-[#0e1628] p-6 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-black text-white flex items-center gap-2">
                <Building2 className="h-5 w-5 text-emerald-400" />
                Cuentas Bancarias Dominicanas Configuradas
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Cuentas oficiales que se muestran a los participantes en el modal de pago. Puedes modificarlas o agregar nuevas en cualquier momento.
              </p>
            </div>

            <button
              onClick={handleOpenNewBank}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 text-xs transition-all active:scale-95 cursor-pointer shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>Agregar Cuenta Bancaria</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            {banks.map((b) => (
              <div key={b.id} className="rounded-2xl border border-white/10 bg-white/[0.02] hover:bg-white/[0.04] p-5 space-y-3 transition-colors relative group">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-sm font-bold text-white block">{b.name}</span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-mono px-2 py-0.5 rounded border border-emerald-500/30 inline-block mt-1">
                      {b.accountType}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => handleOpenEditBank(b)}
                      className="p-1.5 rounded-lg bg-amber-400/10 hover:bg-amber-400/20 text-amber-300 transition-colors cursor-pointer"
                      title="Editar datos de esta cuenta"
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteBank(b.id, b.name)}
                      className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-400 transition-colors cursor-pointer"
                      title="Desactivar cuenta bancaria"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="rounded-xl bg-black/40 border border-white/5 p-3 space-y-1">
                  <div className="text-[11px] text-slate-400">Número de Cuenta:</div>
                  <div className="font-mono text-base font-black text-amber-400 tracking-wide">
                    {b.accountNumber}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-300 pt-1">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Titular / Beneficiario:</span>
                    <strong className="text-white font-medium">{b.accountHolder}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">RNC o Cédula:</span>
                    <span className="font-mono text-slate-200">{b.rnc}</span>
                  </div>
                </div>

                {b.instructions && (
                  <div className="text-[11px] text-slate-400 bg-white/[0.02] p-2.5 rounded-lg border border-white/5 italic">
                    "{b.instructions}"
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Round Status & Hall of Fame Management */}
        <div className="rounded-3xl border border-amber-500/20 bg-gradient-to-b from-[#121c32] to-[#0e1628] p-6 space-y-4 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-amber-400" />
                <h2 className="text-base font-black text-white">
                  Control de Ronda Semanal & Salón de la Fama
                </h2>
              </div>
              <p className="text-xs text-slate-400 mt-1">
                Ronda activa: <span className="text-amber-300 font-bold">{round?.title || 'Ronda #1'}</span>
              </p>
              {round?.endsAt && (
                <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Cierre programado: {new Date(round.endsAt).toLocaleDateString('es-DO', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </p>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Reset to Round #1 button */}
              <button
                onClick={() => setRestartModalOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-slate-950 font-black px-4 py-2.5 text-xs shadow-lg transition-transform active:scale-95 cursor-pointer"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Reiniciar Ronda desde el #1</span>
              </button>

              <button
                onClick={async () => {
                  if (!confirm('¿Deseas verificar si la ronda finalizó para coronar al líder actual y comenzar la nueva ronda semanal?')) return;
                  try {
                    setLoading(true);
                    const res = await api.triggerRoundCheck();
                    sounds.playSuccess();
                    setActionMessage(res.message);
                    loadData();
                  } catch (err: any) {
                    alert('Error al rotar ronda: ' + err.message);
                  } finally {
                    setLoading(false);
                  }
                }}
                className="flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/10 text-white font-bold px-4 py-2.5 text-xs transition-colors cursor-pointer"
              >
                <RefreshCw className="h-4 w-4 text-emerald-400" />
                <span>Verificar / Rotar Ronda</span>
              </button>
            </div>
          </div>
        </div>

      </main>

      {/* Modal for Editing / Creating Bank Account */}
      {bankModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in"
          onClick={() => setBankModalOpen(false)}
        >
          <div 
            className="relative max-w-lg w-full rounded-3xl border border-white/20 bg-[#0e1628] p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <Building2 className="h-5 w-5 text-emerald-400" />
                {editingBankId ? 'Editar Datos Bancarios' : 'Agregar Nueva Cuenta Bancaria'}
              </h3>
              <button
                onClick={() => setBankModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveBank} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  Nombre del Banco *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Banco de Reservas (Banreservas)"
                  value={bankForm.name}
                  onChange={(e) => setBankForm({ ...bankForm, name: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    Siglas / Identificador Corto
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Banreservas"
                    value={bankForm.shortName}
                    onChange={(e) => setBankForm({ ...bankForm, shortName: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    Tipo de Cuenta
                  </label>
                  <select
                    value={bankForm.accountType}
                    onChange={(e) => setBankForm({ ...bankForm, accountType: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-[#162035] px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  >
                    <option value="Corriente DOP">Corriente DOP</option>
                    <option value="Ahorros DOP">Ahorros DOP</option>
                    <option value="Digital DOP">Digital DOP</option>
                    <option value="Corriente USD">Corriente USD</option>
                    <option value="Ahorros USD">Ahorros USD</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  Número de Cuenta Bancaria *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Ej: 960-123456-7"
                  value={bankForm.accountNumber}
                  onChange={(e) => setBankForm({ ...bankForm, accountNumber: e.target.value })}
                  className="w-full rounded-xl border border-amber-400/40 bg-white/5 px-3.5 py-2.5 text-xs font-mono font-bold text-amber-300 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    Titular / Beneficiario *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: TopRD Media & Subastas SRL"
                    value={bankForm.accountHolder}
                    onChange={(e) => setBankForm({ ...bankForm, accountHolder: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    RNC o Cédula *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 1-32-45678-9"
                    value={bankForm.rnc}
                    onChange={(e) => setBankForm({ ...bankForm, rnc: e.target.value })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  Instrucciones o Detalles Adicionales
                </label>
                <input
                  type="text"
                  placeholder="Ej: Acepta Pagos al Instante BCRD o transferencias ACH"
                  value={bankForm.instructions}
                  onChange={(e) => setBankForm({ ...bankForm, instructions: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setBankModalOpen(false)}
                  className="rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2.5 text-xs font-bold text-slate-300 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 px-5 py-2.5 text-xs font-black text-slate-950 shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  <Save className="h-4 w-4" />
                  <span>{editingBankId ? 'Guardar Cambios' : 'Agregar Cuenta'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for Restarting Round starting from #1 */}
      {restartModalOpen && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-in fade-in"
          onClick={() => setRestartModalOpen(false)}
        >
          <div 
            className="relative max-w-lg w-full rounded-3xl border border-amber-500/30 bg-[#0e1628] p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-black text-white flex items-center gap-2">
                <RotateCcw className="h-5 w-5 text-amber-400" />
                Reiniciar Ronda Oficial desde el #1
              </h3>
              <button
                onClick={() => setRestartModalOpen(false)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl bg-amber-400/10 border border-amber-400/20 p-4 text-xs text-amber-200/90 space-y-2">
              <p className="font-bold flex items-center gap-1.5 text-amber-300">
                <Trophy className="h-4 w-4 text-amber-400" />
                ¿Qué sucederá al reiniciar la ronda?
              </p>
              <ul className="list-disc list-inside space-y-1 text-slate-300">
                <li>El participante líder actual será coronado y guardado en el <strong>Salón de la Fama</strong>.</li>
                <li>Se creará una nueva ronda semanal activa con el número y título que elijas.</li>
                <li>Las pujas y posiciones se reiniciarán a valores base para comenzar desde el <strong>puesto #1</strong>.</li>
              </ul>
            </div>

            <form onSubmit={handleExecuteRestartRound} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    Número de Ronda *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={restartForm.roundNumber}
                    onChange={(e) => {
                      const num = parseInt(e.target.value) || 1;
                      setRestartForm({
                        ...restartForm,
                        roundNumber: num,
                        title: `Subasta de Visibilidad Semanal — Ronda Oficial #${num}`,
                      });
                    }}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300 block mb-1">
                    Duración (Días)
                  </label>
                  <input
                    type="number"
                    min="1"
                    max="30"
                    required
                    value={restartForm.durationDays}
                    onChange={(e) => setRestartForm({ ...restartForm, durationDays: parseInt(e.target.value) || 7 })}
                    className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-300 block mb-1">
                  Título de la Nueva Ronda *
                </label>
                <input
                  type="text"
                  required
                  value={restartForm.title}
                  onChange={(e) => setRestartForm({ ...restartForm, title: e.target.value })}
                  className="w-full rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs text-white focus:border-amber-400 focus:outline-none"
                />
              </div>

              <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3">
                <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-300">
                  <input
                    type="checkbox"
                    checked={restartForm.resetRankings}
                    onChange={(e) => setRestartForm({ ...restartForm, resetRankings: e.target.checked })}
                    className="rounded text-amber-400 focus:ring-0 mt-0.5"
                  />
                  <span>
                    <strong>Reiniciar pujas a valor inicial</strong> para que todos los participantes compitan desde cero por el puesto #1 en esta nueva ronda.
                  </span>
                </label>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setRestartModalOpen(false)}
                  className="rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2.5 text-xs font-bold text-slate-300 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 shadow-md transition-all active:scale-95 cursor-pointer disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Confirmar y Reiniciar Ronda Ahora</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal for viewing the receipt image */}
      {selectedReceipt && (
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-md"
          onClick={() => setSelectedReceipt(null)}
        >
          <div 
            className="relative max-w-2xl w-full rounded-3xl border border-white/20 bg-[#0a0f1c] p-6 space-y-4 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <FileText className="h-5 w-5 text-amber-400" />
                Comprobante de Transferencia Adjunto
              </h3>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="rounded-full p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-2xl overflow-hidden border border-white/10 bg-black flex items-center justify-center max-h-[65vh]">
              <img
                src={selectedReceipt}
                alt="Comprobante"
                className="max-h-[60vh] w-auto object-contain"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <a
                href={selectedReceipt}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 px-4 py-2 text-xs font-bold text-white transition-colors"
              >
                <ExternalLink className="h-4 w-4" />
                <span>Abrir en tamaño completo</span>
              </a>
              <button
                onClick={() => setSelectedReceipt(null)}
                className="rounded-xl bg-amber-400 hover:bg-amber-300 px-5 py-2 text-xs font-black text-slate-950 transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
