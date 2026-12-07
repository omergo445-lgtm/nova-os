import { create } from 'zustand';
import type { AppId } from '../wm/types';
import { useWmStore } from '../wm/wmStore';
import { useMusicStore } from '../audio/musicEngine';
import { soundEngine } from '../audio/soundEngine';
import { useSettingsStore } from '../theme/settingsStore';
import type { VfsNode } from '../vfs/types';

export interface OsNotification {
  id: string;
  appId?: AppId;
  title: string;
  body: string;
  createdAt: number;
  read: boolean;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ClipboardItem {
  id: string;
  text: string;
  source: string;
  createdAt: number;
}

export interface DropShelfItem {
  id: string;
  kind: 'file' | 'snippet' | 'image';
  label: string;
  filePath?: string;
  content?: string;
  addedAt: number;
}

export interface PillHudBanner {
  id: string;
  icon: 'volume' | 'brightness' | 'check' | 'sparkles' | 'shelf' | 'focus' | 'timer';
  label: string;
  sublabel?: string;
}

export interface ContextMenuEntry {
  id: string;
  label: string;
  shortcut?: string;
  danger?: boolean;
  dividerAfter?: boolean;
  onSelect: () => void;
}

export interface DesktopWidgetInstance {
  id: string;
  type: 'clock' | 'weather' | 'note' | 'music' | 'stats';
  x: number;
  y: number;
}

interface OsState {
  locked: boolean;
  novaCommandOpen: boolean;
  novaCommandMode: 'all' | 'clipboard';
  missionControlOpen: boolean;
  controlCenterOpen: boolean;
  notificationCenterOpen: boolean;
  dropShelfOpen: boolean;
  quickLookPath: string | null;

  pillHud: PillHudBanner | null;
  notifications: OsNotification[];
  clipboardHistory: ClipboardItem[];
  dropShelfItems: DropShelfItem[];
  widgets: DesktopWidgetInstance[];

  // Synced Clock Timer for Live Dynamic Pill
  timerRunning: boolean;
  timerRemainingSec: number;
  timerTotalSec: number;
  timerLabel: string;

  // Global Liquid Glass Context Menu
  contextMenu: {
    x: number;
    y: number;
    title?: string;
    items: ContextMenuEntry[];
  } | null;

  unlockSession: () => void;
  lockSession: () => void;
  openNovaCommand: (mode?: 'all' | 'clipboard') => void;
  closeNovaCommand: () => void;
  toggleMissionControl: (force?: boolean) => void;
  toggleControlCenter: (force?: boolean) => void;
  toggleNotificationCenter: (force?: boolean) => void;
  toggleDropShelf: (force?: boolean) => void;
  setQuickLookPath: (path: string | null) => void;
  closeAllPopovers: () => void;

  flashPillHud: (banner: Omit<PillHudBanner, 'id'>, durationMs?: number) => void;
  pushNotification: (n: Omit<OsNotification, 'id' | 'createdAt' | 'read'>) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  clearNotifications: () => void;

  copyToClipboard: (text: string, source?: string) => void;
  removeClipboardItem: (id: string) => void;

  addToDropShelf: (item: Omit<DropShelfItem, 'id' | 'addedAt'>) => void;
  removeFromDropShelf: (id: string) => void;
  clearDropShelf: () => void;

  toggleWidget: (type: DesktopWidgetInstance['type']) => void;
  moveWidget: (id: string, x: number, y: number) => void;

  startTimer: (seconds: number, label?: string) => void;
  pauseTimer: () => void;
  resetTimer: (seconds?: number) => void;
  tickTimer: () => void;

  openContextMenu: (x: number, y: number, items: ContextMenuEntry[], title?: string) => void;
  closeContextMenu: () => void;
}

const DEFAULT_WIDGETS: DesktopWidgetInstance[] = [
  { id: 'w-clock', type: 'clock', x: -1, y: 44 },
  { id: 'w-weather', type: 'weather', x: -1, y: 196 },
  { id: 'w-stats', type: 'stats', x: -1, y: 348 },
];

let hudTimeout: number | null = null;

export const useOsStore = create<OsState>((set, get) => ({
  locked: !useSettingsStore.getState().autoUnlockOnStartup,
  novaCommandOpen: false,
  novaCommandMode: 'all',
  missionControlOpen: false,
  controlCenterOpen: false,
  notificationCenterOpen: false,
  dropShelfOpen: false,
  quickLookPath: null,

  pillHud: null,
  notifications: [
    {
      id: 'notif-macos27-update',
      appId: 'settings',
      title: 'macOS Tahoe 27.0 Installed',
      body: 'Your Mac has been updated to macOS 27 with Liquid Glass materials, Spotlight Actions, and Window Tiling.',
      createdAt: Date.now() - 25_000,
      read: false,
    },
    {
      id: 'notif-imessage-craig',
      appId: 'messages',
      title: 'Craig Federighi',
      body: 'The new Liquid Glass translucency over Lake Tahoe looks incredible in both Clear and Tinted modes.',
      createdAt: Date.now() - 180_000,
      read: false,
    },
    {
      id: 'notif-calendar-review',
      appId: 'calendar',
      title: 'Human Interface Review',
      body: 'Starts in 15 minutes • Apple Park Studio B',
      createdAt: Date.now() - 420_000,
      read: true,
    },
  ],
  clipboardHistory: [
    {
      id: 'clip-seed-1',
      text: 'sw_vers',
      source: 'Terminal',
      createdAt: Date.now() - 120_000,
    },
    {
      id: 'clip-seed-2',
      text: 'backdrop-filter: blur(34px) saturate(190%);',
      source: 'TextEdit',
      createdAt: Date.now() - 60_000,
    },
  ],
  dropShelfItems: [
    {
      id: 'shelf-seed-1',
      kind: 'file',
      label: 'Welcome to macOS 27.md',
      filePath: '/Users/nova/Desktop/Welcome to macOS 27.md',
      addedAt: Date.now() - 90_000,
    },
  ],
  widgets: DEFAULT_WIDGETS,

  timerRunning: false,
  timerRemainingSec: 300,
  timerTotalSec: 300,
  timerLabel: 'Timer',

  contextMenu: null,

  unlockSession: () => {
    soundEngine.unlock();
    set({ locked: false });
  },

  lockSession: () => {
    get().closeAllPopovers();
    set({ locked: true });
  },

  openNovaCommand: (mode = 'all') =>
    set({
      novaCommandOpen: true,
      novaCommandMode: mode,
      controlCenterOpen: false,
      notificationCenterOpen: false,
      contextMenu: null,
    }),

  closeNovaCommand: () => set({ novaCommandOpen: false }),

  toggleMissionControl: (force) =>
    set((s) => ({
      missionControlOpen: force ?? !s.missionControlOpen,
      novaCommandOpen: false,
      controlCenterOpen: false,
      notificationCenterOpen: false,
      contextMenu: null,
    })),

  toggleControlCenter: (force) =>
    set((s) => ({
      controlCenterOpen: force ?? !s.controlCenterOpen,
      notificationCenterOpen: false,
      novaCommandOpen: false,
      contextMenu: null,
    })),

  toggleNotificationCenter: (force) =>
    set((s) => {
      const next = force ?? !s.notificationCenterOpen;
      return {
        notificationCenterOpen: next,
        controlCenterOpen: false,
        novaCommandOpen: false,
        contextMenu: null,
        notifications: next ? s.notifications.map((n) => ({ ...n, read: true })) : s.notifications,
      };
    }),

  toggleDropShelf: (force) =>
    set((s) => ({
      dropShelfOpen: force ?? !s.dropShelfOpen,
      controlCenterOpen: false,
      notificationCenterOpen: false,
    })),

  setQuickLookPath: (path) => set({ quickLookPath: path }),

  closeAllPopovers: () =>
    set({
      novaCommandOpen: false,
      controlCenterOpen: false,
      notificationCenterOpen: false,
      contextMenu: null,
      quickLookPath: null,
    }),

  flashPillHud: (banner, durationMs = 2200) => {
    if (hudTimeout !== null && typeof window !== 'undefined') {
      window.clearTimeout(hudTimeout);
    }
    const id = `hud-${Date.now()}`;
    set({ pillHud: { ...banner, id } });
    if (typeof window !== 'undefined') {
      hudTimeout = window.setTimeout(() => {
        if (get().pillHud?.id === id) {
          set({ pillHud: null });
        }
      }, durationMs);
    }
  },

  pushNotification: (n) => {
    const dnd = useSettingsStore.getState().doNotDisturb;
    const item: OsNotification = {
      ...n,
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      createdAt: Date.now(),
      read: false,
    };
    set((s) => ({ notifications: [item, ...s.notifications].slice(0, 40) }));
    if (!dnd) {
      soundEngine.notify();
      get().flashPillHud({ icon: 'sparkles', label: n.title, sublabel: n.body }, 2600);
    }
  },

  markAllNotificationsRead: () =>
    set((s) => ({ notifications: s.notifications.map((n) => ({ ...n, read: true })) })),

  dismissNotification: (id) =>
    set((s) => ({ notifications: s.notifications.filter((n) => n.id !== id) })),

  clearNotifications: () => set({ notifications: [] }),

  copyToClipboard: (text, source = 'macOS') => {
    if (!text.trim()) return;
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      void navigator.clipboard.writeText(text).catch(() => {});
    }
    const item: ClipboardItem = {
      id: `clip-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      text,
      source,
      createdAt: Date.now(),
    };
    set((s) => ({
      clipboardHistory: [
        item,
        ...s.clipboardHistory.filter((c) => c.text !== text),
      ].slice(0, 30),
    }));
    get().flashPillHud({ icon: 'check', label: 'Copied to Clipboard', sublabel: source }, 1600);
  },

  removeClipboardItem: (id) =>
    set((s) => ({ clipboardHistory: s.clipboardHistory.filter((c) => c.id !== id) })),

  addToDropShelf: (item) => {
    const existing = get().dropShelfItems.find(
      (d) => item.filePath && d.filePath === item.filePath
    );
    if (existing) {
      set({ dropShelfOpen: true });
      return;
    }
    const created: DropShelfItem = {
      ...item,
      id: `shelf-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      addedAt: Date.now(),
    };
    soundEngine.pop();
    set((s) => ({
      dropShelfItems: [created, ...s.dropShelfItems],
      dropShelfOpen: true,
    }));
    get().flashPillHud({ icon: 'shelf', label: 'Added to Drop Shelf', sublabel: item.label }, 1800);
  },

  removeFromDropShelf: (id) =>
    set((s) => ({ dropShelfItems: s.dropShelfItems.filter((i) => i.id !== id) })),

  clearDropShelf: () => set({ dropShelfItems: [] }),

  toggleWidget: (type) => {
    const existing = get().widgets.find((w) => w.type === type);
    if (existing) {
      set((s) => ({ widgets: s.widgets.filter((w) => w.type !== type) }));
    } else {
      const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
      const count = get().widgets.length;
      set((s) => ({
        widgets: [
          ...s.widgets,
          {
            id: `w-${type}-${Date.now()}`,
            type,
            x: Math.max(48, vw - 330),
            y: 44 + (count % 4) * 164,
          },
        ],
      }));
    }
  },

  moveWidget: (id, x, y) => {
    const snappedX = Math.round(x / 12) * 12;
    const snappedY = Math.max(34, Math.round(y / 12) * 12);
    set((s) => ({
      widgets: s.widgets.map((w) => (w.id === id ? { ...w, x: snappedX, y: snappedY } : w)),
    }));
  },

  startTimer: (seconds, label = 'Timer') => {
    set({
      timerRunning: true,
      timerRemainingSec: seconds,
      timerTotalSec: seconds,
      timerLabel: label,
    });
  },

  pauseTimer: () => set({ timerRunning: false }),

  resetTimer: (seconds) =>
    set((s) => ({
      timerRunning: false,
      timerRemainingSec: seconds ?? s.timerTotalSec,
      timerTotalSec: seconds ?? s.timerTotalSec,
    })),

  tickTimer: () => {
    const st = get();
    if (!st.timerRunning) return;
    if (st.timerRemainingSec <= 1) {
      set({ timerRunning: false, timerRemainingSec: 0 });
      soundEngine.timerComplete();
      get().pushNotification({
        appId: 'clock',
        title: `${st.timerLabel} Done`,
        body: 'Your Clock timer has finished.',
      });
    } else {
      set({ timerRemainingSec: st.timerRemainingSec - 1 });
    }
  },

  openContextMenu: (x, y, items, title) => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const clampedX = Math.min(x, vw - 240);
    const clampedY = Math.min(y, vh - Math.min(380, items.length * 34 + 36));
    set({
      contextMenu: { x: Math.max(6, clampedX), y: Math.max(28, clampedY), items, title },
    });
  },

  closeContextMenu: () => set({ contextMenu: null }),
}));

/**
 * Opens any VFS node in the appropriate macOS 27 application.
 */
export function openVfsNode(node: VfsNode): void {
  const wm = useWmStore.getState();
  if (node.type === 'folder') {
    wm.openApp('files', { filePath: node.path, title: node.name });
    return;
  }
  if (node.mimeType === 'audio/x-nova-track') {
    try {
      const parsed = JSON.parse(node.content) as { trackId?: string };
      if (parsed.trackId) {
        useMusicStore.getState().playTrack(parsed.trackId);
      }
    } catch {
      // ignore malformed track metadata
    }
    wm.openApp('music');
    return;
  }
  if (node.mimeType.startsWith('image/')) {
    wm.openApp('photos', { filePath: node.path, title: node.name });
    return;
  }
  if (node.mimeType === 'text/html') {
    wm.openApp('safari', { filePath: `vfs://${node.path}`, title: node.name });
    return;
  }
  if (node.mimeType === 'text/markdown') {
    if (node.path.includes('/Notes/')) {
      wm.openApp('notes', { filePath: node.path, title: node.name });
    } else {
      wm.openApp('code', { filePath: node.path, title: node.name });
    }
    return;
  }
  if (
    node.mimeType === 'text/css' ||
    node.mimeType === 'text/typescript' ||
    node.mimeType === 'text/javascript' ||
    node.mimeType === 'application/json' ||
    node.mimeType === 'text/plain'
  ) {
    wm.openApp('code', { filePath: node.path, title: node.name });
    return;
  }
  wm.openApp('notes', { filePath: node.path, title: node.name });
}
