export type CategoryId = 
  | 'all' 
  | 'comida' 
  | 'empresas' 
  | 'influencers' 
  | 'rifas' 
  | 'dealers' 
  | 'musica' 
  | 'inmobiliaria' 
  | 'belleza' 
  | 'servicios' 
  | 'politicos' 
  | 'negocios';

export interface Category {
  id: CategoryId;
  label: string;
  emoji: string;
  iconName: string;
  description: string;
  tagline: string;
}

export type PaymentMethodType = 'bank_transfer' | 'card' | 'paypal';
export type PaymentStatusType = 'pending' | 'submitted' | 'verified' | 'rejected' | 'refunded';
export type BidStatusType = 'pending' | 'pending_payment' | 'active' | 'verified' | 'outbid' | 'won_round' | 'rejected' | 'archived';

export interface DominicanBankConfig {
  id: string;
  name: string;
  shortName: string;
  accountNumber: string;
  accountType: string;
  rnc: string;
  accountHolder: string;
  instructions: string;
  badge: string;
  isActive: boolean;
}

export interface ParticipantProfile {
  id: string;
  name: string;
  slug: string;
  category: CategoryId;
  description: string;
  image_url: string;
  whatsapp?: string;
  instagram?: string;
  website?: string;
  location: string;
  rating: number;
  reviews_count: number;
  is_verified: boolean;
  current_bid_dop: number;
  position?: number;
  user_id?: string;
  created_at: string;
}

export interface BidRecord {
  id: string;
  profile_id: string;
  profile_name?: string;
  profile_image?: string;
  user_id: string;
  amount_dop: number;
  category: CategoryId;
  message: string;
  status: BidStatusType;
  created_at: string;
  payment_id?: string;
}

export interface PaymentRecord {
  id: string;
  bid_id: string;
  profile_id: string;
  profile_name?: string;
  user_id: string;
  user_email?: string;
  amount_dop: number;
  method: PaymentMethodType;
  status: PaymentStatusType;
  bank_name?: string;
  reference_number?: string;
  receipt_url?: string;
  receipt_file_name?: string;
  created_at: string;
  verified_at?: string;
  admin_notes?: string;
}

export interface AuctionRoundConfig {
  roundId: string;
  title: string;
  category: string;
  endsAt: string; // ISO string
  isActive: boolean;
  minIncrementDop: number;
}

export interface AuctionWinnerRecord {
  id: string;
  round_id: string;
  round_title: string;
  category: CategoryId;
  profile_id: string;
  profile_name: string;
  profile_image_url: string;
  winning_bid_dop: number;
  round_ended_at: string;
  notes?: string;
  created_at?: string;
}

export interface AppConfig {
  banks: DominicanBankConfig[];
  round: AuctionRoundConfig;
  dopToUsdRate: number;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: 'user' | 'admin';
  avatar?: string;
  whatsapp?: string;
}

export type MainTabType = 'ranking' | 'explorar' | 'mis_pujas' | 'favoritos' | 'perfil' | 'admin';
