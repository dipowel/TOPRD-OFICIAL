import React from 'react';
import { X, ShieldCheck, Scale, AlertCircle, FileText, CheckCircle2 } from 'lucide-react';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
      <div 
        className="relative w-full max-w-2xl rounded-3xl border border-white/15 bg-[#0e1628]/95 backdrop-blur-2xl p-6 sm:p-8 text-slate-100 shadow-[0_25px_60px_rgba(0,0,0,0.8)] max-h-[90vh] flex flex-col my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-400/20 text-amber-300 border border-amber-400/30">
              <Scale className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-white">Términos & Condiciones</h2>
              <p className="text-xs text-slate-400">Reglas Oficiales de la Subasta de Visibilidad TopRD.do</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="rounded-full p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto py-4 space-y-4 text-xs sm:text-sm text-slate-300 pr-1">
          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2">
            <h3 className="text-white font-bold flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              1. Dinámica de Posicionamiento y Subasta
            </h3>
            <p className="leading-relaxed text-slate-300">
              TopRD.do es una plataforma de ranking de visibilidad pública en República Dominicana donde los participantes (marcas, figuras públicas, negocios o creadores) pujan montos en Pesos Dominicanos (RD$) para figurar en las posiciones más destacadas (#1 Spotlight, #2, #3, etc.) de sus respectivas categorías.
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2">
            <h3 className="text-white font-bold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
              2. Métodos de Pago y Verificación Bancaria
            </h3>
            <p className="leading-relaxed text-slate-300">
              Aceptamos transferencias directas de bancos locales dominicanos (Banreservas, Banco Popular, Banco BHD, Qik Banco Digital) así como pagos instantáneos con tarjeta de crédito/débito. Las transferencias bancarias requieren verificación manual por nuestro equipo auditor antes de impactar el ranking oficial.
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2">
            <h3 className="text-white font-bold flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
              3. Política de No Reembolsos y Rondas Semanales
            </h3>
            <p className="leading-relaxed text-slate-300">
              Todas las pujas confirmadas corresponden a la compra de visibilidad e impacto en el ranking durante el periodo activo de la ronda de subasta. Debido a la naturaleza en vivo y al beneficio de exposición inmediata, los montos abonados no son reembolsables.
            </p>
          </div>

          <div className="rounded-2xl bg-white/[0.03] border border-white/10 p-4 space-y-2">
            <h3 className="text-white font-bold flex items-center gap-2">
              <FileText className="h-4 w-4 text-blue-400 shrink-0" />
              4. Contenido Permitido y Derecho de Moderación
            </h3>
            <p className="leading-relaxed text-slate-300">
              TopRD.do se reserva el derecho de retirar o rechazar perfiles con contenido ilícito, difamatorio, fraudulento o que infrinja leyes dominicanas. Perfiles comerciales deben proporcionar enlaces y datos de contacto verídicos (Instagram, WhatsApp o Web).
            </p>
          </div>
        </div>

        {/* Footer Action */}
        <div className="border-t border-white/10 pt-4 flex justify-end shrink-0">
          <button
            onClick={onClose}
            className="w-full sm:w-auto px-6 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors"
          >
            Entendido y Aceptar
          </button>
        </div>
      </div>
    </div>
  );
};
