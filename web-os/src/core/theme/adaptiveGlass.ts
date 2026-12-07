export type ThemeMode = 'light' | 'dark' | 'midnight';
export type GlassVariant = 'clear' | 'tinted';

export interface WallpaperPreset {
  id: string;
  name: string;
  subtitle: string;
  kind: 'shader' | 'custom';
  colors: [string, string, string, string];
  tintRgb: [number, number, number];
  luminance: number; // 0..1 relative luminance
  customDataUrl?: string;
}

export const WALLPAPER_PRESETS: WallpaperPreset[] = [
  {
    id: 'macos27-tahoe',
    name: 'macOS Tahoe',
    subtitle: 'Lake Tahoe Sierra peaks & alpine Liquid Glass reflections',
    kind: 'shader',
    colors: ['#0c3559', '#1d6fa5', '#4fa3d1', '#09233d'],
    tintRgb: [10, 132, 255],
    luminance: 0.34,
  },
  {
    id: 'macos27-iridescence',
    name: 'Liquid Glass Iridescence',
    subtitle: 'Refractive prism caustics & translucent Tahoe glass',
    kind: 'shader',
    colors: ['#182449', '#3b5bdb', '#66d9e8', '#5f3dc4'],
    tintRgb: [0, 122, 255],
    luminance: 0.42,
  },
  {
    id: 'sequoia-sunrise',
    name: 'Sequoia Sunrise',
    subtitle: 'Golden sunlit Sierra forest ridges & morning mist',
    kind: 'shader',
    colors: ['#1b2a38', '#3c5368', '#e88d4f', '#122229'],
    tintRgb: [255, 149, 0],
    luminance: 0.36,
  },
  {
    id: 'sonoma-horizon',
    name: 'Sonoma Horizon',
    subtitle: 'Rolling California vineyard hills at golden dusk',
    kind: 'shader',
    colors: ['#1e3557', '#4a7c9b', '#f2a65a', '#284b3e'],
    tintRgb: [52, 199, 89],
    luminance: 0.44,
  },
  {
    id: 'studio-pro',
    name: 'Studio Pro',
    subtitle: 'Space-black & brushed titanium studio gradient',
    kind: 'shader',
    colors: ['#0d1017', '#1c212b', '#2b3240', '#090b10'],
    tintRgb: [10, 132, 255],
    luminance: 0.12,
  },
];

export interface AdaptiveGlassInput {
  theme: ThemeMode;
  glassVariant?: GlassVariant;
  wallpaperLuminance: number; // 0..1
  tintRgb: [number, number, number];
  accentMode: 'auto' | 'custom';
  customAccentHex: string;
  glassBlurPx: number;
  tintStrength: number; // 0..0.45
  scrimBoost: number; // -0.15..+0.25
  refractionScale: number; // 0..14
}

export interface AdaptiveGlassOutput {
  scrimAlpha: number;
  tintRgb: [number, number, number];
  accentHex: string;
  accentRgb: [number, number, number];
  specularTop: number;
  specularRim: number;
  blurPx: number;
  tintStrength: number;
  refractionScale: number;
}

export function hexToRgb(hex: string): [number, number, number] {
  const cleaned = hex.replace('#', '').trim();
  if (cleaned.length === 3) {
    return [
      parseInt(cleaned[0] + cleaned[0], 16) || 0,
      parseInt(cleaned[1] + cleaned[1], 16) || 122,
      parseInt(cleaned[2] + cleaned[2], 16) || 255,
    ];
  }
  const num = parseInt(cleaned.slice(0, 6), 16);
  if (Number.isNaN(num)) return [0, 122, 255];
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

export function rgbToHex([r, g, b]: [number, number, number]): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

export function computeRelativeLuminance([r, g, b]: [number, number, number]): number {
  const chan = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * chan(r) + 0.7152 * chan(g) + 0.0722 * chan(b);
}

/**
 * Solves macOS 27 Tahoe Liquid Glass parameters (Clear vs Tinted) so surfaces preserve
 * authentic optical vibrancy and crisp WCAG legibility across Light, Dark, and Midnight modes.
 */
export function solveAdaptiveGlass(input: AdaptiveGlassInput): AdaptiveGlassOutput {
  const lum = Math.max(0, Math.min(1, input.wallpaperLuminance));
  const variantBoost = input.glassVariant === 'tinted' ? 0.14 : 0;
  let baseScrim: number;
  let specularTop: number;
  let specularRim: number;

  if (input.theme === 'light') {
    baseScrim = 0.70 + (1 - lum) * 0.12 + variantBoost;
    specularTop = input.glassVariant === 'tinted' ? 0.76 : 0.88;
    specularRim = input.glassVariant === 'tinted' ? 0.48 : 0.62;
  } else if (input.theme === 'midnight') {
    baseScrim = 0.74 + lum * 0.16 + variantBoost * 0.8;
    specularTop = 0.36;
    specularRim = 0.20;
  } else {
    // Dark mode: raise scrim automatically over bright daylight backdrops
    baseScrim = 0.58 + lum * 0.24 + variantBoost;
    specularTop = input.glassVariant === 'tinted' ? 0.30 : 0.38;
    specularRim = input.glassVariant === 'tinted' ? 0.16 : 0.22;
  }

  const scrimAlpha = Number(
    Math.max(0.42, Math.min(0.94, baseScrim + input.scrimBoost)).toFixed(3)
  );

  const defaultAppleAccent: [number, number, number] =
    input.theme === 'light' ? [0, 122, 255] : [10, 132, 255];

  const accentRgb: [number, number, number] =
    input.accentMode === 'auto' ? defaultAppleAccent : hexToRgb(input.customAccentHex);
  const accentHex =
    input.accentMode === 'auto' ? rgbToHex(defaultAppleAccent) : input.customAccentHex;

  const effectiveTintStrength =
    input.glassVariant === 'tinted'
      ? Math.max(0, Math.min(0.42, input.tintStrength * 0.65))
      : Math.max(0, Math.min(0.42, input.tintStrength));

  return {
    scrimAlpha,
    tintRgb: input.tintRgb,
    accentHex,
    accentRgb,
    specularTop,
    specularRim,
    blurPx: Math.max(12, Math.min(60, Math.round(input.glassBlurPx))),
    tintStrength: effectiveTintStrength,
    refractionScale: Math.max(0, Math.min(16, input.refractionScale)),
  };
}

export function applyAdaptiveGlassToDom(
  theme: ThemeMode,
  solved: AdaptiveGlassOutput,
  glassVariant: GlassVariant = 'clear'
): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', theme);
  root.setAttribute('data-glass-variant', glassVariant);
  root.style.setProperty('--nova-scrim-alpha', String(solved.scrimAlpha));
  root.style.setProperty('--nova-tint-r', String(solved.tintRgb[0]));
  root.style.setProperty('--nova-tint-g', String(solved.tintRgb[1]));
  root.style.setProperty('--nova-tint-b', String(solved.tintRgb[2]));
  root.style.setProperty('--nova-tint-strength', String(solved.tintStrength));
  root.style.setProperty('--nova-accent', solved.accentHex);
  root.style.setProperty(
    '--nova-accent-rgb',
    `${solved.accentRgb[0]}, ${solved.accentRgb[1]}, ${solved.accentRgb[2]}`
  );
  root.style.setProperty('--nova-glass-blur', `${solved.blurPx}px`);
  root.style.setProperty('--nova-specular-top', String(solved.specularTop));
  root.style.setProperty('--nova-specular-rim', String(solved.specularRim));
}

export async function extractImagePalette(
  dataUrl: string
): Promise<{ tintRgb: [number, number, number]; luminance: number }> {
  if (typeof document === 'undefined' || typeof Image === 'undefined') {
    return { tintRgb: [10, 132, 255], luminance: 0.34 };
  }
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 24;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve({ tintRgb: [10, 132, 255], luminance: 0.34 });
          return;
        }
        ctx.drawImage(img, 0, 0, 24, 24);
        const data = ctx.getImageData(0, 0, 24, 24).data;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let lumSum = 0;
        let satBest = -1;
        let vibrant: [number, number, number] = [10, 132, 255];
        const count = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          rSum += r;
          gSum += g;
          bSum += b;
          lumSum += computeRelativeLuminance([r, g, b]);
          const max = Math.max(r, g, b);
          const min = Math.min(r, g, b);
          const sat = max === 0 ? 0 : (max - min) / max;
          if (sat > satBest && max > 60) {
            satBest = sat;
            vibrant = [r, g, b];
          }
        }
        const avgRgb: [number, number, number] = [
          Math.round(rSum / count),
          Math.round(gSum / count),
          Math.round(bSum / count),
        ];
        resolve({
          tintRgb: satBest > 0.2 ? vibrant : avgRgb,
          luminance: Number((lumSum / count).toFixed(3)),
        });
      } catch {
        resolve({ tintRgb: [10, 132, 255], luminance: 0.34 });
      }
    };
    img.onerror = () => resolve({ tintRgb: [10, 132, 255], luminance: 0.34 });
    img.src = dataUrl;
  });
}
