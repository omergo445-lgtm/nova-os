import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  SkipForward,
  SkipBack,
  Timer,
  Volume2,
  Sun,
  Check,
  Sparkles,
  Layers,
  Moon,
} from 'lucide-react';
import { useOsStore } from '../core/os/osStore';
import { useMusicStore, sampleSpectrumBars } from '../core/audio/musicEngine';
import { useWmStore } from '../core/wm/wmStore';
import { useSettingsStore } from '../core/theme/settingsStore';

function formatClockSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const DynamicPill: React.FC = () => {
  const pillHud = useOsStore((s) => s.pillHud);
  const timerRunning = useOsStore((s) => s.timerRunning);
  const timerRemainingSec = useOsStore((s) => s.timerRemainingSec);
  const timerLabel = useOsStore((s) => s.timerLabel);

  const isPlaying = useMusicStore((s) => s.isPlaying);
  const currentTrackId = useMusicStore((s) => s.currentTrackId);
  const elapsedSec = useMusicStore((s) => s.elapsedSec);
  const getCurrentTrack = useMusicStore((s) => s.getCurrentTrack);
  const togglePlay = useMusicStore((s) => s.togglePlay);
  const nextTrack = useMusicStore((s) => s.nextTrack);
  const prevTrack = useMusicStore((s) => s.prevTrack);

  const openApp = useWmStore((s) => s.openApp);
  const theme = useSettingsStore((s) => s.theme);
  const isLight = theme === 'light';

  const [expandedMusic, setExpandedMusic] = useState(false);
  const [bars, setBars] = useState<number[]>([0.35, 0.75, 0.55, 0.85]);

  useEffect(() => {
    if (!isPlaying) return;
    const id = window.setInterval(() => {
      setBars(sampleSpectrumBars(4));
    }, 130);
    return () => window.clearInterval(id);
  }, [isPlaying, currentTrackId]);

  const track = getCurrentTrack();

  // Invisible when idle so the 26px Menu Bar looks 100% pure real macOS
  if (!pillHud && !isPlaying && !expandedMusic && !timerRunning) {
    return null;
  }

  const pillSurface = isLight
    ? 'bg-black/[0.08] hover:bg-black/[0.13] border-black/[0.1] text-[#1d1d1f]'
    : 'bg-white/[0.14] hover:bg-white/[0.22] border-white/[0.18] text-white';

  // Priority 1: Compact Menu Bar HUD Banner
  if (pillHud) {
    const HudIcon =
      pillHud.icon === 'volume'
        ? Volume2
        : pillHud.icon === 'brightness'
          ? Sun
          : pillHud.icon === 'check'
            ? Check
            : pillHud.icon === 'shelf'
              ? Layers
              : pillHud.icon === 'focus'
                ? Moon
                : pillHud.icon === 'timer'
                  ? Timer
                  : Sparkles;
    return (
      <div
        className={`h-[20px] px-2.5 rounded-full border flex items-center gap-1.5 text-[11.5px] leading-none font-medium transition-all ${pillSurface}`}
      >
        <HudIcon size={11} className="text-[#007AFF] shrink-0" />
        <span className="truncate max-w-[160px]">{pillHud.label}</span>
      </div>
    );
  }

  // Priority 2: Compact Now Playing Capsule (+ optional Timer)
  if (isPlaying || expandedMusic) {
    return (
      <div className="relative flex items-center">
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setExpandedMusic((v) => !v);
          }}
          className={`h-[20px] pl-1.5 pr-2.5 rounded-full border flex items-center gap-1.5 text-[11.5px] leading-none font-medium transition ${pillSurface}`}
        >
          <span
            className="h-3.5 w-3.5 rounded-[4px] flex items-center justify-center shrink-0 shadow-xs"
            style={{
              background: `linear-gradient(135deg, ${track.gradient[0]}, ${track.gradient[1]})`,
            }}
          >
            <span className="flex items-end gap-[1.5px] h-2">
              {bars.slice(0, 3).map((b, i) => (
                <span
                  key={i}
                  className="w-[1.5px] bg-white rounded-full transition-all duration-100"
                  style={{ height: `${Math.max(30, Math.round(b * 100))}%` }}
                />
              ))}
            </span>
          </span>
          <span className="truncate max-w-[115px]">{track.title}</span>
          {timerRunning && (
            <span className="nova-tabular flex items-center gap-1 pl-1.5 border-l border-current/20 text-[#FF9F0A] font-semibold">
              <Timer size={10} />
              {formatClockSec(timerRemainingSec)}
            </span>
          )}
        </button>

        {expandedMusic && (
          <>
            <div
              className="fixed inset-0 z-[580]"
              onClick={() => setExpandedMusic(false)}
            />
            <div
              onClick={(e) => e.stopPropagation()}
              className="fixed right-24 top-[32px] w-[280px] rounded-[16px] p-3.5 z-[660] nova-pop-in"
              style={{
                background: isLight
                  ? 'rgba(246, 246, 248, 0.84)'
                  : 'rgba(34, 34, 38, 0.82)',
                backdropFilter: 'blur(44px) saturate(200%)',
                WebkitBackdropFilter: 'blur(44px) saturate(200%)',
                border: isLight
                  ? '0.5px solid rgba(0, 0, 0, 0.14)'
                  : '0.5px solid rgba(255, 255, 255, 0.2)',
                boxShadow:
                  '0 20px 48px rgba(0, 0, 0, 0.36), inset 0 0.5px 0 rgba(255, 255, 255, 0.28)',
                color: isLight ? '#1d1d1f' : '#ffffff',
              }}
            >
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    openApp('music');
                    setExpandedMusic(false);
                  }}
                  className="h-12 w-12 rounded-[10px] shrink-0 cursor-pointer flex items-center justify-center shadow-md relative overflow-hidden"
                  style={{
                    background: `linear-gradient(135deg, ${track.gradient[0]}, ${track.gradient[1]})`,
                  }}
                >
                  <svg viewBox="0 0 24 24" className="w-5 h-5 text-white fill-current">
                    <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
                  </svg>
                </button>
                <div className="min-w-0 flex-1 text-left">
                  <div className="text-[13px] font-semibold truncate leading-tight">
                    {track.title}
                  </div>
                  <div className="text-[11.5px] opacity-60 truncate mt-0.5">
                    {track.artist} — {track.album}
                  </div>
                </div>
              </div>

              <div className="mt-3">
                <div className="h-[4px] rounded-full bg-current/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-current/80 transition-all duration-300"
                    style={{
                      width: `${Math.min(100, (elapsedSec / Math.max(1, track.durationSec)) * 100)}%`,
                    }}
                  />
                </div>
                <div className="mt-1 flex justify-between text-[10px] opacity-55 nova-tabular">
                  <span>{formatClockSec(elapsedSec)}</span>
                  <span>-{formatClockSec(Math.max(0, track.durationSec - elapsedSec))}</span>
                </div>
              </div>

              <div className="mt-2 flex items-center justify-center gap-5">
                <button
                  type="button"
                  onClick={prevTrack}
                  className="p-1.5 rounded-full hover:bg-current/10 transition"
                >
                  <SkipBack size={16} className="fill-current" />
                </button>
                <button
                  type="button"
                  onClick={togglePlay}
                  className="p-2 rounded-full hover:bg-current/10 transition"
                >
                  {isPlaying ? (
                    <Pause size={19} className="fill-current" />
                  ) : (
                    <Play size={19} className="fill-current" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={nextTrack}
                  className="p-1.5 rounded-full hover:bg-current/10 transition"
                >
                  <SkipForward size={16} className="fill-current" />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    );
  }

  // Priority 3: Active Countdown Timer Capsule
  return (
    <button
      type="button"
      onClick={() => openApp('clock')}
      title={timerLabel}
      className={`h-[20px] px-2.5 rounded-full border flex items-center gap-1.5 text-[11.5px] leading-none font-medium transition ${pillSurface}`}
    >
      <Timer size={11} className="text-[#FF9F0A]" />
      <span className="nova-tabular font-semibold text-[#FF9F0A]">
        {formatClockSec(timerRemainingSec)}
      </span>
    </button>
  );
};
