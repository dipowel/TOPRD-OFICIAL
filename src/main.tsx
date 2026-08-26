import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import { AuthProvider } from './context/AuthContext';
import { firestoreSync } from './services/firestoreSync';

// Initialize and sync Firestore in background
firestoreSync.seedInitialFirestoreData().catch(console.warn);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
