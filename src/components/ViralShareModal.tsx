import React, { useState } from 'react';
import { ParticipantProfile } from '../types';
import { formatDOP } from '../utils/helpers';
import { X, Share2, Copy, Check, Crown, Flame, Star } from 'lucide-react';
import { sounds } from '../utils/audio';
import { TopRDLogo } from './TopRDLogo';

interface ViralShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: ParticipantProfile | null;
  rank: number;
}

export const ViralShareModal: React.FC<ViralShareModalProps> = ({
  isOpen,
  onClose,
  profile,
  rank,
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen || !profile) return null;

  const shareText = `🇩🇴 ¡${profile.name} está en el puesto #${rank} de TopRD con una puja de ${formatDOP(profile.current_bid_dop)} DOP! Entra y apóyalo o intenta destronarlo en la subasta de visibilidad: https://toprd-oficial.vercel.app/`;

  const handleCopy = () => {
    navigator.clipboard.writeText(shareText);
    setCopied(true);
    sounds.playDing();
    setTimeout(() => setCopied(false), 2500);
  };

  const handleWhatsApp = () => {
    const url = `https://api.whatsapp.com/send?text=${encodeURIComponent(shareText)}`;
    window.open(url, '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
      <div 
        className="relative w-full max-w-md rounded-3xl border border-white/15 bg-gradient-to-b from-[#11192e] to-[#080d1a] p-6 shadow-2xl space-y-5 text-center"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1">
            <Flame className="h-4 w-4" /> Tarjeta Viral 🇩🇴
          </span>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Share Preview Card */}
        <div className="relative rounded-3xl border-2 border-amber-400/60 bg-gradient-to-b from-[#162035] to-[#090e1b] p-6 shadow-xl space-y-3">
          <div className="flex items-center justify-between">
            <TopRDLogo variant="compact" size="sm" showTagline={false} theme="dark" />
            <span className="rounded-full bg-amber-400/20 px-3 py-0.5 text-xs font-black text-amber-300 font-mono border border-amber-400/40">
              PUESTO #{rank}
            </span>
          </div>

          <div className="py-2 flex flex-col items-center">
            <div className="relative">
              {rank === 1 && (
                <Crown className="absolute -top-5 left-1/2 -translate-x-1/2 h-7 w-7 text-amber-400 fill-amber-400" />
              )}
              <img
                src={profile.image_url}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="h-20 w-20 rounded-full object-cover ring-4 ring-amber-400 shadow-lg bg-slate-900"
              />
            </div>
            <h3 className="mt-2 text-xl font-black text-white">{profile.name}</h3>
            <p className="text-xs text-slate-300 line-clamp-2 mt-1">"{profile.description}"</p>
          </div>

          <div className="rounded-2xl bg-black/50 border border-white/10 p-3 flex items-center justify-around font-mono">
            <div>
              <span className="text-[10px] text-slate-400 block font-sans">Puja Confirmada</span>
              <span className="text-base font-black text-amber-400">{formatDOP(profile.current_bid_dop)} DOP</span>
            </div>
            <div>
              <span className="text-[10px] text-slate-400 block font-sans">Categoría</span>
              <span className="text-xs font-bold text-emerald-300 uppercase">{profile.category}</span>
            </div>
          </div>
        </div>

        {/* Share buttons */}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button
            onClick={handleWhatsApp}
            className="rounded-2xl bg-emerald-500 py-3 text-xs font-black text-slate-950 hover:bg-emerald-400 transition-all flex items-center justify-center gap-2"
          >
            <Share2 className="h-4 w-4" />
            <span>Compartir en WhatsApp</span>
          </button>

          <button
            onClick={handleCopy}
            className="rounded-2xl border border-white/15 bg-white/5 py-3 text-xs font-bold text-slate-200 hover:bg-white/10 transition-all flex items-center justify-center gap-2"
          >
            {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
            <span>{copied ? 'Copiado' : 'Copiar Texto'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
