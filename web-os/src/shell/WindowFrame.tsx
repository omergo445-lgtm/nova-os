import React, { useRef, useState } from 'react';
import { ExternalLink, X } from 'lucide-react';
import type { SnapZone, WindowFrame as WindowFrameType } from '../core/wm/types';
import { useWmStore, APP_TITLES } from '../core/wm/wmStore';
import { detectPointerSnapZone } from '../core/wm/snapEngine';
import { useSettingsStore } from '../core/theme/settingsStore';
import { useOsStore } from '../core/os/osStore';
import { soundEngine } from '../core/audio/soundEngine';
import { AppIcon } from './AppIcon';

interface WindowFrameProps {
  frame: WindowFrameType;
  renderTabContent: (
    appId: WindowFrameType['tabs'][number]['appId'],
    tabId: string,
    filePath?: string
  ) => React.ReactNode;
}

const MiniLayoutGlyph: React.FC<{ zone: SnapZone }> = ({ zone }) => {
  const fillProps = { fill: 'currentColor', rx: 1.2 };
  return (
    <svg viewBox="0 0 28 20" className="w-[26px] h-[18px]">
      <rect
        x="1"
        y="1"
        width="26"
        height="18"
        rx="3"
        fill="none"
        stroke="currentColor"
        strokeOpacity="0.45"
        strokeWidth="1.3"
      />
      {zone === 'left-half' && <rect x="3" y="3" width="10.5" height="14" {...fillProps} />}
      {zone === 'right-half' && <rect x="14.5" y="3" width="10.5" height="14" {...fillProps} />}
      {zone === 'top-half' && <rect x="3" y="3" width="22" height="6.5" {...fillProps} />}
      {zone === 'bottom-half' && <rect x="3" y="10.5" width="22" height="6.5" {...fillProps} />}
      {zone === 'top-left' && <rect x="3" y="3" width="10.5" height="6.5" {...fillProps} />}
      {zone === 'top-right' && <rect x="14.5" y="3" width="10.5" height="6.5" {...fillProps} />}
      {zone === 'bottom-left' && <rect x="3" y="10.5" width="10.5" height="6.5" {...fillProps} />}
      {zone === 'bottom-right' && <rect x="14.5" y="10.5" width="10.5" height="6.5" {...fillProps} />}
    </svg>
  );
};

export const WindowFrame: React.FC<WindowFrameProps> = ({ frame, renderTabContent }) => {
  const focusedFrameId = useWmStore((s) => s.focusedFrameId);
  const allFrames = useWmStore((s) => s.frames);
  const spaces = useWmStore((s) => s.spaces);
  const mergeHoverTargetFrameId = useWmStore((s) => s.mergeHoverTargetFrameId);

  const focusFrame = useWmStore((s) => s.focusFrame);
  const closeFrame = useWmStore((s) => s.closeFrame);
  const closeTab = useWmStore((s) => s.closeTab);
  const setActiveTab = useWmStore((s) => s.setActiveTab);
  const minimizeFrame = useWmStore((s) => s.minimizeFrame);
  const togglePinFrame = useWmStore((s) => s.togglePinFrame);
  const moveFrame = useWmStore((s) => s.moveFrame);
  const resizeFrame = useWmStore((s) => s.resizeFrame);
  const snapFrame = useWmStore((s) => s.snapFrame);
  const toggleMaximizeFrame = useWmStore((s) => s.toggleMaximizeFrame);
  const setSnapPreview = useWmStore((s) => s.setSnapPreview);
  const setMergeHoverTarget = useWmStore((s) => s.setMergeHoverTarget);
  const mergeFramesIntoTabs = useWmStore((s) => s.mergeFramesIntoTabs);
  const detachTabToWindow = useWmStore((s) => s.detachTabToWindow);
  const parkFrameToStage = useWmStore((s) => s.parkFrameToStage);
  const moveFrameToSpace = useWmStore((s) => s.moveFrameToSpace);

  const theme = useSettingsStore((s) => s.theme);
  const stageRailOpen = useSettingsStore((s) => s.stageRailOpen);
  const dockAutoHide = useSettingsStore((s) => s.dockAutoHide);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const openContextMenu = useOsStore((s) => s.openContextMenu);
  const flashPillHud = useOsStore((s) => s.flashPillHud);

  const [trafficHover, setTrafficHover] = useState(false);
  const [showSnapMenu, setShowSnapMenu] = useState(false);
  const snapHoverTimer = useRef<number | null>(null);

  const isLight = theme === 'light';
  const isFocused = focusedFrameId === frame.id;
  const isMergeTarget = mergeHoverTargetFrameId === frame.id;
  const activeTab = frame.tabs.find((t) => t.id === frame.activeTabId) ?? frame.tabs[0];

  const otherVisibleFrames = allFrames.filter(
    (f) => f.id !== frame.id && f.spaceId === frame.spaceId && !f.minimized && !f.parkedInStage
  );

  const showColoredLights = isFocused || trafficHover || showSnapMenu;
  const unfocusedBg = isLight ? '#D1D1D6' : '#4A4A4E';
  const unfocusedBorder = isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.1)';

  // Smooth Pointer Drag + Edge Snap Detection + Titlebar Drop-to-Merge Tab-Groups
  const handleTitleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    focusFrame(frame.id);

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    const initialX = frame.x;
    const initialY = frame.y;
    let currentSnap: SnapZone | null = null;
    let currentMergeTarget: string | null = null;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startMouseX;
      const dy = ev.clientY - startMouseY;
      if (Math.abs(dx) < 3 && Math.abs(dy) < 3) return;

      moveFrame(frame.id, initialX + dx, Math.max(26, initialY + dy));

      // Check if cursor is hovering over another visible window's titlebar for Tab-Group merge
      const candidate = useWmStore
        .getState()
        .frames.filter(
          (f) =>
            f.id !== frame.id &&
            f.spaceId === frame.spaceId &&
            !f.minimized &&
            !f.parkedInStage
        )
        .sort((a, b) => b.zIndex - a.zIndex)
        .find(
          (f) =>
            ev.clientX >= f.x + 68 &&
            ev.clientX <= f.x + f.w - 40 &&
            ev.clientY >= f.y &&
            ev.clientY <= f.y + 38
        );

      if (candidate) {
        currentMergeTarget = candidate.id;
        currentSnap = null;
        setMergeHoverTarget(candidate.id);
        setSnapPreview(null);
        return;
      }

      if (currentMergeTarget) {
        currentMergeTarget = null;
        setMergeHoverTarget(null);
      }

      const detected = detectPointerSnapZone(
        ev.clientX,
        ev.clientY,
        window.innerWidth,
        window.innerHeight
      );
      if (detected !== currentSnap) {
        currentSnap = detected;
        setSnapPreview(detected);
      }
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);

      if (currentMergeTarget) {
        soundEngine.snap();
        mergeFramesIntoTabs(frame.id, currentMergeTarget);
        flashPillHud({
          icon: 'check',
          label: 'Merged Windows into Tabs',
        });
        return;
      }

      if (currentSnap) {
        soundEngine.snap();
        snapFrame(
          frame.id,
          currentSnap,
          window.innerWidth,
          window.innerHeight,
          useSettingsStore.getState().stageRailOpen,
          useSettingsStore.getState().dockAutoHide
        );
      } else {
        setSnapPreview(null);
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // 8-Direction Window Resizer
  const startResize = (dir: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    focusFrame(frame.id);

    const startX = e.clientX;
    const startY = e.clientY;
    const { x, y, w, h } = frame;

    const onMove = (ev: MouseEvent) => {
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      let nx = x;
      let ny = y;
      let nw = w;
      let nh = h;

      if (dir.includes('e')) nw = Math.max(320, w + dx);
      if (dir.includes('s')) nh = Math.max(220, h + dy);
      if (dir.includes('w')) {
        const candW = Math.max(320, w - dx);
        nx = x + (w - candW);
        nw = candW;
      }
      if (dir.includes('n')) {
        const candH = Math.max(220, h - dy);
        ny = Math.max(26, y + (h - candH));
        nh = candH;
      }
      resizeFrame(frame.id, nx, ny, nw, nh);
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const applySnap = (zone: SnapZone) => {
    soundEngine.snap();
    snapFrame(
      frame.id,
      zone,
      window.innerWidth,
      window.innerHeight,
      stageRailOpen,
      dockAutoHide
    );
    setShowSnapMenu(false);
  };

  return (
    <section
      data-testid={`window-frame-${activeTab.appId}`}
      onMouseDown={() => {
        if (!isFocused) focusFrame(frame.id);
      }}
      className={`nova-glass-window fixed flex flex-col overflow-hidden rounded-[14px] transition-shadow duration-200 ${
        isFocused ? 'is-focused' : ''
      }`}
      style={{
        left: frame.x,
        top: frame.y,
        width: frame.w,
        height: frame.h,
        borderRadius: 14,
        zIndex: frame.pinned ? frame.zIndex + 200 : frame.zIndex,
        boxShadow: isFocused
          ? isLight
            ? '0 26px 68px rgba(0, 0, 0, 0.24), 0 4px 16px rgba(0, 0, 0, 0.1), 0 0 0 0.5px rgba(0, 0, 0, 0.14), inset 0 0.5px 0 rgba(255, 255, 255, 0.85)'
            : '0 30px 80px rgba(0, 0, 0, 0.62), 0 8px 24px rgba(0, 0, 0, 0.38), 0 0 0 0.5px rgba(255, 255, 255, 0.22), inset 0 0.5px 0 rgba(255, 255, 255, 0.28)'
          : isLight
            ? '0 12px 32px rgba(0, 0, 0, 0.12), 0 0 0 0.5px rgba(0, 0, 0, 0.1), inset 0 0.5px 0 rgba(255, 255, 255, 0.7)'
            : '0 14px 38px rgba(0, 0, 0, 0.38), 0 0 0 0.5px rgba(255, 255, 255, 0.14), inset 0 0.5px 0 rgba(255, 255, 255, 0.16)',
      }}
    >
      {/* Merge Drop Target Highlight */}
      {isMergeTarget && (
        <div className="pointer-events-none absolute inset-x-2 top-1.5 z-50 rounded-[10px] bg-[#007AFF]/25 border border-[#007AFF]/70 backdrop-blur-md py-1.5 text-center text-[12px] font-medium text-white shadow-md">
          Merge into Tab Bar
        </div>
      )}

      {/* Authentic macOS 27 Titlebar */}
      <div
        onMouseDown={handleTitleMouseDown}
        onDoubleClick={() =>
          toggleMaximizeFrame(
            frame.id,
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          )
        }
        onContextMenu={(e) => {
          e.preventDefault();
          openContextMenu(
            e.clientX,
            e.clientY,
            [
              {
                id: 'fill',
                label: 'Fill',
                onSelect: () => applySnap('maximize'),
              },
              {
                id: 'center',
                label: 'Center',
                dividerAfter: true,
                onSelect: () => applySnap('center-focus'),
              },
              {
                id: 'stage',
                label: 'Move to Stage Manager',
                onSelect: () => {
                  updateSettings({ stageRailOpen: true });
                  parkFrameToStage(frame.id);
                },
              },
              {
                id: 'pin',
                label: frame.pinned ? 'Unfloat Window' : 'Float on Top',
                dividerAfter: otherVisibleFrames.length > 0,
                onSelect: () => togglePinFrame(frame.id),
              },
              ...otherVisibleFrames.map((other) => {
                const otherTab =
                  other.tabs.find((t) => t.id === other.activeTabId) ?? other.tabs[0];
                return {
                  id: `merge-${other.id}`,
                  label: `Merge Tabs with "${otherTab.title}"`,
                  onSelect: () => mergeFramesIntoTabs(frame.id, other.id),
                };
              }),
              {
                id: 'close-win',
                label: 'Close Window',
                shortcut: '⌘W',
                onSelect: () => closeFrame(frame.id),
              },
            ],
            undefined
          );
        }}
        className="h-[38px] px-3.5 grid grid-cols-[1fr_auto_1fr] items-center border-b border-[var(--nova-border-subtle)] shrink-0 cursor-default select-none"
        style={{
          background: isLight
            ? isFocused
              ? 'rgba(248, 248, 250, 0.72)'
              : 'rgba(242, 242, 245, 0.62)'
            : isFocused
              ? 'rgba(40, 42, 48, 0.56)'
              : 'rgba(32, 34, 40, 0.44)',
        }}
      >
        {/* Left: Authentic 12px macOS Traffic Lights */}
        <div className="flex items-center">
          <div
            className="inline-flex items-center gap-[8px] py-1 pr-2 relative"
            onMouseEnter={() => setTrafficHover(true)}
            onMouseLeave={() => setTrafficHover(false)}
          >
            {/* Red Close */}
            <button
              type="button"
              onClick={() => closeFrame(frame.id)}
              data-testid={`close-window-${activeTab.appId}`}
              aria-label="Close Window"
              className="w-[12px] h-[12px] rounded-full flex items-center justify-center focus:outline-none transition-colors duration-100"
              style={{
                backgroundColor: showColoredLights ? '#FF5F57' : unfocusedBg,
                border: `0.5px solid ${showColoredLights ? '#E0443E' : unfocusedBorder}`,
              }}
            >
              {trafficHover && (
                <svg viewBox="0 0 8 8" className="w-[7px] h-[7px]" stroke="#4D0000" strokeWidth="1.25" strokeLinecap="round">
                  <path d="M1.8 1.8L6.2 6.2M6.2 1.8L1.8 6.2" />
                </svg>
              )}
            </button>

            {/* Yellow Minimize */}
            <button
              type="button"
              onClick={() => minimizeFrame(frame.id)}
              aria-label="Minimize Window"
              className="w-[12px] h-[12px] rounded-full flex items-center justify-center focus:outline-none transition-colors duration-100"
              style={{
                backgroundColor: showColoredLights ? '#FEBC2E' : unfocusedBg,
                border: `0.5px solid ${showColoredLights ? '#DEA123' : unfocusedBorder}`,
              }}
            >
              {trafficHover && (
                <svg viewBox="0 0 8 8" className="w-[7px] h-[7px]" stroke="#995700" strokeWidth="1.35" strokeLinecap="round">
                  <path d="M1.5 4H6.5" />
                </svg>
              )}
            </button>

            {/* Green Zoom + Sequoia/Tahoe/27 Move & Resize Menu */}
            <div
              className="relative flex items-center"
              onMouseEnter={() => {
                if (snapHoverTimer.current) window.clearTimeout(snapHoverTimer.current);
                setShowSnapMenu(true);
              }}
              onMouseLeave={() => {
                snapHoverTimer.current = window.setTimeout(() => setShowSnapMenu(false), 200);
              }}
            >
              <button
                type="button"
                data-testid={`smart-expand-${activeTab.appId}`}
                onClick={() =>
                  toggleMaximizeFrame(
                    frame.id,
                    window.innerWidth,
                    window.innerHeight,
                    stageRailOpen,
                    dockAutoHide
                  )
                }
                aria-label="Zoom Window"
                className="w-[12px] h-[12px] rounded-full flex items-center justify-center focus:outline-none transition-colors duration-100"
                style={{
                  backgroundColor: showColoredLights ? '#28C840' : unfocusedBg,
                  border: `0.5px solid ${showColoredLights ? '#1AAB29' : unfocusedBorder}`,
                }}
              >
                {trafficHover && (
                  <svg viewBox="0 0 8 8" className="w-[7px] h-[7px]" fill="#006500">
                    <polygon points="1.4,4.3 1.4,6.6 3.7,6.6" />
                    <polygon points="6.6,3.7 6.6,1.4 4.3,1.4" />
                  </svg>
                )}
              </button>

              {showSnapMenu && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute left-0 top-[20px] w-[232px] rounded-[11px] p-[6px] z-[660] text-[13px] select-none nova-pop-in"
                  style={{
                    background: isLight
                      ? 'rgba(246, 246, 249, 0.92)'
                      : 'rgba(36, 36, 41, 0.9)',
                    backdropFilter: 'blur(44px) saturate(200%)',
                    WebkitBackdropFilter: 'blur(44px) saturate(200%)',
                    border: isLight
                      ? '0.5px solid rgba(0, 0, 0, 0.15)'
                      : '0.5px solid rgba(255, 255, 255, 0.2)',
                    boxShadow:
                      '0 18px 44px rgba(0, 0, 0, 0.45), inset 0 0.5px 0 rgba(255, 255, 255, 0.28)',
                    color: isLight ? '#1d1d1f' : '#f5f5f7',
                  }}
                >
                  <div className="px-2 py-1 text-[11px] font-semibold opacity-50">
                    Move & Resize
                  </div>

                  {/* Halves Visual Mini-Layout Icons */}
                  <div className="grid grid-cols-4 gap-1 px-1.5 py-1">
                    {(
                      [
                        ['left-half', 'Left'],
                        ['right-half', 'Right'],
                        ['top-half', 'Top'],
                        ['bottom-half', 'Bottom'],
                      ] as Array<[SnapZone, string]>
                    ).map(([zone, label]) => (
                      <button
                        key={zone}
                        type="button"
                        title={`Move to ${label}`}
                        onClick={() => applySnap(zone)}
                        className="flex flex-col items-center gap-1 py-1.5 rounded-[7px] hover:bg-[#007AFF] hover:text-white transition-none"
                      >
                        <MiniLayoutGlyph zone={zone} />
                      </button>
                    ))}
                  </div>

                  {/* Quarters Visual Mini-Layout Icons */}
                  <div className="grid grid-cols-4 gap-1 px-1.5 pb-1.5">
                    {(
                      [
                        ['top-left', 'Top Left'],
                        ['top-right', 'Top Right'],
                        ['bottom-left', 'Bottom Left'],
                        ['bottom-right', 'Bottom Right'],
                      ] as Array<[SnapZone, string]>
                    ).map(([zone, label]) => (
                      <button
                        key={zone}
                        type="button"
                        title={label}
                        onClick={() => applySnap(zone)}
                        className="flex flex-col items-center gap-1 py-1.5 rounded-[7px] hover:bg-[#007AFF] hover:text-white transition-none"
                      >
                        <MiniLayoutGlyph zone={zone} />
                      </button>
                    ))}
                  </div>

                  <div
                    className={`my-[4px] mx-2 h-[0.5px] ${
                      isLight ? 'bg-black/10' : 'bg-white/14'
                    }`}
                  />

                  <button
                    type="button"
                    onClick={() => applySnap('maximize')}
                    className="w-full flex items-center justify-between px-2.5 py-[3.5px] rounded-[6px] hover:bg-[#007AFF] hover:text-white text-left transition-none"
                  >
                    <span>Fill</span>
                    <span className="text-[11.5px] opacity-55">⌃🌐F</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => applySnap('center-focus')}
                    className="w-full flex items-center justify-between px-2.5 py-[3.5px] rounded-[6px] hover:bg-[#007AFF] hover:text-white text-left transition-none"
                  >
                    <span>Center</span>
                    <span className="text-[11.5px] opacity-55">⌃🌐C</span>
                  </button>

                  <div
                    className={`my-[4px] mx-2 h-[0.5px] ${
                      isLight ? 'bg-black/10' : 'bg-white/14'
                    }`}
                  />

                  {otherVisibleFrames.length > 0 && (
                    <button
                      type="button"
                      data-testid={`merge-into-tabs-${activeTab.appId}`}
                      onClick={() => {
                        soundEngine.snap();
                        mergeFramesIntoTabs(frame.id, otherVisibleFrames[0].id);
                        setShowSnapMenu(false);
                      }}
                      className="w-full flex items-center justify-between px-2.5 py-[3.5px] rounded-[6px] hover:bg-[#007AFF] hover:text-white text-left transition-none"
                    >
                      <span className="truncate">
                        Merge All Windows ({APP_TITLES[otherVisibleFrames[0].tabs[0].appId]})
                      </span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => {
                      updateSettings({ stageRailOpen: true });
                      parkFrameToStage(frame.id);
                      setShowSnapMenu(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-[3.5px] rounded-[6px] hover:bg-[#007AFF] hover:text-white text-left transition-none"
                  >
                    <span>Move to Stage Manager</span>
                  </button>

                  {spaces.length > 1 && (
                    <>
                      <div
                        className={`my-[4px] mx-2 h-[0.5px] ${
                          isLight ? 'bg-black/10' : 'bg-white/14'
                        }`}
                      />
                      {spaces
                        .filter((sp) => sp.id !== frame.spaceId)
                        .map((sp) => (
                          <button
                            key={sp.id}
                            type="button"
                            onClick={() => {
                              moveFrameToSpace(frame.id, sp.id);
                              setShowSnapMenu(false);
                            }}
                            className="w-full flex items-center justify-between px-2.5 py-[3.5px] rounded-[6px] hover:bg-[#007AFF] hover:text-white text-left transition-none"
                          >
                            <span className="truncate">Move to {sp.name}</span>
                          </button>
                        ))}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Center: Crisp macOS Window Title */}
        <div
          className={`flex items-center justify-center gap-1.5 min-w-0 px-3 transition-opacity ${
            isFocused ? 'opacity-95' : 'opacity-45'
          }`}
        >
          <span className="text-[13px] font-semibold tracking-[-0.01em] truncate max-w-[340px]">
            {activeTab.title}
          </span>
          {frame.pinned && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#007AFF]" title="Floating on Top" />
          )}
        </div>

        {/* Right spacer for symmetrical centered title */}
        <div />
      </div>

      {/* macOS Cross-Window Tab Bar (when 2+ windows are merged) */}
      {frame.tabs.length > 1 && (
        <div
          data-testid="window-tab-strip"
          className={`h-[29px] px-1.5 flex items-center gap-1 border-b border-[var(--nova-border-subtle)] overflow-x-auto shrink-0 ${
            isLight ? 'bg-black/[0.04]' : 'bg-black/[0.2]'
          }`}
        >
          {frame.tabs.map((tab) => {
            const isTabActive = tab.id === activeTab.id;
            return (
              <div
                key={tab.id}
                onClick={() => setActiveTab(frame.id, tab.id)}
                className={`group flex items-center gap-1.5 px-2.5 h-[22px] rounded-[6px] text-[12px] cursor-default transition flex-1 max-w-[220px] min-w-[110px] ${
                  isTabActive
                    ? isLight
                      ? 'bg-white shadow-xs font-medium text-[#1d1d1f]'
                      : 'bg-white/[0.14] shadow-xs font-medium text-white'
                    : 'opacity-65 hover:opacity-95 hover:bg-current/[0.06]'
                }`}
              >
                <button
                  type="button"
                  title="Close Tab"
                  onClick={(e) => {
                    e.stopPropagation();
                    closeTab(frame.id, tab.id);
                  }}
                  className="opacity-0 group-hover:opacity-70 hover:!opacity-100 p-0.5 rounded hover:bg-current/10 shrink-0"
                >
                  <X size={10} />
                </button>
                <AppIcon appId={tab.appId} size={13} />
                <span className="truncate flex-1 text-center">{tab.title}</span>
                <button
                  type="button"
                  title="Move Tab to New Window"
                  onClick={(e) => {
                    e.stopPropagation();
                    detachTabToWindow(frame.id, tab.id);
                  }}
                  className="opacity-0 group-hover:opacity-70 hover:!opacity-100 p-0.5 rounded hover:bg-current/10 shrink-0"
                >
                  <ExternalLink size={10} />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Window Content Surface */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        {frame.tabs.map((tab) => (
          <div
            key={tab.id}
            className={tab.id === activeTab.id ? 'h-full w-full flex flex-col' : 'hidden'}
          >
            {renderTabContent(tab.appId, tab.id, tab.filePath)}
          </div>
        ))}
      </div>

      {/* 8-Way Resize Handles */}
      {!frame.maximized && (
        <>
          <div onMouseDown={startResize('n')} className="absolute top-0 left-3 right-3 h-1.5 cursor-n-resize" />
          <div onMouseDown={startResize('s')} className="absolute bottom-0 left-3 right-3 h-1.5 cursor-s-resize" />
          <div onMouseDown={startResize('w')} className="absolute left-0 top-3 bottom-3 w-1.5 cursor-w-resize" />
          <div onMouseDown={startResize('e')} className="absolute right-0 top-3 bottom-3 w-1.5 cursor-e-resize" />
          <div onMouseDown={startResize('nw')} className="absolute top-0 left-0 w-3.5 h-3.5 cursor-nw-resize" />
          <div onMouseDown={startResize('ne')} className="absolute top-0 right-0 w-3.5 h-3.5 cursor-ne-resize" />
          <div onMouseDown={startResize('sw')} className="absolute bottom-0 left-0 w-3.5 h-3.5 cursor-sw-resize" />
          <div onMouseDown={startResize('se')} className="absolute bottom-0 right-0 w-3.5 h-3.5 cursor-se-resize" />
        </>
      )}
    </section>
  );
};
