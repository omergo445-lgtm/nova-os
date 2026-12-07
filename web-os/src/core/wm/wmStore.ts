import { create } from 'zustand';
import type { AppId, SnapZone, WindowFrame, WindowTab, WorkspaceSpace } from './types';
import { computeSnapRect } from './snapEngine';

export const APP_TITLES: Record<AppId, string> = {
  files: 'Finder',
  safari: 'Safari',
  messages: 'Messages',
  mail: 'Mail',
  photos: 'Photos',
  music: 'Music',
  calendar: 'Calendar',
  weather: 'Weather',
  notes: 'Notes',
  sketch: 'Freeform',
  code: 'TextEdit',
  calculator: 'Calculator',
  clock: 'Clock',
  terminal: 'Terminal',
  monitor: 'Activity Monitor',
  settings: 'System Settings',
};

export const APP_DEFAULT_SIZES: Record<AppId, { w: number; h: number }> = {
  files: { w: 900, h: 560 },
  safari: { w: 1020, h: 640 },
  messages: { w: 820, h: 560 },
  mail: { w: 980, h: 600 },
  photos: { w: 920, h: 580 },
  music: { w: 940, h: 580 },
  calendar: { w: 920, h: 600 },
  weather: { w: 860, h: 580 },
  notes: { w: 880, h: 560 },
  sketch: { w: 920, h: 600 },
  code: { w: 900, h: 580 },
  calculator: { w: 300, h: 460 },
  clock: { w: 720, h: 500 },
  terminal: { w: 740, h: 470 },
  monitor: { w: 840, h: 540 },
  settings: { w: 780, h: 580 },
};

const INITIAL_SPACES: WorkspaceSpace[] = [
  { id: 'space-1', name: 'Desktop 1' },
  { id: 'space-2', name: 'Desktop 2' },
  { id: 'space-3', name: 'Desktop 3' },
];

export interface WmState {
  spaces: WorkspaceSpace[];
  activeSpaceId: string;
  frames: WindowFrame[];
  focusedFrameId: string | null;
  topZ: number;
  activeSnapPreview: SnapZone | null;
  mergeHoverTargetFrameId: string | null;

  openApp: (
    appId: AppId,
    opts?: { filePath?: string; title?: string; forceNewWindow?: boolean; spaceId?: string }
  ) => string;
  closeFrame: (frameId: string) => void;
  closeTab: (frameId: string, tabId: string) => void;
  focusFrame: (frameId: string) => void;
  setActiveTab: (frameId: string, tabId: string) => void;
  updateTabTitle: (frameId: string, tabId: string, title: string, filePath?: string) => void;
  minimizeFrame: (frameId: string) => void;
  togglePinFrame: (frameId: string) => void;
  moveFrame: (frameId: string, x: number, y: number) => void;
  resizeFrame: (frameId: string, x: number, y: number, w: number, h: number) => void;
  snapFrame: (
    frameId: string,
    zone: SnapZone,
    viewportW: number,
    viewportH: number,
    stageRailOpen: boolean,
    dockAutoHide?: boolean
  ) => void;
  toggleMaximizeFrame: (
    frameId: string,
    viewportW: number,
    viewportH: number,
    stageRailOpen: boolean,
    dockAutoHide?: boolean
  ) => void;
  setSnapPreview: (zone: SnapZone | null) => void;
  setMergeHoverTarget: (frameId: string | null) => void;

  // Cross-App Window Tab-Groups
  mergeFramesIntoTabs: (sourceFrameId: string, targetFrameId: string) => void;
  detachTabToWindow: (frameId: string, tabId: string, x?: number, y?: number) => string | null;

  // Collapsible Stage Rail
  parkFrameToStage: (frameId: string) => void;
  activateFromStage: (frameId: string, combineWithCurrent?: boolean) => void;

  // Virtual Workspaces (Spaces)
  switchSpace: (spaceId: string) => void;
  switchRelativeSpace: (delta: -1 | 1) => void;
  createSpace: (name?: string) => string;
  renameSpace: (spaceId: string, name: string) => void;
  deleteSpace: (spaceId: string) => void;
  moveFrameToSpace: (frameId: string, targetSpaceId: string) => void;
  resetWm: () => void;
}

function makeInitialFrames(): WindowFrame[] {
  const finderTab: WindowTab = {
    id: 'tab-initial-finder',
    appId: 'files',
    title: 'Desktop',
    filePath: '/Users/nova/Desktop',
  };
  return [
    {
      id: 'frame-welcome',
      spaceId: 'space-1',
      x: 156,
      y: 72,
      w: 880,
      h: 540,
      zIndex: 10,
      minimized: false,
      maximized: false,
      snappedZone: null,
      pinned: false,
      parkedInStage: false,
      tabs: [finderTab],
      activeTabId: finderTab.id,
    },
  ];
}

export const useWmStore = create<WmState>((set, get) => ({
  spaces: INITIAL_SPACES,
  activeSpaceId: 'space-1',
  frames: makeInitialFrames(),
  focusedFrameId: 'frame-welcome',
  topZ: 12,
  activeSnapPreview: null,
  mergeHoverTargetFrameId: null,

  openApp: (appId, opts) => {
    const state = get();
    const targetSpace = opts?.spaceId ?? state.activeSpaceId;

    if (!opts?.forceNewWindow) {
      const existing = state.frames.find(
        (f) =>
          f.spaceId === targetSpace &&
          f.tabs.some(
            (t) => t.appId === appId && (!opts?.filePath || t.filePath === opts.filePath)
          )
      );
      if (existing) {
        const matchingTab =
          existing.tabs.find(
            (t) => t.appId === appId && (!opts?.filePath || t.filePath === opts.filePath)
          ) ?? existing.tabs[0];
        const nextZ = state.topZ + 1;
        set({
          activeSpaceId: targetSpace,
          topZ: nextZ,
          focusedFrameId: existing.id,
          frames: state.frames.map((f) =>
            f.id === existing.id
              ? {
                  ...f,
                  minimized: false,
                  parkedInStage: false,
                  activeTabId: matchingTab.id,
                  zIndex: nextZ,
                }
              : f
          ),
        });
        return existing.id;
      }

      // If app is already open and filePath was passed (e.g. opening another file/folder in TextEdit or Finder), open a new tab inside that app's window
      if (opts?.filePath && (appId === 'code' || appId === 'files')) {
        const hostFrame = state.frames.find(
          (f) => f.spaceId === targetSpace && f.tabs.some((t) => t.appId === appId)
        );
        if (hostFrame) {
          const newTab: WindowTab = {
            id: `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            appId,
            title: opts.title ?? opts.filePath.split('/').pop() ?? APP_TITLES[appId],
            filePath: opts.filePath,
          };
          const nextZ = state.topZ + 1;
          set({
            activeSpaceId: targetSpace,
            topZ: nextZ,
            focusedFrameId: hostFrame.id,
            frames: state.frames.map((f) =>
              f.id === hostFrame.id
                ? {
                    ...f,
                    minimized: false,
                    parkedInStage: false,
                    tabs: [...f.tabs, newTab],
                    activeTabId: newTab.id,
                    zIndex: nextZ,
                  }
                : f
            ),
          });
          return hostFrame.id;
        }
      }
    }

    const defSize = APP_DEFAULT_SIZES[appId];
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
    const w = Math.min(defSize.w, vw - 36);
    const h = Math.min(defSize.h, vh - 124);
    const offset = (state.frames.filter((f) => f.spaceId === targetSpace).length % 6) * 26;
    const x = Math.max(20, Math.min(vw - w - 20, Math.round((vw - w) / 2 - 48 + offset)));
    const y = Math.max(38, Math.min(vh - h - 86, Math.round((vh - h) / 2 - 22 + offset)));

    const tabId = `tab-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const frameId = `frame-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextZ = state.topZ + 1;

    const newFrame: WindowFrame = {
      id: frameId,
      spaceId: targetSpace,
      x,
      y,
      w,
      h,
      zIndex: nextZ,
      minimized: false,
      maximized: false,
      snappedZone: null,
      pinned: false,
      parkedInStage: false,
      tabs: [
        {
          id: tabId,
          appId,
          title: opts?.title ?? APP_TITLES[appId],
          filePath: opts?.filePath,
        },
      ],
      activeTabId: tabId,
    };

    set({
      activeSpaceId: targetSpace,
      topZ: nextZ,
      focusedFrameId: frameId,
      frames: [...state.frames, newFrame],
    });
    return frameId;
  },

  closeFrame: (frameId) => {
    const state = get();
    const remaining = state.frames.filter((f) => f.id !== frameId);
    const visibleInSpace = remaining
      .filter((f) => f.spaceId === state.activeSpaceId && !f.minimized && !f.parkedInStage)
      .sort((a, b) => b.zIndex - a.zIndex);
    set({
      frames: remaining,
      focusedFrameId:
        state.focusedFrameId === frameId ? (visibleInSpace[0]?.id ?? null) : state.focusedFrameId,
    });
  },

  closeTab: (frameId, tabId) => {
    const frame = get().frames.find((f) => f.id === frameId);
    if (!frame) return;
    if (frame.tabs.length <= 1) {
      get().closeFrame(frameId);
      return;
    }
    const nextTabs = frame.tabs.filter((t) => t.id !== tabId);
    const nextActive =
      frame.activeTabId === tabId ? nextTabs[nextTabs.length - 1].id : frame.activeTabId;
    set({
      frames: get().frames.map((f) =>
        f.id === frameId ? { ...f, tabs: nextTabs, activeTabId: nextActive } : f
      ),
    });
  },

  focusFrame: (frameId) => {
    const state = get();
    const target = state.frames.find((f) => f.id === frameId);
    if (!target) return;
    const nextZ = state.topZ + 1;
    set({
      topZ: nextZ,
      focusedFrameId: frameId,
      activeSpaceId: target.spaceId,
      frames: state.frames.map((f) =>
        f.id === frameId
          ? { ...f, minimized: false, parkedInStage: false, zIndex: nextZ }
          : f
      ),
    });
  },

  setActiveTab: (frameId, tabId) => {
    const nextZ = get().topZ + 1;
    set({
      topZ: nextZ,
      focusedFrameId: frameId,
      frames: get().frames.map((f) =>
        f.id === frameId ? { ...f, activeTabId: tabId, zIndex: nextZ } : f
      ),
    });
  },

  updateTabTitle: (frameId, tabId, title, filePath) => {
    set({
      frames: get().frames.map((f) =>
        f.id === frameId
          ? {
              ...f,
              tabs: f.tabs.map((t) =>
                t.id === tabId ? { ...t, title, filePath: filePath ?? t.filePath } : t
              ),
            }
          : f
      ),
    });
  },

  minimizeFrame: (frameId) => {
    const state = get();
    const nextFrames = state.frames.map((f) =>
      f.id === frameId ? { ...f, minimized: true } : f
    );
    const fallback = nextFrames
      .filter((f) => f.spaceId === state.activeSpaceId && !f.minimized && !f.parkedInStage)
      .sort((a, b) => b.zIndex - a.zIndex)[0];
    set({
      frames: nextFrames,
      focusedFrameId: state.focusedFrameId === frameId ? (fallback?.id ?? null) : state.focusedFrameId,
    });
  },

  togglePinFrame: (frameId) => {
    set({
      frames: get().frames.map((f) => (f.id === frameId ? { ...f, pinned: !f.pinned } : f)),
    });
  },

  moveFrame: (frameId, x, y) => {
    set({
      frames: get().frames.map((f) => {
        if (f.id !== frameId) return f;
        // Unsnap when user drags a snapped/maximized window away
        if (f.maximized || f.snappedZone) {
          const restoredW = f.restoreRect?.w ?? f.w;
          const restoredH = f.restoreRect?.h ?? f.h;
          return {
            ...f,
            x,
            y: Math.max(26, y),
            w: restoredW,
            h: restoredH,
            maximized: false,
            snappedZone: null,
          };
        }
        return { ...f, x, y: Math.max(26, y) };
      }),
    });
  },

  resizeFrame: (frameId, x, y, w, h) => {
    set({
      frames: get().frames.map((f) =>
        f.id === frameId
          ? {
              ...f,
              x,
              y: Math.max(26, y),
              w: Math.max(280, w),
              h: Math.max(220, h),
              maximized: false,
              snappedZone: null,
            }
          : f
      ),
    });
  },

  snapFrame: (frameId, zone, viewportW, viewportH, stageRailOpen, dockAutoHide = false) => {
    const rect = computeSnapRect(zone, viewportW, viewportH, stageRailOpen, dockAutoHide);
    const nextZ = get().topZ + 1;
    set({
      topZ: nextZ,
      focusedFrameId: frameId,
      activeSnapPreview: null,
      frames: get().frames.map((f) => {
        if (f.id !== frameId) return f;
        const restoreRect =
          !f.snappedZone && !f.maximized ? { x: f.x, y: f.y, w: f.w, h: f.h } : f.restoreRect;
        return {
          ...f,
          ...rect,
          restoreRect,
          snappedZone: zone,
          maximized: zone === 'maximize',
          minimized: false,
          parkedInStage: false,
          zIndex: nextZ,
        };
      }),
    });
  },

  toggleMaximizeFrame: (frameId, viewportW, viewportH, stageRailOpen, dockAutoHide = false) => {
    const target = get().frames.find((f) => f.id === frameId);
    if (!target) return;
    if (target.maximized || target.snappedZone === 'maximize') {
      const r = target.restoreRect ?? { x: 156, y: 72, w: 880, h: 540 };
      set({
        frames: get().frames.map((f) =>
          f.id === frameId
            ? { ...f, ...r, maximized: false, snappedZone: null }
            : f
        ),
      });
    } else {
      get().snapFrame(frameId, 'maximize', viewportW, viewportH, stageRailOpen, dockAutoHide);
    }
  },

  setSnapPreview: (zone) => set({ activeSnapPreview: zone }),
  setMergeHoverTarget: (frameId) => set({ mergeHoverTargetFrameId: frameId }),

  mergeFramesIntoTabs: (sourceFrameId, targetFrameId) => {
    if (sourceFrameId === targetFrameId) return;
    const state = get();
    const source = state.frames.find((f) => f.id === sourceFrameId);
    const target = state.frames.find((f) => f.id === targetFrameId);
    if (!source || !target) return;

    const mergedTabs = [...target.tabs, ...source.tabs];
    const nextZ = state.topZ + 1;

    set({
      topZ: nextZ,
      focusedFrameId: targetFrameId,
      mergeHoverTargetFrameId: null,
      frames: state.frames
        .filter((f) => f.id !== sourceFrameId)
        .map((f) =>
          f.id === targetFrameId
            ? {
                ...f,
                tabs: mergedTabs,
                activeTabId: source.activeTabId,
                minimized: false,
                parkedInStage: false,
                zIndex: nextZ,
              }
            : f
        ),
    });
  },

  detachTabToWindow: (frameId, tabId, x, y) => {
    const state = get();
    const frame = state.frames.find((f) => f.id === frameId);
    if (!frame || frame.tabs.length <= 1) return null;
    const tab = frame.tabs.find((t) => t.id === tabId);
    if (!tab) return null;

    const remainingTabs = frame.tabs.filter((t) => t.id !== tabId);
    const nextActive =
      frame.activeTabId === tabId ? remainingTabs[0].id : frame.activeTabId;
    const newFrameId = `frame-detached-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const nextZ = state.topZ + 1;

    const newFrame: WindowFrame = {
      id: newFrameId,
      spaceId: frame.spaceId,
      x: x ?? frame.x + 36,
      y: Math.max(32, y ?? frame.y + 32),
      w: Math.min(frame.w, 860),
      h: Math.min(frame.h, 560),
      zIndex: nextZ,
      minimized: false,
      maximized: false,
      snappedZone: null,
      pinned: false,
      parkedInStage: false,
      tabs: [tab],
      activeTabId: tab.id,
    };

    set({
      topZ: nextZ,
      focusedFrameId: newFrameId,
      frames: [
        ...state.frames.map((f) =>
          f.id === frameId ? { ...f, tabs: remainingTabs, activeTabId: nextActive } : f
        ),
        newFrame,
      ],
    });
    return newFrameId;
  },

  parkFrameToStage: (frameId) => {
    const state = get();
    const nextFrames = state.frames.map((f) =>
      f.id === frameId ? { ...f, parkedInStage: true } : f
    );
    const fallback = nextFrames
      .filter((f) => f.spaceId === state.activeSpaceId && !f.minimized && !f.parkedInStage)
      .sort((a, b) => b.zIndex - a.zIndex)[0];
    set({
      frames: nextFrames,
      focusedFrameId: state.focusedFrameId === frameId ? (fallback?.id ?? null) : state.focusedFrameId,
    });
  },

  activateFromStage: (frameId, combineWithCurrent = false) => {
    const state = get();
    const target = state.frames.find((f) => f.id === frameId);
    if (!target) return;
    const nextZ = state.topZ + 1;
    set({
      topZ: nextZ,
      focusedFrameId: frameId,
      frames: state.frames.map((f) => {
        if (f.id === frameId) {
          return { ...f, parkedInStage: false, minimized: false, zIndex: nextZ };
        }
        // Classic Stage Manager swap: park currently active unpinned windows unless combining
        if (
          !combineWithCurrent &&
          f.spaceId === state.activeSpaceId &&
          !f.minimized &&
          !f.parkedInStage &&
          !f.pinned
        ) {
          return { ...f, parkedInStage: true };
        }
        return f;
      }),
    });
  },

  switchSpace: (spaceId) => {
    const state = get();
    if (!state.spaces.some((s) => s.id === spaceId)) return;
    const topInSpace = state.frames
      .filter((f) => f.spaceId === spaceId && !f.minimized && !f.parkedInStage)
      .sort((a, b) => b.zIndex - a.zIndex)[0];
    set({
      activeSpaceId: spaceId,
      focusedFrameId: topInSpace?.id ?? null,
    });
  },

  switchRelativeSpace: (delta) => {
    const state = get();
    const idx = state.spaces.findIndex((s) => s.id === state.activeSpaceId);
    if (idx < 0) return;
    const nextIdx = (idx + delta + state.spaces.length) % state.spaces.length;
    get().switchSpace(state.spaces[nextIdx].id);
  },

  createSpace: (name) => {
    const state = get();
    const id = `space-${Date.now()}`;
    const label = name?.trim() || `Desktop ${state.spaces.length + 1}`;
    set({
      spaces: [...state.spaces, { id, name: label }],
      activeSpaceId: id,
      focusedFrameId: null,
    });
    return id;
  },

  renameSpace: (spaceId, name) => {
    const clean = name.trim();
    if (!clean) return;
    set({
      spaces: get().spaces.map((s) => (s.id === spaceId ? { ...s, name: clean } : s)),
    });
  },

  deleteSpace: (spaceId) => {
    const state = get();
    if (state.spaces.length <= 1) return;
    const remainingSpaces = state.spaces.filter((s) => s.id !== spaceId);
    const fallbackSpaceId = remainingSpaces[0].id;
    set({
      spaces: remainingSpaces,
      activeSpaceId: state.activeSpaceId === spaceId ? fallbackSpaceId : state.activeSpaceId,
      frames: state.frames.map((f) =>
        f.spaceId === spaceId ? { ...f, spaceId: fallbackSpaceId } : f
      ),
    });
  },

  moveFrameToSpace: (frameId, targetSpaceId) => {
    const state = get();
    if (!state.spaces.some((s) => s.id === targetSpaceId)) return;
    set({
      frames: state.frames.map((f) =>
        f.id === frameId ? { ...f, spaceId: targetSpaceId, minimized: false } : f
      ),
    });
  },

  resetWm: () => {
    set({
      spaces: INITIAL_SPACES,
      activeSpaceId: 'space-1',
      frames: makeInitialFrames(),
      focusedFrameId: 'frame-welcome',
      topZ: 12,
      activeSnapPreview: null,
      mergeHoverTargetFrameId: null,
    });
  },
}));
