import { ParticipantProfile, BidRecord, PaymentRecord, DominicanBankConfig, AuctionRoundConfig, CategoryId, AuctionWinnerRecord } from '../types';
import { auth } from '../lib/firebase';
import { INITIAL_PROFILES, INITIAL_BANKS, INITIAL_HALL_OF_FAME } from '../data/initialData';
import { firestoreSync } from './firestoreSync';
import { clearAllAppCookiesAndStorage } from '../utils/helpers';

export interface RankingsResponse {
  success: boolean;
  category: string;
  totalCount: number;
  highestBid: number;
  minNextBid: number;
  round: AuctionRoundConfig;
  rankings: ParticipantProfile[];
}

export interface CreateBidPayload {
  profile_id?: string;
  name?: string;
  category: CategoryId;
  description?: string;
  image_url?: string;
  whatsapp?: string;
  instagram?: string;
  website?: string;
  location?: string;
  amount_dop: number;
  message?: string;
  payment_method: 'bank_transfer' | 'card' | 'paypal';
  bank_name?: string;
  reference_number?: string;
  receipt_url?: string;
  receipt_file_name?: string;
  paypal_order_id?: string;
  paypal_status?: string;
  is_completed?: boolean;
  user_id?: string;
  user_email?: string;
}

// Local Storage Keys for offline / standalone resilience (v3 ensures clean empty state from 0)
const LOCAL_PROFILES_KEY = 'toprd_local_profiles_v3';
const LOCAL_BIDS_KEY = 'toprd_local_bids_v3';
const LOCAL_PAYMENTS_KEY = 'toprd_local_payments_v3';
const LOCAL_BANKS_KEY = 'toprd_local_banks_v3';
const LOCAL_ROUND_KEY = 'toprd_local_round_v3';

function getStoredProfiles(): ParticipantProfile[] {
  try {
    const saved = localStorage.getItem(LOCAL_PROFILES_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {}
  return [];
}

function saveStoredProfiles(profiles: ParticipantProfile[]) {
  try {
    localStorage.setItem(LOCAL_PROFILES_KEY, JSON.stringify(profiles));
  } catch {}
}

function getStoredBids(): BidRecord[] {
  try {
    const saved = localStorage.getItem(LOCAL_BIDS_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
}

function saveStoredBids(bids: BidRecord[]) {
  try {
    localStorage.setItem(LOCAL_BIDS_KEY, JSON.stringify(bids));
  } catch {}
}

function getStoredPayments(): PaymentRecord[] {
  try {
    const saved = localStorage.getItem(LOCAL_PAYMENTS_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return [];
}

function saveStoredPayments(payments: PaymentRecord[]) {
  try {
    localStorage.setItem(LOCAL_PAYMENTS_KEY, JSON.stringify(payments));
  } catch {
    try {
      // If quota exceeded, sanitize heavy base64 strings
      const compact = payments.map((p) => ({
        ...p,
        receipt_url: p.receipt_url && p.receipt_url.length > 50000 ? p.receipt_url.substring(0, 30000) + '...' : p.receipt_url,
      }));
      localStorage.setItem(LOCAL_PAYMENTS_KEY, JSON.stringify(compact));
    } catch {
      console.warn('Storage quota notice: keeping latest payments in local cache');
    }
  }
}

function getStoredBanks(): DominicanBankConfig[] {
  try {
    const saved = localStorage.getItem(LOCAL_BANKS_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  return [...INITIAL_BANKS];
}

function getStoredRound(): AuctionRoundConfig {
  try {
    const saved = localStorage.getItem(LOCAL_ROUND_KEY);
    if (saved) return JSON.parse(saved);
  } catch {}
  const now = new Date();
  const endsAt = new Date(now.getTime() + 6 * 24 * 60 * 60 * 1000 + 17 * 60 * 60 * 1000 + 59 * 60 * 1000);
  return {
    roundId: 'round-current',
    title: 'Subasta de Visibilidad Semanal — Ronda #103',
    category: 'all',
    endsAt: endsAt.toISOString(),
    isActive: true,
    minIncrementDop: 100,
  };
}

function getApiBaseUrl(): string {
  if (import.meta.env.VITE_API_URL) {
    return (import.meta.env.VITE_API_URL as string).replace(/\/$/, '');
  }
  return '';
}

function getEndpointUrl(endpoint: string): string {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const base = getApiBaseUrl();
  return `${base}${cleanEndpoint}`;
}

async function fetchWithFastTimeout(url: string, options: RequestInit = {}, timeoutMs = 1500): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return response;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

async function getAuthHeaders(): Promise<HeadersInit> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  try {
    if (auth.currentUser) {
      const token = await auth.currentUser.getIdToken();
      headers['Authorization'] = `Bearer ${token}`;
    }
  } catch (err) {
    console.error('Error getting current auth token:', err);
  }
  return headers;
}

export const api = {
  async getRankings(category: string = 'all'): Promise<RankingsResponse> {
    // 1. Try Express backend API (with fast timeout)
    try {
      const headers = await getAuthHeaders();
      const res = await fetchWithFastTimeout(getEndpointUrl(`/api/rankings?category=${encodeURIComponent(category)}`), { headers });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && Array.isArray(data.rankings)) {
          saveStoredProfiles(data.rankings);
          return data;
        }
      }
    } catch (err) {
      // Backend not running or timeout -> seamlessly proceed to Firestore
    }

    // 2. Try Firestore for multi-device cross-domain sync (Vercel, external devices)
    try {
      const fsProfiles = await firestoreSync.fetchProfiles();
      if (fsProfiles && fsProfiles.length > 0) {
        saveStoredProfiles(fsProfiles);
        let filtered = category === 'all' ? fsProfiles : fsProfiles.filter((p) => p.category === category);
        filtered = filtered.filter((p) => (p.current_bid_dop || 0) > 0);
        filtered.sort((a, b) => (b.current_bid_dop || 0) - (a.current_bid_dop || 0));
        filtered = filtered.map((p, idx) => ({ ...p, position: idx + 1 }));

        const highestBid = filtered.length > 0 ? (filtered[0].current_bid_dop || 0) : 0;
        const minNextBid = highestBid > 0 ? highestBid + 100 : 100;

        return {
          success: true,
          category,
          totalCount: filtered.length,
          highestBid,
          minNextBid,
          round: getStoredRound(),
          rankings: filtered,
        };
      }
    } catch (fsErr) {
      console.warn('Firestore fallback on getRankings:', fsErr);
    }

    // 3. Fallback to local storage cache
    const all = getStoredProfiles();
    let filtered = category === 'all' ? all : all.filter((p) => p.category === category);
    filtered = filtered.filter((p) => (p.current_bid_dop || 0) > 0);
    filtered.sort((a, b) => (b.current_bid_dop || 0) - (a.current_bid_dop || 0));
    filtered = filtered.map((p, idx) => ({ ...p, position: idx + 1 }));

    const highestBid = filtered.length > 0 ? (filtered[0].current_bid_dop || 0) : 0;
    const minNextBid = highestBid > 0 ? highestBid + 100 : 100;

    return {
      success: true,
      category,
      totalCount: filtered.length,
      highestBid,
      minNextBid,
      round: getStoredRound(),
      rankings: filtered,
    };
  },

  async getParticipants(category: string = 'all'): Promise<ParticipantProfile[]> {
    try {
      const res = await fetch(getEndpointUrl(`/api/participants?category=${encodeURIComponent(category)}`));
      if (res.ok) {
        const data = await res.json();
        if (data && Array.isArray(data.participants)) {
          return data.participants;
        }
        if (data && Array.isArray(data.rankings)) {
          return data.rankings;
        }
      }
    } catch (err) {
      console.warn('Error fetching participants from API:', err);
    }

    try {
      const fsProfiles = await firestoreSync.fetchProfiles();
      if (fsProfiles && fsProfiles.length > 0) {
        const filtered = category === 'all' ? fsProfiles : fsProfiles.filter((p) => p.category === category);
        return filtered.filter((p) => (p.current_bid_dop || 0) > 0);
      }
    } catch {}

    const all = getStoredProfiles();
    return category === 'all' ? all : all.filter((p) => p.category === category);
  },

  async getProfile(idOrSlug: string): Promise<{ success: boolean; profile: ParticipantProfile; bidsHistory: BidRecord[] }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl(`/api/profiles/${encodeURIComponent(idOrSlug)}`), { headers });
      if (res.ok) {
        return await res.json();
      }
    } catch (err) {}

    const profiles = getStoredProfiles();
    const found = profiles.find((p) => p.id === idOrSlug || p.slug === idOrSlug) || profiles[0];
    const bids = getStoredBids().filter((b) => b.profile_id === found?.id);
    return {
      success: true,
      profile: found,
      bidsHistory: bids,
    };
  },

  async createProfile(data: Partial<ParticipantProfile>): Promise<{ success: boolean; profile: ParticipantProfile }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl('/api/profiles'), {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });
      if (res.ok) return await res.json();
    } catch (err) {}

    const profiles = getStoredProfiles();
    const newProfile: ParticipantProfile = {
      id: `prof-${Date.now()}`,
      name: data.name || 'Nuevo Participante',
      slug: (data.name || 'participante').toLowerCase().replace(/\s+/g, '-'),
      category: data.category || 'all',
      description: data.description || '',
      image_url: data.image_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
      whatsapp: data.whatsapp || '',
      instagram: data.instagram || '',
      website: data.website || '',
      location: data.location || 'República Dominicana',
      rating: 5.0,
      reviews_count: 1,
      is_verified: false,
      current_bid_dop: data.current_bid_dop || 0,
      created_at: new Date().toISOString(),
    };
    profiles.push(newProfile);
    saveStoredProfiles(profiles);
    await firestoreSync.saveProfile(newProfile);
    return { success: true, profile: newProfile };
  },

  async createBid(payload: CreateBidPayload): Promise<{
    success: boolean;
    message: string;
    bid: BidRecord;
    payment: PaymentRecord;
    profile: ParticipantProfile;
    projectedRank: number;
    isInstant: boolean;
  }> {
    // 1. Try backend API if accessible (with fast 1.5s timeout)
    try {
      const headers = await getAuthHeaders();
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1500);

      const res = await fetch(getEndpointUrl('/api/bids/create'), {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      }).finally(() => clearTimeout(timer));

      if (res.ok) {
        const data = await res.json();
        if (data.success) {
          if (data.profile) firestoreSync.saveProfile(data.profile);
          if (data.bid) firestoreSync.saveBid(data.bid);
          if (data.payment) firestoreSync.savePayment(data.payment);
          return data;
        }
      } else {
        const errJson = await res.json().catch(() => ({}));
        if (errJson.error && res.status < 500) {
          throw new Error(errJson.error);
        }
      }
    } catch (err: any) {
      if (err.message && !err.message.includes('fetch') && !err.message.includes('abort') && !err.message.includes('Load failed') && !err.message.includes('NetworkError') && !err.message.includes('Failed')) {
        throw err;
      }
      console.warn('Proceeding via resilient cloud & local sync on createBid');
    }

    // 2. Direct Firestore & resilient local processing
    const profiles = getStoredProfiles();
    let targetProfile = payload.profile_id ? profiles.find((p) => p.id === payload.profile_id) : null;

    if (!targetProfile) {
      targetProfile = {
        id: `prof-${Date.now()}`,
        name: payload.name || 'Nuevo Participante',
        slug: (payload.name || 'participante').toLowerCase().replace(/\s+/g, '-'),
        category: payload.category,
        description: payload.description || '',
        image_url: payload.image_url || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=800&auto=format&fit=crop&q=80',
        whatsapp: payload.whatsapp || '',
        instagram: payload.instagram || '',
        website: payload.website || '',
        location: payload.location || 'República Dominicana',
        rating: 5.0,
        reviews_count: 1,
        is_verified: false,
        current_bid_dop: 0, // Remains 0 until Superadmin verification
        created_at: new Date().toISOString(),
      };
      profiles.push(targetProfile);
    } else {
      if (payload.description) targetProfile.description = payload.description;
      if (payload.image_url) targetProfile.image_url = payload.image_url;
      if (payload.whatsapp) targetProfile.whatsapp = payload.whatsapp;
      if (payload.instagram) targetProfile.instagram = payload.instagram;
      if (payload.website) targetProfile.website = payload.website;
      if (payload.location) targetProfile.location = payload.location;
    }

    saveStoredProfiles(profiles);

    const bidId = `bid-${Date.now()}`;
    const paymentId = `pay-${Date.now()}`;

    const newBid: BidRecord = {
      id: bidId,
      profile_id: targetProfile.id,
      profile_name: targetProfile.name,
      profile_image: targetProfile.image_url,
      user_id: payload.user_id || 'anonymous',
      amount_dop: payload.amount_dop,
      category: targetProfile.category,
      message: payload.message || '',
      status: 'pending',
      created_at: new Date().toISOString(),
      payment_id: paymentId,
    };

    const newPayment: PaymentRecord = {
      id: paymentId,
      bid_id: bidId,
      profile_id: targetProfile.id,
      profile_name: targetProfile.name,
      user_id: payload.user_id || 'anonymous',
      user_email: payload.user_email || '',
      amount_dop: payload.amount_dop,
      method: payload.payment_method,
      status: 'pending',
      bank_name: payload.bank_name,
      reference_number: payload.reference_number,
      receipt_url: payload.receipt_url,
      receipt_file_name: payload.receipt_file_name,
      created_at: new Date().toISOString(),
      verified_at: undefined,
    };

    const bids = getStoredBids();
    bids.unshift(newBid);
    saveStoredBids(bids);

    const payments = getStoredPayments();
    payments.unshift(newPayment);
    saveStoredPayments(payments);

    // Save to Firestore for realtime cross-device sync in background
    firestoreSync.saveProfile(targetProfile).catch((err) => console.warn('Firestore profile sync error:', err));
    firestoreSync.saveBid(newBid).catch((err) => console.warn('Firestore bid sync error:', err));
    firestoreSync.savePayment(newPayment).catch((err) => console.warn('Firestore payment sync error:', err));

    // Emit live notification for Admin
    firestoreSync.saveNotification({
      id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
      type: 'bid_created',
      title: '¡Nueva puja enviada!',
      message: `${targetProfile.name} ha enviado una puja de RD$ ${payload.amount_dop.toLocaleString()} por visibilidad.`,
      is_admin_only: true,
      profile_name: targetProfile.name,
      amount_dop: payload.amount_dop,
      created_at: new Date().toISOString(),
    }).catch(() => {});

    // Calculate projected rank assuming approval
    const sorted = [...profiles].sort((a, b) => (b.current_bid_dop || 0) - (a.current_bid_dop || 0));
    const projectedRank = Math.max(1, sorted.findIndex((p) => p.id === targetProfile!.id) + 1);

    return {
      success: true,
      message: 'Comprobante recibido con éxito. Tu puja está en estado PENDIENTE de revisión por el Superadministrador antes de publicarse en el ranking.',
      bid: newBid,
      payment: newPayment,
      profile: targetProfile,
      projectedRank,
      isInstant: false,
    };
  },

  async getAdminConfig(): Promise<{
    success: boolean;
    banks: DominicanBankConfig[];
    round: AuctionRoundConfig;
    dopToUsdRate: number;
  }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl('/api/admin/config'), { headers });
      if (res.ok) return await res.json();
    } catch (err) {}

    return {
      success: true,
      banks: getStoredBanks(),
      round: getStoredRound(),
      dopToUsdRate: 60.5,
    };
  },

  async updateAdminConfig(payload: { banks?: DominicanBankConfig[]; round?: Partial<AuctionRoundConfig> }): Promise<any> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl('/api/admin/config'), {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch (err) {}

    if (payload.banks) {
      localStorage.setItem(LOCAL_BANKS_KEY, JSON.stringify(payload.banks));
    }
    if (payload.round) {
      const current = getStoredRound();
      const updated = { ...current, ...payload.round };
      localStorage.setItem(LOCAL_ROUND_KEY, JSON.stringify(updated));
    }
    return { success: true, message: 'Configuración actualizada' };
  },

  async createBankAccount(data: Partial<DominicanBankConfig>): Promise<{ success: boolean; message: string; bank: DominicanBankConfig }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl('/api/admin/bank-accounts'), {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });
      if (res.ok) return await res.json();
    } catch (err) {}

    const banks = getStoredBanks();
    const newBank: DominicanBankConfig = {
      id: `bank-${Date.now()}`,
      name: data.name || 'Nuevo Banco',
      shortName: data.shortName || 'Banco',
      accountNumber: data.accountNumber || '',
      accountType: data.accountType || 'Corriente (DOP)',
      rnc: data.rnc || '1-01-00000-0',
      accountHolder: data.accountHolder || 'TOP RD MEDIA SRL',
      instructions: data.instructions || '',
      badge: data.shortName || 'Banco',
      isActive: true,
    };
    banks.push(newBank);
    localStorage.setItem(LOCAL_BANKS_KEY, JSON.stringify(banks));
    return { success: true, message: 'Cuenta agregada con éxito', bank: newBank };
  },

  async updateBankAccount(id: string, data: Partial<DominicanBankConfig>): Promise<{ success: boolean; message: string; bank: DominicanBankConfig }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl(`/api/admin/bank-accounts/${encodeURIComponent(id)}`), {
        method: 'PUT',
        headers,
        body: JSON.stringify(data),
      });
      if (res.ok) return await res.json();
    } catch (err) {}

    const banks = getStoredBanks();
    const idx = banks.findIndex((b) => b.id === id);
    if (idx !== -1) {
      banks[idx] = { ...banks[idx], ...data };
      localStorage.setItem(LOCAL_BANKS_KEY, JSON.stringify(banks));
      return { success: true, message: 'Cuenta actualizada', bank: banks[idx] };
    }
    throw new Error('Cuenta bancaria no encontrada');
  },

  async deleteBankAccount(id: string): Promise<{ success: boolean; message: string }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl(`/api/admin/bank-accounts/${encodeURIComponent(id)}`), {
        method: 'DELETE',
        headers,
      });
      if (res.ok) return await res.json();
    } catch (err) {}

    let banks = getStoredBanks();
    banks = banks.filter((b) => b.id !== id);
    localStorage.setItem(LOCAL_BANKS_KEY, JSON.stringify(banks));
    return { success: true, message: 'Cuenta eliminada' };
  },

  async restartAuctionRound(payload: {
    roundNumber?: number;
    title?: string;
    durationDays?: number;
    resetRankings?: boolean;
  }): Promise<{ success: boolean; message: string; round: any; winner?: any }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl('/api/admin/rounds/restart'), {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
      if (res.ok) return await res.json();
    } catch (err) {}

    const days = payload.durationDays || 7;
    const endsAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
    const newRound: AuctionRoundConfig = {
      roundId: `round-${Date.now()}`,
      title: payload.title || `Subasta de Visibilidad Semanal — Ronda #${payload.roundNumber || 104}`,
      category: 'all',
      endsAt: endsAt.toISOString(),
      isActive: true,
      minIncrementDop: 100,
    };
    localStorage.setItem(LOCAL_ROUND_KEY, JSON.stringify(newRound));
    return { success: true, message: 'Ronda reiniciada con éxito', round: newRound };
  },

  async getAdminPayments(): Promise<{ success: boolean; payments: PaymentRecord[] }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl('/api/admin/payments'), { headers });
      if (res.ok) {
        const data = await res.json();
        if (data && data.success && Array.isArray(data.payments)) {
          return data;
        }
      }
    } catch (err) {}

    try {
      const fsPayments = await firestoreSync.fetchPayments();
      if (fsPayments && fsPayments.length > 0) {
        saveStoredPayments(fsPayments);
        return { success: true, payments: fsPayments };
      }
    } catch (fsErr) {}

    const localPayments = getStoredPayments();
    const localBids = getStoredBids();
    for (const bid of localBids) {
      if (bid.payment_id && !localPayments.some((p) => p.id === bid.payment_id)) {
        localPayments.unshift({
          id: bid.payment_id,
          bid_id: bid.id,
          profile_id: bid.profile_id,
          profile_name: bid.profile_name,
          user_id: bid.user_id,
          user_email: '',
          amount_dop: bid.amount_dop,
          method: 'bank_transfer',
          status: bid.status === 'verified' ? 'verified' : (bid.status === 'rejected' ? 'rejected' : 'pending'),
          bank_name: 'Banco Popular Dominicano',
          reference_number: 'REF-' + bid.id.substring(0, 8).toUpperCase(),
          receipt_url: '',
          receipt_file_name: 'Comprobante_Transferencia.png',
          created_at: bid.created_at,
          verified_at: bid.status === 'verified' ? bid.created_at : undefined,
        });
      }
    }

    return { success: true, payments: localPayments };
  },

  async verifyPayment(paymentId: string, adminNotes?: string): Promise<{ success: boolean; message: string; payment: PaymentRecord; profile: ParticipantProfile }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl(`/api/admin/payments/${encodeURIComponent(paymentId)}/verify`), {
        method: 'POST',
        headers,
        body: JSON.stringify({ admin_notes: adminNotes }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.profile) firestoreSync.saveProfile(data.profile);
        if (data.payment) firestoreSync.savePayment(data.payment);
        return data;
      }
    } catch (err) {}

    const payments = getStoredPayments();
    const p = payments.find((x) => x.id === paymentId);
    if (p) {
      p.status = 'verified';
      p.verified_at = new Date().toISOString();
      p.admin_notes = adminNotes;
      saveStoredPayments(payments);
      firestoreSync.updatePaymentStatus(paymentId, 'verified');
    }
    const profiles = getStoredProfiles();
    const prof = profiles.find((x) => x.id === (p ? p.profile_id : '')) || profiles[0];
    if (prof && p) {
      prof.current_bid_dop = p.amount_dop;
      prof.is_verified = true;
      saveStoredProfiles(profiles);
      firestoreSync.saveProfile(prof);

      // Sort to find new position
      const sorted = [...profiles].filter((x) => (x.current_bid_dop || 0) > 0).sort((a, b) => (b.current_bid_dop || 0) - (a.current_bid_dop || 0));
      const pos = Math.max(1, sorted.findIndex((x) => x.id === prof.id) + 1);

      // 1. Notification for user: Bid Approved
      firestoreSync.saveNotification({
        id: `notif-approved-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        type: 'bid_approved',
        title: `¡Tu puja de ${prof.name} fue aprobada! 🇩🇴`,
        message: `Tu comprobante de RD$ ${p.amount_dop.toLocaleString()} fue verificado. Ahora estás en el puesto #${pos} del Ranking Oficial.`,
        target_user_id: p.user_id,
        target_user_email: p.user_email,
        profile_name: prof.name,
        amount_dop: p.amount_dop,
        position: pos,
        created_at: new Date().toISOString(),
      }).catch(() => {});

      // 2. Global notification: Ranking update
      firestoreSync.saveNotification({
        id: `notif-global-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`,
        type: 'ranking_change',
        title: `¡${prof.name} subió al Top #${pos}! 🔥`,
        message: `Aseguró la posición #${pos} en ${prof.category} con una puja de RD$ ${p.amount_dop.toLocaleString()}.`,
        profile_name: prof.name,
        amount_dop: p.amount_dop,
        position: pos,
        created_at: new Date().toISOString(),
      }).catch(() => {});
    }
    return { success: true, message: 'Pago verificado y ranking actualizado.', payment: p!, profile: prof };
  },

  async resetRankingsToZero(): Promise<{ success: boolean; message: string }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl('/api/admin/reset-rankings-zero'), {
        method: 'POST',
        headers,
      });
      
      // Perform comprehensive client-side cleanup of cookies, local storage & session storage
      clearAllAppCookiesAndStorage();
      saveStoredProfiles([]);
      saveStoredBids([]);
      saveStoredPayments([]);

      if (res.ok) {
        return await res.json();
      }
    } catch (err) {}

    clearAllAppCookiesAndStorage();
    saveStoredProfiles([]);
    saveStoredBids([]);
    saveStoredPayments([]);
    return { success: true, message: 'Todas las publicaciones de prueba, pujas, cookies y cachés han sido eliminadas. Iniciando limpio desde 0.' };
  },

  async rejectPayment(paymentId: string, reason?: string): Promise<{ success: boolean; message: string; payment: PaymentRecord }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl(`/api/admin/payments/${encodeURIComponent(paymentId)}/reject`), {
        method: 'POST',
        headers,
        body: JSON.stringify({ reason }),
      });
      if (res.ok) {
        const data = await res.json();
        firestoreSync.updatePaymentStatus(paymentId, 'rejected');
        return data;
      }
    } catch (err) {}

    const payments = getStoredPayments();
    const p = payments.find((x) => x.id === paymentId);
    if (p) {
      p.status = 'rejected';
      p.admin_notes = reason;
      saveStoredPayments(payments);
      firestoreSync.updatePaymentStatus(paymentId, 'rejected');
    }
    return { success: true, message: 'Pago rechazado', payment: p! };
  },

  async deletePayment(paymentId: string): Promise<{ success: boolean; message: string }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetchWithFastTimeout(getEndpointUrl(`/api/admin/payments/${encodeURIComponent(paymentId)}`), {
        method: 'DELETE',
        headers,
      });
      if (res.ok) {
        const data = await res.json();
        await firestoreSync.deletePayment(paymentId);
        return data;
      }
    } catch (err) {}

    // Synchronize Firestore and Local State
    await firestoreSync.deletePayment(paymentId);

    let payments = getStoredPayments();
    const targetPayment = payments.find((p) => p.id === paymentId);
    payments = payments.filter((p) => p.id !== paymentId);
    saveStoredPayments(payments);

    // If payment was tied to a profile, update or reset its ranking in Firestore
    if (targetPayment && targetPayment.profile_id) {
      const remainingVerified = payments.filter(
        (p) => p.profile_id === targetPayment.profile_id && p.status === 'verified'
      );
      const newHighestBid = remainingVerified.reduce((max, curr) => Math.max(max, curr.amount_dop || 0), 0);

      const profiles = getStoredProfiles();
      const prof = profiles.find((p) => p.id === targetPayment.profile_id);
      if (prof) {
        prof.current_bid_dop = newHighestBid;
        prof.is_verified = newHighestBid > 0;
        saveStoredProfiles(profiles);
        await firestoreSync.saveProfile(prof);
      }
    }

    if (targetPayment && targetPayment.bid_id) {
      let bids = getStoredBids();
      bids = bids.filter((b) => b.id !== targetPayment.bid_id);
      saveStoredBids(bids);
    }

    return { success: true, message: 'Puja y comprobante eliminados exitosamente de la base de datos.' };
  },

  async getUserBids(userId?: string, bidIds?: string[]): Promise<{ success: boolean; bids: any[] }> {
    try {
      const headers = await getAuthHeaders();
      const params = new URLSearchParams();
      if (userId) params.append('userId', userId);
      if (bidIds && bidIds.length > 0) params.append('bidIds', bidIds.join(','));
      const res = await fetch(getEndpointUrl(`/api/user/my-bids?${params.toString()}`), { headers });
      if (res.ok) return await res.json();
    } catch (err) {}

    const bids = getStoredBids();
    return {
      success: true,
      bids: userId ? bids.filter((b) => b.user_id === userId) : bids,
    };
  },

  async getHallOfFame(): Promise<{ success: boolean; winners: AuctionWinnerRecord[] }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl('/api/hall-of-fame'), { headers });
      if (res.ok) return await res.json();
    } catch (err) {}

    return {
      success: true,
      winners: INITIAL_HALL_OF_FAME,
    };
  },

  async triggerRoundCheck(): Promise<{ success: boolean; rotated: boolean; message: string; round: any; winner?: any }> {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(getEndpointUrl('/api/auction/check-rotation'), { method: 'POST', headers });
      if (res.ok) return await res.json();
    } catch (err) {}

    return {
      success: true,
      rotated: false,
      message: 'Ronda activa verificada',
      round: getStoredRound(),
    };
  },
};

