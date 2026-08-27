import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc,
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

function withTimeout<T>(promise: Promise<T>, ms: number = 8000): Promise<T> {
  return Promise.race([
    promise,
    new Promise<T>((_, reject) => setTimeout(() => reject(new Error('Firestore operation timeout')), ms)),
  ]);
}

export const firestoreSync = {
  // Sync initial data if collection is empty
  async seedInitialFirestoreData() {
    try {
      const snap = await withTimeout(getDocs(collection(firestore, COLLECTIONS.BANKS)), 5000);
      if (snap.empty) {
        console.log('Seeding initial Dominican bank accounts to Firestore...');
        for (const bank of INITIAL_BANKS) {
          setDoc(doc(firestore, COLLECTIONS.BANKS, bank.id), bank).catch(() => {});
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
      await setDoc(doc(firestore, COLLECTIONS.BIDS, bid.id), bid, { merge: true });
    } catch (err) {
      console.warn('Firestore bid save notice:', err);
    }
  },

  // Save payment record (with thumbnail or clean receipt)
  async savePayment(payment: PaymentRecord) {
    try {
      // Store clean payment record
      const cleanPayment = { ...payment };
      // Firestore document max limit is 1MB. Keep receipt safe.
      if (cleanPayment.receipt_url && cleanPayment.receipt_url.length > 500000) {
        cleanPayment.receipt_url = cleanPayment.receipt_url.substring(0, 150000);
      }
      await setDoc(doc(firestore, COLLECTIONS.PAYMENTS, payment.id), cleanPayment, { merge: true });
    } catch (err) {
      console.warn('Firestore payment save notice:', err);
    }
  },

  // Update bid status
  async updateBidStatus(bidId: string, status: 'verified' | 'rejected') {
    try {
      await updateDoc(doc(firestore, COLLECTIONS.BIDS, bidId), { status });
    } catch (err) {
      console.warn('Firestore update bid notice:', err);
    }
  },

  // Update payment status
  async updatePaymentStatus(paymentId: string, status: 'verified' | 'rejected') {
    try {
      await updateDoc(doc(firestore, COLLECTIONS.PAYMENTS, paymentId), { 
        status, 
        verified_at: new Date().toISOString() 
      });
    } catch (err) {
      console.warn('Firestore update payment notice:', err);
    }
  },

  // Delete profile
  async deleteProfile(profileId: string) {
    try {
      await deleteDoc(doc(firestore, COLLECTIONS.PROFILES, profileId));
    } catch (err) {
      console.warn('Firestore delete profile notice:', err);
    }
  },

  // Delete payment
  async deletePayment(paymentId: string) {
    try {
      await deleteDoc(doc(firestore, COLLECTIONS.PAYMENTS, paymentId));
    } catch (err) {
      console.warn('Firestore delete payment notice:', err);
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
      const snap = await withTimeout(getDocs(collection(firestore, COLLECTIONS.PROFILES)), 6000);
      if (!snap.empty) {
        return snap.docs.map((d) => d.data() as ParticipantProfile);
      }
    } catch (err) {
      console.warn('Firestore fetch profiles fallback:', err);
    }
    return null;
  },

  // Fetch all bids from Firestore
  async fetchBids(): Promise<BidRecord[] | null> {
    try {
      const snap = await withTimeout(getDocs(collection(firestore, COLLECTIONS.BIDS)), 6000);
      if (!snap.empty) {
        return snap.docs.map((d) => d.data() as BidRecord);
      }
    } catch (err) {
      console.warn('Firestore fetch bids fallback:', err);
    }
    return null;
  },

  // Fetch all payments from Firestore
  async fetchPayments(): Promise<PaymentRecord[] | null> {
    try {
      const snap = await withTimeout(getDocs(collection(firestore, COLLECTIONS.PAYMENTS)), 6000);
      if (!snap.empty) {
        return snap.docs.map((d) => d.data() as PaymentRecord);
      }
    } catch (err) {
      console.warn('Firestore fetch payments fallback:', err);
    }
    return null;
  },

  // Fetch all banks from Firestore
  async fetchBanks(): Promise<DominicanBankConfig[] | null> {
    try {
      const snap = await withTimeout(getDocs(collection(firestore, COLLECTIONS.BANKS)), 6000);
      if (!snap.empty) {
        return snap.docs.map((d) => d.data() as DominicanBankConfig);
      }
    } catch (err) {
      console.warn('Firestore fetch banks fallback:', err);
    }
    return null;
  },

  // Real-time listener for Payments
  subscribePayments(onUpdate: (payments: PaymentRecord[]) => void) {
    try {
      return onSnapshot(collection(firestore, COLLECTIONS.PAYMENTS), (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map((d) => d.data() as PaymentRecord);
          onUpdate(list);
        }
      }, (err) => {
        console.warn('Payments snapshot listener warning:', err);
      });
    } catch (err) {
      console.warn('Failed to attach payments snapshot listener:', err);
      return () => {};
    }
  },

  // Real-time listener for Profiles
  subscribeProfiles(onUpdate: (profiles: ParticipantProfile[]) => void) {
    try {
      return onSnapshot(collection(firestore, COLLECTIONS.PROFILES), (snapshot) => {
        if (!snapshot.empty) {
          const list = snapshot.docs.map((d) => d.data() as ParticipantProfile);
          onUpdate(list);
        }
      }, (err) => {
        console.warn('Profiles snapshot listener warning:', err);
      });
    } catch (err) {
      console.warn('Failed to attach profiles snapshot listener:', err);
      return () => {};
    }
  }
};
