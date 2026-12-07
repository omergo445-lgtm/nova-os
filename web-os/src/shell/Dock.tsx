import React, { useEffect, useRef, useState } from 'react';
import { AppIcon } from './AppIcon';
import type { AppId } from '../core/wm/types';
import { useWmStore, APP_TITLES } from '../core/wm/wmStore';
import { useSettingsStore } from '../core/theme/settingsStore';
import { useOsStore, openVfsNode } from '../core/os/osStore';
import { useVfsStore } from '../core/vfs/vfsStore';

const DOCK_APPS: AppId[] = [
  'files',
  'safari',
  'messages',
  'mail',
  'photos',
  'music',
  'calendar',
  'weather',
  'notes',
  'sketch',
  'code',
  'calculator',
  'clock',
  'terminal',
  'monitor',
  'settings',
];

const MAC_APP_LABELS: Record<AppId, string> = {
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

const DownloadsFolderIcon: React.FC<{ size: number }> = ({ size }) => (
  <svg
    viewBox="0 0 64 64"
    style={{ width: size, height: size }}
    className="select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.28)]"
  >
    <defs>
      <linearGradient id="dlBack" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#32ADE6" />
        <stop offset="100%" stopColor="#007AFF" />
      </linearGradient>
      <linearGradient id="dlFront" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#6EE0FF" />
        <stop offset="35%" stopColor="#3BB8F9" />
        <stop offset="100%" stopColor="#0A84FF" />
      </linearGradient>
      <linearGradient id="dlArrow" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#0551A8" stopOpacity="0.88" />
        <stop offset="100%" stopColor="#0866CE" stopOpacity="0.72" />
      </linearGradient>
    </defs>
    {/* Folder Back & Tab */}
    <path
      d="M7 15.5C7 12.46 9.46 10 12.5 10H24.2C26.1 10 27.88 10.95 28.94 12.52L30.8 15.3H51.5C54.54 15.3 57 17.76 57 20.8V49.5C57 52.54 54.54 55 51.5 55H12.5C9.46 55 7 52.54 7 49.5V15.5Z"
      fill="url(#dlBack)"
    />
    {/* Subtle Paper Peek */}
    <rect x="11.5" y="17.5" width="41" height="10" rx="2.5" fill="rgba(255,255,255,0.88)" />
    {/* Folder Front Plate */}
    <rect
      x="6.5"
      y="21"
      width="51"
      height="34.5"
      rx="6.5"
      fill="url(#dlFront)"
      stroke="rgba(255,255,255,0.45)"
      strokeWidth="0.8"
    />
    {/* Top Specular Edge */}
    <path
      d="M12 21.8H52"
      stroke="rgba(255,255,255,0.75)"
      strokeWidth="1.1"
      strokeLinecap="round"
    />
    {/* Embossed macOS Downloads Arrow */}
    <g transform="translate(0, 1)">
      <path
        d="M32 27.5V41.5M32 41.5L25.8 35.5M32 41.5L38.2 35.5"
        stroke="url(#dlArrow)"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
      <path
        d="M25 46.5H39"
        stroke="url(#dlArrow)"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    </g>
  </svg>
);

const MacTrashIcon: React.FC<{ size: number; hasItems: boolean }> = ({ size, hasItems }) => (
  <svg
    viewBox="0 0 64 64"
    style={{ width: size, height: size }}
    className="select-none drop-shadow-[0_4px_10px_rgba(0,0,0,0.3)]"
  >
    <defs>
      <linearGradient id="trashGlass" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#E5E7EB" stopOpacity="0.72" />
        <stop offset="28%" stopColor="#FFFFFF" stopOpacity="0.86" />
        <stop offset="68%" stopColor="#CBD5E1" stopOpacity="0.68" />
        <stop offset="100%" stopColor="#94A3B8" stopOpacity="0.78" />
      </linearGradient>
      <linearGradient id="trashRim" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#9CA3AF" />
        <stop offset="45%" stopColor="#F9FAFB" />
        <stop offset="100%" stopColor="#6B7280" />
      </linearGradient>
      <linearGradient id="trashInside" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#475569" stopOpacity="0.75" />
        <stop offset="100%" stopColor="#1E293B" stopOpacity="0.85" />
      </linearGradient>
    </defs>

    {/* Top Opening Interior */}
    <ellipse cx="32" cy="13.5" rx="18.5" ry="4.5" fill="url(#trashInside)" />

    {/* Crumpled Papers Inside When Non-Empty */}
    {hasItems && (
      <g>
        <polygon points="21,15 26,9.5 32,12.5 28,17.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="0.6" />
        <polygon points="31,14 37,8.8 43,13 39,17.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="0.6" />
        <polygon points="25,17 31,11.8 37,15.2 33,20" fill="#E2E8F0" stroke="#94A3B8" strokeWidth="0.6" />
        <polygon points="20,24 28,20 34,26 24,31" fill="rgba(255,255,255,0.65)" />
        <polygon points="32,25 40,21 43,29 34,33" fill="rgba(241,245,249,0.6)" />
      </g>
    )}

    {/* Frosted Tapered Cylinder Body */}
    <path
      d="M13.5 13.8 L18.2 52.2 C18.5 55.2 24.5 57.5 32 57.5 C39.5 57.5 45.5 55.2 45.8 52.2 L50.5 13.8 C50.5 16.4 42.2 18.4 32 18.4 C21.8 18.4 13.5 16.4 13.5 13.8 Z"
      fill="url(#trashGlass)"
      stroke="rgba(255,255,255,0.68)"
      strokeWidth="0.85"
    />

    {/* Subtle Frosted Mesh / Ribbing Lines */}
    <g stroke="rgba(100,116,139,0.28)" strokeWidth="0.75">
      <line x1="20" y1="18" x2="22.8" y2="55.2" />
      <line x1="26" y1="18.6" x2="27.4" y2="56.8" />
      <line x1="32" y1="18.8" x2="32" y2="57.2" />
      <line x1="38" y1="18.6" x2="36.6" y2="56.8" />
      <line x1="44" y1="18" x2="41.2" y2="55.2" />
      <ellipse cx="32" cy="30" rx="16.4" ry="3.2" fill="none" />
      <ellipse cx="32" cy="42" rx="14.8" ry="2.9" fill="none" />
    </g>

    {/* Top Metallic Rim */}
    <ellipse
      cx="32"
      cy="13.8"
      rx="18.6"
      ry="4.6"
      fill="none"
      stroke="url(#trashRim)"
      strokeWidth="2.1"
    />
    {/* Bottom Base Rim */}
    <path
      d="M18.3 52.1 C18.8 55.1 24.7 57.4 32 57.4 C39.3 57.4 45.2 55.1 45.7 52.1"
      fill="none"
      stroke="rgba(255,255,255,0.55)"
      strokeWidth="1.2"
    />
  </svg>
);

export const Dock: React.FC = () => {
  const frames = useWmStore((s) => s.frames);
  const openApp = useWmStore((s) => s.openApp);
  const focusFrame = useWmStore((s) => s.focusFrame);
  const closeFrame = useWmStore((s) => s.closeFrame);
  const minimizeFrame = useWmStore((s) => s.minimizeFrame);
  const focusedFrameId = useWmStore((s) => s.focusedFrameId);

  const theme = useSettingsStore((s) => s.theme);
  const dockIconSize = useSettingsStore((s) => s.dockIconSize);
  const dockMagnification = useSettingsStore((s) => s.dockMagnification);
  const dockAutoHide = useSettingsStore((s) => s.dockAutoHide);

  const openContextMenu = useOsStore((s) => s.openContextMenu);
  const flashPillHud = useOsStore((s) => s.flashPillHud);

  const vfsNodes = useVfsStore((s) => s.nodes);
  const list = useVfsStore((s) => s.list);
  const emptyTrash = useVfsStore((s) => s.emptyTrash);
  const moveToTrash = useVfsStore((s) => s.moveToTrash);

  const trashCount = vfsNodes.filter((n) => n.trashed).length;
  const downloadsItems = list('/Users/nova/Downloads');

  const [mouseX, setMouseX] = useState<number | null>(null);
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);
  const [edgeReveal, setEdgeReveal] = useState(false);
  const [downloadsStackOpen, setDownloadsStackOpen] = useState(false);
  const [viewportW, setViewportW] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!downloadsStackOpen) return;
    const onDocClick = () => setDownloadsStackOpen(false);
    window.addEventListener('click', onDocClick);
    return () => window.removeEventListener('click', onDocClick);
  }, [downloadsStackOpen]);

  const itemRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const isLight = theme === 'light';
  // Responsive base icon size so 16 apps + Downloads + Trash always fit cleanly
  const baseSize = Math.max(34, Math.min(dockIconSize, Math.floor((viewportW - 160) / 19.8)));

  const computeScale = (key: string): number => {
    if (!dockMagnification || mouseX === null) return 1;
    const el = itemRefs.current[key];
    if (!el) return 1;
    const rect = el.getBoundingClientRect();
    const center = rect.left + rect.width / 2;
    const dist = Math.abs(mouseX - center);
    const maxDist = 132;
    if (dist > maxDist) return 1;
    const factor = Math.cos((dist / maxDist) * (Math.PI / 2));
    return 1 + factor * factor * 0.42;
  };

  const handleDockClick = (appId: AppId) => {
    setDownloadsStackOpen(false);
    const matchingFrames = frames.filter((f) => f.tabs.some((t) => t.appId === appId));
    if (matchingFrames.length === 0) {
      openApp(appId);
      return;
    }
    const topMatch = [...matchingFrames].sort((a, b) => b.zIndex - a.zIndex)[0];
    if (
      focusedFrameId === topMatch.id &&
      !topMatch.minimized &&
      !topMatch.parkedInStage &&
      matchingFrames.length === 1
    ) {
      minimizeFrame(topMatch.id);
    } else {
      focusFrame(topMatch.id);
    }
  };

  const hiddenByAutoHide =
    dockAutoHide && !edgeReveal && hoveredKey === null && !downloadsStackOpen;

  const renderTooltip = (label: string) => (
    <div
      className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 -translate-x-1/2 z-[560] whitespace-nowrap rounded-md px-2.5 py-0.5 text-[12px] font-medium shadow-md"
      style={{
        background: isLight ? 'rgba(245, 245, 247, 0.9)' : 'rgba(38, 38, 42, 0.88)',
        backdropFilter: 'blur(24px) saturate(180%)',
        WebkitBackdropFilter: 'blur(24px) saturate(180%)',
        border: isLight
          ? '0.5px solid rgba(0, 0, 0, 0.14)'
          : '0.5px solid rgba(255, 255, 255, 0.2)',
        color: isLight ? '#1d1d1f' : '#f5f5f7',
      }}
    >
      {label}
    </div>
  );

  const downloadsScale = computeScale('downloads');
  const downloadsPx = Math.round(baseSize * downloadsScale);
  const trashScale = computeScale('trash');
  const trashPx = Math.round(baseSize * trashScale);

  return (
    <>
      {dockAutoHide && (
        <div
          onMouseEnter={() => setEdgeReveal(true)}
          className="fixed bottom-0 left-0 right-0 h-3 z-[490]"
        />
      )}

      <div
        onMouseLeave={() => {
          setMouseX(null);
          setHoveredKey(null);
          setEdgeReveal(false);
        }}
        className={`fixed bottom-[6px] left-1/2 -translate-x-1/2 z-[500] transition-transform duration-300 ease-out ${
          hiddenByAutoHide ? 'translate-y-[92px]' : 'translate-y-0'
        }`}
      >
        <div
          onMouseMove={(e) => setMouseX(e.clientX)}
          className="rounded-[18px] flex items-end gap-[5px]"
          style={{
            padding: '4px 6px',
            background: isLight
              ? 'rgba(245, 246, 250, 0.48)'
              : 'rgba(28, 30, 38, 0.42)',
            backdropFilter: 'blur(40px) saturate(200%)',
            WebkitBackdropFilter: 'blur(40px) saturate(200%)',
            border: isLight
              ? '0.5px solid rgba(255, 255, 255, 0.72)'
              : '0.5px solid rgba(255, 255, 255, 0.22)',
            boxShadow: isLight
              ? '0 14px 36px rgba(0, 0, 0, 0.18), 0 0 0 0.5px rgba(0, 0, 0, 0.08), inset 0 0.5px 0 rgba(255, 255, 255, 0.85)'
              : '0 18px 42px rgba(0, 0, 0, 0.48), 0 0 0 0.5px rgba(0, 0, 0, 0.45), inset 0 0.5px 0 rgba(255, 255, 255, 0.28)',
          }}
        >
          {DOCK_APPS.map((appId) => {
            const appFrames = frames.filter((f) => f.tabs.some((t) => t.appId === appId));
            const isRunning = appFrames.length > 0 || appId === 'files';
            const scale = computeScale(appId);
            const scaledPx = Math.round(baseSize * scale);
            const appLabel = MAC_APP_LABELS[appId] ?? APP_TITLES[appId];

            return (
              <div
                key={appId}
                className="relative flex flex-col items-center"
                onMouseEnter={() => setHoveredKey(appId)}
                onMouseLeave={() => setHoveredKey((cur) => (cur === appId ? null : cur))}
              >
                {hoveredKey === appId && renderTooltip(appLabel)}

                <button
                  ref={(el) => {
                    itemRefs.current[appId] = el;
                  }}
                  type="button"
                  data-testid={`dock-app-${appId}`}
                  onClick={() => handleDockClick(appId)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    openContextMenu(
                      e.clientX,
                      e.clientY,
                      [
                        ...appFrames.map((f) => {
                          const t = f.tabs.find((tb) => tb.id === f.activeTabId) ?? f.tabs[0];
                          return {
                            id: `win-${f.id}`,
                            label: t.title,
                            onSelect: () => focusFrame(f.id),
                          };
                        }),
                        {
                          id: 'open-new',
                          label: appFrames.length > 0 ? 'New Window' : 'Open',
                          dividerAfter: appFrames.length > 0,
                          onSelect: () => openApp(appId, { forceNewWindow: appFrames.length > 0 }),
                        },
                        ...(appFrames.length > 0
                          ? [
                              {
                                id: 'hide',
                                label: 'Hide',
                                onSelect: () => appFrames.forEach((f) => minimizeFrame(f.id)),
                              },
                              ...(appId !== 'files'
                                ? [
                                    {
                                      id: 'quit',
                                      label: 'Quit',
                                      onSelect: () => appFrames.forEach((f) => closeFrame(f.id)),
                                    },
                                  ]
                                : []),
                            ]
                          : []),
                      ],
                      undefined
                    );
                  }}
                  className="transition-transform duration-75 ease-out active:brightness-90 focus:outline-none"
                  style={{
                    transform: `translateY(${-(scaledPx - baseSize) * 0.42}px)`,
                  }}
                >
                  <AppIcon appId={appId} size={scaledPx} />
                </button>

                {/* 4px Luminous Open Indicator Dot */}
                <span
                  className={`mt-[2px] h-[4px] w-[4px] rounded-full transition-opacity duration-200 ${
                    isRunning
                      ? isLight
                        ? 'bg-black/65 opacity-100'
                        : 'bg-white/90 shadow-[0_0_4px_rgba(255,255,255,0.65)] opacity-100'
                      : 'opacity-0'
                  }`}
                />
              </div>
            );
          })}

          {/* Vertical Hairline Divider */}
          <div
            className={`w-[0.5px] mx-1 self-stretch my-1.5 ${
              isLight ? 'bg-black/20' : 'bg-white/25'
            }`}
          />

          {/* Downloads Stack Folder */}
          <div
            className="relative flex flex-col items-center"
            onMouseEnter={() => setHoveredKey('downloads')}
            onMouseLeave={() => setHoveredKey((cur) => (cur === 'downloads' ? null : cur))}
          >
            {hoveredKey === 'downloads' && !downloadsStackOpen && renderTooltip('Downloads')}

            {downloadsStackOpen && (
              <div
                onClick={(e) => e.stopPropagation()}
                className="absolute bottom-[calc(100%+14px)] right-0 w-[236px] rounded-[14px] p-2 z-[580] nova-pop-in"
                style={{
                  background: isLight
                    ? 'rgba(246, 246, 249, 0.88)'
                    : 'rgba(34, 34, 39, 0.86)',
                  backdropFilter: 'blur(40px) saturate(200%)',
                  WebkitBackdropFilter: 'blur(40px) saturate(200%)',
                  border: isLight
                    ? '0.5px solid rgba(0, 0, 0, 0.14)'
                    : '0.5px solid rgba(255, 255, 255, 0.2)',
                  boxShadow: '0 18px 44px rgba(0, 0, 0, 0.42)',
                  color: isLight ? '#1d1d1f' : '#f5f5f7',
                }}
              >
                <div className="px-2 py-1 text-[11px] font-semibold opacity-55 flex items-center justify-between">
                  <span>Downloads</span>
                  <span>{downloadsItems.length} items</span>
                </div>
                <div className="max-h-[190px] overflow-y-auto flex flex-col gap-0.5 my-1">
                  {downloadsItems.length === 0 ? (
                    <div className="px-2.5 py-4 text-center text-[12px] opacity-50">
                      Downloads folder is empty
                    </div>
                  ) : (
                    downloadsItems.slice(0, 6).map((node) => (
                      <button
                        key={node.id}
                        type="button"
                        onClick={() => {
                          openVfsNode(node);
                          setDownloadsStackOpen(false);
                        }}
                        className="w-full px-2.5 py-1.5 rounded-[7px] text-[12.5px] text-left truncate hover:bg-[#007AFF] hover:text-white transition-none"
                      >
                        {node.name}
                      </button>
                    ))
                  )}
                </div>
                <div
                  className={`my-1 h-[0.5px] ${isLight ? 'bg-black/10' : 'bg-white/15'}`}
                />
                <button
                  type="button"
                  onClick={() => {
                    openApp('files', { filePath: '/Users/nova/Downloads', title: 'Downloads' });
                    setDownloadsStackOpen(false);
                  }}
                  className="w-full px-2.5 py-1 rounded-[7px] text-[12.5px] font-medium text-center text-[#007AFF] hover:bg-[#007AFF] hover:text-white transition-none"
                >
                  Open in Finder
                </button>
              </div>
            )}

            <button
              ref={(el) => {
                itemRefs.current['downloads'] = el;
              }}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDownloadsStackOpen((v) => !v);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openContextMenu(e.clientX, e.clientY, [
                  {
                    id: 'open-dl',
                    label: 'Open "Downloads"',
                    onSelect: () =>
                      openApp('files', { filePath: '/Users/nova/Downloads', title: 'Downloads' }),
                  },
                ]);
              }}
              className="transition-transform duration-75 ease-out active:brightness-90 focus:outline-none"
              style={{
                transform: `translateY(${-(downloadsPx - baseSize) * 0.42}px)`,
              }}
            >
              <DownloadsFolderIcon size={downloadsPx} />
            </button>
            <span className="mt-[2px] h-[4px] w-[4px] opacity-0" />
          </div>

          {/* Realistic Frosted-Glass / Wire Trash Bin */}
          <div
            className="relative flex flex-col items-center"
            onMouseEnter={() => setHoveredKey('trash')}
            onMouseLeave={() => setHoveredKey((cur) => (cur === 'trash' ? null : cur))}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const vfsPath = e.dataTransfer.getData('text/nova-vfs-path');
              if (vfsPath && moveToTrash(vfsPath)) {
                flashPillHud({ icon: 'check', label: 'Moved to Trash' });
              }
            }}
          >
            {hoveredKey === 'trash' &&
              renderTooltip(trashCount > 0 ? `Trash (${trashCount})` : 'Trash')}

            <button
              ref={(el) => {
                itemRefs.current['trash'] = el;
              }}
              type="button"
              onClick={() => openApp('files', { filePath: '__trash__', title: 'Trash' })}
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                openContextMenu(e.clientX, e.clientY, [
                  {
                    id: 'open-trash',
                    label: 'Open',
                    dividerAfter: trashCount > 0,
                    onSelect: () => openApp('files', { filePath: '__trash__', title: 'Trash' }),
                  },
                  ...(trashCount > 0
                    ? [
                        {
                          id: 'empty-trash',
                          label: 'Empty Trash',
                          onSelect: () => {
                            emptyTrash();
                            flashPillHud({ icon: 'check', label: 'Trash Emptied' });
                          },
                        },
                      ]
                    : []),
                ]);
              }}
              className="transition-transform duration-75 ease-out active:brightness-90 focus:outline-none"
              style={{
                transform: `translateY(${-(trashPx - baseSize) * 0.42}px)`,
              }}
            >
              <MacTrashIcon size={trashPx} hasItems={trashCount > 0} />
            </button>
            <span className="mt-[2px] h-[4px] w-[4px] opacity-0" />
          </div>
        </div>
      </div>
    </>
  );
};
