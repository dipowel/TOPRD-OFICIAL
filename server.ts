import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { db } from './src/db/index.js';
import { users, participantProfiles, bids, bankAccounts, auctionRounds, auctionWinners } from './src/db/schema.js';
import { eq, desc, sql, and, or, inArray } from 'drizzle-orm';
import { requireAuth, requireAdmin, optionalAuth, AuthRequest } from './src/middleware/auth.js';

// Helper function to check and rotate auction round if expired
async function checkAndRotateAuctionRound(): Promise<{ rotated: boolean; currentRound: any; winner?: any }> {
  try {
    let [activeRound] = await db
      .select()
      .from(auctionRounds)
      .where(eq(auctionRounds.isActive, true))
      .limit(1);

    const now = new Date();

    // If no active round exists, create initial weekly round
    if (!activeRound) {
      const endsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days from now
      const roundId = `round-${Date.now()}`;
      [activeRound] = await db
        .insert(auctionRounds)
        .values({
          id: roundId,
          title: 'Subasta de Visibilidad Semanal — Ronda Activa',
          category: 'all',
          startsAt: now,
          endsAt: endsAt,
          isActive: true,
          minIncrementDop: 100,
        })
        .returning();
      return { rotated: false, currentRound: activeRound };
    }

    // Check if the current round has expired
    if (activeRound.endsAt && new Date(activeRound.endsAt) <= now) {
      console.log(`[Auction Rotation] Round ${activeRound.id} has ended at ${activeRound.endsAt}. Processing winner and starting new round...`);

      // 1. Find the current #1 leader from verified profiles
      const [topLeader] = await db
        .select()
        .from(participantProfiles)
        .where(sql`${participantProfiles.currentBidDop} > 0`)
        .orderBy(desc(participantProfiles.currentBidDop))
        .limit(1);

      let winnerRecord: any = null;

      if (topLeader) {
        // Record leader into the Hall of Fame (auction_winners)
        const winnerId = `winner-${activeRound.id}-${topLeader.id}`;
        [winnerRecord] = await db
          .insert(auctionWinners)
          .values({
            id: winnerId,
            roundId: activeRound.id,
            roundTitle: activeRound.title,
            category: topLeader.category || 'all',
            profileId: topLeader.id,
            profileName: topLeader.name,
            profileImageUrl: topLeader.imageUrl,
            winningBidDop: topLeader.currentBidDop,
            roundEndedAt: activeRound.endsAt,
            notes: `Ganador de la corona con ${topLeader.currentBidDop} DOP en ${activeRound.title}`,
          })
          .onConflictDoNothing()
          .returning();
      }

      // 2. Mark the expired round as inactive
      await db
        .update(auctionRounds)
        .set({ isActive: false })
        .where(eq(auctionRounds.id, activeRound.id));

      // 3. Create the next weekly round (7 days)
      const nextEndsAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
      const nextRoundNumber = Math.floor(Date.now() / (1000 * 60 * 60 * 24 * 7)) % 1000;
      const newRoundId = `round-${Date.now()}`;
      
      const [newRound] = await db
        .insert(auctionRounds)
        .values({
          id: newRoundId,
          title: `Subasta de Visibilidad Semanal — Ronda #${nextRoundNumber}`,
          category: 'all',
          startsAt: now,
          endsAt: nextEndsAt,
          isActive: true,
          minIncrementDop: 100,
        })
        .returning();

      return { rotated: true, currentRound: newRound, winner: winnerRecord };
    }

    return { rotated: false, currentRound: activeRound };
  } catch (err) {
    console.error('Error during auction round check:', err);
    return { rotated: false, currentRound: null };
  }
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));
  app.use(express.urlencoded({ extended: true, limit: '50mb' }));

  // Enable CORS for frontend deployments (including Vercel, custom domains, etc.)
  app.use((req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.header('Access-Control-Allow-Headers', 'Origin, X-Requested-With, Content-Type, Accept, Authorization');
    if (req.method === 'OPTIONS') {
      return res.sendStatus(200);
    }
    next();
  });

  // --- 0. AUTH ENDPOINTS ---
  // GET /api/auth/me: Validates token and returns user status from PostgreSQL
  app.get('/api/auth/me', requireAuth, async (req: AuthRequest, res) => {
    res.json({
      success: true,
      user: req.dbUser,
      firebaseUser: req.user,
    });
  });

  // --- 1. RANKINGS & PROFILES (From PostgreSQL) ---
  // Pure public endpoint GET /api/participants: Returns all participants with active approved rankings (> 0 DOP)
  app.get('/api/participants', async (req, res) => {
    try {
      const category = (req.query.category as string) || 'all';

      const rawProfiles = category && category !== 'all'
        ? await db
            .select()
            .from(participantProfiles)
            .where(and(eq(participantProfiles.category, category), sql`${participantProfiles.currentBidDop} > 0`))
            .orderBy(desc(participantProfiles.currentBidDop), desc(participantProfiles.createdAt))
        : await db
            .select()
            .from(participantProfiles)
            .where(sql`${participantProfiles.currentBidDop} > 0`)
            .orderBy(desc(participantProfiles.currentBidDop), desc(participantProfiles.createdAt));

      const ranked = rawProfiles.map((p, idx) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        category: p.category,
        description: p.description,
        image_url: p.imageUrl,
        whatsapp: p.whatsapp,
        instagram: p.instagram,
        website: p.website,
        location: p.location || 'Santo Domingo',
        rating: Number(p.rating) || 5.0,
        reviews_count: p.reviewsCount || 0,
        is_verified: p.isVerified,
        current_bid_dop: p.currentBidDop || 0,
        user_id: p.userId,
        created_at: p.createdAt ? p.createdAt.toISOString() : new Date().toISOString(),
        position: idx + 1,
      }));

      res.json({
        success: true,
        category,
        totalCount: ranked.length,
        participants: ranked,
        rankings: ranked,
      });
    } catch (err: any) {
      console.error('Error fetching participants from PostgreSQL:', err);
      res.status(500).json({ success: false, error: 'Error al consultar participantes' });
    }
  });

  app.get('/api/rankings', async (req, res) => {
    try {
      const category = (req.query.category as string) || 'all';

      const rawProfiles = category && category !== 'all'
        ? await db
            .select()
            .from(participantProfiles)
            .where(and(eq(participantProfiles.category, category), sql`${participantProfiles.currentBidDop} > 0`))
            .orderBy(desc(participantProfiles.currentBidDop), desc(participantProfiles.createdAt))
        : await db
            .select()
            .from(participantProfiles)
            .where(sql`${participantProfiles.currentBidDop} > 0`)
            .orderBy(desc(participantProfiles.currentBidDop), desc(participantProfiles.createdAt));

      const ranked = rawProfiles.map((p, idx) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        category: p.category,
        description: p.description,
        image_url: p.imageUrl,
        whatsapp: p.whatsapp,
        instagram: p.instagram,
        website: p.website,
        location: p.location || 'Santo Domingo',
        rating: Number(p.rating) || 5.0,
        reviews_count: p.reviewsCount || 0,
        is_verified: p.isVerified,
        current_bid_dop: p.currentBidDop || 0,
        user_id: p.userId,
        created_at: p.createdAt ? p.createdAt.toISOString() : new Date().toISOString(),
        position: idx + 1,
      }));

      // Get highest bid
      const highestBid = ranked.length > 0 ? (ranked[0].current_bid_dop || 0) : 0;
      const minNextBid = highestBid > 0 ? highestBid + 100 : 100;

      // Auto-check and rotate auction round if expired
      const { currentRound: activeRound } = await checkAndRotateAuctionRound();

      res.json({
        success: true,
        category,
        totalCount: ranked.length,
        highestBid,
        minNextBid,
        round: activeRound ? {
          roundId: activeRound.id,
          title: activeRound.title,
          category: activeRound.category,
          endsAt: activeRound.endsAt ? activeRound.endsAt.toISOString() : new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
          isActive: activeRound.isActive,
          minIncrementDop: activeRound.minIncrementDop || 100,
        } : {
          roundId: 'round-1',
          title: 'Subasta de Visibilidad Semanal — Ronda #1',
          category: 'all',
          endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
          isActive: true,
          minIncrementDop: 100,
        },
        rankings: ranked,
      });
    } catch (err: any) {
      console.error('Error fetching rankings from PostgreSQL:', err);
      res.status(500).json({ success: false, error: 'Error al consultar la base de datos de subastas' });
    }
  });

  // GET /api/profiles/:idOrSlug
  app.get('/api/profiles/:idOrSlug', async (req, res) => {
    try {
      const { idOrSlug } = req.params;
      const [profile] = await db
        .select()
        .from(participantProfiles)
        .where(sql`${participantProfiles.id} = ${idOrSlug} OR ${participantProfiles.slug} = ${idOrSlug}`)
        .limit(1);

      if (!profile) {
        return res.status(404).json({ success: false, error: 'Perfil no encontrado' });
      }

      const history = await db
        .select()
        .from(bids)
        .where(eq(bids.profileId, profile.id))
        .orderBy(desc(bids.createdAt));

      res.json({
        success: true,
        profile: {
          id: profile.id,
          name: profile.name,
          slug: profile.slug,
          category: profile.category,
          description: profile.description,
          image_url: profile.imageUrl,
          whatsapp: profile.whatsapp,
          instagram: profile.instagram,
          website: profile.website,
          location: profile.location,
          rating: Number(profile.rating) || 5.0,
          reviews_count: profile.reviewsCount || 0,
          is_verified: profile.isVerified,
          current_bid_dop: profile.currentBidDop,
          user_id: profile.userId,
          created_at: profile.createdAt,
        },
        bidsHistory: history,
      });
    } catch (err: any) {
      console.error('Error fetching profile:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/bids/create: Create Bid in Cloud SQL database
  app.post('/api/bids/create', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const {
        profile_id,
        name,
        category,
        description,
        image_url,
        whatsapp,
        instagram,
        website,
        location,
        amount_dop,
        message,
        payment_method, // 'bank_transfer' | 'card' | 'paypal'
        bank_name,
        reference_number,
        receipt_url,
        receipt_file_name,
        user_id = req.user?.uid || req.user?.email || 'anon',
      } = req.body;

      const bidAmount = Number(amount_dop);
      if (isNaN(bidAmount) || bidAmount < 100) {
        return res.status(400).json({ success: false, error: 'El monto mínimo de puja es RD$100 DOP' });
      }

      let profileId = profile_id;
      let targetProfile: any = null;

      if (profileId) {
        const [existing] = await db
          .select()
          .from(participantProfiles)
          .where(eq(participantProfiles.id, profileId))
          .limit(1);
        targetProfile = existing;
      }

      if (!targetProfile) {
        if (!name || !category) {
          return res.status(400).json({ success: false, error: 'Debe indicar el nombre y la categoría del perfil' });
        }

        profileId = `prof-${Date.now()}`;
        const baseSlug = name
          .toLowerCase()
          .trim()
          .replace(/[^\w\s-]/g, '')
          .replace(/[\s_-]+/g, '-') || `perfil-${Date.now()}`;

        // Check if a profile with the same base slug already exists to prevent UNIQUE constraint error
        const [existingBySlug] = await db
          .select()
          .from(participantProfiles)
          .where(eq(participantProfiles.slug, baseSlug))
          .limit(1);

        if (existingBySlug) {
          // If the profile with this exact slug already exists, use it instead of failing
          targetProfile = existingBySlug;
          profileId = existingBySlug.id;
        } else {
          // Generate unique slug with timestamp fallback if necessary
          const uniqueSlug = baseSlug;

          const [created] = await db
            .insert(participantProfiles)
            .values({
              id: profileId,
              name: name.trim(),
              slug: uniqueSlug,
              category,
              description: description || message || 'Participante en TopRD.do',
              imageUrl: image_url || 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=400&auto=format&fit=crop&q=80',
              whatsapp: whatsapp || null,
              instagram: instagram || null,
              website: website || null,
              location: location || 'Santo Domingo',
              rating: '5.00',
              reviewsCount: 1,
              isVerified: false,
              currentBidDop: 0,
              userId: user_id,
            })
            .returning();
          targetProfile = created;
        }
      } else {
        await db
          .update(participantProfiles)
          .set({
            description: description || targetProfile.description,
            imageUrl: image_url || targetProfile.imageUrl,
            whatsapp: whatsapp || targetProfile.whatsapp,
            instagram: instagram || targetProfile.instagram,
            website: website || targetProfile.website,
          })
          .where(eq(participantProfiles.id, targetProfile.id));
      }

      // All bids require Superadmin manual verification and bank proof audit
      const bidStatus = 'pending';
      const bidId = `bid-${Date.now()}-${Math.floor(Math.random() * 1000)}`;

      const [newBid] = await db
        .insert(bids)
        .values({
          id: bidId,
          profileId: targetProfile.id,
          userId: user_id,
          amountDop: bidAmount,
          category: targetProfile.category,
          status: bidStatus,
          paymentMethod: payment_method || 'bank_transfer',
          bankName: bank_name || (payment_method === 'paypal' ? 'PayPal Gateway' : 'Banco Dominicano'),
          transactionReference: reference_number || req.body.paypal_order_id || 'PENDIENTE_AUDITORIA',
          proofFileUrl: receipt_url || '',
          notes: message || 'Comprobante bancario recibido. Pendiente de verificación por el Administrador.',
          verifiedAt: null,
          verifiedBy: null,
        })
        .returning();

      // STRICT POLICY: Do NOT update currentBidDop until Superadmin approves in Admin Panel
      res.json({
        success: true,
        message: 'Comprobante recibido con éxito. Tu puja ha sido registrada en estado PENDIENTE y será verificada por el Superadmin desde el panel de control antes de publicarse en el ranking.',
        bid: newBid,
        profile: targetProfile,
        isInstant: false,
        status: bidStatus,
      });
    } catch (err: any) {
      console.error('Error creating bid in Cloud SQL:', err);
      res.status(500).json({ success: false, error: err.message || 'Error al procesar puja' });
    }
  });

  // POST /api/admin/reset-rankings-zero: Admin deletes demo posts and resets bids/profiles to 0 DOP
  app.post('/api/admin/reset-rankings-zero', requireAdmin, async (req: AuthRequest, res) => {
    try {
      // 1. Delete all bids
      await db.delete(bids);

      // 2. Delete all participant profiles
      await db.delete(participantProfiles);

      // 3. Delete past demo winners
      await db.delete(auctionWinners);

      // 4. Deactivate and reset auction round to clean Ronda #1
      await db.update(auctionRounds).set({ isActive: false });
      const newRoundId = `round-1-${Date.now()}`;
      await db.insert(auctionRounds).values({
        id: newRoundId,
        title: 'Subasta de Visibilidad Semanal — Ronda Oficial #1',
        category: 'all',
        startsAt: new Date(),
        endsAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        isActive: true,
        minIncrementDop: 25,
      });

      // Clear cookies from response
      res.clearCookie('session');
      res.clearCookie('token');
      res.clearCookie('toprd_user');

      res.json({
        success: true,
        message: 'Todas las publicaciones, pujas y datos de prueba han sido eliminados de la base de datos. El sistema y la Ronda #1 inician 100% limpios desde 0.',
      });
    } catch (err: any) {
      console.error('Error resetting to zero:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- 2. ADMIN ENDPOINTS (Protected with requireAdmin) ---
  // GET /api/admin/payments: List all bids/payments from Cloud SQL
  app.get('/api/admin/payments', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const allBids = await db
        .select({
          id: bids.id,
          bid_id: bids.id,
          profile_id: bids.profileId,
          user_id: bids.userId,
          amount_dop: bids.amountDop,
          category: bids.category,
          status: bids.status,
          method: bids.paymentMethod,
          bank_name: bids.bankName,
          reference_number: bids.transactionReference,
          receipt_url: bids.proofFileUrl,
          notes: bids.notes,
          created_at: bids.createdAt,
          verified_at: bids.verifiedAt,
          verified_by: bids.verifiedBy,
          profile_name: participantProfiles.name,
          profile_category: participantProfiles.category,
          profile_image: participantProfiles.imageUrl,
        })
        .from(bids)
        .leftJoin(participantProfiles, eq(bids.profileId, participantProfiles.id))
        .orderBy(desc(bids.createdAt));

      res.json({
        success: true,
        payments: allBids,
      });
    } catch (err: any) {
      console.error('Error fetching payments:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/payments/:id/verify: Admin verifies transfer and updates profile ranking
  app.post('/api/admin/payments/:id/verify', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { admin_notes } = req.body;

      const [bidRecord] = await db
        .select()
        .from(bids)
        .where(eq(bids.id, id))
        .limit(1);

      if (!bidRecord) {
        return res.status(404).json({ success: false, error: 'Puja o pago no encontrado' });
      }

      await db
        .update(bids)
        .set({
          status: 'verified',
          verifiedAt: new Date(),
          verifiedBy: req.user?.email || 'admin',
          notes: admin_notes || 'Verificado por el administrador',
        })
        .where(eq(bids.id, id));

      // Update the profile's active bid in PostgreSQL
      await db
        .update(participantProfiles)
        .set({
          currentBidDop: bidRecord.amountDop,
          isVerified: true,
        })
        .where(eq(participantProfiles.id, bidRecord.profileId));

      res.json({
        success: true,
        message: `Pago verificado correctamente. ¡El perfil fue promovido en el ranking oficial!`,
      });
    } catch (err: any) {
      console.error('Error verifying payment:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/payments/:id/reject: Admin rejects invalid transfer
  app.post('/api/admin/payments/:id/reject', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const { reason } = req.body;

      await db
        .update(bids)
        .set({
          status: 'rejected',
          notes: reason || 'Transferencia no recibida o comprobante inválido',
        })
        .where(eq(bids.id, id));

      res.json({
        success: true,
        message: 'Pago marcado como rechazado.',
      });
    } catch (err: any) {
      console.error('Error rejecting payment:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/admin/payments/:id: Admin deletes any bid/subasta directly
  app.delete('/api/admin/payments/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;

      const [targetBid] = await db
        .select()
        .from(bids)
        .where(eq(bids.id, id))
        .limit(1);

      if (!targetBid) {
        return res.status(404).json({ success: false, error: 'La puja no existe o ya fue eliminada' });
      }

      const profileId = targetBid.profileId;
      const wasVerified = targetBid.status === 'verified';

      // Delete the bid record
      await db.delete(bids).where(eq(bids.id, id));

      // If it was verified, recalculate the participant profile's highest remaining verified bid
      if (wasVerified && profileId) {
        const [highestRemaining] = await db
          .select()
          .from(bids)
          .where(and(eq(bids.profileId, profileId), eq(bids.status, 'verified')))
          .orderBy(desc(bids.amountDop))
          .limit(1);

        const newAmount = highestRemaining ? highestRemaining.amountDop : 0;
        await db
          .update(participantProfiles)
          .set({
            currentBidDop: newAmount,
          })
          .where(eq(participantProfiles.id, profileId));
      }

      res.json({
        success: true,
        message: 'Puja eliminada exitosamente del sistema.',
      });
    } catch (err: any) {
      console.error('Error deleting payment:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET & POST /api/admin/config: Bank accounts & rounds
  app.get('/api/admin/config', async (req, res) => {
    try {
      let banks = await db.select().from(bankAccounts).where(eq(bankAccounts.isActive, true));

      // Seed default Dominican bank accounts if empty
      if (banks.length === 0) {
        const defaultBanks = [
          {
            id: 'banreservas',
            name: 'Banco de Reservas (Banreservas)',
            shortName: 'Banreservas',
            accountNumber: '960-123456-7',
            accountType: 'Corriente DOP',
            beneficiaryName: 'TopRD Media & Subastas SRL',
            rncOrCedula: '1-32-45678-9',
            currency: 'DOP',
            instructions: 'Transferencias al instante vía ACH o Pagos al Instante BCRD (aprobación automática)',
            color: 'emerald',
            isActive: true,
          },
          {
            id: 'banco-popular',
            name: 'Banco Popular Dominicano',
            shortName: 'Popular',
            accountNumber: '792-893452-1',
            accountType: 'Corriente DOP',
            beneficiaryName: 'TopRD Media & Subastas SRL',
            rncOrCedula: '1-32-45678-9',
            currency: 'DOP',
            instructions: 'Acepta transferencias directas entre cuentas del Banco Popular y App Móvil',
            color: 'blue',
            isActive: true,
          },
          {
            id: 'bhd',
            name: 'Banco BHD',
            shortName: 'BHD',
            accountNumber: '105-456789-0',
            accountType: 'Ahorros DOP',
            beneficiaryName: 'TopRD Media & Subastas SRL',
            rncOrCedula: '1-32-45678-9',
            currency: 'DOP',
            instructions: 'Acepta transferencias BHD móvil y depósitos en cajeros automáticos 24/7',
            color: 'green',
            isActive: true,
          },
          {
            id: 'qik',
            name: 'Qik Banco Digital Dominicano',
            shortName: 'Qik Digital',
            accountNumber: '801-654321-9',
            accountType: 'Digital DOP',
            beneficiaryName: 'TopRD Media & Subastas SRL',
            rncOrCedula: '1-32-45678-9',
            currency: 'DOP',
            instructions: 'Transferencias gratuitas inmediatas desde cualquier banco dominicano',
            color: 'purple',
            isActive: true,
          },
        ];

        for (const b of defaultBanks) {
          await db.insert(bankAccounts).values(b).onConflictDoNothing();
        }
        banks = await db.select().from(bankAccounts).where(eq(bankAccounts.isActive, true));
      }

      const [round] = await db.select().from(auctionRounds).where(eq(auctionRounds.isActive, true)).limit(1);

      res.json({
        success: true,
        banks: banks.map(b => ({
          id: b.id,
          name: b.name,
          shortName: b.shortName,
          accountNumber: b.accountNumber,
          accountType: b.accountType,
          rnc: b.rncOrCedula,
          accountHolder: b.beneficiaryName,
          instructions: b.instructions || '',
          badge: b.shortName,
          isActive: b.isActive,
        })),
        round: round ? {
          roundId: round.id,
          title: round.title,
          category: round.category,
          endsAt: round.endsAt.toISOString(),
          isActive: round.isActive,
          minIncrementDop: round.minIncrementDop,
        } : {
          roundId: 'round-1',
          title: 'Subasta de Visibilidad Semanal — Ronda Oficial #1',
          category: 'all',
          endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7).toISOString(),
          isActive: true,
          minIncrementDop: 100,
        },
        dopToUsdRate: 60.5,
        paypalEmail: 'dipoweldiego@gmail.com',
      });
    } catch (err: any) {
      console.error('Error fetching admin config:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/bank-accounts: Create a new Dominican bank account
  app.post('/api/admin/bank-accounts', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const {
        name,
        shortName,
        accountNumber,
        accountType = 'Corriente DOP',
        beneficiaryName,
        rncOrCedula,
        instructions = '',
        color = 'emerald',
      } = req.body;

      if (!name || !accountNumber || !beneficiaryName || !rncOrCedula) {
        return res.status(400).json({
          success: false,
          error: 'Debe completar el nombre del banco, número de cuenta, titular y RNC/Cédula.',
        });
      }

      const id = `bank-${Date.now()}`;
      const [newBank] = await db
        .insert(bankAccounts)
        .values({
          id,
          name,
          shortName: shortName || name,
          accountNumber,
          accountType,
          beneficiaryName,
          rncOrCedula,
          instructions,
          color,
          isActive: true,
        })
        .returning();

      res.json({
        success: true,
        message: 'Cuenta bancaria agregada exitosamente.',
        bank: newBank,
      });
    } catch (err: any) {
      console.error('Error creating bank account:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // PUT /api/admin/bank-accounts/:id: Update bank account details
  app.put('/api/admin/bank-accounts/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      const {
        name,
        shortName,
        accountNumber,
        accountType,
        beneficiaryName,
        rncOrCedula,
        instructions,
        isActive,
      } = req.body;

      const [updated] = await db
        .update(bankAccounts)
        .set({
          ...(name && { name }),
          ...(shortName && { shortName }),
          ...(accountNumber && { accountNumber }),
          ...(accountType && { accountType }),
          ...(beneficiaryName && { beneficiaryName }),
          ...(rncOrCedula && { rncOrCedula }),
          ...(instructions !== undefined && { instructions }),
          ...(isActive !== undefined && { isActive }),
        })
        .where(eq(bankAccounts.id, id))
        .returning();

      if (!updated) {
        return res.status(404).json({ success: false, error: 'Cuenta bancaria no encontrada' });
      }

      res.json({
        success: true,
        message: `Cuenta bancaria de ${updated.name} actualizada correctamente.`,
        bank: updated,
      });
    } catch (err: any) {
      console.error('Error updating bank account:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // DELETE /api/admin/bank-accounts/:id: Deactivate or remove bank account
  app.delete('/api/admin/bank-accounts/:id', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const { id } = req.params;
      await db
        .update(bankAccounts)
        .set({ isActive: false })
        .where(eq(bankAccounts.id, id));

      res.json({
        success: true,
        message: 'Cuenta bancaria desactivada exitosamente.',
      });
    } catch (err: any) {
      console.error('Error deleting bank account:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/rounds/restart: Restart round starting from #1 with clean rankings
  app.post('/api/admin/rounds/restart', requireAdmin, async (req: AuthRequest, res) => {
    try {
      const {
        roundNumber = 1,
        title,
        durationDays = 7,
        resetRankings = true,
      } = req.body;

      const now = new Date();
      const endsAt = new Date(Date.now() + Number(durationDays) * 24 * 60 * 60 * 1000);

      // 1. Find previous active round & record current #1 winner in Hall of Fame
      const [previousActiveRound] = await db
        .select()
        .from(auctionRounds)
        .where(eq(auctionRounds.isActive, true))
        .limit(1);

      let winnerRecord: any = null;

      if (previousActiveRound) {
        const [topLeader] = await db
          .select()
          .from(participantProfiles)
          .where(sql`${participantProfiles.currentBidDop} > 0`)
          .orderBy(desc(participantProfiles.currentBidDop))
          .limit(1);

        if (topLeader) {
          const winnerId = `winner-${previousActiveRound.id}-${topLeader.id}-${Date.now()}`;
          [winnerRecord] = await db
            .insert(auctionWinners)
            .values({
              id: winnerId,
              roundId: previousActiveRound.id,
              roundTitle: previousActiveRound.title,
              category: topLeader.category || 'all',
              profileId: topLeader.id,
              profileName: topLeader.name,
              profileImageUrl: topLeader.imageUrl,
              winningBidDop: topLeader.currentBidDop,
              roundEndedAt: now,
              notes: `Ganador de la corona con RD$${topLeader.currentBidDop.toLocaleString('es-DO')} DOP antes de reiniciar ronda`,
            })
            .onConflictDoNothing()
            .returning();
        }

        // Deactivate past rounds
        await db
          .update(auctionRounds)
          .set({ isActive: false })
          .where(eq(auctionRounds.isActive, true));
      }

      // 2. Create the brand new round #1 (or custom round number)
      const newRoundTitle = title || `Subasta de Visibilidad Semanal — Ronda Oficial #${roundNumber}`;
      const newRoundId = `round-${roundNumber}-${Date.now()}`;

      const [newRound] = await db
        .insert(auctionRounds)
        .values({
          id: newRoundId,
          title: newRoundTitle,
          category: 'all',
          startsAt: now,
          endsAt: endsAt,
          isActive: true,
          minIncrementDop: 100,
        })
        .returning();

      // 3. If resetRankings is requested: Reset all participant bids to baseline (1,000 DOP or 0)
      if (resetRankings) {
        // Reset base bids so the competition begins completely fresh from #1
        await db
          .update(participantProfiles)
          .set({
            currentBidDop: 1000,
            isVerified: true,
          });
      }

      res.json({
        success: true,
        message: `¡Ronda reiniciada con éxito! Comenzando desde la ${newRoundTitle}. Las posiciones inician desde el puesto #1.`,
        round: newRound,
        winner: winnerRecord,
      });
    } catch (err: any) {
      console.error('Error restarting round:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/user/my-bids
  app.get('/api/user/my-bids', optionalAuth, async (req: AuthRequest, res) => {
    try {
      const authUid = req.user?.uid;
      const authEmail = req.user?.email;
      const queryUserId = req.query.userId as string | undefined;
      const bidIdsParam = req.query.bidIds as string | undefined;

      const bidIdsList = bidIdsParam ? bidIdsParam.split(',').map(s => s.trim()).filter(Boolean) : [];

      const userConditions: any[] = [];
      if (authUid) userConditions.push(eq(bids.userId, authUid));
      if (authEmail) userConditions.push(eq(bids.userId, authEmail));
      if (queryUserId && queryUserId !== 'user-current' && queryUserId !== 'anon') {
        userConditions.push(eq(bids.userId, queryUserId));
      }
      if (bidIdsList.length > 0) {
        userConditions.push(inArray(bids.id, bidIdsList));
      }

      // If user is completely anonymous / has no identity & no bid IDs passed, return empty list
      if (userConditions.length === 0) {
        return res.json({
          success: true,
          bids: [],
        });
      }

      const userBids = await db
        .select({
          id: bids.id,
          profile_id: bids.profileId,
          user_id: bids.userId,
          amount_dop: bids.amountDop,
          category: bids.category,
          status: bids.status,
          message: bids.notes,
          payment_method: bids.paymentMethod,
          bank_name: bids.bankName,
          reference_number: bids.transactionReference,
          receipt_url: bids.proofFileUrl,
          created_at: bids.createdAt,
          profile_name: participantProfiles.name,
          profile_image: participantProfiles.imageUrl,
          profile_slug: participantProfiles.slug,
        })
        .from(bids)
        .leftJoin(participantProfiles, eq(bids.profileId, participantProfiles.id))
        .where(or(...userConditions))
        .orderBy(desc(bids.createdAt));

      res.json({
        success: true,
        bids: userBids.map(b => ({
          ...b,
          payment_status: b.status === 'verified' ? 'verified' : b.status === 'rejected' ? 'rejected' : 'submitted',
        })),
      });
    } catch (err: any) {
      console.error('Error fetching my bids:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/admin/seed: Run seed script to reset / populate initial bids
  app.post('/api/admin/seed', async (req, res) => {
    try {
      const { runSeed } = await import('./scripts/seed.js');
      await runSeed();
      res.json({ success: true, message: 'Base de datos poblada con 4 pujas iniciales en Todo RD.' });
    } catch (err: any) {
      console.error('Error running seed:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // GET /api/hall-of-fame: Returns past winners from Cloud SQL
  app.get('/api/hall-of-fame', async (req, res) => {
    try {
      const winners = await db
        .select({
          id: auctionWinners.id,
          round_id: auctionWinners.roundId,
          round_title: auctionWinners.roundTitle,
          category: auctionWinners.category,
          profile_id: auctionWinners.profileId,
          profile_name: auctionWinners.profileName,
          profile_image_url: auctionWinners.profileImageUrl,
          winning_bid_dop: auctionWinners.winningBidDop,
          round_ended_at: auctionWinners.roundEndedAt,
          notes: auctionWinners.notes,
          created_at: auctionWinners.createdAt,
        })
        .from(auctionWinners)
        .orderBy(desc(auctionWinners.roundEndedAt));

      res.json({
        success: true,
        winners,
      });
    } catch (err: any) {
      console.error('Error fetching hall of fame:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // POST /api/auction/check-rotation: Manually or programmatically check auction rotation
  app.post('/api/auction/check-rotation', async (req, res) => {
    try {
      const result = await checkAndRotateAuctionRound();
      res.json({
        success: true,
        rotated: result.rotated,
        message: result.rotated ? 'Ronda rotada con éxito y ganador registrado en el Salón de la Fama.' : 'Ronda actual aún se encuentra vigente.',
        round: result.currentRound,
        winner: result.winner,
      });
    } catch (err: any) {
      console.error('Error in check-rotation:', err);
      res.status(500).json({ success: false, error: err.message });
    }
  });

  // --- Dynamic Open Graph (OG) HTML generator helper ---
  const generateDynamicOgHtml = (templateHtml: string, ogData: { title: string; description: string; imageUrl: string; url: string }) => {
    let result = templateHtml;
    // Replace or inject title
    result = result.replace(/<title>.*?<\/title>/gi, `<title>${ogData.title}</title>`);
    
    // Replace og meta tags
    result = result.replace(/<meta property="og:title" content=".*?" \/>/gi, `<meta property="og:title" content="${ogData.title}" />`);
    result = result.replace(/<meta property="og:description" content=".*?" \/>/gi, `<meta property="og:description" content="${ogData.description}" />`);
    
    // Ensure og:image & og:url exist
    if (result.includes('<meta property="og:image"')) {
      result = result.replace(/<meta property="og:image" content=".*?" \/>/gi, `<meta property="og:image" content="${ogData.imageUrl}" />`);
    } else {
      result = result.replace('</head>', `  <meta property="og:image" content="${ogData.imageUrl}" />\n    <meta property="og:image:width" content="1200" />\n    <meta property="og:image:height" content="630" />\n    <meta property="og:url" content="${ogData.url}" />\n    <meta name="twitter:card" content="summary_large_image" />\n    <meta name="twitter:title" content="${ogData.title}" />\n    <meta name="twitter:description" content="${ogData.description}" />\n    <meta name="twitter:image" content="${ogData.imageUrl}" />\n  </head>`);
    }

    return result;
  };

  // Profile Open Graph Page Route: /perfil/:idOrSlug
  app.get(['/perfil/:idOrSlug', '/p/:idOrSlug'], async (req, res, next) => {
    try {
      const { idOrSlug } = req.params;
      const [profile] = await db
        .select()
        .from(participantProfiles)
        .where(sql`${participantProfiles.id} = ${idOrSlug} OR ${participantProfiles.slug} = ${idOrSlug}`)
        .limit(1);

      if (!profile) return next();

      // Find position in category
      const rankedProfiles = await db
        .select()
        .from(participantProfiles)
        .where(sql`${participantProfiles.category} = ${profile.category} AND ${participantProfiles.currentBidDop} > 0`)
        .orderBy(desc(participantProfiles.currentBidDop));

      const rankIndex = rankedProfiles.findIndex(p => p.id === profile.id);
      const rankNumber = rankIndex >= 0 ? rankIndex + 1 : 1;

      const title = `Puesto #${rankNumber}: ${profile.name} en TopRD.do 🇩🇴`;
      const description = `¡${profile.name} ocupa la posición #${rankNumber} en ${profile.category.toUpperCase()} con una puja activa de RD$${profile.currentBidDop.toLocaleString('es-DO')} DOP! Entra a apoyarlo o destronarlo.`;
      const imageUrl = profile.imageUrl || 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=800&auto=format&fit=crop&q=80';
      const fullUrl = `https://toprd.do/perfil/${profile.slug || profile.id}`;

      let indexHtml = '';
      if (process.env.NODE_ENV !== 'production') {
        indexHtml = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf-8');
      } else {
        indexHtml = fs.readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf-8');
      }

      const ogHtml = generateDynamicOgHtml(indexHtml, {
        title,
        description,
        imageUrl,
        url: fullUrl,
      });

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(ogHtml);
    } catch (err) {
      console.error('Error generating profile OG tags:', err);
      next();
    }
  });

  // Terms Route (/terminos): Server metadata
  app.get('/terminos', async (req, res, next) => {
    try {
      const title = 'Términos, Reglas y Descargo de Responsabilidad — TopRD.do 🇩🇴';
      const description = 'Reglas oficiales de la subasta de visibilidad dominicana: pujas no reembolsables, políticas de contenido permitido y moderación estricta.';
      const imageUrl = 'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?w=800&auto=format&fit=crop&q=80';
      
      let indexHtml = '';
      if (process.env.NODE_ENV !== 'production') {
        indexHtml = fs.readFileSync(path.join(process.cwd(), 'index.html'), 'utf-8');
      } else {
        indexHtml = fs.readFileSync(path.join(process.cwd(), 'dist', 'index.html'), 'utf-8');
      }

      const ogHtml = generateDynamicOgHtml(indexHtml, {
        title,
        description,
        imageUrl,
        url: 'https://toprd.do/terminos',
      });

      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      return res.send(ogHtml);
    } catch (err) {
      next();
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`TopRD.do Server running with Cloud SQL PostgreSQL on http://0.0.0.0:${PORT}`);
  });
}

startServer();
