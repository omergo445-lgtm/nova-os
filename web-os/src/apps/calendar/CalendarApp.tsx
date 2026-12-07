import React, { useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  MapPin,
  PanelLeft,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { useSettingsStore } from '../../core/theme/settingsStore';

type CalendarViewMode = 'day' | 'week' | 'month' | 'year';
type CalendarGroupId = 'work' | 'personal' | 'design' | 'holidays';

interface CalendarCategory {
  id: CalendarGroupId;
  name: string;
  color: string;
}

interface CalendarEvent {
  id: string;
  title: string;
  dateKey: string; // YYYY-MM-DD
  startHour: number; // 0..23 (for week/day positioning)
  durationHours: number;
  timeLabel: string;
  allDay?: boolean;
  calendarId: CalendarGroupId;
  location?: string;
  notes?: string;
}

const CALENDAR_CATEGORIES: CalendarCategory[] = [
  { id: 'work', name: 'Work', color: '#007AFF' },
  { id: 'personal', name: 'Personal', color: '#34C759' },
  { id: 'design', name: 'Design Review', color: '#AF52DE' },
  { id: 'holidays', name: 'US Holidays', color: '#FF9500' },
];

const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const WEEKDAYS_MINI = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const MONTHS_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function addDays(base: Date, delta: number): Date {
  const copy = new Date(base.getFullYear(), base.getMonth(), base.getDate() + delta);
  return copy;
}

function formatHourLabel(hour24: number): string {
  if (hour24 === 0) return '12 AM';
  if (hour24 < 12) return `${hour24} AM`;
  if (hour24 === 12) return '12 PM';
  return `${hour24 - 12} PM`;
}

function createInitialEvents(today: Date): CalendarEvent[] {
  const y = today.getFullYear();
  const m = today.getMonth();

  return [
    {
      id: 'ev-1',
      title: 'macOS 27 Architecture Sync',
      dateKey: toDateKey(today),
      startHour: 9,
      durationHours: 1,
      timeLabel: '9:00 AM',
      calendarId: 'work',
      location: 'Apple Park • Ring Section 4',
      notes: 'Review Quartz Compositor frame pacing & Safari Privacy Report metrics.',
    },
    {
      id: 'ev-2',
      title: 'Liquid Glass HI Design Review',
      dateKey: toDateKey(today),
      startHour: 14,
      durationHours: 1.5,
      timeLabel: '2:00 PM',
      calendarId: 'design',
      location: 'Steve Jobs Theater • Studio B',
      notes: 'Walk throughClear vs Tinted glass appearances with Craig & Alan.',
    },
    {
      id: 'ev-3',
      title: 'Evening Trail Run',
      dateKey: toDateKey(today),
      startHour: 17,
      durationHours: 1,
      timeLabel: '5:30 PM',
      calendarId: 'personal',
      location: 'Rancho San Antonio Preserve',
    },
    {
      id: 'ev-4',
      title: 'WebKit Compositor Triage',
      dateKey: toDateKey(addDays(today, -1)),
      startHour: 11,
      durationHours: 1,
      timeLabel: '11:00 AM',
      calendarId: 'work',
      location: 'FaceTime Video',
    },
    {
      id: 'ev-5',
      title: 'Squircle Icon Typography Polish',
      dateKey: toDateKey(addDays(today, 1)),
      startHour: 10,
      durationHours: 1.5,
      timeLabel: '10:00 AM',
      calendarId: 'design',
      location: 'HI Design Lab',
    },
    {
      id: 'ev-6',
      title: 'Lunch at Caffè Macs',
      dateKey: toDateKey(addDays(today, 1)),
      startHour: 12,
      durationHours: 1,
      timeLabel: '12:30 PM',
      calendarId: 'personal',
      location: 'Caffè Macs Courtyard',
    },
    {
      id: 'ev-7',
      title: 'M5 Max Metal Shader Demo',
      dateKey: toDateKey(addDays(today, 2)),
      startHour: 15,
      durationHours: 1,
      timeLabel: '3:00 PM',
      calendarId: 'work',
      location: 'Silicon Lab B2',
    },
    {
      id: 'ev-8',
      title: 'Lake Tahoe Weekend Trip',
      dateKey: toDateKey(addDays(today, 4)),
      startHour: 8,
      durationHours: 2,
      timeLabel: 'All Day',
      allDay: true,
      calendarId: 'personal',
      location: 'Emerald Bay, CA',
    },
    {
      id: 'ev-9',
      title: 'First Day of Winter',
      dateKey: toDateKey(new Date(y, m, 21)),
      startHour: 8,
      durationHours: 1,
      timeLabel: 'All Day',
      allDay: true,
      calendarId: 'holidays',
      location: 'United States',
    },
    {
      id: 'ev-10',
      title: 'Holiday Break',
      dateKey: toDateKey(new Date(y, m, 25)),
      startHour: 8,
      durationHours: 1,
      timeLabel: 'All Day',
      allDay: true,
      calendarId: 'holidays',
      location: 'United States',
    },
  ];
}

export const CalendarApp: React.FC = () => {
  const theme = useSettingsStore((s) => s.theme);
  const isLight = theme === 'light';

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [cursorDate, setCursorDate] = useState<Date>(() => new Date());
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [enabledCalendars, setEnabledCalendars] = useState<Record<CalendarGroupId, boolean>>({
    work: true,
    personal: true,
    design: true,
    holidays: true,
  });
  const [events, setEvents] = useState<CalendarEvent[]>(() => createInitialEvents(new Date()));
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);

  // Quick Event Creator Popover
  const [quickCreateOpen, setQuickCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDateKey, setNewDateKey] = useState<string>(todayKey);
  const [newHour, setNewHour] = useState<number>(13);
  const [newCalendarId, setNewCalendarId] = useState<CalendarGroupId>('work');
  const [newLocation, setNewLocation] = useState('');

  const colorMap = useMemo(() => {
    const map = {} as Record<CalendarGroupId, string>;
    for (const c of CALENDAR_CATEGORIES) map[c.id] = c.color;
    return map;
  }, []);

  const visibleEvents = useMemo(
    () => events.filter((ev) => enabledCalendars[ev.calendarId]),
    [events, enabledCalendars]
  );

  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    for (const ev of visibleEvents) {
      if (!map[ev.dateKey]) map[ev.dateKey] = [];
      map[ev.dateKey].push(ev);
    }
    for (const k of Object.keys(map)) {
      map[k].sort((a, b) => (a.allDay === b.allDay ? a.startHour - b.startHour : a.allDay ? -1 : 1));
    }
    return map;
  }, [visibleEvents]);

  const selectedEvent = useMemo(
    () => events.find((e) => e.id === selectedEventId) ?? null,
    [events, selectedEventId]
  );

  const navigateStep = (dir: -1 | 1) => {
    setCursorDate((prev) => {
      if (viewMode === 'day') return addDays(prev, dir);
      if (viewMode === 'week') return addDays(prev, dir * 7);
      if (viewMode === 'year') return new Date(prev.getFullYear() + dir, prev.getMonth(), 1);
      return new Date(prev.getFullYear(), prev.getMonth() + dir, 1);
    });
  };

  const jumpToToday = () => {
    setCursorDate(new Date());
  };

  const toggleCalendarGroup = (id: CalendarGroupId) => {
    setEnabledCalendars((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const openQuickCreatorForDate = (dateKeyStr?: string) => {
    setNewDateKey(dateKeyStr ?? toDateKey(cursorDate));
    setNewTitle('');
    setNewLocation('');
    setQuickCreateOpen(true);
    setSelectedEventId(null);
  };

  const handleCreateEvent = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newTitle.trim();
    if (!clean) return;
    const created: CalendarEvent = {
      id: `ev-${Date.now()}`,
      title: clean,
      dateKey: newDateKey,
      startHour: newHour,
      durationHours: 1,
      timeLabel: `${formatHourLabel(newHour).replace(' ', ':00 ')}`,
      calendarId: newCalendarId,
      location: newLocation.trim() || undefined,
    };
    setEvents((prev) => [...prev, created]);
    setQuickCreateOpen(false);
    setNewTitle('');
    setNewLocation('');
  };

  const deleteEvent = (id: string) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    setSelectedEventId(null);
  };

  // Build 42-cell grid for Month view & Mini Month navigator
  const monthCells = useMemo(() => {
    const y = cursorDate.getFullYear();
    const m = cursorDate.getMonth();
    const firstOfMonth = new Date(y, m, 1);
    const startOffset = firstOfMonth.getDay();
    const gridStart = new Date(y, m, 1 - startOffset);

    return Array.from({ length: 42 }, (_, idx) => {
      const cellDate = addDays(gridStart, idx);
      return {
        date: cellDate,
        key: toDateKey(cellDate),
        inCurrentMonth: cellDate.getMonth() === m,
        isWeekend: cellDate.getDay() === 0 || cellDate.getDay() === 6,
      };
    });
  }, [cursorDate]);

  // Build 7-day array for Week view
  const weekDays = useMemo(() => {
    const dow = cursorDate.getDay();
    const sunday = addDays(cursorDate, -dow);
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(sunday, i);
      return { date: d, key: toDateKey(d) };
    });
  }, [cursorDate]);

  const hoursRange = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 8), []); // 8 AM .. 7 PM

  return (
    <div
      onClick={() => setSelectedEventId(null)}
      className={`h-full w-full flex overflow-hidden text-[13px] relative ${
        isLight ? 'bg-[#FFFFFF] text-[#1C1C1E]' : 'bg-[#17181C] text-[#F5F5F7]'
      }`}
    >
      {/* Left Collapsible Calendar Groups + Mini Month Sidebar */}
      {sidebarOpen && (
        <aside
          className={`w-[214px] m-2 mr-0 rounded-[12px] border p-3 flex flex-col justify-between shrink-0 backdrop-blur-2xl ${
            isLight
              ? 'bg-[#F3F4F8]/92 border-black/[0.08]'
              : 'bg-[#212228]/90 border-white/[0.10]'
          }`}
        >
          {/* iCloud Calendar Groups */}
          <div className="space-y-2">
            <div className="px-1 text-[11px] font-semibold uppercase tracking-wider opacity-45">
              iCloud
            </div>
            <div className="space-y-1">
              {CALENDAR_CATEGORIES.map((cat) => {
                const checked = enabledCalendars[cat.id];
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => toggleCalendarGroup(cat.id)}
                    className="w-full px-2 py-1.5 rounded-[8px] hover:bg-current/[0.06] flex items-center gap-2.5 text-[12.5px] text-left transition"
                  >
                    <span
                      className="w-4 h-4 rounded-[5px] flex items-center justify-center shrink-0 transition"
                      style={{
                        backgroundColor: checked ? cat.color : 'transparent',
                        border: `1.5px solid ${cat.color}`,
                      }}
                    >
                      {checked && <Check size={11} strokeWidth={3} className="text-white" />}
                    </span>
                    <span className="truncate font-medium">{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mini Month Navigator */}
          <div className="pt-3 border-t border-current/[0.08]">
            <div className="flex items-center justify-between px-1 mb-2">
              <span className="text-[12px] font-semibold">
                {MONTHS_FULL[cursorDate.getMonth()]} {cursorDate.getFullYear()}
              </span>
              <div className="flex items-center gap-0.5">
                <button
                  type="button"
                  onClick={() =>
                    setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() - 1, 1))
                  }
                  className="p-1 rounded hover:bg-current/10 opacity-70 hover:opacity-100"
                >
                  <ChevronLeft size={12} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCursorDate(new Date(cursorDate.getFullYear(), cursorDate.getMonth() + 1, 1))
                  }
                  className="p-1 rounded hover:bg-current/10 opacity-70 hover:opacity-100"
                >
                  <ChevronRight size={12} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 text-center text-[10px] font-semibold opacity-45 mb-1">
              {WEEKDAYS_MINI.map((d, idx) => (
                <span key={idx}>{d}</span>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-0.5 text-center text-[11px] tabular-nums">
              {monthCells.map((cell) => {
                const isToday = cell.key === todayKey;
                const isSelected = cell.key === toDateKey(cursorDate);
                const hasEvents = (eventsByDate[cell.key]?.length ?? 0) > 0;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => setCursorDate(cell.date)}
                    className={`h-6 w-6 mx-auto rounded-full flex flex-col items-center justify-center relative transition ${
                      isToday
                        ? 'bg-[#FF3B30] text-white font-semibold'
                        : isSelected
                          ? 'bg-[#007AFF]/20 text-[#007AFF] font-semibold'
                          : cell.inCurrentMonth
                            ? 'hover:bg-current/10'
                            : 'opacity-30'
                    }`}
                  >
                    <span className="leading-none">{cell.date.getDate()}</span>
                    {hasEvents && !isToday && (
                      <span className="w-1 h-1 rounded-full bg-current opacity-45 absolute bottom-0.5" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </aside>
      )}

      {/* Main Calendar Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Unified Calendar Toolbar */}
        <header
          className={`h-[44px] px-3.5 border-b flex items-center justify-between shrink-0 backdrop-blur-xl z-20 ${
            isLight
              ? 'bg-white/85 border-black/[0.08]'
              : 'bg-[#1D1E24]/85 border-white/[0.08]'
          }`}
        >
          {/* Left: Sidebar Toggle + Quick Event Creator */}
          <div className="flex items-center gap-1 relative">
            <button
              type="button"
              onClick={() => setSidebarOpen((v) => !v)}
              title="Toggle Calendars Sidebar"
              className={`p-1.5 rounded-[7px] transition ${
                sidebarOpen
                  ? 'bg-[#007AFF]/15 text-[#007AFF]'
                  : 'opacity-75 hover:opacity-100 hover:bg-current/8'
              }`}
            >
              <PanelLeft size={15} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                openQuickCreatorForDate();
              }}
              title="Create Quick Event"
              className="p-1.5 rounded-[7px] opacity-80 hover:opacity-100 hover:bg-current/8 transition"
            >
              <Plus size={16} />
            </button>

            {/* Quick Event Creator Popover */}
            {quickCreateOpen && (
              <form
                onClick={(e) => e.stopPropagation()}
                onSubmit={handleCreateEvent}
                className={`absolute left-8 top-10 w-76 rounded-[13px] border p-3.5 shadow-2xl backdrop-blur-2xl z-50 space-y-2.5 text-[12.5px] ${
                  isLight
                    ? 'bg-white/96 border-black/12 text-[#1C1C1E]'
                    : 'bg-[#262730]/96 border-white/15 text-[#F5F5F7]'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[12px]">New Event</span>
                  <button
                    type="button"
                    onClick={() => setQuickCreateOpen(false)}
                    className="opacity-55 hover:opacity-100"
                  >
                    <X size={13} />
                  </button>
                </div>

                <input
                  type="text"
                  autoFocus
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="New Event Title (e.g. Design Sync)"
                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-current/15 bg-transparent outline-none focus:border-[#007AFF]"
                />

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="date"
                    value={newDateKey}
                    onChange={(e) => setNewDateKey(e.target.value)}
                    className="px-2 py-1.5 rounded-[8px] border border-current/15 bg-transparent outline-none text-[11.5px]"
                  />
                  <select
                    value={newHour}
                    onChange={(e) => setNewHour(Number(e.target.value))}
                    className={`px-2 py-1.5 rounded-[8px] border border-current/15 outline-none text-[11.5px] ${
                      isLight ? 'bg-white' : 'bg-[#262730]'
                    }`}
                  >
                    {hoursRange.map((h) => (
                      <option key={h} value={h}>
                        {formatHourLabel(h)}
                      </option>
                    ))}
                  </select>
                </div>

                <input
                  type="text"
                  value={newLocation}
                  onChange={(e) => setNewLocation(e.target.value)}
                  placeholder="Add Location (optional)"
                  className="w-full px-2.5 py-1.5 rounded-[8px] border border-current/15 bg-transparent outline-none text-[12px]"
                />

                <div className="flex items-center justify-between pt-1">
                  <div className="flex items-center gap-1.5">
                    {CALENDAR_CATEGORIES.map((cat) => (
                      <button
                        key={cat.id}
                        type="button"
                        title={cat.name}
                        onClick={() => setNewCalendarId(cat.id)}
                        className={`w-4 h-4 rounded-full transition ${
                          newCalendarId === cat.id ? 'ring-2 ring-offset-1 ring-current scale-110' : 'opacity-60'
                        }`}
                        style={{ backgroundColor: cat.color }}
                      />
                    ))}
                  </div>
                  <button
                    type="submit"
                    className="px-3 py-1 rounded-[7px] bg-[#007AFF] text-white text-[12px] font-medium"
                  >
                    Add Event
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Center: Segmented Day | Week | Month | Year Switcher */}
          <div
            className={`p-0.5 rounded-[8px] flex items-center text-[12px] ${
              isLight ? 'bg-black/[0.06]' : 'bg-white/[0.08]'
            }`}
          >
            {(['day', 'week', 'month', 'year'] as CalendarViewMode[]).map((mode) => {
              const active = viewMode === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setViewMode(mode)}
                  className={`px-3 py-1 rounded-[6px] capitalize font-medium transition ${
                    active
                      ? isLight
                        ? 'bg-white shadow-xs text-[#1C1C1E]'
                        : 'bg-white/18 shadow-xs text-white'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                >
                  {mode}
                </button>
              );
            })}
          </div>

          {/* Right: < Today > Navigation */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => navigateStep(-1)}
              className="px-1.5 py-1 rounded-[7px] border border-current/12 hover:bg-current/6 transition"
              title="Previous"
            >
              <ChevronLeft size={14} />
            </button>
            <button
              type="button"
              onClick={jumpToToday}
              className="px-2.5 py-1 rounded-[7px] border border-current/12 hover:bg-current/6 text-[12px] font-medium transition"
            >
              Today
            </button>
            <button
              type="button"
              onClick={() => navigateStep(1)}
              className="px-1.5 py-1 rounded-[7px] border border-current/12 hover:bg-current/6 transition"
              title="Next"
            >
              <ChevronRight size={14} />
            </button>
          </div>
        </header>

        {/* Subheader Title Banner (Apple Calendar signature bold Month + light Year) */}
        <div className="px-5 py-2.5 flex items-baseline justify-between shrink-0">
          <div className="text-[22px] tracking-tight">
            <span className="font-bold">{MONTHS_FULL[cursorDate.getMonth()]}</span>{' '}
            <span className="font-light opacity-80">{cursorDate.getFullYear()}</span>
          </div>
          {viewMode === 'day' && (
            <span className="text-[13px] opacity-60 font-medium">
              {WEEKDAYS_SHORT[cursorDate.getDay()]}, {MONTHS_FULL[cursorDate.getMonth()]}{' '}
              {cursorDate.getDate()}
            </span>
          )}
        </div>

        {/* VIEW 1: MONTH GRID */}
        {viewMode === 'month' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Weekday Headers */}
            <div className="grid grid-cols-7 border-b border-current/[0.08] px-1 pb-1.5 text-right text-[11.5px] font-medium opacity-55">
              {WEEKDAYS_SHORT.map((d) => (
                <div key={d} className="px-2.5">
                  {d}
                </div>
              ))}
            </div>

            {/* 6x7 Month Cells */}
            <div className="flex-1 grid grid-cols-7 grid-rows-6 min-h-0">
              {monthCells.map((cell) => {
                const isToday = cell.key === todayKey;
                const cellEvents = eventsByDate[cell.key] ?? [];
                return (
                  <div
                    key={cell.key}
                    onDoubleClick={() => openQuickCreatorForDate(cell.key)}
                    className={`border-b border-r border-current/[0.07] p-1.5 flex flex-col min-h-0 overflow-hidden transition ${
                      cell.isWeekend
                        ? isLight
                          ? 'bg-black/[0.018]'
                          : 'bg-white/[0.018]'
                        : ''
                    } ${!cell.inCurrentMonth ? 'opacity-40' : ''}`}
                  >
                    <div className="flex justify-end mb-1">
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center text-[12px] tabular-nums ${
                          isToday
                            ? 'bg-[#FF3B30] text-white font-semibold shadow-xs'
                            : 'font-medium opacity-85'
                        }`}
                      >
                        {cell.date.getDate()}
                      </span>
                    </div>

                    <div className="flex-1 space-y-0.5 overflow-y-auto">
                      {cellEvents.slice(0, 3).map((ev) => {
                        const color = colorMap[ev.calendarId];
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEventId(ev.id);
                            }}
                            className="w-full px-1.5 py-0.5 rounded-[5px] text-[10.5px] flex items-center justify-between gap-1 truncate text-left font-medium transition hover:brightness-95"
                            style={{
                              backgroundColor: ev.allDay ? color : `${color}22`,
                              color: ev.allDay ? '#FFFFFF' : isLight ? '#1C1C1E' : '#F5F5F7',
                              borderLeft: ev.allDay ? undefined : `2.5px solid ${color}`,
                            }}
                          >
                            <span className="truncate">{ev.title}</span>
                            {!ev.allDay && (
                              <span className="text-[9.5px] opacity-60 shrink-0">{ev.timeLabel}</span>
                            )}
                          </button>
                        );
                      })}
                      {cellEvents.length > 3 && (
                        <div className="text-[10px] opacity-55 pl-1 font-medium">
                          +{cellEvents.length - 3} more
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 2: WEEK GRID */}
        {viewMode === 'week' && (
          <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
            {/* Week Column Headers */}
            <div className="grid grid-cols-[56px_repeat(7,1fr)] border-y border-current/[0.08] shrink-0">
              <div className="text-[10px] opacity-45 flex items-center justify-center">all-day</div>
              {weekDays.map((wd) => {
                const isToday = wd.key === todayKey;
                const allDayList = (eventsByDate[wd.key] ?? []).filter((e) => e.allDay);
                return (
                  <div
                    key={wd.key}
                    className="py-2 px-1.5 border-l border-current/[0.07] flex flex-col items-center gap-1"
                  >
                    <div className="flex items-center gap-1.5 text-[12px]">
                      <span className={isToday ? 'text-[#FF3B30] font-semibold' : 'opacity-65'}>
                        {WEEKDAYS_SHORT[wd.date.getDay()]}
                      </span>
                      <span
                        className={`w-6 h-6 rounded-full flex items-center justify-center tabular-nums ${
                          isToday ? 'bg-[#FF3B30] text-white font-semibold' : 'font-semibold'
                        }`}
                      >
                        {wd.date.getDate()}
                      </span>
                    </div>
                    {allDayList.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEventId(ev.id);
                        }}
                        className="w-full px-1.5 py-0.5 rounded text-[10px] text-white font-medium truncate text-left"
                        style={{ backgroundColor: colorMap[ev.calendarId] }}
                      >
                        {ev.title}
                      </button>
                    ))}
                  </div>
                );
              })}
            </div>

            {/* Hourly Time Grid */}
            <div className="flex-1 overflow-y-auto relative">
              <div className="grid grid-cols-[56px_repeat(7,1fr)]">
                {/* Left Hour Labels */}
                <div>
                  {hoursRange.map((h) => (
                    <div
                      key={h}
                      className="h-12 pr-2 text-right text-[10.5px] opacity-45 tabular-nums -mt-1.5"
                    >
                      {formatHourLabel(h)}
                    </div>
                  ))}
                </div>

                {/* 7 Day Columns */}
                {weekDays.map((wd) => {
                  const dayTimedEvents = (eventsByDate[wd.key] ?? []).filter((e) => !e.allDay);
                  const isToday = wd.key === todayKey;
                  return (
                    <div
                      key={wd.key}
                      onDoubleClick={() => openQuickCreatorForDate(wd.key)}
                      className="relative border-l border-current/[0.07]"
                    >
                      {hoursRange.map((h) => (
                        <div key={h} className="h-12 border-b border-current/[0.06]" />
                      ))}

                      {/* Signature Red Current Time Line */}
                      {isToday && (
                        <div
                          className="absolute inset-x-0 z-10 flex items-center pointer-events-none"
                          style={{ top: `${2.4 * 48}px` }}
                        >
                          <span className="w-2 h-2 rounded-full bg-[#FF3B30] -ml-1" />
                          <span className="flex-1 h-[1.5px] bg-[#FF3B30]" />
                        </div>
                      )}

                      {dayTimedEvents.map((ev) => {
                        const color = colorMap[ev.calendarId];
                        const topPx = Math.max(0, (ev.startHour - 8) * 48 + 2);
                        const heightPx = Math.max(36, ev.durationHours * 48 - 4);
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEventId(ev.id);
                            }}
                            style={{
                              top: topPx,
                              height: heightPx,
                              backgroundColor: `${color}28`,
                              borderLeft: `3px solid ${color}`,
                            }}
                            className="absolute inset-x-1 rounded-[6px] px-1.5 py-1 text-left overflow-hidden hover:brightness-95 transition"
                          >
                            <div className="text-[11px] font-semibold leading-tight truncate">
                              {ev.title}
                            </div>
                            <div className="text-[10px] opacity-70">{ev.timeLabel}</div>
                          </button>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* VIEW 3: DAY SCHEDULE */}
        {viewMode === 'day' && (
          <div className="flex-1 flex min-h-0 border-t border-current/[0.08] overflow-hidden">
            <div className="flex-1 overflow-y-auto p-4 space-y-1">
              {hoursRange.map((h) => {
                const matching = (eventsByDate[toDateKey(cursorDate)] ?? []).filter(
                  (e) => !e.allDay && Math.floor(e.startHour) === h
                );
                return (
                  <div key={h} className="flex items-start gap-3 min-h-[46px] border-b border-current/[0.06] py-1.5">
                    <span className="w-14 text-right text-[11px] opacity-45 tabular-nums pt-0.5">
                      {formatHourLabel(h)}
                    </span>
                    <div className="flex-1 space-y-1.5">
                      {matching.map((ev) => {
                        const color = colorMap[ev.calendarId];
                        return (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedEventId(ev.id);
                            }}
                            style={{
                              backgroundColor: `${color}22`,
                              borderLeft: `3px solid ${color}`,
                            }}
                            className="w-full p-2.5 rounded-[8px] text-left"
                          >
                            <div className="font-semibold text-[13px]">{ev.title}</div>
                            <div className="text-[11.5px] opacity-70">
                              {ev.timeLabel} {ev.location ? `• ${ev.location}` : ''}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 4: YEAR OVERVIEW */}
        {viewMode === 'year' && (
          <div className="flex-1 overflow-y-auto p-5 grid grid-cols-3 sm:grid-cols-4 gap-5 border-t border-current/[0.08]">
            {MONTHS_FULL.map((mName, mIndex) => {
              const first = new Date(cursorDate.getFullYear(), mIndex, 1);
              const daysInMonth = new Date(cursorDate.getFullYear(), mIndex + 1, 0).getDate();
              const pad = first.getDay();
              return (
                <button
                  key={mName}
                  type="button"
                  onClick={() => {
                    setCursorDate(new Date(cursorDate.getFullYear(), mIndex, 1));
                    setViewMode('month');
                  }}
                  className="p-3 rounded-[12px] hover:bg-current/[0.05] text-left transition"
                >
                  <div className="text-[13px] font-semibold text-[#FF3B30] mb-2">{mName}</div>
                  <div className="grid grid-cols-7 gap-y-1 text-[10px] text-center tabular-nums">
                    {Array.from({ length: pad }, (_, idx) => (
                      <span key={`p-${idx}`} />
                    ))}
                    {Array.from({ length: daysInMonth }, (_, dIdx) => {
                      const dNum = dIdx + 1;
                      const key = toDateKey(new Date(cursorDate.getFullYear(), mIndex, dNum));
                      const isToday = key === todayKey;
                      return (
                        <span
                          key={dNum}
                          className={`w-5 h-5 mx-auto rounded-full flex items-center justify-center ${
                            isToday ? 'bg-[#FF3B30] text-white font-bold' : 'opacity-80'
                          }`}
                        >
                          {dNum}
                        </span>
                      );
                    })}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Selected Event Inspector Popover */}
      {selectedEvent && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute right-6 bottom-6 w-80 rounded-[14px] border p-4 shadow-2xl backdrop-blur-2xl z-40 space-y-3 ${
            isLight
              ? 'bg-white/95 border-black/12 text-[#1C1C1E]'
              : 'bg-[#25262E]/95 border-white/15 text-[#F5F5F7]'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-3 h-3 rounded-full shrink-0"
                style={{ backgroundColor: colorMap[selectedEvent.calendarId] }}
              />
              <h3 className="font-semibold text-[14px] leading-snug">{selectedEvent.title}</h3>
            </div>
            <button
              type="button"
              onClick={() => setSelectedEventId(null)}
              className="opacity-50 hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>

          <div className="space-y-1.5 text-[12px] opacity-80">
            <div className="flex items-center gap-2">
              <Clock size={13} className="opacity-60" />
              <span>
                {selectedEvent.dateKey} • {selectedEvent.timeLabel}
              </span>
            </div>
            {selectedEvent.location && (
              <div className="flex items-center gap-2">
                <MapPin size={13} className="opacity-60" />
                <span>{selectedEvent.location}</span>
              </div>
            )}
            {selectedEvent.notes && (
              <p className="pt-1.5 text-[11.5px] opacity-75 leading-relaxed border-t border-current/10">
                {selectedEvent.notes}
              </p>
            )}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => deleteEvent(selectedEvent.id)}
              className="px-2.5 py-1 rounded-[7px] text-[11.5px] font-medium text-[#FF3B30] hover:bg-[#FF3B30]/12 flex items-center gap-1 transition"
            >
              <Trash2 size={12} /> Delete Event
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
