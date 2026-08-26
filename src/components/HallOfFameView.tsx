import React, { useEffect, useState } from 'react';
import { 
  Trophy, 
  Crown, 
  ArrowLeft, 
  Calendar, 
  Flame, 
  Sparkles, 
  ExternalLink,
  ShieldCheck,
  Medal,
  RefreshCw,
  Search
} from 'lucide-react';
import { api } from '../services/api';
import { AuctionWinnerRecord } from '../types';

interface HallOfFameViewProps {
  onBack: () => void;
  onSelectProfile?: (profileId: string) => void;
}

export const HallOfFameView: React.FC<HallOfFameViewProps> = ({ onBack, onSelectProfile }) => {
  const [winners, setWinners] = useState<AuctionWinnerRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const loadWinners = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await api.getHallOfFame();
      if (res.success) {
        setWinners(res.winners || []);
      }
    } catch (err: any) {
      console.error('Error loading hall of fame:', err);
      setError(err.message || 'Error al cargar los ganadores históricos');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWinners();
  }, []);

  const filteredWinners = winners.filter((w) => {
    const matchesCategory = selectedCategory === 'all' || w.category === selectedCategory;
    const matchesSearch =
      !searchQuery ||
      w.profile_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.round_title?.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  return (
    <div id="hall-of-fame-page-view" className="min-h-screen bg-[#070b14] text-slate-100 selection:bg-amber-400 selection:text-slate-950 pb-24">
      {/* Top sticky navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090e1b]/95 backdrop-blur-xl px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            id="hall-back-btn"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Volver"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/20">
              <Trophy className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-black text-white leading-none">
                  Hall de la Fama
                </h1>
                <span className="rounded-full bg-amber-400/20 px-2 py-0.5 text-[10px] font-black text-amber-300 border border-amber-400/30">
                  TOP RD 🇩🇴
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                Ganadores y Campeones de Subastas Anteriores
              </span>
            </div>
          </div>
        </div>

        <button
          onClick={loadWinners}
          disabled={loading}
          className="flex h-9 items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 px-3 text-xs font-bold text-slate-300 transition-colors"
          title="Refrescar"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Actualizar</span>
        </button>
      </header>

      {/* Main Container */}
      <main className="max-w-5xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* Hero Header */}
        <div className="relative overflow-hidden rounded-3xl border border-amber-400/30 bg-gradient-to-br from-amber-500/20 via-slate-900/90 to-[#070b14] p-6 sm:p-10 shadow-2xl">
          <div className="absolute -right-10 -bottom-10 h-64 w-64 rounded-full bg-amber-400/10 blur-3xl pointer-events-none" />
          
          <div className="relative z-10 space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full bg-amber-400/15 px-3 py-1 text-xs font-black text-amber-300 border border-amber-400/30">
              <Crown className="h-3.5 w-3.5" />
              <span>Inmortalizados en la Historia Dominicana</span>
            </div>
            
            <h2 className="text-2xl sm:text-4xl font-black text-white tracking-tight">
              Campeones Coronados del Ranking
            </h2>
            
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Cada semana, la figura, negocio o personalidad que mantiene la puja más alta al expirar el temporizador oficial es coronado en este podio permanente de honor y visibilidad.
            </p>
          </div>
        </div>

        {/* Filters and search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0">
            {['all', 'negocios', 'comida', 'influencers', 'politicos'].map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-xl px-3.5 py-1.5 text-xs font-bold capitalize transition-all cursor-pointer whitespace-nowrap ${
                  selectedCategory === cat
                    ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/20'
                    : 'bg-white/5 text-slate-400 hover:bg-white/10 hover:text-white border border-white/5'
                }`}
              >
                {cat === 'all' ? 'Todas las Categorías' : cat}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-500" />
            <input
              type="text"
              placeholder="Buscar campeón..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-white/5 pl-9 pr-3 py-1.5 text-xs text-white placeholder:text-slate-500 focus:border-amber-400 focus:outline-none"
            />
          </div>
        </div>

        {/* List / Grid of Winners */}
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-400 border-t-transparent" />
            <p className="text-xs text-slate-400">Cargando el Salón de la Fama...</p>
          </div>
        ) : filteredWinners.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-[#0e1628] p-12 text-center space-y-4">
            <div className="flex h-16 w-16 mx-auto items-center justify-center rounded-3xl bg-amber-400/10 text-amber-400 border border-amber-400/20">
              <Trophy className="h-8 w-8" />
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-base font-bold text-white">
                Aún no hay campeones en este filtro
              </h3>
              <p className="text-xs text-slate-400">
                Al concluir la ronda semanal en curso, el participante en el puesto #1 se coronará y registrará automáticamente aquí.
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
            {filteredWinners.map((winner, index) => {
              const formattedDate = winner.round_ended_at 
                ? new Date(winner.round_ended_at).toLocaleDateString('es-DO', {
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric',
                  })
                : 'Reciente';

              return (
                <div
                  key={winner.id || index}
                  className="group relative overflow-hidden rounded-3xl border border-amber-400/20 bg-gradient-to-b from-[#111a33] to-[#0a1020] p-6 space-y-4 shadow-xl hover:border-amber-400/50 transition-all"
                >
                  {/* Top Badge */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-amber-400 text-slate-950 font-black text-xs shadow">
                        👑
                      </span>
                      <span className="text-xs font-bold text-amber-300">
                        {winner.round_title || 'Campeón Semanal'}
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-400 bg-white/5 px-2.5 py-1 rounded-full border border-white/5">
                      <Calendar className="h-3 w-3 text-slate-500" />
                      <span>{formattedDate}</span>
                    </div>
                  </div>

                  {/* Profile info */}
                  <div className="flex items-center gap-4">
                    <div className="relative h-16 w-16 shrink-0 rounded-2xl overflow-hidden border-2 border-amber-400 bg-slate-800 shadow-md">
                      <img
                        src={winner.profile_image_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&auto=format&fit=crop&q=80'}
                        alt={winner.profile_name}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>

                    <div className="space-y-1 min-w-0 flex-1">
                      <h4 className="text-base font-black text-white truncate">
                        {winner.profile_name}
                      </h4>
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20">
                          {winner.category}
                        </span>
                        <span className="text-xs text-slate-400">
                          Ganador de Ronda
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Winning Bid Stats */}
                  <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">
                        Puja Ganadora Final
                      </span>
                      <span className="font-mono text-base font-black text-emerald-400">
                        RD${(winner.winning_bid_dop || 0).toLocaleString('es-DO')} DOP
                      </span>
                    </div>

                    {winner.notes && (
                      <div className="text-right text-[11px] text-slate-400 italic max-w-[160px] truncate">
                        {winner.notes}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

      </main>
    </div>
  );
};
