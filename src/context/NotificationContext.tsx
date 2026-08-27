import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { firestoreSync } from '../services/firestoreSync';
import { useAuth } from './AuthContext';
import { AppNotification } from '../types/notifications';

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  markAllAsRead: () => void;
  clearNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextType | undefined>(undefined);

export const NotificationProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const { currentUser, dbUser, isAdmin } = useAuth();
  const [allNotifs, setAllNotifs] = useState<AppNotification[]>([]);
  const [readIds, setReadIds] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('toprd_read_notifs');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });

  // Subscribe in real-time to Firestore notifications
  useEffect(() => {
    const unsub = firestoreSync.subscribeNotifications((liveNotifs: any[]) => {
      if (liveNotifs && Array.isArray(liveNotifs)) {
        setAllNotifs(liveNotifs);
      }
    });

    return () => unsub();
  }, []);

  const userEmail = currentUser?.email || dbUser?.email || '';
  const userId = currentUser?.uid || dbUser?.uid || '';

  // Filter notifications relevant to current user
  const relevantNotifications = allNotifs.filter((n) => {
    // If admin-only notification, show only to admins/superadmins
    if (n.is_admin_only) {
      return isAdmin;
    }
    // If targeted to a specific user (e.g. approval)
    if (n.target_user_id || n.target_user_email) {
      if (isAdmin) return true; // Admins see everything
      if (userEmail && n.target_user_email && n.target_user_email.toLowerCase() === userEmail.toLowerCase()) {
        return true;
      }
      if (userId && n.target_user_id && n.target_user_id === userId) {
        return true;
      }
      return false;
    }
    // Otherwise it is global public notification (e.g. ranking update)
    return true;
  });

  const unreadCount = relevantNotifications.filter((n) => !readIds.has(n.id)).length;

  const markAllAsRead = () => {
    const newSet = new Set(readIds);
    relevantNotifications.forEach((n) => newSet.add(n.id));
    setReadIds(newSet);
    try {
      localStorage.setItem('toprd_read_notifs', JSON.stringify(Array.from(newSet)));
    } catch {}
  };

  const clearNotifications = () => {
    markAllAsRead();
  };

  return (
    <NotificationContext.Provider
      value={{
        notifications: relevantNotifications,
        unreadCount,
        markAllAsRead,
        clearNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};

export const useNotifications = () => {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error('useNotifications must be used within a NotificationProvider');
  }
  return context;
};
