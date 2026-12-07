import React, { useEffect, useRef, useState } from 'react';
import { Folder } from 'lucide-react';
import { useVfsStore, resolvePath } from '../../core/vfs/vfsStore';
import { useSettingsStore } from '../../core/theme/settingsStore';
import { useWmStore, APP_TITLES } from '../../core/wm/wmStore';
import type { AppId } from '../../core/wm/types';
import { useOsStore, openVfsNode } from '../../core/os/osStore';
import { evaluateQuickExpression } from '../../core/os/commandEngine';
import type { ThemeMode } from '../../core/theme/adaptiveGlass';

type TerminalProfile = 'pro' | 'basic' | 'homebrew';

interface TermEntry {
  id: string;
  kind: 'banner' | 'cmd' | 'out' | 'err' | 'neofetch';
  prompt?: string;
  text: string;
  neofetchData?: {
    resolution: string;
    theme: string;
    windows: number;
    memUsedMib: number;
  };
}

const PROFILE_STYLES: Record<
  TerminalProfile,
  {
    label: string;
    bg: string;
    headerBg: string;
    text: string;
    muted: string;
    prompt: string;
    cmd: string;
    err: string;
    border: string;
  }
> = {
  pro: {
    label: 'Pro',
    bg: 'bg-[#151518]/92',
    headerBg: 'bg-[#1F1F24]/95',
    text: 'text-[#F2F2F7]',
    muted: 'text-[#98989F]',
    prompt: 'text-[#32D74B]',
    cmd: 'text-[#FFFFFF]',
    err: 'text-[#FF453A]',
    border: 'border-white/10',
  },
  basic: {
    label: 'Basic',
    bg: 'bg-[#FFFFFF]/96',
    headerBg: 'bg-[#F2F2F7]/95',
    text: 'text-[#1C1C1E]',
    muted: 'text-[#6E6E73]',
    prompt: 'text-[#007AFF]',
    cmd: 'text-[#000000]',
    err: 'text-[#D70015]',
    border: 'border-black/10',
  },
  homebrew: {
    label: 'Homebrew',
    bg: 'bg-[#081208]/95',
    headerBg: 'bg-[#0E1D0E]/95',
    text: 'text-[#28FE14]',
    muted: 'text-[#20C20E]/75',
    prompt: 'text-[#28FE14]',
    cmd: 'text-[#B8FFB0]',
    err: 'text-[#FF5F57]',
    border: 'border-[#28FE14]/20',
  },
};

const APPLE_ASCII_LINES: Array<{ color: string; art: string }> = [
  { color: '#61BB46', art: '                    \'c.' },
  { color: '#61BB46', art: '                 ,xNMM.' },
  { color: '#61BB46', art: '               .OMMMMo' },
  { color: '#61BB46', art: '               OMMM0,' },
  { color: '#61BB46', art: '     .;loddo:\' loolloddol;.' },
  { color: '#61BB46', art: '   cKMMMMMMMMMMNWMMMMMMMMMM0:' },
  { color: '#FDB827', art: ' .KMMMMMMMMMMMMMMMMMMMMMMMWd.' },
  { color: '#FDB827', art: ' XMMMMMMMMMMMMMMMMMMMMMMMX.' },
  { color: '#F5821F', art: ';MMMMMMMMMMMMMMMMMMMMMMMM:' },
  { color: '#F5821F', art: ':MMMMMMMMMMMMMMMMMMMMMMMM:' },
  { color: '#E03A3E', art: '.MMMMMMMMMMMMMMMMMMMMMMMMX.' },
  { color: '#E03A3E', art: ' kMMMMMMMMMMMMMMMMMMMMMMMMWd.' },
  { color: '#963D97', art: ' .XMMMMMMMMMMMMMMMMMMMMMMMMMMk' },
  { color: '#963D97', art: '  .XMMMMMMMMMMMMMMMMMMMMMMMMK.' },
  { color: '#009DDC', art: '    kMMMMMMMMMMMMMMMMMMMMMMd' },
  { color: '#009DDC', art: '     ;KMMMMMMMWXXWMMMMMMMk.' },
  { color: '#009DDC', art: '       .cooc,.    .,coo:.' },
];

function formatLsDate(ts: number): string {
  const d = ts ? new Date(ts) : new Date();
  const mon = d.toLocaleDateString('en-US', { month: 'short' });
  const day = String(d.getDate()).padStart(2, ' ');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${mon} ${day} ${hh}:${mm}`;
}

function NeofetchBlock({
  data,
}: {
  data: NonNullable<TermEntry['neofetchData']>;
}) {
  const specs: Array<[string, string]> = [
    ['OS', 'macOS Tahoe 27.0 26A340 arm64'],
    ['Host', 'MacBook Pro (16-inch, M5 Max)'],
    ['Kernel', '26.0.0'],
    ['Uptime', '4 hours, 18 mins'],
    ['Packages', '148 (brew)'],
    ['Shell', 'zsh 5.9'],
    ['Resolution', data.resolution],
    ['DE', 'Aqua / Liquid Glass'],
    ['WM', 'Quartz Compositor'],
    ['WM Theme', `Blue (${data.theme})`],
    ['Terminal', 'Apple_Terminal (462.0)'],
    ['Terminal Font', 'SFMono-Regular 12.5pt'],
    ['CPU', 'Apple M5 Max (16)'],
    ['GPU', 'Apple M5 Max (40-core Metal 4)'],
    ['Memory', `${data.memUsedMib}MiB / 65536MiB (${data.windows} active windows)`],
  ];

  const rowCount = Math.max(APPLE_ASCII_LINES.length, specs.length + 2);

  return (
    <div className="my-1.5 leading-[1.35]">
      {Array.from({ length: rowCount }, (_, idx) => {
        const left = APPLE_ASCII_LINES[idx];
        const leftArt = (left?.art ?? '').padEnd(32, ' ');

        let rightNode: React.ReactNode = null;
        if (idx === 0) {
          rightNode = (
            <span>
              <span className="font-bold text-[#61BB46]">nova</span>
              <span>@</span>
              <span className="font-bold text-[#61BB46]">MacBook-Pro.local</span>
            </span>
          );
        } else if (idx === 1) {
          rightNode = <span className="opacity-60">----------------------</span>;
        } else {
          const spec = specs[idx - 2];
          if (spec) {
            rightNode = (
              <span>
                <span className="font-bold text-[#FDB827]">{spec[0]}</span>
                <span>: {spec[1]}</span>
              </span>
            );
          }
        }

        return (
          <div key={idx} className="whitespace-pre">
            <span style={{ color: left?.color ?? 'inherit' }}>{leftArt}</span>
            {rightNode}
          </div>
        );
      })}
      {/* ANSI Color Swatch Bar */}
      <div className="whitespace-pre mt-1.5">
        {' '.repeat(32)}
        {['#1C1C1E', '#FF3B30', '#34C759', '#FFCC00', '#007AFF', '#AF52DE', '#5AC8FA', '#F2F2F7'].map(
          (hex) => (
            <span
              key={hex}
              className="inline-block w-4 h-3 align-middle"
              style={{ backgroundColor: hex }}
            />
          )
        )}
      </div>
    </div>
  );
}

export const NovaTerminal: React.FC = () => {
  const vfs = useVfsStore();
  const settings = useSettingsStore();
  const wm = useWmStore();
  const os = useOsStore();

  const [profile, setProfile] = useState<TerminalProfile>('pro');
  const [cwd, setCwd] = useState('/Users/nova');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIdx, setHistIdx] = useState(-1);
  const [entries, setEntries] = useState<TermEntry[]>(() => [
    {
      id: 'init-login',
      kind: 'banner',
      text: 'Last login: Wed Dec  2 19:29:01 on ttys000',
    },
  ]);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [entries]);

  // Authentic macOS zsh %1~ directory name in prompt
  const formatZshDir = (path: string): string => {
    if (path === '/Users/nova') return '~';
    if (path === '/') return '/';
    return path.split('/').filter(Boolean).pop() ?? '~';
  };

  const currentPrompt = `nova@MacBook-Pro ${formatZshDir(cwd)} %`;

  const pushEntry = (entry: Omit<TermEntry, 'id'>) => {
    setEntries((prev) => [
      ...prev,
      {
        ...entry,
        id: `t-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      },
    ]);
  };

  const runCommand = (raw: string) => {
    const trimmed = raw.trim();
    pushEntry({ kind: 'cmd', prompt: currentPrompt, text: trimmed });
    if (!trimmed) return;

    setHistory((prev) => [trimmed, ...prev.slice(0, 99)]);
    setHistIdx(-1);

    // Output redirection: echo "hello" > file.txt
    if (trimmed.startsWith('echo ') && trimmed.includes('>')) {
      const gtIdx = trimmed.indexOf('>');
      const appendMode = trimmed[gtIdx + 1] === '>';
      const left = trimmed.slice(5, gtIdx).trim().replace(/^["']|["']$/g, '');
      const right = trimmed.slice(gtIdx + (appendMode ? 2 : 1)).trim();
      if (!right) {
        pushEntry({ kind: 'err', text: 'zsh: parse error near `\\n`' });
        return;
      }
      const dest = resolvePath(cwd, right);
      const prev = appendMode ? (vfs.readFile(dest) ?? '') : '';
      vfs.writeFile(dest, `${prev}${left}\n`);
      return;
    }

    const tokens =
      trimmed.match(/(?:[^\s"']+|"[^"]*"|'[^']*')+/g)?.map((t) => t.replace(/^["']|["']$/g, '')) ??
      [];
    const cmd = tokens[0]?.toLowerCase();
    const args = tokens.slice(1);

    switch (cmd) {
      case 'help':
        pushEntry({
          kind: 'out',
          text: [
            'GNU/BSD & macOS 27 Zsh Built-in Commands:',
            '  sw_vers                Print macOS Tahoe version & build information',
            '  uname [-a]             Print Darwin kernel & Apple Silicon architecture',
            '  neofetch / novafetch   Display Apple M5 Max & Liquid Glass system summary',
            '  ls [-la] [dir]         List directory contents',
            '  cd [dir]               Change current working directory',
            '  pwd                    Print working directory path',
            '  cat <file>             Concatenate and print files',
            '  mkdir <dir>            Create directories',
            '  touch <file>           Change file access/modification or create empty file',
            '  rm [-rf] <path>        Move file or directory to Trash',
            '  cp <src> <destDir>     Copy file or directory',
            '  mv <src> <destDir>     Move file or directory',
            '  echo <text> [> file]   Write arguments to standard output or VFS file',
            '  tree [dir]             Display recursive directory tree',
            '  grep <pattern>         Search file contents across Macintosh HD',
            '  open <path|app>        Open file, folder, or macOS application',
            '  ps [aux]               Report process status',
            '  top                    Display sorted macOS process & CPU telemetry snapshot',
            '  kill <pid>             Terminate an open application window process',
            '  df [-h]                Display free disk space on Macintosh HD',
            '  clear                  Clear terminal screen (⌘K)',
          ].join('\n'),
        });
        break;

      case 'clear':
        setEntries([]);
        break;

      case 'sw_vers': {
        const flag = args[0]?.toLowerCase();
        if (flag === '-productname') pushEntry({ kind: 'out', text: 'macOS' });
        else if (flag === '-productversion') pushEntry({ kind: 'out', text: '27.0' });
        else if (flag === '-buildversion') pushEntry({ kind: 'out', text: '26A340' });
        else {
          pushEntry({
            kind: 'out',
            text: [
              'ProductName:\t\tmacOS',
              'ProductVersion:\t\t27.0',
              'BuildVersion:\t\t26A340',
            ].join('\n'),
          });
        }
        break;
      }

      case 'uname': {
        const hasAll = args.some((a) => a.includes('a'));
        const hasM = args.some((a) => a === '-m');
        const hasR = args.some((a) => a === '-r');
        if (hasAll) {
          pushEntry({
            kind: 'out',
            text: 'Darwin MacBook-Pro.local 26.0.0 Darwin Kernel Version 26.0.0: arm64',
          });
        } else if (hasM) {
          pushEntry({ kind: 'out', text: 'arm64' });
        } else if (hasR) {
          pushEntry({ kind: 'out', text: '26.0.0' });
        } else {
          pushEntry({ kind: 'out', text: 'Darwin' });
        }
        break;
      }

      case 'neofetch':
      case 'novafetch':
      case 'fastfetch': {
        const vw = typeof window !== 'undefined' ? window.innerWidth : 1440;
        const vh = typeof window !== 'undefined' ? window.innerHeight : 900;
        const themeCap =
          settings.theme.charAt(0).toUpperCase() + settings.theme.slice(1);
        pushEntry({
          kind: 'neofetch',
          text: '',
          neofetchData: {
            resolution: `${vw}x${vh}`,
            theme: themeCap,
            windows: wm.frames.length,
            memUsedMib: 6840 + wm.frames.length * 412,
          },
        });
        break;
      }

      case 'pwd':
        pushEntry({ kind: 'out', text: cwd });
        break;

      case 'whoami':
        pushEntry({ kind: 'out', text: 'nova' });
        break;

      case 'hostname':
        pushEntry({ kind: 'out', text: 'MacBook-Pro.local' });
        break;

      case 'date':
        pushEntry({ kind: 'out', text: new Date().toString() });
        break;

      case 'uptime':
        pushEntry({
          kind: 'out',
          text: '19:42  up  4:18, 2 users, load averages: 1.42 1.28 1.19',
        });
        break;

      case 'df':
        pushEntry({
          kind: 'out',
          text: [
            'Filesystem        Size    Used   Avail Capacity iused ifree %iused  Mounted on',
            '/dev/disk3s1s1   926Gi   508Gi   418Gi    55%    412k  4.2G    0%   /',
            'devfs            209Ki   209Ki     0Bi   100%     724     0  100%   /dev',
            '/dev/disk3s5     926Gi    12Gi   418Gi     3%      18  4.2G    0%   /System/Volumes/Data',
          ].join('\n'),
        });
        break;

      case 'ls': {
        const flags = args.filter((a) => a.startsWith('-')).join('');
        const pathArg = args.find((a) => !a.startsWith('-'));
        const showLong = flags.includes('l');
        const showAll = flags.includes('a');

        const target = pathArg ? resolvePath(cwd, pathArg) : cwd;
        const node = vfs.stat(target);
        if (!node) {
          pushEntry({
            kind: 'err',
            text: `ls: ${pathArg ?? target}: No such file or directory`,
          });
          break;
        }
        if (node.type === 'file') {
          pushEntry({
            kind: 'out',
            text: showLong
              ? `-rw-r--r--  1 nova  staff  ${String(node.size).padStart(6)} ${formatLsDate(node.updatedAt)} ${node.name}`
              : node.name,
          });
          break;
        }

        const children = vfs.list(target);
        if (!showLong) {
          const names = [
            ...(showAll ? ['.', '..', '.DS_Store'] : []),
            ...children.map((c) => (c.type === 'folder' ? `${c.name}/` : c.name)),
          ];
          if (names.length === 0) break;
          pushEntry({ kind: 'out', text: names.join('    ') });
        } else {
          const rows: string[] = [`total ${Math.max(8, children.length * 8)}`];
          if (showAll) {
            rows.push(
              `drwxr-xr-x  ${String(children.length + 2).padStart(2)} nova  staff  ${String((children.length + 2) * 32).padStart(6)} ${formatLsDate(Date.now())} .`
            );
            rows.push(
              `drwxr-xr-x   5 root  wheel     160 ${formatLsDate(Date.now() - 86400000)} ..`
            );
            rows.push(
              `-rw-r--r--@  1 nova  staff    6148 ${formatLsDate(Date.now() - 3600000)} .DS_Store`
            );
          }
          for (const ch of children) {
            const perms = ch.type === 'folder' ? 'drwxr-xr-x' : '-rw-r--r--@';
            const links = ch.type === 'folder' ? vfs.list(ch.path).length + 2 : 1;
            const sz = ch.type === 'folder' ? links * 32 : ch.size;
            rows.push(
              `${perms}  ${String(links).padStart(2)} nova  staff  ${String(sz).padStart(6)} ${formatLsDate(ch.updatedAt)} ${ch.name}`
            );
          }
          pushEntry({ kind: 'out', text: rows.join('\n') });
        }
        break;
      }

      case 'cd': {
        const destArg = args[0] ?? '~';
        const next = destArg === '-' ? '/Users/nova' : resolvePath(cwd, destArg);
        const node = vfs.stat(next);
        if (!node) {
          pushEntry({ kind: 'err', text: `cd: no such file or directory: ${destArg}` });
        } else if (node.type !== 'folder') {
          pushEntry({ kind: 'err', text: `cd: not a directory: ${destArg}` });
        } else {
          setCwd(next);
        }
        break;
      }

      case 'cat': {
        if (!args[0]) {
          pushEntry({ kind: 'err', text: 'usage: cat file ...' });
          break;
        }
        const outChunks: string[] = [];
        let failed = false;
        for (const a of args) {
          const p = resolvePath(cwd, a);
          const st = vfs.stat(p);
          if (!st) {
            pushEntry({ kind: 'err', text: `cat: ${a}: No such file or directory` });
            failed = true;
            break;
          }
          if (st.type === 'folder') {
            pushEntry({ kind: 'err', text: `cat: ${a}: Is a directory` });
            failed = true;
            break;
          }
          outChunks.push(st.content);
        }
        if (!failed) {
          pushEntry({ kind: 'out', text: outChunks.join('\n') });
        }
        break;
      }

      case 'mkdir': {
        const targets = args.filter((a) => !a.startsWith('-'));
        if (targets.length === 0) {
          pushEntry({ kind: 'err', text: 'usage: mkdir [-pv] directory_name ...' });
          break;
        }
        for (const dirArg of targets) {
          vfs.mkdir(resolvePath(cwd, dirArg));
        }
        break;
      }

      case 'touch': {
        const targets = args.filter((a) => !a.startsWith('-'));
        if (targets.length === 0) {
          pushEntry({ kind: 'err', text: 'usage: touch file ...' });
          break;
        }
        for (const fileArg of targets) {
          const p = resolvePath(cwd, fileArg);
          const existing = vfs.stat(p);
          if (!existing) {
            vfs.writeFile(p, '');
          } else if (existing.type === 'file') {
            vfs.writeFile(p, existing.content, existing.mimeType);
          }
        }
        break;
      }

      case 'rm': {
        const targets = args.filter((a) => !a.startsWith('-'));
        if (targets.length === 0) {
          pushEntry({ kind: 'err', text: 'usage: rm [-f | -i] [-dPRrvWx] file ...' });
          break;
        }
        for (const targetArg of targets) {
          const p = resolvePath(cwd, targetArg);
          if (!vfs.moveToTrash(p)) {
            pushEntry({
              kind: 'err',
              text: `rm: ${targetArg}: No such file or directory (or protected root)`,
            });
          }
        }
        break;
      }

      case 'cp': {
        const cleanArgs = args.filter((a) => !a.startsWith('-'));
        if (cleanArgs.length < 2) {
          pushEntry({ kind: 'err', text: 'usage: cp source_file target_directory' });
          break;
        }
        const res = vfs.copy(resolvePath(cwd, cleanArgs[0]), resolvePath(cwd, cleanArgs[1]));
        if (!res) {
          pushEntry({
            kind: 'err',
            text: `cp: cannot copy '${cleanArgs[0]}' to '${cleanArgs[1]}'`,
          });
        }
        break;
      }

      case 'mv': {
        const cleanArgs = args.filter((a) => !a.startsWith('-'));
        if (cleanArgs.length < 2) {
          pushEntry({ kind: 'err', text: 'usage: mv source target' });
          break;
        }
        const srcPath = resolvePath(cwd, cleanArgs[0]);
        const dstPath = resolvePath(cwd, cleanArgs[1]);
        const dstStat = vfs.stat(dstPath);
        if (dstStat && dstStat.type === 'folder') {
          const moved = vfs.move(srcPath, dstPath);
          if (!moved) pushEntry({ kind: 'err', text: `mv: move failed` });
        } else {
          // Rename in place if same parent
          const newName = dstPath.split('/').pop() ?? cleanArgs[1];
          const renamed = vfs.rename(srcPath, newName);
          if (!renamed) pushEntry({ kind: 'err', text: `mv: rename failed` });
        }
        break;
      }

      case 'echo':
        pushEntry({ kind: 'out', text: args.join(' ') });
        break;

      case 'tree': {
        const root = args[0] ? resolvePath(cwd, args[0]) : cwd;
        const rootStat = vfs.stat(root);
        if (!rootStat || rootStat.type !== 'folder') {
          pushEntry({ kind: 'err', text: `${args[0] ?? root} [error opening dir]` });
          break;
        }
        let dirCount = 0;
        let fileCount = 0;
        const linesOut: string[] = [root === cwd ? '.' : root];
        const walk = (dir: string, prefix: string) => {
          const children = vfs.list(dir);
          children.forEach((ch, idx) => {
            const last = idx === children.length - 1;
            linesOut.push(`${prefix}${last ? '└── ' : '├── '}${ch.name}`);
            if (ch.type === 'folder') {
              dirCount++;
              walk(ch.path, `${prefix}${last ? '    ' : '│   '}`);
            } else {
              fileCount++;
            }
          });
        };
        walk(root, '');
        linesOut.push(`\n${dirCount} directories, ${fileCount} files`);
        pushEntry({ kind: 'out', text: linesOut.join('\n') });
        break;
      }

      case 'grep': {
        const query = args.filter((a) => !a.startsWith('-')).join(' ');
        if (!query) {
          pushEntry({ kind: 'err', text: 'usage: grep [-i] pattern' });
          break;
        }
        const hits = vfs.search(query);
        if (hits.length > 0) {
          pushEntry({
            kind: 'out',
            text: hits.map((h) => `${h.path}: ${h.mimeType}`).join('\n'),
          });
        }
        break;
      }

      case 'open': {
        const cleanArgs = args.filter((a) => a !== '-a');
        if (!cleanArgs[0]) {
          pushEntry({ kind: 'err', text: 'Usage: open [-a application] file' });
          break;
        }
        const targetStr = cleanArgs.join(' ');
        // Check if matching an app name or AppId
        const matchedApp = (Object.keys(APP_TITLES) as AppId[]).find(
          (id) =>
            id.toLowerCase() === targetStr.toLowerCase() ||
            APP_TITLES[id].toLowerCase() === targetStr.toLowerCase()
        );
        if (matchedApp) {
          wm.openApp(matchedApp);
          break;
        }
        const node = vfs.stat(resolvePath(cwd, cleanArgs[0]));
        if (!node) {
          pushEntry({
            kind: 'err',
            text: `The file ${resolvePath(cwd, cleanArgs[0])} does not exist.`,
          });
        } else {
          openVfsNode(node);
        }
        break;
      }

      case 'ps': {
        const baseDaemons = [
          '  PID TTY           TIME CMD',
          '    1 ??        12:41.08 /sbin/launchd',
          '  118 ??        28:14.92 /System/Library/PrivateFrameworks/SkyLight.framework/Resources/WindowServer -daemon',
          '  312 ??         3:09.15 /System/Library/CoreServices/Finder.app/Contents/MacOS/Finder',
          '  318 ??         1:42.60 /System/Library/CoreServices/Dock.app/Contents/MacOS/Dock',
          '  344 ??         0:54.21 /System/Library/CoreServices/Spotlight.app/Contents/MacOS/Spotlight',
          '  804 ttys000    0:00.19 -zsh',
        ];
        const winRows = wm.frames.map((f, idx) => {
          const active = f.tabs.find((t) => t.id === f.activeTabId) ?? f.tabs[0];
          const pid = String(1200 + idx * 37).padStart(5, ' ');
          const appName = APP_TITLES[active.appId];
          return `${pid} ??         0:1${idx}.44 /System/Applications/${appName}.app/Contents/MacOS/${appName} [${f.id}]`;
        });
        pushEntry({ kind: 'out', text: [...baseDaemons, ...winRows].join('\n') });
        break;
      }

      case 'top': {
        const procCount = 342 + wm.frames.length;
        const header = [
          `Processes: ${procCount} total, 3 running, ${procCount - 3} sleeping, 2148 threads`,
          'Load Avg: 1.48, 1.31, 1.22  CPU usage: 6.82% user, 4.15% sys, 89.03% idle',
          'SharedLibs: 618M resident, 98M data, 64M linkedit.',
          'PhysMem: 18G used (3140M wired, 890M compressor), 46G unused.',
          '',
          'PID    COMMAND            %CPU  TIME     #TH   MEM    USER',
          '0      kernel_task        3.8   48:12.40 312   1.2G   root',
          '118    WindowServer       5.4   28:14.92 24    428M   _windowserver',
          '312    Finder             1.2   03:09.15 10    164M   nova',
          '318    Dock               0.7   01:42.60 8     112M   nova',
        ];
        const appLines = wm.frames.map((f, idx) => {
          const active = f.tabs.find((t) => t.id === f.activeTabId) ?? f.tabs[0];
          const pid = String(1200 + idx * 37).padEnd(6, ' ');
          const name = APP_TITLES[active.appId].slice(0, 18).padEnd(18, ' ');
          const cpu = (2.1 + idx * 0.9).toFixed(1).padEnd(5, ' ');
          return `${pid} ${name} ${cpu} 00:1${idx}.42 12    198M   nova`;
        });
        pushEntry({ kind: 'out', text: [...header, ...appLines].join('\n') });
        break;
      }

      case 'kill': {
        if (!args[0]) {
          pushEntry({ kind: 'err', text: 'kill: usage: kill [-s sigspec | -n signum] pid' });
          break;
        }
        const query = args.filter((a) => !a.startsWith('-'))[0] ?? args[0];
        const byIdx = wm.frames.find(
          (f, idx) => String(1200 + idx * 37) === query || f.id.includes(query)
        );
        if (!byIdx) {
          pushEntry({ kind: 'err', text: `kill: ${query}: No such process` });
        } else {
          wm.closeFrame(byIdx.id);
        }
        break;
      }

      case 'theme': {
        const t = args[0]?.toLowerCase() as ThemeMode;
        if (t === 'light' || t === 'dark' || t === 'midnight') {
          settings.updateSettings({ theme: t });
          pushEntry({ kind: 'out', text: `Appearance set to ${t}` });
        } else {
          pushEntry({ kind: 'err', text: 'usage: theme <light|dark|midnight>' });
        }
        break;
      }

      case 'notify': {
        const msg = args.join(' ') || 'Notification from Terminal';
        os.pushNotification({ appId: 'terminal', title: 'Terminal', body: msg });
        break;
      }

      case 'calc': {
        const res = evaluateQuickExpression(args.join(' '));
        if (!res) pushEntry({ kind: 'err', text: 'calc: invalid expression' });
        else pushEntry({ kind: 'out', text: `${res.formatted} (${res.detail})` });
        break;
      }

      case 'history':
        pushEntry({
          kind: 'out',
          text: [...history]
            .reverse()
            .map((h, i) => `  ${String(i + 1).padStart(3, ' ')}  ${h}`)
            .join('\n'),
        });
        break;

      default:
        pushEntry({ kind: 'err', text: `zsh: command not found: ${cmd}` });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if ((e.metaKey || e.ctrlKey) && (e.key.toLowerCase() === 'k' || e.key.toLowerCase() === 'l')) {
      e.preventDefault();
      e.stopPropagation();
      setEntries([]);
      return;
    }
    if (e.key === 'Enter') {
      runCommand(input);
      setInput('');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const next = Math.min(history.length - 1, histIdx + 1);
      setHistIdx(next);
      setInput(history[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIdx <= 0) {
        setHistIdx(-1);
        setInput('');
      } else {
        const next = histIdx - 1;
        setHistIdx(next);
        setInput(history[next]);
      }
    } else if (e.key === 'Tab') {
      e.preventDefault();
      const parts = input.split(' ');
      const last = parts[parts.length - 1] ?? '';
      const dirEntries = vfs.list(cwd);
      const match = dirEntries.find((n) => n.name.toLowerCase().startsWith(last.toLowerCase()));
      if (match) {
        const suffix = match.type === 'folder' ? '/' : '';
        parts[parts.length - 1] = match.name.includes(' ')
          ? `"${match.name}${suffix}"`
          : `${match.name}${suffix}`;
        setInput(parts.join(' '));
      }
    }
  };

  const st = PROFILE_STYLES[profile];

  return (
    <div
      onClick={() => inputRef.current?.focus()}
      className={`h-full w-full flex flex-col ${st.bg} ${st.text} cursor-text select-none overflow-hidden`}
      style={{
        fontFamily: "'SF Mono', Menlo, Monaco, Consolas, ui-monospace, monospace",
        fontSize: '12.5px',
      }}
    >
      {/* Subtle macOS Terminal.app Session & Profile Bar */}
      <div
        className={`h-7 px-3 flex items-center justify-between border-b ${st.border} ${st.headerBg} text-[11px] shrink-0`}
        style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif' }}
      >
        <span className={`flex items-center gap-1.5 ${st.muted} truncate`}>
          <Folder size={12} className="text-[#0A84FF] fill-[#0A84FF]/30 shrink-0" />
          <span className="truncate">
            {formatZshDir(cwd) === '~' ? 'nova' : formatZshDir(cwd)} — -zsh — 80×24
          </span>
        </span>

        <div className="flex items-center gap-1 shrink-0">
          {(['pro', 'basic', 'homebrew'] as TerminalProfile[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setProfile(p);
              }}
              className={`px-2 py-0.5 rounded text-[10.5px] font-medium transition ${
                profile === p
                  ? 'bg-[#0A84FF] text-white'
                  : `${st.muted} hover:opacity-100 opacity-75`
              }`}
            >
              {PROFILE_STYLES[p].label}
            </button>
          ))}
        </div>
      </div>

      {/* Scrollable Native PTY Buffer + Inline Active Prompt */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto px-3.5 py-2.5 space-y-1 nova-selectable leading-[1.48]"
      >
        {entries.map((entry) => {
          if (entry.kind === 'neofetch' && entry.neofetchData) {
            return <NeofetchBlock key={entry.id} data={entry.neofetchData} />;
          }
          if (entry.kind === 'cmd') {
            return (
              <div key={entry.id} className="whitespace-pre-wrap break-words">
                <span className={`${st.prompt} font-medium`}>{entry.prompt}</span>{' '}
                <span className={st.cmd}>{entry.text}</span>
              </div>
            );
          }
          return (
            <pre
              key={entry.id}
              className={`m-0 whitespace-pre-wrap break-words font-[inherit] text-[12.5px] leading-[1.48] ${
                entry.kind === 'banner'
                  ? st.muted
                  : entry.kind === 'err'
                    ? st.err
                    : st.text
              }`}
            >
              {entry.text}
            </pre>
          );
        })}

        {/* Live Zsh Prompt Line */}
        <div className="flex items-center gap-2 pt-0.5">
          <span className={`${st.prompt} font-medium shrink-0`}>{currentPrompt}</span>
          <input
            ref={inputRef}
            data-testid="terminal-input"
            autoFocus
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            className={`flex-1 min-w-0 bg-transparent outline-none border-none p-0 ${st.cmd} font-[inherit] text-[12.5px] caret-[#0A84FF]`}
            spellCheck={false}
            autoComplete="off"
            autoCapitalize="off"
          />
        </div>
      </div>
    </div>
  );
};
