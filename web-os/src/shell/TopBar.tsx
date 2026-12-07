import React, { useEffect, useState } from 'react';
import { DynamicPill } from './DynamicPill';
import type { AppId } from '../core/wm/types';
import { useWmStore, APP_TITLES } from '../core/wm/wmStore';
import { useOsStore } from '../core/os/osStore';
import { useSettingsStore } from '../core/theme/settingsStore';
import { useVfsStore } from '../core/vfs/vfsStore';

const MAC_APP_NAMES: Record<AppId, string> = {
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

type MenuKey = 'apple' | 'app' | 'file' | 'edit' | 'view' | 'go' | 'window' | 'help';

interface MenuEntry {
  id: string;
  label: string;
  shortcut?: string;
  badge?: string;
  checked?: boolean;
  disabled?: boolean;
  submenuArrow?: boolean;
  dividerAfter?: boolean;
  onSelect?: () => void;
}

export const TopBar: React.FC = () => {
  const frames = useWmStore((s) => s.frames);
  const focusedFrameId = useWmStore((s) => s.focusedFrameId);
  const activeSpaceId = useWmStore((s) => s.activeSpaceId);
  const openApp = useWmStore((s) => s.openApp);
  const focusFrame = useWmStore((s) => s.focusFrame);
  const closeFrame = useWmStore((s) => s.closeFrame);
  const minimizeFrame = useWmStore((s) => s.minimizeFrame);
  const snapFrame = useWmStore((s) => s.snapFrame);
  const toggleMaximizeFrame = useWmStore((s) => s.toggleMaximizeFrame);
  const mergeFramesIntoTabs = useWmStore((s) => s.mergeFramesIntoTabs);
  const resetWm = useWmStore((s) => s.resetWm);

  const openNovaCommand = useOsStore((s) => s.openNovaCommand);
  const toggleMissionControl = useOsStore((s) => s.toggleMissionControl);
  const toggleControlCenter = useOsStore((s) => s.toggleControlCenter);
  const toggleNotificationCenter = useOsStore((s) => s.toggleNotificationCenter);
  const toggleDropShelf = useOsStore((s) => s.toggleDropShelf);
  const lockSession = useOsStore((s) => s.lockSession);
  const dropShelfOpen = useOsStore((s) => s.dropShelfOpen);
  const copyToClipboard = useOsStore((s) => s.copyToClipboard);
  const flashPillHud = useOsStore((s) => s.flashPillHud);

  const theme = useSettingsStore((s) => s.theme);
  const userName = useSettingsStore((s) => s.userName);
  const stageRailOpen = useSettingsStore((s) => s.stageRailOpen);
  const dockAutoHide = useSettingsStore((s) => s.dockAutoHide);
  const wifiEnabled = useSettingsStore((s) => s.wifiEnabled);
  const doNotDisturb = useSettingsStore((s) => s.doNotDisturb);
  const showDesktopWidgets = useSettingsStore((s) => s.showDesktopWidgets);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const resetSettings = useSettingsStore((s) => s.resetSettings);

  const mkdir = useVfsStore((s) => s.mkdir);
  const list = useVfsStore((s) => s.list);
  const resetToSeed = useVfsStore((s) => s.resetToSeed);

  const [openMenu, setOpenMenu] = useState<MenuKey | null>(null);
  const [aboutMacOpen, setAboutMacOpen] = useState(false);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!openMenu) return;
    const close = () => setOpenMenu(null);
    window.addEventListener('click', close);
    return () => window.removeEventListener('click', close);
  }, [openMenu]);

  const isLight = theme === 'light';
  const focusedFrame = frames.find((f) => f.id === focusedFrameId);
  const activeTab = focusedFrame?.tabs.find((t) => t.id === focusedFrame.activeTabId);
  const activeAppId: AppId = activeTab?.appId ?? 'files';
  const activeAppName = MAC_APP_NAMES[activeAppId] ?? APP_TITLES[activeAppId] ?? 'Finder';

  const visibleSpaceFrames = frames.filter(
    (f) => f.spaceId === activeSpaceId && !f.minimized && !f.parkedInStage
  );

  // Format exact macOS clock: "Wed Dec 2  7:30 PM"
  const weekday = now.toLocaleDateString('en-US', { weekday: 'short' });
  const month = now.toLocaleDateString('en-US', { month: 'short' });
  const day = now.getDate();
  const timeStr = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });

  const handleMenuToggle = (key: MenuKey) => {
    setOpenMenu((cur) => (cur === key ? null : key));
  };

  const handleMenuHover = (key: MenuKey) => {
    if (openMenu !== null && openMenu !== key) {
      setOpenMenu(key);
    }
  };

  const menuPopoverStyle: React.CSSProperties = {
    background: isLight ? 'rgba(246, 246, 249, 0.84)' : 'rgba(34, 34, 39, 0.82)',
    backdropFilter: 'blur(44px) saturate(200%)',
    WebkitBackdropFilter: 'blur(44px) saturate(200%)',
    border: isLight
      ? '0.5px solid rgba(0, 0, 0, 0.16)'
      : '0.5px solid rgba(255, 255, 255, 0.2)',
    boxShadow: isLight
      ? '0 14px 36px rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.08), inset 0 0.5px 0 rgba(255, 255, 255, 0.85)'
      : '0 18px 44px rgba(0, 0, 0, 0.52), 0 2px 8px rgba(0, 0, 0, 0.35), inset 0 0.5px 0 rgba(255, 255, 255, 0.24)',
    color: isLight ? '#1d1d1f' : '#f5f5f7',
  };

  const renderDropdown = (items: MenuEntry[], className = 'left-0 min-w-[232px]') => (
    <div
      onClick={(e) => e.stopPropagation()}
      style={menuPopoverStyle}
      className={`absolute top-[27px] rounded-[11px] p-[5px] z-[660] select-none ${className}`}
    >
      {items.map((item) => (
        <React.Fragment key={item.id}>
          <button
            type="button"
            disabled={item.disabled}
            onClick={() => {
              if (item.disabled) return;
              item.onSelect?.();
              setOpenMenu(null);
            }}
            className={`group w-full flex items-center justify-between gap-5 px-2.5 py-[3px] rounded-[6px] text-[13px] leading-[18px] text-left transition-none ${
              item.disabled
                ? 'opacity-35 cursor-default'
                : 'hover:bg-[#007AFF] hover:text-white cursor-default'
            }`}
          >
            <span className="flex items-center gap-1.5 min-w-0">
              {item.checked !== undefined && (
                <span className="w-3 text-[11px] font-bold text-center shrink-0">
                  {item.checked ? '✓' : ''}
                </span>
              )}
              <span className="truncate">{item.label}</span>
            </span>
            <span className="flex items-center gap-1.5 shrink-0">
              {item.badge && (
                <span className="px-1.5 py-[1px] rounded-full text-[10.5px] bg-black/10 dark:bg-white/15 group-hover:bg-white/25 group-hover:text-white">
                  {item.badge}
                </span>
              )}
              {item.shortcut && (
                <span className="text-[12px] tracking-tight opacity-55 group-hover:opacity-95 group-hover:text-white">
                  {item.shortcut}
                </span>
              )}
              {item.submenuArrow && (
                <span className="text-[10px] opacity-55 group-hover:opacity-95 group-hover:text-white">
                  ▸
                </span>
              )}
            </span>
          </button>
          {item.dividerAfter && (
            <div
              className={`my-[4px] mx-2.5 h-[0.5px] ${
                isLight ? 'bg-black/[0.11]' : 'bg-white/[0.14]'
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );

  const appleMenuItems: MenuEntry[] = [
    {
      id: 'about-mac',
      label: 'About This Mac',
      dividerAfter: true,
      onSelect: () => setAboutMacOpen(true),
    },
    {
      id: 'sys-settings',
      label: 'System Settings…',
      shortcut: '⌘,',
      onSelect: () => openApp('settings'),
    },
    {
      id: 'app-store',
      label: 'App Store…',
      badge: '2 updates',
      dividerAfter: true,
      onSelect: () => openApp('safari', { filePath: 'https://apple.com/macos/macos-27' }),
    },
    {
      id: 'recent-items',
      label: 'Recent Items',
      submenuArrow: true,
      onSelect: () => openApp('files', { filePath: '/Users/nova/Desktop' }),
    },
    {
      id: 'force-quit',
      label: 'Force Quit…',
      shortcut: '⌥⌘⎋',
      dividerAfter: true,
      onSelect: () => openApp('monitor'),
    },
    {
      id: 'sleep',
      label: 'Sleep',
      onSelect: () => lockSession(),
    },
    {
      id: 'restart',
      label: 'Restart…',
      onSelect: async () => {
        resetSettings();
        resetWm();
        await resetToSeed();
      },
    },
    {
      id: 'shutdown',
      label: 'Shut Down…',
      dividerAfter: true,
      onSelect: () => lockSession(),
    },
    {
      id: 'lock-screen',
      label: 'Lock Screen',
      shortcut: '⌃⌘Q',
      onSelect: () => lockSession(),
    },
    {
      id: 'logout',
      label: `Log Out ${userName}…`,
      shortcut: '⇧⌘Q',
      onSelect: () => lockSession(),
    },
  ];

  const appMenuItems: MenuEntry[] = [
    {
      id: 'about-app',
      label: `About ${activeAppName}`,
      dividerAfter: true,
      onSelect: () => {
        if (activeAppId === 'files') setAboutMacOpen(true);
        else openApp(activeAppId);
      },
    },
    {
      id: 'app-prefs',
      label: 'Settings…',
      shortcut: '⌘,',
      dividerAfter: true,
      onSelect: () => openApp('settings'),
    },
    {
      id: 'hide-app',
      label: `Hide ${activeAppName}`,
      shortcut: '⌘H',
      disabled: !focusedFrame,
      onSelect: () => {
        if (focusedFrame) minimizeFrame(focusedFrame.id);
      },
    },
    {
      id: 'quit-app',
      label: `Quit ${activeAppName}`,
      shortcut: '⌘Q',
      disabled: !focusedFrame,
      onSelect: () => {
        frames
          .filter((f) => f.tabs.some((t) => t.appId === activeAppId))
          .forEach((f) => closeFrame(f.id));
      },
    },
  ];

  const fileMenuItems: MenuEntry[] = [
    {
      id: 'new-win',
      label: `New ${activeAppName} Window`,
      shortcut: '⌘N',
      onSelect: () => openApp(activeAppId, { forceNewWindow: true }),
    },
    {
      id: 'new-folder',
      label: 'New Folder',
      shortcut: '⇧⌘N',
      onSelect: () => {
        const count = list('/Users/nova/Desktop').length;
        mkdir(`/Users/nova/Desktop/untitled folder${count > 0 ? ` ${count + 1}` : ''}`);
      },
    },
    {
      id: 'new-note',
      label: 'New Note',
      shortcut: '⌥⌘N',
      dividerAfter: true,
      onSelect: () => openApp('notes'),
    },
    {
      id: 'open-spotlight',
      label: 'Open…',
      shortcut: '⌘O',
      dividerAfter: true,
      onSelect: () => openNovaCommand('all'),
    },
    {
      id: 'close-win',
      label: 'Close Window',
      shortcut: '⌘W',
      disabled: !focusedFrame,
      onSelect: () => {
        if (focusedFrame) closeFrame(focusedFrame.id);
      },
    },
  ];

  const editMenuItems: MenuEntry[] = [
    { id: 'undo', label: 'Undo', shortcut: '⌘Z', disabled: true },
    { id: 'redo', label: 'Redo', shortcut: '⇧⌘Z', disabled: true, dividerAfter: true },
    { id: 'cut', label: 'Cut', shortcut: '⌘X', disabled: true },
    {
      id: 'copy',
      label: 'Copy',
      shortcut: '⌘C',
      onSelect: () => {
        const sel = window.getSelection()?.toString();
        if (sel) copyToClipboard(sel, activeAppName);
      },
    },
    { id: 'paste', label: 'Paste', shortcut: '⌘V', disabled: true },
    { id: 'select-all', label: 'Select All', shortcut: '⌘A', dividerAfter: true },
    {
      id: 'show-clipboard',
      label: 'Show Clipboard',
      onSelect: () => openNovaCommand('clipboard'),
    },
  ];

  const viewMenuItems: MenuEntry[] = [
    {
      id: 'view-stage',
      label: 'Stage Manager',
      checked: stageRailOpen,
      shortcut: '⌥S',
      onSelect: () => updateSettings({ stageRailOpen: !stageRailOpen }),
    },
    {
      id: 'view-widgets',
      label: 'Show Desktop Widgets',
      checked: showDesktopWidgets,
      onSelect: () => updateSettings({ showDesktopWidgets: !showDesktopWidgets }),
    },
    {
      id: 'view-shelf',
      label: 'Show Drop Shelf',
      checked: dropShelfOpen,
      shortcut: '⌥D',
      dividerAfter: true,
      onSelect: () => toggleDropShelf(),
    },
    {
      id: 'view-dock-hide',
      label: dockAutoHide ? 'Turn Dock Hiding Off' : 'Turn Dock Hiding On',
      shortcut: '⌥⌘D',
      dividerAfter: true,
      onSelect: () => updateSettings({ dockAutoHide: !dockAutoHide }),
    },
    {
      id: 'fullscreen',
      label: focusedFrame?.maximized ? 'Exit Full Screen' : 'Enter Full Screen',
      shortcut: '⌃⌘F',
      disabled: !focusedFrame,
      onSelect: () => {
        if (focusedFrame) {
          toggleMaximizeFrame(
            focusedFrame.id,
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          );
        }
      },
    },
  ];

  const goMenuItems: MenuEntry[] = [
    {
      id: 'go-desktop',
      label: 'Desktop',
      shortcut: '⇧⌘D',
      onSelect: () => openApp('files', { filePath: '/Users/nova/Desktop', title: 'Desktop' }),
    },
    {
      id: 'go-docs',
      label: 'Documents',
      shortcut: '⇧⌘O',
      onSelect: () => openApp('files', { filePath: '/Users/nova/Documents', title: 'Documents' }),
    },
    {
      id: 'go-downloads',
      label: 'Downloads',
      shortcut: '⌥⌘L',
      onSelect: () => openApp('files', { filePath: '/Users/nova/Downloads', title: 'Downloads' }),
    },
    {
      id: 'go-home',
      label: 'Home',
      shortcut: '⇧⌘H',
      onSelect: () => openApp('files', { filePath: '/Users/nova', title: 'nova' }),
    },
    {
      id: 'go-computer',
      label: 'Computer',
      shortcut: '⇧⌘C',
      dividerAfter: true,
      onSelect: () => openApp('files', { filePath: '/', title: 'Macintosh HD' }),
    },
    {
      id: 'go-apps',
      label: 'Applications',
      shortcut: '⇧⌘A',
      onSelect: () => openApp('files', { filePath: '__applications__', title: 'Applications' }),
    },
    {
      id: 'go-utilities',
      label: 'Utilities',
      shortcut: '⇧⌘U',
      onSelect: () => openApp('terminal'),
    },
  ];

  const windowMenuItems: MenuEntry[] = [
    {
      id: 'win-min',
      label: 'Minimize',
      shortcut: '⌘M',
      disabled: !focusedFrame,
      onSelect: () => {
        if (focusedFrame) minimizeFrame(focusedFrame.id);
      },
    },
    {
      id: 'win-zoom',
      label: 'Zoom',
      disabled: !focusedFrame,
      onSelect: () => {
        if (focusedFrame) {
          toggleMaximizeFrame(
            focusedFrame.id,
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          );
        }
      },
    },
    {
      id: 'win-fill',
      label: 'Fill',
      shortcut: '⌃🌐F',
      disabled: !focusedFrame,
      onSelect: () => {
        if (focusedFrame) {
          snapFrame(
            focusedFrame.id,
            'maximize',
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          );
        }
      },
    },
    {
      id: 'win-center',
      label: 'Center',
      shortcut: '⌃🌐C',
      disabled: !focusedFrame,
      dividerAfter: true,
      onSelect: () => {
        if (focusedFrame) {
          snapFrame(
            focusedFrame.id,
            'center-focus',
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          );
        }
      },
    },
    {
      id: 'win-tile-left',
      label: 'Tile Window to Left of Screen',
      disabled: !focusedFrame,
      onSelect: () => {
        if (focusedFrame) {
          snapFrame(
            focusedFrame.id,
            'left-half',
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          );
        }
      },
    },
    {
      id: 'win-tile-right',
      label: 'Tile Window to Right of Screen',
      disabled: !focusedFrame,
      dividerAfter: true,
      onSelect: () => {
        if (focusedFrame) {
          snapFrame(
            focusedFrame.id,
            'right-half',
            window.innerWidth,
            window.innerHeight,
            stageRailOpen,
            dockAutoHide
          );
        }
      },
    },
    {
      id: 'win-merge',
      label: 'Merge All Windows',
      disabled: visibleSpaceFrames.length < 2,
      dividerAfter: true,
      onSelect: () => {
        if (visibleSpaceFrames.length >= 2) {
          const target = focusedFrame ?? visibleSpaceFrames[0];
          visibleSpaceFrames
            .filter((f) => f.id !== target.id)
            .forEach((f) => mergeFramesIntoTabs(f.id, target.id));
        }
      },
    },
    {
      id: 'win-mc',
      label: 'Mission Control',
      shortcut: 'F3',
      dividerAfter: frames.length > 0,
      onSelect: () => toggleMissionControl(true),
    },
    ...frames.slice(0, 8).map((f) => {
      const t = f.tabs.find((tb) => tb.id === f.activeTabId) ?? f.tabs[0];
      return {
        id: `win-focus-${f.id}`,
        label: t.title,
        checked: f.id === focusedFrameId,
        onSelect: () => focusFrame(f.id),
      };
    }),
  ];

  const helpMenuItems: MenuEntry[] = [
    {
      id: 'help-search',
      label: 'Spotlight Search…',
      shortcut: '⌘Space',
      dividerAfter: true,
      onSelect: () => openNovaCommand('all'),
    },
    {
      id: 'help-tahoe',
      label: 'macOS Tahoe Help',
      onSelect: () => openApp('safari', { filePath: 'https://apple.com/macos/macos-27' }),
    },
    {
      id: 'help-about',
      label: "What's New in macOS 27",
      onSelect: () => setAboutMacOpen(true),
    },
  ];

  const itemBtnClass = (active: boolean) =>
    `h-[22px] px-2.5 rounded-[4px] flex items-center transition-none ${
      active
        ? isLight
          ? 'bg-black/[0.12]'
          : 'bg-white/[0.22]'
        : isLight
          ? 'hover:bg-black/[0.07]'
          : 'hover:bg-white/[0.14]'
    }`;

  return (
    <>
      <header
        onClick={(e) => e.stopPropagation()}
        className="fixed top-0 left-0 right-0 h-[26px] z-[500] px-2 flex items-center justify-between text-[13px] leading-none select-none"
        style={{
          background: isLight
            ? 'rgba(246, 248, 252, 0.56)'
            : 'rgba(20, 22, 28, 0.44)',
          backdropFilter: 'blur(38px) saturate(195%)',
          WebkitBackdropFilter: 'blur(38px) saturate(195%)',
          borderBottom: isLight
            ? '0.5px solid rgba(0, 0, 0, 0.09)'
            : '0.5px solid rgba(255, 255, 255, 0.12)',
          color: isLight ? '#1d1d1f' : '#ffffff',
          textShadow: isLight ? 'none' : '0 1px 2px rgba(0, 0, 0, 0.28)',
        }}
      >
        {/* Left: Apple Logo + Bold Active App Name + Standard macOS Menus */}
        <div className="flex items-center gap-0.5">
          {/* Apple Menu */}
          <div className="relative">
            <button
              type="button"
              data-testid="nova-menu-btn"
              aria-label="Apple Menu"
              onMouseEnter={() => handleMenuHover('apple')}
              onClick={() => handleMenuToggle('apple')}
              className={itemBtnClass(openMenu === 'apple')}
            >
              <svg
                viewBox="0 0 170 170"
                className="w-[13px] h-[14px] fill-current -mt-[1px]"
                aria-hidden="true"
              >
                <path d="M150.37 130.25c-2.45 5.66-5.35 10.87-8.71 15.66-4.58 6.53-8.33 11.05-11.22 13.56-4.48 4.12-9.28 6.23-14.42 6.35-3.69 0-8.14-1.05-13.32-3.18-5.19-2.12-9.97-3.17-14.34-3.17-4.58 0-9.49 1.05-14.75 3.17-5.26 2.13-9.5 3.24-12.74 3.35-4.35.13-9.13-1.9-14.34-6.08-3.69-3.03-7.61-7.82-11.77-14.37-5.03-7.86-9.16-16.92-12.41-27.19-3.25-10.27-4.87-20.16-4.87-29.68 0-10.97 2.74-20.22 8.22-27.75 5.48-7.53 12.63-11.4 21.46-11.61 4.25 0 9.19 1.32 14.84 3.95 5.64 2.63 9.28 3.99 10.9 4.08 1.23 0 5.19-1.58 11.9-4.74 6.71-3.16 12.35-4.48 16.93-3.95 12.52 1.01 21.93 5.95 28.24 14.82-11.23 6.81-16.71 16.33-16.43 28.56.28 9.52 3.83 17.44 10.65 23.77 4.78 4.48 10.42 7.21 16.93 8.19-1.36 4.16-2.95 8.26-4.77 12.28zM119.22 31.01c0 7.46-2.73 14.43-8.19 20.9-6.58 7.69-14.54 12.13-23.2 11.44-.11-.91-.18-1.88-.18-2.91 0-7.16 3.12-14.81 8.66-21.11 2.77-3.18 6.29-5.82 10.56-7.92 4.27-2.09 8.31-3.25 12.13-3.47.15 1.05.22 2.08.22 3.07z" />
              </svg>
            </button>
            {openMenu === 'apple' && renderDropdown(appleMenuItems, 'left-0 min-w-[238px]')}
          </div>

          {/* Bold Active Application Menu */}
          <div className="relative">
            <button
              type="button"
              onMouseEnter={() => handleMenuHover('app')}
              onClick={() => handleMenuToggle('app')}
              className={`${itemBtnClass(openMenu === 'app')} font-bold tracking-[-0.01em]`}
            >
              {activeAppName}
            </button>
            {openMenu === 'app' && renderDropdown(appMenuItems, 'left-0 min-w-[210px]')}
          </div>

          {/* Standard macOS Application Menus */}
          {(
            [
              ['file', 'File', fileMenuItems],
              ['edit', 'Edit', editMenuItems],
              ['view', 'View', viewMenuItems],
              ['go', 'Go', goMenuItems],
              ['window', 'Window', windowMenuItems],
              ['help', 'Help', helpMenuItems],
            ] as Array<[MenuKey, string, MenuEntry[]]>
          ).map(([key, label, items]) => (
            <div key={key} className="relative hidden sm:block">
              <button
                type="button"
                onMouseEnter={() => handleMenuHover(key)}
                onClick={() => handleMenuToggle(key)}
                className={`${itemBtnClass(openMenu === key)} font-medium`}
              >
                {label}
              </button>
              {openMenu === key && renderDropdown(items, 'left-0 min-w-[236px]')}
            </div>
          ))}
        </div>

        {/* Right: DynamicPill (only when active) + macOS Status Bar Icons + Clock */}
        <div className="flex items-center gap-0.5">
          <DynamicPill />

          {/* Focus Moon indicator (only when Do Not Disturb is active, just like macOS) */}
          {doNotDisturb && (
            <button
              type="button"
              title="Focus: Do Not Disturb"
              onClick={() => toggleControlCenter()}
              className={itemBtnClass(false)}
            >
              <svg viewBox="0 0 16 16" className="w-[13px] h-[13px] fill-current opacity-90">
                <path d="M6.2 1.8a6.3 6.3 0 1 0 8 8 5.2 5.2 0 0 1-8-8z" />
              </svg>
            </button>
          )}

          {/* Battery Percentage + Authentic macOS Battery Outline SVG */}
          <button
            type="button"
            title="Battery: 100% — Power Source: Battery"
            onClick={() => toggleControlCenter()}
            className={`${itemBtnClass(false)} gap-1.5`}
          >
            <span className="nova-tabular text-[11.5px] font-medium hidden md:inline opacity-90">
              100%
            </span>
            <svg
              viewBox="0 0 25 12"
              className="w-[22px] h-[11px]"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="0.75"
                y="0.75"
                width="20.5"
                height="10.5"
                rx="2.75"
                stroke="currentColor"
                strokeOpacity="0.48"
                strokeWidth="1.1"
              />
              <rect
                x="2.3"
                y="2.3"
                width="17.4"
                height="7.4"
                rx="1.4"
                fill="currentColor"
              />
              <path
                d="M22.6 4.1C23.4 4.35 23.95 5.1 23.95 6C23.95 6.9 23.4 7.65 22.6 7.9V4.1Z"
                fill="currentColor"
                fillOpacity="0.48"
              />
            </svg>
          </button>

          {/* Wi-Fi Fan SVG */}
          <button
            type="button"
            title={wifiEnabled ? 'Wi-Fi: Home_5GHz' : 'Wi-Fi: Off'}
            onClick={() => {
              updateSettings({ wifiEnabled: !wifiEnabled });
              flashPillHud({
                icon: 'check',
                label: wifiEnabled ? 'Wi-Fi Turned Off' : 'Wi-Fi Connected',
              });
            }}
            className={itemBtnClass(false)}
          >
            <svg
              viewBox="0 0 18 14"
              className={`w-[15px] h-[12px] ${wifiEnabled ? 'opacity-95' : 'opacity-35'}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
            >
              <path d="M1.6 4.3C5.7 0.7 12.3 0.7 16.4 4.3" />
              <path d="M4.3 7.3C7.0 4.9 11.0 4.9 13.7 7.3" />
              <path d="M7.0 10.3C8.2 9.2 9.8 9.2 11.0 10.3" />
              <circle cx="9" cy="12.5" r="1.15" fill="currentColor" stroke="none" />
            </svg>
          </button>

          {/* Spotlight Magnifying Glass */}
          <button
            type="button"
            onClick={() => openNovaCommand('all')}
            title="Spotlight Search (⌘Space)"
            data-testid="nova-command-trigger"
            className={itemBtnClass(false)}
          >
            <svg
              viewBox="0 0 16 16"
              className="w-[13.5px] h-[13.5px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.65"
              strokeLinecap="round"
            >
              <circle cx="6.8" cy="6.8" r="4.8" />
              <path d="M10.5 10.5L14.2 14.2" />
            </svg>
          </button>

          {/* Mission Control Status Icon */}
          <button
            type="button"
            onClick={() => toggleMissionControl()}
            title="Mission Control (F3)"
            data-testid="mission-control-trigger"
            className={itemBtnClass(false)}
          >
            <svg
              viewBox="0 0 16 14"
              className="w-[14px] h-[12.5px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.35"
            >
              <rect x="1.2" y="1.5" width="7.2" height="5.2" rx="1.2" />
              <rect x="9.6" y="1.5" width="5.2" height="4.2" rx="1.1" />
              <rect x="3.2" y="8.2" width="10.4" height="4.4" rx="1.2" />
            </svg>
          </button>

          {/* Authentic macOS Two-Pill-Toggles Control Center Icon */}
          <button
            type="button"
            onClick={() => toggleControlCenter()}
            title="Control Center"
            data-testid="control-center-trigger"
            className={itemBtnClass(false)}
          >
            <svg viewBox="0 0 18 14" className="w-[15px] h-[12.5px]" fill="none">
              {/* Top pill: track + right knob */}
              <rect
                x="1"
                y="1"
                width="16"
                height="5.2"
                rx="2.6"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <circle cx="14.1" cy="3.6" r="1.95" fill="currentColor" />
              {/* Bottom pill: filled + left knob */}
              <rect
                x="1"
                y="7.8"
                width="16"
                height="5.2"
                rx="2.6"
                fill="currentColor"
                fillOpacity="0.22"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <circle cx="3.9" cy="10.4" r="1.95" fill="currentColor" />
            </svg>
          </button>

          {/* Date & Time -> Notification Center */}
          <button
            type="button"
            onClick={() => toggleNotificationCenter()}
            title="Notification Center"
            data-testid="notification-center-trigger"
            className={`${itemBtnClass(false)} nova-tabular font-medium tracking-[-0.01em] whitespace-nowrap gap-2`}
          >
            <span>
              {weekday} {month} {day}
            </span>
            <span>{timeStr}</span>
          </button>
        </div>
      </header>

      {/* Pixel-Accurate macOS 27 "About This Mac" Floating Window */}
      {aboutMacOpen && (
        <div
          onClick={() => setAboutMacOpen(false)}
          className="fixed inset-0 z-[860] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-[292px] rounded-[16px] pt-3 pb-5 px-6 flex flex-col items-center text-center select-none nova-pop-in"
            style={{
              background: isLight
                ? 'rgba(246, 246, 248, 0.88)'
                : 'rgba(36, 36, 40, 0.86)',
              backdropFilter: 'blur(48px) saturate(200%)',
              WebkitBackdropFilter: 'blur(48px) saturate(200%)',
              border: isLight
                ? '0.5px solid rgba(0, 0, 0, 0.14)'
                : '0.5px solid rgba(255, 255, 255, 0.2)',
              boxShadow:
                '0 28px 70px rgba(0, 0, 0, 0.45), 0 4px 14px rgba(0, 0, 0, 0.2), inset 0 0.5px 0 rgba(255, 255, 255, 0.35)',
              color: isLight ? '#1d1d1f' : '#f5f5f7',
            }}
          >
            {/* Top-left macOS Traffic Lights */}
            <div className="w-full flex items-center gap-2 mb-3">
              <button
                type="button"
                onClick={() => setAboutMacOpen(false)}
                title="Close"
                className="group w-3 h-3 rounded-full bg-[#FF5F57] border-[0.5px] border-[#E0443E] flex items-center justify-center"
              >
                <span className="text-[8px] font-bold text-[#4D0000] opacity-0 group-hover:opacity-100 leading-none">
                  ×
                </span>
              </button>
              <span className="w-3 h-3 rounded-full bg-current/15 border-[0.5px] border-current/10" />
              <span className="w-3 h-3 rounded-full bg-current/15 border-[0.5px] border-current/10" />
            </div>

            {/* Realistic 16" MacBook Pro SVG Illustration */}
            <div className="my-2">
              <svg viewBox="0 0 180 112" className="w-[156px] h-[96px] drop-shadow-md">
                <defs>
                  <linearGradient id="mbpScreen" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#0A3D91" />
                    <stop offset="45%" stopColor="#1E78E6" />
                    <stop offset="78%" stopColor="#4BC0E8" />
                    <stop offset="100%" stopColor="#F59E56" />
                  </linearGradient>
                  <linearGradient id="mbpBase" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#8E8E93" />
                    <stop offset="18%" stopColor="#D1D1D6" />
                    <stop offset="50%" stopColor="#E5E5EA" />
                    <stop offset="82%" stopColor="#D1D1D6" />
                    <stop offset="100%" stopColor="#8E8E93" />
                  </linearGradient>
                </defs>
                {/* Lid */}
                <rect
                  x="23"
                  y="6"
                  width="134"
                  height="86"
                  rx="6"
                  fill="#1C1C1E"
                  stroke="#636366"
                  strokeWidth="1.2"
                />
                {/* Tahoe Display */}
                <rect x="27" y="10" width="126" height="78" rx="3" fill="url(#mbpScreen)" />
                {/* Camera Notch */}
                <path d="M81 10h18v3.2a1.8 1.8 0 0 1-1.8 1.8H82.8A1.8 1.8 0 0 1 81 13.2V10z" fill="#1C1C1E" />
                {/* Refractive Tahoe Ribbon */}
                <path
                  d="M27 64 Q68 42 98 58 T153 46 L153 88 L27 88 Z"
                  fill="rgba(255,255,255,0.22)"
                />
                {/* Aluminum Unibody Base */}
                <path
                  d="M8 92 H172 L168 97.5 A4 4 0 0 1 164.2 100 H15.8 A4 4 0 0 1 12 97.5 Z"
                  fill="url(#mbpBase)"
                />
                <path d="M74 92 H106 A2 2 0 0 1 104 94.5 H76 A2 2 0 0 1 74 92 Z" fill="#8E8E93" />
              </svg>
            </div>

            <div className="text-[21px] font-bold tracking-[-0.02em] leading-tight mt-1">
              MacBook Pro
            </div>
            <div className="text-[11.5px] opacity-55 mt-0.5 mb-4">16-inch, Nov 2025</div>

            {/* Hardware & OS Specs */}
            <div className="w-full flex flex-col gap-1.5 text-[12px] mb-4">
              <div className="flex justify-between gap-3">
                <span className="opacity-55 text-right w-[44%]">Chip</span>
                <span className="font-medium text-left flex-1">Apple M5 Max</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="opacity-55 text-right w-[44%]">Memory</span>
                <span className="font-medium text-left flex-1">64 GB</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="opacity-55 text-right w-[44%]">Startup disk</span>
                <span className="font-medium text-left flex-1">Macintosh HD</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="opacity-55 text-right w-[44%]">Serial number</span>
                <span className="font-medium text-left flex-1 nova-tabular">C02TM5MAX27</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="opacity-55 text-right w-[44%]">macOS</span>
                <span className="font-medium text-left flex-1">Tahoe 27.0</span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setAboutMacOpen(false);
                openApp('settings');
              }}
              className={`px-4 py-1 rounded-[7px] text-[12px] font-medium border transition ${
                isLight
                  ? 'bg-black/[0.06] hover:bg-black/[0.11] border-black/[0.12]'
                  : 'bg-white/[0.12] hover:bg-white/[0.18] border-white/[0.16]'
              }`}
            >
              More Info…
            </button>

            <div className="mt-4 text-[9.5px] leading-snug opacity-40">
              ™ and © 1983–2026 Apple Inc.
              <br />
              All Rights Reserved.
            </div>
          </div>
        </div>
      )}
    </>
  );
};
