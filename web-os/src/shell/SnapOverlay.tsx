import React from 'react';
import { useWmStore } from '../core/wm/wmStore';
import { computeSnapRect } from '../core/wm/snapEngine';
import { useSettingsStore } from '../core/theme/settingsStore';

export const SnapOverlay: React.FC = () => {
  const activeSnapPreview = useWmStore((s) => s.activeSnapPreview);
  const stageRailOpen = useSettingsStore((s) => s.stageRailOpen);
  const dockAutoHide = useSettingsStore((s) => s.dockAutoHide);
  const theme = useSettingsStore((s) => s.theme);

  if (!activeSnapPreview || typeof window === 'undefined') return null;

  const rect = computeSnapRect(
    activeSnapPreview,
    window.innerWidth,
    window.innerHeight,
    stageRailOpen,
    dockAutoHide
  );

  const isLight = theme === 'light';

  return (
    <div
      className="fixed z-[450] pointer-events-none transition-all duration-150 ease-out rounded-[14px]"
      style={{
        left: rect.x,
        top: rect.y,
        width: rect.w,
        height: rect.h,
        background: isLight
          ? 'rgba(255, 255, 255, 0.34)'
          : 'rgba(255, 255, 255, 0.14)',
        backdropFilter: 'blur(22px) saturate(160%)',
        WebkitBackdropFilter: 'blur(22px) saturate(160%)',
        border: isLight
          ? '1.5px solid rgba(255, 255, 255, 0.85)'
          : '1.5px solid rgba(255, 255, 255, 0.42)',
        boxShadow:
          '0 14px 40px rgba(0, 0, 0, 0.22), inset 0 0.5px 0 rgba(255, 255, 255, 0.55)',
      }}
    />
  );
};
