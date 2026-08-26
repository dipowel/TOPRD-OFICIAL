import React, { useState } from 'react';
import { ParticipantProfile } from '../types';
import { formatDOP } from '../utils/helpers';
import { Search, X, MapPin, CheckCircle2, ArrowRight } from 'lucide-react';
import { sounds } from '../utils/audio';

interface SearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  profiles: ParticipantProfile[];
  onSelectProfile: (profile: ParticipantProfile) => void;
}

export const SearchModal: React.FC<SearchModalProps> = ({
  isOpen,
  onClose,
  profiles,
  onSelectProfile,
}) => {
  const [query, setQuery] = useState('');

  if (!isOpen) return null;

  const results = profiles.filter(
    (p) =>
      p.name.toLowerCase().includes(query.toLowerCase()) ||
      p.description.toLowerCase().includes(query.toLowerCase()) ||
      p.category.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 bg-black/80 backdrop-blur-xl">
      <div 
        className="relative w-full max-w-xl rounded-3xl border border-white/15 bg-gradient-to-b from-[#11192e] to-[#080d1a] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5 bg-white/[0.02]">
          <Search className="h-5 w-5 text-slate-400" />
          <input
            type="text"
            autoFocus
            placeholder="Buscar por nombre, pica pollo, negocio, político..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="flex-1 bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
          />
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-96 overflow-y-auto p-3 space-y-1">
          {results.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No se encontraron participantes que coincidan con "{query}"
            </div>
          ) : (
            results.map((p) => (
              <div
                key={p.id}
                onClick={() => {
                  sounds.playDing();
                  onSelectProfile(p);
                  onClose();
                }}
                className="flex items-center justify-between gap-3 rounded-2xl p-3 hover:bg-white/5 cursor-pointer transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={p.image_url}
                    alt={p.name}
                    referrerPolicy="no-referrer"
                    className="h-10 w-10 rounded-full object-cover ring-1 ring-white/10 bg-slate-900"
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-bold text-white text-sm truncate">{p.name}</span>
                      {p.is_verified && <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{p.description}</div>
                  </div>
                </div>

                <div className="flex items-center gap-2 font-mono text-xs font-bold text-amber-400">
                  <span>{formatDOP(p.current_bid_dop)} DOP</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
