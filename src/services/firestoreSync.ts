import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  getDoc, 
  query, 
  orderBy, 
  where,
  onSnapshot 
} from 'firebase/firestore';
import { firestore } from '../lib/firebase';
import { ParticipantProfile, BidRecord, PaymentRecord, DominicanBankConfig, AuctionRoundConfig, AuctionWinnerRecord } from '../types';
import { INITIAL_PROFILES, INITIAL_BANKS, INITIAL_HALL_OF_FAME } from '../data/initialData';

// Firestore collection names
export const COLLECTIONS = {
  PROFILES: 'participant_profiles',
  BIDS: 'bids',
  PAYMENTS: 'payments',
  BANKS: 'bank_accounts',
  CONFIG: 'auction_config',
  WINNERS: 'hall_of_fame',
};

export const firestoreSync = {
  // Sync initial data if collection is empty
  async seedInitialFirestoreData() {
    try {
      const snap = await getDocs(collection(firestore, COLLECTIONS.PROFILES));
      if (snap.empty) {
        console.log('Seeding initial Dominican profiles to Firestore...');
        for (const profile of INITIAL_PROFILES) {
          await setDoc(doc(firestore, COLLECTIONS.PROFILES, profile.id), profile);
        }
        for (const bank of INITIAL_BANKS) {
          await setDoc(doc(firestore, COLLECTIONS.BANKS, bank.id), bank);
        }
        for (const winner of INITIAL_HALL_OF_FAME) {
          await setDoc(doc(firestore, COLLECTIONS.WINNERS, winner.id), winner);
        }
      }
    } catch (err) {
      console.warn('Firestore seeding notice (offline or permission required):', err);
    }
  },

  // Save or update participant profile
  async saveProfile(profile: ParticipantProfile) {
    try {
      await setDoc(doc(firestore, COLLECTIONS.PROFILES, profile.id), profile, { merge: true });
    } catch (err) {
      console.warn('Firestore profile save notice:', err);
    }
  },

  // Save new bid record
  async saveBid(bid: BidRecord) {
    try {
      await setDoc(doc(firestore, COLLECTIONS.BIDS, bid.id), bid);
    } catch (err) {
      console.warn('Firestore bid save notice:', err);
    }
  },

  // Save payment record
  async savePayment(payment: PaymentRecord) {
    try {
      await setDoc(doc(firestore, COLLECTIONS.PAYMENTS, payment.id), payment);
    } catch (err) {
      console.warn('Firestore payment save notice:', err);
    }
  },

  // Save bank configuration
  async saveBank(bank: DominicanBankConfig) {
    try {
      await setDoc(doc(firestore, COLLECTIONS.BANKS, bank.id), bank, { merge: true });
    } catch (err) {
      console.warn('Firestore bank save notice:', err);
    }
  },

  // Save round configuration
  async saveRound(round: AuctionRoundConfig) {
    try {
      await setDoc(doc(firestore, COLLECTIONS.CONFIG, 'current_round'), round, { merge: true });
    } catch (err) {
      console.warn('Firestore round save notice:', err);
    }
  },

  // Fetch all profiles from Firestore
  async fetchProfiles(): Promise<ParticipantProfile[] | null> {
    try {
      const snap = await getDocs(collection(firestore, COLLECTIONS.PROFILES));
      if (!snap.empty) {
        return snap.docs.map((d) => d.data() as ParticipantProfile);
      }
    } catch (err) {
      console.warn('Firestore fetch profiles fallback:', err);
    }
    return null;
  }
};
