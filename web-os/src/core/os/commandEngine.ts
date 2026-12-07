import type { AppId } from '../wm/types';
import { APP_TITLES } from '../wm/wmStore';
import type { VfsNode } from '../vfs/types';

export interface CommandActionItem {
  id: string;
  kind: 'app' | 'action' | 'file';
  title: string;
  subtitle: string;
  appId?: AppId;
  fileNode?: VfsNode;
  keywords?: string[];
  perform?: () => void;
}

export interface MathEvalResult {
  formatted: string;
  detail: string;
}

/**
 * Safe recursive-descent arithmetic + unit conversion evaluator (no eval/Function).
 */
export function evaluateQuickExpression(raw: string): MathEvalResult | null {
  const input = raw.trim();
  if (!input) return null;

  // Unit conversions: e.g. "72f to c", "100 km to mi", "32px to rem", "2.5 gb to mb", "75 kg to lb"
  const unitMatch = input.match(
    /^(-?\d+(?:\.\d+)?)\s*(c|f|km|mi|kg|lb|px|rem|gb|mb)\s+(?:to|in)\s+(c|f|km|mi|kg|lb|px|rem|gb|mb)$/i
  );
  if (unitMatch) {
    const val = parseFloat(unitMatch[1]);
    const from = unitMatch[2].toLowerCase();
    const to = unitMatch[3].toLowerCase();
    let res: number | null = null;
    if (from === 'f' && to === 'c') res = ((val - 32) * 5) / 9;
    else if (from === 'c' && to === 'f') res = (val * 9) / 5 + 32;
    else if (from === 'km' && to === 'mi') res = val * 0.621371;
    else if (from === 'mi' && to === 'km') res = val / 0.621371;
    else if (from === 'kg' && to === 'lb') res = val * 2.20462;
    else if (from === 'lb' && to === 'kg') res = val / 2.20462;
    else if (from === 'px' && to === 'rem') res = val / 16;
    else if (from === 'rem' && to === 'px') res = val * 16;
    else if (from === 'gb' && to === 'mb') res = val * 1024;
    else if (from === 'mb' && to === 'gb') res = val / 1024;

    if (res !== null && Number.isFinite(res)) {
      const clean = Number(res.toFixed(4));
      return {
        formatted: `${clean} ${to.toUpperCase()}`,
        detail: `Unit Conversion • ${val} ${from.toUpperCase()} → ${to.toUpperCase()}`,
      };
    }
  }

  // Pure math expressions (must contain at least one operator so plain numbers/filenames don't trigger)
  if (!/[+\-*/^%]/.test(input) || !/^[\d\s+\-*/^%.()]+$/.test(input)) {
    return null;
  }

  try {
    const tokens = input.match(/\d+(?:\.\d+)?|[+\-*/^%()]/g);
    if (!tokens || tokens.length < 2) return null;
    let pos = 0;

    const parseExpr = (): number => {
      let left = parseTerm();
      while (pos < tokens.length && (tokens[pos] === '+' || tokens[pos] === '-')) {
        const op = tokens[pos++];
        const right = parseTerm();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseTerm = (): number => {
      let left = parsePower();
      while (
        pos < tokens.length &&
        (tokens[pos] === '*' || tokens[pos] === '/' || tokens[pos] === '%')
      ) {
        const op = tokens[pos++];
        const right = parsePower();
        if (op === '*') left *= right;
        else if (op === '/') left /= right;
        else left %= right;
      }
      return left;
    };

    const parsePower = (): number => {
      const base = parseUnary();
      if (pos < tokens.length && tokens[pos] === '^') {
        pos++;
        return Math.pow(base, parsePower());
      }
      return base;
    };

    const parseUnary = (): number => {
      if (tokens[pos] === '-') {
        pos++;
        return -parsePrimary();
      }
      if (tokens[pos] === '+') {
        pos++;
        return parsePrimary();
      }
      return parsePrimary();
    };

    const parsePrimary = (): number => {
      const tok = tokens[pos];
      if (tok === '(') {
        pos++;
        const v = parseExpr();
        if (tokens[pos] !== ')') throw new Error('Unbalanced');
        pos++;
        return v;
      }
      const n = Number(tok);
      if (Number.isNaN(n)) throw new Error('NaN');
      pos++;
      return n;
    };

    const val = parseExpr();
    if (pos !== tokens.length || !Number.isFinite(val)) return null;
    const rounded = Number(val.toFixed(8));
    return {
      formatted: rounded.toLocaleString('en-US', { maximumFractionDigits: 8 }),
      detail: `Calculator • ${input}`,
    };
  } catch {
    return null;
  }
}

export function buildAppSearchCatalog(): CommandActionItem[] {
  const descriptions: Record<AppId, { subtitle: string; keywords: string[] }> = {
    files: {
      subtitle: 'Application — Browse Macintosh HD, iCloud Drive, Miller Columns & Quick Look',
      keywords: ['finder', 'files', 'explorer', 'folder', 'storage', 'desktop', 'icloud'],
    },
    safari: {
      subtitle: 'Application — Web browser with Start Page, Privacy Report & Wikipedia',
      keywords: ['browser', 'web', 'internet', 'url', 'webkit', 'search'],
    },
    messages: {
      subtitle: 'Application — iMessage conversations, Tapbacks & pinned contacts',
      keywords: ['imessage', 'chat', 'sms', 'text', 'contacts'],
    },
    mail: {
      subtitle: 'Application — iCloud Mail with Primary, Transactions & Updates categories',
      keywords: ['email', 'inbox', 'compose', 'icloud', 'vip'],
    },
    photos: {
      subtitle: 'Application — Photo Library, Memories, Favorites & Darkroom Editor',
      keywords: ['images', 'pictures', 'gallery', 'camera', 'wallpapers'],
    },
    music: {
      subtitle: 'Application — Apple Music library, synthesizer tracks & live lyrics',
      keywords: ['audio', 'player', 'songs', 'albums', 'apple music'],
    },
    calendar: {
      subtitle: 'Application — Day, Week, Month & Year schedules across iCloud calendars',
      keywords: ['events', 'schedule', 'date', 'planner', 'meetings'],
    },
    weather: {
      subtitle: 'Application — Live city conditions, hourly & 10-day forecasts',
      keywords: ['forecast', 'temperature', 'rain', 'uv', 'wind', 'cupertino'],
    },
    notes: {
      subtitle: 'Application — iCloud Notes with checklists, formatting & folders',
      keywords: ['markdown', 'memo', 'write', 'checklist', 'quick note'],
    },
    sketch: {
      subtitle: 'Application — Infinite dot-grid creative board, sticky notes & sketching',
      keywords: ['freeform', 'paint', 'draw', 'canvas', 'whiteboard', 'sketch'],
    },
    code: {
      subtitle: 'Application — Rich document & source code editor with live HTML preview',
      keywords: ['textedit', 'vscode', 'editor', 'code', 'dev', 'html', 'markdown'],
    },
    calculator: {
      subtitle: 'Application — Basic, Scientific & Conversions calculator with History Tape',
      keywords: ['math', 'calc', 'scientific', 'convert'],
    },
    clock: {
      subtitle: 'Application — World Clock, Alarms, Stopwatch & countdown Timers',
      keywords: ['timer', 'alarm', 'stopwatch', 'time', 'world clock'],
    },
    terminal: {
      subtitle: 'Application — macOS zsh shell, VFS commands, sw_vers & neofetch',
      keywords: ['bash', 'zsh', 'cli', 'console', 'shell', 'sw_vers', 'neofetch'],
    },
    monitor: {
      subtitle: 'Application — CPU, Memory, Energy, Disk & Network process telemetry',
      keywords: ['activity', 'monitor', 'task', 'cpu', 'ram', 'processes'],
    },
    settings: {
      subtitle: 'Application — Appearance, Liquid Glass, Wallpaper, Desktop & Dock, General',
      keywords: ['preferences', 'system settings', 'theme', 'dark', 'light', 'dock', 'wallpaper'],
    },
  };

  return (Object.keys(APP_TITLES) as AppId[]).map((appId) => ({
    id: `app-${appId}`,
    kind: 'app',
    appId,
    title: APP_TITLES[appId],
    subtitle: descriptions[appId].subtitle,
    keywords: descriptions[appId].keywords,
  }));
}

export function filterCommandCatalog(
  query: string,
  items: CommandActionItem[]
): CommandActionItem[] {
  const q = query.trim().toLowerCase();
  if (!q) return items.slice(0, 18);
  return items
    .map((item) => {
      const titleLower = item.title.toLowerCase();
      const subLower = item.subtitle.toLowerCase();
      const kwMatch = item.keywords?.some((k) => k.includes(q)) ?? false;
      let score = 0;
      if (titleLower === q) score = 100;
      else if (titleLower.startsWith(q)) score = 80;
      else if (titleLower.includes(q)) score = 60;
      else if (kwMatch) score = 45;
      else if (subLower.includes(q)) score = 30;
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item)
    .slice(0, 20);
}
