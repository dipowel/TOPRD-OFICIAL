import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  getDoc, 
  updateDoc, 
  deleteDoc,
  onSnapshot,
  Firestore
} from 'firebase/firestore';
import { firestore, namedFirestore, defaultFirestore } from '../lib/firebase';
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
  NOTIFICATIONS: 'notifications',
  USERS: 'users',
};

function getActiveInstances(): Firestore[] {
  const instances: Firestore[] = [];
  if (namedFirestore) instances.push(namedFirestore);
  if (defaultFirestore && defaultFirestore !== namedFirestore) instances.push(defaultFirestore);
  if (instances.length === 0 && firestore) instances.push(firestore);
  return instances;
}

export const firestoreSync = {
  // Sync initial data if collection is empty
  async seedInitialFirestoreData() {
    for (const db of getActiveInstances()) {
      try {
        const snap = await getDocs(collection(db, COLLECTIONS.BANKS));
        if (snap.empty) {
          for (const bank of INITIAL_BANKS) {
            setDoc(doc(db, COLLECTIONS.BANKS, bank.id), bank).catch(() => {});
          }
        }
      } catch (err) {
        console.warn('Firestore seeding notice:', err);
      }
    }
  },

  // Save or update participant profile
  async saveProfile(profile: ParticipantProfile) {
    for (const db of getActiveInstances()) {
      try {
        await setDoc(doc(db, COLLECTIONS.PROFILES, profile.id), profile, { merge: true });
      } catch (err) {
        console.warn('Firestore profile save notice:', err);
      }
    }
  },

  // Save new bid record
  async saveBid(bid: BidRecord) {
    for (const db of getActiveInstances()) {
      try {
        await setDoc(doc(db, COLLECTIONS.BIDS, bid.id), bid, { merge: true });
      } catch (err) {
        console.warn('Firestore bid save notice:', err);
      }
    }
  },

  // Save payment record (with thumbnail or clean receipt)
  async savePayment(payment: PaymentRecord) {
    const cleanPayment = { ...payment };
    if (cleanPayment.receipt_url && cleanPayment.receipt_url.length > 500000) {
      cleanPayment.receipt_url = cleanPayment.receipt_url.substring(0, 150000);
    }

    for (const db of getActiveInstances()) {
      try {
        await setDoc(doc(db, COLLECTIONS.PAYMENTS, payment.id), cleanPayment, { merge: true });
      } catch (err) {
        console.warn('Firestore payment save notice:', err);
      }
    }
  },

  // Update bid status
  async updateBidStatus(bidId: string, status: 'verified' | 'rejected') {
    for (const db of getActiveInstances()) {
      try {
        await updateDoc(doc(db, COLLECTIONS.BIDS, bidId), { status });
      } catch (err) {
        console.warn('Firestore update bid notice:', err);
      }
    }
  },

  // Update payment status
  async updatePaymentStatus(paymentId: string, status: 'verified' | 'rejected') {
    for (const db of getActiveInstances()) {
      try {
        await updateDoc(doc(db, COLLECTIONS.PAYMENTS, paymentId), { 
          status, 
          verified_at: new Date().toISOString() 
        });
      } catch (err) {
        console.warn('Firestore update payment notice:', err);
      }
    }
  },

  // Delete profile
  async deleteProfile(profileId: string) {
    for (const db of getActiveInstances()) {
      try {
        await deleteDoc(doc(db, COLLECTIONS.PROFILES, profileId));
      } catch (err) {
        console.warn('Firestore delete profile notice:', err);
      }
    }
  },

  // Delete payment
  async deletePayment(paymentId: string) {
    for (const db of getActiveInstances()) {
      try {
        await deleteDoc(doc(db, COLLECTIONS.PAYMENTS, paymentId));
      } catch (err) {
        console.warn('Firestore delete payment notice:', err);
      }
    }
  },

  // Save bank configuration
  async saveBank(bank: DominicanBankConfig) {
    for (const db of getActiveInstances()) {
      try {
        await setDoc(doc(db, COLLECTIONS.BANKS, bank.id), bank, { merge: true });
      } catch (err) {
        console.warn('Firestore bank save notice:', err);
      }
    }
  },

  // Save round configuration
  async saveRound(round: AuctionRoundConfig) {
    for (const db of getActiveInstances()) {
      try {
        await setDoc(doc(db, COLLECTIONS.CONFIG, 'current_round'), round, { merge: true });
      } catch (err) {
        console.warn('Firestore round save notice:', err);
      }
    }
  },

  // Fetch all profiles from Firestore
  async fetchProfiles(): Promise<ParticipantProfile[] | null> {
    for (const db of getActiveInstances()) {
      try {
        const snap = await getDocs(collection(db, COLLECTIONS.PROFILES));
        if (!snap.empty) {
          return snap.docs.map((d) => d.data() as ParticipantProfile);
        }
      } catch (err) {
        console.warn('Firestore fetch profiles fallback:', err);
      }
    }
    return null;
  },

  // Fetch all bids from Firestore
  async fetchBids(): Promise<BidRecord[] | null> {
    for (const db of getActiveInstances()) {
      try {
        const snap = await getDocs(collection(db, COLLECTIONS.BIDS));
        if (!snap.empty) {
          return snap.docs.map((d) => d.data() as BidRecord);
        }
      } catch (err) {
        console.warn('Firestore fetch bids fallback:', err);
      }
    }
    return null;
  },

  // Fetch all payments from Firestore
  async fetchPayments(): Promise<PaymentRecord[] | null> {
    for (const db of getActiveInstances()) {
      try {
        const snap = await getDocs(collection(db, COLLECTIONS.PAYMENTS));
        if (!snap.empty) {
          return snap.docs.map((d) => d.data() as PaymentRecord);
        }
      } catch (err) {
        console.warn('Firestore fetch payments fallback:', err);
      }
    }
    return null;
  },

  // Fetch all banks from Firestore
  async fetchBanks(): Promise<DominicanBankConfig[] | null> {
    for (const db of getActiveInstances()) {
      try {
        const snap = await getDocs(collection(db, COLLECTIONS.BANKS));
        if (!snap.empty) {
          return snap.docs.map((d) => d.data() as DominicanBankConfig);
        }
      } catch (err) {
        console.warn('Firestore fetch banks fallback:', err);
      }
    }
    return null;
  },

  // Real-time listener for Payments
  subscribePayments(onUpdate: (payments: PaymentRecord[]) => void) {
    const unsubscribers: (() => void)[] = [];
    const instances = getActiveInstances();
    
    for (const db of instances) {
      try {
        const unsub = onSnapshot(collection(db, COLLECTIONS.PAYMENTS), (snapshot) => {
          if (!snapshot.empty) {
            const list = snapshot.docs.map((d) => d.data() as PaymentRecord);
            onUpdate(list);
          }
        }, (err) => {
          console.warn('Payments snapshot listener warning:', err);
        });
        unsubscribers.push(unsub);
      } catch (err) {
        console.warn('Failed to attach payments snapshot listener:', err);
      }
    }

    return () => {
      unsubscribers.forEach((unsub) => {
        try { unsub(); } catch {}
      });
    };
  },

  // Real-time listener for Profiles
  subscribeProfiles(onUpdate: (profiles: ParticipantProfile[]) => void) {
    const unsubscribers: (() => void)[] = [];
    const instances = getActiveInstances();

    for (const db of instances) {
      try {
        const unsub = onSnapshot(collection(db, COLLECTIONS.PROFILES), (snapshot) => {
          const list = snapshot.docs.map((d) => d.data() as ParticipantProfile);
          onUpdate(list);
        }, (err) => {
          console.warn('Profiles snapshot listener warning:', err);
        });
        unsubscribers.push(unsub);
      } catch (err) {
        console.warn('Failed to attach profiles snapshot listener:', err);
      }
    }

    return () => {
      unsubscribers.forEach((unsub) => {
        try { unsub(); } catch {}
      });
    };
  },

  // Save registered user
  async saveUser(user: any) {
    for (const db of getActiveInstances()) {
      try {
        await setDoc(doc(db, COLLECTIONS.USERS, user.uid || user.email), user, { merge: true });
      } catch (err) {
        console.warn('Firestore user save notice:', err);
      }
    }
  },

  // Save new notification
  async saveNotification(notif: any) {
    for (const db of getActiveInstances()) {
      try {
        await setDoc(doc(db, COLLECTIONS.NOTIFICATIONS, notif.id), notif, { merge: true });
      } catch (err) {
        console.warn('Firestore notification save notice:', err);
      }
    }
  },

  // Real-time listener for Notifications
  subscribeNotifications(onUpdate: (notifications: any[]) => void) {
    const unsubscribers: (() => void)[] = [];
    const instances = getActiveInstances();

    for (const db of instances) {
      try {
        const unsub = onSnapshot(collection(db, COLLECTIONS.NOTIFICATIONS), (snapshot) => {
          if (!snapshot.empty) {
            const list = snapshot.docs.map((d) => d.data());
            list.sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime());
            onUpdate(list);
          }
        }, (err) => {
          console.warn('Notifications snapshot listener warning:', err);
        });
        unsubscribers.push(unsub);
      } catch (err) {
        console.warn('Failed to attach notifications snapshot listener:', err);
      }
    }

    return () => {
      unsubscribers.forEach((unsub) => {
        try { unsub(); } catch {}
      });
    };
  }
};
