import { initializeApp, getApps } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getFirestore, Firestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
export const auth = getAuth(app);

export const DATABASE_ID = 'ai-studio-toprddo-e1b0b9d2-2d90-4d74-9edb-7873e3fdccde';

export const namedFirestore: Firestore | null = (() => {
  try {
    return getFirestore(app, DATABASE_ID);
  } catch (e) {
    return null;
  }
})();

export const defaultFirestore: Firestore = (() => {
  try {
    return getFirestore(app);
  } catch (e) {
    return getFirestore(app);
  }
})();

export const firestore: Firestore = namedFirestore || defaultFirestore;

export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({
  prompt: 'select_account',
});
googleAuthProvider.addScope('email');
googleAuthProvider.addScope('profile');

