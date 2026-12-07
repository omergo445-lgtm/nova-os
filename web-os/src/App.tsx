import React, { useEffect, useState } from 'react';
import { WallpaperCanvas } from './shell/WallpaperCanvas';
import { LockScreen } from './shell/LockScreen';
import { TopBar } from './shell/TopBar';
import { Dock } from './shell/Dock';
import { WindowFrame } from './shell/WindowFrame';
import { SnapOverlay } from './shell/SnapOverlay';
import { StageRail } from './shell/StageRail';
import { MissionControl } from './shell/MissionControl';
import { NovaCommand } from './shell/NovaCommand';
import { DropShelf } from './shell/DropShelf';
import { DesktopWidgets } from './shell/DesktopWidgets';
import { ControlCenter } from './shell/ControlCenter';
import { NotificationCenter } from './shell/NotificationCenter';
import { ContextMenu } from './shell/ContextMenu';
import { QuickLookModal } from './shell/QuickLookModal';

import { NovaFiles } from './apps/files/NovaFiles';
import { SafariApp } from './apps/safari/SafariApp';
import { MessagesApp } from './apps/messages/MessagesApp';
import { MailApp } from './apps/mail/MailApp';
import { CalendarApp } from './apps/calendar/CalendarApp';
import { WeatherApp } from './apps/weather/WeatherApp';
import { NovaTerminal } from './apps/terminal/NovaTerminal';
import { NovaSettings } from './apps/settings/NovaSettings';
import { SystemMonitor } from './apps/monitor/SystemMonitor';
import { NovaNotes } from './apps/notes/NovaNotes';
import { NovaCode } from './apps/code/NovaCode';
import { Calculator } from './apps/calculator/Calculator';
import { ClockApp } from './apps/clock/ClockApp';
import { NovaMusic } from './apps/music/NovaMusic';
import { PhotosApp } from './apps/photos/PhotosApp';
import { NovaSketch } from './apps/sketch/NovaSketch';

import type { AppId } from './core/wm/types';
import { useWmStore } from './core/wm/wmStore';
import { useVfsStore } from './core/vfs/vfsStore';
import { useSettingsStore } from './core/theme/settingsStore';
import { useOsStore, openVfsNode } from './core/os/osStore';

const MacintoshHdGlyph: React.FC = () => (
  <svg viewBox="0 0 64 64" className="w-[52px] h-[52px] drop-shadow-[0_4px_10px_rgba(0,0,0,0.38)]">
    <defs>
      <linearGradient id="hdTop" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#F4F5F7" />
        <stop offset="55%" stopColor="#D5D8DF" />
        <stop offset="100%" stopColor="#AEB4BF" />
      </linearGradient>
      <linearGradient id="hdFront" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="#7A808C" />
        <stop offset="22%" stopColor="#B8BEC9" />
        <stop offset="50%" stopColor="#D4D8E0" />
        <stop offset="78%" stopColor="#AEB4C0" />
        <stop offset="100%" stopColor="#6D737F" />
      </linearGradient>
    </defs>
    {/* Angled Top Brushed Aluminum Surface */}
    <path
      d="M14 14 H50 C52.2 14 54.1 15.5 54.6 17.6 L58.5 41.5 H5.5 L9.4 17.6 C9.9 15.5 11.8 14 14 14 Z"
      fill="url(#hdTop)"
      stroke="rgba(255,255,255,0.8)"
      strokeWidth="0.7"
    />
    {/* Subtle Embossed Drive Emblem */}
    <ellipse cx="32" cy="27.5" rx="9" ry="5.5" fill="rgba(90,96,110,0.18)" />
    <ellipse cx="32" cy="27.5" rx="3.2" ry="2" fill="rgba(255,255,255,0.65)" />
    {/* Front Bevel Edge */}
    <rect
      x="5.5"
      y="40.5"
      width="53"
      height="10.5"
      rx="3.2"
      fill="url(#hdFront)"
      stroke="rgba(0,0,0,0.28)"
      strokeWidth="0.6"
    />
    {/* Power LED Slit */}
    <rect x="47" y="45" width="5" height="1.6" rx="0.8" fill="#FFFFFF" opacity="0.9" />
    <circle cx="12" cy="45.8" r="1" fill="#4B5563" />
    <circle cx="52" cy="45.8" r="1" fill="#4B5563" />
  </svg>
);

const MacFolderGlyph: React.FC = () => (
  <svg viewBox="0 0 64 64" className="w-[50px] h-[50px] drop-shadow-[0_4px_9px_rgba(0,0,0,0.32)]">
    <defs>
      <linearGradient id="deskFolderBack" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#38B6F8" />
        <stop offset="100%" stopColor="#007AFF" />
      </linearGradient>
      <linearGradient id="deskFolderFront" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#7BE3FF" />
        <stop offset="40%" stopColor="#42BDFB" />
        <stop offset="100%" stopColor="#0C86FF" />
      </linearGradient>
    </defs>
    <path
      d="M7 15.5C7 12.7 9.3 10.5 12 10.5H24C25.8 10.5 27.5 11.4 28.5 12.9L30.4 15.6H52C54.8 15.6 57 17.8 57 20.6V49.5C57 52.3 54.8 54.5 52 54.5H12C9.3 54.5 7 52.3 7 49.5V15.5Z"
      fill="url(#deskFolderBack)"
    />
    <rect x="6.5" y="21" width="51" height="34" rx="6" fill="url(#deskFolderFront)" stroke="rgba(255,255,255,0.45)" strokeWidth="0.75" />
    <path d="M12 21.8H52" stroke="rgba(255,255,255,0.75)" strokeWidth="1" strokeLinecap="round" />
  </svg>
);

const MacDocGlyph: React.FC<{ ext: string }> = ({ ext }) => (
  <svg viewBox="0 0 64 64" className="w-[50px] h-[50px] drop-shadow-[0_4px_9px_rgba(0,0,0,0.32)]">
    <defs>
      <linearGradient id="docBody" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#FFFFFF" />
        <stop offset="100%" stopColor="#E6E9F0" />
      </linearGradient>
    </defs>
    <path
      d="M14 7 H39 L50 18 V53 C50 55.2 48.2 57 46 57 H14 C11.8 57 10 55.2 10 53 V11 C10 8.8 11.8 7 14 7 Z"
      fill="url(#docBody)"
      stroke="rgba(0,0,0,0.12)"
      strokeWidth="0.8"
    />
    <path d="M39 7 V15.5 C39 16.9 40.1 18 41.5 18 H50 Z" fill="#CBD2DF" />
    <rect x="16" y="24" width="24" height="2.4" rx="1.2" fill="#94A3B8" opacity="0.65" />
    <rect x="16" y="30" width="30" height="2.2" rx="1.1" fill="#94A3B8" opacity="0.48" />
    <rect x="16" y="35.5" width="27" height="2.2" rx="1.1" fill="#94A3B8" opacity="0.48" />
    <rect x="16" y="41" width="19" height="2.2" rx="1.1" fill="#94A3B8" opacity="0.48" />
    <text
      x="30"
      y="52.5"
      textAnchor="middle"
      fontSize="7.5"
      fontWeight="700"
      fill="#64748B"
    >
      {ext.toUpperCase().slice(0, 4)}
    </text>
  </svg>
);

export const App: React.FC = () => {
  const hydrateVfs = useVfsStore((s) => s.hydrate);
  const vfsList = useVfsStore((s) => s.list);
  const mkdir = useVfsStore((s) => s.mkdir);
  const writeFile = useVfsStore((s) => s.writeFile);
  const copyNode = useVfsStore((s) => s.copy);
  const moveToTrash = useVfsStore((s) => s.moveToTrash);
  // Subscribe to vfs nodes for Desktop icons reactivity
  useVfsStore((s) => s.nodes);

  const syncDomTheme = useSettingsStore((s) => s.syncDomTheme);
  const brightness = useSettingsStore((s) => s.brightness);
  const nightShift = useSettingsStore((s) => s.nightShift);
  const stageRailOpen = useSettingsStore((s) => s.stageRailOpen);
  const dockAutoHide = useSettingsStore((s) => s.dockAutoHide);
  const showDesktopWidgets = useSettingsStore((s) => s.showDesktopWidgets);
  const updateSettings = useSettingsStore((s) => s.updateSettings);

  const frames = useWmStore((s) => s.frames);
  const activeSpaceId = useWmStore((s) => s.activeSpaceId);
  const focusedFrameId = useWmStore((s) => s.focusedFrameId);
  const openApp = useWmStore((s) => s.openApp);
  const snapFrame = useWmStore((s) => s.snapFrame);
  const toggleMaximizeFrame = useWmStore((s) => s.toggleMaximizeFrame);
  const switchRelativeSpace = useWmStore((s) => s.switchRelativeSpace);

  const locked = useOsStore((s) => s.locked);
  const lockSession = useOsStore((s) => s.lockSession);
  const openNovaCommand = useOsStore((s) => s.openNovaCommand);
  const toggleMissionControl = useOsStore((s) => s.toggleMissionControl);
  const toggleDropShelf = useOsStore((s) => s.toggleDropShelf);
  const openContextMenu = useOsStore((s) => s.openContextMenu);
  const setQuickLookPath = useOsStore((s) => s.setQuickLookPath);
  const tickTimer = useOsStore((s) => s.tickTimer);

  const [selectedDesktopId, setSelectedDesktopId] = useState<string | null>(null);

  // Hydrate VFS & Adaptive Liquid Glass Theme
  useEffect(() => {
    syncDomTheme();
    void hydrateVfs();
  }, [hydrateVfs, syncDomTheme]);

  // Global Countdown Timer Heartbeat
  useEffect(() => {
    const id = window.setInterval(() => tickTimer(), 1000);
    return () => window.clearInterval(id);
  }, [tickTimer]);

  // Global macOS Keyboard Shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (locked) return;

      // Alt+Space or Cmd/Ctrl+K -> Spotlight Search
      if (
        (e.altKey && e.code === 'Space') ||
        ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')
      ) {
        e.preventDefault();
        openNovaCommand('all');
        return;
      }

      // Alt+V -> Clipboard History
      if (e.altKey && e.key.toLowerCase() === 'v') {
        e.preventDefault();
        openNovaCommand('clipboard');
        return;
      }

      // F3 or Alt+ArrowUp -> Mission Control
      if (e.key === 'F3' || (e.altKey && e.key === 'ArrowUp')) {
        e.preventDefault();
        toggleMissionControl();
        return;
      }

      // Ctrl+Alt+Left / Right -> Switch Space
      if (e.ctrlKey && e.altKey && e.key === 'ArrowLeft') {
        e.preventDefault();
        switchRelativeSpace(-1);
        return;
      }
      if (e.ctrlKey && e.altKey && e.key === 'ArrowRight') {
        e.preventDefault();
        switchRelativeSpace(1);
        return;
      }

      // Alt+S -> Toggle Stage Manager
      if (e.altKey && e.key.toLowerCase() === 's') {
        e.preventDefault();
        updateSettings({ stageRailOpen: !stageRailOpen });
        return;
      }

      // Alt+D -> Toggle Drop Shelf
      if (e.altKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        toggleDropShelf();
        return;
      }

      // Alt+L or Ctrl+Cmd+Q -> Lock Screen
      if (
        (e.altKey && e.key.toLowerCase() === 'l') ||
        (e.ctrlKey && e.metaKey && e.key.toLowerCase() === 'q')
      ) {
        e.preventDefault();
        lockSession();
        return;
      }

      // Alt+ArrowLeft / Right / Enter -> Tile Focused Window
      if (e.altKey && focusedFrameId && !e.ctrlKey) {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          snapFrame(
            focusedFrameId,
            'left-half',
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          );
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          snapFrame(
            focusedFrameId,
            'right-half',
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          );
        } else if (e.key === 'Enter') {
          e.preventDefault();
          toggleMaximizeFrame(
            focusedFrameId,
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          );
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    locked,
    focusedFrameId,
    stageRailOpen,
    dockAutoHide,
    openNovaCommand,
    toggleMissionControl,
    switchRelativeSpace,
    updateSettings,
    toggleDropShelf,
    lockSession,
    snapFrame,
    toggleMaximizeFrame,
  ]);

  const renderTabContent = (appId: AppId, _tabId: string, filePath?: string) => {
    switch (appId) {
      case 'files':
        return <NovaFiles initialPath={filePath} />;
      case 'safari':
        return <SafariApp initialUrl={filePath} />;
      case 'messages':
        return <MessagesApp />;
      case 'mail':
        return <MailApp />;
      case 'calendar':
        return <CalendarApp />;
      case 'weather':
        return <WeatherApp />;
      case 'terminal':
        return <NovaTerminal />;
      case 'settings':
        return <NovaSettings />;
      case 'monitor':
        return <SystemMonitor />;
      case 'notes':
        return <NovaNotes initialPath={filePath} />;
      case 'code':
        return <NovaCode initialPath={filePath} />;
      case 'calculator':
        return <Calculator />;
      case 'clock':
        return <ClockApp />;
      case 'music':
        return <NovaMusic />;
      case 'photos':
        return <PhotosApp initialPath={filePath} />;
      case 'sketch':
        return <NovaSketch />;
    }
  };

  const visibleFrames = frames.filter(
    (f) => f.spaceId === activeSpaceId && !f.minimized && !f.parkedInStage
  );

  const desktopNodes = vfsList('/Users/nova/Desktop');

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none">
      {/* Live macOS 27 Wallpaper Backdrop */}
      <WallpaperCanvas />

      {/* Desktop Surface + Right-Side macOS Desktop Icons + Context Menu */}
      {!locked && (
        <main
          data-testid="nova-desktop-surface"
          onClick={() => setSelectedDesktopId(null)}
          onContextMenu={(e) => {
            if ((e.target as HTMLElement).closest('section, aside, header, button')) return;
            e.preventDefault();
            openContextMenu(e.clientX, e.clientY, [
              {
                id: 'desk-folder',
                label: 'New Folder',
                dividerAfter: true,
                onSelect: () =>
                  mkdir(
                    `/Users/nova/Desktop/untitled folder${
                      desktopNodes.length > 0 ? ` ${desktopNodes.length + 1}` : ''
                    }`
                  ),
              },
              {
                id: 'desk-info',
                label: 'Get Info',
                dividerAfter: true,
                onSelect: () => openApp('files', { filePath: '/Users/nova/Desktop', title: 'Desktop' }),
              },
              {
                id: 'desk-wp',
                label: 'Change Wallpaper…',
                onSelect: () => openApp('settings'),
              },
              {
                id: 'desk-widgets',
                label: showDesktopWidgets ? 'Hide Widgets' : 'Edit Widgets…',
                dividerAfter: true,
                onSelect: () => updateSettings({ showDesktopWidgets: !showDesktopWidgets }),
              },
              {
                id: 'desk-note',
                label: 'New Quick Note',
                onSelect: () => {
                  const f = writeFile(
                    `/Users/nova/Desktop/Note ${desktopNodes.length + 1}.md`,
                    '# Note\n'
                  );
                  openVfsNode(f);
                },
              },
              {
                id: 'desk-cleanup',
                label: 'Clean Up',
                onSelect: () => setSelectedDesktopId(null),
              },
            ]);
          }}
          className="fixed inset-0 z-[1]"
        >
          {/* Authentic macOS Right-Side Desktop Icons (Macintosh HD + /Users/nova/Desktop) */}
          <div
            className="fixed right-[18px] top-[42px] bottom-[88px] flex flex-col flex-wrap-reverse items-center gap-3 z-[6]"
          >
            {/* Macintosh HD Drive Icon */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setSelectedDesktopId('__macintosh_hd__');
              }}
              onDoubleClick={() =>
                openApp('files', { filePath: '/', title: 'Macintosh HD' })
              }
              onContextMenu={(e) => {
                e.preventDefault();
                e.stopPropagation();
                setSelectedDesktopId('__macintosh_hd__');
                openContextMenu(e.clientX, e.clientY, [
                  {
                    id: 'open-hd',
                    label: 'Open',
                    dividerAfter: true,
                    onSelect: () => openApp('files', { filePath: '/', title: 'Macintosh HD' }),
                  },
                  {
                    id: 'info-hd',
                    label: 'Get Info',
                    onSelect: () => openApp('settings'),
                  },
                ]);
              }}
              className="w-[84px] flex flex-col items-center gap-1 text-center focus:outline-none"
            >
              <div
                className={`p-1 rounded-[8px] transition ${
                  selectedDesktopId === '__macintosh_hd__'
                    ? 'bg-black/28 ring-1 ring-white/25'
                    : ''
                }`}
              >
                <MacintoshHdGlyph />
              </div>
              <span
                className={`px-1.5 py-[1px] rounded-[4px] text-[11.5px] font-medium leading-tight line-clamp-2 ${
                  selectedDesktopId === '__macintosh_hd__'
                    ? 'bg-[#0063E1] text-white'
                    : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]'
                }`}
              >
                Macintosh HD
              </span>
            </button>

            {/* User Desktop VFS Items */}
            {desktopNodes.map((node) => {
              const isSelected = selectedDesktopId === node.id;
              const ext = node.name.includes('.') ? node.name.split('.').pop() ?? 'TXT' : 'FILE';

              return (
                <button
                  key={node.id}
                  type="button"
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/nova-vfs-path', node.path)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedDesktopId(node.id);
                  }}
                  onDoubleClick={() => openVfsNode(node)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setSelectedDesktopId(node.id);
                    openContextMenu(e.clientX, e.clientY, [
                      {
                        id: 'open-node',
                        label: 'Open',
                        onSelect: () => openVfsNode(node),
                      },
                      ...(node.type === 'file'
                        ? [
                            {
                              id: 'ql-node',
                              label: 'Quick Look',
                              dividerAfter: true,
                              onSelect: () => setQuickLookPath(node.path),
                            },
                          ]
                        : []),
                      {
                        id: 'dup-node',
                        label: 'Duplicate',
                        dividerAfter: true,
                        onSelect: () => copyNode(node.path, '/Users/nova/Desktop'),
                      },
                      {
                        id: 'trash-node',
                        label: 'Move to Trash',
                        danger: true,
                        onSelect: () => moveToTrash(node.path),
                      },
                    ]);
                  }}
                  className="w-[84px] flex flex-col items-center gap-1 text-center focus:outline-none"
                >
                  <div
                    className={`p-1 rounded-[8px] transition ${
                      isSelected ? 'bg-black/28 ring-1 ring-white/25' : ''
                    }`}
                  >
                    {node.type === 'folder' ? (
                      <MacFolderGlyph />
                    ) : node.mimeType.startsWith('image/') && node.content ? (
                      <img
                        src={node.content}
                        alt={node.name}
                        className="w-[48px] h-[48px] object-cover rounded-[5px] border-2 border-white shadow-md"
                      />
                    ) : (
                      <MacDocGlyph ext={ext} />
                    )}
                  </div>
                  <span
                    className={`px-1.5 py-[1px] rounded-[4px] text-[11.5px] font-medium leading-tight line-clamp-2 max-w-[84px] break-words ${
                      isSelected
                        ? 'bg-[#0063E1] text-white'
                        : 'text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]'
                    }`}
                  >
                    {node.name}
                  </span>
                </button>
              );
            })}
          </div>

          <DesktopWidgets />
          <StageRail />
          <SnapOverlay />

          {/* Active Workspace Windows */}
          {visibleFrames.map((frame) => (
            <WindowFrame
              key={frame.id}
              frame={frame}
              renderTabContent={renderTabContent}
            />
          ))}

          <TopBar />
          <Dock />
          <DropShelf />
          <ControlCenter />
          <NotificationCenter />
          <MissionControl />
          <NovaCommand />
          <QuickLookModal />
          <ContextMenu />
        </main>
      )}

      {/* Lock Screen Overlay */}
      {locked && <LockScreen />}

      {/* Display Compositor Overlays (Brightness & Night Shift Warmth) */}
      {brightness < 100 && (
        <div
          className="pointer-events-none fixed inset-0 z-[950]"
          style={{ background: `rgba(0, 0, 0, ${(100 - brightness) / 115})` }}
        />
      )}
      {nightShift > 0 && (
        <div
          className="pointer-events-none fixed inset-0 z-[951] mix-blend-multiply"
          style={{ background: `rgba(255, 166, 84, ${nightShift / 220})` }}
        />
      )}
    </div>
  );
};
