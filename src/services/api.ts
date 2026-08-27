import { ParticipantProfile, CategoryId, PaymentRecord, DominicanBankConfig, AuctionRoundConfig } from '../types';

export interface RankingsResponse {
  success: boolean;
  category: string;
  totalCount: number;
  highestBid: number;
  minNextBid: number;
  round: AuctionRoundConfig;
  rankings: ParticipantProfile[];
}

const API_BASE = '';

export const api = {
  // Obtener rankings públicos globales
  async getRankings(category: CategoryId = 'all'): Promise<RankingsResponse> {
    const res = await fetch(`${API_BASE}/api/rankings?category=${encodeURIComponent(category)}`, {
      headers: {
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
      },
    });
    if (!res.ok) {
      throw new Error('Error al obtener el ranking oficial');
    }
    const data = await res.json();
    return {
      success: true,
      category: data.category || category,
      totalCount: data.totalCount ?? (data.rankings?.length || 0),
      highestBid: data.highestBid ?? 0,
      minNextBid: data.minNextBid ?? 100,
      round: data.round || {
        id: 'round-1',
        title: 'Subasta de Visibilidad Semanal — Ronda Oficial #1',
        category: 'all',
        endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
        isActive: true,
        minIncrementDop: 100,
      },
      rankings: Array.isArray(data.rankings) ? data.rankings : Array.isArray(data) ? data : [],
    };
  },

  // Crear puja (Guarda comprobante en base de datos)
  async createBid(payload: any): Promise<any> {
    const res = await fetch(`${API_BASE}/api/bids/create`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Error al procesar la puja');
    }
    return data;
  },

  // Obtener pujas del usuario
  async getUserBids(userId?: string, bidIds: string[] = []): Promise<{ success: boolean; bids: any[] }> {
    const params = new URLSearchParams();
    if (userId) params.append('userId', userId);
    if (bidIds.length > 0) params.append('bidIds', bidIds.join(','));
    
    const res = await fetch(`${API_BASE}/api/user/my-bids?${params.toString()}`);
    if (!res.ok) return { success: true, bids: [] };
    return res.json();
  },

  // Configuración administrativa pública (Bancos y Rondas)
  async getAdminConfig(): Promise<{ success: boolean; banks: DominicanBankConfig[]; round: AuctionRoundConfig; dopToUsdRate: number; paypalEmail: string }> {
    const res = await fetch(`${API_BASE}/api/admin/config`);
    if (!res.ok) throw new Error('Error al cargar configuración de bancos');
    return res.json();
  },

  // Auditoría administrativa de comprobantes
  async getAdminPayments(): Promise<{ success: boolean; payments: PaymentRecord[] }> {
    const res = await fetch(`${API_BASE}/api/admin/payments`);
    if (!res.ok) throw new Error('Error al obtener pagos');
    return res.json();
  },

  async verifyPayment(id: string, notes?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/admin/payments/${id}/verify`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ admin_notes: notes }),
    });
    return res.json();
  },

  async rejectPayment(id: string, reason?: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/admin/payments/${id}/reject`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason }),
    });
    return res.json();
  },

  async deletePayment(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/admin/payments/${id}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async createBankAccount(data: any): Promise<any> {
    const res = await fetch(`${API_BASE}/api/admin/bank-accounts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async updateBankAccount(id: string, data: any): Promise<any> {
    const res = await fetch(`${API_BASE}/api/admin/bank-accounts/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async deleteBankAccount(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/api/admin/bank-accounts/${id}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  async restartAuctionRound(data: any): Promise<any> {
    const res = await fetch(`${API_BASE}/api/admin/rounds/restart`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    return res.json();
  },

  async triggerRoundCheck(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/auction/check-rotation`, {
      method: 'POST',
    });
    return res.json();
  },

  async resetRankingsToZero(): Promise<any> {
    const res = await fetch(`${API_BASE}/api/admin/reset-rankings-zero`, {
      method: 'POST',
    });
    return res.json();
  },
};
