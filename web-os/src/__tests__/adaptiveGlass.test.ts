import { describe, it, expect } from 'vitest';
import { solveAdaptiveGlass } from '../core/theme/adaptiveGlass';

describe('Adaptive Liquid Glass Legibility Solver', () => {
  it('increases dark-mode scrim opacity over bright wallpapers to preserve white text contrast', () => {
    const overDarkBackdrop = solveAdaptiveGlass({
      theme: 'dark',
      wallpaperLuminance: 0.1,
      tintRgb: [56, 189, 248],
      accentMode: 'auto',
      customAccentHex: '#38bdf8',
      glassBlurPx: 28,
      tintStrength: 0.16,
      scrimBoost: 0,
      refractionScale: 6,
    });

    const overBrightBackdrop = solveAdaptiveGlass({
      theme: 'dark',
      wallpaperLuminance: 0.85,
      tintRgb: [56, 189, 248],
      accentMode: 'auto',
      customAccentHex: '#38bdf8',
      glassBlurPx: 28,
      tintStrength: 0.16,
      scrimBoost: 0,
      refractionScale: 6,
    });

    expect(overBrightBackdrop.scrimAlpha).toBeGreaterThan(overDarkBackdrop.scrimAlpha);
  });
});
