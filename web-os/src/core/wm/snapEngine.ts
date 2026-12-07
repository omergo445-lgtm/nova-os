import type { Rect, SnapZone } from './types';

export interface ViewportInsets {
  top: number;
  bottom: number;
  left: number;
  right: number;
  gap: number;
}

export function getDesktopWorkArea(
  viewportW: number,
  viewportH: number,
  stageRailOpen: boolean,
  dockAutoHide = false
): Rect {
  const top = 28; // 26px macOS 27 Menu Bar + 2px breathing margin
  const bottom = dockAutoHide ? 8 : 78; // macOS Liquid Glass Dock safe area
  const left = stageRailOpen ? 168 : 6;
  const right = 6;
  return {
    x: left,
    y: top,
    w: Math.max(360, viewportW - left - right),
    h: Math.max(260, viewportH - top - bottom),
  };
}

export function computeSnapRect(
  zone: SnapZone,
  viewportW: number,
  viewportH: number,
  stageRailOpen: boolean,
  dockAutoHide = false
): Rect {
  const area = getDesktopWorkArea(viewportW, viewportH, stageRailOpen, dockAutoHide);
  const gap = 6;
  const halfW = Math.round((area.w - gap) / 2);
  const halfH = Math.round((area.h - gap) / 2);
  const thirdW = Math.round((area.w - gap * 2) / 3);
  const twoThirdW = area.w - thirdW - gap;

  switch (zone) {
    case 'maximize':
      return { x: area.x, y: area.y, w: area.w, h: area.h };
    case 'left-half':
      return { x: area.x, y: area.y, w: halfW, h: area.h };
    case 'right-half':
      return { x: area.x + halfW + gap, y: area.y, w: area.w - halfW - gap, h: area.h };
    case 'top-half':
      return { x: area.x, y: area.y, w: area.w, h: halfH };
    case 'bottom-half':
      return { x: area.x, y: area.y + halfH + gap, w: area.w, h: area.h - halfH - gap };
    case 'top-left':
      return { x: area.x, y: area.y, w: halfW, h: halfH };
    case 'top-right':
      return { x: area.x + halfW + gap, y: area.y, w: area.w - halfW - gap, h: halfH };
    case 'bottom-left':
      return { x: area.x, y: area.y + halfH + gap, w: halfW, h: area.h - halfH - gap };
    case 'bottom-right':
      return {
        x: area.x + halfW + gap,
        y: area.y + halfH + gap,
        w: area.w - halfW - gap,
        h: area.h - halfH - gap,
      };
    case 'left-third':
      return { x: area.x, y: area.y, w: thirdW, h: area.h };
    case 'center-third':
      return { x: area.x + thirdW + gap, y: area.y, w: thirdW, h: area.h };
    case 'right-third':
      return { x: area.x + (thirdW + gap) * 2, y: area.y, w: area.w - (thirdW + gap) * 2, h: area.h };
    case 'left-two-thirds':
      return { x: area.x, y: area.y, w: twoThirdW, h: area.h };
    case 'right-two-thirds':
      return { x: area.x + thirdW + gap, y: area.y, w: twoThirdW, h: area.h };
    case 'center-focus': {
      const w = Math.round(area.w * 0.78);
      const h = Math.round(area.h * 0.84);
      return {
        x: Math.round(area.x + (area.w - w) / 2),
        y: Math.round(area.y + (area.h - h) / 2),
        w,
        h,
      };
    }
  }
}

export function detectPointerSnapZone(
  pointerX: number,
  pointerY: number,
  viewportW: number,
  viewportH: number
): SnapZone | null {
  const edge = 24;
  const corner = 64;

  const nearLeft = pointerX <= edge;
  const nearRight = pointerX >= viewportW - edge;
  const nearTop = pointerY <= 30;
  const nearBottom = pointerY >= viewportH - 36;

  if (pointerX <= corner && pointerY <= corner) return 'top-left';
  if (pointerX >= viewportW - corner && pointerY <= corner) return 'top-right';
  if (pointerX <= corner && pointerY >= viewportH - corner) return 'bottom-left';
  if (pointerX >= viewportW - corner && pointerY >= viewportH - corner) return 'bottom-right';

  if (nearLeft) return 'left-half';
  if (nearRight) return 'right-half';
  if (nearTop) {
    if (pointerX > viewportW * 0.35 && pointerX < viewportW * 0.65) {
      return 'maximize';
    }
    return pointerX <= viewportW * 0.35 ? 'left-third' : 'right-third';
  }
  if (nearBottom) return 'bottom-half';

  return null;
}
