import React, { useState, useEffect, useMemo } from 'react';
import { ParticipantProfile, CategoryId, AuctionRoundConfig } from '../types';
import { formatDOP, formatUSD } from '../utils/helpers';
import { formatWhatsAppUrl } from '../utils/whatsapp';
import { TopRDLogo } from './TopRDLogo';
import { 
  Crown, 
  CheckCircle2, 
  MapPin, 
  Star, 
  Flame, 
  Clock, 
  Sparkles, 
  ExternalLink, 
  Share2, 
  Heart, 
  Plus, 
  TrendingUp,
  MessageCircle,
  Instagram,
  Globe,
  Zap,
  Award,
  Layers
} from 'lucide-react';
import { sounds } from '../utils/audio';

type TopTierFilter = 'all' | 'top10' | 'top20';

interface LeaderboardProps {
  rankings: ParticipantProfile[];
  activeCategory: CategoryId;
  roundConfig: AuctionRoundConfig;
  minNextBid: number;
  onOpenBidModal: (targetProfile?: ParticipantProfile) => void;
  onSelectProfile: (profile: ParticipantProfile) => void;
  onShareProfile: (profile: ParticipantProfile, rank: number) => void;
  likedIds: Set<string>;
  onToggleLike: (profileId: string) => void;
  onOpenHallOfFame?: () => void;
  onOpenTerms?: () => void;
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
  onOpenTerms,
}) => {
  const [topTierFilter, setTopTierFilter] = useState<TopTierFilter>('all');
  const [timeLeft, setTimeLeft] = useState<{ hours: number; minutes: number; seconds: number }>({
    hours: 18,
    minutes: 22,
    seconds: 45,
  });

  // Countdown timer for the current round
  useEffect(() => {
    const target = roundConfig?.endsAt ? new Date(roundConfig.endsAt).getTime() : Date.now() + 1000 * 60 * 60 * 18;
    const interval = setInterval(() => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setTimeLeft({ hours: 0, minutes: 0, seconds: 0 });
      } else {
        const hours = Math.floor(diff / (1000 * 60 * 60));
        const minutes = Math.floor((diff / (1000 * 60)) % 60);
        const seconds = Math.floor((diff / 1000) % 60);
        setTimeLeft({ hours, minutes, seconds });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [roundConfig]);

  // Calculations for TOP 10 and TOP 20 thresholds
  const { top10Cutoff, top20Cutoff, top10Count, top20Count } = useMemo(() => {
    const total = rankings.length;
    const top10Profiles = rankings.slice(0, 10);
    const top20Profiles = rankings.slice(0, 20);

    // Min bid in top 10 (base 100 DOP if starting / less than 10 participants)
    const top10Cutoff = top10Profiles.length >= 10 
      ? top10Profiles[top10Profiles.length - 1].current_bid_dop + 50 
      : 100;

    // Min bid in top 20 (base 50 DOP if starting / less than 20 participants)
    const top20Cutoff = top20Profiles.length >= 20 
      ? top20Profiles[top20Profiles.length - 1].current_bid_dop + 25 
      : 50;

    return {
      top10Cutoff,
      top20Cutoff,
      top10Count: Math.min(total, 10),
      top20Count: Math.min(total, 20),
    };
  }, [rankings]);

  // Filter rankings according to topTierFilter
  const displayedRankings = useMemo(() => {
    if (topTierFilter === 'top10') {
      return rankings.slice(0, 10);
    }
    if (topTierFilter === 'top20') {
      return rankings.slice(0, 20);
    }
    return rankings;
  }, [rankings, topTierFilter]);

  const topLeader = displayedRankings[0] || null;
  const otherRanked = displayedRankings.slice(1);

  return (
    <div className="space-y-6">
      
      {/* ⏱️ VISIBILITY AUCTION BANNER (COUNTDOWN & HALL OF FAME) */}
      <div className="rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-950/40 via-[#0e172a]/70 to-amber-950/40 p-4 backdrop-blur-xl shadow-[0_4px_25px_rgba(245,158,11,0.15)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs sm:text-sm">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/10 border border-amber-500/30 p-1">
            <TopRDLogo variant="icon" size="sm" />
          </div>
          <div>
            <div className="font-extrabold text-white flex items-center gap-2">
              <span>{roundConfig?.title || 'Subasta de Visibilidad Semanal'}</span>
              <span className="inline-flex rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.2 text-[10px] font-bold">
                EN VIVO
              </span>
            </div>
            <p className="text-slate-400 text-xs">
              El ganador del #1 asegura la máxima exposición y visitas directas a su negocio.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-stretch sm:self-auto justify-between sm:justify-end">
          {onOpenHallOfFame && (
            <button
              onClick={onOpenHallOfFame}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/40 bg-amber-400/15 hover:bg-amber-400/25 px-3 py-1.5 text-xs font-black text-amber-300 transition-colors cursor-pointer"
              title="Ver Ganadores Anteriores"
            >
              <span>🏆 Hall de la Fama</span>
            </button>
          )}

          {/* Countdown Box */}
          <div className="flex items-center gap-1.5 rounded-xl bg-black/50 border border-white/10 px-3 py-1.5 font-mono text-amber-400 font-bold justify-center">
            <span className="text-slate-400 font-sans text-xs hidden sm:inline">Cierre:</span>
            <span>{String(timeLeft.hours).padStart(2, '0')}h {String(timeLeft.minutes).padStart(2, '0')}m {String(timeLeft.seconds).padStart(2, '0')}s</span>
          </div>
        </div>
      </div>

      {/* 🎯 TOP 10 & TOP 20 TIER SELECTOR & THRESHOLDS BAR */}
      <div className="rounded-2xl border border-white/10 bg-[#090d16]/90 p-3 sm:p-4 backdrop-blur-xl shadow-lg flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        
        {/* Tier Tabs (TOP 10, TOP 20, TODOS) */}
        <div className="flex items-center gap-1.5 bg-black/40 p-1 rounded-xl border border-white/10">
          <button
            id="filter-tier-all"
            onClick={() => {
              sounds.playDing();
              setTopTierFilter('all');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-black transition-all ${
              topTierFilter === 'all'
                ? 'bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 shadow-md scale-[1.02]'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>Todos ({rankings.length})</span>
          </button>

          <button
            id="filter-tier-top10"
            onClick={() => {
              sounds.playDing();
              setTopTierFilter('top10');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-black transition-all ${
              topTierFilter === 'top10'
                ? 'bg-gradient-to-r from-emerald-400 to-emerald-500 text-slate-950 shadow-[0_0_15px_rgba(16,185,129,0.3)] scale-[1.02]'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
            <span>TOP 10 ({top10Count})</span>
          </button>

          <button
            id="filter-tier-top20"
            onClick={() => {
              sounds.playDing();
              setTopTierFilter('top20');
            }}
            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-black transition-all ${
              topTierFilter === 'top20'
                ? 'bg-gradient-to-r from-blue-400 to-indigo-500 text-white shadow-[0_0_15px_rgba(59,130,246,0.3)] scale-[1.02]'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Zap className="h-3.5 w-3.5 text-cyan-300" />
            <span>TOP 20 ({top20Count})</span>
          </button>
        </div>

        {/* Dynamic Qualifying Threshold Pill indicators */}
        <div className="flex items-center gap-2 overflow-x-auto text-[11px] sm:text-xs">
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-emerald-500/30 bg-emerald-950/30 text-slate-300 whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
            <span className="text-slate-400 font-medium">Entrar al TOP 10:</span>
            <span className="font-mono font-bold text-emerald-400">{formatDOP(top10Cutoff)} DOP</span>
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-blue-500/30 bg-blue-950/30 text-slate-300 whitespace-nowrap">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            <span className="text-slate-400 font-medium">Entrar al TOP 20:</span>
            <span className="font-mono font-bold text-blue-300">{formatDOP(top20Cutoff)} DOP</span>
          </div>
        </div>

      </div>

      {/* 👑 #1 SPOTLIGHT LEADER CARD */}
      {topLeader ? (
        <div 
          id="spotlight-top1-card"
          className="relative overflow-hidden rounded-[28px] border-2 border-amber-500/70 bg-gradient-to-b from-[#141b2d] via-[#0b101c] to-[#070b14] p-5 sm:p-7 shadow-[0_0_50px_rgba(245,158,11,0.25),inset_0_1px_2px_rgba(255,255,255,0.2)] text-center transition-all"
        >
          {/* Subtle starry / golden ambient background */}
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_30%,rgba(245,158,11,0.15),transparent_70%)] pointer-events-none" />
          
          {/* Header Row: #1 numeral on left, ⭐ LÍDER ACTUAL on right */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="font-mono text-3xl sm:text-4xl font-black text-amber-400 tracking-tighter">
                #1
              </span>
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/40 bg-amber-500/20 px-2.5 py-0.5 text-[11px] font-black text-amber-300">
                <Crown className="h-3 w-3 fill-amber-400" />
                TOP 10 ÉLITE
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-500/40 bg-amber-950/60 px-3.5 py-1 text-xs font-black text-amber-300 shadow-[0_2px_12px_rgba(245,158,11,0.3)]">
              <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
              <span>LÍDER SUPREMO</span>
            </div>
          </div>

          {/* Centered Crown + Avatar */}
          <div className="relative z-10 my-3 flex flex-col items-center justify-center">
            
            <div className="relative">
              {/* Crown on top */}
              <div className="absolute -top-6 left-1/2 -translate-x-1/2 z-20">
                <Crown className="h-9 w-9 text-amber-400 fill-amber-400 drop-shadow-[0_4px_12px_rgba(245,158,11,0.6)]" />
              </div>

              {/* Avatar */}
              <div className="relative flex items-center justify-center p-3">
                <div className="absolute inset-0 rounded-full bg-gradient-to-tr from-amber-500/40 via-yellow-400/30 to-amber-600/40 blur-md" />
                
                <img
                  src={topLeader.image_url}
                  alt={topLeader.name}
                  referrerPolicy="no-referrer"
                  onClick={() => onSelectProfile(topLeader)}
                  className="relative z-10 h-28 w-28 sm:h-32 sm:w-32 rounded-full object-cover ring-4 ring-amber-400 shadow-[0_10px_30px_rgba(0,0,0,0.7)] cursor-pointer hover:scale-105 transition-transform bg-slate-900"
                  onError={(e) => {
                    (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=400&auto=format&fit=crop&q=80';
                  }}
                />
              </div>
            </div>

            {/* Title & Verified Checkmark */}
            <div className="mt-2 flex items-center justify-center gap-2">
              <h2 
                onClick={() => onSelectProfile(topLeader)}
                className="text-2xl sm:text-3xl font-black text-white tracking-tight cursor-pointer hover:text-amber-300 transition-colors"
              >
                {topLeader.name}
              </h2>
              {topLeader.is_verified && (
                <CheckCircle2 className="h-6 w-6 text-emerald-400 fill-emerald-400/20" />
              )}
            </div>

            {/* Description / Slogan */}
            <p className="mt-1.5 max-w-md text-xs sm:text-sm text-slate-300 font-medium leading-relaxed">
              {topLeader.description}
            </p>

            {/* Metadata Badges Row */}
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
              <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-slate-200 backdrop-blur-md">
                <Star className="h-3.5 w-3.5 fill-emerald-400 text-emerald-400" />
                <span>{topLeader.rating || 4.9} ({topLeader.reviews_count || '2.3K'})</span>
              </div>

              <div className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-xs font-semibold text-slate-200 backdrop-blur-md">
                <MapPin className="h-3.5 w-3.5 text-slate-400" />
                <span>{topLeader.location || 'Santo Domingo'}</span>
              </div>

              <div className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-semibold text-amber-300 backdrop-blur-md">
                <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span>#1 en Popularidad</span>
              </div>
            </div>

            {/* Large Golden Action Box: RD$ DOP */}
            <div className="mt-6 w-full max-w-lg">
              <button
                id="top-bidder-action-btn"
                onClick={() => {
                  sounds.playDing();
                  onOpenBidModal(topLeader);
                }}
                className="w-full relative group overflow-hidden rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 p-4 text-slate-950 shadow-[0_12px_35px_rgba(245,158,11,0.4),inset_0_1px_1px_rgba(255,255,255,0.6)] ring-2 ring-white/30 transition-all hover:scale-[1.02] hover:shadow-[0_16px_45px_rgba(245,158,11,0.6)] active:scale-[0.98]"
              >
                <div className="flex items-center justify-center gap-2 text-xl sm:text-2xl font-black font-mono">
                  <Crown className="h-6 w-6 fill-slate-950" />
                  <span>{formatDOP(topLeader.current_bid_dop)} DOP</span>
                </div>
                <div className="text-xs font-bold uppercase tracking-wider text-slate-900/80 mt-0.5">
                  {topLeader.current_bid_dop > 0
                    ? `Mantener posición #1 • Pujar para destronar con ${formatDOP(topLeader.current_bid_dop + 100)} DOP`
                    : `Subasta Abierta (RD$ 0) • Sé el primero en liderar el #1 con RD$ 100 DOP`}
                </div>
              </button>
            </div>

            {/* Secondary Actions (WhatsApp, Instagram, Share) */}
            <div className="mt-4 flex items-center justify-center gap-3">
              {topLeader.whatsapp && (
                <a
                  href={formatWhatsAppUrl(topLeader.whatsapp, topLeader.name)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3 py-1.5 text-xs font-bold text-emerald-300 hover:bg-emerald-900/60 hover:text-emerald-200 transition-colors shadow-sm"
                  title="Abrir WhatsApp del negocio"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-emerald-400 fill-emerald-400/20" />
                  <span>WhatsApp</span>
                </a>
              )}

              {topLeader.instagram && (
                <a
                  href={`https://instagram.com/${topLeader.instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-pink-500/30 bg-pink-950/40 px-3 py-1.5 text-xs font-bold text-pink-300 hover:bg-pink-900/40 transition-colors"
                >
                  <Instagram className="h-3.5 w-3.5 text-pink-400" />
                  <span>Instagram</span>
                </a>
              )}

              <button
                onClick={() => onShareProfile(topLeader, 1)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-bold text-slate-300 hover:bg-white/10 transition-colors"
              >
                <Share2 className="h-3.5 w-3.5 text-amber-400" />
                <span>Tarjeta Viral</span>
              </button>

              <button
                onClick={() => onToggleLike(topLeader.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors ${
                  likedIds.has(topLeader.id)
                    ? 'border-red-500/40 bg-red-950/40 text-red-400'
                    : 'border-white/10 bg-white/[0.05] text-slate-400 hover:text-white'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${likedIds.has(topLeader.id) ? 'fill-red-400' : ''}`} />
              </button>
            </div>

          </div>

        </div>
      ) : (
        <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-12 text-center">
          <Crown className="mx-auto h-12 w-12 text-slate-500 mb-3" />
          <h3 className="text-lg font-bold text-white">No hay participantes en este filtro</h3>
          <p className="text-slate-400 text-xs mt-1">Sé el primero en reclamar la corona de visibilidad.</p>
          <button
            onClick={() => onOpenBidModal()}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-emerald-400 to-emerald-500 hover:from-emerald-300 hover:to-emerald-400 px-6 py-3 text-sm font-black text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.35)] hover:scale-105 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Pujar y ser el #1 con RD$ 100</span>
          </button>
        </div>
      )}

      {/* 📋 LIST OF RANKED PARTICIPANTS WITH TIER BADGES AND SECTION DIVIDERS */}
      {otherRanked.length > 0 && (
        <div className="space-y-3">
          
          {otherRanked.map((profile, index) => {
            const rank = index + 2;
            
            // Determine tier category and styling
            const isTop10 = rank <= 10;
            const isTop20 = rank > 10 && rank <= 20;
            const isAspirant = rank > 20;

            let badgeStyle = 'border border-slate-700 bg-slate-900/60 text-slate-300';
            let rankColor = 'text-slate-400';
            let tierTag = null;
            
            if (rank === 2) {
              badgeStyle = 'border-2 border-emerald-500/80 bg-emerald-950/30 text-emerald-400 shadow-[0_0_15px_rgba(16,185,129,0.2)]';
              rankColor = 'text-white font-black';
              tierTag = <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-2 py-0.5 rounded-full">⭐ TOP 10 ÉLITE</span>;
            } else if (rank === 3) {
              badgeStyle = 'border-2 border-amber-600/70 bg-amber-950/30 text-amber-400';
              rankColor = 'text-amber-400 font-black';
              tierTag = <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-full">⭐ TOP 10 ÉLITE</span>;
            } else if (isTop10) {
              badgeStyle = 'border border-emerald-500/40 bg-emerald-950/20 text-emerald-300';
              rankColor = 'text-emerald-400 font-black';
              tierTag = <span className="text-[10px] font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/20 px-2 py-0.5 rounded-full">TOP 10</span>;
            } else if (isTop20) {
              badgeStyle = 'border border-blue-500/40 bg-blue-950/20 text-blue-300';
              rankColor = 'text-blue-300 font-black';
              tierTag = <span className="text-[10px] font-bold text-blue-400 bg-blue-950/40 border border-blue-500/20 px-2 py-0.5 rounded-full">⚡ TOP 20</span>;
            } else {
              badgeStyle = 'border border-slate-700 bg-slate-900/80 text-slate-300';
              rankColor = 'text-slate-400 font-bold';
              tierTag = <span className="text-[10px] font-medium text-slate-400 bg-slate-800/60 border border-white/5 px-2 py-0.5 rounded-full">🚀 Aspirante</span>;
            }

            // Visual section headers in "all" view
            const showTop20Divider = topTierFilter === 'all' && rank === 11;
            const showAspirantDivider = topTierFilter === 'all' && rank === 21;

            return (
              <React.Fragment key={profile.id}>
                
                {/* Section Header: Entering TOP 20 bracket */}
                {showTop20Divider && (
                  <div className="py-2 flex items-center gap-3 text-xs text-blue-400 font-bold">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-blue-500/40 to-transparent" />
                    <div className="flex items-center gap-1.5 bg-blue-950/60 border border-blue-500/30 px-3 py-1 rounded-full">
                      <Zap className="h-3.5 w-3.5 text-blue-400" />
                      <span>ZONA TOP 20 DESTACADOS (#11 - #20)</span>
                    </div>
                    <div className="h-px flex-1 bg-gradient-to-r from-blue-500/40 via-transparent to-transparent" />
                  </div>
                )}

                {/* Section Header: Entering Aspirants bracket */}
                {showAspirantDivider && (
                  <div className="py-2 flex items-center gap-3 text-xs text-slate-400 font-bold">
                    <div className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-700 to-transparent" />
                    <div className="flex items-center gap-1.5 bg-slate-900/80 border border-white/10 px-3 py-1 rounded-full">
                      <TrendingUp className="h-3.5 w-3.5 text-slate-400" />
                      <span>ZONA DE PARTICIPANTES EN CARRERA (#21+)</span>
                    </div>
                    <div className="h-px flex-1 bg-gradient-to-r from-slate-700 to-transparent" />
                  </div>
                )}

                <div
                  id={`ranking-item-${rank}`}
                  className={`group relative flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-3xl border p-4 sm:p-5 backdrop-blur-xl transition-all shadow-[0_8px_30px_rgba(0,0,0,0.4)] ${
                    isTop10 
                      ? 'border-emerald-500/20 bg-[#0c1322]/90 hover:border-emerald-500/40 hover:bg-[#0f192e]'
                      : isTop20
                      ? 'border-blue-500/20 bg-[#0a1020]/90 hover:border-blue-500/40 hover:bg-[#0d152a]'
                      : 'border-white/[0.08] bg-[#0c1220]/80 hover:border-white/20 hover:bg-[#10182b]'
                  }`}
                >
                  {/* Left: Numeral (#2, #3, #4...) + Avatar + Details */}
                  <div className="flex items-center gap-3.5 sm:gap-5 min-w-0 w-full sm:w-auto">
                    
                    {/* Rank Numeral */}
                    <div className={`font-mono text-2xl sm:text-3xl shrink-0 ${rankColor}`}>
                      #{rank}
                    </div>

                    {/* Circular Avatar */}
                    <img
                      src={profile.image_url}
                      alt={profile.name}
                      referrerPolicy="no-referrer"
                      onClick={() => onSelectProfile(profile)}
                      className={`h-14 w-14 sm:h-16 sm:w-16 rounded-full object-cover shrink-0 ring-2 bg-slate-900 cursor-pointer shadow-md transition-transform group-hover:scale-105 ${
                        isTop10 ? 'ring-emerald-400/40' : isTop20 ? 'ring-blue-400/40' : 'ring-white/15'
                      }`}
                      onError={(e) => {
                        (e.target as HTMLImageElement).src = 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400&auto=format&fit=crop&q=80';
                      }}
                    />

                    {/* Info */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 
                          onClick={() => onSelectProfile(profile)}
                          className="font-bold text-white text-base sm:text-lg tracking-tight truncate cursor-pointer hover:text-amber-300 transition-colors"
                        >
                          {profile.name}
                        </h3>
                        {profile.is_verified && (
                          <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                        )}
                        {tierTag}
                      </div>

                      <p className="text-xs text-slate-300 line-clamp-1 mt-0.5">
                        {profile.description}
                      </p>

                      {/* Mini Badges: Rating & Location */}
                      <div className="mt-2 flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1 text-slate-300 font-medium">
                          <Star className="h-3 w-3 fill-emerald-400 text-emerald-400" />
                          <span>{profile.rating || 4.6} ({profile.reviews_count || '1.8K'})</span>
                        </span>

                        <span>•</span>

                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-500" />
                          <span>{profile.location || 'Santo Domingo'}</span>
                        </span>
                      </div>

                    </div>

                  </div>

                  {/* Right: Amount Box + Outbid Action */}
                  <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-3 sm:pt-0 border-t sm:border-t-0 border-white/5">
                    
                    {/* Contact icons (WhatsApp & Instagram), Share & Like */}
                    <div className="flex items-center gap-1">
                      {profile.whatsapp && (
                        <a
                          href={formatWhatsAppUrl(profile.whatsapp, profile.name)}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Abrir chat de WhatsApp del negocio"
                          className="p-2 text-emerald-400 hover:text-emerald-300 hover:bg-emerald-500/10 rounded-xl transition-all"
                        >
                          <MessageCircle className="h-4 w-4 fill-emerald-400/20" />
                        </a>
                      )}

                      {profile.instagram && (
                        <a
                          href={`https://instagram.com/${profile.instagram.replace('@', '').trim()}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="Ver perfil de Instagram"
                          className="p-2 text-pink-400 hover:text-pink-300 hover:bg-pink-500/10 rounded-xl transition-all"
                        >
                          <Instagram className="h-4 w-4" />
                        </a>
                      )}

                      <button
                        onClick={() => onShareProfile(profile, rank)}
                        title="Compartir tarjeta"
                        className="p-2 text-slate-400 hover:text-white transition-colors"
                      >
                        <Share2 className="h-4 w-4" />
                      </button>

                      <button
                        onClick={() => onToggleLike(profile.id)}
                        title="Me gusta"
                        className={`p-2 transition-colors ${
                          likedIds.has(profile.id) ? 'text-red-400' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        <Heart className={`h-4 w-4 ${likedIds.has(profile.id) ? 'fill-red-400' : ''}`} />
                      </button>
                    </div>

                    {/* Price Button Box */}
                    <button
                      onClick={() => {
                        sounds.playDing();
                        onOpenBidModal(profile);
                      }}
                      className={`rounded-2xl px-4 py-2.5 font-mono text-sm sm:text-base font-black transition-all hover:scale-105 active:scale-95 text-center ${badgeStyle}`}
                      title={`Pujar para superar puesto #${rank}`}
                    >
                      <div>{formatDOP(profile.current_bid_dop)} DOP</div>
                    </button>

                  </div>

                </div>
              </React.Fragment>
            );
          })}

        </div>
      )}

      {/* Bottom Sticky Outbid Prompt */}
      {topLeader && (
        <div className="rounded-2xl border border-emerald-500/30 bg-emerald-950/20 p-4 sm:p-5 backdrop-blur-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-center sm:text-left">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <div className="text-base font-black text-white">
                🔥 ¿Quieres asegurar tu puesto en el TOP 10 / TOP 20?
              </div>
              <p className="text-xs text-slate-300">
                Puja para el #1: <span className="font-mono font-bold text-amber-400">{formatDOP(topLeader.current_bid_dop + 50)} DOP</span> • Entrar al TOP 10: <span className="font-mono font-bold text-emerald-400">{formatDOP(top10Cutoff)} DOP</span> • Entrar al TOP 20: <span className="font-mono font-bold text-blue-300">{formatDOP(top20Cutoff)} DOP</span>
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sounds.playDing();
              onOpenBidModal();
            }}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3 font-black text-slate-950 shadow-[0_0_20px_rgba(16,185,129,0.4)] hover:scale-105 transition-all"
          >
            <span>PUJAR POR VISIBILIDAD</span>
          </button>
        </div>
      )}

    </div>
  );
};
