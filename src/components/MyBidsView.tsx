import React, { useState, useEffect, useCallback } from 'react';
import { BidRecord, ParticipantProfile } from '../types';
import { formatDOP, formatUSD, timeAgo, getClientUserId, getUserPlacedBidIds } from '../utils/helpers';
import { api } from '../services/api';
import { TrendingUp, Clock, CheckCircle2, AlertCircle, Plus, Sparkles, RefreshCw, Building2 } from 'lucide-react';
import { sounds } from '../utils/audio';
import { useAuth } from '../context/AuthContext';

interface MyBidsViewProps {
  onOpenBidModal: () => void;
  onSelectProfile: (profile: ParticipantProfile) => void;
  allProfiles: ParticipantProfile[];
}

export const MyBidsView: React.FC<MyBidsViewProps> = ({
  onOpenBidModal,
  onSelectProfile,
  allProfiles,
}) => {
  const { currentUser, signInWithGoogle } = useAuth();
  const [userBids, setUserBids] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadBids = useCallback(async () => {
    if (!currentUser) {
      setUserBids([]);
      setLoading(false);
      setIsRefreshing(false);
      return;
    }

    setLoading(true);
    try {
      const userId = currentUser.uid || currentUser.email || '';
      const res = await api.getUserBids(userId, []);
      setUserBids(res.bids || []);
    } catch (err) {
      console.error('Error loading user bids:', err);
      setUserBids([]);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }, [currentUser]);

  useEffect(() => {
    loadBids();
  }, [loadBids]);

  const handleManualRefresh = () => {
    if (!currentUser) return;
    setIsRefreshing(true);
    sounds.playDing();
    loadBids();
  };

  return (
    <div className="space-y-6">
      
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black text-white flex items-center gap-2">
            <TrendingUp className="h-6 w-6 text-emerald-400" />
            <span>Mis Pujas de Visibilidad</span>
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            Historial de participaciones y estado de verificación de tus transferencias
          </p>
        </div>

        <div className="flex items-center gap-2">
          {currentUser && (
            <button
              onClick={handleManualRefresh}
              disabled={loading || isRefreshing}
              className="inline-flex items-center gap-1.5 rounded-2xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-white/10 hover:text-white transition-colors"
              title="Actualizar mis pujas"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-emerald-400' : ''}`} />
              <span className="hidden sm:inline">Actualizar</span>
            </button>
          )}

          <button
            onClick={() => {
              sounds.playDing();
              onOpenBidModal();
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-5 py-2.5 text-xs font-black text-slate-950 shadow-lg hover:bg-emerald-400 transition-all"
          >
            <Plus className="h-4 w-4 stroke-[3]" />
            <span>Nueva Puja</span>
          </button>
        </div>
      </div>

      {/* When Logged Out: Privacy & Login Guard */}
      {!currentUser ? (
        <div className="rounded-3xl border border-white/10 bg-gradient-to-b from-[#10192e] to-[#0a0f1c] p-8 sm:p-12 text-center space-y-4 shadow-xl">
          <div className="h-16 w-16 rounded-3xl bg-white/[0.05] border border-white/10 flex items-center justify-center mx-auto text-emerald-400 shadow-md">
            <TrendingUp className="h-8 w-8" />
          </div>

          <div className="space-y-2">
            <h3 className="text-xl font-black text-white">
              Inicia Sesión para ver tus Pujas
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-md mx-auto leading-relaxed">
              Tus comprobantes de transferencia y participaciones se asocian de forma segura y privada a tu cuenta. Inicia sesión con Google para consultar el estado de tus pujas en vivo.
            </p>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <button
              onClick={signInWithGoogle}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black px-6 py-3 text-xs shadow-lg transition-transform active:scale-95 cursor-pointer"
            >
              <span>Iniciar Sesión con Google</span>
            </button>

            <button
              onClick={() => {
                sounds.playDing();
                onOpenBidModal();
              }}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 text-white font-bold px-5 py-3 text-xs transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-400" />
              <span>Hacer una Puja</span>
            </button>
          </div>
        </div>
      ) : loading ? (
        <div className="p-12 text-center text-slate-500">Cargando tus pujas registradas...</div>
      ) : userBids.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-12 text-center space-y-3">
          <TrendingUp className="mx-auto h-12 w-12 text-slate-600" />
          <h3 className="text-lg font-bold text-white">No tienes pujas activas en esta cuenta</h3>
          <p className="text-xs text-slate-400 max-w-sm mx-auto">
            Participa en la subasta de visibilidad de TopRD.do para posicionar tu marca o proyecto en el TOP 10 / TOP 20 nacional.
          </p>
          <button
            onClick={() => onOpenBidModal()}
            className="mt-2 inline-flex items-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 text-xs font-bold text-slate-950 hover:bg-amber-300"
          >
            <Sparkles className="h-4 w-4" />
            <span>Pujar Ahora</span>
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {userBids.map((b) => {
            const isVerified = b.status === 'verified';
            const isPending = b.status === 'pending';
            const matchedProfile = allProfiles.find(p => p.id === b.profile_id);

            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${
                  isVerified
                    ? 'border-emerald-500/30 bg-emerald-950/20 shadow-md'
                    : isPending
                    ? 'border-amber-500/30 bg-amber-950/20'
                    : 'border-white/10 bg-[#0c1220]'
                }`}
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Profile Avatar if available */}
                  <img
                    src={b.profile_image || matchedProfile?.image_url || 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=200&auto=format&fit=crop&q=80'}
                    alt={b.profile_name || 'Participante'}
                    className="h-12 w-12 rounded-full object-cover shrink-0 ring-2 ring-white/15 bg-slate-900"
                    onError={(e) => {
                      (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=200&auto=format&fit=crop&q=80';
                    }}
                  />

                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span 
                        onClick={() => matchedProfile && onSelectProfile(matchedProfile)}
                        className="font-black text-white text-base cursor-pointer hover:text-amber-300 transition-colors truncate"
                      >
                        {b.profile_name || 'Mi Perfil'}
                      </span>
                      
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                        isVerified
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : isPending
                          ? 'bg-amber-400/20 text-amber-300 border border-amber-400/30'
                          : 'bg-red-500/20 text-red-400'
                      }`}>
                        {isVerified ? '✓ Activa en Ranking' : isPending ? '⏳ En Verificación' : 'Rechazada'}
                      </span>

                      {b.payment_method && (
                        <span className="text-[10px] font-semibold text-slate-400 bg-white/5 border border-white/10 px-2 py-0.5 rounded-full">
                          {b.payment_method === 'paypal' ? 'PayPal' : b.bank_name || 'Transferencia'}
                        </span>
                      )}
                    </div>

                    <div className="text-slate-300 text-xs flex flex-wrap items-center gap-2 sm:gap-3">
                      <span className="text-slate-400">{b.message || 'Puja de visibilidad'}</span>
                      <span>•</span>
                      <span className="text-slate-400">{timeAgo(b.created_at)}</span>
                      {b.reference_number && (
                        <>
                          <span>•</span>
                          <span className="text-amber-400 font-mono text-[11px]">
                            Ref: {b.reference_number}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-4 w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
                  <div className="text-left sm:text-right">
                    <div className="font-mono text-lg font-black text-amber-400">
                      {formatDOP(b.amount_dop)} DOP
                    </div>
                    <div className="text-[10px] text-slate-400">
                      ~ {formatUSD(b.amount_dop)} USD
                    </div>
                  </div>

                  <button
                    onClick={() => {
                      sounds.playDing();
                      if (matchedProfile) {
                        onSelectProfile(matchedProfile);
                      }
                      onOpenBidModal();
                    }}
                    className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/20 px-3.5 py-1.5 text-xs font-bold text-emerald-300 transition-colors"
                  >
                    Aumentar
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

    </div>
  );
};
