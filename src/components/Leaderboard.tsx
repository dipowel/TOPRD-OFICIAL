import React, { useState, useEffect, useMemo } from 'react';
import { ParticipantProfile, CategoryId, AuctionRoundConfig } from '../types';
import { formatDOP } from '../utils/helpers';
import { formatWhatsAppUrl } from '../utils/whatsapp';
import {
  Crown,
  CheckCircle2,
  MapPin,
  Flame,
  Clock,
  Sparkles,
  Share2,
  Heart,
  TrendingUp,
  MessageCircle,
  Instagram,
  Globe,
  Award,
  Layers,
  Zap,
} from 'lucide-react';
import { sounds } from '../utils/audio';

interface LeaderboardProps {
  rankings: ParticipantProfile[];
  activeCategory: CategoryId;
  roundConfig: AuctionRoundConfig;
  minNextBid: number;
  onOpenBidModal: (profile?: ParticipantProfile) => void;
  onSelectProfile: (profile: ParticipantProfile) => void;
  onShareProfile: (profile: ParticipantProfile, rank: number) => void;
  likedIds: Set<string>;
  onToggleLike: (profileId: string) => void;
  onOpenHallOfFame: () => void;
  onOpenTerms: () => void;
}

export const Leaderboard: React.FC<LeaderboardProps> = ({
  rankings,
  activeCategory,
  roundConfig,
  minNextBid,
  onOpenBidModal,
  onSelectProfile,
  onShareProfile,
  likedIds,
  onToggleLike,
  onOpenHallOfFame,
}) => {
  // Filtro de posiciones: 'all' | 'top10' | 'top20'
  const [filterMode, setFilterMode] = useState<'all' | 'top10' | 'top20'>('all');

  // Cuenta regresiva de la ronda activa
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 168,
    minutes: 0,
    seconds: 0,
  });

  useEffect(() => {
    const calculateTime = () => {
      const target = roundConfig.endsAt ? new Date(roundConfig.endsAt).getTime() : Date.now() + 1000 * 60 * 60 * 24 * 7;
      const diff = Math.max(0, target - Date.now());
      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((diff % (1000 * 60)) / 1000);
      setTimeLeft({ hours, minutes, seconds });
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [roundConfig]);

  // Lista filtrada
  const displayedRankings = useMemo(() => {
    if (filterMode === 'top10') return rankings.slice(0, 10);
    if (filterMode === 'top20') return rankings.slice(0, 20);
    return rankings;
  }, [rankings, filterMode]);

  const topLeader = rankings.length > 0 ? rankings[0] : null;
  const restRankings = displayedRankings.slice(1);

  return (
    <div className="space-y-6">
      {/* 1. Header Banner de la Subasta Semanal */}
      <div className="rounded-3xl border border-amber-500/25 bg-gradient-to-b from-[#141b2e] to-[#0c1220] p-4 sm:p-6 shadow-2xl space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-400 border border-amber-400/30 shadow-[0_0_20px_rgba(245,158,11,0.2)]">
              <Crown className="h-6 w-6 fill-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm sm:text-base font-black text-white">
                  {roundConfig.title || 'Subasta de Visibilidad Semanal — Ronda Activa'}
                </h2>
                <span className="rounded-full bg-emerald-500/20 border border-emerald-500/30 px-2 py-0.5 text-[10px] font-black text-emerald-300 animate-pulse">
                  EN VIVO
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                El ganador del #1 asegura la máxima exposición y visitas directas a su negocio.
              </p>
            </div>
          </div>
          <button
            onClick={onOpenHallOfFame}
            className="self-start sm:self-auto flex items-center gap-1.5 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-400/20 transition-all cursor-pointer"
          >
            <Award className="h-4 w-4 text-amber-400" />
            <span>Salón de la Fama</span>
          </button>
        </div>

        {/* Temporizador y Contadores */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs">
          <div className="flex items-center gap-2 text-slate-300">
            <Clock className="h-4 w-4 text-amber-400" />
            <span>Cierre de Ronda:</span>
            <span className="font-mono font-bold text-amber-300 text-sm bg-black/40 px-2.5 py-1 rounded-lg border border-white/5">
              {timeLeft.hours}h {timeLeft.minutes}m {timeLeft.seconds}s
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-400">Total Participando:</span>
            <strong className="text-white font-mono bg-white/5 px-2 py-0.5 rounded-md">
              {rankings.length} marcas
            </strong>
          </div>
        </div>
      </div>

      {/* 2. Filtros Rápidos de Puestos (Todos, Top 10, Top 20) */}
      <div className="rounded-2xl border border-white/10 bg-[#0e1628] p-2 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            onClick={() => {
              sounds.playDing();
              setFilterMode('all');
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterMode === 'all'
                ? 'bg-amber-400 text-slate-950 font-black shadow-md'
                : 'text-slate-400 hover:text-white bg-white/5'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Todos ({rankings.length})</span>
          </button>
          <button
            onClick={() => {
              sounds.playDing();
              setFilterMode('top10');
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterMode === 'top10'
                ? 'bg-emerald-500 text-slate-950 font-black shadow-md'
                : 'text-slate-400 hover:text-white bg-white/5'
            }`}
          >
            <Flame className="h-3.5 w-3.5 text-emerald-300" />
            <span>TOP 10</span>
          </button>
          <button
            onClick={() => {
              sounds.playDing();
              setFilterMode('top20');
            }}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              filterMode === 'top20'
                ? 'bg-blue-500 text-white font-black shadow-md'
                : 'text-slate-400 hover:text-white bg-white/5'
            }`}
          >
            <Zap className="h-3.5 w-3.5 text-blue-300" />
            <span>TOP 20</span>
          </button>
        </div>

        <div className="text-[11px] text-slate-400 px-2 font-medium">
          Entrar al TOP 10: <strong className="text-emerald-400 font-mono">RD$ 100</strong> | TOP 20: <strong className="text-blue-400 font-mono">RD$ 50</strong>
        </div>
      </div>

      {/* 3. Renderizado del Ranking */}
      {rankings.length === 0 ? (
        /* Empty State */
        <div className="rounded-3xl border border-white/10 bg-[#0c1220] p-12 text-center space-y-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-400/10 border border-amber-400/30 text-amber-400 mx-auto">
            <Crown className="h-8 w-8" />
          </div>
          <div>
            <h3 className="text-lg font-black text-white">No hay participantes en este filtro</h3>
            <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
              Sé el primero en reclamar la corona de visibilidad y asegurar las visitas de todo el país.
            </p>
          </div>
          <button
            onClick={() => {
              sounds.playDing();
              onOpenBidModal();
            }}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3 font-black text-slate-950 text-xs shadow-lg hover:scale-105 transition-all cursor-pointer"
          >
            <TrendingUp className="h-4 w-4" />
            <span>Pujar y ser el #1 con RD$ 100</span>
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Card Destacada: Puesto #1 (Líder Supremo) */}
          {topLeader && (
            <div className="relative rounded-3xl border-2 border-amber-400 bg-gradient-to-b from-[#18223a] via-[#101728] to-[#0a0f1c] p-5 sm:p-7 shadow-[0_15px_40px_rgba(245,158,11,0.25)] space-y-5 overflow-hidden">
              <div className="absolute top-0 right-0 bg-gradient-to-l from-amber-400 to-amber-500 text-slate-950 font-black text-[11px] px-4 py-1.5 rounded-bl-2xl uppercase tracking-wider flex items-center gap-1.5 shadow-md">
                <Sparkles className="h-3.5 w-3.5 fill-slate-950" />
                <span>Líder Supremo #1</span>
              </div>

              <div className="flex flex-col sm:flex-row items-center gap-5 pt-2 text-center sm:text-left">
                <div className="relative">
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 text-amber-400">
                    <Crown className="h-6 w-6 fill-amber-400 drop-shadow-md" />
                  </div>
                  <img
                    src={topLeader.image_url}
                    alt={topLeader.name}
                    referrerPolicy="no-referrer"
                    onClick={() => onSelectProfile(topLeader)}
                    className="h-24 w-24 sm:h-28 sm:w-28 rounded-3xl object-cover ring-4 ring-amber-400/80 shadow-2xl bg-slate-900 cursor-pointer hover:scale-105 transition-transform"
                  />
                  <span className="absolute -bottom-2 -right-2 flex h-7 w-7 items-center justify-center rounded-xl bg-amber-400 text-slate-950 font-black text-xs font-mono shadow-md">
                    #1
                  </span>
                </div>

                <div className="flex-1 space-y-2 min-w-0">
                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                    <h3
                      onClick={() => onSelectProfile(topLeader)}
                      className="text-xl sm:text-2xl font-black text-white hover:text-amber-300 transition-colors cursor-pointer"
                    >
                      {topLeader.name}
                    </h3>
                    {topLeader.is_verified && (
                      <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0" />
                    )}
                  </div>

                  <p className="text-xs sm:text-sm text-slate-300 line-clamp-2">
                    {topLeader.description}
                  </p>

                  <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-xs text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-amber-400" />
                      {topLeader.location || 'Santo Domingo'}
                    </span>
                    <span>•</span>
                    <span className="flex items-center gap-1 text-emerald-400 font-semibold">
                      <Flame className="h-3.5 w-3.5" />
                      #1 en Popularidad
                    </span>
                  </div>
                </div>
              </div>

              {/* Botón Dorado de Puja Líder */}
              <div className="rounded-2xl border border-amber-400/40 bg-gradient-to-r from-amber-500/20 via-amber-400/20 to-amber-500/20 p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
                <div>
                  <div className="text-xs text-amber-300 font-bold uppercase tracking-wider">
                    Puja de Trono Activa
                  </div>
                  <div className="font-mono text-2xl font-black text-amber-300">
                    {formatDOP(topLeader.current_bid_dop)} DOP
                  </div>
                </div>

                <button
                  onClick={() => {
                    sounds.playDing();
                    onOpenBidModal(topLeader);
                  }}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 px-6 py-3 font-black text-slate-950 text-xs shadow-lg hover:scale-105 active:scale-95 transition-all cursor-pointer"
                >
                  <TrendingUp className="h-4 w-4 fill-slate-950" />
                  <span>Destronar con {formatDOP(topLeader.current_bid_dop + 100)} DOP</span>
                </button>
              </div>

              {/* Acciones Rápidas (WhatsApp, Redes, Viral) */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div className="flex items-center gap-2">
                  {topLeader.whatsapp && (
                    <a
                      href={formatWhatsAppUrl(topLeader.whatsapp, topLeader.name)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500/20 border border-emerald-500/40 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-500/30 transition-colors"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {topLeader.instagram && (
                    <a
                      href={`https://instagram.com/${topLeader.instagram.replace('@', '')}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-purple-500/20 border border-purple-500/40 px-3 py-1.5 text-xs font-bold text-purple-300 hover:bg-purple-500/30 transition-colors"
                    >
                      <Instagram className="h-3.5 w-3.5" />
                      <span>Instagram</span>
                    </a>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onShareProfile(topLeader, 1)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 hover:bg-white/15 px-3 py-1.5 text-xs font-bold text-slate-200 transition-colors cursor-pointer"
                  >
                    <Share2 className="h-3.5 w-3.5 text-amber-400" />
                    <span>Tarjeta Viral</span>
                  </button>
                  <button
                    onClick={() => {
                      sounds.playDing();
                      onToggleLike(topLeader.id);
                    }}
                    className={`p-2 rounded-xl border transition-colors cursor-pointer ${
                      likedIds.has(topLeader.id)
                        ? 'border-red-500/50 bg-red-500/20 text-red-400'
                        : 'border-white/10 bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${likedIds.has(topLeader.id) ? 'fill-red-400' : ''}`} />
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Lista del Puesto #2 en adelante */}
          <div className="space-y-3 pt-2">
            {restRankings.map((participant, index) => {
              const rank = index + 2;
              const isTop10 = rank <= 10;
              const isTop20 = rank <= 20;

              return (
                <div
                  key={participant.id}
                  className={`rounded-2xl border p-4 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                    rank === 2
                      ? 'border-slate-300/40 bg-gradient-to-r from-slate-800/60 to-[#0e1628]'
                      : rank === 3
                      ? 'border-amber-700/40 bg-gradient-to-r from-[#24170e]/60 to-[#0e1628]'
                      : isTop10
                      ? 'border-emerald-500/20 bg-[#0e1628] hover:border-emerald-500/40'
                      : 'border-white/10 bg-[#0a0f1c] hover:border-white/20'
                  }`}
                >
                  {/* Left info */}
                  <div className="flex items-center gap-3.5">
                    {/* Rank Badge con sintaxis segura */}
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-black ${
                        rank === 2
                          ? 'bg-slate-300 text-slate-950 shadow-md'
                          : rank === 3
                          ? 'bg-amber-600 text-white shadow-md'
                          : isTop10
                          ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                          : isTop20
                          ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                          : 'bg-white/5 text-slate-400 border border-white/10'
                      }`}
                    >
                      #{rank}
                    </div>

                    <img
                      src={participant.image_url}
                      alt={participant.name}
                      referrerPolicy="no-referrer"
                      onClick={() => onSelectProfile(participant)}
                      className="h-12 w-12 rounded-2xl object-cover ring-2 ring-white/10 bg-slate-900 cursor-pointer shrink-0"
                    />

                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4
                          onClick={() => onSelectProfile(participant)}
                          className="font-bold text-white text-sm truncate cursor-pointer hover:text-amber-300"
                        >
                          {participant.name}
                        </h4>
                        {participant.is_verified && (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                        )}
                      </div>
                      <div className="text-[11px] text-slate-400 flex items-center gap-2">
                        <span className="truncate">{participant.description || participant.category}</span>
                        <span>•</span>
                        <span className="shrink-0">{participant.location || 'Santo Domingo'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Right actions */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5">
                    <div className="text-left sm:text-right">
                      <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                        Puja Actual
                      </span>
                      <span className="font-mono text-sm font-black text-amber-400">
                        {formatDOP(participant.current_bid_dop)} DOP
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {participant.whatsapp && (
                        <a
                          href={formatWhatsAppUrl(participant.whatsapp, participant.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="WhatsApp"
                          className="p-2 rounded-xl bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 transition-colors"
                        >
                          <MessageCircle className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        onClick={() => onShareProfile(participant, rank)}
                        className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 transition-colors cursor-pointer"
                        title="Compartir"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => {
                          sounds.playDing();
                          onOpenBidModal(participant);
                        }}
                        className="rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-black px-3.5 py-2 text-xs transition-all active:scale-95 shadow-md cursor-pointer"
                      >
                        Superar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
