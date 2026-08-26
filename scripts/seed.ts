import { db } from '../src/db/index.js';
import { participantProfiles, bids, bankAccounts, auctionRounds, users } from '../src/db/schema.js';
import { eq } from 'drizzle-orm';

export async function runSeed() {
  console.log('🌱 Starting Seed process for TopRD.do Cloud SQL PostgreSQL database...');

  // 1. Seed Dominican Bank Accounts
  console.log('🏦 Seeding official Dominican bank accounts...');
  const banksData = [
    {
      id: 'banreservas',
      name: 'Banco de Reservas (Banreservas)',
      shortName: 'Banreservas',
      accountNumber: '960-123456-7',
      accountType: 'Corriente',
      beneficiaryName: 'TopRD Media & Subastas SRL',
      rncOrCedula: '1-32-45678-9',
      currency: 'DOP',
      instructions: 'Enviar comprobante con número de referencia visible y RNC.',
      color: 'emerald',
      isActive: true,
    },
    {
      id: 'popular',
      name: 'Banco Popular Dominicano',
      shortName: 'Banco Popular',
      accountNumber: '782-987654-3',
      accountType: 'Corriente',
      beneficiaryName: 'TopRD Media & Subastas SRL',
      rncOrCedula: '1-32-45678-9',
      currency: 'DOP',
      instructions: 'Transferencia ACH o directa por App Popular.',
      color: 'blue',
      isActive: true,
    },
    {
      id: 'bhd',
      name: 'Banco BHD',
      shortName: 'Banco BHD',
      accountNumber: '105-456789-0',
      accountType: 'Ahorros',
      beneficiaryName: 'TopRD Media & Subastas SRL',
      rncOrCedula: '1-32-45678-9',
      currency: 'DOP',
      instructions: 'Transferencias vía PIN BHD o Banca Móvil.',
      color: 'green',
      isActive: true,
    },
    {
      id: 'qik',
      name: 'Qik Banco Digital Dominicano',
      shortName: 'Qik Banco Digital',
      accountNumber: '801-654321-9',
      accountType: 'Digital DOP',
      beneficiaryName: 'TopRD Media & Subastas SRL',
      rncOrCedula: '1-32-45678-9',
      currency: 'DOP',
      instructions: 'Transferencias instantáneas entre cuentas Qik / ACH.',
      color: 'purple',
      isActive: true,
    },
  ];

  for (const b of banksData) {
    await db
      .insert(bankAccounts)
      .values(b)
      .onConflictDoUpdate({
        target: bankAccounts.id,
        set: b,
      });
  }

  // 2. Seed Auction Round
  console.log('⏱️ Seeding active auction round...');
  const roundData = {
    id: 'round-w34',
    title: 'Subasta de Visibilidad Semanal — Ronda Oficial #34',
    category: 'all',
    startsAt: new Date(),
    endsAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 3), // 3 days from now
    isActive: true,
    minIncrementDop: 100,
  };
  await db
    .insert(auctionRounds)
    .values(roundData)
    .onConflictDoUpdate({
      target: auctionRounds.id,
      set: roundData,
    });

  // 3. Seed Superadmin User
  console.log('👑 Seeding superadmin user...');
  const adminEmail = 'dipowelsantana15@gmail.com';
  const [existingAdmin] = await db
    .select()
    .from(users)
    .where(eq(users.email, adminEmail));

  if (!existingAdmin) {
    await db.insert(users).values({
      uid: 'superadmin-dipowel',
      email: adminEmail,
      displayName: 'Dipowel Santana',
      role: 'superadmin',
    });
  } else {
    await db.update(users).set({ role: 'superadmin' }).where(eq(users.email, adminEmail));
  }

  // 4. Seed 4 initial participant profiles & bids for 'Todo RD'
  console.log('🏆 Seeding 4 initial participant profiles and bids for Todo RD ranking...');
  const initialParticipants = [
    {
      profile: {
        id: 'prof-1',
        name: 'Pica Pollo Express RD',
        slug: 'pica-pollo-express-rd',
        category: 'comida',
        description: 'El auténtico sabor del pollo frito dominicano con tostones crocantes y sazón criollo.',
        imageUrl: 'https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?w=600&auto=format&fit=crop&q=80',
        whatsapp: '18095550101',
        instagram: 'picapolloexpressrd',
        website: 'https://picapolloexpress.do',
        location: 'Av. 27 de Febrero, Santo Domingo',
        rating: '4.95',
        reviewsCount: 2340,
        isVerified: true,
        currentBidDop: 5500,
        userId: 'user-demo-1',
      },
      bid: {
        id: 'bid-seed-1',
        profileId: 'prof-1',
        userId: 'user-demo-1',
        amountDop: 5500,
        category: 'all',
        status: 'verified',
        paymentMethod: 'bank_transfer',
        bankName: 'Banreservas',
        transactionReference: 'TRF-BR-994821',
        proofFileUrl: 'https://images.unsplash.com/photo-1554224155-8d04cb21cd6c?w=600&auto=format&fit=crop&q=80',
        notes: 'Comprobante Banreservas validado por el administrador.',
        verifiedAt: new Date(Date.now() - 1000 * 60 * 60 * 2),
        verifiedBy: 'dipowelsantana15@gmail.com',
      },
    },
    {
      profile: {
        id: 'prof-2',
        name: 'Wendy\'s República Dominicana',
        slug: 'wendys-republica-dominicana',
        category: 'comida',
        description: 'Carne fresca nunca congelada, papas con sal de mar y el mejor Baconator del país.',
        imageUrl: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=600&auto=format&fit=crop&q=80',
        whatsapp: '18095550102',
        instagram: 'wendysrd',
        website: 'https://wendys.com.do',
        location: 'Piantini, Santo Domingo',
        rating: '4.70',
        reviewsCount: 1890,
        isVerified: true,
        currentBidDop: 3800,
        userId: 'user-demo-2',
      },
      bid: {
        id: 'bid-seed-2',
        profileId: 'prof-2',
        userId: 'user-demo-2',
        amountDop: 3800,
        category: 'all',
        status: 'verified',
        paymentMethod: 'bank_transfer',
        bankName: 'Banco Popular',
        transactionReference: 'POP-ACH-772109',
        proofFileUrl: 'https://images.unsplash.com/photo-1554224154-26032ffc0d07?w=600&auto=format&fit=crop&q=80',
        notes: 'Transferencia ACH Banco Popular verificada.',
        verifiedAt: new Date(Date.now() - 1000 * 60 * 60 * 4),
        verifiedBy: 'dipowelsantana15@gmail.com',
      },
    },
    {
      profile: {
        id: 'prof-3',
        name: 'Alofoke Media Group',
        slug: 'alofoke-media-group',
        category: 'influencers',
        description: 'Plataforma líder de entretenimiento urbano, entrevistas exclusivas y debate en vivo.',
        imageUrl: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04?w=600&auto=format&fit=crop&q=80',
        whatsapp: '18095550104',
        instagram: 'alofokeradiord',
        website: 'https://youtube.com/@alofokeradiord',
        location: 'Ensanche Naco, Santo Domingo',
        rating: '4.80',
        reviewsCount: 3120,
        isVerified: false,
        currentBidDop: 2500,
        userId: 'user-demo-3',
      },
      bid: {
        id: 'bid-seed-3',
        profileId: 'prof-3',
        userId: 'user-demo-3',
        amountDop: 2500,
        category: 'all',
        status: 'pending', // PENDIENTE PARA QUE EL ADMIN LO PRUEBE
        paymentMethod: 'bank_transfer',
        bankName: 'Banco BHD',
        transactionReference: 'BHD-TRF-401928',
        proofFileUrl: 'https://images.unsplash.com/photo-1607604276583-eef5d076aa5f?w=600&auto=format&fit=crop&q=80',
        notes: 'Comprobante pendiente de revisión por el administrador en Banreservas/BHD.',
        verifiedAt: null,
        verifiedBy: null,
      },
    },
    {
      profile: {
        id: 'prof-4',
        name: 'Candidatura 2028: RD Avanza',
        slug: 'candidatura-2028-rd-avanza',
        category: 'politicos',
        description: 'Visión de futuro, transparencia institucional y empleo juvenil en toda la República Dominicana.',
        imageUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=600&auto=format&fit=crop&q=80',
        whatsapp: '18095550105',
        instagram: 'rdavanza2028',
        website: 'https://rdavanza2028.do',
        location: 'Distrito Nacional, RD',
        rating: '4.85',
        reviewsCount: 1650,
        isVerified: false,
        currentBidDop: 1800,
        userId: 'user-demo-4',
      },
      bid: {
        id: 'bid-seed-4',
        profileId: 'prof-4',
        userId: 'user-demo-4',
        amountDop: 1800,
        category: 'all',
        status: 'pending', // PENDIENTE PARA QUE EL ADMIN LO PRUEBE
        paymentMethod: 'bank_transfer',
        bankName: 'Qik Banco Digital',
        transactionReference: 'QIK-INST-883012',
        proofFileUrl: 'https://images.unsplash.com/photo-1580048915913-4f8f5cb481c4?w=600&auto=format&fit=crop&q=80',
        notes: 'Comprobante digital Qik pendiente de validación bancaria.',
        verifiedAt: null,
        verifiedBy: null,
      },
    },
  ];

  for (const item of initialParticipants) {
    // Upsert profile
    await db
      .insert(participantProfiles)
      .values(item.profile)
      .onConflictDoUpdate({
        target: participantProfiles.id,
        set: item.profile,
      });

    // Upsert bid
    await db
      .insert(bids)
      .values(item.bid)
      .onConflictDoUpdate({
        target: bids.id,
        set: item.bid,
      });
  }

  console.log('✅ Seed successfully completed! Cloud SQL is populated with 4 initial bids.');
}

// Execute directly if run with tsx/node
if (process.argv[1]?.includes('seed')) {
  runSeed()
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('❌ Error executing seed:', err);
      process.exit(1);
    });
}
