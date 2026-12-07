import React, { useEffect, useState } from 'react';
import { Play, Pause, SkipForward } from 'lucide-react';
import { useOsStore, type DesktopWidgetInstance } from '../core/os/osStore';
import { useSettingsStore } from '../core/theme/settingsStore';
import { useVfsStore } from '../core/vfs/vfsStore';
import { useMusicStore } from '../core/audio/musicEngine';
import { useWmStore } from '../core/wm/wmStore';

const WEATHER_CITIES = [
  {
    name: 'Cupertino',
    tempF: 72,
    highF: 76,
    lowF: 54,
    cond: 'Mostly Sunny',
    bg: 'linear-gradient(180deg, #1E63D6 0%, #3E8EF2 58%, #68B3FA 100%)',
  },
  {
    name: 'San Francisco',
    tempF: 64,
    highF: 68,
    lowF: 52,
    cond: 'Partly Cloudy',
    bg: 'linear-gradient(180deg, #2758A8 0%, #4E85D6 60%, #83B4F2 100%)',
  },
  {
    name: 'Tokyo',
    tempF: 68,
    highF: 71,
    lowF: 57,
    cond: 'Clear Night',
    bg: 'linear-gradient(180deg, #121833 0%, #202E5C 60%, #354A82 100%)',
  },
] as const;

export const DesktopWidgets: React.FC = () => {
  const showDesktopWidgets = useSettingsStore((s) => s.showDesktopWidgets);
  const stageRailOpen = useSettingsStore((s) => s.stageRailOpen);
  const theme = useSettingsStore((s) => s.theme);

  const widgets = useOsStore((s) => s.widgets);
  const moveWidget = useOsStore((s) => s.moveWidget);

  const readFile = useVfsStore((s) => s.readFile);
  const writeFile = useVfsStore((s) => s.writeFile);
  const isPlaying = useMusicStore((s) => s.isPlaying);
  const togglePlay = useMusicStore((s) => s.togglePlay);
  const nextTrack = useMusicStore((s) => s.nextTrack);
  const getCurrentTrack = useMusicStore((s) => s.getCurrentTrack);
  const openApp = useWmStore((s) => s.openApp);
  const framesCount = useWmStore((s) => s.frames.length);

  const [now, setNow] = useState(() => new Date());
  const [cityIdx, setCityIdx] = useState(0);
  const [viewportW, setViewportW] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth : 1440
  );

  useEffect(() => {
    const onResize = () => setViewportW(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  if (!showDesktopWidgets || viewportW < 760) return null;

  const isLight = theme === 'light';
  const defaultLeft = stageRailOpen ? 174 : 18;

  const startDrag = (w: DesktopWidgetInstance, resolvedLeft: number, resolvedTop: number) => (
    e: React.MouseEvent
  ) => {
    if ((e.target as HTMLElement).closest('button, textarea, input')) return;
    e.preventDefault();
    const sx = e.clientX;
    const sy = e.clientY;

    const onMove = (ev: MouseEvent) => {
      const clampedX = Math.max(14, Math.min(window.innerWidth - 180, resolvedLeft + (ev.clientX - sx)));
      const clampedY = Math.max(36, Math.min(window.innerHeight - 190, resolvedTop + (ev.clientY - sy)));
      moveWidget(w.id, clampedX, clampedY);
    };
    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  const quickNoteContent =
    readFile('/Users/nova/Documents/Notes/Quick Note.md') ?? 'MacOS 27 Design Sync\n• Liquid Glasschrome';
  const track = getCurrentTrack();
  const city = WEATHER_CITIES[cityIdx % WEATHER_CITIES.length];

  const secAngle = now.getSeconds() * 6;
  const minAngle = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const hourAngle = ((now.getHours() % 12) + now.getMinutes() / 60) * 30;
  const cpuPct = Math.min(88, 14 + framesCount * 6);

  const glassSquircleStyle: React.CSSProperties = {
    background: isLight ? 'rgba(248, 249, 252, 0.78)' : 'rgba(30, 32, 38, 0.72)',
    backdropFilter: 'blur(38px) saturate(195%)',
    WebkitBackdropFilter: 'blur(38px) saturate(195%)',
    border: isLight
      ? '0.5px solid rgba(255, 255, 255, 0.85)'
      : '0.5px solid rgba(255, 255, 255, 0.18)',
    boxShadow:
      '0 14px 34px rgba(0, 0, 0, 0.24), inset 0 0.5px 0 rgba(255, 255, 255, 0.35)',
    color: isLight ? '#1d1d1f' : '#f5f5f7',
  };

  return (
    <div className="fixed inset-0 z-[5] pointer-events-none">
      {widgets.map((w, idx) => {
        const resolvedLeft = w.x < 0 ? defaultLeft : Math.min(w.x, viewportW - 184);
        const resolvedTop = w.x < 0 ? 42 + idx * 176 : Math.max(36, w.y);

        if (w.type === 'weather') {
          return (
            <div
              key={w.id}
              data-testid="desktop-widget-weather"
              onMouseDown={startDrag(w, resolvedLeft, resolvedTop)}
              onClick={() => setCityIdx((i) => (i + 1) % WEATHER_CITIES.length)}
              onDoubleClick={() => openApp('weather')}
              style={{
                left: resolvedLeft,
                top: resolvedTop,
                background: city.bg,
                border: '0.5px solid rgba(255, 255, 255, 0.32)',
                boxShadow: '0 14px 34px rgba(0, 0, 0, 0.26)',
              }}
              className="pointer-events-auto fixed w-[164px] h-[164px] rounded-[22px] p-3.5 flex flex-col justify-between text-white cursor-default select-none transition-[left,box-shadow] duration-200 hover:shadow-2xl"
            >
              <div>
                <div className="flex items-center gap-1 text-[13px] font-semibold leading-tight">
                  <span className="truncate">{city.name}</span>
                  <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 fill-current shrink-0">
                    <polygon points="11,1 1,5.2 5.4,6.6 6.8,11" />
                  </svg>
                </div>
                <div className="nova-tabular text-[42px] font-light leading-none tracking-tight mt-1">
                  {city.tempF}°
                </div>
              </div>

              <div>
                <svg viewBox="0 0 32 24" className="w-6 h-5 mb-0.5">
                  <circle cx="11" cy="10" r="5.5" fill="#FFD60A" />
                  <path
                    d="M12 19h11a4.5 4.5 0 0 0 .4-9 6 6 0 0 0-11.5-1.2A4.2 4.2 0 0 0 12 19z"
                    fill="rgba(255,255,255,0.94)"
                  />
                </svg>
                <div className="text-[12px] font-medium leading-tight">{city.cond}</div>
                <div className="text-[11px] opacity-85 nova-tabular">
                  H:{city.highF}° L:{city.lowF}°
                </div>
              </div>
            </div>
          );
        }

        if (w.type === 'clock') {
          return (
            <div
              key={w.id}
              data-testid="desktop-widget-clock"
              onMouseDown={startDrag(w, resolvedLeft, resolvedTop)}
              onDoubleClick={() => openApp('clock')}
              style={{
                left: resolvedLeft,
                top: resolvedTop,
                background: 'rgba(26, 26, 30, 0.84)',
                backdropFilter: 'blur(32px)',
                WebkitBackdropFilter: 'blur(32px)',
                border: '0.5px solid rgba(255, 255, 255, 0.2)',
                boxShadow: '0 14px 34px rgba(0, 0, 0, 0.28)',
              }}
              className="pointer-events-auto fixed w-[164px] h-[164px] rounded-[22px] p-2.5 flex items-center justify-center cursor-default select-none transition-[left,box-shadow] duration-200 hover:shadow-2xl"
            >
              <svg viewBox="0 0 100 100" className="w-[138px] h-[138px]">
                <circle cx="50" cy="50" r="47" fill="#F5F5F7" />
                {Array.from({ length: 60 }).map((_, i) => {
                  const isHour = i % 5 === 0;
                  const a = (i * 6 * Math.PI) / 180;
                  const r1 = isHour ? 39 : 41.5;
                  const r2 = 44;
                  return (
                    <line
                      key={i}
                      x1={50 + Math.sin(a) * r1}
                      y1={50 - Math.cos(a) * r1}
                      x2={50 + Math.sin(a) * r2}
                      y2={50 - Math.cos(a) * r2}
                      stroke="#1C1C1E"
                      strokeOpacity={isHour ? 0.9 : 0.3}
                      strokeWidth={isHour ? 1.8 : 0.7}
                      strokeLinecap="round"
                    />
                  );
                })}
                {[12, 3, 6, 9].map((num) => {
                  const a = ((num % 12) * 30 * Math.PI) / 180;
                  const x = 50 + Math.sin(a) * 31;
                  const y = 50 - Math.cos(a) * 31 + 3.5;
                  return (
                    <text
                      key={num}
                      x={x}
                      y={y}
                      textAnchor="middle"
                      fontSize="10"
                      fontWeight="600"
                      fill="#1C1C1E"
                    >
                      {num}
                    </text>
                  );
                })}
                <text
                  x="50"
                  y="65"
                  textAnchor="middle"
                  fontSize="5.6"
                  fontWeight="600"
                  fill="#8E8E93"
                  letterSpacing="0.5"
                >
                  CUPERTINO
                </text>
                <line
                  x1="50"
                  y1="50"
                  x2="50"
                  y2="27"
                  stroke="#1C1C1E"
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  transform={`rotate(${hourAngle} 50 50)`}
                />
                <line
                  x1="50"
                  y1="50"
                  x2="50"
                  y2="16"
                  stroke="#1C1C1E"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  transform={`rotate(${minAngle} 50 50)`}
                />
                <line
                  x1="50"
                  y1="58"
                  x2="50"
                  y2="13"
                  stroke="#FF9F0A"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                  transform={`rotate(${secAngle} 50 50)`}
                />
                <circle cx="50" cy="50" r="2.5" fill="#FF9F0A" />
              </svg>
            </div>
          );
        }

        if (w.type === 'note') {
          return (
            <div
              key={w.id}
              data-testid="desktop-widget-note"
              onMouseDown={startDrag(w, resolvedLeft, resolvedTop)}
              onDoubleClick={() => openApp('notes')}
              style={glassSquircleStyle}
              className="pointer-events-auto fixed w-[164px] h-[164px] rounded-[22px] overflow-hidden flex flex-col cursor-default select-none transition-[left,box-shadow] duration-200 hover:shadow-2xl"
            >
              <div className="h-[28px] px-3.5 bg-[#F59E0B] text-white flex items-center justify-between text-[11.5px] font-semibold">
                <span>Notes</span>
                <span className="opacity-85 text-[10px]">iCloud</span>
              </div>
              <textarea
                value={quickNoteContent}
                onChange={(e) =>
                  writeFile('/Users/nova/Documents/Notes/Quick Note.md', e.target.value)
                }
                className="flex-1 w-full bg-transparent p-3 text-[11.5px] leading-snug outline-none resize-none"
              />
            </div>
          );
        }

        if (w.type === 'music') {
          return (
            <div
              key={w.id}
              data-testid="desktop-widget-music"
              onMouseDown={startDrag(w, resolvedLeft, resolvedTop)}
              onDoubleClick={() => openApp('music')}
              style={{
                left: resolvedLeft,
                top: resolvedTop,
                background: `linear-gradient(155deg, ${track.gradient[0]} 0%, ${track.gradient[1]} 100%)`,
                border: '0.5px solid rgba(255,255,255,0.32)',
                boxShadow: '0 14px 34px rgba(0,0,0,0.28)',
              }}
              className="pointer-events-auto fixed w-[164px] h-[164px] rounded-[22px] p-3.5 flex flex-col justify-between text-white cursor-default select-none transition-[left,box-shadow] duration-200 hover:shadow-2xl"
            >
              <div className="flex items-center justify-between">
                <span className="w-7 h-7 rounded-[8px] bg-white/20 backdrop-blur-md flex items-center justify-center">
                  <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current">
                    <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
                  </svg>
                </span>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={togglePlay}
                    className="w-7 h-7 rounded-full bg-white/25 hover:bg-white/35 flex items-center justify-center transition"
                  >
                    {isPlaying ? (
                      <Pause size={13} className="fill-current" />
                    ) : (
                      <Play size={13} className="fill-current" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={nextTrack}
                    className="w-6 h-6 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center transition"
                  >
                    <SkipForward size={11} className="fill-current" />
                  </button>
                </div>
              </div>

              <div>
                <div className="text-[13px] font-semibold truncate leading-tight">
                  {track.title}
                </div>
                <div className="text-[11px] opacity-80 truncate mt-0.5">{track.artist}</div>
              </div>
            </div>
          );
        }

        // Default: Apple Activity / Silicon Telemetry Squircle ('stats')
        return (
          <div
            key={w.id}
            data-testid="desktop-widget-stats"
            onMouseDown={startDrag(w, resolvedLeft, resolvedTop)}
            onDoubleClick={() => openApp('monitor')}
            style={{
              ...glassSquircleStyle,
              left: resolvedLeft,
              top: resolvedTop,
            }}
            className="pointer-events-auto fixed w-[164px] h-[164px] rounded-[22px] p-3.5 flex flex-col justify-between cursor-default select-none transition-[left,box-shadow] duration-200 hover:shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <svg viewBox="0 0 56 56" className="w-[54px] h-[54px] -rotate-90">
                {/* Outer Ring: CPU */}
                <circle cx="28" cy="28" r="24" fill="none" stroke="#FA114F" strokeOpacity="0.2" strokeWidth="5" />
                <circle
                  cx="28"
                  cy="28"
                  r="24"
                  fill="none"
                  stroke="#FA114F"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="150.8"
                  strokeDashoffset={150.8 * (1 - cpuPct / 100)}
                />
                {/* Middle Ring: Memory */}
                <circle cx="28" cy="28" r="17.5" fill="none" stroke="#34C759" strokeOpacity="0.2" strokeWidth="5" />
                <circle
                  cx="28"
                  cy="28"
                  r="17.5"
                  fill="none"
                  stroke="#34C759"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="110"
                  strokeDashoffset="28"
                />
                {/* Inner Ring: Battery */}
                <circle cx="28" cy="28" r="11" fill="none" stroke="#00C7BE" strokeOpacity="0.2" strokeWidth="5" />
                <circle
                  cx="28"
                  cy="28"
                  r="11"
                  fill="none"
                  stroke="#00C7BE"
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray="69.1"
                  strokeDashoffset="4"
                />
              </svg>

              <div className="text-right nova-tabular text-[11px] leading-snug">
                <div className="font-semibold text-[#FA114F]">{cpuPct}% CPU</div>
                <div className="font-semibold text-[#34C759]">18.4 GB</div>
                <div className="font-semibold text-[#00C7BE]">100% Pwr</div>
              </div>
            </div>

            <div>
              <div className="text-[12.5px] font-semibold leading-tight">Apple M5 Max</div>
              <div className="text-[10.5px] opacity-55 mt-0.5 nova-tabular">
                {framesCount} {framesCount === 1 ? 'window' : 'windows'} • 120Hz ProMotion
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};
