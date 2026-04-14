import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { AppState } from 'react-native';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  patient_id: string;
  patient_name: string;
  read: boolean;
  created_at: string;
}

interface NotifContextType {
  unreadCount: number;
  notifications: Notification[];
  latestToast: Notification | null;
  dismissToast: () => void;
  markRead: (id: string) => void;
  markAllRead: () => void;
  refresh: () => void;
}

const NotifContext = createContext<NotifContextType | undefined>(undefined);

export function NotifProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [latestToast, setLatestToast] = useState<Notification | null>(null);
  const lastSeenId = useRef<string>('');
  const intervalRef = useRef<any>(null);

  const fetchNotifs = useCallback(async () => {
    try {
      const [allRes, countRes] = await Promise.all([
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notifications?limit=50`),
        fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notifications/unread/count`),
      ]);
      const allData = await allRes.json();
      const countData = await countRes.json();
      setNotifications(allData);
      setUnreadCount(countData.count);

      // Show toast for newest unread notification
      if (allData.length > 0 && allData[0].id !== lastSeenId.current && !allData[0].read) {
        lastSeenId.current = allData[0].id;
        setLatestToast(allData[0]);
        // Auto-dismiss after 5 seconds
        setTimeout(() => setLatestToast(null), 5000);
      }
    } catch {}
  }, []);

  useEffect(() => {
    fetchNotifs();
    intervalRef.current = setInterval(fetchNotifs, 10000);
    const sub = AppState.addEventListener('change', (s) => { if (s === 'active') fetchNotifs(); });
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); sub.remove(); };
  }, [fetchNotifs]);

  const dismissToast = () => setLatestToast(null);

  const markRead = async (id: string) => {
    try {
      await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notifications/${id}/read`, { method: 'PUT' });
      fetchNotifs();
    } catch {}
  };

  const markAllRead = async () => {
    try {
      await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/notifications/read-all`, { method: 'PUT' });
      fetchNotifs();
    } catch {}
  };

  return (
    <NotifContext.Provider value={{ unreadCount, notifications, latestToast, dismissToast, markRead, markAllRead, refresh: fetchNotifs }}>
      {children}
    </NotifContext.Provider>
  );
}

export function useNotif() {
  const ctx = useContext(NotifContext);
  if (!ctx) throw new Error('useNotif must be used within NotifProvider');
  return ctx;
}
