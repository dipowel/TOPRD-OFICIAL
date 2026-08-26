import React, { useState, useEffect } from 'react';
import { ParticipantProfile, BidRecord } from '../types';
import { formatDOP, formatUSD, timeAgo } from '../utils/helpers';
import { formatWhatsAppUrl } from '../utils/whatsapp';
import { api } from '../services/api';
import { 
  X, 
  Crown, 
  CheckCircle2, 
  MapPin, 
  Star, 
  MessageCircle, 
  Instagram, 
  Globe, 
  Flame, 
  ExternalLink, 
  Clock, 
  Plus, 
  ShieldCheck 
} from 'lucide-react';
import { sounds } from '../utils/audio';

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  profile: ParticipantProfile | null;
  onOpenBidModal: (targetProfile: ParticipantProfile) => void;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  profile,
  onOpenBidModal,
}) => {
  const [bidsHistory, setBidsHistory] = useState<BidRecord[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && profile) {
      setLoading(true);
      api.getProfile(profile.id)
        .then((res) => {
          setBidsHistory(res.bidsHistory || []);
        })
        .catch(console.error)
        .finally(() => setLoading(false));
    }
  }, [isOpen, profile]);

  if (!isOpen || !profile) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-black/80 backdrop-blur-xl">
      <div 
        className="relative w-full max-w-xl rounded-3xl border border-white/15 bg-gradient-to-b from-[#11192e] via-[#0c1222] to-[#080d1a] shadow-[0_25px_60px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.15)] overflow-hidden my-6 max-h-[90vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with image cover */}
        <div className="relative h-36 bg-gradient-to-r from-amber-600/30 via-emerald-600/20 to-blue-600/30 p-4 flex items-start justify-between">
          <span className="rounded-full bg-black/60 backdrop-blur-md px-3 py-1 text-xs font-bold text-amber-300 border border-white/10">
            {profile.category.toUpperCase()} 🇩🇴
          </span>

          <button
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/50 text-slate-300 hover:bg-black/80 hover:text-white transition-all"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Profile Avatar & Info Bar */}
        <div className="px-6 -mt-14 space-y-4 pb-6 overflow-y-auto flex-1 text-xs sm:text-sm">
          
          <div className="flex flex-col sm:flex-row items-center sm:items-end justify-between gap-4">
            <div className="flex items-end gap-4">
              <img
                src={profile.image_url}
                alt={profile.name}
                referrerPolicy="no-referrer"
                className="h-24 w-24 rounded-full object-cover ring-4 ring-[#0c1222] shadow-xl bg-slate-900"
              />
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl sm:text-2xl font-black text-white">{profile.name}</h2>
                  {profile.is_verified && (
                    <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                  )}
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-400">
                  <MapPin className="h-3.5 w-3.5 text-slate-500" />
                  <span>{profile.location || 'Santo Domingo'}</span>
                  <span>•</span>
                  <Star className="h-3.5 w-3.5 fill-emerald-400 text-emerald-400" />
                  <span>{profile.rating || 4.8} ({profile.reviews_count || 120} opiniones)</span>
                </div>
              </div>
            </div>

            <div className="text-center sm:text-right">
              <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">
                Puja Activa
              </span>
              <div className="font-mono text-xl font-black text-amber-400">
                {formatDOP(profile.current_bid_dop)} DOP
              </div>
            </div>
          </div>

          {/* Bio / Description */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-slate-200 leading-relaxed">
            "{profile.description}"
          </div>

          {/* Social Links & Contact */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {profile.whatsapp && (
              <a
                href={formatWhatsAppUrl(profile.whatsapp, profile.name)}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-950/40 p-2.5 text-emerald-300 hover:bg-emerald-900/60 hover:text-emerald-200 transition-colors font-bold text-xs shadow-sm"
              >
                <MessageCircle className="h-4 w-4 text-emerald-400 fill-emerald-400/20" />
                <span>Contactar WhatsApp</span>
              </a>
            )}

            {profile.instagram && (
              <a
                href={`https://instagram.com/${profile.instagram}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border border-pink-500/30 bg-pink-950/30 p-2.5 text-pink-300 hover:bg-pink-900/40 transition-colors font-bold text-xs"
              >
                <Instagram className="h-4 w-4 text-pink-400" />
                <span>@{profile.instagram}</span>
              </a>
            )}

            {profile.website && (
              <a
                href={profile.website}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 rounded-xl border border-blue-500/30 bg-blue-950/30 p-2.5 text-blue-300 hover:bg-blue-900/40 transition-colors font-bold text-xs"
              >
                <Globe className="h-4 w-4 text-blue-400" />
                <span>Sitio Web</span>
              </a>
            )}
          </div>

          {/* Bids History Timeline */}
          <div className="space-y-2 pt-2">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 text-amber-400" />
              <span>Historial de Pujas de Visibilidad</span>
            </h4>

            {loading ? (
              <div className="text-xs text-slate-500 p-4 text-center">Cargando historial...</div>
            ) : bidsHistory.length > 0 ? (
              <div className="space-y-2">
                {bidsHistory.map((bid) => (
                  <div key={bid.id} className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.02] p-3 text-xs">
                    <div>
                      <div className="font-bold text-slate-200">{bid.message}</div>
                      <div className="text-[10px] text-slate-500">{timeAgo(bid.created_at)}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-mono font-bold text-amber-400">{formatDOP(bid.amount_dop)} DOP</div>
                      <div className="text-[10px] text-emerald-400 font-semibold uppercase">{bid.status}</div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-xs text-slate-500 p-4 text-center border border-dashed border-white/10 rounded-xl">
                Esta es su primera puja activa en el ranking.
              </div>
            )}
          </div>

          {/* Action CTA */}
          <div className="pt-3">
            <button
              onClick={() => {
                sounds.playDing();
                onClose();
                onOpenBidModal(profile);
              }}
              className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 px-5 py-3.5 font-black text-slate-950 shadow-lg hover:scale-[1.02] transition-all"
            >
              <Plus className="h-4 w-4 stroke-[3]" />
              <span>Pujar para Superar este Puesto ({formatDOP(profile.current_bid_dop + 100)} DOP)</span>
            </button>
          </div>

        </div>

      </div>
    </div>
  );
};
