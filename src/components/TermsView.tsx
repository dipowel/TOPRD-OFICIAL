import React from 'react';
import { 
  ShieldAlert, 
  ArrowLeft, 
  CheckCircle2, 
  AlertTriangle, 
  HelpCircle, 
  Scale, 
  Ban, 
  RefreshCw,
  Building2,
  FileCheck2,
  Lock
} from 'lucide-react';

interface TermsViewProps {
  onBack: () => void;
  onOpenBidModal?: () => void;
}

export const TermsView: React.FC<TermsViewProps> = ({ onBack, onOpenBidModal }) => {
  return (
    <div id="terms-page-view" className="min-h-screen bg-[#070b14] text-slate-100 selection:bg-amber-400 selection:text-slate-950 pb-24">
      {/* Top sticky navbar */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090e1b]/95 backdrop-blur-xl px-4 sm:px-8 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <button
            id="terms-back-btn"
            onClick={onBack}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors cursor-pointer"
            title="Volver"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400 text-slate-950 font-black">
              <Scale className="h-4 w-4" />
            </div>
            <div>
              <h1 className="text-base font-black text-white leading-none">
                Términos y Reglas de Subasta
              </h1>
              <span className="text-[11px] text-slate-400">
                TopRD.do • Marco Legal & Descargo de Responsabilidad
              </span>
            </div>
          </div>
        </div>

        {onOpenBidModal && (
          <button
            id="terms-header-bid-btn"
            onClick={onOpenBidModal}
            className="rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
          >
            Pujar Ahora
          </button>
        )}
      </header>

      {/* Main Content Container */}
      <main className="max-w-4xl mx-auto px-4 sm:px-6 pt-8 space-y-8">
        {/* Important Warning Banner */}
        <div className="rounded-3xl border border-amber-400/30 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent p-6 sm:p-8 space-y-3">
          <div className="flex items-center gap-3 text-amber-400">
            <AlertTriangle className="h-6 w-6 shrink-0" />
            <h2 className="text-lg sm:text-xl font-black text-white">
              Aviso Importante: Subastas de Visibilidad No Reembolsables
            </h2>
          </div>
          <p className="text-sm text-slate-300 leading-relaxed">
            Al participar y enviar una puja en <strong>TopRD.do</strong>, declaras entender y aceptar plenamente que todos los pagos realizados por concepto de visibilidad, promoción o posicionamiento en el ranking dominicano son <strong className="text-amber-300">finales y estrictamente NO reembolsables</strong>, independientemente del tiempo que permanezcas en la posición líder o de la entrada de nuevas pujas competidoras.
          </p>
        </div>

        {/* Core Rules Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          
          {/* Rule 1 */}
          <div className="rounded-3xl border border-white/10 bg-[#0e1628] p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                <RefreshCw className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">
                1. Dinámica de la Subasta
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              El ranking en TopRD.do es en vivo y en tiempo real. Cualquier competidor puede superar una puja en cualquier momento con un incremento mínimo establecido (+RD$100 DOP). Cada ronda finaliza en la fecha estipulada y el líder es coronado en el <strong>Salón de la Fama</strong>.
            </p>
          </div>

          {/* Rule 2 */}
          <div className="rounded-3xl border border-white/10 bg-[#0e1628] p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <Building2 className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">
                2. Verificación de Pagos
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Las pujas por <strong>Transferencia Bancaria</strong> requieren la subida del comprobante legible (100% de la imagen original) y número de referencia válido. El equipo de administración valida el ingreso en las cuentas de <em>Banreservas</em> o <em>Banco Popular</em> antes de publicar el puesto.
            </p>
          </div>

          {/* Rule 3 */}
          <div className="rounded-3xl border border-white/10 bg-[#0e1628] p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
                <Ban className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">
                3. Contenido Prohibido & Moderación
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Queda estrictamente prohibido publicar contenido que incite al odio, pornografía infantil, actividades ilícitas bajo las leyes de la República Dominicana, estafas piramidales o difamación deliberada. El administrador moderará y eliminará perfiles infractores sin derecho a reembolso.
            </p>
          </div>

          {/* Rule 4 */}
          <div className="rounded-3xl border border-white/10 bg-[#0e1628] p-6 space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-blue-500/20 text-blue-400 border border-blue-500/30">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <h3 className="text-base font-bold text-white">
                4. Descargo de Responsabilidad
              </h3>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              TopRD.do actúa como una plataforma publicitaria y de visibilidad comunitaria. No nos hacemos responsables de las transacciones comerciales, servicios, productos o acuerdos celebrados entre los usuarios y los perfiles o negocios listados en el ranking.
            </p>
          </div>

        </div>

        {/* Detailed Sections */}
        <div className="rounded-3xl border border-white/10 bg-[#0b101e] p-6 sm:p-8 space-y-6">
          <h3 className="text-lg font-bold text-white flex items-center gap-2">
            <FileCheck2 className="h-5 w-5 text-amber-400" />
            Políticas Detalladas de la Plataforma
          </h3>

          <div className="space-y-4 text-xs sm:text-sm text-slate-300">
            <div className="space-y-1.5">
              <h4 className="font-bold text-white">A. Transparencia en las Cuentas Bancarias</h4>
              <p>
                Todas las transferencias directas deben efectuarse exclusivamente a las cuentas oficiales publicadas en nuestra pasarela a nombre de la empresa titular registrada con su respectivo RNC dominicano. Nunca transfiera dinero a cuentas personales no autorizadas.
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-white">B. Pagos vía PayPal & Tarjetas</h4>
              <p>
                Las pujas procesadas vía PayPal se liquidan inmediatamente una vez completada la autorización bancaria en USD (calculada según la tasa de cambio oficial publicada en el sistema).
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-white">C. Derechos de Propiedad Intelectual</h4>
              <p>
                El usuario garantiza que cuenta con todos los derechos de uso de las imágenes, marcas registradas y logos subidos a su perfil para promoción dentro del territorio de la República Dominicana.
              </p>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-bold text-white">D. Duración de la Ronda y Cierre Semanal</h4>
              <p>
                Al alcanzar el temporizador el valor <code>00:00:00</code>, la subasta cierra automáticamente la ronda en curso. El perfil en la posición #1 queda inmortalizado en el Salón de la Fama y una nueva ronda comienza para continuar la competencia.
              </p>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-white/10">
          <button
            onClick={onBack}
            className="w-full sm:w-auto rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 px-6 py-3 text-xs sm:text-sm font-bold text-slate-200 transition-colors cursor-pointer"
          >
            ← Volver al Ranking
          </button>

          {onOpenBidModal && (
            <button
              onClick={onOpenBidModal}
              className="w-full sm:w-auto rounded-2xl bg-amber-400 hover:bg-amber-300 px-8 py-3 text-xs sm:text-sm font-black text-slate-950 transition-all shadow-lg shadow-amber-400/20 cursor-pointer"
            >
              Aceptar y Participar en la Subasta
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
