import React, { useState } from 'react';
import { ParticipantProfile, CategoryId } from '../types';
import { CATEGORIES } from '../data/categories';
import { formatDOP } from '../utils/helpers';
import { formatWhatsAppUrl } from '../utils/whatsapp';
import { Search, MapPin, Star, Flame, Crown, Filter, CheckCircle2, MessageCircle } from 'lucide-react';
import { sounds } from '../utils/audio';

interface ExploreViewProps {
  profiles: ParticipantProfile[];
  onSelectProfile: (profile: ParticipantProfile) => void;
  onOpenBidModal: (profile?: ParticipantProfile) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  profiles,
  onSelectProfile,
  onOpenBidModal,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<CategoryId>('all');
  const [selectedCity, setSelectedCity] = useState('all');

  const filtered = profiles.filter((p) => {
    const matchesCat = selectedCategory === 'all' || p.category === selectedCategory;
    const matchesCity = selectedCity === 'all' || (p.location && p.location.toLowerCase().includes(selectedCity.toLowerCase()));
    const matchesSearch = !searchTerm.trim() || 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCat && matchesCity && matchesSearch;
  });

  return (
    <div className="space-y-6">
      
      <div>
        <h2 className="text-2xl font-black text-white">Explorar Participantes 🇩🇴</h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Descubre todas las marcas, figuras públicas y proyectos que compiten en el ranking de visibilidad
        </p>
      </div>

      {/* Search & Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            placeholder="Buscar por nombre, pica pollo, político, influencer..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full rounded-2xl border border-white/10 bg-[#0c1220] pl-11 pr-4 py-3 text-sm text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              onClick={() => setSelectedCategory(c.id)}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-all ${
                selectedCategory === c.id
                  ? 'bg-emerald-500 text-slate-950 shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((profile) => (
          <div
            key={profile.id}
            className="rounded-3xl border border-white/10 bg-[#0c1220]/80 p-5 backdrop-blur-xl flex flex-col justify-between space-y-4 hover:border-white/20 hover:bg-[#10182b] transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <img
                  src={profile.image_url}
                  alt={profile.name}
                  referrerPolicy="no-referrer"
                  onClick={() => onSelectProfile(profile)}
                  className="h-14 w-14 rounded-full object-cover ring-2 ring-white/10 bg-slate-900 cursor-pointer"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <h3 
                      onClick={() => onSelectProfile(profile)}
                      className="font-bold text-white text-base truncate cursor-pointer hover:text-amber-300"
                    >
                      {profile.name}
                    </h3>
                    {profile.is_verified && (
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    <span>{profile.location || 'Santo Domingo'}</span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-300 line-clamp-2">
                {profile.description}
              </p>
            </div>

            <div className="pt-3 border-t border-white/5 flex items-center justify-between">
              <div>
                <span className="text-[10px] text-slate-500 uppercase font-semibold">Puja Activa</span>
                <div className="font-mono text-sm font-black text-amber-400">
                  {formatDOP(profile.current_bid_dop)} DOP
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {profile.whatsapp && (
                  <a
                    href={formatWhatsAppUrl(profile.whatsapp, profile.name)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Chatear por WhatsApp"
                    className="p-1.5 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 hover:bg-emerald-500 hover:text-slate-950 transition-all"
                  >
                    <MessageCircle className="h-4 w-4 fill-emerald-400/20" />
                  </a>
                )}

                <button
                  onClick={() => {
                    sounds.playDing();
                    onOpenBidModal(profile);
                  }}
                  className="rounded-xl bg-white/10 px-3 py-1.5 text-xs font-bold text-slate-200 hover:bg-emerald-500 hover:text-slate-950 transition-all"
                >
                  Pujar
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

    </div>
  );
};
