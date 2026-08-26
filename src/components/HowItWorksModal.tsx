import React from 'react';
import { X, Crown, TrendingUp, ShieldCheck, Clock, Building2, Flame } from 'lucide-react';
import { TopRDLogo } from './TopRDLogo';

interface HowItWorksModalProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenBidModal: () => void;
}

export const HowItWorksModal: React.FC<HowItWorksModalProps> = ({
  isOpen,
  onClose,
  onOpenBidModal,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
      <div 
        className="relative w-full max-w-xl rounded-3xl border border-white/15 bg-gradient-to-b from-[#11192e] to-[#080d1a] p-6 sm:p-8 shadow-2xl space-y-6 text-left max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <TopRDLogo variant="compact" size="sm" showTagline={false} theme="dark" />
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-white">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-4 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <div className="flex items-start gap-3 rounded-2xl border border-amber-500/20 bg-amber-500/5 p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-400/20 text-amber-400 font-bold font-mono">
              1
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Paga para competir por visibilidad</h4>
              <p className="mt-0.5 text-slate-400 text-xs">
                TopRD.do es la plataforma oficial de subasta de visibilidad en República Dominicana. Tu marca, figura o negocio compite directamente con una puja en RD$ por los puestos de mayor impacto mediático.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-emerald-400/20 text-emerald-400 font-bold font-mono">
              2
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Transparencia Total & Pagos en Servidor</h4>
              <p className="mt-0.5 text-slate-400 text-xs">
                Aceptamos transferencias locales (Banreservas, Banco Popular, BHD, Qik), tarjetas y PayPal. Toda puja por transferencia es validada por el equipo administrativo antes de impactar el ranking oficial para evitar fraudes.
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-2xl border border-blue-500/20 bg-blue-500/5 p-4">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-blue-400/20 text-blue-400 font-bold font-mono">
              3
            </div>
            <div>
              <h4 className="font-bold text-white text-sm">Rondas Semanales & Corona #1</h4>
              <p className="mt-0.5 text-slate-400 text-xs">
                El participante que mantenga la puja confirmada más alta al cierre del cronómetro semanal es coronado oficialmente y recibe el Spotlight Dorado en todo el país.
              </p>
            </div>
          </div>
        </div>

        <div className="pt-2">
          <button
            onClick={() => {
              onClose();
              onOpenBidModal();
            }}
            className="w-full rounded-2xl bg-gradient-to-r from-amber-400 via-amber-500 to-amber-600 py-3.5 text-sm font-black text-slate-950 shadow-lg hover:scale-[1.02] transition-all"
          >
            ¡Entendido! Quiero Pujar por Visibilidad
          </button>
        </div>
      </div>
    </div>
  );
};
