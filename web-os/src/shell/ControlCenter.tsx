import React, { useState } from 'react';
import {
  Wifi,
  Bluetooth,
  Moon,
  Sun,
  Volume2,
  VolumeX,
  Play,
  Pause,
  SkipForward,
  SkipBack,
} from 'lucide-react';
import { useOsStore } from '../core/os/osStore';
import { useSettingsStore } from '../core/theme/settingsStore';
import { useMusicStore } from '../core/audio/musicEngine';
import { useWmStore } from '../core/wm/wmStore';
import type { ThemeMode } from '../core/theme/adaptiveGlass';

export const ControlCenter: React.FC = () => {
  const open = useOsStore((s) => s.controlCenterOpen);
  const toggleControlCenter = useOsStore((s) => s.toggleControlCenter);
  const flashPillHud = useOsStore((s) => s.flashPillHud);

  const settings = useSettingsStore();
  const music = useMusicStore();
  const openApp = useWmStore((s) => s.openApp);
  const track = music.getCurrentTrack();

  const [airDropOn, setAirDropOn] = useState(true);

  if (!open) return null;

  const isLight = settings.theme === 'light';

  const setTheme = (theme: ThemeMode) => {
    settings.updateSettings({ theme });
    flashPillHud({
      icon: 'brightness',
      label: `${theme === 'light' ? 'Light' : theme === 'midnight' ? 'Midnight' : 'Dark'} Appearance`,
    });
  };

  const moduleSurface = isLight
    ? 'bg-white/62 border-black/[0.08] shadow-[0_2px_10px_rgba(0,0,0,0.05),inset_0_0.5px_0_rgba(255,255,255,0.85)]'
    : 'bg-white/[0.09] border-white/[0.12] shadow-[0_4px_14px_rgba(0,0,0,0.22),inset_0_0.5px_0_rgba(255,255,255,0.16)]';

  const brightnessPct = Math.max(0, Math.min(100, ((settings.brightness - 45) / 55) * 100));
  const volumePct = Math.max(0, Math.min(100, settings.masterVolume));

  return (
    <>
      <div
        className="fixed inset-0 z-[480]"
        onClick={() => toggleControlCenter(false)}
      />
      <div
        data-testid="control-center-panel"
        onClick={(e) => e.stopPropagation()}
        className="fixed right-2.5 top-[32px] w-[320px] max-w-[calc(100vw-20px)] rounded-[20px] z-[650] p-3 flex flex-col gap-2.5 text-[12.5px] select-none nova-pop-in"
        style={{
          background: isLight
            ? 'rgba(238, 240, 246, 0.76)'
            : 'rgba(32, 34, 40, 0.74)',
          backdropFilter: 'blur(48px) saturate(200%)',
          WebkitBackdropFilter: 'blur(48px) saturate(200%)',
          border: isLight
            ? '0.5px solid rgba(0, 0, 0, 0.12)'
            : '0.5px solid rgba(255, 255, 255, 0.2)',
          boxShadow: isLight
            ? '0 22px 54px rgba(0, 0, 0, 0.2), inset 0 0.5px 0 rgba(255, 255, 255, 0.85)'
            : '0 26px 64px rgba(0, 0, 0, 0.52), inset 0 0.5px 0 rgba(255, 255, 255, 0.25)',
          color: isLight ? '#1d1d1f' : '#f5f5f7',
        }}
      >
        {/* Top 2-Column Bento Grid */}
        <div className="grid grid-cols-2 gap-2.5">
          {/* Top-Left Connectivity Stack (Wi-Fi, Bluetooth, AirDrop) */}
          <div className={`rounded-[14px] border p-2.5 flex flex-col justify-between gap-2.5 ${moduleSurface}`}>
            {/* Wi-Fi */}
            <button
              type="button"
              onClick={() => settings.updateSettings({ wifiEnabled: !settings.wifiEnabled })}
              className="flex items-center gap-2.5 text-left group"
            >
              <span
                className={`w-[28px] h-[28px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  settings.wifiEnabled
                    ? 'bg-[#007AFF] text-white shadow-xs'
                    : isLight
                      ? 'bg-black/[0.08] text-[#1d1d1f]/65'
                      : 'bg-white/[0.12] text-white/65'
                }`}
              >
                <Wifi size={14} strokeWidth={2.2} />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-semibold text-[12.5px]">Wi-Fi</span>
                <span className="block text-[10.5px] opacity-60 truncate">
                  {settings.wifiEnabled ? 'Home_5GHz' : 'Off'}
                </span>
              </span>
            </button>

            {/* Bluetooth */}
            <button
              type="button"
              onClick={() =>
                settings.updateSettings({ bluetoothEnabled: !settings.bluetoothEnabled })
              }
              className="flex items-center gap-2.5 text-left group"
            >
              <span
                className={`w-[28px] h-[28px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  settings.bluetoothEnabled
                    ? 'bg-[#007AFF] text-white shadow-xs'
                    : isLight
                      ? 'bg-black/[0.08] text-[#1d1d1f]/65'
                      : 'bg-white/[0.12] text-white/65'
                }`}
              >
                <Bluetooth size={14} strokeWidth={2.2} />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-semibold text-[12.5px]">Bluetooth</span>
                <span className="block text-[10.5px] opacity-60 truncate">
                  {settings.bluetoothEnabled ? 'On' : 'Off'}
                </span>
              </span>
            </button>

            {/* AirDrop */}
            <button
              type="button"
              onClick={() => setAirDropOn((v) => !v)}
              className="flex items-center gap-2.5 text-left group"
            >
              <span
                className={`w-[28px] h-[28px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  airDropOn
                    ? 'bg-[#007AFF] text-white shadow-xs'
                    : isLight
                      ? 'bg-black/[0.08] text-[#1d1d1f]/65'
                      : 'bg-white/[0.12] text-white/65'
                }`}
              >
                <svg
                  viewBox="0 0 18 18"
                  className="w-[14px] h-[14px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.65"
                  strokeLinecap="round"
                >
                  <path d="M4.2 12.6a6.5 6.5 0 1 1 9.6 0" />
                  <path d="M6.3 10.6a3.8 3.8 0 1 1 5.4 0" />
                  <polygon points="9,10.8 11.8,15.2 6.2,15.2" fill="currentColor" stroke="none" />
                </svg>
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-semibold text-[12.5px]">AirDrop</span>
                <span className="block text-[10.5px] opacity-60 truncate">
                  {airDropOn ? 'Contacts Only' : 'Receiving Off'}
                </span>
              </span>
            </button>
          </div>

          {/* Top-Right Focus Pill + Stage Manager & Appearance Mini-Tiles */}
          <div className="flex flex-col gap-2.5">
            {/* Focus Pill */}
            <button
              type="button"
              onClick={() => settings.updateSettings({ doNotDisturb: !settings.doNotDisturb })}
              className={`rounded-[14px] border p-2.5 flex items-center gap-2.5 text-left transition ${moduleSurface}`}
            >
              <span
                className={`w-[28px] h-[28px] rounded-full flex items-center justify-center shrink-0 transition-colors ${
                  settings.doNotDisturb
                    ? 'bg-[#5E5CE6] text-white shadow-xs'
                    : isLight
                      ? 'bg-black/[0.08] text-[#1d1d1f]/70'
                      : 'bg-white/[0.12] text-white/75'
                }`}
              >
                <Moon size={14} className={settings.doNotDisturb ? 'fill-current' : ''} />
              </span>
              <span className="min-w-0 leading-tight">
                <span className="block font-semibold text-[12.5px]">Focus</span>
                <span className="block text-[10.5px] opacity-60 truncate">
                  {settings.doNotDisturb ? 'Do Not Disturb' : 'Off'}
                </span>
              </span>
            </button>

            {/* Stage Manager & Dark/Light Mode Mini-Tiles */}
            <div className="grid grid-cols-2 gap-2.5 flex-1">
              <button
                type="button"
                data-testid="stage-rail-toggle"
                onClick={() =>
                  settings.updateSettings({ stageRailOpen: !settings.stageRailOpen })
                }
                className={`rounded-[14px] border p-2 flex flex-col items-center justify-center gap-1.5 text-center transition ${
                  settings.stageRailOpen
                    ? 'bg-[#007AFF] border-[#007AFF] text-white shadow-sm'
                    : moduleSurface
                }`}
              >
                <svg
                  viewBox="0 0 20 16"
                  className="w-[18px] h-[15px]"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                >
                  <rect x="1.5" y="2" width="3.5" height="3" rx="0.8" fill="currentColor" />
                  <rect x="1.5" y="6.5" width="3.5" height="3" rx="0.8" fill="currentColor" />
                  <rect x="1.5" y="11" width="3.5" height="3" rx="0.8" fill="currentColor" />
                  <rect x="7" y="2" width="11.5" height="12" rx="2" />
                </svg>
                <span className="text-[10.5px] font-medium leading-[1.15]">
                  Stage
                  <br />
                  Manager
                </span>
              </button>

              <button
                type="button"
                data-testid={settings.theme === 'light' ? 'cc-theme-dark' : 'cc-theme-light'}
                onClick={() => setTheme(settings.theme === 'light' ? 'dark' : 'light')}
                className={`rounded-[14px] border p-2 flex flex-col items-center justify-center gap-1.5 text-center transition ${
                  !isLight
                    ? 'bg-[#007AFF] border-[#007AFF] text-white shadow-sm'
                    : moduleSurface
                }`}
              >
                <svg viewBox="0 0 18 18" className="w-[17px] h-[17px]" fill="none">
                  <circle cx="9" cy="9" r="6.8" stroke="currentColor" strokeWidth="1.4" />
                  <path d="M9 2.2A6.8 6.8 0 0 1 9 15.8Z" fill="currentColor" />
                </svg>
                <span className="text-[10.5px] font-medium leading-[1.15]">
                  {isLight ? 'Light' : 'Dark'}
                  <br />
                  Mode
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Full-Width Display Module with White-Filled macOS Pill Track Slider */}
        <div className={`rounded-[14px] border p-3 flex flex-col gap-2 ${moduleSurface}`}>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold">Display</span>
            <button
              type="button"
              onClick={() =>
                settings.updateSettings({ nightShift: settings.nightShift > 0 ? 0 : 32 })
              }
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-medium transition ${
                settings.nightShift > 0
                  ? 'bg-[#FF9F0A] text-white'
                  : isLight
                    ? 'bg-black/[0.07] opacity-70 hover:opacity-100'
                    : 'bg-white/[0.1] opacity-70 hover:opacity-100'
              }`}
            >
              Night Shift
            </button>
          </div>

          <div
            className={`relative h-[24px] rounded-full overflow-hidden border ${
              isLight ? 'bg-black/[0.12] border-black/[0.08]' : 'bg-black/35 border-white/[0.12]'
            }`}
          >
            {/* White Fill Track */}
            <div
              className="absolute inset-y-0 left-0 bg-white transition-[width] duration-75 rounded-r-full shadow-[1px_0_6px_rgba(0,0,0,0.18)]"
              style={{ width: `max(24px, ${brightnessPct}%)` }}
            />
            {/* Sun Icon Inside Left of Track */}
            <div className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 z-10 text-[#3A3A3C]">
              <Sun size={13} strokeWidth={2.3} />
            </div>
            <input
              type="range"
              min={45}
              max={100}
              value={settings.brightness}
              onChange={(e) => settings.updateSettings({ brightness: Number(e.target.value) })}
              aria-label="Display Brightness"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
            />
          </div>
        </div>

        {/* Full-Width Sound Module with White-Filled macOS Pill Track Slider */}
        <div className={`rounded-[14px] border p-3 flex flex-col gap-2 ${moduleSurface}`}>
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-semibold">Sound</span>
            <span className="text-[10.5px] opacity-55">MacBook Pro Speakers</span>
          </div>

          <div
            className={`relative h-[24px] rounded-full overflow-hidden border ${
              isLight ? 'bg-black/[0.12] border-black/[0.08]' : 'bg-black/35 border-white/[0.12]'
            }`}
          >
            {/* White Fill Track */}
            <div
              className="absolute inset-y-0 left-0 bg-white transition-[width] duration-75 rounded-r-full shadow-[1px_0_6px_rgba(0,0,0,0.18)]"
              style={{ width: `max(24px, ${volumePct}%)` }}
            />
            {/* Speaker Icon Inside Left of Track */}
            <div className="pointer-events-none absolute left-2 top-1/2 -translate-y-1/2 z-10 text-[#3A3A3C]">
              {settings.masterVolume > 0 ? (
                <Volume2 size={13} strokeWidth={2.3} />
              ) : (
                <VolumeX size={13} strokeWidth={2.3} />
              )}
            </div>
            <input
              type="range"
              min={0}
              max={100}
              value={settings.masterVolume}
              onChange={(e) => settings.updateSettings({ masterVolume: Number(e.target.value) })}
              aria-label="Sound Volume"
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
            />
          </div>
        </div>

        {/* Now Playing Bento Tile */}
        <div
          className={`rounded-[14px] border p-2.5 flex items-center justify-between gap-2.5 ${moduleSurface}`}
        >
          <button
            type="button"
            onClick={() => {
              openApp('music');
              toggleControlCenter(false);
            }}
            className="flex items-center gap-2.5 min-w-0 text-left flex-1"
          >
            <div
              className="h-[38px] w-[38px] rounded-[9px] shrink-0 flex items-center justify-center text-white shadow-sm"
              style={{
                background: `linear-gradient(135deg, ${track.gradient[0]}, ${track.gradient[1]})`,
              }}
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="font-semibold text-[12.5px] truncate leading-tight">
                {track.title}
              </div>
              <div className="text-[11px] opacity-60 truncate mt-0.5">{track.artist}</div>
            </div>
          </button>

          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={music.prevTrack}
              className="p-1.5 rounded-full hover:bg-current/10 transition"
            >
              <SkipBack size={13} className="fill-current" />
            </button>
            <button
              type="button"
              onClick={music.togglePlay}
              className="p-1.5 rounded-full hover:bg-current/10 transition"
            >
              {music.isPlaying ? (
                <Pause size={15} className="fill-current" />
              ) : (
                <Play size={15} className="fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={music.nextTrack}
              className="p-1.5 rounded-full hover:bg-current/10 transition"
            >
              <SkipForward size={13} className="fill-current" />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
