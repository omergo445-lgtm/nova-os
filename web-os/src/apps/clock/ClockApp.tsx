import React, { useEffect, useMemo, useState } from 'react';
import { Bell, Plus, Trash2 } from 'lucide-react';
import { useOsStore } from '../../core/os/osStore';
import { useSettingsStore } from '../../core/theme/settingsStore';

type ClockTab = 'world' | 'alarms' | 'stopwatch' | 'timers';

interface WorldCity {
  city: string;
  region: string;
  tz: string;
}

const INITIAL_WORLD_CITIES: WorldCity[] = [
  { city: 'Cupertino', region: 'United States', tz: 'America/Los_Angeles' },
  { city: 'New York', region: 'United States', tz: 'America/New_York' },
  { city: 'London', region: 'United Kingdom', tz: 'Europe/London' },
  { city: 'Tokyo', region: 'Japan', tz: 'Asia/Tokyo' },
  { city: 'Sydney', region: 'Australia', tz: 'Australia/Sydney' },
];

const EXTRA_CITIES: WorldCity[] = [
  { city: 'Paris', region: 'France', tz: 'Europe/Paris' },
  { city: 'Dubai', region: 'UAE', tz: 'Asia/Dubai' },
  { city: 'Singapore', region: 'Singapore', tz: 'Asia/Singapore' },
  { city: 'Istanbul', region: 'Turkey', tz: 'Europe/Istanbul' },
];

interface AlarmItem {
  id: string;
  time24: string;
  label: string;
  repeat: string;
  enabled: boolean;
}

const DEFAULT_ALARMS: AlarmItem[] = [
  { id: 'al-1', time24: '07:00', label: 'Wake Up', repeat: 'Weekdays', enabled: true },
  { id: 'al-2', time24: '09:30', label: 'Morning Standup', repeat: 'Mon, Tue, Wed, Thu, Fri', enabled: true },
  { id: 'al-3', time24: '13:00', label: 'Design Critique', repeat: 'Wednesdays', enabled: false },
  { id: 'al-4', time24: '18:30', label: 'Evening Run', repeat: 'Every day', enabled: true },
];

function getZonedParts(date: Date, timeZone: string) {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
    hour12: false,
  }).formatToParts(date);

  const map: Record<string, number> = {};
  for (const p of parts) {
    if (p.type !== 'literal') {
      map[p.type] = Number(p.value);
    }
  }
  const hour24 = map.hour === 24 ? 0 : (map.hour ?? 0);
  return {
    year: map.year ?? 2026,
    month: map.month ?? 1,
    day: map.day ?? 1,
    hour24,
    minute: map.minute ?? 0,
    second: map.second ?? 0,
  };
}

function getRelativeOffsetFromRef(date: Date, targetTz: string, refTz = 'America/Los_Angeles') {
  const target = getZonedParts(date, targetTz);
  const ref = getZonedParts(date, refTz);

  const targetUtcMs = Date.UTC(target.year, target.month - 1, target.day, target.hour24, target.minute);
  const refUtcMs = Date.UTC(ref.year, ref.month - 1, ref.day, ref.hour24, ref.minute);
  const diffHrs = Math.round((targetUtcMs - refUtcMs) / 3_600_000);

  const targetDayScore = Date.UTC(target.year, target.month - 1, target.day);
  const refDayScore = Date.UTC(ref.year, ref.month - 1, ref.day);
  const dayWord =
    targetDayScore > refDayScore
      ? 'Tomorrow'
      : targetDayScore < refDayScore
        ? 'Yesterday'
        : 'Today';

  const sign = diffHrs >= 0 ? '+' : '';
  const unit = Math.abs(diffHrs) === 1 ? 'HR' : 'HRS';
  return `${dayWord}, ${sign}${diffHrs}${unit}`;
}

function format12Hour(time24: string): { main: string; period: 'AM' | 'PM' } {
  const [hRaw, mRaw] = time24.split(':').map(Number);
  const h = Number.isFinite(hRaw) ? hRaw : 7;
  const m = Number.isFinite(mRaw) ? mRaw : 0;
  const period: 'AM' | 'PM' = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 || 12;
  return { main: `${h12}:${String(m).padStart(2, '0')}`, period };
}

function formatStopwatchMs(ms: number): string {
  const totalCentis = Math.floor(ms / 10);
  const centis = totalCentis % 100;
  const totalSec = Math.floor(totalCentis / 100);
  const secs = totalSec % 60;
  const mins = Math.floor(totalSec / 60);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

const AnalogClockFace: React.FC<{
  hour24: number;
  minute: number;
  second: number;
  size?: number;
}> = ({ hour24, minute, second, size = 108 }) => {
  const isDay = hour24 >= 6 && hour24 < 18;
  const hourAngle = ((hour24 % 12) + minute / 60) * 30;
  const minAngle = (minute + second / 60) * 6;
  const secAngle = second * 6;

  const dialBg = isDay ? '#F5F5F7' : '#252528';
  const dialRing = isDay ? 'rgba(0,0,0,0.10)' : 'rgba(255,255,255,0.12)';
  const ink = isDay ? '#1C1C1E' : '#F5F5F7';
  const tickMuted = isDay ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.28)';

  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className="shrink-0 drop-shadow-sm">
      <circle cx="60" cy="60" r="57" fill={dialBg} stroke={dialRing} strokeWidth="1.5" />
      {/* 60 ticks */}
      {Array.from({ length: 60 }, (_, idx) => {
        const isHour = idx % 5 === 0;
        const angle = idx * 6;
        return (
          <line
            key={idx}
            x1="60"
            y1={isHour ? '8' : '9.5'}
            x2="60"
            y2={isHour ? '13.5' : '12'}
            stroke={isHour ? ink : tickMuted}
            strokeWidth={isHour ? '1.6' : '0.8'}
            strokeLinecap="round"
            transform={`rotate(${angle} 60 60)`}
          />
        );
      })}
      {/* 12 Hour Numerals */}
      {Array.from({ length: 12 }, (_, idx) => {
        const num = idx === 0 ? 12 : idx;
        const rad = ((idx * 30 - 90) * Math.PI) / 180;
        const x = 60 + Math.cos(rad) * 38.5;
        const y = 60 + Math.sin(rad) * 38.5;
        return (
          <text
            key={num}
            x={x}
            y={y}
            fill={ink}
            fontSize="10"
            fontWeight="600"
            textAnchor="middle"
            dominantBaseline="central"
          >
            {num}
          </text>
        );
      })}
      {/* Hour Hand */}
      <g transform={`rotate(${hourAngle} 60 60)`}>
        <line x1="60" y1="60" x2="60" y2="33" stroke={ink} strokeWidth="3.2" strokeLinecap="round" />
      </g>
      {/* Minute Hand */}
      <g transform={`rotate(${minAngle} 60 60)`}>
        <line x1="60" y1="60" x2="60" y2="20" stroke={ink} strokeWidth="2.4" strokeLinecap="round" />
      </g>
      {/* Sweeping Apple Orange Second Hand */}
      <g transform={`rotate(${secAngle} 60 60)`}>
        <line
          x1="60"
          y1="69"
          x2="60"
          y2="15"
          stroke="#FF9F0A"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <circle cx="60" cy="60" r="3.2" fill="#FF9F0A" />
        <circle cx="60" cy="60" r="1.3" fill={dialBg} />
      </g>
    </svg>
  );
};

export const ClockApp: React.FC = () => {
  const timerRunning = useOsStore((s) => s.timerRunning);
  const timerRemainingSec = useOsStore((s) => s.timerRemainingSec);
  const timerTotalSec = useOsStore((s) => s.timerTotalSec);
  const timerLabel = useOsStore((s) => s.timerLabel);
  const startTimer = useOsStore((s) => s.startTimer);
  const pauseTimer = useOsStore((s) => s.pauseTimer);
  const resetTimer = useOsStore((s) => s.resetTimer);

  const theme = useSettingsStore((s) => s.theme);
  const isLight = theme === 'light';

  const [tab, setTab] = useState<ClockTab>('world');
  const [now, setNow] = useState(() => new Date());

  // World Clock state
  const [cities, setCities] = useState<WorldCity[]>(INITIAL_WORLD_CITIES);
  const [addingCity, setAddingCity] = useState(false);

  // Alarms state
  const [alarms, setAlarms] = useState<AlarmItem[]>(DEFAULT_ALARMS);
  const [newAlarmTime, setNewAlarmTime] = useState('08:00');
  const [newAlarmLabel, setNewAlarmLabel] = useState('Reminder');
  const [showAddAlarm, setShowAddAlarm] = useState(false);

  // Stopwatch state
  const [swRunning, setSwRunning] = useState(false);
  const [swMs, setSwMs] = useState(0);
  const [lapTotals, setLapTotals] = useState<number[]>([]);

  // Timers custom inputs
  const [customMin, setCustomMin] = useState(5);
  const [customLabel, setCustomLabel] = useState('Focus Timer');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (!swRunning) return;
    const id = window.setInterval(() => setSwMs((m) => m + 30), 30);
    return () => window.clearInterval(id);
  }, [swRunning]);

  // Stopwatch lap breakdown
  const lapRows = useMemo(() => {
    return lapTotals.map((total, idx) => {
      const prevTotal = idx + 1 < lapTotals.length ? lapTotals[idx + 1] : 0;
      const split = total - prevTotal;
      return {
        lapNumber: lapTotals.length - idx,
        split,
        total,
      };
    });
  }, [lapTotals]);

  const { fastestLapNum, slowestLapNum } = useMemo(() => {
    if (lapRows.length < 2) return { fastestLapNum: -1, slowestLapNum: -1 };
    let minSplit = Infinity;
    let maxSplit = -Infinity;
    let fastest = -1;
    let slowest = -1;
    for (const r of lapRows) {
      if (r.split < minSplit) {
        minSplit = r.split;
        fastest = r.lapNumber;
      }
      if (r.split > maxSplit) {
        maxSplit = r.split;
        slowest = r.lapNumber;
      }
    }
    return { fastestLapNum: fastest, slowestLapNum: slowest };
  }, [lapRows]);

  const currentLapSplitMs = lapTotals.length > 0 ? Math.max(0, swMs - lapTotals[0]) : swMs;

  // Timer ring geometry
  const hours = Math.floor(timerRemainingSec / 3600);
  const mins = Math.floor((timerRemainingSec % 3600) / 60);
  const secs = timerRemainingSec % 60;
  const timerReadout =
    hours > 0
      ? `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
      : `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  const ringRadius = 96;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const progressRatio =
    timerTotalSec > 0 ? Math.max(0, Math.min(1, timerRemainingSec / timerTotalSec)) : 0;
  const dashOffset = ringCircumference * (1 - progressRatio);

  const projectedEndTime = useMemo(() => {
    const end = new Date(now.getTime() + timerRemainingSec * 1000);
    return end.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }, [now, timerRemainingSec]);

  return (
    <div
      className={`h-full flex flex-col select-none text-[13px] ${
        isLight ? 'bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1C1C1E] text-white'
      }`}
    >
      {/* Top macOS Clock Toolbar with Segmented Pill Bar */}
      <div
        className={`h-12 px-4 border-b flex items-center justify-between shrink-0 ${
          isLight
            ? 'bg-[#ECECEF]/85 border-black/[0.08]'
            : 'bg-[#262629]/85 border-white/[0.08]'
        }`}
      >
        <div className="w-20" />

        {/* 4-Tab Segmented Pill Bar */}
        <div
          className={`flex items-center p-0.5 rounded-full border ${
            isLight
              ? 'bg-black/[0.06] border-black/[0.06]'
              : 'bg-black/35 border-white/[0.08]'
          }`}
        >
          {(
            [
              { id: 'world', label: 'World Clock' },
              { id: 'alarms', label: 'Alarms' },
              { id: 'stopwatch', label: 'Stopwatch' },
              { id: 'timers', label: 'Timers' },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTab(item.id)}
                className={`px-3.5 py-1 rounded-full text-[12px] font-medium transition ${
                  active
                    ? isLight
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'bg-[#48484D] text-white shadow-xs'
                    : 'opacity-65 hover:opacity-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Contextual Top-Right "+" Action */}
        <div className="w-20 flex justify-end relative">
          {tab === 'world' && (
            <>
              <button
                onClick={() => setAddingCity((v) => !v)}
                title="Add World Clock"
                className={`p-1.5 rounded-full transition ${
                  isLight ? 'hover:bg-black/[0.07]' : 'hover:bg-white/[0.1]'
                }`}
              >
                <Plus size={15} />
              </button>
              {addingCity && (
                <div
                  className={`absolute right-0 top-9 w-44 rounded-[12px] p-1 border backdrop-blur-2xl shadow-xl z-30 ${
                    isLight
                      ? 'bg-white/95 border-black/10 text-[#1D1D1F]'
                      : 'bg-[#2C2C2E]/95 border-white/15 text-white'
                  }`}
                >
                  {EXTRA_CITIES.filter((ec) => !cities.some((c) => c.city === ec.city)).map(
                    (ec) => (
                      <button
                        key={ec.city}
                        onClick={() => {
                          setCities((prev) => [...prev, ec]);
                          setAddingCity(false);
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-[7px] text-[12px] hover:bg-[#FF9F0A] hover:text-white transition"
                      >
                        {ec.city}
                      </button>
                    )
                  )}
                  {EXTRA_CITIES.every((ec) => cities.some((c) => c.city === ec.city)) && (
                    <div className="px-2.5 py-1.5 text-[11.5px] opacity-50">All cities added</div>
                  )}
                </div>
              )}
            </>
          )}
          {tab === 'alarms' && (
            <button
              onClick={() => setShowAddAlarm((v) => !v)}
              title="Add Alarm"
              className={`p-1.5 rounded-full transition ${
                isLight ? 'hover:bg-black/[0.07]' : 'hover:bg-white/[0.1]'
              }`}
            >
              <Plus size={15} />
            </button>
          )}
        </div>
      </div>

      {/* Tab 1: World Clock */}
      {tab === 'world' && (
        <div className="flex-1 overflow-y-auto p-5">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {cities.map((c) => {
              const parts = getZonedParts(now, c.tz);
              const offsetLabel = getRelativeOffsetFromRef(now, c.tz, 'America/Los_Angeles');
              const isDay = parts.hour24 >= 6 && parts.hour24 < 18;
              const digitalStr = now.toLocaleTimeString([], {
                timeZone: c.tz,
                hour: 'numeric',
                minute: '2-digit',
              });

              return (
                <div
                  key={c.city}
                  className={`rounded-[16px] p-4 border flex flex-col items-center text-center transition ${
                    isLight
                      ? 'bg-white border-black/[0.07] shadow-xs'
                      : 'bg-[#28282B] border-white/[0.08]'
                  }`}
                >
                  <AnalogClockFace
                    hour24={parts.hour24}
                    minute={parts.minute}
                    second={parts.second}
                    size={112}
                  />
                  <div className="mt-3 font-semibold text-[15px] leading-tight">{c.city}</div>
                  <div className="mt-0.5 text-[11.5px] text-[#FF9F0A] font-medium nova-tabular">
                    {offsetLabel}
                  </div>
                  <div className="mt-1.5 text-[12.5px] opacity-65 nova-tabular">
                    {digitalStr} • {isDay ? 'Day' : 'Night'}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 2: Alarms */}
      {tab === 'alarms' && (
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {showAddAlarm && (
            <div
              className={`rounded-[14px] p-3.5 border flex flex-wrap items-center gap-3 ${
                isLight
                  ? 'bg-white border-black/10 shadow-xs'
                  : 'bg-[#28282B] border-white/10'
              }`}
            >
              <input
                type="time"
                value={newAlarmTime}
                onChange={(e) => setNewAlarmTime(e.target.value)}
                className={`px-2.5 py-1.5 rounded-[8px] border text-[13px] outline-none nova-tabular ${
                  isLight
                    ? 'bg-[#F5F5F7] border-black/12 text-[#1D1D1F]'
                    : 'bg-[#1C1C1E] border-white/12 text-white'
                }`}
              />
              <input
                type="text"
                value={newAlarmLabel}
                onChange={(e) => setNewAlarmLabel(e.target.value)}
                placeholder="Alarm Label"
                className={`flex-1 min-w-[140px] px-3 py-1.5 rounded-[8px] border text-[13px] outline-none ${
                  isLight
                    ? 'bg-[#F5F5F7] border-black/12 text-[#1D1D1F]'
                    : 'bg-[#1C1C1E] border-white/12 text-white'
                }`}
              />
              <button
                onClick={() => {
                  setAlarms((prev) => [
                    ...prev,
                    {
                      id: `al-${Date.now()}`,
                      time24: newAlarmTime || '08:00',
                      label: newAlarmLabel.trim() || 'Alarm',
                      repeat: 'Every day',
                      enabled: true,
                    },
                  ]);
                  setShowAddAlarm(false);
                }}
                className="px-3.5 py-1.5 rounded-[8px] bg-[#FF9F0A] text-white font-medium text-[12.5px]"
              >
                Save Alarm
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {alarms.map((al) => {
              const { main, period } = format12Hour(al.time24);
              return (
                <div
                  key={al.id}
                  className={`group rounded-[16px] p-4 border flex items-center justify-between transition ${
                    isLight
                      ? 'bg-white border-black/[0.07] shadow-xs'
                      : 'bg-[#28282B] border-white/[0.08]'
                  }`}
                >
                  <div className={al.enabled ? '' : 'opacity-45'}>
                    <div className="flex items-baseline gap-1 nova-tabular">
                      <span className="text-[34px] font-light tracking-tight leading-none">
                        {main}
                      </span>
                      <span className="text-[15px] font-normal opacity-80">{period}</span>
                    </div>
                    <div className="mt-1.5 text-[12.5px] font-medium">{al.label}</div>
                    <div className="text-[11px] opacity-55">{al.repeat}</div>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      onClick={() =>
                        setAlarms((prev) => prev.filter((item) => item.id !== al.id))
                      }
                      title="Delete Alarm"
                      className="opacity-0 group-hover:opacity-70 hover:!opacity-100 p-1.5 rounded-full hover:bg-red-500/15 hover:text-red-500 transition"
                    >
                      <Trash2 size={14} />
                    </button>

                    {/* Authentic Apple Green #34C759 Pill Toggle Switch */}
                    <button
                      role="switch"
                      aria-checked={al.enabled}
                      onClick={() =>
                        setAlarms((prev) =>
                          prev.map((item) =>
                            item.id === al.id ? { ...item, enabled: !item.enabled } : item
                          )
                        )
                      }
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors duration-200 flex items-center ${
                        al.enabled
                          ? 'bg-[#34C759]'
                          : isLight
                            ? 'bg-black/15'
                            : 'bg-white/20'
                      }`}
                    >
                      <span
                        className={`h-5 w-5 rounded-full bg-white shadow-md transition-transform duration-200 ${
                          al.enabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Dual Analog / Digital Lap Stopwatch */}
      {tab === 'stopwatch' && (
        <div className="flex-1 flex flex-col md:flex-row items-center justify-center gap-6 p-5 overflow-y-auto">
          {/* Analog Dial + Digital Readout + Controls */}
          <div className="flex flex-col items-center gap-4">
            <div className="flex items-center gap-6">
              {/* macOS Analog Stopwatch Dial */}
              <svg width="164" height="164" viewBox="0 0 160 160" className="shrink-0">
                <circle
                  cx="80"
                  cy="80"
                  r="74"
                  fill={isLight ? '#FFFFFF' : '#252528'}
                  stroke={isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)'}
                  strokeWidth="1.5"
                />
                {/* 60 Second Ticks */}
                {Array.from({ length: 60 }, (_, idx) => {
                  const major = idx % 5 === 0;
                  return (
                    <line
                      key={idx}
                      x1="80"
                      y1="10"
                      x2="80"
                      y2={major ? '18' : '14'}
                      stroke={
                        major
                          ? isLight
                            ? '#1D1D1F'
                            : '#F5F5F7'
                          : isLight
                            ? 'rgba(0,0,0,0.28)'
                            : 'rgba(255,255,255,0.28)'
                      }
                      strokeWidth={major ? '1.6' : '0.9'}
                      transform={`rotate(${idx * 6} 80 80)`}
                    />
                  );
                })}
                {/* 5..60 Numerals */}
                {Array.from({ length: 12 }, (_, idx) => {
                  const secVal = idx === 0 ? 60 : idx * 5;
                  const rad = ((idx * 30 - 90) * Math.PI) / 180;
                  const x = 80 + Math.cos(rad) * 53;
                  const y = 80 + Math.sin(rad) * 53;
                  return (
                    <text
                      key={secVal}
                      x={x}
                      y={y}
                      fill={isLight ? '#1D1D1F' : '#F5F5F7'}
                      fontSize="10"
                      fontWeight="500"
                      textAnchor="middle"
                      dominantBaseline="central"
                    >
                      {secVal}
                    </text>
                  );
                })}
                {/* Current Lap Blue Hand */}
                {lapTotals.length > 0 && (
                  <g transform={`rotate(${((currentLapSplitMs / 1000) % 60) * 6} 80 80)`}>
                    <line
                      x1="80"
                      y1="92"
                      x2="80"
                      y2="16"
                      stroke="#0A84FF"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </g>
                )}
                {/* Primary Orange Stopwatch Hand */}
                <g transform={`rotate(${((swMs / 1000) % 60) * 6} 80 80)`}>
                  <line
                    x1="80"
                    y1="94"
                    x2="80"
                    y2="14"
                    stroke="#FF9F0A"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                  />
                  <circle cx="80" cy="80" r="3.5" fill="#FF9F0A" />
                </g>
              </svg>

              {/* Crisp Digital Stopwatch Readout */}
              <div className="text-left">
                <div className="text-[44px] font-light tracking-tight nova-tabular leading-none">
                  {formatStopwatchMs(swMs)}
                </div>
                {lapTotals.length > 0 && (
                  <div className="mt-1.5 text-[13px] text-[#FF9F0A] nova-tabular">
                    Lap {lapTotals.length + 1} • {formatStopwatchMs(currentLapSplitMs)}
                  </div>
                )}
              </div>
            </div>

            {/* Apple Tactile Lap / Reset & Start / Stop Buttons */}
            <div className="flex items-center gap-4">
              <button
                disabled={!swRunning && swMs === 0}
                onClick={() => {
                  if (swRunning) {
                    setLapTotals((prev) => [swMs, ...prev]);
                  } else {
                    setSwMs(0);
                    setLapTotals([]);
                  }
                }}
                className={`h-11 w-24 rounded-full font-medium text-[13px] transition disabled:opacity-35 ${
                  isLight
                    ? 'bg-black/[0.08] hover:bg-black/[0.13] text-[#1D1D1F]'
                    : 'bg-[#3A3A3C] hover:bg-[#48484C] text-white'
                }`}
              >
                {swRunning || swMs === 0 ? 'Lap' : 'Reset'}
              </button>

              <button
                onClick={() => setSwRunning((r) => !r)}
                className={`h-11 w-24 rounded-full font-semibold text-[13px] transition ${
                  swRunning
                    ? 'bg-[#FF453A]/20 text-[#FF453A] border border-[#FF453A]/35 hover:bg-[#FF453A]/30'
                    : 'bg-[#34C759]/20 text-[#34C759] border border-[#34C759]/35 hover:bg-[#34C759]/30'
                }`}
              >
                {swRunning ? 'Stop' : 'Start'}
              </button>
            </div>
          </div>

          {/* Lap Split Table */}
          <div
            className={`w-full md:w-72 h-56 rounded-[14px] border flex flex-col overflow-hidden ${
              isLight ? 'bg-white border-black/[0.08]' : 'bg-[#252528] border-white/[0.08]'
            }`}
          >
            <div
              className={`px-3.5 py-2 border-b grid grid-cols-3 text-[11px] font-semibold opacity-55 ${
                isLight ? 'border-black/[0.07]' : 'border-white/[0.07]'
              }`}
            >
              <span>Lap No.</span>
              <span className="text-right">Split</span>
              <span className="text-right">Total</span>
            </div>
            <div className="flex-1 overflow-y-auto divide-y divide-current/5">
              {lapRows.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[12px] opacity-40">
                  No laps recorded
                </div>
              ) : (
                lapRows.map((row) => {
                  const colorCls =
                    row.lapNumber === fastestLapNum
                      ? 'text-[#34C759]'
                      : row.lapNumber === slowestLapNum
                        ? 'text-[#FF453A]'
                        : '';
                  return (
                    <div
                      key={row.lapNumber}
                      className={`px-3.5 py-2 grid grid-cols-3 text-[12px] nova-tabular ${colorCls}`}
                    >
                      <span>Lap {row.lapNumber}</span>
                      <span className="text-right">{formatStopwatchMs(row.split)}</span>
                      <span className="text-right opacity-80">{formatStopwatchMs(row.total)}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Timers with Apple's Circular Orange #FF9F0A Countdown Ring */}
      {tab === 'timers' && (
        <div className="flex-1 flex flex-col items-center justify-center gap-5 p-5 overflow-y-auto">
          {/* Circular Orange #FF9F0A SVG Countdown Ring */}
          <div className="relative flex items-center justify-center">
            <svg width="224" height="224" viewBox="0 0 224 224" className="-rotate-90">
              <circle
                cx="112"
                cy="112"
                r={ringRadius}
                fill="none"
                stroke={isLight ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.10)'}
                strokeWidth="7"
              />
              <circle
                cx="112"
                cy="112"
                r={ringRadius}
                fill="none"
                stroke="#FF9F0A"
                strokeWidth="7"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
              <div className="flex items-center gap-1 text-[11.5px] opacity-60 nova-tabular">
                <Bell size={11} className="text-[#FF9F0A]" />
                <span>{projectedEndTime}</span>
              </div>
              <div
                data-testid="clock-timer-readout"
                className="nova-tabular text-[42px] font-light tracking-tight leading-tight mt-0.5"
              >
                {timerReadout}
              </div>
              <div className="text-[11.5px] font-medium opacity-65 truncate max-w-[140px]">
                {timerLabel}
              </div>
            </div>
          </div>

          {/* Primary Timer Actions */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => resetTimer(timerTotalSec)}
              className={`h-10 px-6 rounded-full font-medium text-[13px] transition ${
                isLight
                  ? 'bg-black/[0.08] hover:bg-black/[0.14] text-[#1D1D1F]'
                  : 'bg-[#3A3A3C] hover:bg-[#4A4A4E] text-white'
              }`}
            >
              Cancel
            </button>

            {timerRunning ? (
              <button
                onClick={pauseTimer}
                className="h-10 px-7 rounded-full font-semibold text-[13px] bg-[#FF9F0A]/20 text-[#FF9F0A] border border-[#FF9F0A]/40 hover:bg-[#FF9F0A]/30 transition"
              >
                Pause
              </button>
            ) : (
              <button
                data-testid="start-timer-btn"
                onClick={() =>
                  startTimer(
                    timerRemainingSec > 0 ? timerRemainingSec : customMin * 60,
                    customLabel.trim() || timerLabel || 'Timer'
                  )
                }
                className="h-10 px-7 rounded-full font-semibold text-[13px] bg-[#34C759]/20 text-[#34C759] border border-[#34C759]/40 hover:bg-[#34C759]/30 transition"
              >
                Start
              </button>
            )}
          </div>

          {/* Presets & Custom Duration Row */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { label: '1 min', sec: 60 },
              { label: '5 min', sec: 300 },
              { label: '10 min', sec: 600 },
              { label: '15 min', sec: 900 },
              { label: '25 min', sec: 1500 },
            ].map((preset) => (
              <button
                key={preset.label}
                onClick={() => startTimer(preset.sec, preset.label)}
                className={`px-3 py-1.5 rounded-full text-[12px] font-medium border transition ${
                  isLight
                    ? 'bg-white border-black/10 hover:border-[#FF9F0A]'
                    : 'bg-[#28282B] border-white/10 hover:border-[#FF9F0A]'
                }`}
              >
                {preset.label}
              </button>
            ))}

            <div className="flex items-center gap-1.5 ml-1">
              <input
                type="number"
                min={1}
                max={180}
                value={customMin}
                onChange={(e) => setCustomMin(Math.max(1, Number(e.target.value)))}
                className={`w-14 px-2 py-1 rounded-[8px] border text-center text-[12px] outline-none nova-tabular ${
                  isLight
                    ? 'bg-white border-black/12 text-[#1D1D1F]'
                    : 'bg-[#28282B] border-white/12 text-white'
                }`}
              />
              <input
                type="text"
                value={customLabel}
                onChange={(e) => setCustomLabel(e.target.value)}
                placeholder="Label"
                className={`w-28 px-2.5 py-1 rounded-[8px] border text-[12px] outline-none ${
                  isLight
                    ? 'bg-white border-black/12 text-[#1D1D1F]'
                    : 'bg-[#28282B] border-white/12 text-white'
                }`}
              />
              <button
                onClick={() => resetTimer(customMin * 60)}
                className="px-2.5 py-1 rounded-[8px] bg-[#FF9F0A] text-white text-[12px] font-medium"
              >
                Set
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
