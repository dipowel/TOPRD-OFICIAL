import React from 'react';
import { ParticipantProfile } from '../types';
import { formatDOP } from '../utils/helpers';
import { Heart, Plus, MapPin, CheckCircle2 } from 'lucide-react';
import { sounds } from '../utils/audio';

interface FavoritesViewProps {
  favoriteIds: Set<string>;
  allProfiles: ParticipantProfile[];
  onSelectProfile: (profile: ParticipantProfile) => void;
  onOpenBidModal: (profile?: ParticipantProfile) => void;
  onRemoveFavorite: (id: string) => void;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({
  favoriteIds,
  allProfiles,
  onSelectProfile,
  onOpenBidModal,
  onRemoveFavorite,
}) => {
  const favoriteProfiles = allProfiles.filter(p => favoriteIds.has(p.id));

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-black text-white flex items-center gap-2">
          <Heart className="h-6 w-6 text-red-400 fill-red-400" />
          <span>Tus Favoritos Guardados</span>
        </h2>
        <p className="text-xs text-slate-400 mt-0.5">
          Sigue de cerca a tus marcas y candidatos preferidos en la subasta
        </p>
      </div>

      {favoriteProfiles.length === 0 ? (
        <div className="rounded-3xl border border-white/10 bg-white/[0.02] p-12 text-center space-y-2">
          <Heart className="mx-auto h-10 w-10 text-slate-600" />
          <h3 className="text-base font-bold text-white">No tienes favoritos guardados</h3>
          <p className="text-xs text-slate-400">
            Haz clic en el corazón de cualquier tarjeta en el ranking para agregarlo a esta lista.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {favoriteProfiles.map((p) => (
            <div
              key={p.id}
              className="rounded-3xl border border-white/10 bg-[#0c1220] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={p.image_url}
                  alt={p.name}
                  referrerPolicy="no-referrer"
                  className="h-12 w-12 rounded-full object-cover ring-2 ring-white/10"
                />
                <div className="min-w-0">
                  <h4 
                    onClick={() => onSelectProfile(p)}
                    className="font-bold text-white text-sm truncate cursor-pointer hover:text-amber-300"
                  >
                    {p.name}
                  </h4>
                  <div className="font-mono text-xs text-amber-400 font-bold">
                    {formatDOP(p.current_bid_dop)} DOP
                  </div>
                </div>
              </div>

              <button
                onClick={() => onRemoveFavorite(p.id)}
                className="p-2 text-slate-500 hover:text-red-400 transition-colors"
                title="Eliminar de favoritos"
              >
                <Heart className="h-4 w-4 fill-red-400 text-red-400" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
