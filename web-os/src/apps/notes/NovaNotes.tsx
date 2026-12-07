import React, { useMemo, useRef, useState } from 'react';
import {
  Folder,
  Sparkles,
  Trash2,
  SquarePen,
  CheckSquare,
  Table2,
  Share,
  Copy,
  Search,
  PanelLeft,
  RotateCcw,
  Eye,
  Edit3,
  Check,
  Hash,
  X,
} from 'lucide-react';
import { useVfsStore } from '../../core/vfs/vfsStore';
import { useOsStore } from '../../core/os/osStore';
import { useSettingsStore } from '../../core/theme/settingsStore';

interface NovaNotesProps {
  initialPath?: string;
}

type FolderFilter = 'all' | 'notes' | 'quick' | 'trash';
type FormatStyle = 'title' | 'heading' | 'subheading' | 'body' | 'mono';

function extractNoteMeta(content: string, fallbackName: string): { title: string; snippet: string } {
  const lines = content
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const rawFirst = lines[0] ?? fallbackName.replace(/\.md$/i, '');
  const cleanTitle =
    rawFirst
      .replace(/^#{1,6}\s+/, '')
      .replace(/^-\s*\[[ xX]\]\s*/, '')
      .replace(/\*\*/g, '')
      .trim() || fallbackName.replace(/\.md$/i, '');

  const rest = lines
    .slice(1)
    .find((l) => !l.startsWith('|---') && !l.startsWith('| ---'))
    ?.replace(/^#{1,6}\s+/, '')
    .replace(/^-\s*\[[ xX]\]\s*/, '☑ ')
    .replace(/^[-*]\s+/, '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .trim();

  return {
    title: cleanTitle,
    snippet: rest || 'No additional text',
  };
}

function formatNoteDate(ts: number): string {
  const d = new Date(ts);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();
  if (sameDay) {
    return d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  }
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

function formatFullTimestamp(ts: number): string {
  const d = new Date(ts);
  const datePart = d.toLocaleDateString([], {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  return `${datePart} at ${timePart}`;
}

function formatInline(text: string): React.ReactNode {
  const parts = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, i) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={i} className="font-semibold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 rounded-md bg-amber-500/15 text-amber-600 dark:text-amber-300 font-mono text-[11.5px]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

export const NovaNotes: React.FC<NovaNotesProps> = ({ initialPath }) => {
  const nodes = useVfsStore((s) => s.nodes);
  const writeFile = useVfsStore((s) => s.writeFile);
  const moveToTrash = useVfsStore((s) => s.moveToTrash);
  const restoreFromTrash = useVfsStore((s) => s.restoreFromTrash);
  const deletePermanent = useVfsStore((s) => s.deletePermanent);

  const addToDropShelf = useOsStore((s) => s.addToDropShelf);
  const copyToClipboard = useOsStore((s) => s.copyToClipboard);
  const theme = useSettingsStore((s) => s.theme);
  const isLight = theme === 'light';

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [folder, setFolder] = useState<FolderFilter>('all');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [formatMenuOpen, setFormatMenuOpen] = useState(false);
  const [viewMode, setViewMode] = useState<'edit' | 'preview'>('edit');

  const allMdFiles = useMemo(
    () =>
      nodes
        .filter(
          (n) =>
            !n.trashed &&
            n.type === 'file' &&
            (n.mimeType === 'text/markdown' || n.name.endsWith('.md'))
        )
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [nodes]
  );

  const trashedMdFiles = useMemo(
    () =>
      nodes
        .filter(
          (n) =>
            Boolean(n.trashed) &&
            n.type === 'file' &&
            (n.mimeType === 'text/markdown' || n.name.endsWith('.md'))
        )
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [nodes]
  );

  const notesFolderFiles = useMemo(
    () => allMdFiles.filter((n) => n.path.includes('/Notes/') && !/quick/i.test(n.name)),
    [allMdFiles]
  );

  const quickNotesFiles = useMemo(
    () =>
      allMdFiles.filter(
        (n) => /quick/i.test(n.name) || (n.tags && n.tags.includes('widget'))
      ),
    [allMdFiles]
  );

  const availableTags = useMemo(() => {
    const tagSet = new Set<string>();
    for (const f of allMdFiles) {
      f.tags?.forEach((t) => tagSet.add(t));
    }
    return Array.from(tagSet);
  }, [allMdFiles]);

  const filteredFiles = useMemo(() => {
    let base =
      folder === 'trash'
        ? trashedMdFiles
        : folder === 'notes'
          ? notesFolderFiles
          : folder === 'quick'
            ? quickNotesFiles
            : allMdFiles;

    if (selectedTag && folder !== 'trash') {
      base = base.filter((n) => n.tags?.includes(selectedTag));
    }

    const q = searchQuery.trim().toLowerCase();
    if (q) {
      base = base.filter(
        (n) =>
          n.name.toLowerCase().includes(q) || n.content.toLowerCase().includes(q)
      );
    }
    return base;
  }, [folder, trashedMdFiles, notesFolderFiles, quickNotesFiles, allMdFiles, selectedTag, searchQuery]);

  const [selectedPath, setSelectedPath] = useState<string>(
    initialPath ?? allMdFiles[0]?.path ?? '/Users/nova/Documents/Notes/Quick Note.md'
  );

  const activeNode = useMemo(() => {
    const exact = filteredFiles.find((f) => f.path === selectedPath);
    if (exact) return exact;
    return filteredFiles[0] ?? null;
  }, [filteredFiles, selectedPath]);

  const handleCreateNote = () => {
    const targetDir =
      folder === 'quick' ? '/Users/nova/Documents/Notes' : '/Users/nova/Documents/Notes';
    const baseLabel = folder === 'quick' ? 'Quick Note' : 'New Note';
    let idx = 1;
    let path = `${targetDir}/${baseLabel}.md`;
    while (useVfsStore.getState().stat(path)) {
      idx++;
      path = `${targetDir}/${baseLabel} ${idx}.md`;
    }
    const titleText = idx > 1 ? `${baseLabel} ${idx}` : baseLabel;
    writeFile(path, `# ${titleText}\n\n`, 'text/markdown');
    if (folder === 'trash') setFolder('all');
    setSelectedTag(null);
    setSelectedPath(path);
    setViewMode('edit');
    window.setTimeout(() => textareaRef.current?.focus(), 20);
  };

  const insertAtCursorOrTransformLine = (transform: (content: string, start: number, end: number) => { next: string; cursor: number }) => {
    if (!activeNode || activeNode.trashed) return;
    const el = textareaRef.current;
    const start = el ? el.selectionStart : activeNode.content.length;
    const end = el ? el.selectionEnd : activeNode.content.length;
    const { next, cursor } = transform(activeNode.content, start, end);
    writeFile(activeNode.path, next, 'text/markdown');
    if (viewMode !== 'edit') setViewMode('edit');
    window.setTimeout(() => {
      if (textareaRef.current) {
        textareaRef.current.focus();
        textareaRef.current.setSelectionRange(cursor, cursor);
      }
    }, 10);
  };

  const applyFormatStyle = (style: FormatStyle) => {
    setFormatMenuOpen(false);
    insertAtCursorOrTransformLine((content, start) => {
      const lineStart = content.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
      const lineEndIdx = content.indexOf('\n', start);
      const lineEnd = lineEndIdx === -1 ? content.length : lineEndIdx;
      const rawLine = content.slice(lineStart, lineEnd);
      const stripped = rawLine
        .replace(/^#{1,6}\s+/, '')
        .replace(/^`\s*|`$/g, '');

      let formatted = stripped;
      if (style === 'title') formatted = `# ${stripped || 'Title'}`;
      else if (style === 'heading') formatted = `## ${stripped || 'Heading'}`;
      else if (style === 'subheading') formatted = `### ${stripped || 'Subheading'}`;
      else if (style === 'mono') formatted = `\`${stripped || 'code'}\``;

      const next = content.slice(0, lineStart) + formatted + content.slice(lineEnd);
      return { next, cursor: lineStart + formatted.length };
    });
  };

  const handleToggleChecklistLine = () => {
    insertAtCursorOrTransformLine((content, start) => {
      const lineStart = content.lastIndexOf('\n', Math.max(0, start - 1)) + 1;
      const lineEndIdx = content.indexOf('\n', start);
      const lineEnd = lineEndIdx === -1 ? content.length : lineEndIdx;
      const rawLine = content.slice(lineStart, lineEnd);

      let updated: string;
      if (/^-\s*\[[ xX]\]\s*/.test(rawLine)) {
        updated = rawLine.replace(/^-\s*\[[ xX]\]\s*/, '');
      } else {
        const clean = rawLine.replace(/^[-*]\s+/, '');
        updated = `- [ ] ${clean || 'To-do item'}`;
      }
      const next = content.slice(0, lineStart) + updated + content.slice(lineEnd);
      return { next, cursor: lineStart + updated.length };
    });
  };

  const handleInsertTable = () => {
    const tableSnippet = `\n| Column 1 | Column 2 | Status |\n| --- | --- | --- |\n| Design Review | Liquid Glass | Done |\n| QA Pass | macOS 27 | In Progress |\n`;
    insertAtCursorOrTransformLine((content, start, end) => {
      const next = content.slice(0, start) + tableSnippet + content.slice(end);
      return { next, cursor: start + tableSnippet.length };
    });
  };

  const toggleChecklistItemAtLine = (lineIndex: number) => {
    if (!activeNode || activeNode.trashed) return;
    const lines = activeNode.content.split('\n');
    const target = lines[lineIndex];
    if (typeof target !== 'string') return;
    if (/^-\s*\[\s\]/.test(target)) {
      lines[lineIndex] = target.replace(/^-\s*\[\s\]/, '- [x]');
    } else if (/^-\s*\[[xX]\]/.test(target)) {
      lines[lineIndex] = target.replace(/^-\s*\[[xX]\]/, '- [ ]');
    }
    writeFile(activeNode.path, lines.join('\n'), 'text/markdown');
  };

  const checklistIndices = useMemo(() => {
    if (!activeNode) return [];
    return activeNode.content
      .split('\n')
      .map((line, idx) => ({ line, idx }))
      .filter(({ line }) => /^-\s*\[[ xX]\]\s*/.test(line));
  }, [activeNode]);

  const renderRichNoteBody = (md: string) => {
    const lines = md.split('\n');
    const elements: React.ReactNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Markdown table block detection
      if (line.trim().startsWith('|') && i + 1 < lines.length && /^\|\s*[-:]+/.test(lines[i + 1].trim())) {
        const headerCells = line
          .trim()
          .replace(/^\||\|$/g, '')
          .split('|')
          .map((c) => c.trim());
        i += 2; // skip header + separator
        const rows: string[][] = [];
        while (i < lines.length && lines[i].trim().startsWith('|')) {
          rows.push(
            lines[i]
              .trim()
              .replace(/^\||\|$/g, '')
              .split('|')
              .map((c) => c.trim())
          );
          i++;
        }
        elements.push(
          <div
            key={`tbl-${i}`}
            className={`my-3 overflow-hidden rounded-lg border ${
              isLight ? 'border-black/12 bg-black/[0.015]' : 'border-white/14 bg-white/[0.03]'
            }`}
          >
            <table className="w-full border-collapse text-left text-[12.5px]">
              <thead>
                <tr className={isLight ? 'bg-black/[0.04]' : 'bg-white/[0.06]'}>
                  {headerCells.map((hc, cIdx) => (
                    <th
                      key={cIdx}
                      className={`px-3 py-1.5 font-semibold border-b ${
                        isLight ? 'border-black/10' : 'border-white/10'
                      }`}
                    >
                      {hc}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((row, rIdx) => (
                  <tr
                    key={rIdx}
                    className={
                      rIdx < rows.length - 1
                        ? isLight
                          ? 'border-b border-black/8'
                          : 'border-b border-white/8'
                        : ''
                    }
                  >
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="px-3 py-1.5">
                        {formatInline(cell)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
        continue;
      }

      const lineIdx = i;
      if (line.startsWith('# ')) {
        elements.push(
          <h1 key={lineIdx} className="text-[22px] font-bold tracking-tight mt-1 mb-2">
            {line.slice(2)}
          </h1>
        );
      } else if (line.startsWith('## ')) {
        elements.push(
          <h2 key={lineIdx} className="text-[16px] font-semibold tracking-tight mt-4 mb-1.5">
            {line.slice(3)}
          </h2>
        );
      } else if (line.startsWith('### ')) {
        elements.push(
          <h3 key={lineIdx} className="text-[14px] font-semibold mt-3 mb-1 opacity-90">
            {line.slice(4)}
          </h3>
        );
      } else if (/^-\s*\[[ xX]\]\s*/.test(line)) {
        const checked = /^-\s*\[[xX]\]/.test(line);
        const text = line.replace(/^-\s*\[[ xX]\]\s*/, '');
        elements.push(
          <div
            key={lineIdx}
            onClick={() => toggleChecklistItemAtLine(lineIdx)}
            className="flex items-start gap-2.5 my-1.5 cursor-pointer group select-none"
          >
            <span
              className={`mt-0.5 h-4 w-4 rounded-full flex items-center justify-center border transition ${
                checked
                  ? 'bg-[#F59E0B] border-[#F59E0B] text-white'
                  : isLight
                    ? 'border-black/30 group-hover:border-[#F59E0B]'
                    : 'border-white/35 group-hover:border-[#F59E0B]'
              }`}
            >
              {checked && <Check size={10} strokeWidth={3} />}
            </span>
            <span className={`text-[13.5px] leading-relaxed ${checked ? 'line-through opacity-50' : ''}`}>
              {formatInline(text)}
            </span>
          </div>
        );
      } else if (line.startsWith('- ') || line.startsWith('* ')) {
        elements.push(
          <li key={lineIdx} className="ml-5 list-disc text-[13.5px] leading-relaxed my-1">
            {formatInline(line.slice(2))}
          </li>
        );
      } else if (/^\d+\.\s/.test(line)) {
        elements.push(
          <li key={lineIdx} className="ml-5 list-decimal text-[13.5px] leading-relaxed my-1">
            {formatInline(line.replace(/^\d+\.\s/, ''))}
          </li>
        );
      } else if (!line.trim()) {
        elements.push(<div key={lineIdx} className="h-2.5" />);
      } else {
        elements.push(
          <p key={lineIdx} className="text-[13.5px] leading-relaxed my-1">
            {formatInline(line)}
          </p>
        );
      }
      i++;
    }
    return elements;
  };

  return (
    <div
      className={`flex h-full text-[13px] select-none ${
        isLight ? 'bg-[#F5F5F7]/70 text-[#1D1D1F]' : 'bg-[#18181B]/75 text-[#F5F5F7]'
      }`}
    >
      {/* Column 1: Inset Floating Liquid Glass Folders Sidebar */}
      {sidebarOpen && (
        <aside
          className={`w-[184px] m-2 mr-0 rounded-[11px] p-2.5 flex flex-col justify-between shrink-0 backdrop-blur-2xl border ${
            isLight
              ? 'bg-white/65 border-black/[0.08] shadow-[0_2px_10px_rgba(0,0,0,0.04)]'
              : 'bg-white/[0.05] border-white/[0.10] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.18)]'
          }`}
        >
          <div className="space-y-4 overflow-y-auto">
            <div>
              <div className="px-2 mb-1 text-[11px] font-semibold tracking-tight opacity-50">
                iCloud
              </div>
              <div className="space-y-0.5">
                {[
                  {
                    id: 'all' as const,
                    label: 'All iCloud',
                    count: allMdFiles.length,
                    icon: Folder,
                  },
                  {
                    id: 'notes' as const,
                    label: 'Notes',
                    count: notesFolderFiles.length,
                    icon: Folder,
                  },
                  {
                    id: 'quick' as const,
                    label: 'Quick Notes',
                    count: quickNotesFiles.length,
                    icon: Sparkles,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  const active = folder === item.id && !selectedTag;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setFolder(item.id);
                        setSelectedTag(null);
                      }}
                      className={`w-full flex items-center justify-between px-2 py-1.5 rounded-[7px] text-[12.5px] transition ${
                        active
                          ? isLight
                            ? 'bg-black/[0.08] font-semibold'
                            : 'bg-white/[0.12] font-semibold'
                          : isLight
                            ? 'hover:bg-black/[0.04]'
                            : 'hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Icon size={14} className="text-[#F59E0B] shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </span>
                      <span className="text-[11px] opacity-50 nova-tabular">{item.count}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {availableTags.length > 0 && (
              <div>
                <div className="px-2 mb-1.5 text-[11px] font-semibold tracking-tight opacity-50">
                  Tags
                </div>
                <div className="flex flex-wrap gap-1 px-1.5">
                  {availableTags.map((tag) => {
                    const active = selectedTag === tag;
                    return (
                      <button
                        key={tag}
                        onClick={() => {
                          setFolder('all');
                          setSelectedTag(active ? null : tag);
                        }}
                        className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md text-[11px] font-medium transition ${
                          active
                            ? 'bg-[#F59E0B] text-white'
                            : isLight
                              ? 'bg-black/[0.06] text-black/75 hover:bg-black/[0.1]'
                              : 'bg-white/[0.08] text-white/80 hover:bg-white/[0.14]'
                        }`}
                      >
                        <Hash size={10} />
                        {tag}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div
            className={`pt-2 border-t ${
              isLight ? 'border-black/[0.07]' : 'border-white/[0.08]'
            }`}
          >
            <button
              onClick={() => {
                setFolder('trash');
                setSelectedTag(null);
              }}
              className={`w-full flex items-center justify-between px-2 py-1.5 rounded-[7px] text-[12.5px] transition ${
                folder === 'trash'
                  ? isLight
                    ? 'bg-black/[0.08] font-semibold'
                    : 'bg-white/[0.12] font-semibold'
                  : isLight
                    ? 'hover:bg-black/[0.04]'
                    : 'hover:bg-white/[0.06]'
              }`}
            >
              <span className="flex items-center gap-2 truncate">
                <Trash2 size={14} className="text-[#F59E0B] shrink-0" />
                <span className="truncate">Recently Deleted</span>
              </span>
              <span className="text-[11px] opacity-50 nova-tabular">
                {trashedMdFiles.length}
              </span>
            </button>
          </div>
        </aside>
      )}

      {/* Column 2: Chronological Notes List */}
      <div
        className={`w-[232px] shrink-0 flex flex-col border-r ${
          isLight ? 'border-black/[0.08]' : 'border-white/[0.08]'
        }`}
      >
        <div className="p-2.5 pb-2 space-y-2">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setSidebarOpen((v) => !v)}
                title="Toggle Folders Sidebar"
                className={`p-1 rounded-md transition ${
                  isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
                }`}
              >
                <PanelLeft size={14} className="opacity-70" />
              </button>
              <span className="font-semibold text-[13px] truncate">
                {selectedTag
                  ? `#${selectedTag}`
                  : folder === 'all'
                    ? 'All iCloud'
                    : folder === 'notes'
                      ? 'Notes'
                      : folder === 'quick'
                        ? 'Quick Notes'
                        : 'Recently Deleted'}
              </span>
            </div>
            <span className="text-[11px] opacity-45 nova-tabular">{filteredFiles.length}</span>
          </div>

          {/* macOS Search Input */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[8px] border ${
              isLight
                ? 'bg-black/[0.04] border-black/[0.08]'
                : 'bg-white/[0.06] border-white/[0.08]'
            }`}
          >
            <Search size={12} className="opacity-45 shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent outline-none text-[12px] placeholder:opacity-45"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="opacity-50 hover:opacity-90">
                <X size={11} />
              </button>
            )}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
          {filteredFiles.length === 0 ? (
            <div className="py-10 text-center text-[12px] opacity-45 px-4">
              No Notes
            </div>
          ) : (
            filteredFiles.map((file) => {
              const active = activeNode?.id === file.id;
              const meta = extractNoteMeta(file.content, file.name);
              const folderLabel = file.path.includes('/Notes')
                ? /quick/i.test(file.name)
                  ? 'Quick Notes'
                  : 'Notes'
                : file.parentPath?.split('/').pop() || 'iCloud';

              return (
                <button
                  key={file.id}
                  onClick={() => setSelectedPath(file.path)}
                  className={`w-full text-left px-3 py-2.5 rounded-[9px] transition relative ${
                    active
                      ? 'bg-[#F59E0B] text-white shadow-sm'
                      : isLight
                        ? 'hover:bg-black/[0.04] text-[#1D1D1F]'
                        : 'hover:bg-white/[0.05] text-[#F5F5F7]'
                  }`}
                >
                  <div className="font-semibold text-[13px] leading-snug truncate">
                    {meta.title}
                  </div>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[11.5px]">
                    <span
                      className={`shrink-0 nova-tabular font-medium ${
                        active ? 'text-white/95' : 'opacity-65'
                      }`}
                    >
                      {formatNoteDate(file.updatedAt)}
                    </span>
                    <span className={`truncate ${active ? 'text-white/85' : 'opacity-50'}`}>
                      {meta.snippet}
                    </span>
                  </div>
                  <div
                    className={`flex items-center gap-1 mt-1 text-[10.5px] ${
                      active ? 'text-white/80' : 'opacity-40'
                    }`}
                  >
                    <Folder size={10} />
                    <span className="truncate">{folderLabel}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Column 3: Clean Paper / Dark Apple Notes Editor */}
      <div
        className={`flex-1 flex flex-col min-w-0 ${
          isLight ? 'bg-[#FFFFFF]' : 'bg-[#1E1E20]'
        }`}
      >
        {/* Apple Notes Formatting Toolbar */}
        <div
          className={`h-11 px-3.5 border-b flex items-center justify-between gap-2 shrink-0 ${
            isLight
              ? 'border-black/[0.07] bg-[#FAFAFC]/90'
              : 'border-white/[0.07] bg-[#232326]/80'
          }`}
        >
          <div className="flex items-center gap-1">
            <button
              onClick={handleCreateNote}
              title="New Note"
              className={`p-1.5 rounded-[7px] text-[#F59E0B] transition ${
                isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
              }`}
            >
              <SquarePen size={15} />
            </button>

            <span
              className={`h-4 w-[0.5px] mx-1 ${
                isLight ? 'bg-black/15' : 'bg-white/15'
              }`}
            />

            {/* Aa Typography Format Picker */}
            <div className="relative">
              <button
                disabled={!activeNode || Boolean(activeNode.trashed)}
                onClick={() => setFormatMenuOpen((o) => !o)}
                title="Paragraph Style (Aa)"
                className={`px-2 py-1 rounded-[7px] font-serif font-semibold text-[13px] transition disabled:opacity-35 ${
                  formatMenuOpen
                    ? 'bg-[#F59E0B]/20 text-[#F59E0B]'
                    : isLight
                      ? 'hover:bg-black/[0.06]'
                      : 'hover:bg-white/[0.08]'
                }`}
              >
                Aa
              </button>
              {formatMenuOpen && (
                <div
                  className={`absolute left-0 top-9 z-30 w-40 rounded-[11px] p-1.5 border backdrop-blur-2xl shadow-xl ${
                    isLight
                      ? 'bg-white/95 border-black/10 text-[#1D1D1F]'
                      : 'bg-[#2C2C2E]/95 border-white/15 text-white'
                  }`}
                >
                  {(
                    [
                      { id: 'title', label: 'Title', cls: 'text-[15px] font-bold' },
                      { id: 'heading', label: 'Heading', cls: 'text-[13.5px] font-semibold' },
                      { id: 'subheading', label: 'Subheading', cls: 'text-[12.5px] font-medium' },
                      { id: 'body', label: 'Body', cls: 'text-[12.5px]' },
                      { id: 'mono', label: 'Monostyled', cls: 'text-[12px] font-mono' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => applyFormatStyle(opt.id)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-[7px] transition ${opt.cls} ${
                        isLight
                          ? 'hover:bg-[#F59E0B] hover:text-white'
                          : 'hover:bg-[#F59E0B] hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button
              disabled={!activeNode || Boolean(activeNode.trashed)}
              onClick={handleToggleChecklistLine}
              title="Checklist (☑)"
              className={`p-1.5 rounded-[7px] transition disabled:opacity-35 ${
                isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
              }`}
            >
              <CheckSquare size={15} />
            </button>

            <button
              disabled={!activeNode || Boolean(activeNode.trashed)}
              onClick={handleInsertTable}
              title="Insert Table"
              className={`p-1.5 rounded-[7px] transition disabled:opacity-35 ${
                isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
              }`}
            >
              <Table2 size={15} />
            </button>
          </div>

          {/* Right Toolbar Actions */}
          {activeNode && (
            <div className="flex items-center gap-1">
              {/* Segmented Edit / Formatted Note View */}
              <div
                className={`flex items-center p-0.5 rounded-[8px] mr-1 ${
                  isLight ? 'bg-black/[0.06]' : 'bg-white/[0.08]'
                }`}
              >
                <button
                  onClick={() => setViewMode('edit')}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11.5px] font-medium transition ${
                    viewMode === 'edit'
                      ? isLight
                        ? 'bg-white shadow-xs text-[#1D1D1F]'
                        : 'bg-white/18 text-white'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                  title="Edit Note"
                >
                  <Edit3 size={11.5} />
                  <span>Edit</span>
                </button>
                <button
                  onClick={() => setViewMode('preview')}
                  className={`flex items-center gap-1 px-2 py-0.5 rounded-[6px] text-[11.5px] font-medium transition ${
                    viewMode === 'preview'
                      ? isLight
                        ? 'bg-white shadow-xs text-[#1D1D1F]'
                        : 'bg-white/18 text-white'
                      : 'opacity-65 hover:opacity-100'
                  }`}
                  title="Formatted Note & Checklists"
                >
                  <Eye size={11.5} />
                  <span>Reader</span>
                </button>
              </div>

              {activeNode.trashed ? (
                <>
                  <button
                    onClick={() => {
                      restoreFromTrash(activeNode.id);
                      setFolder('all');
                    }}
                    title="Recover Note"
                    className="flex items-center gap-1 px-2.5 py-1 rounded-[7px] bg-[#F59E0B] text-white text-[11.5px] font-medium"
                  >
                    <RotateCcw size={12} />
                    <span>Recover</span>
                  </button>
                  <button
                    onClick={() => deletePermanent(activeNode.id)}
                    title="Delete Permanently"
                    className="p-1.5 rounded-[7px] text-red-500 hover:bg-red-500/15"
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => copyToClipboard(activeNode.content, 'Notes')}
                    title="Copy Note"
                    className={`p-1.5 rounded-[7px] transition ${
                      isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
                    }`}
                  >
                    <Copy size={14} />
                  </button>
                  <button
                    onClick={() =>
                      addToDropShelf({
                        kind: 'file',
                        label: activeNode.name,
                        filePath: activeNode.path,
                      })
                    }
                    title="Share Note"
                    className={`p-1.5 rounded-[7px] transition ${
                      isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
                    }`}
                  >
                    <Share size={14} />
                  </button>
                  <button
                    onClick={() => moveToTrash(activeNode.path)}
                    title="Delete Note"
                    className={`p-1.5 rounded-[7px] transition hover:text-red-500 ${
                      isLight ? 'hover:bg-red-500/10' : 'hover:bg-red-500/15'
                    }`}
                  >
                    <Trash2 size={14} />
                  </button>
                </>
              )}
            </div>
          )}
        </div>

        {/* Note Paper Body */}
        {activeNode ? (
          <div
            onClick={() => {
              if (formatMenuOpen) setFormatMenuOpen(false);
            }}
            className="flex-1 flex flex-col min-h-0 overflow-hidden"
          >
            <div className="pt-2.5 pb-1 text-center text-[11px] opacity-45 select-none shrink-0">
              {formatFullTimestamp(activeNode.updatedAt)}
            </div>

            {/* Interactive Checklist Strip when in Edit Mode and checklist items exist */}
            {viewMode === 'edit' && checklistIndices.length > 0 && !activeNode.trashed && (
              <div
                className={`mx-7 mt-1.5 mb-1 px-3 py-2 rounded-[9px] border flex flex-wrap items-center gap-x-4 gap-y-1.5 ${
                  isLight
                    ? 'bg-amber-50/70 border-amber-500/20'
                    : 'bg-amber-500/[0.07] border-amber-500/20'
                }`}
              >
                {checklistIndices.map(({ line, idx }) => {
                  const checked = /^-\s*\[[xX]\]/.test(line);
                  const label = line.replace(/^-\s*\[[ xX]\]\s*/, '');
                  return (
                    <button
                      key={idx}
                      onClick={() => toggleChecklistItemAtLine(idx)}
                      className="inline-flex items-center gap-1.5 text-[12px] text-left group"
                    >
                      <span
                        className={`h-3.5 w-3.5 rounded-full flex items-center justify-center border transition ${
                          checked
                            ? 'bg-[#F59E0B] border-[#F59E0B] text-white'
                            : 'border-[#F59E0B]/70 group-hover:border-[#F59E0B]'
                        }`}
                      >
                        {checked && <Check size={9} strokeWidth={3} />}
                      </span>
                      <span className={checked ? 'line-through opacity-50' : 'opacity-90'}>
                        {label || 'To-do'}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            {viewMode === 'edit' && !activeNode.trashed ? (
              <textarea
                ref={textareaRef}
                value={activeNode.content}
                onChange={(e) => writeFile(activeNode.path, e.target.value, 'text/markdown')}
                placeholder="Start typing your note…"
                spellCheck={false}
                className="flex-1 w-full px-8 py-4 bg-transparent outline-none resize-none text-[14px] leading-[1.65] font-sans nova-selectable"
              />
            ) : (
              <div className="flex-1 overflow-y-auto px-8 py-4 nova-selectable">
                {renderRichNoteBody(activeNode.content)}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center gap-2 opacity-45">
            <SquarePen size={26} className="text-[#F59E0B]" />
            <div className="text-[13px] font-medium">Select a note or create a new one</div>
          </div>
        )}
      </div>
    </div>
  );
};
