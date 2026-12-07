import React, { useEffect, useMemo, useState } from 'react';
import { Cpu, Info, OctagonX, Search, X } from 'lucide-react';
import { useWmStore, APP_TITLES } from '../../core/wm/wmStore';
import type { AppId } from '../../core/wm/types';
import { useVfsStore } from '../../core/vfs/vfsStore';
import { AppIcon } from '../../shell/AppIcon';

type MonitorTab = 'cpu' | 'memory' | 'energy' | 'disk' | 'network';
type SortKey = 'name' | 'cpu' | 'time' | 'threads' | 'wakeups' | 'mem' | 'pid' | 'user';

interface ProcessRow {
  key: string;
  pid: number;
  name: string;
  user: string;
  cpuPct: number;
  cpuTimeSec: number;
  threads: number;
  wakeups: number;
  memMb: number;
  compressedMb: number;
  energyImpact: number;
  bytesWrittenKb: number;
  bytesReadKb: number;
  netSentKb: number;
  netRcvdKb: number;
  appId?: AppId;
  frameId?: string;
  isSystemDaemon?: boolean;
}

const SYSTEM_DAEMONS: Array<Omit<ProcessRow, 'key'>> = [
  {
    pid: 118,
    name: 'WindowServer',
    user: '_windowserver',
    cpuPct: 5.8,
    cpuTimeSec: 1694.92,
    threads: 26,
    wakeups: 48,
    memMb: 442.6,
    compressedMb: 0,
    energyImpact: 4.9,
    bytesWrittenKb: 1420,
    bytesReadKb: 8940,
    netSentKb: 0,
    netRcvdKb: 0,
    isSystemDaemon: true,
  },
  {
    pid: 0,
    name: 'kernel_task',
    user: 'root',
    cpuPct: 3.9,
    cpuTimeSec: 2892.4,
    threads: 318,
    wakeups: 92,
    memMb: 1248.0,
    compressedMb: 0,
    energyImpact: 0.0,
    bytesWrittenKb: 42800,
    bytesReadKb: 118400,
    netSentKb: 128,
    netRcvdKb: 312,
    isSystemDaemon: true,
  },
  {
    pid: 312,
    name: 'Finder',
    user: 'nova',
    cpuPct: 1.4,
    cpuTimeSec: 189.15,
    threads: 11,
    wakeups: 8,
    memMb: 174.2,
    compressedMb: 12.4,
    energyImpact: 1.1,
    bytesWrittenKb: 640,
    bytesReadKb: 5120,
    netSentKb: 14,
    netRcvdKb: 42,
    appId: 'files',
    isSystemDaemon: true,
  },
  {
    pid: 318,
    name: 'Dock',
    user: 'nova',
    cpuPct: 0.8,
    cpuTimeSec: 102.6,
    threads: 9,
    wakeups: 5,
    memMb: 118.5,
    compressedMb: 0,
    energyImpact: 0.6,
    bytesWrittenKb: 120,
    bytesReadKb: 980,
    netSentKb: 0,
    netRcvdKb: 0,
    isSystemDaemon: true,
  },
  {
    pid: 344,
    name: 'Spotlight',
    user: 'nova',
    cpuPct: 0.6,
    cpuTimeSec: 54.21,
    threads: 8,
    wakeups: 3,
    memMb: 156.8,
    compressedMb: 18.0,
    energyImpact: 0.4,
    bytesWrittenKb: 890,
    bytesReadKb: 6420,
    netSentKb: 22,
    netRcvdKb: 96,
    isSystemDaemon: true,
  },
  {
    pid: 356,
    name: 'ControlCenter',
    user: 'nova',
    cpuPct: 0.4,
    cpuTimeSec: 38.14,
    threads: 7,
    wakeups: 2,
    memMb: 94.1,
    compressedMb: 0,
    energyImpact: 0.3,
    bytesWrittenKb: 80,
    bytesReadKb: 540,
    netSentKb: 4,
    netRcvdKb: 12,
    isSystemDaemon: true,
  },
  {
    pid: 204,
    name: 'mds_stores',
    user: 'root',
    cpuPct: 0.5,
    cpuTimeSec: 71.08,
    threads: 6,
    wakeups: 4,
    memMb: 210.4,
    compressedMb: 24.2,
    energyImpact: 0.4,
    bytesWrittenKb: 3120,
    bytesReadKb: 14200,
    netSentKb: 0,
    netRcvdKb: 0,
    isSystemDaemon: true,
  },
  {
    pid: 182,
    name: 'coreaudiod',
    user: '_coreaudiod',
    cpuPct: 0.3,
    cpuTimeSec: 44.8,
    threads: 10,
    wakeups: 12,
    memMb: 48.2,
    compressedMb: 0,
    energyImpact: 0.2,
    bytesWrittenKb: 12,
    bytesReadKb: 180,
    netSentKb: 0,
    netRcvdKb: 0,
    isSystemDaemon: true,
  },
  {
    pid: 1,
    name: 'launchd',
    user: 'root',
    cpuPct: 0.1,
    cpuTimeSec: 26.05,
    threads: 5,
    wakeups: 1,
    memMb: 34.8,
    compressedMb: 0,
    energyImpact: 0.1,
    bytesWrittenKb: 96,
    bytesReadKb: 420,
    netSentKb: 0,
    netRcvdKb: 0,
    isSystemDaemon: true,
  },
];

function formatCpuTime(sec: number): string {
  const mins = Math.floor(sec / 60);
  const rem = (sec % 60).toFixed(2).padStart(5, '0');
  return `${mins}:${rem}`;
}

function formatMem(mb: number): string {
  if (mb >= 1024) return `${(mb / 1024).toFixed(2)} GB`;
  return `${mb.toFixed(1)} MB`;
}

function formatKb(kb: number): string {
  if (kb === 0) return '0 bytes';
  if (kb >= 1024 * 1024) return `${(kb / (1024 * 1024)).toFixed(2)} GB`;
  if (kb >= 1024) return `${(kb / 1024).toFixed(1)} MB`;
  return `${kb} KB`;
}

function LiveTelemetryWaveform({
  samples,
  strokeColor,
  fillTopColor,
  secondarySamples,
  secondaryColor,
}: {
  samples: number[];
  strokeColor: string;
  fillTopColor: string;
  secondarySamples?: number[];
  secondaryColor?: string;
}) {
  const uid = React.useId();
  const w = 180;
  const h = 48;
  const step = w / Math.max(1, samples.length - 1);

  const toPath = (vals: number[]) =>
    vals
      .map((v, i) => {
        const x = (i * step).toFixed(1);
        const y = (h - Math.max(2, Math.min(h - 2, (v / 100) * (h - 4)))).toFixed(1);
        return `${i === 0 ? 'M' : 'L'}${x},${y}`;
      })
      .join(' ');

  const lineD = toPath(samples);
  const areaD = `${lineD} L${w},${h} L0,${h} Z`;

  return (
    <div className="h-[52px] w-full rounded-[5px] bg-[#141418] border border-[var(--nova-border-subtle)] overflow-hidden relative">
      {/* Subtle macOS graph grid lines */}
      <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id={`grad-${uid}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={fillTopColor} stopOpacity="0.62" />
            <stop offset="100%" stopColor={fillTopColor} stopOpacity="0.08" />
          </linearGradient>
        </defs>
        <line x1="0" y1={h * 0.33} x2={w} y2={h * 0.33} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        <line x1="0" y1={h * 0.66} x2={w} y2={h * 0.66} stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
        <path d={areaD} fill={`url(#grad-${uid})`} />
        <path d={lineD} fill="none" stroke={strokeColor} strokeWidth="1.5" />
        {secondarySamples && secondaryColor && (
          <path d={toPath(secondarySamples)} fill="none" stroke={secondaryColor} strokeWidth="1.2" />
        )}
      </svg>
    </div>
  );
}

export const SystemMonitor: React.FC = () => {
  const frames = useWmStore((s) => s.frames);
  const focusFrame = useWmStore((s) => s.focusFrame);
  const closeFrame = useWmStore((s) => s.closeFrame);
  const vfsNodes = useVfsStore((s) => s.nodes);

  const [tab, setTab] = useState<MonitorTab>('cpu');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('cpu');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [inspectOpen, setInspectOpen] = useState(false);
  const [quitConfirmOpen, setQuitConfirmOpen] = useState(false);
  const [tick, setTick] = useState(0);

  const [cpuUserHist, setCpuUserHist] = useState<number[]>(() =>
    Array.from({ length: 30 }, (_, i) => 12 + ((i * 5) % 16))
  );
  const [cpuSysHist, setCpuSysHist] = useState<number[]>(() =>
    Array.from({ length: 30 }, (_, i) => 5 + ((i * 3) % 8))
  );
  const [memPressureHist, setMemPressureHist] = useState<number[]>(() =>
    Array.from({ length: 30 }, (_, i) => 22 + ((i * 2) % 7))
  );

  useEffect(() => {
    const id = window.setInterval(() => {
      setTick((t) => t + 1);
      const nextSys = Number((3.6 + frames.length * 0.45 + Math.random() * 2.1).toFixed(2));
      const nextUser = Number((6.4 + frames.length * 1.65 + Math.random() * 4.8).toFixed(2));
      setCpuSysHist((prev) => [...prev.slice(1), Math.min(45, nextSys * 2)]);
      setCpuUserHist((prev) => [...prev.slice(1), Math.min(92, (nextSys + nextUser) * 2.1)]);
      setMemPressureHist((prev) => [
        ...prev.slice(1),
        Math.min(58, Math.max(18, 22 + frames.length * 2.4 + (Math.random() * 4 - 2))),
      ]);
    }, 1500);
    return () => window.clearInterval(id);
  }, [frames.length]);

  const allProcesses: ProcessRow[] = useMemo(() => {
    const jitter = (seed: number) => (((tick + seed) % 5) - 2) * 0.15;

    const windowProcesses: ProcessRow[] = frames.map((f, idx) => {
      const activeTab = f.tabs.find((t) => t.id === f.activeTabId) ?? f.tabs[0];
      const baseName = APP_TITLES[activeTab.appId] ?? activeTab.title;
      const suffix = f.tabs.length > 1 ? ` (${f.tabs.length} tabs)` : '';
      const cpu = Math.max(0.2, Number((2.4 + idx * 1.1 + jitter(idx)).toFixed(1)));
      return {
        key: `win-${f.id}`,
        pid: 1420 + idx * 41,
        name: `${baseName}${suffix}`,
        user: 'nova',
        cpuPct: cpu,
        cpuTimeSec: 18.4 + idx * 14.2 + tick * 0.4,
        threads: 10 + f.tabs.length * 3,
        wakeups: 4 + idx * 3,
        memMb: 142.0 + f.tabs.length * 54.5 + idx * 18.2,
        compressedMb: idx % 2 === 0 ? 0 : 14.6,
        energyImpact: Number((cpu * 0.85).toFixed(1)),
        bytesWrittenKb: 240 + idx * 190,
        bytesReadKb: 3200 + idx * 840,
        netSentKb: activeTab.appId === 'safari' || activeTab.appId === 'mail' ? 840 : 18,
        netRcvdKb: activeTab.appId === 'safari' || activeTab.appId === 'mail' ? 4620 : 64,
        appId: activeTab.appId,
        frameId: f.id,
      };
    });

    const daemonRows: ProcessRow[] = SYSTEM_DAEMONS.map((d, idx) => ({
      ...d,
      key: `sys-${d.pid}`,
      cpuPct: Math.max(0.1, Number((d.cpuPct + jitter(idx + 3)).toFixed(1))),
      cpuTimeSec: d.cpuTimeSec + tick * (d.cpuPct * 0.05),
    }));

    return [...windowProcesses, ...daemonRows];
  }, [frames, tick]);

  const sortedProcesses = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? allProcesses.filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.user.toLowerCase().includes(q) ||
            String(p.pid).includes(q)
        )
      : allProcesses;

    return [...filtered].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortKey === 'cpu') cmp = a.cpuPct - b.cpuPct;
      else if (sortKey === 'time') cmp = a.cpuTimeSec - b.cpuTimeSec;
      else if (sortKey === 'threads') cmp = a.threads - b.threads;
      else if (sortKey === 'wakeups') cmp = a.wakeups - b.wakeups;
      else if (sortKey === 'mem') cmp = a.memMb - b.memMb;
      else if (sortKey === 'pid') cmp = a.pid - b.pid;
      else if (sortKey === 'user') cmp = a.user.localeCompare(b.user);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [allProcesses, search, sortKey, sortDir]);

  const selectedProc = useMemo(
    () => sortedProcesses.find((p) => p.key === selectedKey) ?? null,
    [sortedProcesses, selectedKey]
  );

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir(key === 'name' || key === 'user' ? 'asc' : 'desc');
    }
  };

  const sysCpuPct = Number((4.12 + frames.length * 0.35).toFixed(2));
  const userCpuPct = Number((7.85 + frames.length * 1.42).toFixed(2));
  const idleCpuPct = Number(Math.max(12, 100 - sysCpuPct - userCpuPct).toFixed(2));
  const usedRamGb = Number((16.8 + frames.length * 0.42).toFixed(2));
  const activeVfsCount = vfsNodes.filter((n) => !n.trashed).length;

  return (
    <div className="relative h-full w-full flex flex-col text-[12px] select-none overflow-hidden">
      {/* Top macOS Activity Monitor Unified Toolbar */}
      <header className="h-[46px] px-3 flex items-center justify-between gap-2 border-b border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)]/30 shrink-0">
        {/* Stop (⊗) & Inspect (ⓘ) Actions */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={!selectedProc?.frameId}
            onClick={() => setQuitConfirmOpen(true)}
            title={
              selectedProc?.frameId
                ? `Stop "${selectedProc.name}"`
                : 'Select an open application window process to Stop'
            }
            className="h-7 w-7 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] flex items-center justify-center enabled:hover:bg-[var(--nova-item-active)] disabled:opacity-35 transition"
          >
            <OctagonX size={14.5} />
          </button>
          <button
            type="button"
            disabled={!selectedProc}
            onClick={() => setInspectOpen(true)}
            title="Inspect selected process (⌘I)"
            className="h-7 w-7 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] flex items-center justify-center enabled:hover:bg-[var(--nova-item-active)] disabled:opacity-35 transition"
          >
            <Info size={14.5} />
          </button>
        </div>

        {/* Segmented Category Tabs: CPU | Memory | Energy | Disk | Network */}
        <div className="inline-flex items-center p-[2px] rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)]">
          {(
            [
              { id: 'cpu', label: 'CPU', defaultSort: 'cpu' as SortKey },
              { id: 'memory', label: 'Memory', defaultSort: 'mem' as SortKey },
              { id: 'energy', label: 'Energy', defaultSort: 'cpu' as SortKey },
              { id: 'disk', label: 'Disk', defaultSort: 'time' as SortKey },
              { id: 'network', label: 'Network', defaultSort: 'pid' as SortKey },
            ] as const
          ).map((t) => {
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTab(t.id);
                  setSortKey(t.defaultSort);
                  setSortDir('desc');
                }}
                className={`px-3 py-1 rounded-[6px] text-[12px] font-medium transition ${
                  active
                    ? 'bg-[var(--nova-item-active)] text-[var(--nova-ink-primary)] shadow-sm'
                    : 'text-[var(--nova-ink-muted)] hover:text-[var(--nova-ink-primary)]'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {/* Search Filter */}
        <div className="relative w-44">
          <Search
            size={13}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--nova-ink-muted)] pointer-events-none"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search"
            className="nova-input w-full h-7 pl-7 pr-6 text-[12px] rounded-[7px]"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-[var(--nova-item-hover)]"
            >
              <X size={11} />
            </button>
          )}
        </div>
      </header>

      {/* Dense Tabular macOS Process Table */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {tab === 'memory' ? (
          <>
            <div className="sticky top-0 z-10 h-[26px] px-3 grid grid-cols-[minmax(180px,1fr)_92px_92px_68px_68px_88px] items-center border-b border-[var(--nova-border-subtle)] bg-[rgb(var(--nova-surface-rgb))]/95 backdrop-blur-md text-[11px] font-medium text-[var(--nova-ink-muted)]">
              <button type="button" onClick={() => toggleSort('name')} className="text-left">
                Process Name {sortKey === 'name' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
              <button type="button" onClick={() => toggleSort('mem')} className="text-right pr-2">
                Memory {sortKey === 'mem' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
              <span className="text-right pr-2">Compressed</span>
              <button type="button" onClick={() => toggleSort('threads')} className="text-right pr-2">
                Threads
              </button>
              <button type="button" onClick={() => toggleSort('pid')} className="text-right pr-2">
                PID {sortKey === 'pid' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
              <button type="button" onClick={() => toggleSort('user')} className="text-left pl-2">
                User
              </button>
            </div>
            {sortedProcesses.map((p, idx) => {
              const selected = selectedKey === p.key;
              return (
                <div
                  key={p.key}
                  onClick={() => setSelectedKey(p.key)}
                  onDoubleClick={() => {
                    if (p.frameId) focusFrame(p.frameId);
                    else setInspectOpen(true);
                  }}
                  className={`h-[25px] px-3 grid grid-cols-[minmax(180px,1fr)_92px_92px_68px_68px_88px] items-center text-[12px] nova-tabular cursor-default ${
                    selected
                      ? 'bg-[#007AFF] text-white'
                      : idx % 2 === 1
                        ? 'bg-[var(--nova-item-hover)]/45 hover:bg-[var(--nova-item-hover)]'
                        : 'hover:bg-[var(--nova-item-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    {p.appId ? (
                      <AppIcon appId={p.appId} size={15} />
                    ) : (
                      <Cpu size={13.5} className={selected ? 'text-white' : 'text-slate-400 shrink-0'} />
                    )}
                    <span className="truncate">{p.name}</span>
                  </div>
                  <span className="text-right pr-2">{formatMem(p.memMb)}</span>
                  <span className="text-right pr-2">
                    {p.compressedMb > 0 ? formatMem(p.compressedMb) : '0 bytes'}
                  </span>
                  <span className="text-right pr-2">{p.threads}</span>
                  <span className="text-right pr-2">{p.pid}</span>
                  <span className="truncate pl-2 opacity-85">{p.user}</span>
                </div>
              );
            })}
          </>
        ) : (
          /* Standard macOS CPU / Energy / Disk / Network 7-Column Dense Table */
          <>
            <div className="sticky top-0 z-10 h-[26px] px-3 grid grid-cols-[minmax(175px,1fr)_68px_84px_64px_92px_58px_94px] items-center border-b border-[var(--nova-border-subtle)] bg-[rgb(var(--nova-surface-rgb))]/95 backdrop-blur-md text-[11px] font-medium text-[var(--nova-ink-muted)]">
              <button type="button" onClick={() => toggleSort('name')} className="text-left">
                Process Name {sortKey === 'name' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
              <button type="button" onClick={() => toggleSort('cpu')} className="text-right pr-2">
                {tab === 'energy'
                  ? 'Energy'
                  : tab === 'disk'
                    ? 'Written'
                    : tab === 'network'
                      ? 'Sent'
                      : '% CPU'}{' '}
                {sortKey === 'cpu' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
              <button type="button" onClick={() => toggleSort('time')} className="text-right pr-2">
                {tab === 'disk' ? 'Bytes Read' : tab === 'network' ? 'Rcvd Bytes' : 'CPU Time'}{' '}
                {sortKey === 'time' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
              <button type="button" onClick={() => toggleSort('threads')} className="text-right pr-2">
                Threads {sortKey === 'threads' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
              <button type="button" onClick={() => toggleSort('wakeups')} className="text-right pr-2">
                Idle Wake Ups {sortKey === 'wakeups' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
              <button type="button" onClick={() => toggleSort('pid')} className="text-right pr-2">
                PID {sortKey === 'pid' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
              <button type="button" onClick={() => toggleSort('user')} className="text-left pl-2">
                User {sortKey === 'user' && (sortDir === 'asc' ? '▴' : '▾')}
              </button>
            </div>

            {sortedProcesses.map((p, idx) => {
              const selected = selectedKey === p.key;
              return (
                <div
                  key={p.key}
                  onClick={() => setSelectedKey(p.key)}
                  onDoubleClick={() => {
                    if (p.frameId) focusFrame(p.frameId);
                    else setInspectOpen(true);
                  }}
                  className={`h-[25px] px-3 grid grid-cols-[minmax(175px,1fr)_68px_84px_64px_92px_58px_94px] items-center text-[12px] nova-tabular cursor-default ${
                    selected
                      ? 'bg-[#007AFF] text-white'
                      : idx % 2 === 1
                        ? 'bg-[var(--nova-item-hover)]/45 hover:bg-[var(--nova-item-hover)]'
                        : 'hover:bg-[var(--nova-item-hover)]'
                  }`}
                >
                  <div className="flex items-center gap-2 min-w-0 pr-2">
                    {p.appId ? (
                      <AppIcon appId={p.appId} size={15} />
                    ) : (
                      <Cpu size={13.5} className={selected ? 'text-white' : 'text-slate-400 shrink-0'} />
                    )}
                    <span className="truncate">{p.name}</span>
                  </div>
                  <span className="text-right pr-2">
                    {tab === 'energy'
                      ? p.energyImpact.toFixed(1)
                      : tab === 'disk'
                        ? formatKb(p.bytesWrittenKb)
                        : tab === 'network'
                          ? formatKb(p.netSentKb)
                          : p.cpuPct.toFixed(1)}
                  </span>
                  <span className="text-right pr-2">
                    {tab === 'disk'
                      ? formatKb(p.bytesReadKb)
                      : tab === 'network'
                        ? formatKb(p.netRcvdKb)
                        : formatCpuTime(p.cpuTimeSec)}
                  </span>
                  <span className="text-right pr-2">{p.threads}</span>
                  <span className="text-right pr-2">{p.wakeups}</span>
                  <span className="text-right pr-2">{p.pid}</span>
                  <span className="truncate pl-2 opacity-85">{p.user}</span>
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Authentic Bottom 3-Column macOS Telemetry Footer */}
      <footer className="h-[92px] border-t border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)]/40 grid grid-cols-3 divide-x divide-[var(--nova-border-subtle)] text-[11.5px] nova-tabular shrink-0">
        {tab === 'memory' ? (
          <>
            {/* Col 1: Memory Pressure Green Graph */}
            <div className="p-2.5 flex items-center gap-2.5">
              <div className="text-[10.5px] font-semibold text-[var(--nova-ink-muted)] leading-tight w-14 shrink-0">
                Memory Pressure
              </div>
              <LiveTelemetryWaveform
                samples={memPressureHist}
                strokeColor="#30D158"
                fillTopColor="#30D158"
              />
            </div>

            {/* Col 2: Physical / Used / Cached */}
            <div className="p-2.5 flex flex-col justify-center space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">Physical Memory:</span>
                <span className="font-medium">64.00 GB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">Memory Used:</span>
                <span className="font-medium">{usedRamGb.toFixed(2)} GB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">Cached Files:</span>
                <span className="font-medium">14.12 GB</span>
              </div>
            </div>

            {/* Col 3: App / Wired / Compressed */}
            <div className="p-2.5 flex flex-col justify-center space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">App Memory:</span>
                <span className="font-medium">{(usedRamGb - 4.8).toFixed(2)} GB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">Wired Memory:</span>
                <span className="font-medium">4.12 GB</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">Compressed:</span>
                <span className="font-medium">680.8 MB</span>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* Col 1: System / User / Idle */}
            <div className="p-2.5 flex flex-col justify-center space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">System:</span>
                <span className="font-semibold text-[#FF453A]">{sysCpuPct.toFixed(2)} %</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">User:</span>
                <span className="font-semibold text-[#0A84FF]">{userCpuPct.toFixed(2)} %</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">Idle:</span>
                <span className="font-medium">{idleCpuPct.toFixed(2)} %</span>
              </div>
            </div>

            {/* Col 2: Live Scrolling CPU Load Graph (+ Memory Pressure status pill) */}
            <div className="p-2.5 flex items-center gap-2.5">
              <div className="flex flex-col justify-between h-full py-0.5 shrink-0">
                <span className="text-[10.5px] font-semibold text-[var(--nova-ink-muted)] leading-tight">
                  CPU
                  <br />
                  Load
                </span>
                <span
                  className="inline-flex items-center gap-1 text-[9.5px] text-[#30D158] font-medium"
                  title="Memory Pressure: Nominal"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-[#30D158]" /> Mem OK
                </span>
              </div>
              <LiveTelemetryWaveform
                samples={cpuUserHist}
                strokeColor="#0A84FF"
                fillTopColor="#0A84FF"
                secondarySamples={cpuSysHist}
                secondaryColor="#FF453A"
              />
            </div>

            {/* Col 3: Threads / Processes / VFS Disk Nodes */}
            <div className="p-2.5 flex flex-col justify-center space-y-1">
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">Threads:</span>
                <span className="font-medium">{2140 + frames.length * 14}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">Processes:</span>
                <span className="font-medium">{338 + frames.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--nova-ink-muted)]">
                  {tab === 'disk' ? 'VFS Nodes:' : 'Memory Pressure:'}
                </span>
                <span className={tab === 'disk' ? 'font-medium' : 'font-semibold text-[#30D158]'}>
                  {tab === 'disk' ? `${activeVfsCount} mounted` : 'Normal (Green)'}
                </span>
              </div>
            </div>
          </>
        )}
      </footer>

      {/* Process Inspect (ⓘ) Sheet */}
      {inspectOpen && selectedProc && (
        <div
          onClick={() => setInspectOpen(false)}
          className="absolute inset-0 z-40 bg-black/25 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="nova-glass-popover w-[320px] rounded-[12px] p-4 space-y-3 text-[12px]"
          >
            <div className="flex items-center justify-between border-b border-[var(--nova-border-subtle)] pb-2.5">
              <div className="flex items-center gap-2.5 min-w-0">
                {selectedProc.appId ? (
                  <AppIcon appId={selectedProc.appId} size={32} />
                ) : (
                  <Cpu size={28} className="text-[#0A84FF]" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold text-[13.5px] truncate">{selectedProc.name}</div>
                  <div className="text-[11px] text-[var(--nova-ink-muted)]">
                    PID {selectedProc.pid} • Apple Silicon (64-bit)
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInspectOpen(false)}
                className="p-1 rounded-full hover:bg-[var(--nova-item-hover)]"
              >
                <X size={14} />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-y-1.5 text-[11.5px] nova-tabular">
              <span className="text-[var(--nova-ink-muted)]">Parent Process:</span>
              <span>launchd (1)</span>
              <span className="text-[var(--nova-ink-muted)]">User:</span>
              <span>{selectedProc.user}</span>
              <span className="text-[var(--nova-ink-muted)]">% CPU:</span>
              <span>{selectedProc.cpuPct.toFixed(1)}%</span>
              <span className="text-[var(--nova-ink-muted)]">Real Memory:</span>
              <span>{formatMem(selectedProc.memMb)}</span>
              <span className="text-[var(--nova-ink-muted)]">Threads:</span>
              <span>{selectedProc.threads}</span>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2 border-t border-[var(--nova-border-subtle)]">
              {selectedProc.frameId && (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      focusFrame(selectedProc.frameId!);
                      setInspectOpen(false);
                    }}
                    className="px-3 py-1 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] font-medium"
                  >
                    Bring to Front
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      closeFrame(selectedProc.frameId!);
                      setSelectedKey(null);
                      setInspectOpen(false);
                    }}
                    className="px-3 py-1 rounded-[7px] bg-[#FF3B30] text-white font-medium"
                  >
                    Quit
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Stop / Force Quit (⊗) Sheet */}
      {quitConfirmOpen && selectedProc?.frameId && (
        <div
          onClick={() => setQuitConfirmOpen(false)}
          className="absolute inset-0 z-40 bg-black/25 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="nova-glass-popover w-[310px] rounded-[12px] p-4 space-y-3 text-center text-[12.5px]"
          >
            <div className="mx-auto flex justify-center">
              {selectedProc.appId ? (
                <AppIcon appId={selectedProc.appId} size={42} />
              ) : (
                <OctagonX size={36} className="text-[#FF3B30]" />
              )}
            </div>
            <div className="font-semibold text-[13.5px]">
              Are you sure you want to quit “{selectedProc.name}”?
            </div>
            <p className="m-0 text-[11.5px] text-[var(--nova-ink-muted)] leading-snug">
              Closing this process will immediately close its open window on your desktop.
            </p>
            <div className="pt-1 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setQuitConfirmOpen(false)}
                className="py-1.5 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] font-medium"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  closeFrame(selectedProc.frameId!);
                  setSelectedKey(null);
                  setQuitConfirmOpen(false);
                }}
                className="py-1.5 rounded-[7px] bg-[#FF3B30] text-white font-medium"
              >
                Force Quit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
