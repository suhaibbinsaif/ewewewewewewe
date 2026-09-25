import { createContext, useContext, useState, ReactNode, useCallback, useEffect } from 'react';

export type BroadcastStatus = 'unread' | 'reading' | 'read' | 'dismissing' | 'archived';

export interface SystemBroadcastItem {
  id: string;
  message: string;
  timestamp: string;
  timeMs: number;
  status: BroadcastStatus;
  type?: 'system' | 'network' | 'action' | 'security';
}

export interface ToastContextType {
  toasts: SystemBroadcastItem[];
  archivedToasts: SystemBroadcastItem[];
  addToast: (message: string, type?: 'system' | 'network' | 'action' | 'security') => string;
  removeToast: (id: string) => void;
  markAsRead: (id: string) => void;
  dismissToast: (id: string) => void;
  markAllAsRead: () => void;
  dismissAll: () => void;
  restoreToast: (id: string) => void;
  clearArchive: () => void;
  isArchiveOpen: boolean;
  setIsArchiveOpen: React.Dispatch<React.SetStateAction<boolean>>;
}

interface ToastState {
  toasts: SystemBroadcastItem[];
  archivedToasts: SystemBroadcastItem[];
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

function generateBroadcastId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `tx_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 9)}`;
}

function loadInitialArchive(): SystemBroadcastItem[] {
  try {
    const saved = localStorage.getItem('shadow_broadcast_archive');
    if (!saved) return [];
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) return [];

    const seenIds = new Set<string>();
    const sanitized: SystemBroadcastItem[] = [];

    for (const item of parsed) {
      if (item && typeof item === 'object' && typeof item.id === 'string' && !seenIds.has(item.id)) {
        seenIds.add(item.id);
        sanitized.push({
          id: item.id,
          message: String(item.message || ''),
          timestamp: String(item.timestamp || ''),
          timeMs: Number(item.timeMs) || Date.now(),
          status: item.status === 'read' ? 'read' : 'archived',
          type: item.type || 'system',
        });
      }
    }
    return sanitized.slice(0, 60);
  } catch {
    return [];
  }
}

export function ToastProvider({ children }: { children: ReactNode }) {
  // Unified state to guarantee atomic updates between active and archived broadcasts
  const [state, setState] = useState<ToastState>(() => ({
    toasts: [],
    archivedToasts: loadInitialArchive(),
  }));

  const [isArchiveOpen, setIsArchiveOpen] = useState(false);

  // Sync archive to localStorage for persistence across reloads (guaranteed deduplicated)
  useEffect(() => {
    try {
      localStorage.setItem('shadow_broadcast_archive', JSON.stringify(state.archivedToasts.slice(0, 60)));
    } catch {
      // LocalStorage quota error safe fallback
    }
  }, [state.archivedToasts]);

  const addToast = useCallback((message: string, type: 'system' | 'network' | 'action' | 'security' = 'system'): string => {
    const id = generateBroadcastId();
    const now = new Date();
    const timestamp = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' });

    const newItem: SystemBroadcastItem = {
      id,
      message,
      timestamp,
      timeMs: now.getTime(),
      status: 'unread',
      type,
    };

    setState((prev) => {
      // Prevent duplicate IDs if rapid calls occur
      const cleanPrevToasts = prev.toasts.filter((t) => t.id !== id);
      const maxActive = 4;
      const trimmed = cleanPrevToasts.length >= maxActive ? cleanPrevToasts.slice(cleanPrevToasts.length - (maxActive - 1)) : cleanPrevToasts;
      return {
        ...prev,
        toasts: [...trimmed, newItem],
      };
    });

    return id;
  }, []);

  const markAsRead = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.toasts.find((t) => t.id === id);
      if (!target) return prev;

      const updatedItem: SystemBroadcastItem = { ...target, status: 'read' };
      const nextToasts = prev.toasts.filter((t) => t.id !== id);
      const nextArchive = [
        updatedItem,
        ...prev.archivedToasts.filter((a) => a.id !== id),
      ].slice(0, 60);

      return {
        toasts: nextToasts,
        archivedToasts: nextArchive,
      };
    });
  }, []);

  const dismissToast = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.toasts.find((t) => t.id === id);
      if (!target) return prev;

      const updatedItem: SystemBroadcastItem = { ...target, status: 'archived' };
      const nextToasts = prev.toasts.filter((t) => t.id !== id);
      const nextArchive = [
        updatedItem,
        ...prev.archivedToasts.filter((a) => a.id !== id),
      ].slice(0, 60);

      return {
        toasts: nextToasts,
        archivedToasts: nextArchive,
      };
    });
  }, []);

  const removeToast = useCallback((id: string) => {
    dismissToast(id);
  }, [dismissToast]);

  const markAllAsRead = useCallback(() => {
    setState((prev) => {
      if (prev.toasts.length === 0) return prev;

      const activeIds = new Set(prev.toasts.map((t) => t.id));
      const newReads = prev.toasts.map((t) => ({ ...t, status: 'read' as BroadcastStatus }));
      const remainingArchive = prev.archivedToasts.filter((a) => !activeIds.has(a.id));

      return {
        toasts: [],
        archivedToasts: [...newReads, ...remainingArchive].slice(0, 60),
      };
    });
  }, []);

  const dismissAll = useCallback(() => {
    setState((prev) => {
      if (prev.toasts.length === 0) return prev;

      const activeIds = new Set(prev.toasts.map((t) => t.id));
      const newDismissed = prev.toasts.map((t) => ({ ...t, status: 'archived' as BroadcastStatus }));
      const remainingArchive = prev.archivedToasts.filter((a) => !activeIds.has(a.id));

      return {
        toasts: [],
        archivedToasts: [...newDismissed, ...remainingArchive].slice(0, 60),
      };
    });
  }, []);

  const restoreToast = useCallback((id: string) => {
    setState((prev) => {
      const target = prev.archivedToasts.find((a) => a.id === id);
      if (!target) return prev;

      // Assign a fresh ID upon restoration to guarantee zero key collisions
      const freshId = generateBroadcastId();
      const restoredItem: SystemBroadcastItem = {
        ...target,
        id: freshId,
        status: 'unread',
      };

      // Strip original item from archive and filter out any existing item with target.id from active toasts
      const nextArchive = prev.archivedToasts.filter((a) => a.id !== id);
      const nextToasts = prev.toasts.filter((t) => t.id !== id && t.id !== freshId);

      return {
        toasts: [...nextToasts, restoredItem],
        archivedToasts: nextArchive,
      };
    });
  }, []);

  const clearArchive = useCallback(() => {
    setState((prev) => ({
      ...prev,
      archivedToasts: [],
    }));
  }, []);

  return (
    <ToastContext.Provider
      value={{
        toasts: state.toasts,
        archivedToasts: state.archivedToasts,
        addToast,
        removeToast,
        markAsRead,
        dismissToast,
        markAllAsRead,
        dismissAll,
        restoreToast,
        clearArchive,
        isArchiveOpen,
        setIsArchiveOpen,
      }}
    >
      {children}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
}
