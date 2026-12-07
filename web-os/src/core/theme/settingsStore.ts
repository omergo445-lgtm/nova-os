import { create } from 'zustand';
import {
  WALLPAPER_PRESETS,
  type GlassVariant,
  type ThemeMode,
  type WallpaperPreset,
  solveAdaptiveGlass,
  applyAdaptiveGlassToDom,
  extractImagePalette,
} from './adaptiveGlass';

const STORAGE_KEY = 'macos27-settings-v1';

export interface NovaSettingsState {
  userName: string;
  theme: ThemeMode;
  glassVariant: GlassVariant;
  accentMode: 'auto' | 'custom';
  customAccentHex: string;
  glassBlurPx: number;
  tintStrength: number;
  scrimBoost: number;
  refractionScale: number;
  wallpaperId: string;
  customWallpapers: WallpaperPreset[];
  animatedWallpapers: boolean;
  brightness: number; // 45..100
  nightShift: number; // 0..60
  dockIconSize: number; // 40..64
  dockMagnification: boolean;
  dockAutoHide: boolean;
  stageRailOpen: boolean;
  showDesktopWidgets: boolean;
  uiSoundsEnabled: boolean;
  masterVolume: number; // 0..100
  doNotDisturb: boolean;
  wifiEnabled: boolean;
  bluetoothEnabled: boolean;
  autoUnlockOnStartup: boolean;

  updateSettings: (patch: Partial<NovaSettingsState>) => void;
  setWallpaperById: (id: string) => void;
  addCustomWallpaper: (name: string, dataUrl: string) => Promise<string>;
  getActiveWallpaper: () => WallpaperPreset;
  syncDomTheme: () => void;
  resetSettings: () => void;
}

const DEFAULT_SETTINGS = {
  userName: 'Mac User',
  theme: 'dark' as ThemeMode,
  glassVariant: 'clear' as GlassVariant,
  accentMode: 'auto' as const,
  customAccentHex: '#007AFF',
  glassBlurPx: 34,
  tintStrength: 0.10,
  scrimBoost: 0,
  refractionScale: 5,
  wallpaperId: 'macos27-tahoe',
  customWallpapers: [] as WallpaperPreset[],
  animatedWallpapers: true,
  brightness: 100,
  nightShift: 0,
  dockIconSize: 48,
  dockMagnification: true,
  dockAutoHide: false,
  stageRailOpen: false,
  showDesktopWidgets: true,
  uiSoundsEnabled: true,
  masterVolume: 75,
  doNotDisturb: false,
  wifiEnabled: true,
  bluetoothEnabled: true,
  autoUnlockOnStartup: false,
};

function loadInitialSettings() {
  if (typeof localStorage === 'undefined') return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettingsSnapshot(state: NovaSettingsState) {
  if (typeof localStorage === 'undefined') return;
  try {
    const {
      updateSettings: _u,
      setWallpaperById: _s,
      addCustomWallpaper: _a,
      getActiveWallpaper: _g,
      syncDomTheme: _d,
      resetSettings: _r,
      ...serializable
    } = state;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializable));
  } catch {
    // Ignore storage quota errors
  }
}

export const useSettingsStore = create<NovaSettingsState>((set, get) => ({
  ...loadInitialSettings(),

  getActiveWallpaper: () => {
    const { wallpaperId, customWallpapers } = get();
    return (
      WALLPAPER_PRESETS.find((w) => w.id === wallpaperId) ??
      customWallpapers.find((w) => w.id === wallpaperId) ??
      WALLPAPER_PRESETS[0]
    );
  },

  syncDomTheme: () => {
    const state = get();
    const wp = state.getActiveWallpaper();
    const solved = solveAdaptiveGlass({
      theme: state.theme,
      glassVariant: state.glassVariant,
      wallpaperLuminance: wp.luminance,
      tintRgb: wp.tintRgb,
      accentMode: state.accentMode,
      customAccentHex: state.customAccentHex,
      glassBlurPx: state.glassBlurPx,
      tintStrength: state.tintStrength,
      scrimBoost: state.scrimBoost,
      refractionScale: state.refractionScale,
    });
    applyAdaptiveGlassToDom(state.theme, solved, state.glassVariant);
  },

  updateSettings: (patch) => {
    set((prev) => {
      const next = { ...prev, ...patch };
      saveSettingsSnapshot(next);
      return next;
    });
    get().syncDomTheme();
  },

  setWallpaperById: (id) => {
    get().updateSettings({ wallpaperId: id });
  },

  addCustomWallpaper: async (name, dataUrl) => {
    const palette = await extractImagePalette(dataUrl);
    const id = `custom-wp-${Date.now()}`;
    const customWp: WallpaperPreset = {
      id,
      name,
      subtitle: 'Custom photo • Liquid Glass adaptive tint',
      kind: 'custom',
      colors: ['#0c3559', '#1d6fa5', '#3b5bdb', '#09233d'],
      tintRgb: palette.tintRgb,
      luminance: palette.luminance,
      customDataUrl: dataUrl,
    };
    const nextCustom = [customWp, ...get().customWallpapers.slice(0, 5)];
    get().updateSettings({
      customWallpapers: nextCustom,
      wallpaperId: id,
    });
    return id;
  },

  resetSettings: () => {
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(STORAGE_KEY);
    }
    set({ ...DEFAULT_SETTINGS });
    get().syncDomTheme();
  },
}));
