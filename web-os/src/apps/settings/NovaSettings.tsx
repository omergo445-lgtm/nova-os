import React, { useMemo, useState } from 'react';
import {
  Bell,
  Bluetooth,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Globe,
  HardDrive,
  Image as ImageIcon,
  Keyboard,
  Layout,
  Lock,
  Monitor,
  Moon,
  RotateCcw,
  Search,
  Settings,
  Sun,
  Upload,
  Volume2,
  Wifi,
  X,
  Check,
} from 'lucide-react';
import { useSettingsStore, type NovaSettingsState } from '../../core/theme/settingsStore';
import { WALLPAPER_PRESETS, type ThemeMode } from '../../core/theme/adaptiveGlass';
import { useOsStore } from '../../core/os/osStore';
import { useVfsStore } from '../../core/vfs/vfsStore';
import { useWmStore } from '../../core/wm/wmStore';
import keybindingsSpec from '@nova-os/design-tokens/keybindings.json';

type SettingsPaneId =
  | 'account'
  | 'wifi'
  | 'bluetooth'
  | 'network'
  | 'notifications'
  | 'sound'
  | 'focus'
  | 'general'
  | 'appearance'
  | 'desktop-dock'
  | 'displays'
  | 'wallpaper'
  | 'lock-screen'
  | 'keyboard';

type GlassVariant = 'clear' | 'tinted';

const APPLE_ACCENT_DOTS: Array<{ label: string; hex: string }> = [
  { label: 'Blue', hex: '#007AFF' },
  { label: 'Purple', hex: '#AF52DE' },
  { label: 'Pink', hex: '#FF2D55' },
  { label: 'Red', hex: '#FF3B30' },
  { label: 'Orange', hex: '#FF9500' },
  { label: 'Yellow', hex: '#FFCC00' },
  { label: 'Green', hex: '#34C759' },
  { label: 'Graphite', hex: '#8E8E93' },
];

const SIDEBAR_GROUPS: Array<
  Array<{
    id: Exclude<SettingsPaneId, 'account'>;
    label: string;
    bg: string;
    icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
  }>
> = [
  [
    { id: 'wifi', label: 'Wi-Fi', bg: '#007AFF', icon: Wifi },
    { id: 'bluetooth', label: 'Bluetooth', bg: '#007AFF', icon: Bluetooth },
    { id: 'network', label: 'Network', bg: '#007AFF', icon: Globe },
  ],
  [
    { id: 'notifications', label: 'Notifications', bg: '#FF3B30', icon: Bell },
    { id: 'sound', label: 'Sound', bg: '#FF2D55', icon: Volume2 },
    { id: 'focus', label: 'Focus', bg: '#5856D6', icon: Moon },
  ],
  [
    { id: 'general', label: 'General', bg: '#8E8E93', icon: Settings },
    { id: 'appearance', label: 'Appearance', bg: 'appearance-split', icon: Sun },
    { id: 'desktop-dock', label: 'Desktop & Dock', bg: '#1C1C1E', icon: Layout },
    { id: 'displays', label: 'Displays', bg: '#007AFF', icon: Monitor },
    { id: 'wallpaper', label: 'Wallpaper', bg: '#32ADE6', icon: ImageIcon },
    { id: 'lock-screen', label: 'Lock Screen', bg: '#30B0C7', icon: Lock },
    { id: 'keyboard', label: 'Keyboard', bg: '#8E8E93', icon: Keyboard },
  ],
];

const PANE_TITLES: Record<SettingsPaneId, string> = {
  account: 'Apple Account',
  wifi: 'Wi-Fi',
  bluetooth: 'Bluetooth',
  network: 'Network',
  notifications: 'Notifications',
  sound: 'Sound',
  focus: 'Focus',
  general: 'General',
  appearance: 'Appearance',
  'desktop-dock': 'Desktop & Dock',
  displays: 'Displays',
  wallpaper: 'Wallpaper',
  'lock-screen': 'Lock Screen',
  keyboard: 'Keyboard',
};

function MacSwitch({
  checked,
  onChange,
  green = false,
  ariaLabel,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  green?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={ariaLabel}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 ${
        checked
          ? green
            ? 'bg-[#34C759]'
            : 'bg-[#007AFF]'
          : 'bg-black/20 dark:bg-white/20 border border-[var(--nova-border-subtle)]'
      }`}
    >
      <span
        className={`h-4 w-4 rounded-full bg-white shadow-[0_1px_3px_rgba(0,0,0,0.35)] transition-transform duration-200 ${
          checked ? 'translate-x-4' : 'translate-x-0'
        }`}
      />
    </button>
  );
}

function GroupedSection({
  title,
  footer,
  children,
}: {
  title?: string;
  footer?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-1.5">
      {title && (
        <h3 className="m-0 px-1 text-[12px] font-semibold text-[var(--nova-ink-primary)]">
          {title}
        </h3>
      )}
      <div className="rounded-[10px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] divide-y divide-[var(--nova-border-subtle)] overflow-hidden">
        {children}
      </div>
      {footer && (
        <p className="m-0 px-1 text-[11px] text-[var(--nova-ink-muted)] leading-snug">{footer}</p>
      )}
    </section>
  );
}

function SettingRow({
  label,
  sublabel,
  children,
}: {
  label: string;
  sublabel?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-[40px] px-3.5 py-2.5 flex items-center justify-between gap-4">
      <div className="min-w-0">
        <div className="text-[13px] font-normal text-[var(--nova-ink-primary)] leading-snug">
          {label}
        </div>
        {sublabel && (
          <div className="text-[11px] text-[var(--nova-ink-muted)] mt-0.5 leading-snug">
            {sublabel}
          </div>
        )}
      </div>
      <div className="shrink-0 flex items-center gap-2">{children}</div>
    </div>
  );
}

function CategorySquircle({
  bg,
  Icon,
}: {
  bg: string;
  Icon: React.ComponentType<{ size?: number; className?: string; strokeWidth?: number }>;
}) {
  if (bg === 'appearance-split') {
    return (
      <span
        className="h-[22px] w-[22px] rounded-[6px] shrink-0 flex items-center justify-center relative overflow-hidden shadow-[inset_0_0.5px_0_rgba(255,255,255,0.45),0_1px_2px_rgba(0,0,0,0.2)]"
        style={{
          background: 'linear-gradient(135deg, #F8FAFC 0%, #F8FAFC 50%, #1C1C1E 50%, #1C1C1E 100%)',
        }}
      >
        <span className="h-2.5 w-2.5 rounded-full border border-slate-400/70 mix-blend-difference bg-white" />
      </span>
    );
  }
  return (
    <span
      className="h-[22px] w-[22px] rounded-[6px] shrink-0 flex items-center justify-center text-white shadow-[inset_0_0.5px_0_rgba(255,255,255,0.4),0_1px_2px_rgba(0,0,0,0.22)]"
      style={{ backgroundColor: bg }}
    >
      <Icon size={13} strokeWidth={2.2} />
    </span>
  );
}

function AppearancePreviewCard({
  mode,
  label,
  selected,
  onSelect,
}: {
  mode: ThemeMode;
  label: string;
  selected: boolean;
  onSelect: () => void;
}) {
  const skyGrad =
    mode === 'light'
      ? 'linear-gradient(135deg, #7DD3FC 0%, #BAE6FD 55%, #E0E7FF 100%)'
      : mode === 'dark'
        ? 'linear-gradient(135deg, #0F172A 0%, #1E3A8A 55%, #312E81 100%)'
        : 'linear-gradient(135deg, #020617 0%, #090D16 60%, #083344 100%)';

  const winBg =
    mode === 'light'
      ? 'bg-white/90 border-black/10'
      : mode === 'dark'
        ? 'bg-[#1E1E24]/90 border-white/15'
        : 'bg-[#080C14]/95 border-cyan-400/30';

  return (
    <button
      type="button"
      onClick={onSelect}
      className="flex flex-col items-center gap-1.5 group text-center"
    >
      <div
        className={`w-[92px] h-[60px] rounded-[9px] p-2 relative overflow-hidden transition ${
          selected
            ? 'ring-2 ring-[#007AFF] ring-offset-2 ring-offset-transparent'
            : 'border border-[var(--nova-border-subtle)] opacity-85 group-hover:opacity-100'
        }`}
        style={{ background: skyGrad }}
      >
        <div className={`w-full h-full rounded-[5px] border p-1.5 flex flex-col gap-1 shadow-sm ${winBg}`}>
          <div className="flex items-center gap-1">
            <span className="h-1.5 w-1.5 rounded-full bg-[#FF5F57]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#FEBC2E]" />
            <span className="h-1.5 w-1.5 rounded-full bg-[#28C840]" />
          </div>
          <div
            className={`flex-1 rounded-[3px] ${
              mode === 'light' ? 'bg-slate-200/80' : 'bg-white/10'
            }`}
          />
        </div>
      </div>
      <span
        className={`text-[12px] ${
          selected ? 'font-semibold text-[var(--nova-ink-primary)]' : 'text-[var(--nova-ink-secondary)]'
        }`}
      >
        {label}
      </span>
    </button>
  );
}

export const NovaSettings: React.FC = () => {
  const settings = useSettingsStore();
  const lockSession = useOsStore((s) => s.lockSession);
  const flashPillHud = useOsStore((s) => s.flashPillHud);
  const pushNotification = useOsStore((s) => s.pushNotification);
  const notificationsCount = useOsStore((s) => s.notifications.length);
  const clearNotifications = useOsStore((s) => s.clearNotifications);
  const resetToSeed = useVfsStore((s) => s.resetToSeed);
  const vfsNodesCount = useVfsStore((s) => s.nodes.filter((n) => !n.trashed).length);
  const resetWm = useWmStore((s) => s.resetWm);

  const [history, setHistory] = useState<SettingsPaneId[]>(['appearance']);
  const [histIdx, setHistIdx] = useState(0);
  const [sidebarSearch, setSidebarSearch] = useState('');
  const [displayScale, setDisplayScale] = useState<'larger' | 'default' | 'more-space'>('default');
  const [keyRepeat, setKeyRepeat] = useState(7);
  const [delayUntilRepeat, setDelayUntilRepeat] = useState(5);

  const activePane = history[histIdx] ?? 'appearance';

  const selectPane = (id: SettingsPaneId) => {
    if (id === activePane) return;
    const next = [...history.slice(0, histIdx + 1), id];
    setHistory(next);
    setHistIdx(next.length - 1);
  };

  const extSettings = settings as NovaSettingsState & { glassVariant?: GlassVariant };
  const activeGlassVariant: GlassVariant =
    extSettings.glassVariant ?? (settings.scrimBoost > 0.06 ? 'tinted' : 'clear');

  const setGlassVariant = (variant: GlassVariant) => {
    const patch: Partial<NovaSettingsState> & { glassVariant?: GlassVariant } = {
      glassVariant: variant,
      scrimBoost: variant === 'clear' ? 0 : 0.14,
      glassBlurPx: variant === 'clear' ? 26 : 38,
    };
    settings.updateSettings(patch);
  };

  const activeWallpaper = settings.getActiveWallpaper();

  const filteredGroups = useMemo(() => {
    const q = sidebarSearch.trim().toLowerCase();
    if (!q) return SIDEBAR_GROUPS;
    return SIDEBAR_GROUPS.map((group) =>
      group.filter((item) => item.label.toLowerCase().includes(q))
    ).filter((group) => group.length > 0);
  }, [sidebarSearch]);

  const handleUploadWallpaper = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      if (typeof reader.result === 'string') {
        await settings.addCustomWallpaper(file.name.replace(/\.[^.]+$/, ''), reader.result);
        flashPillHud({
          icon: 'sparkles',
          label: 'Wallpaper Updated',
          sublabel: 'Liquid Glass retinted',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const initials = useMemo(() => {
    const parts = settings.userName.trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return 'MU';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }, [settings.userName]);

  return (
    <div className="flex h-full w-full text-[13px] select-none overflow-hidden">
      {/* Left Inset Scrollable macOS System Settings Sidebar */}
      <aside className="w-[225px] border-r border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)]/45 backdrop-blur-xl flex flex-col p-2.5 gap-2.5 overflow-y-auto shrink-0">
        {/* Search Input */}
        <div className="relative">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--nova-ink-muted)] pointer-events-none"
          />
          <input
            value={sidebarSearch}
            onChange={(e) => setSidebarSearch(e.target.value)}
            placeholder="Search"
            className="nova-input w-full h-7 pl-7 pr-6 text-[12.5px] rounded-[8px]"
          />
          {sidebarSearch && (
            <button
              type="button"
              onClick={() => setSidebarSearch('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-[var(--nova-item-hover)]"
            >
              <X size={11} />
            </button>
          )}
        </div>

        {/* Apple Account Profile Row */}
        <button
          type="button"
          onClick={() => selectPane('account')}
          className={`w-full flex items-center gap-2.5 p-2 rounded-[9px] text-left transition ${
            activePane === 'account'
              ? 'bg-[#007AFF] text-white shadow-sm'
              : 'hover:bg-[var(--nova-item-hover)]'
          }`}
        >
          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-[#5AC8FA] via-[#007AFF] to-[#5856D6] text-white font-semibold text-[13px] flex items-center justify-center shrink-0 shadow-inner">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="font-semibold text-[13px] truncate leading-tight">
              {settings.userName || 'Mac User'}
            </div>
            <div
              className={`text-[10.5px] truncate mt-0.5 ${
                activePane === 'account' ? 'text-white/85' : 'text-[var(--nova-ink-muted)]'
              }`}
            >
              Apple Account, iCloud+ & Media
            </div>
          </div>
        </button>

        {/* Category Groups */}
        <div className="flex-1 space-y-3">
          {filteredGroups.map((group, gIdx) => (
            <div key={gIdx} className="space-y-0.5">
              {group.map((item) => {
                const isSelected = activePane === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectPane(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2 py-[5px] rounded-[7px] text-[13px] text-left transition ${
                      isSelected
                        ? 'bg-[#007AFF] text-white font-medium shadow-sm'
                        : 'hover:bg-[var(--nova-item-hover)] text-[var(--nova-ink-primary)]'
                    }`}
                  >
                    <CategorySquircle bg={item.bg} Icon={item.icon} />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}
            </div>
          ))}
        </div>
      </aside>

      {/* Right Settings Content Pane */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Right Pane Header Bar */}
        <header className="h-[44px] px-5 flex items-center gap-2.5 border-b border-[var(--nova-border-subtle)] shrink-0">
          <div className="flex items-center gap-0.5">
            <button
              type="button"
              disabled={histIdx <= 0}
              onClick={() => setHistIdx((i) => Math.max(0, i - 1))}
              className="h-6 w-6 rounded-[6px] flex items-center justify-center enabled:hover:bg-[var(--nova-item-hover)] disabled:opacity-30"
            >
              <ChevronLeft size={15} />
            </button>
            <button
              type="button"
              disabled={histIdx >= history.length - 1}
              onClick={() => setHistIdx((i) => Math.min(history.length - 1, i + 1))}
              className="h-6 w-6 rounded-[6px] flex items-center justify-center enabled:hover:bg-[var(--nova-item-hover)] disabled:opacity-30"
            >
              <ChevronRight size={15} />
            </button>
          </div>
          <h1 className="m-0 text-[15px] font-semibold tracking-[-0.01em]">
            {PANE_TITLES[activePane]}
          </h1>
        </header>

        {/* Scrollable Grouped Inset Form Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          <div className="max-w-[580px] mx-auto space-y-5">
            {/* APPLE ACCOUNT */}
            {activePane === 'account' && (
              <>
                <div className="flex flex-col items-center text-center py-2">
                  <div className="h-16 w-16 rounded-full bg-gradient-to-br from-[#5AC8FA] via-[#007AFF] to-[#5856D6] text-white font-semibold text-xl flex items-center justify-center shadow-md">
                    {initials}
                  </div>
                  <div className="text-[17px] font-semibold mt-2.5">{settings.userName}</div>
                  <div className="text-[12px] text-[var(--nova-ink-muted)]">
                    {settings.userName.toLowerCase().replace(/\s+/g, '.')}@icloud.com
                  </div>
                </div>

                <GroupedSection title="Personal Information">
                  <SettingRow label="Name" sublabel="Shown on Lock Screen and Apple Account">
                    <input
                      value={settings.userName}
                      onChange={(e) => settings.updateSettings({ userName: e.target.value })}
                      className="nova-input h-7 px-2.5 text-[12.5px] w-48 text-right"
                    />
                  </SettingRow>
                  <SettingRow label="iCloud+" sublabel="2 TB Plan • Private Relay & Hide My Email">
                    <span className="text-[12px] text-[#34C759] font-medium">Active</span>
                  </SettingRow>
                </GroupedSection>

                <GroupedSection title="iCloud Storage">
                  <div className="p-3.5 space-y-2">
                    <div className="flex justify-between text-[12px]">
                      <span className="font-medium">iCloud+ 2 TB</span>
                      <span className="text-[var(--nova-ink-muted)] nova-tabular">
                        184.6 GB of 2 TB used
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-black/15 dark:bg-white/10 overflow-hidden flex">
                      <div className="bg-[#007AFF] w-[6%]" title="Photos" />
                      <div className="bg-[#FF9500] w-[3%]" title="iCloud Drive" />
                      <div className="bg-[#34C759] w-[2%]" title="Messages" />
                    </div>
                  </div>
                </GroupedSection>
              </>
            )}

            {/* WI-FI */}
            {activePane === 'wifi' && (
              <>
                <GroupedSection>
                  <SettingRow
                    label="Wi-Fi"
                    sublabel={
                      settings.wifiEnabled
                        ? 'Connected to Cupertino-5GHz (Wi-Fi 7)'
                        : 'Wi-Fi is turned off'
                    }
                  >
                    <MacSwitch
                      checked={settings.wifiEnabled}
                      onChange={(v) => settings.updateSettings({ wifiEnabled: v })}
                      ariaLabel="Toggle Wi-Fi"
                    />
                  </SettingRow>
                  {settings.wifiEnabled && (
                    <SettingRow label="Cupertino-5GHz" sublabel="WPA3 Personal • 1,200 Mbps">
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#34C759]/15 text-[#34C759] text-[11.5px] font-medium">
                        <Check size={12} /> Connected
                      </span>
                    </SettingRow>
                  )}
                </GroupedSection>

                {settings.wifiEnabled && (
                  <GroupedSection title="Other Networks">
                    {['Apple-Park-Guest', 'iPhone 17 Pro Hotspot', 'Tahoe-Fiber-6E'].map((net) => (
                      <SettingRow key={net} label={net}>
                        <Wifi size={14} className="text-[var(--nova-ink-muted)]" />
                      </SettingRow>
                    ))}
                  </GroupedSection>
                )}
              </>
            )}

            {/* BLUETOOTH */}
            {activePane === 'bluetooth' && (
              <>
                <GroupedSection>
                  <SettingRow
                    label="Bluetooth"
                    sublabel={
                      settings.bluetoothEnabled
                        ? 'Discoverable as “MacBook Pro”'
                        : 'Bluetooth is turned off'
                    }
                  >
                    <MacSwitch
                      checked={settings.bluetoothEnabled}
                      onChange={(v) => settings.updateSettings({ bluetoothEnabled: v })}
                      ariaLabel="Toggle Bluetooth"
                    />
                  </SettingRow>
                </GroupedSection>

                {settings.bluetoothEnabled && (
                  <GroupedSection title="My Devices">
                    <SettingRow label="AirPods Pro (3rd generation)" sublabel="Connected • 98%">
                      <span className="text-[12px] text-[#007AFF] font-medium">Connected</span>
                    </SettingRow>
                    <SettingRow label="Magic Keyboard with Touch ID" sublabel="Connected • 91%">
                      <span className="text-[12px] text-[#007AFF] font-medium">Connected</span>
                    </SettingRow>
                    <SettingRow label="Magic Trackpad" sublabel="Connected • 84%">
                      <span className="text-[12px] text-[#007AFF] font-medium">Connected</span>
                    </SettingRow>
                  </GroupedSection>
                )}
              </>
            )}

            {/* NETWORK */}
            {activePane === 'network' && (
              <GroupedSection>
                <SettingRow
                  label="Wi-Fi"
                  sublabel={settings.wifiEnabled ? 'Connected • 192.168.1.42' : 'Not Connected'}
                >
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      settings.wifiEnabled ? 'bg-[#34C759]' : 'bg-slate-400'
                    }`}
                  />
                </SettingRow>
                <SettingRow label="Firewall" sublabel="Active — blocks unauthorized incoming connections">
                  <span className="text-[12px] text-[#34C759] font-medium">Active</span>
                </SettingRow>
                <SettingRow label="Thunderbolt Bridge" sublabel="Not Connected">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-400/60" />
                </SettingRow>
              </GroupedSection>
            )}

            {/* NOTIFICATIONS */}
            {activePane === 'notifications' && (
              <>
                <GroupedSection title="Notification Center">
                  <SettingRow
                    label="Allow Notifications"
                    sublabel={`${notificationsCount} banner(s) in Notification Center`}
                  >
                    <MacSwitch
                      checked={!settings.doNotDisturb}
                      onChange={(allow) => settings.updateSettings({ doNotDisturb: !allow })}
                    />
                  </SettingRow>
                  <SettingRow label="Show Previews" sublabel="When Unlocked (Default)">
                    <button
                      type="button"
                      onClick={() =>
                        pushNotification({
                          appId: 'settings',
                          title: 'System Settings',
                          body: 'macOS 27 Liquid Glass notification preview banner.',
                        })
                      }
                      className="px-2.5 py-1 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-active)] text-[12px] font-medium hover:brightness-105"
                    >
                      Send Test Banner
                    </button>
                  </SettingRow>
                  <SettingRow label="Notification History">
                    <button
                      type="button"
                      disabled={notificationsCount === 0}
                      onClick={clearNotifications}
                      className="px-2.5 py-1 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-active)] text-[12px] disabled:opacity-40"
                    >
                      Clear All
                    </button>
                  </SettingRow>
                </GroupedSection>
              </>
            )}

            {/* SOUND */}
            {activePane === 'sound' && (
              <GroupedSection title="Output & Sound Effects">
                <SettingRow label="Output Device" sublabel="MacBook Pro Speakers (High-Impedance)">
                  <span className="text-[12px] text-[var(--nova-ink-muted)]">Built-in</span>
                </SettingRow>
                <SettingRow
                  label="Output volume"
                  sublabel={`${settings.masterVolume}%`}
                >
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={settings.masterVolume}
                    onChange={(e) =>
                      settings.updateSettings({ masterVolume: Number(e.target.value) })
                    }
                    className="w-44 accent-[#007AFF]"
                  />
                </SettingRow>
                <SettingRow
                  label="Play user interface sound effects"
                  sublabel="Subtle macOS tactile acoustic feedback"
                >
                  <MacSwitch
                    checked={settings.uiSoundsEnabled}
                    onChange={(v) => settings.updateSettings({ uiSoundsEnabled: v })}
                  />
                </SettingRow>
              </GroupedSection>
            )}

            {/* FOCUS */}
            {activePane === 'focus' && (
              <GroupedSection
                title="Do Not Disturb"
                footer="When Focus is on, incoming alerts and banner notifications are silenced."
              >
                <SettingRow
                  label="Do Not Disturb"
                  sublabel={settings.doNotDisturb ? 'On — Silencing notifications' : 'Off'}
                >
                  <MacSwitch
                    checked={settings.doNotDisturb}
                    onChange={(v) => settings.updateSettings({ doNotDisturb: v })}
                  />
                </SettingRow>
                <SettingRow label="Share Across Devices" sublabel="Sync Focus state via iCloud">
                  <MacSwitch checked={true} onChange={() => {}} />
                </SettingRow>
              </GroupedSection>
            )}

            {/* GENERAL (About MacBook Pro M5 Max / macOS Tahoe 27.0, Storage bar, Transfer or Reset) */}
            {activePane === 'general' && (
              <>
                <GroupedSection title="About">
                  <div className="p-4 flex items-center gap-4">
                    <div className="h-14 w-20 rounded-[8px] bg-gradient-to-b from-slate-200 to-slate-400 dark:from-slate-700 dark:to-slate-900 border border-[var(--nova-border-subtle)] flex items-center justify-center shadow-inner shrink-0">
                      <Cpu size={24} className="text-[#007AFF]" />
                    </div>
                    <div>
                      <div className="text-[15px] font-semibold">MacBook Pro</div>
                      <div className="text-[12px] text-[var(--nova-ink-muted)]">
                        16-inch, M5 Max, 2026
                      </div>
                    </div>
                  </div>
                  <SettingRow label="Chip">
                    <span className="text-[12.5px] text-[var(--nova-ink-muted)]">Apple M5 Max (16-core CPU, 40-core GPU)</span>
                  </SettingRow>
                  <SettingRow label="Memory">
                    <span className="text-[12.5px] text-[var(--nova-ink-muted)] nova-tabular">64 GB Unified Memory</span>
                  </SettingRow>
                  <SettingRow label="macOS">
                    <span className="text-[12.5px] text-[var(--nova-ink-muted)] nova-tabular">macOS Tahoe 27.0 (Build 26A340)</span>
                  </SettingRow>
                  <SettingRow label="Display">
                    <span className="text-[12.5px] text-[var(--nova-ink-muted)]">16.2-inch Liquid Retina XDR (3456 × 2234)</span>
                  </SettingRow>
                </GroupedSection>

                <GroupedSection title="Storage">
                  <div className="p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-1.5 font-medium">
                        <HardDrive size={14} className="text-slate-400" /> Macintosh HD
                      </span>
                      <span className="text-[var(--nova-ink-muted)] nova-tabular">
                        418.4 GB available of 1 TB ({vfsNodesCount} VFS items indexed)
                      </span>
                    </div>
                    <div className="h-3 w-full rounded-full bg-black/15 dark:bg-white/10 overflow-hidden flex gap-[1px]">
                      <div className="bg-[#FF3B30] w-[22%]" title="Applications (220 GB)" />
                      <div className="bg-[#007AFF] w-[15%]" title="Documents (150 GB)" />
                      <div className="bg-[#FFCC00] w-[11%]" title="Photos & Media (110 GB)" />
                      <div className="bg-[#8E8E93] w-[10%]" title="macOS & System Data (101.6 GB)" />
                    </div>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--nova-ink-muted)]">
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#FF3B30]" /> Applications
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#007AFF]" /> Documents
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#FFCC00]" /> Photos
                      </span>
                      <span className="flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full bg-[#8E8E93]" /> macOS
                      </span>
                    </div>
                  </div>
                </GroupedSection>

                <GroupedSection title="Transfer or Reset">
                  <SettingRow
                    label="Erase All Content and Settings"
                    sublabel="Restore default macOS 27 settings, windows, and sample files"
                  >
                    <button
                      type="button"
                      onClick={async () => {
                        settings.resetSettings();
                        resetWm();
                        await resetToSeed();
                      }}
                      className="px-3 py-1 rounded-[7px] bg-[#FF3B30]/15 text-[#FF3B30] hover:bg-[#FF3B30]/25 font-medium text-[12px] flex items-center gap-1.5 transition"
                    >
                      <RotateCcw size={12} /> Reset…
                    </button>
                  </SettingRow>
                </GroupedSection>
              </>
            )}

            {/* APPEARANCE (Light/Dark/Midnight cards, Liquid Glass Clear vs Tinted, Multicolor + 8 Apple dots) */}
            {activePane === 'appearance' && (
              <>
                <GroupedSection>
                  <div className="p-3.5 flex items-center justify-between gap-4">
                    <span className="text-[13px]">Appearance</span>
                    <div className="flex items-center gap-3">
                      <AppearancePreviewCard
                        mode="light"
                        label="Light"
                        selected={settings.theme === 'light'}
                        onSelect={() => settings.updateSettings({ theme: 'light' })}
                      />
                      <AppearancePreviewCard
                        mode="dark"
                        label="Dark"
                        selected={settings.theme === 'dark'}
                        onSelect={() => settings.updateSettings({ theme: 'dark' })}
                      />
                      <AppearancePreviewCard
                        mode="midnight"
                        label="Midnight"
                        selected={settings.theme === 'midnight'}
                        onSelect={() => settings.updateSettings({ theme: 'midnight' })}
                      />
                    </div>
                  </div>

                  {/* Liquid Glass Clear vs Tinted Picker */}
                  <SettingRow
                    label="Liquid Glass Style"
                    sublabel="Choose optical transparency for bars, sidebars, and controls"
                  >
                    <div className="inline-flex p-[2px] rounded-[8px] border border-[var(--nova-border-subtle)] bg-black/10 dark:bg-white/5">
                      {(['clear', 'tinted'] as GlassVariant[]).map((variant) => {
                        const active = activeGlassVariant === variant;
                        return (
                          <button
                            key={variant}
                            type="button"
                            onClick={() => setGlassVariant(variant)}
                            className={`px-3 py-1 rounded-[6px] text-[12px] capitalize transition ${
                              active
                                ? 'bg-[#007AFF] text-white font-medium shadow-sm'
                                : 'text-[var(--nova-ink-secondary)] hover:text-[var(--nova-ink-primary)]'
                            }`}
                          >
                            {variant}
                          </button>
                        );
                      })}
                    </div>
                  </SettingRow>

                  {/* Multicolor + 8 Apple Accent Color Dots */}
                  <SettingRow label="Accent color">
                    <div className="flex items-center gap-2">
                      {/* Multicolor dot */}
                      <button
                        type="button"
                        title="Multicolor (Auto)"
                        onClick={() => settings.updateSettings({ accentMode: 'auto' })}
                        className={`h-[18px] w-[18px] rounded-full flex items-center justify-center transition ${
                          settings.accentMode === 'auto'
                            ? 'ring-2 ring-[var(--nova-ink-primary)] scale-110'
                            : 'opacity-85 hover:opacity-100'
                        }`}
                        style={{
                          background:
                            'conic-gradient(#FF3B30, #FF9500, #FFCC00, #34C759, #007AFF, #AF52DE, #FF2D55, #FF3B30)',
                        }}
                      >
                        {settings.accentMode === 'auto' && (
                          <span className="h-1.5 w-1.5 rounded-full bg-white shadow" />
                        )}
                      </button>

                      {APPLE_ACCENT_DOTS.map((dot) => {
                        const selected =
                          settings.accentMode === 'custom' &&
                          settings.customAccentHex.toLowerCase() === dot.hex.toLowerCase();
                        return (
                          <button
                            key={dot.label}
                            type="button"
                            title={dot.label}
                            onClick={() =>
                              settings.updateSettings({
                                accentMode: 'custom',
                                customAccentHex: dot.hex,
                              })
                            }
                            className={`h-[18px] w-[18px] rounded-full flex items-center justify-center transition ${
                              selected
                                ? 'ring-2 ring-[var(--nova-ink-primary)] scale-110'
                                : 'opacity-85 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: dot.hex }}
                          >
                            {selected && (
                              <span className="h-1.5 w-1.5 rounded-full bg-white shadow" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </SettingRow>
                </GroupedSection>

                <GroupedSection title="Liquid Glass Optics">
                  <SettingRow
                    label="Optical Blur Radius"
                    sublabel={`${settings.glassBlurPx} px`}
                  >
                    <input
                      type="range"
                      min={10}
                      max={56}
                      value={settings.glassBlurPx}
                      onChange={(e) =>
                        settings.updateSettings({ glassBlurPx: Number(e.target.value) })
                      }
                      className="w-44 accent-[#007AFF]"
                    />
                  </SettingRow>
                  <SettingRow
                    label="Wallpaper Tint Refraction"
                    sublabel={`${Math.round(settings.tintStrength * 100)}%`}
                  >
                    <input
                      type="range"
                      min={0}
                      max={38}
                      value={Math.round(settings.tintStrength * 100)}
                      onChange={(e) =>
                        settings.updateSettings({ tintStrength: Number(e.target.value) / 100 })
                      }
                      className="w-44 accent-[#007AFF]"
                    />
                  </SettingRow>
                </GroupedSection>
              </>
            )}

            {/* DESKTOP & DOCK */}
            {activePane === 'desktop-dock' && (
              <>
                <GroupedSection title="Dock">
                  <SettingRow label="Size" sublabel={`${settings.dockIconSize} px`}>
                    <div className="flex items-center gap-2 text-[11px] text-[var(--nova-ink-muted)]">
                      <span>Small</span>
                      <input
                        type="range"
                        min={38}
                        max={64}
                        value={settings.dockIconSize}
                        onChange={(e) =>
                          settings.updateSettings({ dockIconSize: Number(e.target.value) })
                        }
                        className="w-36 accent-[#007AFF]"
                      />
                      <span>Large</span>
                    </div>
                  </SettingRow>
                  <SettingRow label="Magnification">
                    <MacSwitch
                      checked={settings.dockMagnification}
                      onChange={(v) => settings.updateSettings({ dockMagnification: v })}
                    />
                  </SettingRow>
                  <SettingRow label="Automatically hide and show the Dock">
                    <MacSwitch
                      checked={settings.dockAutoHide}
                      onChange={(v) => settings.updateSettings({ dockAutoHide: v })}
                    />
                  </SettingRow>
                </GroupedSection>

                <GroupedSection title="Desktop & Stage Manager">
                  <SettingRow
                    label="Stage Manager"
                    sublabel="Organize recent apps along the left side of the screen"
                  >
                    <MacSwitch
                      checked={settings.stageRailOpen}
                      onChange={(v) => settings.updateSettings({ stageRailOpen: v })}
                    />
                  </SettingRow>
                  <SettingRow
                    label="Show Widgets on Desktop"
                    sublabel="Interactive Weather, Clock, and System widgets"
                  >
                    <MacSwitch
                      checked={settings.showDesktopWidgets}
                      onChange={(v) => settings.updateSettings({ showDesktopWidgets: v })}
                    />
                  </SettingRow>
                </GroupedSection>
              </>
            )}

            {/* DISPLAYS */}
            {activePane === 'displays' && (
              <>
                <div className="flex flex-col items-center py-2">
                  <div className="w-44 h-28 rounded-[10px] border-2 border-slate-500/50 bg-gradient-to-br from-[#0EA5E9] via-[#2563EB] to-[#1E1B4B] shadow-lg flex flex-col justify-between p-2">
                    <div className="h-1.5 w-full rounded-full bg-white/35" />
                    <div className="text-center text-white text-[11px] font-medium drop-shadow">
                      Built-in Display
                    </div>
                    <div className="mx-auto h-2 w-16 rounded-full bg-white/35" />
                  </div>
                  <div className="h-2.5 w-10 bg-slate-400/50 rounded-b" />
                </div>

                <GroupedSection title="Resolution & Brightness">
                  <SettingRow label="Text Scaling">
                    <div className="inline-flex p-[2px] rounded-[8px] border border-[var(--nova-border-subtle)] bg-black/10 dark:bg-white/5">
                      {(
                        [
                          { id: 'larger', label: 'Larger Text' },
                          { id: 'default', label: 'Default' },
                          { id: 'more-space', label: 'More Space' },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setDisplayScale(opt.id)}
                          className={`px-2.5 py-1 rounded-[6px] text-[11.5px] transition ${
                            displayScale === opt.id
                              ? 'bg-[#007AFF] text-white font-medium'
                              : 'text-[var(--nova-ink-secondary)]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </SettingRow>
                  <SettingRow label="Brightness" sublabel={`${settings.brightness}%`}>
                    <input
                      type="range"
                      min={50}
                      max={100}
                      value={settings.brightness}
                      onChange={(e) =>
                        settings.updateSettings({ brightness: Number(e.target.value) })
                      }
                      className="w-44 accent-[#007AFF]"
                    />
                  </SettingRow>
                  <SettingRow
                    label="Night Shift"
                    sublabel="Shift colors to the warmer end of the spectrum after dark"
                  >
                    <input
                      type="range"
                      min={0}
                      max={55}
                      value={settings.nightShift}
                      onChange={(e) =>
                        settings.updateSettings({ nightShift: Number(e.target.value) })
                      }
                      className="w-44 accent-[#FF9500]"
                    />
                  </SettingRow>
                </GroupedSection>
              </>
            )}

            {/* WALLPAPER */}
            {activePane === 'wallpaper' && (
              <>
                {/* Current Wallpaper Live Miniature Preview */}
                <div className="rounded-[12px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] p-4 flex items-center gap-4">
                  <div
                    className="w-44 h-28 rounded-[9px] border border-white/25 shadow-md relative overflow-hidden shrink-0 bg-cover bg-center"
                    style={
                      activeWallpaper.customDataUrl
                        ? { backgroundImage: `url("${activeWallpaper.customDataUrl}")` }
                        : {
                            background: `linear-gradient(135deg, ${activeWallpaper.colors[0]}, ${activeWallpaper.colors[1]}, ${activeWallpaper.colors[2]}, ${activeWallpaper.colors[3]})`,
                          }
                    }
                  >
                    <div className="h-2 bg-white/25 backdrop-blur-sm" />
                    <div className="absolute bottom-1.5 inset-x-8 h-2.5 rounded-full bg-white/30 backdrop-blur-sm border border-white/30" />
                  </div>
                  <div className="flex-1 space-y-2">
                    <div>
                      <div className="text-[14px] font-semibold">{activeWallpaper.name}</div>
                      <div className="text-[11.5px] text-[var(--nova-ink-muted)]">
                        {activeWallpaper.subtitle}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-1">
                      <label className="px-3 py-1 rounded-[7px] bg-[#007AFF] text-white font-medium text-[12px] inline-flex items-center gap-1.5 cursor-pointer hover:brightness-105 transition">
                        <Upload size={12.5} />
                        <span>Add Photo…</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleUploadWallpaper}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>
                </div>

                <GroupedSection>
                  <SettingRow
                    label="Show as screen saver & animate subtle motion"
                    sublabel="Smooth 60fps atmospheric light ribbons"
                  >
                    <MacSwitch
                      checked={settings.animatedWallpapers}
                      onChange={(v) => settings.updateSettings({ animatedWallpapers: v })}
                    />
                  </SettingRow>
                </GroupedSection>

                <div className="space-y-2">
                  <h3 className="m-0 px-1 text-[12px] font-semibold">macOS Wallpapers</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    {[...settings.customWallpapers, ...WALLPAPER_PRESETS].map((wp) => {
                      const selected = settings.wallpaperId === wp.id;
                      return (
                        <button
                          key={wp.id}
                          type="button"
                          onClick={() => settings.setWallpaperById(wp.id)}
                          className="group text-left flex flex-col gap-1"
                        >
                          <div
                            className={`h-24 w-full rounded-[9px] bg-cover bg-center transition ${
                              selected
                                ? 'ring-2 ring-[#007AFF] ring-offset-2 ring-offset-transparent'
                                : 'border border-[var(--nova-border-subtle)] group-hover:brightness-105'
                            }`}
                            style={
                              wp.customDataUrl
                                ? { backgroundImage: `url("${wp.customDataUrl}")` }
                                : {
                                    background: `linear-gradient(135deg, ${wp.colors[0]}, ${wp.colors[1]}, ${wp.colors[2]}, ${wp.colors[3]})`,
                                  }
                            }
                          />
                          <span className="text-[11.5px] font-medium truncate px-0.5">
                            {wp.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            )}

            {/* LOCK SCREEN */}
            {activePane === 'lock-screen' && (
              <GroupedSection title="Security & Lock Screen">
                <SettingRow
                  label="Show Large Clock on Lock Screen"
                  sublabel="macOS 27 Liquid Glass typographic clock"
                >
                  <MacSwitch checked={true} onChange={() => {}} />
                </SettingRow>
                <SettingRow
                  label="Automatically log in on startup"
                  sublabel="Skip Lock Screen when starting session"
                >
                  <MacSwitch
                    checked={settings.autoUnlockOnStartup}
                    onChange={(v) => settings.updateSettings({ autoUnlockOnStartup: v })}
                  />
                </SettingRow>
                <SettingRow label="Lock Screen Now" sublabel="Shortcut: ⌃⌘Q or Alt+L">
                  <button
                    type="button"
                    onClick={lockSession}
                    className="px-3 py-1 rounded-[7px] bg-[#007AFF] text-white text-[12px] font-medium flex items-center gap-1.5 hover:brightness-105"
                  >
                    <Lock size={12} /> Lock Screen
                  </button>
                </SettingRow>
              </GroupedSection>
            )}

            {/* KEYBOARD */}
            {activePane === 'keyboard' && (
              <>
                <GroupedSection title="Keyboard Response">
                  <SettingRow label="Key repeat rate">
                    <div className="flex items-center gap-2 text-[11px] text-[var(--nova-ink-muted)]">
                      <span>Slow</span>
                      <input
                        type="range"
                        min={1}
                        max={8}
                        value={keyRepeat}
                        onChange={(e) => setKeyRepeat(Number(e.target.value))}
                        className="w-32 accent-[#007AFF]"
                      />
                      <span>Fast</span>
                    </div>
                  </SettingRow>
                  <SettingRow label="Delay until repeat">
                    <div className="flex items-center gap-2 text-[11px] text-[var(--nova-ink-muted)]">
                      <span>Long</span>
                      <input
                        type="range"
                        min={1}
                        max={6}
                        value={delayUntilRepeat}
                        onChange={(e) => setDelayUntilRepeat(Number(e.target.value))}
                        className="w-32 accent-[#007AFF]"
                      />
                      <span>Short</span>
                    </div>
                  </SettingRow>
                </GroupedSection>

                <GroupedSection title="Keyboard Shortcuts">
                  {keybindingsSpec.shortcuts.map((sc) => (
                    <SettingRow key={sc.id} label={sc.description}>
                      <kbd className="px-2 py-0.5 rounded-[5px] border border-[var(--nova-border-subtle)] bg-black/10 dark:bg-white/10 font-mono text-[11px] font-medium">
                        {sc.keys}
                      </kbd>
                    </SettingRow>
                  ))}
                </GroupedSection>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
