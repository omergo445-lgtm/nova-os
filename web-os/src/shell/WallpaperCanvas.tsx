import React, { useEffect, useRef } from 'react';
import { useSettingsStore } from '../core/theme/settingsStore';

function drawTahoeScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const waterY = h * 0.59;

  // Crisp Sierra Nevada sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, waterY);
  sky.addColorStop(0, '#072247');
  sky.addColorStop(0.38, '#145DA0');
  sky.addColorStop(0.76, '#48A4DC');
  sky.addColorStop(0.94, '#9FD8F5');
  sky.addColorStop(1, '#F6D5B0');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, waterY + 2);

  // Subtle sun / alpine horizon radiance
  const sunGlow = ctx.createRadialGradient(w * 0.62, waterY * 0.86, 0, w * 0.62, waterY * 0.86, w * 0.45);
  sunGlow.addColorStop(0, 'rgba(255, 236, 200, 0.52)');
  sunGlow.addColorStop(0.45, 'rgba(135, 206, 250, 0.22)');
  sunGlow.addColorStop(1, 'rgba(20, 93, 160, 0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(0, 0, w, waterY);

  // Refractive macOS 27 Liquid Glass sky ribbon
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, h * 0.22);
  for (let x = 0; x <= w; x += 20) {
    const nx = x / w;
    const y =
      h * 0.24 +
      Math.sin(nx * 3.6 + t * 0.9) * (h * 0.055) +
      Math.cos(nx * 2.1 - t * 0.6) * (h * 0.035);
    ctx.lineTo(x, y);
  }
  for (let x = w; x >= 0; x -= 20) {
    const nx = x / w;
    const y =
      h * 0.36 +
      Math.sin(nx * 3.2 + t * 0.9 + 0.8) * (h * 0.065) +
      Math.cos(nx * 1.8 - t * 0.6) * (h * 0.04);
    ctx.lineTo(x, y);
  }
  ctx.closePath();
  const ribbonGrad = ctx.createLinearGradient(0, h * 0.14, w, h * 0.42);
  ribbonGrad.addColorStop(0, 'rgba(255, 255, 255, 0.04)');
  ribbonGrad.addColorStop(0.45, 'rgba(186, 230, 255, 0.20)');
  ribbonGrad.addColorStop(0.75, 'rgba(255, 255, 255, 0.26)');
  ribbonGrad.addColorStop(1, 'rgba(125, 211, 252, 0.06)');
  ctx.fillStyle = ribbonGrad;
  ctx.fill();
  ctx.restore();

  // Far snow-capped Sierra range
  const farPeaks = [
    [0, 0.53],
    [0.09, 0.44],
    [0.18, 0.48],
    [0.29, 0.37],
    [0.37, 0.42],
    [0.48, 0.34],
    [0.58, 0.43],
    [0.68, 0.39],
    [0.79, 0.33],
    [0.89, 0.41],
    [1.0, 0.38],
  ];
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  for (const [px, py] of farPeaks) {
    ctx.lineTo(px * w, py * h);
  }
  ctx.lineTo(w, waterY);
  ctx.closePath();
  const farGrad = ctx.createLinearGradient(0, h * 0.33, 0, waterY);
  farGrad.addColorStop(0, '#DCEEFF');
  farGrad.addColorStop(0.28, '#6A98C4');
  farGrad.addColorStop(1, '#2B547E');
  ctx.fillStyle = farGrad;
  ctx.fill();

  // Mid granite & alpine pine ridge
  const midPeaks = [
    [0, 0.56],
    [0.12, 0.49],
    [0.24, 0.53],
    [0.36, 0.45],
    [0.49, 0.52],
    [0.61, 0.48],
    [0.74, 0.44],
    [0.86, 0.50],
    [1.0, 0.46],
  ];
  ctx.beginPath();
  ctx.moveTo(0, waterY);
  for (const [px, py] of midPeaks) {
    ctx.lineTo(px * w, py * h);
  }
  ctx.lineTo(w, waterY);
  ctx.closePath();
  const midGrad = ctx.createLinearGradient(0, h * 0.44, 0, waterY);
  midGrad.addColorStop(0, '#274E78');
  midGrad.addColorStop(1, '#132E4F');
  ctx.fillStyle = midGrad;
  ctx.fill();

  // Foreground Emerald Bay pine headlands on left & right
  ctx.beginPath();
  ctx.moveTo(0, waterY + 2);
  ctx.lineTo(0, h * 0.50);
  ctx.quadraticCurveTo(w * 0.14, h * 0.52, w * 0.31, waterY + 2);
  ctx.closePath();
  ctx.fillStyle = '#0D233D';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(w, waterY + 2);
  ctx.lineTo(w, h * 0.49);
  ctx.quadraticCurveTo(w * 0.84, h * 0.53, w * 0.69, waterY + 2);
  ctx.closePath();
  ctx.fillStyle = '#0B1F36';
  ctx.fill();

  // Lake Tahoe crystalline alpine water
  const lake = ctx.createLinearGradient(0, waterY, 0, h);
  lake.addColorStop(0, '#3690C8');
  lake.addColorStop(0.18, '#1969A8');
  lake.addColorStop(0.55, '#0D4478');
  lake.addColorStop(1, '#061D3B');
  ctx.fillStyle = lake;
  ctx.fillRect(0, waterY, w, h - waterY);

  // Soft golden-cyan reflection shimmer on the water
  const refl = ctx.createRadialGradient(w * 0.62, waterY + h * 0.05, 0, w * 0.62, waterY + h * 0.12, w * 0.42);
  refl.addColorStop(0, 'rgba(246, 213, 176, 0.28)');
  refl.addColorStop(0.45, 'rgba(100, 200, 255, 0.16)');
  refl.addColorStop(1, 'rgba(6, 29, 59, 0)');
  ctx.fillStyle = refl;
  ctx.fillRect(0, waterY, w, h - waterY);

  // Crisp subtle water specular ripples
  ctx.strokeStyle = 'rgba(200, 238, 255, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 16; i++) {
    const prog = i / 16;
    const ry = waterY + Math.pow(prog, 1.55) * (h - waterY - 12) + 4;
    const segW = (0.12 + prog * 0.28) * w;
    const rx = w * (0.56 + Math.sin(t * 0.7 + i * 1.7) * 0.12) - segW / 2;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.lineTo(rx + segW, ry);
    ctx.stroke();
  }

  // Horizon shoreline crisp mist line
  const mist = ctx.createLinearGradient(0, waterY - 4, 0, waterY + 8);
  mist.addColorStop(0, 'rgba(255,255,255,0)');
  mist.addColorStop(0.5, 'rgba(224, 244, 255, 0.35)');
  mist.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = mist;
  ctx.fillRect(0, waterY - 4, w, 12);
}

function drawIridescenceScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0E1738');
  bg.addColorStop(0.45, '#1D3A8A');
  bg.addColorStop(1, '#12224E');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Flowing Liquid Glass translucent caustic petals
  const lenses = [
    { cx: 0.32, cy: 0.42, rx: 0.44, ry: 0.32, rot: -0.35, cA: 'rgba(56, 189, 248, 0.48)', cB: 'rgba(0, 122, 255, 0.04)' },
    { cx: 0.68, cy: 0.54, rx: 0.46, ry: 0.34, rot: 0.42, cA: 'rgba(139, 92, 246, 0.46)', cB: 'rgba(99, 102, 241, 0.04)' },
    { cx: 0.50, cy: 0.34, rx: 0.38, ry: 0.26, rot: 0.15, cA: 'rgba(102, 217, 232, 0.42)', cB: 'rgba(255, 255, 255, 0.02)' },
    { cx: 0.46, cy: 0.68, rx: 0.48, ry: 0.28, rot: -0.18, cA: 'rgba(244, 114, 182, 0.26)', cB: 'rgba(59, 130, 246, 0.03)' },
  ];

  for (let i = 0; i < lenses.length; i++) {
    const l = lenses[i];
    const ox = (l.cx + Math.sin(t * 0.6 + i) * 0.04) * w;
    const oy = (l.cy + Math.cos(t * 0.5 + i * 1.3) * 0.04) * h;
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(l.rot + Math.sin(t * 0.3 + i) * 0.06);
    const g = ctx.createLinearGradient(-l.rx * w, -l.ry * h, l.rx * w, l.ry * h);
    g.addColorStop(0, l.cA);
    g.addColorStop(0.7, l.cB);
    g.addColorStop(1, 'rgba(255,255,255,0.18)');
    ctx.beginPath();
    ctx.ellipse(0, 0, l.rx * w, l.ry * h, 0, 0, Math.PI * 2);
    ctx.fillStyle = g;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawSequoiaScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.72);
  sky.addColorStop(0, '#162436');
  sky.addColorStop(0.38, '#3D4E68');
  sky.addColorStop(0.72, '#D9824C');
  sky.addColorStop(1, '#FAD39C');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Golden sunbeams
  const sun = ctx.createRadialGradient(w * 0.72, h * 0.48, 0, w * 0.72, h * 0.48, w * 0.52);
  sun.addColorStop(0, 'rgba(255, 234, 185, 0.55)');
  sun.addColorStop(0.5, 'rgba(245, 158, 86, 0.18)');
  sun.addColorStop(1, 'rgba(22, 36, 54, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, w, h);

  const ridges = [
    { baseY: 0.52, amp: 0.055, freq: 3.1, phase: 0.4, colorTop: '#566478', colorBot: '#39485A' },
    { baseY: 0.62, amp: 0.05, freq: 3.8, phase: 1.7, colorTop: '#3C4E5E', colorBot: '#243444' },
    { baseY: 0.73, amp: 0.045, freq: 4.5, phase: 3.1, colorTop: '#243744', colorBot: '#152430' },
    { baseY: 0.84, amp: 0.035, freq: 5.2, phase: 4.4, colorTop: '#14232E', colorBot: '#0B141C' },
  ];

  ridges.forEach((r, idx) => {
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w; x += 16) {
      const nx = x / w;
      const y =
        h * r.baseY +
        Math.sin(nx * r.freq + r.phase + t * 0.08 * (idx + 1)) * (h * r.amp) +
        Math.cos(nx * (r.freq * 2.1) - r.phase) * (h * r.amp * 0.35);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w, h);
    ctx.closePath();
    const g = ctx.createLinearGradient(0, h * (r.baseY - r.amp), 0, h);
    g.addColorStop(0, r.colorTop);
    g.addColorStop(1, r.colorBot);
    ctx.fillStyle = g;
    ctx.fill();
  });
}

function drawSonomaScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.64);
  sky.addColorStop(0, '#183256');
  sky.addColorStop(0.45, '#3E78A6');
  sky.addColorStop(0.82, '#E89D62');
  sky.addColorStop(1, '#F9CB8B');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Rolling Sonoma hills
  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 16) {
    const nx = x / w;
    const y = h * 0.54 + Math.sin(nx * 2.6 + 0.5 + t * 0.1) * (h * 0.08);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  const hillBack = ctx.createLinearGradient(0, h * 0.46, 0, h);
  hillBack.addColorStop(0, '#4E8268');
  hillBack.addColorStop(1, '#264B3C');
  ctx.fillStyle = hillBack;
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, h);
  for (let x = 0; x <= w; x += 16) {
    const nx = x / w;
    const y = h * 0.66 + Math.cos(nx * 2.9 + 0.9 - t * 0.08) * (h * 0.09);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(w, h);
  ctx.closePath();
  const hillFront = ctx.createLinearGradient(0, h * 0.56, 0, h);
  hillFront.addColorStop(0, '#366850');
  hillFront.addColorStop(1, '#142E24');
  ctx.fillStyle = hillFront;
  ctx.fill();

  // Subtle vineyard contour ribbons
  ctx.strokeStyle = 'rgba(210, 245, 215, 0.11)';
  ctx.lineWidth = 1.3;
  for (let row = 0; row < 9; row++) {
    ctx.beginPath();
    for (let x = 0; x <= w; x += 20) {
      const nx = x / w;
      const y = h * (0.68 + row * 0.035) + Math.cos(nx * 2.9 + 0.9 + row * 0.12) * (h * 0.09);
      if (x === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

function drawStudioProScene(ctx: CanvasRenderingContext2D, w: number, h: number, t: number) {
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0B0D12');
  bg.addColorStop(0.5, '#171B24');
  bg.addColorStop(1, '#090B0F');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle machined titanium diagonal facets
  const beamA = ctx.createRadialGradient(
    w * (0.35 + Math.sin(t * 0.4) * 0.05),
    h * 0.28,
    0,
    w * 0.35,
    h * 0.28,
    w * 0.65
  );
  beamA.addColorStop(0, 'rgba(64, 132, 224, 0.18)');
  beamA.addColorStop(0.5, 'rgba(45, 55, 72, 0.12)');
  beamA.addColorStop(1, 'rgba(9, 11, 15, 0)');
  ctx.fillStyle = beamA;
  ctx.fillRect(0, 0, w, h);

  ctx.beginPath();
  ctx.moveTo(w * 0.18, 0);
  ctx.lineTo(w * 0.82, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  const facet = ctx.createLinearGradient(0, 0, w * 0.8, h);
  facet.addColorStop(0, 'rgba(255, 255, 255, 0.045)');
  facet.addColorStop(1, 'rgba(255, 255, 255, 0.005)');
  ctx.fillStyle = facet;
  ctx.fill();
}

export const WallpaperCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wallpaperId = useSettingsStore((s) => s.wallpaperId);
  const customWallpapers = useSettingsStore((s) => s.customWallpapers);
  const animatedWallpapers = useSettingsStore((s) => s.animatedWallpapers);
  const getActiveWallpaper = useSettingsStore((s) => s.getActiveWallpaper);

  const activeWp = getActiveWallpaper();

  useEffect(() => {
    if (activeWp.kind === 'custom') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let start = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(720, Math.floor(window.innerWidth * 0.85 * dpr));
      canvas.height = Math.max(450, Math.floor(window.innerHeight * 0.85 * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const drawFrame = (now: number) => {
      const t = animatedWallpapers ? (now - start) * 0.00035 : 0.8;
      const w = canvas.width;
      const h = canvas.height;

      switch (activeWp.id) {
        case 'macos27-iridescence':
          drawIridescenceScene(ctx, w, h, t);
          break;
        case 'sequoia-sunrise':
          drawSequoiaScene(ctx, w, h, t);
          break;
        case 'sonoma-horizon':
          drawSonomaScene(ctx, w, h, t);
          break;
        case 'studio-pro':
          drawStudioProScene(ctx, w, h, t);
          break;
        case 'macos27-tahoe':
        default:
          drawTahoeScene(ctx, w, h, t);
          break;
      }

      if (animatedWallpapers && !document.hidden) {
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };

    rafId = window.requestAnimationFrame(drawFrame);
    const onVis = () => {
      if (!document.hidden && animatedWallpapers) {
        start = performance.now();
        rafId = window.requestAnimationFrame(drawFrame);
      }
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [wallpaperId, customWallpapers, animatedWallpapers, activeWp]);

  if (activeWp.kind === 'custom' && activeWp.customDataUrl) {
    return (
      <div
        className="fixed inset-0 z-0 bg-cover bg-center transition-opacity duration-500"
        style={{ backgroundImage: `url("${activeWp.customDataUrl}")` }}
      />
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 z-0 h-full w-full object-cover pointer-events-none"
    />
  );
};
