import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Cloud,
  Download,
  Eye,
  FileText,
  FolderPlus,
  HardDrive,
  Image as ImageIcon,
  Info,
  LayoutGrid,
  List,
  Monitor,
  MoreHorizontal,
  Music,
  Columns3,
  GalleryThumbnails,
  RotateCcw,
  Search,
  Trash2,
  X,
  AppWindow,
} from 'lucide-react';
import { useVfsStore } from '../../core/vfs/vfsStore';
import type { VfsNode } from '../../core/vfs/types';
import { useOsStore, openVfsNode } from '../../core/os/osStore';
import { useWmStore, APP_TITLES } from '../../core/wm/wmStore';
import type { AppId } from '../../core/wm/types';
import { AppIcon } from '../../shell/AppIcon';

interface NovaFilesProps {
  initialPath?: string;
}

type FinderViewMode = 'icons' | 'list' | 'columns' | 'gallery';
type SortField = 'name' | 'date' | 'size' | 'kind';
type SortDir = 'asc' | 'desc';

type SpecialView =
  | { type: 'dir'; path: string }
  | { type: 'recents' }
  | { type: 'applications' }
  | { type: 'trash' }
  | { type: 'tag'; tagId: string; label: string; color: string };

interface FinderDisplayItem {
  key: string;
  name: string;
  kindLabel: string;
  sizeBytes: number;
  sizeFormatted: string;
  updatedAt: number;
  createdAt: number;
  isFolder: boolean;
  appId?: AppId;
  node?: VfsNode;
  virtualTargetView?: SpecialView;
  tags: string[];
}

const MACOS_TAGS = [
  { id: 'red', label: 'Red', color: '#FF3B30', legacyAliases: ['pinned', 'important'] },
  { id: 'orange', label: 'Orange', color: '#FF9500', legacyAliases: ['work'] },
  { id: 'yellow', label: 'Yellow', color: '#FFCC00', legacyAliases: ['widget', 'notes'] },
  { id: 'green', label: 'Green', color: '#34C759', legacyAliases: ['personal'] },
  { id: 'blue', label: 'Blue', color: '#007AFF', legacyAliases: ['architecture', 'dev'] },
  { id: 'purple', label: 'Purple', color: '#AF52DE', legacyAliases: ['guide', 'design'] },
] as const;

const INSTALLED_MAC_APPS: Array<{
  appId: AppId;
  fallbackName: string;
  sizeBytes: number;
  updatedAtOffsetMin: number;
}> = [
  { appId: 'files', fallbackName: 'Finder', sizeBytes: 98_420_000, updatedAtOffsetMin: 120 },
  { appId: 'safari', fallbackName: 'Safari', sizeBytes: 186_500_000, updatedAtOffsetMin: 45 },
  { appId: 'messages', fallbackName: 'Messages', sizeBytes: 74_200_000, updatedAtOffsetMin: 30 },
  { appId: 'mail', fallbackName: 'Mail', sizeBytes: 112_800_000, updatedAtOffsetMin: 60 },
  { appId: 'photos', fallbackName: 'Photos', sizeBytes: 154_300_000, updatedAtOffsetMin: 80 },
  { appId: 'music', fallbackName: 'Music', sizeBytes: 168_900_000, updatedAtOffsetMin: 95 },
  { appId: 'calendar', fallbackName: 'Calendar', sizeBytes: 62_100_000, updatedAtOffsetMin: 140 },
  { appId: 'weather', fallbackName: 'Weather', sizeBytes: 58_400_000, updatedAtOffsetMin: 110 },
  { appId: 'notes', fallbackName: 'Notes', sizeBytes: 69_700_000, updatedAtOffsetMin: 25 },
  { appId: 'sketch', fallbackName: 'Freeform', sizeBytes: 88_600_000, updatedAtOffsetMin: 180 },
  { appId: 'code', fallbackName: 'TextEdit', sizeBytes: 44_200_000, updatedAtOffsetMin: 50 },
  { appId: 'calculator', fallbackName: 'Calculator', sizeBytes: 31_500_000, updatedAtOffsetMin: 210 },
  { appId: 'clock', fallbackName: 'Clock', sizeBytes: 36_800_000, updatedAtOffsetMin: 195 },
  { appId: 'terminal', fallbackName: 'Terminal', sizeBytes: 52_900_000, updatedAtOffsetMin: 15 },
  { appId: 'monitor', fallbackName: 'Activity Monitor', sizeBytes: 49_300_000, updatedAtOffsetMin: 160 },
  { appId: 'settings', fallbackName: 'System Settings', sizeBytes: 124_600_000, updatedAtOffsetMin: 10 },
];

function formatBytes(bytes: number, isFolder = false): string {
  if (isFolder) return '--';
  if (bytes < 1024) return `${bytes} bytes`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatMacDate(ts: number): string {
  if (!ts) return 'Today, 9:41 AM';
  const d = new Date(ts);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  const timeStr = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  if (sameDay) return `Today at ${timeStr}`;
  const dateStr = d.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
  return `${dateStr} at ${timeStr}`;
}

function describeNodeKind(node: VfsNode): string {
  if (node.type === 'folder') return 'Folder';
  if (node.mimeType === 'text/markdown') return 'Markdown Document';
  if (node.mimeType === 'text/html') return 'HTML Document';
  if (node.mimeType === 'text/css') return 'CSS Stylesheet';
  if (node.mimeType === 'text/typescript') return 'TypeScript Source';
  if (node.mimeType === 'text/javascript') return 'JavaScript Source';
  if (node.mimeType === 'application/json') return 'JSON Document';
  if (node.mimeType === 'image/svg+xml') return 'SVG Image';
  if (node.mimeType.startsWith('image/')) return 'Image';
  if (node.mimeType.startsWith('audio/')) return 'Apple Music Audio';
  return 'Plain Text Document';
}

function resolveItemTagColors(rawTags: string[]): Array<{ id: string; label: string; color: string }> {
  const matched: Array<{ id: string; label: string; color: string }> = [];
  for (const t of MACOS_TAGS) {
    if (
      rawTags.includes(t.id) ||
      t.legacyAliases.some((alias) => rawTags.includes(alias))
    ) {
      matched.push({ id: t.id, label: t.label, color: t.color });
    }
  }
  return matched;
}

function MacFolderSvg({ size = 48, badge }: { size?: number; badge?: string }) {
  const uid = React.useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className="shrink-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.18)]"
    >
      <defs>
        <linearGradient id={`tab-${uid}`} x1="0" y1="8" x2="0" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#5AC8FA" />
          <stop offset="100%" stopColor="#2A9DF4" />
        </linearGradient>
        <linearGradient id={`body-${uid}`} x1="32" y1="17" x2="32" y2="56" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#7AD7FF" />
          <stop offset="32%" stopColor="#46B8FF" />
          <stop offset="100%" stopColor="#0A84FF" />
        </linearGradient>
      </defs>
      {/* Back Folder Tab */}
      <path
        d="M6 15.5C6 12.4624 8.46243 10 11.5 10H23.2C25.1 10 26.86 10.98 27.86 12.6L29.6 15.4C30.24 16.4 31.34 17 32.52 17H52.5C55.5376 17 58 19.4624 58 22.5V49C58 52.3137 55.3137 55 52 55H12C8.68629 55 6 52.3137 6 49V15.5Z"
        fill={`url(#tab-${uid})`}
      />
      {/* Front Liquid Glass Folder Plate */}
      <rect
        x="5"
        y="19"
        width="54"
        height="36"
        rx="6.5"
        fill={`url(#body-${uid})`}
      />
      {/* Top Specular Highlight */}
      <path
        d="M11.5 19.75H52.5C55.6756 19.75 58.25 22.3244 58.25 25.5V26.2C58.25 22.88 55.6756 20.85 52.5 20.85H11.5C8.32436 20.85 5.75 22.88 5.75 26.2V25.5C5.75 22.3244 8.32436 19.75 11.5 19.75Z"
        fill="white"
        fillOpacity="0.52"
      />
      {/* Subtle Embossed Center Glyph for Special Folders */}
      {badge === 'Desktop' && (
        <rect x="23" y="30" width="18" height="12" rx="2" stroke="#0055B3" strokeOpacity="0.45" strokeWidth="2.2" />
      )}
      {badge === 'Documents' && (
        <path d="M26 28H35L39 32V45H26V28Z" stroke="#0055B3" strokeOpacity="0.45" strokeWidth="2.1" strokeLinejoin="round" />
      )}
      {badge === 'Downloads' && (
        <path d="M32 29V41M32 41L27.5 36.5M32 41L36.5 36.5M25 45H39" stroke="#0055B3" strokeOpacity="0.48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      )}
      {badge === 'Applications' && (
        <path d="M32 28L25 43M32 28L39 43M27 39H37" stroke="#0055B3" strokeOpacity="0.48" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      )}
    </svg>
  );
}

function MacDocumentSvg({
  size = 48,
  ext,
  accentColor = '#007AFF',
}: {
  size?: number;
  ext: string;
  accentColor?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className="shrink-0 drop-shadow-[0_3px_6px_rgba(0,0,0,0.18)]"
    >
      <path
        d="M14 8C14 5.79086 15.7909 4 18 4H39L50 15V56C50 58.2091 48.2091 60 46 60H18C15.7909 60 14 58.2091 14 56V8Z"
        fill="#FFFFFF"
      />
      <path
        d="M14 8C14 5.79086 15.7909 4 18 4H39L50 15V56C50 58.2091 48.2091 60 46 60H18C15.7909 60 14 58.2091 14 56V8Z"
        stroke="#CBD5E1"
        strokeWidth="1.2"
      />
      <path d="M39 4L50 15H42C40.3431 15 39 13.6569 39 12V4Z" fill="#E2E8F0" />
      {/* Subtle text lines */}
      <rect x="20" y="22" width="22" height="2.4" rx="1.2" fill="#CBD5E1" />
      <rect x="20" y="28" width="24" height="2.4" rx="1.2" fill="#E2E8F0" />
      <rect x="20" y="34" width="18" height="2.4" rx="1.2" fill="#E2E8F0" />
      {/* Extension Pill */}
      <rect x="19" y="43" width="26" height="10" rx="3" fill={accentColor} fillOpacity="0.14" />
      <text
        x="32"
        y="50.5"
        textAnchor="middle"
        fill={accentColor}
        fontSize="7.5"
        fontWeight="700"
        fontFamily="-apple-system, BlinkMacSystemFont, sans-serif"
      >
        {ext.slice(0, 5).toUpperCase()}
      </text>
    </svg>
  );
}

function FinderItemGlyph({ item, size = 44 }: { item: FinderDisplayItem; size?: number }) {
  if (item.appId) {
    return <AppIcon appId={item.appId} size={size} />;
  }
  if (item.isFolder) {
    return <MacFolderSvg size={size} badge={item.name} />;
  }
  const node = item.node;
  if (node && node.mimeType.startsWith('image/')) {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-[6px] p-[2px] bg-white shadow-[0_2px_7px_rgba(0,0,0,0.22)] shrink-0 overflow-hidden"
      >
        <img src={node.content} alt={node.name} className="w-full h-full object-cover rounded-[4px]" />
      </div>
    );
  }
  if (node && node.mimeType.startsWith('audio/')) {
    return <MacDocumentSvg size={size} ext="AUDIO" accentColor="#FA2D48" />;
  }
  const ext = item.name.includes('.') ? item.name.split('.').pop() ?? 'TXT' : 'DOC';
  const color =
    ext === 'md'
      ? '#007AFF'
      : ext === 'html'
        ? '#FF9500'
        : ext === 'ts' || ext === 'tsx'
          ? '#5856D6'
          : ext === 'json'
            ? '#34C759'
            : '#64748B';
  return <MacDocumentSvg size={size} ext={ext} accentColor={color} />;
}

function viewsEqual(a: SpecialView, b: SpecialView): boolean {
  if (a.type !== b.type) return false;
  if (a.type === 'dir' && b.type === 'dir') return a.path === b.path;
  if (a.type === 'tag' && b.type === 'tag') return a.tagId === b.tagId;
  return true;
}

export const NovaFiles: React.FC<NovaFilesProps> = ({ initialPath }) => {
  const list = useVfsStore((s) => s.list);
  const listTrash = useVfsStore((s) => s.listTrash);
  const stat = useVfsStore((s) => s.stat);
  const mkdir = useVfsStore((s) => s.mkdir);
  const writeFile = useVfsStore((s) => s.writeFile);
  const rename = useVfsStore((s) => s.rename);
  const move = useVfsStore((s) => s.move);
  const copy = useVfsStore((s) => s.copy);
  const moveToTrash = useVfsStore((s) => s.moveToTrash);
  const restoreFromTrash = useVfsStore((s) => s.restoreFromTrash);
  const emptyTrash = useVfsStore((s) => s.emptyTrash);
  const allNodes = useVfsStore((s) => s.nodes);

  const setQuickLookPath = useOsStore((s) => s.setQuickLookPath);
  const addToDropShelf = useOsStore((s) => s.addToDropShelf);
  const openContextMenu = useOsStore((s) => s.openContextMenu);

  const initialView: SpecialView =
    initialPath === '__trash__'
      ? { type: 'trash' }
      : initialPath === '/Applications' || initialPath === '__applications__'
        ? { type: 'applications' }
        : { type: 'dir', path: initialPath || '/Users/nova/Desktop' };

  const [history, setHistory] = useState<SpecialView[]>([initialView]);
  const [historyIdx, setHistoryIdx] = useState(0);
  const currentView = history[historyIdx] ?? initialView;

  const [viewMode, setViewMode] = useState<FinderViewMode>('icons');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<SortDir>('asc');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const [renamingPath, setRenamingPath] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [customTagMap, setCustomTagMap] = useState<Record<string, string[]>>({});
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const [infoTarget, setInfoTarget] = useState<FinderDisplayItem | null>(null);
  // Miller Columns sub-folder selection inside column 2
  const [millerSubFolderPath, setMillerSubFolderPath] = useState<string | null>(null);

  const actionMenuRef = useRef<HTMLDivElement | null>(null);

  // Ensure standard macOS user folders exist in VFS so Downloads & iCloud Drive are real browsable folders
  useEffect(() => {
    const st = useVfsStore.getState();
    if (!st.stat('/Users/nova/Downloads')) {
      st.mkdir('/Users/nova/Downloads');
    }
    if (!st.stat('/Users/nova/iCloud Drive')) {
      st.mkdir('/Users/nova/iCloud Drive');
    }
  }, []);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (actionMenuRef.current && !actionMenuRef.current.contains(e.target as Node)) {
        setActionMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', onDocClick);
    return () => window.removeEventListener('mousedown', onDocClick);
  }, []);

  const navigateTo = (next: SpecialView) => {
    if (next.type === 'dir' && next.path !== '/' && !stat(next.path)) {
      mkdir(next.path);
    }
    setSelectedKey(null);
    setMillerSubFolderPath(null);
    if (viewsEqual(currentView, next)) return;
    const sliced = history.slice(0, historyIdx + 1);
    setHistory([...sliced, next]);
    setHistoryIdx(sliced.length);
  };

  const canGoBack = historyIdx > 0;
  const canGoForward = historyIdx < history.length - 1;

  const goBack = () => {
    if (!canGoBack) return;
    setSelectedKey(null);
    setMillerSubFolderPath(null);
    setHistoryIdx((i) => Math.max(0, i - 1));
  };

  const goForward = () => {
    if (!canGoForward) return;
    setSelectedKey(null);
    setMillerSubFolderPath(null);
    setHistoryIdx((i) => Math.min(history.length - 1, i + 1));
  };

  const getCombinedTags = (node: VfsNode): string[] => {
    const custom = customTagMap[node.id];
    if (custom) return custom;
    return node.tags ?? [];
  };

  const toggleNodeTag = (node: VfsNode, tagId: string) => {
    const existing = getCombinedTags(node);
    const hasTag = existing.includes(tagId);
    const next = hasTag ? existing.filter((t) => t !== tagId) : [...existing, tagId];
    setCustomTagMap((prev) => ({ ...prev, [node.id]: next }));
  };

  const toNodeDisplayItem = (node: VfsNode): FinderDisplayItem => {
    const tags = getCombinedTags(node);
    const childCount =
      node.type === 'folder' && !node.trashed ? list(node.path).length : 0;
    return {
      key: node.id,
      name: node.name,
      kindLabel: describeNodeKind(node),
      sizeBytes: node.type === 'folder' ? childCount : node.size,
      sizeFormatted: formatBytes(node.size, node.type === 'folder'),
      updatedAt: node.updatedAt,
      createdAt: node.createdAt,
      isFolder: node.type === 'folder',
      node,
      tags,
    };
  };

  const rawDisplayItems: FinderDisplayItem[] = useMemo(() => {
    const now = Date.now();
    if (currentView.type === 'applications') {
      return INSTALLED_MAC_APPS.map((app) => ({
        key: `app-${app.appId}`,
        name: APP_TITLES[app.appId] ?? app.fallbackName,
        kindLabel: 'Application',
        sizeBytes: app.sizeBytes,
        sizeFormatted: formatBytes(app.sizeBytes, false),
        updatedAt: now - app.updatedAtOffsetMin * 60_000,
        createdAt: now - 86_400_000 * 14,
        isFolder: false,
        appId: app.appId,
        tags: [],
      }));
    }

    if (currentView.type === 'recents') {
      return allNodes
        .filter((n) => !n.trashed && n.type === 'file')
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .map(toNodeDisplayItem);
    }

    if (currentView.type === 'trash') {
      return listTrash().map(toNodeDisplayItem);
    }

    if (currentView.type === 'tag') {
      const tagSpec = MACOS_TAGS.find((t) => t.id === currentView.tagId);
      return allNodes
        .filter((n) => {
          if (n.trashed) return false;
          const tags = getCombinedTags(n);
          return (
            tags.includes(currentView.tagId) ||
            Boolean(tagSpec?.legacyAliases.some((a) => tags.includes(a)))
          );
        })
        .map(toNodeDisplayItem);
    }

    // Directory view
    const dirItems = list(currentView.path).map(toNodeDisplayItem);
    // At Macintosh HD root ('/'), also surface virtual 'Applications' folder alongside 'Users'
    if (currentView.path === '/') {
      const hasAppsNode = dirItems.some((d) => d.name === 'Applications');
      if (!hasAppsNode) {
        dirItems.unshift({
          key: 'virtual-root-applications',
          name: 'Applications',
          kindLabel: 'Folder',
          sizeBytes: INSTALLED_MAC_APPS.length,
          sizeFormatted: '--',
          updatedAt: now - 3600_000,
          createdAt: now - 86_400_000 * 30,
          isFolder: true,
          virtualTargetView: { type: 'applications' },
          tags: [],
        });
      }
    }
    return dirItems;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentView, allNodes, customTagMap]);

  const displayItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = q
      ? rawDisplayItems.filter(
          (item) =>
            item.name.toLowerCase().includes(q) ||
            item.kindLabel.toLowerCase().includes(q)
        )
      : rawDisplayItems;

    const sorted = [...filtered].sort((a, b) => {
      // Keep folders grouped neatly when sorting by name unless both same
      if (sortField === 'name' && a.isFolder !== b.isFolder) {
        return a.isFolder ? -1 : 1;
      }
      let cmp = 0;
      if (sortField === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortField === 'date') cmp = a.updatedAt - b.updatedAt;
      else if (sortField === 'size') cmp = a.sizeBytes - b.sizeBytes;
      else if (sortField === 'kind') cmp = a.kindLabel.localeCompare(b.kindLabel);
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return sorted;
  }, [rawDisplayItems, searchQuery, sortField, sortDir]);

  const selectedItem = useMemo(
    () => displayItems.find((i) => i.key === selectedKey) ?? null,
    [displayItems, selectedKey]
  );

  const currentTitle = useMemo(() => {
    if (currentView.type === 'recents') return 'Recents';
    if (currentView.type === 'applications') return 'Applications';
    if (currentView.type === 'trash') return 'Trash';
    if (currentView.type === 'tag') return currentView.label;
    if (currentView.path === '/') return 'Macintosh HD';
    if (currentView.path === '/Users/nova') return 'nova';
    return currentView.path.split('/').filter(Boolean).pop() ?? 'Macintosh HD';
  }, [currentView]);

  const activeDirPath = currentView.type === 'dir' ? currentView.path : null;

  const handleSortClick = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir(field === 'date' || field === 'size' ? 'desc' : 'asc');
    }
  };

  const createNewFolder = () => {
    const targetDir = activeDirPath && activeDirPath !== '/' ? activeDirPath : '/Users/nova/Desktop';
    if (!activeDirPath || activeDirPath === '/') {
      navigateTo({ type: 'dir', path: targetDir });
    }
    let idx = 1;
    let candidate = `${targetDir}/untitled folder`;
    while (useVfsStore.getState().stat(candidate)) {
      idx++;
      candidate = `${targetDir}/untitled folder ${idx}`;
    }
    const created = mkdir(candidate);
    setSelectedKey(created.id);
    setRenamingPath(created.path);
    setRenameDraft(created.name);
  };

  const createNewTextFile = () => {
    const targetDir = activeDirPath && activeDirPath !== '/' ? activeDirPath : '/Users/nova/Desktop';
    let idx = 1;
    let candidate = `${targetDir}/Untitled.md`;
    while (useVfsStore.getState().stat(candidate)) {
      idx++;
      candidate = `${targetDir}/Untitled ${idx}.md`;
    }
    const created = writeFile(candidate, `# Untitled\n\n`);
    setSelectedKey(created.id);
  };

  const openItem = (item: FinderDisplayItem) => {
    if (item.appId) {
      useWmStore.getState().openApp(item.appId);
      return;
    }
    if (item.virtualTargetView) {
      navigateTo(item.virtualTargetView);
      return;
    }
    if (!item.node || item.node.trashed) return;
    if (item.node.type === 'folder') {
      navigateTo({ type: 'dir', path: item.node.path });
    } else {
      openVfsNode(item.node);
    }
  };

  const commitRename = (path: string) => {
    if (renameDraft.trim()) {
      rename(path, renameDraft.trim());
    }
    setRenamingPath(null);
  };

  const openItemContextMenu = (e: React.MouseEvent, item: FinderDisplayItem) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedKey(item.key);

    if (item.appId) {
      openContextMenu(
        e.clientX,
        e.clientY,
        [
          {
            id: 'open-app',
            label: `Open "${item.name}"`,
            onSelect: () => useWmStore.getState().openApp(item.appId!),
          },
          {
            id: 'info-app',
            label: 'Get Info',
            shortcut: '⌘I',
            onSelect: () => setInfoTarget(item),
          },
        ],
        item.name
      );
      return;
    }

    const node = item.node;
    if (!node) {
      if (item.virtualTargetView) {
        openContextMenu(
          e.clientX,
          e.clientY,
          [
            {
              id: 'open-virt',
              label: 'Open',
              onSelect: () => navigateTo(item.virtualTargetView!),
            },
          ],
          item.name
        );
      }
      return;
    }

    if (node.trashed) {
      openContextMenu(
        e.clientX,
        e.clientY,
        [
          {
            id: 'put-back',
            label: 'Put Back',
            onSelect: () => restoreFromTrash(node.id),
          },
          {
            id: 'info-trash',
            label: 'Get Info',
            dividerAfter: true,
            onSelect: () => setInfoTarget(item),
          },
          {
            id: 'empty-trash-ctx',
            label: 'Empty Trash…',
            danger: true,
            onSelect: () => emptyTrash(),
          },
        ],
        node.name
      );
      return;
    }

    const parentDir = node.parentPath ?? '/Users/nova/Desktop';
    openContextMenu(
      e.clientX,
      e.clientY,
      [
        {
          id: 'open',
          label: 'Open',
          shortcut: '⌘O',
          dividerAfter: true,
          onSelect: () => openItem(item),
        },
        {
          id: 'new-folder',
          label: 'New Folder',
          shortcut: '⇧⌘N',
          onSelect: () => createNewFolder(),
        },
        {
          id: 'get-info',
          label: 'Get Info',
          shortcut: '⌘I',
          onSelect: () => setInfoTarget(item),
        },
        ...(node.type === 'file'
          ? [
              {
                id: 'quick-look',
                label: 'Quick Look',
                shortcut: 'Space',
                onSelect: () => setQuickLookPath(node.path),
              },
            ]
          : []),
        {
          id: 'duplicate',
          label: 'Duplicate',
          shortcut: '⌘D',
          onSelect: () => copy(node.path, parentDir),
        },
        {
          id: 'rename',
          label: 'Rename',
          onSelect: () => {
            setRenamingPath(node.path);
            setRenameDraft(node.name);
          },
        },
        {
          id: 'drop-shelf',
          label: 'Add to Drop Shelf',
          dividerAfter: true,
          onSelect: () =>
            addToDropShelf({
              kind: node.mimeType.startsWith('image/') ? 'image' : 'file',
              label: node.name,
              filePath: node.path,
            }),
        },
        {
          id: 'move-trash',
          label: 'Move to Trash',
          shortcut: '⌘⌫',
          danger: true,
          onSelect: () => moveToTrash(node.path),
        },
      ],
      node.name
    );
  };

  const openBackgroundContextMenu = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('[data-finder-item]')) return;
    e.preventDefault();
    openContextMenu(
      e.clientX,
      e.clientY,
      [
        {
          id: 'bg-new-folder',
          label: 'New Folder',
          shortcut: '⇧⌘N',
          onSelect: () => createNewFolder(),
        },
        {
          id: 'bg-new-file',
          label: 'New Document',
          dividerAfter: true,
          onSelect: () => createNewTextFile(),
        },
        {
          id: 'bg-get-info',
          label: 'Get Info',
          shortcut: '⌘I',
          dividerAfter: true,
          onSelect: () => {
            if (activeDirPath) {
              const dirNode = stat(activeDirPath);
              if (dirNode) setInfoTarget(toNodeDisplayItem(dirNode));
            }
          },
        },
        {
          id: 'bg-view-icons',
          label: 'as Icons',
          shortcut: '⌘1',
          onSelect: () => setViewMode('icons'),
        },
        {
          id: 'bg-view-list',
          label: 'as List',
          shortcut: '⌘2',
          onSelect: () => setViewMode('list'),
        },
        {
          id: 'bg-view-cols',
          label: 'as Columns',
          shortcut: '⌘3',
          onSelect: () => setViewMode('columns'),
        },
        {
          id: 'bg-view-gal',
          label: 'as Gallery',
          shortcut: '⌘4',
          onSelect: () => setViewMode('gallery'),
        },
      ],
      currentTitle
    );
  };

  // Build Path Bar breadcrumbs
  const pathCrumbs = useMemo(() => {
    if (currentView.type === 'applications') {
      return [
        { label: 'Macintosh HD', view: { type: 'dir', path: '/' } as SpecialView, isRoot: true },
        { label: 'Applications', view: { type: 'applications' } as SpecialView, isRoot: false },
      ];
    }
    if (currentView.type === 'recents') {
      return [{ label: 'Recents', view: { type: 'recents' } as SpecialView, isRoot: false }];
    }
    if (currentView.type === 'trash') {
      return [{ label: 'Trash', view: { type: 'trash' } as SpecialView, isRoot: false }];
    }
    if (currentView.type === 'tag') {
      return [{ label: `Tag: ${currentView.label}`, view: currentView, isRoot: false }];
    }
    const segs = currentView.path.split('/').filter(Boolean);
    const listOut: Array<{ label: string; view: SpecialView; isRoot: boolean }> = [
      { label: 'Macintosh HD', view: { type: 'dir', path: '/' }, isRoot: true },
    ];
    segs.forEach((seg, idx) => {
      const fullPath = '/' + segs.slice(0, idx + 1).join('/');
      listOut.push({ label: seg, view: { type: 'dir', path: fullPath }, isRoot: false });
    });
    return listOut;
  }, [currentView]);

  // Miller Columns helper panes
  const renderMillerColumns = () => {
    // Column 1: Parent directory or Favorites virtual switcher
    const col1Items: Array<{
      key: string;
      label: string;
      isFolder: boolean;
      active: boolean;
      onClick: () => void;
      glyphNode?: FinderDisplayItem;
    }> = [];

    if (currentView.type === 'dir' && currentView.path !== '/') {
      const parts = currentView.path.split('/').filter(Boolean);
      const parentPath = parts.length <= 1 ? '/' : '/' + parts.slice(0, -1).join('/');
      const parentEntries = list(parentPath);
      if (parentPath === '/') {
        col1Items.push({
          key: 'col1-apps',
          label: 'Applications',
          isFolder: true,
          active: false,
          onClick: () => navigateTo({ type: 'applications' }),
        });
      }
      for (const entry of parentEntries) {
        col1Items.push({
          key: entry.id,
          label: entry.name,
          isFolder: entry.type === 'folder',
          active: entry.path === currentView.path,
          onClick: () => {
            if (entry.type === 'folder') {
              navigateTo({ type: 'dir', path: entry.path });
            } else {
              openVfsNode(entry);
            }
          },
          glyphNode: toNodeDisplayItem(entry),
        });
      }
    } else {
      const quickRoots: Array<{ label: string; view: SpecialView }> = [
        { label: 'Applications', view: { type: 'applications' } },
        { label: 'Desktop', view: { type: 'dir', path: '/Users/nova/Desktop' } },
        { label: 'Documents', view: { type: 'dir', path: '/Users/nova/Documents' } },
        { label: 'Downloads', view: { type: 'dir', path: '/Users/nova/Downloads' } },
        { label: 'Pictures', view: { type: 'dir', path: '/Users/nova/Pictures' } },
        { label: 'Music', view: { type: 'dir', path: '/Users/nova/Music' } },
        { label: 'Projects', view: { type: 'dir', path: '/Users/nova/Projects' } },
      ];
      for (const r of quickRoots) {
        col1Items.push({
          key: r.label,
          label: r.label,
          isFolder: true,
          active: viewsEqual(currentView, r.view),
          onClick: () => navigateTo(r.view),
        });
      }
    }

    // Column 3: Either children of selected subfolder in Col 2, or rich macOS File Preview Inspector!
    const subFolderItems =
      millerSubFolderPath && stat(millerSubFolderPath)?.type === 'folder'
        ? list(millerSubFolderPath).map(toNodeDisplayItem)
        : null;

    const previewTarget =
      selectedItem ?? (displayItems.length > 0 ? displayItems[0] : null);

    return (
      <div className="flex-1 flex min-h-0 overflow-x-auto divide-x divide-[var(--nova-border-subtle)]">
        {/* Column 1: Parent Hierarchy */}
        <div className="w-[195px] shrink-0 overflow-y-auto p-1.5 space-y-0.5">
          {col1Items.map((c1) => (
            <button
              key={c1.key}
              type="button"
              onClick={c1.onClick}
              className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-[6px] text-[12.5px] text-left transition ${
                c1.active
                  ? 'bg-[#007AFF] text-white font-medium'
                  : 'hover:bg-[var(--nova-item-hover)] text-[var(--nova-ink-primary)]'
              }`}
            >
              <span className="flex items-center gap-2 min-w-0">
                {c1.glyphNode ? (
                  <FinderItemGlyph item={c1.glyphNode} size={16} />
                ) : (
                  <MacFolderSvg size={16} badge={c1.label} />
                )}
                <span className="truncate">{c1.label}</span>
              </span>
              {c1.isFolder && (
                <ChevronRight size={13} className={c1.active ? 'opacity-95' : 'opacity-45'} />
              )}
            </button>
          ))}
        </div>

        {/* Column 2: Active Directory / View Contents */}
        <div className="w-[225px] shrink-0 overflow-y-auto p-1.5 space-y-0.5">
          {displayItems.length === 0 ? (
            <div className="h-full flex items-center justify-center text-[12px] text-[var(--nova-ink-muted)]">
              Empty Folder
            </div>
          ) : (
            displayItems.map((item) => {
              const isSel = selectedKey === item.key;
              return (
                <div
                  key={item.key}
                  data-finder-item
                  draggable={Boolean(item.node && !item.node.trashed)}
                  onDragStart={(e) => {
                    if (item.node) {
                      e.dataTransfer.setData('text/nova-vfs-path', item.node.path);
                      e.dataTransfer.setData('text/plain', item.node.path);
                    }
                  }}
                  onClick={() => {
                    setSelectedKey(item.key);
                    if (item.node?.type === 'folder') {
                      setMillerSubFolderPath(item.node.path);
                    } else {
                      setMillerSubFolderPath(null);
                    }
                  }}
                  onDoubleClick={() => openItem(item)}
                  onContextMenu={(e) => openItemContextMenu(e, item)}
                  className={`flex items-center justify-between gap-2 px-2 py-1 rounded-[6px] text-[12.5px] cursor-default transition ${
                    isSel
                      ? 'bg-[#007AFF] text-white font-medium'
                      : 'hover:bg-[var(--nova-item-hover)]'
                  }`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <FinderItemGlyph item={item} size={17} />
                    <span className="truncate">{item.name}</span>
                  </span>
                  <span className="flex items-center gap-1 shrink-0">
                    {resolveItemTagColors(item.tags).map((t) => (
                      <span
                        key={t.id}
                        className="h-2 w-2 rounded-full border border-black/15"
                        style={{ backgroundColor: t.color }}
                      />
                    ))}
                    {item.isFolder && (
                      <ChevronRight size={13} className={isSel ? 'opacity-95' : 'opacity-45'} />
                    )}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* Column 3: Subfolder Contents OR Rich macOS Preview & Metadata Pane */}
        <div className="flex-1 min-w-[240px] overflow-y-auto p-1.5">
          {subFolderItems ? (
            <div className="space-y-0.5">
              {subFolderItems.length === 0 ? (
                <div className="py-12 text-center text-[12px] text-[var(--nova-ink-muted)]">
                  Folder is empty
                </div>
              ) : (
                subFolderItems.map((sub) => (
                  <div
                    key={sub.key}
                    data-finder-item
                    onClick={() => setSelectedKey(sub.key)}
                    onDoubleClick={() => openItem(sub)}
                    onContextMenu={(e) => openItemContextMenu(e, sub)}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded-[6px] text-[12.5px] hover:bg-[var(--nova-item-hover)] cursor-default"
                  >
                    <span className="flex items-center gap-2 min-w-0">
                      <FinderItemGlyph item={sub} size={17} />
                      <span className="truncate">{sub.name}</span>
                    </span>
                    {sub.isFolder && <ChevronRight size={13} className="opacity-45" />}
                  </div>
                ))
              )}
            </div>
          ) : previewTarget ? (
            <div className="p-4 flex flex-col items-center text-center">
              <div className="my-2">
                {previewTarget.node?.mimeType.startsWith('image/') ? (
                  <img
                    src={previewTarget.node.content}
                    alt={previewTarget.name}
                    className="max-h-36 rounded-lg shadow-md border border-[var(--nova-border-subtle)] object-contain"
                  />
                ) : (
                  <FinderItemGlyph item={previewTarget} size={76} />
                )}
              </div>
              <div className="text-[14px] font-semibold mt-2 break-all">{previewTarget.name}</div>
              <div className="text-[11.5px] text-[var(--nova-ink-muted)] mt-0.5">
                {previewTarget.kindLabel}
                {!previewTarget.isFolder ? ` — ${previewTarget.sizeFormatted}` : ''}
              </div>

              <div className="w-full mt-4 pt-3 border-t border-[var(--nova-border-subtle)] text-left text-[11.5px] space-y-1.5">
                <div className="text-[11px] font-semibold text-[var(--nova-ink-muted)] uppercase tracking-wide mb-1">
                  Information
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--nova-ink-muted)]">Created</span>
                  <span className="nova-tabular truncate">{formatMacDate(previewTarget.createdAt)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--nova-ink-muted)]">Modified</span>
                  <span className="nova-tabular truncate">{formatMacDate(previewTarget.updatedAt)}</span>
                </div>
                {previewTarget.node && (
                  <div className="pt-2">
                    <div className="text-[var(--nova-ink-muted)] mb-1.5">Tags</div>
                    <div className="flex items-center gap-1.5">
                      {MACOS_TAGS.map((t) => {
                        const active = previewTarget.tags.includes(t.id);
                        return (
                          <button
                            key={t.id}
                            type="button"
                            title={t.label}
                            onClick={() => toggleNodeTag(previewTarget.node!, t.id)}
                            className={`h-4 w-4 rounded-full transition ${
                              active ? 'ring-2 ring-offset-1 ring-[#007AFF] scale-110' : 'opacity-65 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: t.color }}
                          />
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-4 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => openItem(previewTarget)}
                  className="px-3 py-1 rounded-[7px] bg-[#007AFF] text-white text-[12px] font-medium hover:brightness-105 transition"
                >
                  Open
                </button>
                {previewTarget.node?.type === 'file' && !previewTarget.node.trashed && (
                  <button
                    type="button"
                    onClick={() => setQuickLookPath(previewTarget.node!.path)}
                    className="px-3 py-1 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] text-[12px] font-medium hover:bg-[var(--nova-item-active)] transition"
                  >
                    Quick Look
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="h-full flex items-center justify-center text-[12px] text-[var(--nova-ink-muted)]">
              Select an item to preview
            </div>
          )}
        </div>
      </div>
    );
  };

  // Gallery View (large top stage + right inspector + bottom filmstrip)
  const renderGalleryView = () => {
    const active = selectedItem ?? displayItems[0] ?? null;
    return (
      <div className="flex-1 flex flex-col min-h-0">
        <div className="flex-1 flex min-h-0">
          {/* Main Center Stage */}
          <div className="flex-1 flex flex-col items-center justify-center p-6 min-w-0 bg-black/[0.03] dark:bg-black/20">
            {!active ? (
              <span className="text-[12.5px] text-[var(--nova-ink-muted)]">No items in view</span>
            ) : active.node?.mimeType.startsWith('image/') ? (
              <img
                src={active.node.content}
                alt={active.name}
                className="max-h-full max-w-full rounded-[10px] shadow-xl object-contain border border-[var(--nova-border-subtle)]"
              />
            ) : active.node &&
              active.node.type === 'file' &&
              !active.node.mimeType.startsWith('audio/') ? (
              <div className="w-full max-w-md max-h-full overflow-y-auto rounded-[11px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] p-4 shadow-lg text-left">
                <div className="text-[11px] font-semibold text-[var(--nova-ink-muted)] mb-2 flex items-center justify-between">
                  <span>{active.name}</span>
                  <span>{active.kindLabel}</span>
                </div>
                <pre className="m-0 text-[11.5px] font-mono whitespace-pre-wrap break-words opacity-85 leading-relaxed">
                  {active.node.content.slice(0, 800)}
                </pre>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <FinderItemGlyph item={active} size={96} />
                <div className="text-[15px] font-semibold">{active.name}</div>
                <div className="text-[12px] text-[var(--nova-ink-muted)]">{active.kindLabel}</div>
              </div>
            )}
          </div>

          {/* Right Metadata Inspector */}
          {active && (
            <aside className="w-[220px] border-l border-[var(--nova-border-subtle)] p-3.5 overflow-y-auto shrink-0 space-y-3 text-[12px]">
              <div>
                <div className="font-semibold text-[13.5px] break-all">{active.name}</div>
                <div className="text-[11.5px] text-[var(--nova-ink-muted)]">
                  {active.kindLabel} {!active.isFolder ? `• ${active.sizeFormatted}` : ''}
                </div>
              </div>
              <div className="border-t border-[var(--nova-border-subtle)] pt-2.5 space-y-1.5 text-[11.5px]">
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--nova-ink-muted)]">Created</span>
                  <span className="nova-tabular text-right">{formatMacDate(active.createdAt)}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span className="text-[var(--nova-ink-muted)]">Modified</span>
                  <span className="nova-tabular text-right">{formatMacDate(active.updatedAt)}</span>
                </div>
              </div>
              <div className="pt-1 flex gap-1.5">
                <button
                  type="button"
                  onClick={() => openItem(active)}
                  className="flex-1 py-1.5 rounded-[7px] bg-[#007AFF] text-white font-medium text-[12px]"
                >
                  Open
                </button>
                {active.node?.type === 'file' && !active.node.trashed && (
                  <button
                    type="button"
                    onClick={() => setQuickLookPath(active.node!.path)}
                    title="Quick Look (Space)"
                    className="px-2.5 py-1.5 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)]"
                  >
                    <Eye size={13} />
                  </button>
                )}
              </div>
            </aside>
          )}
        </div>

        {/* Bottom Filmstrip */}
        <div className="h-[74px] border-t border-[var(--nova-border-subtle)] px-4 flex items-center gap-2.5 overflow-x-auto shrink-0 bg-[var(--nova-item-hover)]/40">
          {displayItems.map((item) => {
            const isCurrent = active?.key === item.key;
            return (
              <button
                key={item.key}
                type="button"
                data-finder-item
                onClick={() => setSelectedKey(item.key)}
                onDoubleClick={() => openItem(item)}
                className={`h-[52px] w-[52px] rounded-[8px] flex items-center justify-center shrink-0 transition ${
                  isCurrent
                    ? 'ring-2 ring-[#007AFF] bg-[var(--nova-item-active)] scale-105'
                    : 'opacity-75 hover:opacity-100 hover:bg-[var(--nova-item-hover)]'
                }`}
                title={item.name}
              >
                <FinderItemGlyph item={item} size={38} />
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div
      tabIndex={0}
      onKeyDown={(e) => {
        if (renamingPath) return;
        if (e.key === ' ' && selectedItem?.node?.type === 'file' && !selectedItem.node.trashed) {
          e.preventDefault();
          setQuickLookPath(selectedItem.node.path);
        }
      }}
      className="relative flex h-full w-full text-[13px] outline-none select-none overflow-hidden"
    >
      {/* Floating Inset macOS 27 Liquid Glass Sidebar */}
      <aside className="w-[196px] m-2 mr-0 rounded-[11px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] backdrop-blur-xl p-2 flex flex-col gap-3 overflow-y-auto shrink-0 shadow-[inset_0_0.5px_0_rgba(255,255,255,0.28)]">
        {/* Favorites */}
        <div>
          <div className="px-2 pb-1 text-[11px] font-semibold text-[var(--nova-ink-muted)]">
            Favorites
          </div>
          <div className="space-y-0.5">
            {[
              { label: 'Recents', icon: Clock, view: { type: 'recents' } as SpecialView },
              {
                label: 'Applications',
                icon: AppWindow,
                view: { type: 'applications' } as SpecialView,
              },
              {
                label: 'Desktop',
                icon: Monitor,
                view: { type: 'dir', path: '/Users/nova/Desktop' } as SpecialView,
              },
              {
                label: 'Documents',
                icon: FileText,
                view: { type: 'dir', path: '/Users/nova/Documents' } as SpecialView,
              },
              {
                label: 'Downloads',
                icon: Download,
                view: { type: 'dir', path: '/Users/nova/Downloads' } as SpecialView,
              },
              {
                label: 'Pictures',
                icon: ImageIcon,
                view: { type: 'dir', path: '/Users/nova/Pictures' } as SpecialView,
              },
              {
                label: 'Music',
                icon: Music,
                view: { type: 'dir', path: '/Users/nova/Music' } as SpecialView,
              },
            ].map((fav) => {
              const Icon = fav.icon;
              const active = viewsEqual(currentView, fav.view);
              return (
                <button
                  key={fav.label}
                  type="button"
                  onClick={() => navigateTo(fav.view)}
                  onDragOver={(e) => {
                    if (fav.view.type === 'dir') e.preventDefault();
                  }}
                  onDrop={(e) => {
                    if (fav.view.type === 'dir') {
                      e.preventDefault();
                      const src = e.dataTransfer.getData('text/nova-vfs-path');
                      if (src) move(src, fav.view.path);
                    }
                  }}
                  className={`w-full flex items-center gap-2.5 px-2 py-[5px] rounded-[7px] text-[13px] text-left transition ${
                    active
                      ? 'bg-[var(--nova-item-active)] font-medium text-[var(--nova-ink-primary)] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.2)]'
                      : 'hover:bg-[var(--nova-item-hover)] text-[var(--nova-ink-secondary)]'
                  }`}
                >
                  <Icon size={15} strokeWidth={2} className="text-[#007AFF] shrink-0" />
                  <span className="truncate">{fav.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* iCloud */}
        <div>
          <div className="px-2 pb-1 text-[11px] font-semibold text-[var(--nova-ink-muted)]">
            iCloud
          </div>
          <button
            type="button"
            onClick={() => navigateTo({ type: 'dir', path: '/Users/nova/iCloud Drive' })}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const src = e.dataTransfer.getData('text/nova-vfs-path');
              if (src) move(src, '/Users/nova/iCloud Drive');
            }}
            className={`w-full flex items-center gap-2.5 px-2 py-[5px] rounded-[7px] text-[13px] text-left transition ${
              viewsEqual(currentView, { type: 'dir', path: '/Users/nova/iCloud Drive' })
                ? 'bg-[var(--nova-item-active)] font-medium text-[var(--nova-ink-primary)]'
                : 'hover:bg-[var(--nova-item-hover)] text-[var(--nova-ink-secondary)]'
            }`}
          >
            <Cloud size={15} strokeWidth={2} className="text-[#007AFF] shrink-0" />
            <span className="truncate">iCloud Drive</span>
          </button>
        </div>

        {/* Locations */}
        <div>
          <div className="px-2 pb-1 text-[11px] font-semibold text-[var(--nova-ink-muted)]">
            Locations
          </div>
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => navigateTo({ type: 'dir', path: '/' })}
              className={`w-full flex items-center gap-2.5 px-2 py-[5px] rounded-[7px] text-[13px] text-left transition ${
                viewsEqual(currentView, { type: 'dir', path: '/' })
                  ? 'bg-[var(--nova-item-active)] font-medium text-[var(--nova-ink-primary)]'
                  : 'hover:bg-[var(--nova-item-hover)] text-[var(--nova-ink-secondary)]'
              }`}
            >
              <HardDrive size={15} strokeWidth={2} className="text-slate-400 shrink-0" />
              <span className="truncate">Macintosh HD</span>
            </button>

            <button
              type="button"
              onClick={() => navigateTo({ type: 'trash' })}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const src = e.dataTransfer.getData('text/nova-vfs-path');
                if (src) moveToTrash(src);
              }}
              className={`w-full flex items-center justify-between gap-2 px-2 py-[5px] rounded-[7px] text-[13px] text-left transition ${
                currentView.type === 'trash'
                  ? 'bg-[var(--nova-item-active)] font-medium text-[var(--nova-ink-primary)]'
                  : 'hover:bg-[var(--nova-item-hover)] text-[var(--nova-ink-secondary)]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Trash2 size={15} strokeWidth={2} className="text-slate-400 shrink-0" />
                <span className="truncate">Trash</span>
              </span>
              {listTrash().length > 0 && (
                <span className="text-[10.5px] px-1.5 rounded-full bg-[var(--nova-item-hover)] nova-tabular text-[var(--nova-ink-muted)]">
                  {listTrash().length}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Tags */}
        <div>
          <div className="px-2 pb-1 text-[11px] font-semibold text-[var(--nova-ink-muted)]">
            Tags
          </div>
          <div className="space-y-0.5">
            {MACOS_TAGS.map((tag) => {
              const tagView: SpecialView = {
                type: 'tag',
                tagId: tag.id,
                label: tag.label,
                color: tag.color,
              };
              const active = viewsEqual(currentView, tagView);
              return (
                <button
                  key={tag.id}
                  type="button"
                  onClick={() => navigateTo(tagView)}
                  className={`w-full flex items-center gap-2.5 px-2 py-[4.5px] rounded-[7px] text-[13px] text-left transition ${
                    active
                      ? 'bg-[var(--nova-item-active)] font-medium text-[var(--nova-ink-primary)]'
                      : 'hover:bg-[var(--nova-item-hover)] text-[var(--nova-ink-secondary)]'
                  }`}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full shrink-0 shadow-inner"
                    style={{ backgroundColor: tag.color }}
                  />
                  <span className="truncate">{tag.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Right Pane */}
      <div className="flex-1 flex flex-col min-w-0 h-full">
        {/* Unified macOS Finder Toolbar */}
        <header className="h-[46px] px-3 flex items-center justify-between gap-2 border-b border-[var(--nova-border-subtle)] shrink-0">
          {/* Back / Forward + Bold Folder Name */}
          <div className="flex items-center gap-1 min-w-0">
            <div className="flex items-center rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] p-[1px]">
              <button
                type="button"
                onClick={goBack}
                disabled={!canGoBack}
                title="Back"
                className="h-6 w-6 rounded-[5px] flex items-center justify-center enabled:hover:bg-[var(--nova-item-active)] disabled:opacity-30 transition"
              >
                <ChevronLeft size={15} />
              </button>
              <button
                type="button"
                onClick={goForward}
                disabled={!canGoForward}
                title="Forward"
                className="h-6 w-6 rounded-[5px] flex items-center justify-center enabled:hover:bg-[var(--nova-item-active)] disabled:opacity-30 transition"
              >
                <ChevronRight size={15} />
              </button>
            </div>
            <span className="ml-2 text-[14px] font-semibold tracking-[-0.01em] truncate">
              {currentTitle}
            </span>
          </div>

          {/* Segmented View Control + New Folder + Action (⋯) + Search */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center p-[2px] rounded-[8px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)]">
              <button
                type="button"
                onClick={() => setViewMode('icons')}
                title="as Icons (⌘1)"
                className={`h-6 px-2 rounded-[6px] flex items-center justify-center transition ${
                  viewMode === 'icons'
                    ? 'bg-[var(--nova-item-active)] shadow-sm text-[var(--nova-ink-primary)]'
                    : 'text-[var(--nova-ink-muted)] hover:text-[var(--nova-ink-primary)]'
                }`}
              >
                <LayoutGrid size={13.5} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title="as List (⌘2)"
                className={`h-6 px-2 rounded-[6px] flex items-center justify-center transition ${
                  viewMode === 'list'
                    ? 'bg-[var(--nova-item-active)] shadow-sm text-[var(--nova-ink-primary)]'
                    : 'text-[var(--nova-ink-muted)] hover:text-[var(--nova-ink-primary)]'
                }`}
              >
                <List size={13.5} />
              </button>
              <button
                type="button"
                data-testid="files-dual-pane-btn"
                onClick={() => setViewMode('columns')}
                title="as Columns (⌘3)"
                className={`h-6 px-2 rounded-[6px] flex items-center justify-center transition ${
                  viewMode === 'columns'
                    ? 'bg-[var(--nova-item-active)] shadow-sm text-[var(--nova-ink-primary)]'
                    : 'text-[var(--nova-ink-muted)] hover:text-[var(--nova-ink-primary)]'
                }`}
              >
                <Columns3 size={13.5} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('gallery')}
                title="as Gallery (⌘4)"
                className={`h-6 px-2 rounded-[6px] flex items-center justify-center transition ${
                  viewMode === 'gallery'
                    ? 'bg-[var(--nova-item-active)] shadow-sm text-[var(--nova-ink-primary)]'
                    : 'text-[var(--nova-ink-muted)] hover:text-[var(--nova-ink-primary)]'
                }`}
              >
                <GalleryThumbnails size={13.5} />
              </button>
            </div>

            <button
              type="button"
              onClick={createNewFolder}
              disabled={currentView.type !== 'dir' || currentView.path === '/'}
              title="New Folder"
              className="h-7 w-7 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] flex items-center justify-center enabled:hover:bg-[var(--nova-item-active)] disabled:opacity-35 transition"
            >
              <FolderPlus size={14} />
            </button>

            {/* Action (⋯) Menu */}
            <div ref={actionMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setActionMenuOpen((v) => !v)}
                title="Perform tasks with the selected item"
                className="h-7 w-7 rounded-[7px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] hover:bg-[var(--nova-item-active)] flex items-center justify-center transition"
              >
                <MoreHorizontal size={14} />
              </button>

              {actionMenuOpen && (
                <div className="nova-glass-popover absolute right-0 top-8 w-52 p-1.5 z-50 text-[12.5px]">
                  <button
                    type="button"
                    onClick={() => {
                      createNewFolder();
                      setActionMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1 rounded-[6px] hover:bg-[#007AFF] hover:text-white text-left"
                  >
                    <span>New Folder</span>
                    <span className="text-[11px] opacity-60">⇧⌘N</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      createNewTextFile();
                      setActionMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1 rounded-[6px] hover:bg-[#007AFF] hover:text-white text-left"
                  >
                    <span>New Document</span>
                  </button>
                  <div className="my-1 border-t border-[var(--nova-border-subtle)]" />
                  <button
                    type="button"
                    disabled={!selectedItem}
                    onClick={() => {
                      if (selectedItem) setInfoTarget(selectedItem);
                      setActionMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1 rounded-[6px] enabled:hover:bg-[#007AFF] enabled:hover:text-white disabled:opacity-40 text-left"
                  >
                    <span>Get Info</span>
                    <span className="text-[11px] opacity-60">⌘I</span>
                  </button>
                  <button
                    type="button"
                    disabled={!selectedItem?.node || selectedItem.node.type !== 'file'}
                    onClick={() => {
                      if (selectedItem?.node) setQuickLookPath(selectedItem.node.path);
                      setActionMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1 rounded-[6px] enabled:hover:bg-[#007AFF] enabled:hover:text-white disabled:opacity-40 text-left"
                  >
                    <span>Quick Look</span>
                    <span className="text-[11px] opacity-60">Space</span>
                  </button>
                  <button
                    type="button"
                    disabled={!selectedItem?.node || selectedItem.node.trashed}
                    onClick={() => {
                      if (selectedItem?.node) {
                        copy(
                          selectedItem.node.path,
                          selectedItem.node.parentPath ?? '/Users/nova/Desktop'
                        );
                      }
                      setActionMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1 rounded-[6px] enabled:hover:bg-[#007AFF] enabled:hover:text-white disabled:opacity-40 text-left"
                  >
                    <span>Duplicate</span>
                    <span className="text-[11px] opacity-60">⌘D</span>
                  </button>
                  <button
                    type="button"
                    disabled={!selectedItem?.node || selectedItem.node.trashed}
                    onClick={() => {
                      if (selectedItem?.node) {
                        setRenamingPath(selectedItem.node.path);
                        setRenameDraft(selectedItem.node.name);
                      }
                      setActionMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1 rounded-[6px] enabled:hover:bg-[#007AFF] enabled:hover:text-white disabled:opacity-40 text-left"
                  >
                    <span>Rename</span>
                  </button>
                  {selectedItem?.node && !selectedItem.node.trashed && (
                    <>
                      <div className="my-1 border-t border-[var(--nova-border-subtle)]" />
                      <div className="px-2.5 py-1 flex items-center justify-between">
                        {MACOS_TAGS.map((t) => (
                          <button
                            key={t.id}
                            type="button"
                            title={`Tag ${t.label}`}
                            onClick={() => toggleNodeTag(selectedItem.node!, t.id)}
                            className={`h-3.5 w-3.5 rounded-full transition ${
                              selectedItem.tags.includes(t.id)
                                ? 'ring-2 ring-[#007AFF] scale-110'
                                : 'opacity-75 hover:opacity-100'
                            }`}
                            style={{ backgroundColor: t.color }}
                          />
                        ))}
                      </div>
                    </>
                  )}
                  <div className="my-1 border-t border-[var(--nova-border-subtle)]" />
                  <button
                    type="button"
                    disabled={!selectedItem?.node || selectedItem.node.trashed}
                    onClick={() => {
                      if (selectedItem?.node) moveToTrash(selectedItem.node.path);
                      setActionMenuOpen(false);
                    }}
                    className="w-full flex items-center justify-between px-2.5 py-1 rounded-[6px] text-[#FF3B30] enabled:hover:bg-[#FF3B30] enabled:hover:text-white disabled:opacity-40 text-left"
                  >
                    <span>Move to Trash</span>
                    <span className="text-[11px] opacity-75">⌘⌫</span>
                  </button>
                </div>
              )}
            </div>

            {/* Compact macOS Search Field */}
            <div className="relative w-44">
              <Search
                size={13}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--nova-ink-muted)] pointer-events-none"
              />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search"
                className="nova-input w-full h-7 pl-7 pr-6 text-[12px] rounded-[7px]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-[var(--nova-item-hover)]"
                >
                  <X size={11} />
                </button>
              )}
            </div>
          </div>
        </header>

        {/* Trash Banner */}
        {currentView.type === 'trash' && (
          <div className="h-8 px-3.5 flex items-center justify-between border-b border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)] text-[12px] shrink-0">
            <span className="text-[var(--nova-ink-muted)]">
              Items moved to the Trash can be restored or permanently removed.
            </span>
            <div className="flex items-center gap-2">
              {selectedItem?.node?.trashed && (
                <button
                  type="button"
                  onClick={() => restoreFromTrash(selectedItem.node!.id)}
                  className="px-2.5 py-0.5 rounded-[6px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-active)] hover:brightness-105 text-[11.5px] font-medium flex items-center gap-1"
                >
                  <RotateCcw size={11} /> Put Back
                </button>
              )}
              <button
                type="button"
                disabled={displayItems.length === 0}
                onClick={emptyTrash}
                className="px-2.5 py-0.5 rounded-[6px] border border-[var(--nova-border-subtle)] bg-[var(--nova-item-active)] enabled:hover:brightness-105 disabled:opacity-40 text-[11.5px] font-medium"
              >
                Empty…
              </button>
            </div>
          </div>
        )}

        {/* Active View Surface */}
        <div
          onClick={(e) => {
            if (!(e.target as HTMLElement).closest('[data-finder-item]')) {
              setSelectedKey(null);
            }
          }}
          onContextMenu={openBackgroundContextMenu}
          onDragOver={(e) => {
            if (activeDirPath && activeDirPath !== '/') e.preventDefault();
          }}
          onDrop={(e) => {
            if (!activeDirPath || activeDirPath === '/') return;
            e.preventDefault();
            const draggedPath = e.dataTransfer.getData('text/nova-vfs-path');
            if (draggedPath && draggedPath !== activeDirPath) {
              move(draggedPath, activeDirPath);
            }
          }}
          className="flex-1 flex flex-col min-h-0 overflow-hidden"
        >
          {viewMode === 'columns' ? (
            renderMillerColumns()
          ) : viewMode === 'gallery' ? (
            renderGalleryView()
          ) : viewMode === 'list' ? (
            <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
              {/* Sortable macOS List Column Headers */}
              <div className="sticky top-0 z-10 h-7 px-3 grid grid-cols-[minmax(190px,1fr)_150px_86px_135px] items-center border-b border-[var(--nova-border-subtle)] bg-[rgb(var(--nova-surface-rgb))]/90 backdrop-blur-md text-[11.5px] font-medium text-[var(--nova-ink-muted)] shrink-0">
                {(
                  [
                    { id: 'name', label: 'Name' },
                    { id: 'date', label: 'Date Modified' },
                    { id: 'size', label: 'Size' },
                    { id: 'kind', label: 'Kind' },
                  ] as Array<{ id: SortField; label: string }>
                ).map((col) => (
                  <button
                    key={col.id}
                    type="button"
                    onClick={() => handleSortClick(col.id)}
                    className={`flex items-center gap-1 text-left hover:text-[var(--nova-ink-primary)] ${
                      col.id === 'size' ? 'justify-end pr-3' : ''
                    }`}
                  >
                    <span>{col.label}</span>
                    {sortField === col.id && (
                      <span className="text-[10px]">{sortDir === 'asc' ? '▴' : '▾'}</span>
                    )}
                  </button>
                ))}
              </div>

              {displayItems.length === 0 ? (
                <div className="flex-1 flex items-center justify-center text-[12.5px] text-[var(--nova-ink-muted)]">
                  {currentView.type === 'trash' ? 'Trash is empty' : 'No items'}
                </div>
              ) : (
                <div className="divide-y divide-[var(--nova-border-subtle)]/35">
                  {displayItems.map((item, idx) => {
                    const isSelected = selectedKey === item.key;
                    const tagDots = resolveItemTagColors(item.tags);
                    return (
                      <div
                        key={item.key}
                        data-finder-item
                        draggable={Boolean(item.node && !item.node.trashed)}
                        onDragStart={(e) => {
                          if (item.node) {
                            e.dataTransfer.setData('text/nova-vfs-path', item.node.path);
                            e.dataTransfer.setData('text/plain', item.node.path);
                          }
                        }}
                        onDragOver={(e) => {
                          if (item.node?.type === 'folder' && !item.node.trashed) {
                            e.preventDefault();
                          }
                        }}
                        onDrop={(e) => {
                          if (item.node?.type === 'folder' && !item.node.trashed) {
                            e.preventDefault();
                            e.stopPropagation();
                            const src = e.dataTransfer.getData('text/nova-vfs-path');
                            if (src && src !== item.node.path) move(src, item.node.path);
                          }
                        }}
                        onClick={() => setSelectedKey(item.key)}
                        onDoubleClick={() => openItem(item)}
                        onContextMenu={(e) => openItemContextMenu(e, item)}
                        className={`h-[27px] px-3 grid grid-cols-[minmax(190px,1fr)_150px_86px_135px] items-center text-[12.5px] cursor-default ${
                          isSelected
                            ? 'bg-[#007AFF] text-white'
                            : idx % 2 === 1
                              ? 'bg-[var(--nova-item-hover)]/45 hover:bg-[var(--nova-item-hover)]'
                              : 'hover:bg-[var(--nova-item-hover)]'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0 pr-2">
                          <FinderItemGlyph item={item} size={17} />
                          {item.node && renamingPath === item.node.path ? (
                            <input
                              autoFocus
                              value={renameDraft}
                              onChange={(e) => setRenameDraft(e.target.value)}
                              onBlur={() => commitRename(item.node!.path)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(item.node!.path);
                                if (e.key === 'Escape') setRenamingPath(null);
                              }}
                              className="nova-input px-1.5 py-0 text-[12px] h-5 w-44 text-[var(--nova-ink-primary)]"
                            />
                          ) : (
                            <span className="truncate font-normal">{item.name}</span>
                          )}
                          {tagDots.length > 0 && (
                            <span className="flex items-center gap-1 ml-1 shrink-0">
                              {tagDots.map((t) => (
                                <span
                                  key={t.id}
                                  className="h-2 w-2 rounded-full border border-black/20"
                                  style={{ backgroundColor: t.color }}
                                />
                              ))}
                            </span>
                          )}
                        </div>
                        <div
                          className={`text-[11.5px] nova-tabular truncate ${
                            isSelected ? 'text-white/90' : 'text-[var(--nova-ink-muted)]'
                          }`}
                        >
                          {formatMacDate(item.updatedAt)}
                        </div>
                        <div
                          className={`text-[11.5px] nova-tabular text-right pr-3 ${
                            isSelected ? 'text-white/90' : 'text-[var(--nova-ink-muted)]'
                          }`}
                        >
                          {item.sizeFormatted}
                        </div>
                        <div
                          className={`text-[11.5px] truncate ${
                            isSelected ? 'text-white/90' : 'text-[var(--nova-ink-muted)]'
                          }`}
                        >
                          {item.kindLabel}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* Icons View */
            <div className="flex-1 overflow-y-auto p-4">
              {displayItems.length === 0 ? (
                <div className="h-full flex items-center justify-center text-[12.5px] text-[var(--nova-ink-muted)]">
                  {currentView.type === 'trash' ? 'Trash is empty' : 'Folder is empty'}
                </div>
              ) : (
                <div className="grid grid-cols-[repeat(auto-fill,minmax(96px,1fr))] gap-x-2.5 gap-y-4">
                  {displayItems.map((item) => {
                    const isSelected = selectedKey === item.key;
                    const tagDots = resolveItemTagColors(item.tags);
                    return (
                      <div
                        key={item.key}
                        data-finder-item
                        draggable={Boolean(item.node && !item.node.trashed)}
                        onDragStart={(e) => {
                          if (item.node) {
                            e.dataTransfer.setData('text/nova-vfs-path', item.node.path);
                            e.dataTransfer.setData('text/plain', item.node.path);
                          }
                        }}
                        onDragOver={(e) => {
                          if (item.node?.type === 'folder' && !item.node.trashed) {
                            e.preventDefault();
                          }
                        }}
                        onDrop={(e) => {
                          if (item.node?.type === 'folder' && !item.node.trashed) {
                            e.preventDefault();
                            e.stopPropagation();
                            const src = e.dataTransfer.getData('text/nova-vfs-path');
                            if (src && src !== item.node.path) move(src, item.node.path);
                          }
                        }}
                        onClick={() => setSelectedKey(item.key)}
                        onDoubleClick={() => openItem(item)}
                        onContextMenu={(e) => openItemContextMenu(e, item)}
                        className="flex flex-col items-center text-center cursor-default group"
                      >
                        <div
                          className={`p-2 rounded-[9px] transition ${
                            isSelected
                              ? 'bg-[var(--nova-item-active)] ring-1 ring-[var(--nova-border-subtle)]'
                              : 'group-hover:bg-[var(--nova-item-hover)]/60'
                          }`}
                        >
                          <FinderItemGlyph item={item} size={50} />
                        </div>

                        {item.node && renamingPath === item.node.path ? (
                          <input
                            autoFocus
                            value={renameDraft}
                            onChange={(e) => setRenameDraft(e.target.value)}
                            onBlur={() => commitRename(item.node!.path)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') commitRename(item.node!.path);
                              if (e.key === 'Escape') setRenamingPath(null);
                            }}
                            className="nova-input mt-1 w-full px-1 py-0.5 text-[11.5px] text-center"
                          />
                        ) : (
                          <div
                            className={`mt-1 px-1.5 py-[1px] rounded-[4px] text-[12px] leading-tight line-clamp-2 break-words max-w-full flex items-center gap-1 ${
                              isSelected
                                ? 'bg-[#007AFF] text-white font-medium'
                                : 'text-[var(--nova-ink-primary)]'
                            }`}
                          >
                            {tagDots.length > 0 && (
                              <span
                                className="h-2 w-2 rounded-full shrink-0"
                                style={{ backgroundColor: tagDots[0].color }}
                              />
                            )}
                            <span>{item.name}</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Bottom Path Bar */}
        <div className="h-[24px] px-3 flex items-center gap-1 border-t border-[var(--nova-border-subtle)] text-[11px] text-[var(--nova-ink-secondary)] overflow-x-auto shrink-0 bg-[var(--nova-item-hover)]/25">
          {pathCrumbs.map((crumb, idx) => (
            <React.Fragment key={`${crumb.label}-${idx}`}>
              {idx > 0 && <span className="opacity-45 text-[10px] mx-0.5">▸</span>}
              <button
                type="button"
                onClick={() => navigateTo(crumb.view)}
                className="flex items-center gap-1 px-1 py-0.5 rounded hover:bg-[var(--nova-item-hover)] truncate"
              >
                {crumb.isRoot ? (
                  <HardDrive size={11} className="text-slate-400 shrink-0" />
                ) : (
                  <MacFolderSvg size={12} />
                )}
                <span className="truncate">{crumb.label}</span>
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Bottom Status Bar */}
        <footer className="h-[22px] px-3 flex items-center justify-center border-t border-[var(--nova-border-subtle)] text-[11px] text-[var(--nova-ink-muted)] nova-tabular shrink-0">
          <span>
            {displayItems.length} {displayItems.length === 1 ? 'item' : 'items'}
            {selectedItem ? `, "${selectedItem.name}" selected` : ''}, 418.4 GB available
          </span>
        </footer>
      </div>

      {/* macOS Finder "Get Info" Inspector Sheet */}
      {infoTarget && (
        <div
          onClick={() => setInfoTarget(null)}
          className="absolute inset-0 z-50 bg-black/20 backdrop-blur-[2px] flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="nova-glass-popover w-[300px] rounded-[12px] overflow-hidden shadow-2xl text-[12px]"
          >
            <div className="h-8 px-3 flex items-center justify-between border-b border-[var(--nova-border-subtle)] bg-[var(--nova-item-hover)]">
              <button
                type="button"
                onClick={() => setInfoTarget(null)}
                className="h-3 w-3 rounded-full bg-[#FF5F57] border border-[#E0443E]"
                title="Close Info"
              />
              <span className="font-semibold text-[12px] truncate px-2">
                {infoTarget.name} Info
              </span>
              <Info size={13} className="opacity-45" />
            </div>

            <div className="p-3.5 space-y-3">
              <div className="flex items-center gap-3 pb-2.5 border-b border-[var(--nova-border-subtle)]">
                <FinderItemGlyph item={infoTarget} size={42} />
                <div className="min-w-0 flex-1">
                  <div className="font-semibold text-[13px] truncate">{infoTarget.name}</div>
                  <div className="text-[11px] text-[var(--nova-ink-muted)]">
                    Modified {formatMacDate(infoTarget.updatedAt)}
                  </div>
                </div>
                <div className="text-[12px] font-semibold nova-tabular shrink-0">
                  {infoTarget.sizeFormatted}
                </div>
              </div>

              <div className="space-y-1.5 text-[11.5px]">
                <div className="font-semibold text-[11px] text-[var(--nova-ink-muted)] uppercase">
                  General
                </div>
                <div className="grid grid-cols-[72px_1fr] gap-y-1">
                  <span className="text-[var(--nova-ink-muted)] text-right pr-2">Kind:</span>
                  <span>{infoTarget.kindLabel}</span>
                  <span className="text-[var(--nova-ink-muted)] text-right pr-2">Size:</span>
                  <span className="nova-tabular">{infoTarget.sizeFormatted}</span>
                  <span className="text-[var(--nova-ink-muted)] text-right pr-2">Where:</span>
                  <span className="truncate">
                    {infoTarget.node?.parentPath ?? '/Applications'}
                  </span>
                  <span className="text-[var(--nova-ink-muted)] text-right pr-2">Created:</span>
                  <span className="nova-tabular">{formatMacDate(infoTarget.createdAt)}</span>
                </div>
              </div>

              {infoTarget.node && !infoTarget.node.trashed && (
                <div className="pt-2 border-t border-[var(--nova-border-subtle)]">
                  <div className="font-semibold text-[11px] text-[var(--nova-ink-muted)] uppercase mb-1.5">
                    Tags
                  </div>
                  <div className="flex items-center gap-2">
                    {MACOS_TAGS.map((t) => {
                      const active = getCombinedTags(infoTarget.node!).includes(t.id);
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => toggleNodeTag(infoTarget.node!, t.id)}
                          className={`h-4 w-4 rounded-full transition ${
                            active ? 'ring-2 ring-[#007AFF] scale-110' : 'opacity-65 hover:opacity-100'
                          }`}
                          style={{ backgroundColor: t.color }}
                          title={t.label}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
