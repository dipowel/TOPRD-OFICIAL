import React, { useState, useEffect, useRef } from 'react';
import { ParticipantProfile, CategoryId, DominicanBankConfig, PaymentMethodType } from '../types';
import { CATEGORIES } from '../data/categories';
import { formatDOP, getClientUserId, saveUserPlacedBidId } from '../utils/helpers';
import { formatWhatsAppUrl, formatDominicanPhone } from '../utils/whatsapp';
import { api } from '../services/api';
import confetti from 'canvas-confetti';
import { 
  X, 
  Crown, 
  Building2, 
  CreditCard, 
  Upload, 
  Check, 
  Copy, 
  ShieldCheck, 
  AlertCircle,
  Clock,
  CheckCircle2,
  Image as ImageIcon,
  Camera,
  Trash2,
  FileCheck2,
  ExternalLink,
  ShieldAlert,
  Sparkles
} from 'lucide-react';
import { sounds } from '../utils/audio';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { useAuth } from '../context/AuthContext';

const USD_EXCHANGE_RATE = 59.5; // 1 USD = 59.50 DOP

// Dominican curated presets for profile avatars
const DOMINICAN_IMAGE_PRESETS: { label: string; url: string; category: CategoryId }[] = [
  {
    label: '🚙 Rifa de Jeepeta / Premio',
    url: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=600&auto=format&fit=crop&q=80',
    category: 'rifas'
  },
  {
    label: '🏢 Empresa / Marca Líder',
    url: 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&auto=format&fit=crop&q=80',
    category: 'empresas'
  },
  {
    label: '🚗 Dealer de Vehículos & Autos',
    url: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=600&auto=format&fit=crop&q=80',
    category: 'dealers'
  },
  {
    label: '🍗 Pica Pollo / Comida Criolla',
    url: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&auto=format&fit=crop&q=80',
    category: 'comida'
  },
  {
    label: '🎙️ Podcast / Influencer Urbano',
    url: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=600&auto=format&fit=crop&q=80',
    category: 'influencers'
  },
  {
    label: '🎤 Artista / DJ / Concierto',
    url: 'https://images.unsplash.com/photo-1516450360452-9312f5e86fc7?w=600&auto=format&fit=crop&q=80',
    category: 'musica'
  },
  {
    label: '🏠 Inmobiliaria / Villa Turística',
    url: 'https://images.unsplash.com/photo-1613977257363-707ba9348227?w=600&auto=format&fit=crop&q=80',
    category: 'inmobiliaria'
  },
  {
    label: '💈 Barber Shop / Salón VIP',
    url: 'https://images.unsplash.com/photo-1503951914875-452162b0f3f1?w=600&auto=format&fit=crop&q=80',
    category: 'belleza'
  },
  {
    label: '⚡ Servicios Profesionales',
    url: 'https://images.unsplash.com/photo-1450133064473-71024230f91b?w=600&auto=format&fit=crop&q=80',
    category: 'servicios'
  },
  {
    label: '🇩🇴 Políticos 2028 / Figura',
    url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&auto=format&fit=crop&q=80',
    category: 'politicos'
  }
];

export const OFFICIAL_PAYPAL_EMAIL = "dipoweldiego@gmail.com";

export const DEFAULT_DOMINICAN_BANKS: DominicanBankConfig[] = [
  {
    id: 'banreservas',
    name: 'Banco de Reservas (Banreservas)',
    shortName: 'Banreservas',
    accountNumber: '960-123456-7',
    accountType: 'Cuenta Corriente DOP',
    rnc: '1-32-45678-9',
    accountHolder: 'TopRD Media & Subastas SRL',
    instructions: 'Enviar comprobante con número de referencia visible y RNC.',
    badge: 'Banreservas',
    isActive: true,
  },
  {
    id: 'popular',
    name: 'Banco Popular Dominicano',
    shortName: 'Banco Popular',
    accountNumber: '782-987654-3',
    accountType: 'Cuenta Corriente DOP',
    rnc: '1-32-45678-9',
    accountHolder: 'TopRD Media & Subastas SRL',
    instructions: 'Transferencia ACH o directa por App Popular.',
    badge: 'Popular',
    isActive: true,
  },
  {
    id: 'bhd',
    name: 'Banco BHD',
    shortName: 'Banco BHD',
    accountNumber: '105-456789-0',
    accountType: 'Cuenta de Ahorros DOP',
    rnc: '1-32-45678-9',
    accountHolder: 'TopRD Media & Subastas SRL',
    instructions: 'Transferencias vía PIN BHD o Banca Móvil.',
    badge: 'BHD',
    isActive: true,
  },
  {
    id: 'qik',
    name: 'Qik Banco Digital Dominicano',
    shortName: 'Qik Banco Digital',
    accountNumber: '801-654321-9',
    accountType: 'Cuenta Digital DOP',
    rnc: '1-32-45678-9',
    accountHolder: 'TopRD Media & Subastas SRL',
    instructions: 'Transferencias instantáneas entre cuentas Qik o ACH.',
    badge: 'Qik Digital',
    isActive: true,
  },
];

interface BidModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialCategory?: CategoryId;
  targetProfile?: ParticipantProfile | null;
  currentTopBidDop: number;
  allProfiles: ParticipantProfile[];
  onBidPlacedSuccessfully: (bidResult: any) => void;
}

export const BidModal: React.FC<BidModalProps> = ({
  isOpen,
  onClose,
  initialCategory = 'all',
  targetProfile = null,
  currentTopBidDop = 5000,
  allProfiles,
  onBidPlacedSuccessfully,
}) => {
  // Form mode: 'existing_profile' or 'create_new'
  const [profileMode, setProfileMode] = useState<'existing' | 'new'>(targetProfile ? 'existing' : 'new');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(targetProfile?.id || '');

  // Form Fields
  const [name, setName] = useState('');
  const [category, setCategory] = useState<CategoryId>(
    initialCategory !== 'all' ? initialCategory : 'comida'
  );
  const [description, setDescription] = useState('');
  
  const { currentUser } = useAuth();

  // Profile Image Selection & Preview
  const [imageUrl, setImageUrl] = useState('');
  const [imageSourceMode, setImageSourceMode] = useState<'upload' | 'preset' | 'url'>('upload');
  const [profileImageFileName, setProfileImageFileName] = useState('');
  const profileFileInputRef = useRef<HTMLInputElement>(null);

  // Social & Location
  const [whatsapp, setWhatsapp] = useState('');
  const [instagram, setInstagram] = useState('');
  const [website, setWebsite] = useState('');
  const [location, setLocation] = useState('Santo Domingo');

  // Amount & Calculations (Start from 50 DOP for TOP 20, 100 DOP for TOP 10)
  const calculatedMinBid = Math.max(
    (targetProfile ? targetProfile.current_bid_dop : currentTopBidDop) > 0 
      ? (targetProfile ? targetProfile.current_bid_dop : currentTopBidDop) + 25 
      : 50,
    50
  );
  const [amountDop, setAmountDop] = useState<number>(100);

  // Payment Method Selection ('bank_transfer' | 'paypal')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethodType>('bank_transfer');
  const [banks, setBanks] = useState<DominicanBankConfig[]>(DEFAULT_DOMINICAN_BANKS);
  const [selectedBankId, setSelectedBankId] = useState<string>('banreservas');
  const [referenceNumber, setReferenceNumber] = useState('');
  
  // 100% Full Base64 Data URL for Receipt image
  const [receiptFileName, setReceiptFileName] = useState('');
  const [receiptDataUrl, setReceiptDataUrl] = useState<string>('');
  const [receiptFileSize, setReceiptFileSize] = useState<string>('');
  const receiptFileInputRef = useRef<HTMLInputElement>(null);
  
  const [copiedBankId, setCopiedBankId] = useState<string | null>(null);

  // Content Policy Agreement Checkbox
  const [policyAccepted, setPolicyAccepted] = useState(true);

  // State / Progress
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successResult, setSuccessResult] = useState<{
    isInstant: boolean;
    status: 'pending' | 'verified';
    message: string;
    amountDop: number;
    profileName: string;
    receiptUrl?: string;
  } | null>(null);

  // Load Bank Accounts from Cloud SQL Config
  useEffect(() => {
    if (isOpen) {
      setSuccessResult(null);
      setError(null);
      
      api.getAdminConfig()
        .then((res) => {
          if (res.banks && res.banks.length > 0) {
            setBanks(res.banks.filter(b => b.isActive));
            setSelectedBankId(res.banks[0].id);
          }
        })
        .catch(console.error);

      if (targetProfile) {
        setProfileMode('existing');
        setSelectedProfileId(targetProfile.id);
        setName(targetProfile.name);
        setCategory(targetProfile.category);
        setDescription(targetProfile.description);
        setImageUrl(targetProfile.image_url);
        setWhatsapp(targetProfile.whatsapp || '');
        setInstagram(targetProfile.instagram || '');
        setWebsite(targetProfile.website || '');
        setLocation(targetProfile.location || 'Santo Domingo');
        setAmountDop(targetProfile.current_bid_dop + 100);
      } else {
        setAmountDop(calculatedMinBid);
        // Default avatar for new profile if none selected
        if (!imageUrl) {
          setImageUrl(DOMINICAN_IMAGE_PRESETS[0].url);
        }
      }
    }
  }, [isOpen, targetProfile, currentTopBidDop]);

  if (!isOpen) return null;

  const currentSelectedBank = banks.find(b => b.id === selectedBankId) || banks[0];
  const usdEquivalent = (amountDop / USD_EXCHANGE_RATE).toFixed(2);

  const handleCopy = (text: string, bankId: string) => {
    navigator.clipboard.writeText(text);
    setCopiedBankId(bankId);
    sounds.playDing();
    setTimeout(() => setCopiedBankId(null), 2000);
  };

  // Upload Profile / Brand Avatar (converts 100% to Base64)
  const handleProfileImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setProfileImageFileName(file.name);
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setImageUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // Upload Proof of Payment Receipt (converts 100% to Base64 for Cloud SQL storage)
  const handleReceiptFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const sizeMb = (file.size / (1024 * 1024)).toFixed(2);
      setReceiptFileSize(`${sizeMb} MB`);
      setReceiptFileName(file.name);

      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setReceiptDataUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  // 1. Submit Bank Transfer (Stores 100% of the receipt in DB and marks status pending for superadmin in /admin)
  const handleBankTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (amountDop < calculatedMinBid) {
      setError(`El monto mínimo para superar la posición actual es ${formatDOP(calculatedMinBid)} DOP.`);
      return;
    }

    if (profileMode === 'new' && !name.trim()) {
      setError('Por favor ingresa el nombre de tu marca, negocio o candidatura.');
      return;
    }

    if (!imageUrl.trim()) {
      setError('Debes seleccionar o subir una imagen para el perfil del participante.');
      return;
    }

    if (!policyAccepted) {
      setError('Debes aceptar las Políticas de Publicación de TopRD.do para continuar.');
      return;
    }

    if (!referenceNumber.trim()) {
      setError('Por favor ingresa el número de referencia / confirmación de la transferencia bancaria.');
      return;
    }

    if (!receiptDataUrl && !receiptFileName) {
      setError('Por favor adjunta la foto o captura del comprobante bancario para que el administrador pueda auditarlo.');
      return;
    }

    setLoading(true);

    try {
      const activeUserId = currentUser?.uid || currentUser?.email || getClientUserId();

      const payload = {
        profile_id: profileMode === 'existing' ? selectedProfileId : undefined,
        name: profileMode === 'new' ? name : undefined,
        category,
        description,
        image_url: imageUrl,
        whatsapp,
        instagram,
        website,
        location,
        amount_dop: amountDop,
        message: description || `Puja de ${formatDOP(amountDop)} DOP por visibilidad`,
        payment_method: 'bank_transfer' as const,
        bank_name: currentSelectedBank?.name || 'Banreservas',
        reference_number: referenceNumber.trim(),
        receipt_file_name: receiptFileName || 'comprobante_bancario.jpg',
        receipt_url: receiptDataUrl, // 100% full Base64 Data URL stored directly into Cloud SQL
        user_id: activeUserId,
        user_email: currentUser?.email || undefined,
      };

      const result = await api.createBid(payload);

      if (result.bid?.id) {
        saveUserPlacedBidId(result.bid.id);
      }

      setSuccessResult({
        isInstant: false,
        status: 'pending',
        message: 'Tu comprobante de pago ha sido guardado 100% en la base de datos de TopRD.do. El Superadmin lo verificará desde /admin para activar tu perfil en el ranking.',
        amountDop,
        profileName: profileMode === 'new' ? name : (targetProfile?.name || 'Tu Marca'),
        receiptUrl: receiptDataUrl,
      });

      sounds.playDing();
      onBidPlacedSuccessfully(result);
    } catch (err: any) {
      setError(err.message || 'Error al registrar el comprobante de transferencia.');
    } finally {
      setLoading(false);
    }
  };

  // 2. Handle PayPal Success (Instant verification when API returns COMPLETED)
  const handlePayPalSuccess = async (details: any) => {
    setLoading(true);
    setError(null);

    try {
      const activeUserId = currentUser?.uid || currentUser?.email || getClientUserId();

      const payload = {
        profile_id: profileMode === 'existing' ? selectedProfileId : undefined,
        name: profileMode === 'new' ? name : undefined,
        category,
        description,
        image_url: imageUrl,
        whatsapp,
        instagram,
        website,
        location,
        amount_dop: amountDop,
        message: `Pago completado vía PayPal (${details.id})`,
        payment_method: 'paypal' as const,
        paypal_order_id: details.id,
        paypal_status: details.status || 'COMPLETED',
        is_completed: true,
        user_id: activeUserId,
        user_email: currentUser?.email || undefined,
      };

      const result = await api.createBid(payload);

      if (result.bid?.id) {
        saveUserPlacedBidId(result.bid.id);
      }

      confetti({
        particleCount: 100,
        spread: 75,
        origin: { y: 0.6 },
        colors: ['#F59E0B', '#10B981', '#38BDF8', '#FFFFFF'],
      });

      sounds.playDing();

      setSuccessResult({
        isInstant: true,
        status: 'verified',
        message: '¡Pago verificado automáticamente por la API de PayPal! Tu perfil ha subido al trono en tiempo real.',
        amountDop,
        profileName: profileMode === 'new' ? name : (targetProfile?.name || 'Tu Marca'),
      });

      onBidPlacedSuccessfully(result);
    } catch (err: any) {
      setError(err.message || 'Error al guardar la puja confirmada por PayPal.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <PayPalScriptProvider options={{ clientId: "test", currency: "USD", intent: "capture" }}>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 overflow-y-auto bg-black/85 backdrop-blur-xl">
        <div 
          className="relative w-full max-w-2xl rounded-3xl border border-white/15 bg-gradient-to-b from-[#11192e] via-[#0c1222] to-[#080d1a] shadow-[0_25px_60px_rgba(0,0,0,0.8),inset_0_1px_1px_rgba(255,255,255,0.15)] overflow-hidden my-6 max-h-[94vh] flex flex-col"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          <div className="flex items-center justify-between border-b border-white/10 bg-white/[0.03] px-6 py-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400/20 text-amber-400 border border-amber-400/30">
                <Crown className="h-4 w-4 fill-amber-400" />
              </div>
              <div>
                <h3 className="text-base font-black text-white">
                  💰 Puja de Visibilidad Oficial — TopRD.do 🇩🇴
                </h3>
                <p className="text-[11px] text-slate-400">
                  Transparencia total • Comprobantes 100% auditados en Cloud SQL
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-xl text-slate-400 hover:bg-white/10 hover:text-white transition-all cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Success Screen if Submitted / Verified */}
          {successResult ? (
            <div className="p-6 sm:p-8 space-y-6 text-center overflow-y-auto flex-1">
              <div className="flex justify-center">
                {successResult.isInstant ? (
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-emerald-500/20 border-2 border-emerald-400 text-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.3)]">
                    <CheckCircle2 className="h-10 w-10" />
                  </div>
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-amber-500/20 border-2 border-amber-400 text-amber-400 shadow-[0_0_30px_rgba(245,158,11,0.3)] animate-pulse">
                    <Clock className="h-10 w-10" />
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <span className={`inline-block text-xs font-black px-3 py-1 rounded-full uppercase tracking-wider ${
                  successResult.isInstant 
                    ? 'bg-emerald-400/20 text-emerald-300 border border-emerald-400/40' 
                    : 'bg-amber-400/20 text-amber-300 border border-amber-400/40'
                }`}>
                  {successResult.isInstant ? '✓ Puja Confirmada y Activa en el Ranking' : '⏳ Comprobante Guardado 100% — Estado Pendiente'}
                </span>

                <h4 className="text-xl font-black text-white">
                  {successResult.isInstant 
                    ? `¡${successResult.profileName} ya está en el Ranking!` 
                    : 'Comprobante Registrado con Éxito'}
                </h4>

                <p className="text-xs sm:text-sm text-slate-300 max-w-md mx-auto leading-relaxed">
                  {successResult.message}
                </p>
              </div>

              {/* Receipt Preview in Success Screen if uploaded */}
              {successResult.receiptUrl && (
                <div className="rounded-2xl border border-white/10 bg-black/40 p-3 max-w-sm mx-auto space-y-2 text-left">
                  <span className="text-[11px] text-slate-400 font-bold flex items-center gap-1.5">
                    <FileCheck2 className="h-4 w-4 text-emerald-400" />
                    Comprobante adjuntado para auditoría:
                  </span>
                  <div className="rounded-xl overflow-hidden border border-white/10 bg-black max-h-40 flex items-center justify-center">
                    <img
                      src={successResult.receiptUrl}
                      alt="Comprobante de pago"
                      className="max-h-40 w-auto object-contain"
                    />
                  </div>
                </div>
              )}

              {/* Summary Card */}
              <div className="rounded-2xl border border-white/10 bg-black/40 p-4 text-left space-y-2 max-w-md mx-auto text-xs">
                <div className="flex justify-between">
                  <span className="text-slate-400">Participante:</span>
                  <span className="font-bold text-white">{successResult.profileName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Monto Ofertado:</span>
                  <span className="font-bold text-amber-400 font-mono">{formatDOP(successResult.amountDop)} DOP</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Estado de Publicación:</span>
                  <span className={`font-bold ${successResult.isInstant ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {successResult.isInstant ? 'Publicado en Ranking' : 'Pendiente de Validación por Superadmin'}
                  </span>
                </div>
              </div>

              <button
                onClick={onClose}
                className="w-full max-w-md inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 px-6 py-3.5 font-black text-slate-950 text-sm shadow-[0_10px_30px_rgba(16,185,129,0.3)] hover:scale-[1.02] active:scale-[0.98] transition-all cursor-pointer"
              >
                <span>Entendido y Cerrar</span>
              </button>
            </div>
          ) : (
            /* Modal Form Body (Scrollable) */
            <form onSubmit={handleBankTransferSubmit} className="p-6 space-y-6 overflow-y-auto flex-1 text-xs sm:text-sm">
              
              {/* Error Banner */}
              {error && (
                <div className="flex items-center gap-2 rounded-2xl border border-red-500/40 bg-red-950/40 p-3.5 text-red-300 text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0 text-red-400" />
                  <span>{error}</span>
                </div>
              )}

              {/* Section 1: Participant Profile Selection & Details */}
              <div className="space-y-4">
                <label className="font-extrabold text-slate-200 uppercase tracking-wider text-[11px] flex items-center justify-between">
                  <span>1. Perfil del Participante</span>
                  <span className="text-slate-400 font-normal">
                    {profileMode === 'new' ? 'Crear Nuevo' : 'Usar Existente'}
                  </span>
                </label>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setProfileMode('new')}
                    className={`rounded-2xl border p-3 text-center font-bold transition-all cursor-pointer ${
                      profileMode === 'new'
                        ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.06]'
                    }`}
                  >
                    + Crear Nuevo Perfil
                  </button>

                  <button
                    type="button"
                    onClick={() => setProfileMode('existing')}
                    className={`rounded-2xl border p-3 text-center font-bold transition-all cursor-pointer ${
                      profileMode === 'existing'
                        ? 'border-emerald-500 bg-emerald-950/40 text-emerald-300 shadow-[0_0_15px_rgba(16,185,129,0.2)]'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.06]'
                    }`}
                  >
                    Seleccionar Existente ({allProfiles.length})
                  </button>
                </div>

                {profileMode === 'existing' ? (
                  <div>
                    <select
                      value={selectedProfileId}
                      onChange={(e) => {
                        setSelectedProfileId(e.target.value);
                        const prof = allProfiles.find(p => p.id === e.target.value);
                        if (prof) {
                          setName(prof.name);
                          setCategory(prof.category);
                          setDescription(prof.description);
                          setImageUrl(prof.image_url);
                          setAmountDop(prof.current_bid_dop + 100);
                        }
                      }}
                      className="w-full rounded-2xl border border-white/10 bg-[#0c1220] px-4 py-3 text-slate-100 focus:border-amber-400 focus:outline-none"
                    >
                      <option value="">Selecciona un participante...</option>
                      {allProfiles.map(p => (
                        <option key={p.id} value={p.id}>
                          {p.name} — {formatDOP(p.current_bid_dop)} DOP ({p.category})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div>
                        <label className="text-[11px] text-slate-400 font-semibold">Nombre de la Marca / Candidato *</label>
                        <input
                          type="text"
                          required
                          placeholder="Ej: Pica Pollo Express, Alofoke..."
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3.5 py-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-400 font-semibold">Categoría *</label>
                        <select
                          value={category}
                          onChange={(e) => setCategory(e.target.value as CategoryId)}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3.5 py-2.5 text-slate-100 focus:border-amber-400 focus:outline-none"
                        >
                          {CATEGORIES.filter(c => c.id !== 'all').map(c => (
                            <option key={c.id} value={c.id}>{c.label}</option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div>
                      <label className="text-[11px] text-slate-400 font-semibold">Slogan / Descripción Corta</label>
                      <input
                        type="text"
                        maxLength={100}
                        placeholder="Ej: El mejor pollo frito y sazón criollo de RD..."
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3.5 py-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    {/* Image Selector & Uploader for Profile */}
                    <div className="space-y-2 pt-1 border-t border-white/10">
                      <div className="flex items-center justify-between">
                        <label className="text-[11px] font-bold text-slate-200 flex items-center gap-1.5">
                          <ImageIcon className="h-4 w-4 text-amber-400" />
                          Foto / Logo del Participante *
                        </label>
                        <div className="flex gap-1 text-[10px]">
                          <button
                            type="button"
                            onClick={() => setImageSourceMode('upload')}
                            className={`px-2 py-0.5 rounded-lg font-bold ${
                              imageSourceMode === 'upload' ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            Subir Foto
                          </button>
                          <button
                            type="button"
                            onClick={() => setImageSourceMode('preset')}
                            className={`px-2 py-0.5 rounded-lg font-bold ${
                              imageSourceMode === 'preset' ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            Plantillas RD
                          </button>
                          <button
                            type="button"
                            onClick={() => setImageSourceMode('url')}
                            className={`px-2 py-0.5 rounded-lg font-bold ${
                              imageSourceMode === 'url' ? 'bg-amber-400 text-slate-950' : 'bg-white/5 text-slate-400'
                            }`}
                          >
                            Pegar Enlace
                          </button>
                        </div>
                      </div>

                      {/* Mode A: Direct Device / Camera Upload */}
                      {imageSourceMode === 'upload' && (
                        <div>
                          <input
                            type="file"
                            ref={profileFileInputRef}
                            accept="image/*"
                            onChange={handleProfileImageUpload}
                            className="hidden"
                          />
                          <button
                            type="button"
                            onClick={() => profileFileInputRef.current?.click()}
                            className="w-full flex items-center justify-center gap-2 rounded-xl border border-dashed border-amber-400/40 bg-amber-400/5 hover:bg-amber-400/10 py-3 px-4 text-xs font-semibold text-amber-300 transition-colors cursor-pointer"
                          >
                            <Camera className="h-4 w-4" />
                            <span>
                              {profileImageFileName ? `Foto seleccionada: ${profileImageFileName}` : 'Seleccionar o Tomar Foto desde tu dispositivo'}
                            </span>
                          </button>
                        </div>
                      )}

                      {/* Mode B: Dominican Curated Presets */}
                      {imageSourceMode === 'preset' && (
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {DOMINICAN_IMAGE_PRESETS.map((preset, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                setImageUrl(preset.url);
                                setCategory(preset.category);
                              }}
                              className={`flex items-center gap-2 p-2 rounded-xl border text-left text-[11px] transition-all cursor-pointer ${
                                imageUrl === preset.url
                                  ? 'border-amber-400 bg-amber-400/20 text-white font-bold'
                                  : 'border-white/10 bg-black/40 text-slate-400 hover:text-white'
                              }`}
                            >
                              <img src={preset.url} alt={preset.label} className="h-7 w-7 rounded-lg object-cover" />
                              <span className="truncate">{preset.label}</span>
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Mode C: URL Input */}
                      {imageSourceMode === 'url' && (
                        <input
                          type="url"
                          placeholder="https://ejemplo.com/logo.jpg"
                          value={imageUrl}
                          onChange={(e) => setImageUrl(e.target.value)}
                          className="w-full rounded-xl border border-white/10 bg-[#080d1a] px-3.5 py-2 text-slate-100 placeholder-slate-500 text-xs focus:border-amber-400 focus:outline-none"
                        />
                      )}

                      {/* Live Image Preview */}
                      {imageUrl && (
                        <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-black/40 p-2.5">
                          <img
                            src={imageUrl}
                            alt="Vista previa de perfil"
                            className="h-12 w-12 rounded-xl object-cover border border-amber-400/40 shadow-sm"
                          />
                          <div className="flex-1 min-w-0">
                            <span className="text-xs font-bold text-white block truncate">
                              {name || 'Vista Previa del Perfil'}
                            </span>
                            <span className="text-[10px] text-emerald-400 flex items-center gap-1 font-semibold">
                              <Check className="h-3 w-3" /> Imagen cargada para ranking
                            </span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div>
                        <label className="text-[11px] text-slate-400 font-semibold flex items-center justify-between">
                          <span>WhatsApp del Negocio</span>
                          {whatsapp && (
                            <span className="text-[10px] text-emerald-400 font-normal">
                              ✓ Chat directo
                            </span>
                          )}
                        </label>
                        <input
                          type="text"
                          placeholder="809-555-0101"
                          value={whatsapp}
                          onChange={(e) => setWhatsapp(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3.5 py-2 text-slate-100 placeholder-slate-500 focus:border-emerald-500/50"
                        />
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Tus clientes podrán chatear directamente contigo con un solo clic.
                        </p>
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-400 font-semibold">Instagram</label>
                        <input
                          type="text"
                          placeholder="usuario_rd"
                          value={instagram}
                          onChange={(e) => setInstagram(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3.5 py-2 text-slate-100 placeholder-slate-500"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-400 font-semibold">Ubicación</label>
                        <input
                          type="text"
                          placeholder="Santo Domingo, Santiago..."
                          value={location}
                          onChange={(e) => setLocation(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3.5 py-2 text-slate-100 placeholder-slate-500"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Section 2: Amount in DOP */}
              <div className="space-y-3">
                <label className="font-extrabold text-slate-200 uppercase tracking-wider text-[11px] flex items-center justify-between">
                  <span>2. Monto de la Puja de Visibilidad</span>
                  <span className="text-amber-400 font-mono font-bold">
                    Mínimo requerido: {formatDOP(calculatedMinBid)} DOP
                  </span>
                </label>

                <div className="relative rounded-2xl border border-amber-500/40 bg-amber-500/5 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="w-full sm:w-1/2">
                    <div className="text-xs text-slate-400">Tu oferta en Pesos Dominicanos:</div>
                    <div className="relative mt-1">
                      <span className="absolute left-3.5 top-1/2 -translate-y-1/2 font-mono font-bold text-amber-400 text-lg">
                        RD$
                      </span>
                      <input
                        type="number"
                        min={calculatedMinBid}
                        step={25}
                        value={amountDop}
                        onChange={(e) => setAmountDop(Number(e.target.value))}
                        className="w-full rounded-xl border border-amber-400/40 bg-[#070c18] pl-14 pr-4 py-2.5 font-mono text-xl font-black text-amber-300 focus:border-amber-400 focus:outline-none"
                      />
                    </div>

                    {/* Quick Preset Buttons (Engaging entry starting at 50/100 DOP) */}
                    <div className="mt-2.5 flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => {
                          sounds.playDing();
                          setAmountDop(Math.max(50, calculatedMinBid));
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          amountDop === 50
                            ? 'bg-blue-500 text-white border-blue-400 shadow-sm'
                            : 'bg-blue-950/40 text-blue-300 border-blue-500/30 hover:bg-blue-900/50'
                        }`}
                      >
                        ⚡ RD$ 50 (TOP 20)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sounds.playDing();
                          setAmountDop(Math.max(100, calculatedMinBid));
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          amountDop === 100
                            ? 'bg-emerald-500 text-slate-950 border-emerald-400 font-black shadow-sm'
                            : 'bg-emerald-950/40 text-emerald-300 border-emerald-500/30 hover:bg-emerald-900/50'
                        }`}
                      >
                        🔥 RD$ 100 (TOP 10)
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sounds.playDing();
                          setAmountDop(Math.max(250, calculatedMinBid));
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          amountDop === 250
                            ? 'bg-amber-500 text-slate-950 border-amber-400 font-black shadow-sm'
                            : 'bg-amber-950/40 text-amber-300 border-amber-500/30 hover:bg-amber-900/50'
                        }`}
                      >
                        ⭐ RD$ 250
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          sounds.playDing();
                          setAmountDop(Math.max(500, calculatedMinBid));
                        }}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all cursor-pointer ${
                          amountDop === 500
                            ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 border-amber-300 font-black shadow-sm'
                            : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                        }`}
                      >
                        👑 RD$ 500
                      </button>
                    </div>
                  </div>

                  <div className="w-full sm:w-1/2 text-left sm:text-right space-y-1 border-t sm:border-t-0 border-white/10 pt-2 sm:pt-0">
                    <div className="text-xs text-slate-400">Conversión a USD (Tasa 1 USD = 59.50 DOP):</div>
                    <div className="font-mono text-lg font-bold text-slate-200">
                      ${usdEquivalent} USD
                    </div>
                    <div className="text-[11px] text-emerald-400 font-semibold">
                      ✓ Supera la puja actual por RD${Math.max(0, amountDop - (targetProfile?.current_bid_dop || currentTopBidDop))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 3: Payment Method Tabs (Bank Transfer & PayPal) */}
              <div className="space-y-3">
                <label className="font-extrabold text-slate-200 uppercase tracking-wider text-[11px]">
                  3. Selecciona Método de Pago
                </label>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('bank_transfer')}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition-all cursor-pointer ${
                      paymentMethod === 'bank_transfer'
                        ? 'border-amber-400 bg-amber-400/10 text-amber-300 shadow-[0_0_20px_rgba(245,158,11,0.2)]'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.06]'
                    }`}
                  >
                    <Building2 className="h-5 w-5 text-amber-400" />
                    <span className="text-xs font-black">Transferencia Bancaria RD$</span>
                    <span className="text-[10px] text-slate-400">Banreservas, Popular, BHD, Qik</span>
                    <span className="text-[9px] font-bold text-amber-400/80 bg-amber-400/10 px-2 py-0.5 rounded-full">
                      Aprobación Manual en /admin
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('paypal')}
                    className={`flex flex-col items-center gap-1.5 rounded-2xl border p-3.5 text-center transition-all cursor-pointer ${
                      paymentMethod === 'paypal'
                        ? 'border-sky-400 bg-sky-400/10 text-sky-300 shadow-[0_0_20px_rgba(56,189,248,0.2)]'
                        : 'border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.06]'
                    }`}
                  >
                    <div className="flex items-center gap-1">
                      <span className="font-black text-sky-400 text-lg">P</span>
                      <CreditCard className="h-4 w-4 text-sky-400" />
                    </div>
                    <span className="text-xs font-black">PayPal / Tarjeta USD</span>
                    <span className="text-[10px] text-slate-400">Cobro Instantáneo Automatizado</span>
                    <span className="text-[9px] font-bold text-emerald-400 bg-emerald-400/10 px-2 py-0.5 rounded-full">
                      Subida al Ranking Inmediata
                    </span>
                  </button>
                </div>

                {/* Sub-panel 1: Bank Transfer Details (Standard Dominican Flow) */}
                {paymentMethod === 'bank_transfer' && currentSelectedBank && (
                  <div className="space-y-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
                    <div>
                      <label className="text-[11px] text-slate-400 font-semibold">Selecciona Banco Dominicano Receptor:</label>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-1.5">
                        {banks.map((b) => (
                          <button
                            key={b.id}
                            type="button"
                            onClick={() => setSelectedBankId(b.id)}
                            className={`rounded-xl border p-2 text-xs font-bold transition-all cursor-pointer ${
                              selectedBankId === b.id
                                ? 'border-amber-400 bg-amber-400/20 text-amber-300'
                                : 'border-white/10 bg-black/40 text-slate-400 hover:text-white'
                            }`}
                          >
                            {b.shortName}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Bank Account Info Card with Instant Copy */}
                    <div className="rounded-2xl border border-amber-500/20 bg-black/50 p-4 space-y-2.5">
                      <div className="flex items-center justify-between text-xs font-bold text-white">
                        <span className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-amber-400" />
                          {currentSelectedBank.name}
                        </span>
                        <span className="text-[10px] rounded-full bg-amber-400/20 border border-amber-400/30 px-2 py-0.5 text-amber-300 font-bold">
                          {currentSelectedBank.badge}
                        </span>
                      </div>

                      <div className="flex items-center justify-between border-t border-white/10 pt-2 font-mono text-sm">
                        <div>
                          <span className="text-[10px] text-slate-400 block font-sans">No. de Cuenta Oficial:</span>
                          <span className="font-black text-amber-400 tracking-wider">{currentSelectedBank.accountNumber}</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleCopy(currentSelectedBank.accountNumber, currentSelectedBank.id)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-400/30 bg-amber-400/10 px-3 py-1.5 text-xs font-bold text-amber-300 hover:bg-amber-400/20 cursor-pointer transition-colors"
                        >
                          {copiedBankId === currentSelectedBank.id ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedBankId === currentSelectedBank.id ? '¡Copiado!' : 'Copiar Cuenta'}</span>
                        </button>
                      </div>

                      <div className="text-[11px] text-slate-300 pt-1 space-y-1">
                        <div>Titular: <span className="text-white font-bold">{currentSelectedBank.accountHolder}</span></div>
                        <div>RNC / Cédula: <span className="text-white font-bold">{currentSelectedBank.rnc}</span> • Tipo: <span className="text-amber-300">{currentSelectedBank.accountType}</span></div>
                      </div>
                    </div>

                    {/* Reference Number & 100% Full Voucher Upload with Live Preview */}
                    <div className="space-y-3 pt-2 border-t border-white/10">
                      <div>
                        <label className="text-[11px] text-slate-300 font-bold">
                          Número de Referencia o Confirmación ACH *
                        </label>
                        <input
                          type="text"
                          required
                          placeholder="Ej: TRF-99482019"
                          value={referenceNumber}
                          onChange={(e) => setReferenceNumber(e.target.value)}
                          className="mt-1 w-full rounded-xl border border-white/10 bg-[#080d1a] px-3.5 py-2.5 text-slate-100 placeholder-slate-500 focus:border-amber-400 focus:outline-none font-mono font-bold"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] text-slate-300 font-bold flex items-center justify-between">
                          <span>Comprobante de Pago (100% Guardado en Base de Datos) *</span>
                          {receiptFileSize && <span className="text-slate-400 font-mono text-[10px]">{receiptFileSize}</span>}
                        </label>
                        
                        <input
                          type="file"
                          ref={receiptFileInputRef}
                          accept="image/*,.pdf"
                          onChange={handleReceiptFileUpload}
                          className="hidden"
                        />

                        {!receiptDataUrl ? (
                          <button
                            type="button"
                            onClick={() => receiptFileInputRef.current?.click()}
                            className="mt-1 w-full flex flex-col items-center justify-center gap-1.5 rounded-2xl border-2 border-dashed border-amber-400/40 bg-amber-400/5 hover:bg-amber-400/10 p-4 text-center transition-all cursor-pointer"
                          >
                            <Upload className="h-6 w-6 text-amber-400" />
                            <span className="text-xs font-bold text-white">Subir Foto o Captura de Transferencia</span>
                            <span className="text-[10px] text-slate-400">Soporta fotos de Banreservas, Popular, BHD o Qik</span>
                          </button>
                        ) : (
                          <div className="mt-2 rounded-2xl border border-emerald-500/40 bg-emerald-950/20 p-3 flex items-center gap-3">
                            <img
                              src={receiptDataUrl}
                              alt="Comprobante cargado"
                              className="h-16 w-16 rounded-xl object-contain border border-emerald-400/30 bg-black shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <span className="text-xs font-bold text-white block truncate">
                                {receiptFileName || 'Comprobante Listo para Enviar'}
                              </span>
                              <span className="text-[11px] text-emerald-300 font-medium block">
                                ✓ Archivo listo para subirse 100% a Cloud SQL
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() => {
                                setReceiptDataUrl('');
                                setReceiptFileName('');
                                setReceiptFileSize('');
                              }}
                              className="rounded-xl p-2 text-slate-400 hover:bg-red-500/20 hover:text-red-400 transition-colors"
                              title="Eliminar comprobante"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* TopRD.do Content Policy Agreement */}
                    <div className="rounded-xl border border-white/10 bg-black/40 p-3 text-[11px] space-y-2">
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          id="policyCheck"
                          checked={policyAccepted}
                          onChange={(e) => setPolicyAccepted(e.target.checked)}
                          className="mt-0.5 rounded border-white/20 text-amber-400 focus:ring-0 cursor-pointer"
                        />
                        <label htmlFor="policyCheck" className="text-slate-300 leading-snug cursor-pointer">
                          Declaro que la imagen y nombre del participante cumplen con las <strong>Políticas de Publicación de TopRD.do</strong> (contenido libre de ofensas, fraudes o derechos no autorizados).
                        </label>
                      </div>
                    </div>

                    <div className="text-[11px] text-amber-300/90 flex items-center gap-2 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl">
                      <Clock className="h-4 w-4 text-amber-400 shrink-0" />
                      <span>
                        <strong>Nota de Seguridad:</strong> La puja se registrará como <em>Pendiente</em>. El Superadmin la auditará desde <code>/admin</code> para publicarla en el ranking.
                      </span>
                    </div>

                    {/* Submit Bank Transfer Button */}
                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={loading}
                        className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-amber-500 via-amber-600 to-amber-700 px-6 py-4 font-black text-slate-950 text-sm sm:text-base shadow-[0_10px_35px_rgba(245,158,11,0.4)] ring-2 ring-white/30 hover:scale-[1.02] active:scale-[0.98] transition-all disabled:opacity-50 cursor-pointer"
                      >
                        {loading ? (
                          <span>Guardando Comprobante 100% en Base de Datos...</span>
                        ) : (
                          <>
                            <Building2 className="h-5 w-5 fill-slate-950" />
                            <span>ENVIAR COMPROBANTE POR {formatDOP(amountDop)} DOP</span>
                          </>
                        )}
                      </button>
                    </div>

                  </div>
                )}

                {/* Sub-panel 2: PayPal Official Integration */}
                {paymentMethod === 'paypal' && (
                  <div className="space-y-4 rounded-2xl border border-sky-500/30 bg-sky-950/20 p-4">
                    <div className="text-center space-y-1">
                      <div className="text-sm font-bold text-white flex items-center justify-center gap-2">
                        <ShieldCheck className="h-4 w-4 text-sky-400" />
                        <span>Pago Automatizado & Directo vía PayPal</span>
                      </div>
                      <p className="text-xs text-slate-300">
                        Monto a procesar: <span className="font-bold text-sky-300 font-mono">${usdEquivalent} USD</span> ({formatDOP(amountDop)} DOP).
                      </p>
                      <p className="text-[11px] text-emerald-400 font-semibold">
                        ✓ Pagos recibidos directamente en la cuenta oficial de PayPal de TopRD.do.
                      </p>
                    </div>

                    {/* Official PayPal Receiver Account Card */}
                    <div className="rounded-2xl border border-sky-400/30 bg-black/60 p-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] text-slate-400 font-medium">Cuenta Oficial de Cobros PayPal:</span>
                        <span className="rounded-full bg-sky-400/20 px-2 py-0.5 text-[10px] font-black text-sky-300 border border-sky-400/30">
                          Receptor Verificado
                        </span>
                      </div>
                      <div className="flex items-center justify-between bg-sky-950/40 p-2.5 rounded-xl border border-sky-400/20">
                        <span className="font-mono font-bold text-white text-sm select-all">
                          {OFFICIAL_PAYPAL_EMAIL}
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(OFFICIAL_PAYPAL_EMAIL);
                            sounds.playDing();
                            setCopiedBankId('paypal-email');
                            setTimeout(() => setCopiedBankId(null), 2000);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-400/10 px-2.5 py-1 text-xs font-bold text-sky-300 hover:bg-sky-400/20 cursor-pointer transition-colors"
                        >
                          {copiedBankId === 'paypal-email' ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
                          <span>{copiedBankId === 'paypal-email' ? '¡Copiado!' : 'Copiar Correo'}</span>
                        </button>
                      </div>
                    </div>

                    {/* TopRD.do Content Policy Agreement */}
                    <div className="rounded-xl border border-white/10 bg-black/40 p-3 text-[11px] space-y-2">
                      <div className="flex items-start gap-2">
                        <input
                          type="checkbox"
                          id="policyCheckPayPal"
                          checked={policyAccepted}
                          onChange={(e) => setPolicyAccepted(e.target.checked)}
                          className="mt-0.5 rounded border-white/20 text-sky-400 focus:ring-0 cursor-pointer"
                        />
                        <label htmlFor="policyCheckPayPal" className="text-slate-300 leading-snug cursor-pointer">
                          Declaro que la imagen y datos del participante cumplen con las <strong>Políticas de Publicación de TopRD.do</strong>.
                        </label>
                      </div>
                    </div>

                    {/* PayPal Live Buttons */}
                    <div className="max-w-md mx-auto pt-1">
                      <PayPalButtons
                        style={{ layout: "vertical", shape: "pill", color: "gold", height: 44 }}
                        disabled={loading || !policyAccepted}
                        createOrder={(_data, actions) => {
                          if (profileMode === 'new' && !name.trim()) {
                            setError('Por favor escribe el nombre de la marca o participante antes de pagar con PayPal.');
                            throw new Error('Nombre de participante requerido');
                          }
                          if (!policyAccepted) {
                            setError('Debes aceptar las políticas de TopRD.do.');
                            throw new Error('Políticas no aceptadas');
                          }
                          setError(null);
                          return actions.order.create({
                            intent: 'CAPTURE',
                            purchase_units: [
                              {
                                description: `Puja TopRD.do - ${profileMode === 'new' ? name : (targetProfile?.name || 'Participante')}`,
                                amount: {
                                  currency_code: 'USD',
                                  value: usdEquivalent,
                                },
                              },
                            ],
                          });
                        }}
                        onApprove={async (_data, actions) => {
                          if (actions.order) {
                            const details = await actions.order.capture();
                            if (details.status === 'COMPLETED') {
                              await handlePayPalSuccess(details);
                            } else {
                              setError('La transacción no fue completada por PayPal.');
                            }
                          }
                        }}
                        onError={(err) => {
                          console.error("PayPal Error:", err);
                          setError("Hubo un error con PayPal. Verifica tu saldo/tarjeta o utiliza Transferencia Bancaria RD$.");
                        }}
                        onCancel={() => {
                          setError("Transacción cancelada. No se ha realizado ningún cobro.");
                        }}
                      />
                    </div>

                    <div className="text-[10px] text-center text-slate-400 flex items-center justify-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-sky-400" />
                      <span>Cifrado SSL 256-bit y pagos protegidos a {OFFICIAL_PAYPAL_EMAIL}</span>
                    </div>

                  </div>
                )}

              </div>

            </form>
          )}

        </div>
      </div>
    </PayPalScriptProvider>
  );
};
