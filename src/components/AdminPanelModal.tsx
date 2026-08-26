import React, { useState, useEffect } from 'react';
import { PaymentRecord, DominicanBankConfig, AuctionRoundConfig } from '../types';
import { formatDOP, formatUSD, timeAgo, clearAllAppCookiesAndStorage } from '../utils/helpers';
import { api } from '../services/api';
import { 
  X, 
  ShieldCheck, 
  CheckCircle2, 
  XCircle, 
  Building2, 
  Clock, 
  ExternalLink, 
  FileText, 
  RefreshCw,
  Save,
  AlertTriangle,
  RotateCcw
} from 'lucide-react';
import { sounds } from '../utils/audio';

interface AdminPanelModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataUpdated: () => void;
}

export const AdminPanelModal: React.FC<AdminPanelModalProps> = ({
  isOpen,
  onClose,
  onDataUpdated,
}) => {
  const [activeTab, setActiveTab] = useState<'payments' | 'banks' | 'round'>('payments');
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [banks, setBanks] = useState<DominicanBankConfig[]>([]);
  const [round, setRound] = useState<AuctionRoundConfig | null>(null);
  const [loading, setLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Load Admin Data
  const loadData = () => {
    setLoading(true);
    Promise.all([api.getAdminPayments(), api.getAdminConfig()])
      .then(([payRes, cfgRes]) => {
        setPayments(payRes.payments || []);
        setBanks(cfgRes.banks || []);
        setRound(cfgRes.round || null);
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (isOpen) {
      loadData();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleVerify = async (paymentId: string) => {
    try {
      setLoading(true);
      const res = await api.verifyPayment(paymentId, 'Aprobado y verificado por administrador.');
      sounds.playDing();
      setActionMessage(res.message);
      loadData();
      onDataUpdated();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleReject = async (paymentId: string) => {
    const reason = prompt('Motivo del rechazo (ej: Fondos no recibidos, Comprobante inválido):');
    if (!reason) return;

    try {
      setLoading(true);
      const res = await api.rejectPayment(paymentId, reason);
      setActionMessage(res.message);
      loadData();
      onDataUpdated();
      setTimeout(() => setActionMessage(null), 4000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBanks = async () => {
    try {
      setLoading(true);
      await api.updateAdminConfig({ banks });
      sounds.playDing();
      setActionMessage('Configuración bancaria guardada en el servidor.');
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-black/85 backdrop-blur-xl">
      <div 
        className="relative w-full max-w-4xl rounded-3xl border border-white/15 bg-gradient-to-b from-[#11192e] via-[#0c1222] to-[#080d1a] shadow-[0_25px_60px_rgba(0,0,0,0.85)] overflow-hidden my-6 max-h-[92vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/20 text-amber-400 border border-amber-400/30">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">
                ⚙️ Panel de Administración & Verificación TopRD.do
              </h3>
              <p className="text-[11px] text-slate-400">
                Auditoría de transferencias bancarias y configuración de subasta
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white transition-all"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tab Selector */}
        <div className="flex items-center gap-2 border-b border-white/10 px-6 py-3 bg-[#0a0f1c]">
          <button
            onClick={() => setActiveTab('payments')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              activeTab === 'payments'
                ? 'bg-amber-400/20 border border-amber-400/50 text-amber-300'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Transferencias & Pagos ({payments.filter(p => p.status === 'submitted').length} pendientes)
          </button>

          <button
            onClick={() => setActiveTab('banks')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              activeTab === 'banks'
                ? 'bg-amber-400/20 border border-amber-400/50 text-amber-300'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Cuentas Bancarias RD
          </button>

          <button
            onClick={() => setActiveTab('round')}
            className={`rounded-xl px-4 py-2 text-xs font-bold transition-all ${
              activeTab === 'round'
                ? 'bg-amber-400/20 border border-amber-400/50 text-amber-300'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Subasta & Tiempos
          </button>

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
                onDataUpdated();
              } catch (err: any) {
                alert('Error al reiniciar: ' + err.message);
              } finally {
                setLoading(false);
              }
            }}
            title="Eliminar pruebas, limpiar cookies y empezar desde 0"
            className="ml-auto flex items-center gap-1.5 text-xs text-amber-300 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 px-3 py-1.5 rounded-xl font-bold cursor-pointer transition-all"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Limpiar Todo (Cookies & BD)</span>
          </button>

          <button
            onClick={loadData}
            title="Recargar datos"
            className="flex items-center gap-1 text-xs text-slate-400 hover:text-white p-2 rounded-lg"
          >
            <RefreshCw className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Action message banner */}
        {actionMessage && (
          <div className="bg-emerald-950/80 border-b border-emerald-500/40 p-3 text-center text-xs font-bold text-emerald-300">
            {actionMessage}
          </div>
        )}

        {/* Body Content */}
        <div className="p-6 overflow-y-auto flex-1 text-xs sm:text-sm space-y-4">
          
          {/* TAB 1: PAYMENTS & TRANSFERS AUDIT */}
          {activeTab === 'payments' && (
            <div className="space-y-3">
              <div className="text-xs text-slate-400">
                Las transferencias marcadas como <strong>"submitted"</strong> requieren verificación de fondos antes de subir al participante en el ranking.
              </div>

              {payments.length === 0 ? (
                <div className="p-8 text-center text-slate-500 border border-dashed border-white/10 rounded-2xl">
                  No hay transacciones registradas aún.
                </div>
              ) : (
                <div className="space-y-3">
                  {payments.map((p) => {
                    const isPending = p.status === 'submitted';
                    const isVerified = p.status === 'verified';

                    return (
                      <div
                        key={p.id}
                        className={`rounded-2xl border p-4 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                          isPending
                            ? 'border-amber-500/50 bg-amber-500/5 shadow-[0_0_15px_rgba(245,158,11,0.1)]'
                            : isVerified
                            ? 'border-emerald-500/20 bg-emerald-950/10'
                            : 'border-white/5 bg-white/[0.02]'
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-white text-base">{p.profile_name || 'Participante'}</span>
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                              isPending
                                ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                                : isVerified
                                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                : 'bg-red-500/20 text-red-400'
                            }`}>
                              {p.status}
                            </span>
                            <span className="text-[10px] text-slate-500">{timeAgo(p.created_at)}</span>
                          </div>

                          <div className="text-slate-300 text-xs flex flex-wrap items-center gap-3">
                            <span>Método: <strong>{p.method === 'bank_transfer' ? `Transferencia ${p.bank_name || 'Bancaria'}` : p.method}</strong></span>
                            <span>Ref: <strong className="font-mono text-amber-300">{p.reference_number || 'S/N'}</strong></span>
                            {p.receipt_file_name && (
                              <span className="text-blue-400 flex items-center gap-1">
                                <FileText className="h-3 w-3" />
                                {p.receipt_file_name}
                              </span>
                            )}
                          </div>

                          {p.admin_notes && (
                            <div className="text-[11px] text-slate-400 italic">
                              Nota: {p.admin_notes}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-3 self-end sm:self-auto">
                          <div className="text-right">
                            <div className="font-mono text-lg font-black text-amber-400">
                              {formatDOP(p.amount_dop)} DOP
                            </div>
                          </div>

                          {isPending && (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleVerify(p.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 transition-all shadow-md"
                              >
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                <span>Verificar & Subir</span>
                              </button>

                              <button
                                onClick={() => handleReject(p.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-red-500/20 border border-red-500/40 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/30 transition-all"
                              >
                                <XCircle className="h-3.5 w-3.5" />
                                <span>Rechazar</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: DOMINICAN BANKS CONFIGURATION */}
          {activeTab === 'banks' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-slate-400">
                  Configuración centralizada de cuentas bancarias. Los cambios se reflejan inmediatamente en el modal de pujas.
                </p>
                <button
                  onClick={handleSaveBanks}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-amber-300"
                >
                  <Save className="h-4 w-4" />
                  <span>Guardar Cuentas</span>
                </button>
              </div>

              <div className="space-y-3">
                {banks.map((b, idx) => (
                  <div key={b.id} className="rounded-2xl border border-white/10 bg-white/[0.02] p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="font-bold text-white">{b.name} ({b.shortName})</div>
                      <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={b.isActive}
                          onChange={(e) => {
                            const updated = [...banks];
                            updated[idx].isActive = e.target.checked;
                            setBanks(updated);
                          }}
                          className="rounded border-white/20"
                        />
                        <span>Habilitado</span>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] text-slate-400">Número de Cuenta</label>
                        <input
                          type="text"
                          value={b.accountNumber}
                          onChange={(e) => {
                            const updated = [...banks];
                            updated[idx].accountNumber = e.target.value;
                            setBanks(updated);
                          }}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3 py-1.5 text-xs text-slate-100 font-mono"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-400">Titular de la Cuenta</label>
                        <input
                          type="text"
                          value={b.accountHolder}
                          onChange={(e) => {
                            const updated = [...banks];
                            updated[idx].accountHolder = e.target.value;
                            setBanks(updated);
                          }}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3 py-1.5 text-xs text-slate-100"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-400">RNC / Cédula</label>
                        <input
                          type="text"
                          value={b.rnc}
                          onChange={(e) => {
                            const updated = [...banks];
                            updated[idx].rnc = e.target.value;
                            setBanks(updated);
                          }}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3 py-1.5 text-xs text-slate-100 font-mono"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 3: ROUND & TIMER CONFIGURATION */}
          {activeTab === 'round' && round && (
            <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-5">
              <div className="font-bold text-white">Configuración de la Ronda de Subasta de Visibilidad</div>
              <p className="text-xs text-slate-400">
                La fecha de finalización determina cuándo se corona al ganador y se resetea la siguiente ronda.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[11px] text-slate-400">Título de la Ronda</label>
                  <input
                    type="text"
                    value={round.title}
                    onChange={(e) => setRound({ ...round, title: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3 py-2 text-slate-100"
                  />
                </div>

                <div>
                  <label className="text-[11px] text-slate-400">Incremento Mínimo (DOP)</label>
                  <input
                    type="number"
                    value={round.minIncrementDop}
                    onChange={(e) => setRound({ ...round, minIncrementDop: Number(e.target.value) })}
                    className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3 py-2 text-slate-100 font-mono"
                  />
                </div>
              </div>

              <button
                onClick={async () => {
                  await api.updateAdminConfig({ round });
                  sounds.playDing();
                  setActionMessage('Ronda actualizada.');
                  setTimeout(() => setActionMessage(null), 3000);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
              >
                <Save className="h-4 w-4" />
                <span>Guardar Parámetros de Ronda</span>
              </button>
            </div>
          )}

        </div>

      </div>
    </div>
  );
};
