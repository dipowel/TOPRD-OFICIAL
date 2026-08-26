import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp, boolean, numeric } from 'drizzle-orm/pg-core';

// Users table (maps Firebase Auth UID)
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(), // Firebase Auth UID
  email: text('email').notNull(),
  displayName: text('display_name'),
  photoUrl: text('photo_url'),
  role: text('role').notNull().default('user'), // 'admin' | 'superadmin' | 'user'
  createdAt: timestamp('created_at').defaultNow(),
});

// Participant Profiles (Businesses, Creators, Politicians, etc.)
export const participantProfiles = pgTable('participant_profiles', {
  id: text('id').primaryKey(), // e.g. prof-1, or uuid
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(), // 'politicos' | 'comida' | 'influencers' | 'negocios'
  description: text('description').notNull(),
  imageUrl: text('image_url').notNull(),
  whatsapp: text('whatsapp'),
  instagram: text('instagram'),
  website: text('website'),
  location: text('location').default('Santo Domingo'),
  rating: numeric('rating', { precision: 3, scale: 2 }).default('5.00'),
  reviewsCount: integer('reviews_count').default(0),
  isVerified: boolean('is_verified').default(true),
  currentBidDop: integer('current_bid_dop').notNull().default(1000),
  userId: text('user_id'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Auction Bids History
export const bids = pgTable('bids', {
  id: text('id').primaryKey(),
  profileId: text('profile_id').references(() => participantProfiles.id).notNull(),
  userId: text('user_id').notNull(),
  amountDop: integer('amount_dop').notNull(),
  category: text('category').notNull(),
  status: text('status').notNull().default('pending'), // 'verified' | 'pending' | 'rejected'
  paymentMethod: text('payment_method').notNull(), // 'card' | 'bank_transfer' | 'paypal' | 'solana'
  bankName: text('bank_name'),
  transactionReference: text('transaction_reference'),
  proofFileUrl: text('proof_file_url'),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
  verifiedAt: timestamp('verified_at'),
  verifiedBy: text('verified_by'),
});

// Bank Accounts for Local Dominican Transfers
export const bankAccounts = pgTable('bank_accounts', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  shortName: text('short_name').notNull(),
  accountNumber: text('account_number').notNull(),
  accountType: text('account_type').notNull(),
  beneficiaryName: text('beneficiary_name').notNull(),
  rncOrCedula: text('rnc_or_cedula').notNull(),
  currency: text('currency').default('DOP'),
  instructions: text('instructions'),
  color: text('color').default('emerald'),
  isActive: boolean('is_active').default(true),
  createdAt: timestamp('created_at').defaultNow(),
});

// Auction Round Settings
export const auctionRounds = pgTable('auction_rounds', {
  id: text('id').primaryKey(),
  title: text('title').notNull(),
  category: text('category').notNull().default('all'),
  startsAt: timestamp('starts_at').defaultNow(),
  endsAt: timestamp('ends_at').notNull(),
  isActive: boolean('is_active').default(true),
  minIncrementDop: integer('min_increment_dop').default(100),
  createdAt: timestamp('created_at').defaultNow(),
});

// Hall of Fame / Past Auction Winners
export const auctionWinners = pgTable('auction_winners', {
  id: text('id').primaryKey(), // e.g. winner-round-33
  roundId: text('round_id').notNull(),
  roundTitle: text('round_title').notNull(),
  category: text('category').notNull().default('all'),
  profileId: text('profile_id').references(() => participantProfiles.id).notNull(),
  profileName: text('profile_name').notNull(),
  profileImageUrl: text('profile_image_url').notNull(),
  winningBidDop: integer('winning_bid_dop').notNull(),
  roundEndedAt: timestamp('round_ended_at').defaultNow(),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  bids: many(bids),
}));

export const participantProfilesRelations = relations(participantProfiles, ({ many }) => ({
  bids: many(bids),
  wonRounds: many(auctionWinners),
}));

export const bidsRelations = relations(bids, ({ one }) => ({
  profile: one(participantProfiles, {
    fields: [bids.profileId],
    references: [participantProfiles.id],
  }),
}));

export const auctionWinnersRelations = relations(auctionWinners, ({ one }) => ({
  profile: one(participantProfiles, {
    fields: [auctionWinners.profileId],
    references: [participantProfiles.id],
  }),
}));
