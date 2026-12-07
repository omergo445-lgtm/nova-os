import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  FileText,
  Folder,
  Copy,
  Trash2,
  CornerDownLeft,
  Sliders,
} from 'lucide-react';
import { useOsStore, openVfsNode } from '../core/os/osStore';
import { useWmStore } from '../core/wm/wmStore';
import { useVfsStore } from '../core/vfs/vfsStore';
import { useSettingsStore } from '../core/theme/settingsStore';
import {
  buildAppSearchCatalog,
  evaluateQuickExpression,
  filterCommandCatalog,
  type CommandActionItem,
} from '../core/os/commandEngine';
import { AppIcon } from './AppIcon';

type SpotlightCategory = 'all' | 'apps' | 'files' | 'actions' | 'clipboard';

export const NovaCommand: React.FC = () => {
  const open = useOsStore((s) => s.novaCommandOpen);
  const mode = useOsStore((s) => s.novaCommandMode);
  const closeNovaCommand = useOsStore((s) => s.closeNovaCommand);
  const openNovaCommand = useOsStore((s) => s.openNovaCommand);
  const clipboardHistory = useOsStore((s) => s.clipboardHistory);
  const copyToClipboard = useOsStore((s) => s.copyToClipboard);
  const removeClipboardItem = useOsStore((s) => s.removeClipboardItem);
  const toggleMissionControl = useOsStore((s) => s.toggleMissionControl);
  const toggleDropShelf = useOsStore((s) => s.toggleDropShelf);
  const lockSession = useOsStore((s) => s.lockSession);

  const openApp = useWmStore((s) => s.openApp);
  const createSpace = useWmStore((s) => s.createSpace);
  const vfsNodes = useVfsStore((s) => s.nodes);
  const theme = useSettingsStore((s) => s.theme);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const stageRailOpen = useSettingsStore((s) => s.stageRailOpen);
  const doNotDisturb = useSettingsStore((s) => s.doNotDisturb);

  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<SpotlightCategory>('all');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      setCategory(mode === 'clipboard' ? 'clipboard' : 'all');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open, mode]);

  const isLight = theme === 'light';
  const mathResult = useMemo(() => evaluateQuickExpression(query), [query]);

  const allItems = useMemo<CommandActionItem[]>(() => {
    const apps = buildAppSearchCatalog();
    const systemActions: CommandActionItem[] = [
      {
        id: 'act-theme-dark',
        kind: 'action',
        title: 'Turn Dark Mode On',
        subtitle: 'System Settings • Appearance',
        keywords: ['dark', 'theme', 'mode', 'appearance'],
        perform: () => updateSettings({ theme: 'dark' }),
      },
      {
        id: 'act-theme-light',
        kind: 'action',
        title: 'Turn Light Mode On',
        subtitle: 'System Settings • Appearance',
        keywords: ['light', 'day', 'theme', 'mode', 'appearance'],
        perform: () => updateSettings({ theme: 'light' }),
      },
      {
        id: 'act-stage-rail',
        kind: 'action',
        title: stageRailOpen ? 'Turn Stage Manager Off' : 'Turn Stage Manager On',
        subtitle: 'Desktop & Dock • Window Management',
        keywords: ['stage', 'manager', 'rail', 'sidebar'],
        perform: () => updateSettings({ stageRailOpen: !stageRailOpen }),
      },
      {
        id: 'act-mission-control',
        kind: 'action',
        title: 'Mission Control',
        subtitle: 'Spaces & Exposé • F3',
        keywords: ['spaces', 'desktop', 'expose', 'mission'],
        perform: () => toggleMissionControl(true),
      },
      {
        id: 'act-new-space',
        kind: 'action',
        title: 'Add New Desktop Space',
        subtitle: 'Mission Control • Spaces',
        keywords: ['desktop', 'space', 'new'],
        perform: () => createSpace(),
      },
      {
        id: 'act-drop-shelf',
        kind: 'action',
        title: 'Toggle Drop Shelf',
        subtitle: 'Temporary file & snippet tray',
        keywords: ['drop', 'shelf', 'tray'],
        perform: () => toggleDropShelf(),
      },
      {
        id: 'act-dnd',
        kind: 'action',
        title: doNotDisturb ? 'Turn Focus Off' : 'Turn Do Not Disturb On',
        subtitle: 'Focus • Notifications',
        keywords: ['dnd', 'focus', 'mute', 'notifications'],
        perform: () => updateSettings({ doNotDisturb: !doNotDisturb }),
      },
      {
        id: 'act-lock',
        kind: 'action',
        title: 'Lock Screen',
        subtitle: 'Security • ⌃⌘Q',
        keywords: ['lock', 'sleep', 'logout'],
        perform: () => lockSession(),
      },
    ];

    const files: CommandActionItem[] = vfsNodes
      .filter((n) => !n.trashed)
      .map((n) => ({
        id: `file-${n.id}`,
        kind: 'file' as const,
        title: n.name,
        subtitle: n.path,
        fileNode: n,
        keywords: [n.mimeType, ...(n.tags ?? [])],
      }));

    return [...apps, ...systemActions, ...files];
  }, [
    vfsNodes,
    stageRailOpen,
    doNotDisturb,
    updateSettings,
    toggleMissionControl,
    createSpace,
    toggleDropShelf,
    lockSession,
  ]);

  const categoryPool = useMemo(() => {
    if (category === 'apps') return allItems.filter((i) => i.kind === 'app');
    if (category === 'files') return allItems.filter((i) => i.kind === 'file');
    if (category === 'actions') return allItems.filter((i) => i.kind === 'action');
    return allItems;
  }, [allItems, category]);

  const filteredItems = useMemo(
    () => filterCommandCatalog(query, categoryPool),
    [query, categoryPool]
  );

  const filteredClips = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return clipboardHistory;
    return clipboardHistory.filter(
      (c) => c.text.toLowerCase().includes(q) || c.source.toLowerCase().includes(q)
    );
  }, [query, clipboardHistory]);

  if (!open) return null;

  const isClipboard = category === 'clipboard';

  const selectCategory = (next: SpotlightCategory) => {
    setCategory(next);
    setSelectedIdx(0);
    if (next === 'clipboard') {
      openNovaCommand('clipboard');
    } else if (mode === 'clipboard') {
      openNovaCommand('all');
    }
    inputRef.current?.focus();
  };

  const triggerItem = (item: CommandActionItem) => {
    if (item.kind === 'app' && item.appId) {
      openApp(item.appId);
    } else if (item.kind === 'file' && item.fileNode) {
      openVfsNode(item.fileNode);
    } else if (item.perform) {
      item.perform();
    }
    closeNovaCommand();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const listLen = isClipboard ? filteredClips.length : filteredItems.length;
    if (e.key === 'Escape') {
      e.preventDefault();
      closeNovaCommand();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (listLen > 0 ? (i + 1) % listLen : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (listLen > 0 ? (i - 1 + listLen) % listLen : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (mathResult && !isClipboard) {
        copyToClipboard(mathResult.formatted, 'Spotlight');
        closeNovaCommand();
        return;
      }
      if (isClipboard) {
        const clip = filteredClips[selectedIdx];
        if (clip) {
          copyToClipboard(clip.text, 'Clipboard');
          closeNovaCommand();
        }
      } else {
        const chosen = filteredItems[selectedIdx];
        if (chosen) triggerItem(chosen);
      }
    }
  };

  const activeItem = !isClipboard ? filteredItems[selectedIdx] : undefined;

  return (
    <div
      data-testid="nova-command-modal"
      onClick={closeNovaCommand}
      className="fixed inset-0 z-[800] flex items-start justify-center pt-[15vh] px-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
        className="w-[620px] max-w-[calc(100vw-24px)] rounded-[16px] overflow-hidden select-none nova-pop-in"
        style={{
          background: isLight
            ? 'rgba(246, 247, 250, 0.84)'
            : 'rgba(32, 34, 40, 0.82)',
          backdropFilter: 'blur(52px) saturate(200%)',
          WebkitBackdropFilter: 'blur(52px) saturate(200%)',
          border: isLight
            ? '0.5px solid rgba(0, 0, 0, 0.14)'
            : '0.5px solid rgba(255, 255, 255, 0.22)',
          boxShadow: isLight
            ? '0 28px 70px rgba(0, 0, 0, 0.24), 0 4px 16px rgba(0, 0, 0, 0.08), inset 0 0.5px 0 rgba(255, 255, 255, 0.9)'
            : '0 34px 84px rgba(0, 0, 0, 0.62), 0 6px 20px rgba(0, 0, 0, 0.36), inset 0 0.5px 0 rgba(255, 255, 255, 0.28)',
          color: isLight ? '#1d1d1f' : '#f5f5f7',
        }}
      >
        {/* Top macOS 27 Spotlight Search Bar */}
        <div className="h-[54px] px-4 flex items-center gap-3">
          <svg
            viewBox="0 0 24 24"
            className="w-[22px] h-[22px] opacity-55 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="10.5" cy="10.5" r="7" />
            <path d="M15.8 15.8L21 21" />
          </svg>
          <input
            ref={inputRef}
            data-testid="nova-command-input"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIdx(0);
            }}
            placeholder="Spotlight Search"
            className="flex-1 bg-transparent outline-none text-[20px] font-normal tracking-[-0.015em] placeholder:opacity-40"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="w-5 h-5 rounded-full bg-current/15 hover:bg-current/25 flex items-center justify-center text-[11px] opacity-70"
            >
              ×
            </button>
          )}
        </div>

        {/* macOS 27 Quick Category Pills */}
        <div
          className={`px-4 pb-2.5 flex items-center gap-1.5 border-b ${
            isLight ? 'border-black/[0.08]' : 'border-white/[0.1]'
          }`}
        >
          {(
            [
              ['all', 'Top Hits'],
              ['apps', 'Apps'],
              ['files', 'Files'],
              ['actions', 'Actions'],
              ['clipboard', 'Clipboard'],
            ] as Array<[SpotlightCategory, string]>
          ).map(([cat, label]) => {
            const active = category === cat;
            return (
              <button
                key={cat}
                type="button"
                data-testid={cat === 'clipboard' ? 'nova-command-clipboard-tab' : undefined}
                onClick={() => selectCategory(cat)}
                className={`px-3 py-1 rounded-full text-[12px] font-medium transition ${
                  active
                    ? 'bg-[#007AFF] text-white shadow-xs'
                    : isLight
                      ? 'bg-black/[0.06] hover:bg-black/[0.1] text-[#1d1d1f]/80'
                      : 'bg-white/[0.09] hover:bg-white/[0.15] text-white/80'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>

        {/* Instant Calculator / Conversion Result */}
        {!isClipboard && mathResult && (
          <div
            data-testid="nova-command-math-result"
            onClick={() => {
              copyToClipboard(mathResult.formatted, 'Spotlight');
              closeNovaCommand();
            }}
            className={`px-5 py-3.5 flex items-center justify-between cursor-pointer border-b transition ${
              isLight
                ? 'bg-black/[0.03] hover:bg-black/[0.06] border-black/[0.08]'
                : 'bg-white/[0.05] hover:bg-white/[0.09] border-white/[0.1]'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <AppIcon appId="calculator" size={38} />
              <div>
                <div className="nova-tabular text-[24px] font-light tracking-tight leading-tight">
                  = {mathResult.formatted}
                </div>
                <div className="text-[11.5px] opacity-55">{mathResult.detail}</div>
              </div>
            </div>
            <span className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#007AFF]">
              <Copy size={12} /> Copy Result
            </span>
          </div>
        )}

        {/* Results Body */}
        {isClipboard ? (
          <div className="max-h-[340px] overflow-y-auto p-2 flex flex-col gap-0.5">
            {filteredClips.length === 0 ? (
              <div className="py-12 text-center text-[13px] opacity-50">
                Clipboard history is empty
              </div>
            ) : (
              filteredClips.map((clip, i) => {
                const selected = i === selectedIdx;
                return (
                  <div
                    key={clip.id}
                    onMouseEnter={() => setSelectedIdx(i)}
                    onClick={() => {
                      copyToClipboard(clip.text, 'Clipboard');
                      closeNovaCommand();
                    }}
                    className={`flex items-center justify-between gap-3 px-3 py-2 rounded-[8px] cursor-default text-[13px] ${
                      selected ? 'bg-[#007AFF] text-white' : ''
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <div className="font-mono text-[12px] truncate">{clip.text}</div>
                      <div
                        className={`text-[10.5px] mt-0.5 ${
                          selected ? 'text-white/80' : 'opacity-50'
                        }`}
                      >
                        Copied from {clip.source}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeClipboardItem(clip.id);
                      }}
                      className={`p-1 rounded ${
                        selected ? 'hover:bg-white/20 text-white' : 'opacity-50 hover:opacity-100'
                      }`}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                );
              })
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-[1.2fr_1fr] h-[336px]">
            {/* Left Results List */}
            <div
              className={`overflow-y-auto p-2 flex flex-col gap-0.5 border-r ${
                isLight ? 'border-black/[0.08]' : 'border-white/[0.1]'
              }`}
            >
              {filteredItems.length === 0 ? (
                <div className="py-12 text-center text-[13px] opacity-50">No Results</div>
              ) : (
                filteredItems.map((item, idx) => {
                  const selected = idx === selectedIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => triggerItem(item)}
                      className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-[8px] text-left text-[13px] transition-none ${
                        selected ? 'bg-[#007AFF] text-white' : ''
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {item.kind === 'app' && item.appId ? (
                          <AppIcon appId={item.appId} size={24} />
                        ) : item.kind === 'file' ? (
                          <div
                            className={`h-6 w-6 rounded-[6px] flex items-center justify-center shrink-0 ${
                              selected
                                ? 'bg-white/20 text-white'
                                : 'bg-[#007AFF]/15 text-[#007AFF]'
                            }`}
                          >
                            {item.fileNode?.type === 'folder' ? (
                              <Folder size={13} />
                            ) : (
                              <FileText size={13} />
                            )}
                          </div>
                        ) : (
                          <div
                            className={`h-6 w-6 rounded-[6px] flex items-center justify-center shrink-0 ${
                              selected
                                ? 'bg-white/20 text-white'
                                : 'bg-current/10 opacity-75'
                            }`}
                          >
                            <Sliders size={13} />
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="font-medium truncate leading-tight">{item.title}</div>
                          <div
                            className={`text-[11px] truncate leading-tight mt-0.5 ${
                              selected ? 'text-white/80' : 'opacity-50'
                            }`}
                          >
                            {item.kind === 'app' ? 'Application' : item.subtitle}
                          </div>
                        </div>
                      </div>
                      {selected && <CornerDownLeft size={12} className="opacity-85 shrink-0" />}
                    </button>
                  );
                })
              )}
            </div>

            {/* Right Split Preview */}
            <div className="hidden sm:flex p-4 flex-col items-center justify-between text-center overflow-y-auto">
              {activeItem ? (
                <div className="w-full flex flex-col items-center my-auto">
                  {activeItem.kind === 'app' && activeItem.appId ? (
                    <AppIcon appId={activeItem.appId} size={68} className="mb-3" />
                  ) : activeItem.fileNode?.content.startsWith('data:image') ? (
                    <img
                      src={activeItem.fileNode.content}
                      alt={activeItem.title}
                      className="rounded-[10px] max-h-32 w-auto object-contain shadow-md mb-3"
                    />
                  ) : (
                    <div className="w-16 h-16 rounded-[16px] bg-[#007AFF]/15 text-[#007AFF] flex items-center justify-center mb-3">
                      {activeItem.kind === 'file' ? (
                        activeItem.fileNode?.type === 'folder' ? (
                          <Folder size={30} />
                        ) : (
                          <FileText size={30} />
                        )
                      ) : (
                        <Sliders size={28} />
                      )}
                    </div>
                  )}

                  <div className="text-[15px] font-semibold leading-snug">{activeItem.title}</div>
                  <div className="text-[11.5px] opacity-55 mt-0.5 break-all px-2">
                    {activeItem.subtitle}
                  </div>

                  {activeItem.fileNode &&
                    activeItem.fileNode.type === 'file' &&
                    !activeItem.fileNode.content.startsWith('data:image') && (
                      <pre
                        className={`mt-3 w-full p-2.5 rounded-[10px] text-[10px] font-mono text-left whitespace-pre-wrap max-h-28 overflow-hidden ${
                          isLight ? 'bg-black/[0.05]' : 'bg-black/25'
                        }`}
                      >
                        {activeItem.fileNode.content.slice(0, 220)}
                      </pre>
                    )}
                </div>
              ) : (
                <div className="my-auto text-[12px] opacity-45">Select an item to preview</div>
              )}

              <div
                className={`w-full pt-2.5 border-t flex items-center justify-between text-[11px] opacity-50 ${
                  isLight ? 'border-black/[0.08]' : 'border-white/[0.1]'
                }`}
              >
                <span>Open</span>
                <span>↵</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
