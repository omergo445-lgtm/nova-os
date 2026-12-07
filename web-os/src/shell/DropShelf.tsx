import React, { useState } from 'react';
import { X, Eye, Copy, Trash2, Plus, FileText } from 'lucide-react';
import { useOsStore, openVfsNode } from '../core/os/osStore';
import { useVfsStore } from '../core/vfs/vfsStore';
import { useSettingsStore } from '../core/theme/settingsStore';

export const DropShelf: React.FC = () => {
  const open = useOsStore((s) => s.dropShelfOpen);
  const toggleDropShelf = useOsStore((s) => s.toggleDropShelf);
  const items = useOsStore((s) => s.dropShelfItems);
  const addToDropShelf = useOsStore((s) => s.addToDropShelf);
  const removeFromDropShelf = useOsStore((s) => s.removeFromDropShelf);
  const clearDropShelf = useOsStore((s) => s.clearDropShelf);
  const setQuickLookPath = useOsStore((s) => s.setQuickLookPath);
  const copyToClipboard = useOsStore((s) => s.copyToClipboard);

  const stat = useVfsStore((s) => s.stat);
  const theme = useSettingsStore((s) => s.theme);
  const [dragActive, setDragActive] = useState(false);
  const [snippetInput, setSnippetInput] = useState('');

  if (!open) return null;

  const isLight = theme === 'light';

  return (
    <aside
      data-testid="nova-drop-shelf"
      onDragOver={(e) => {
        e.preventDefault();
        setDragActive(true);
      }}
      onDragLeave={() => setDragActive(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragActive(false);
        const vfsPath = e.dataTransfer.getData('text/nova-vfs-path');
        const plain = e.dataTransfer.getData('text/plain');
        if (vfsPath) {
          const node = stat(vfsPath);
          if (node) {
            addToDropShelf({
              kind: node.mimeType.startsWith('image/') ? 'image' : 'file',
              label: node.name,
              filePath: node.path,
            });
          }
        } else if (plain) {
          addToDropShelf({
            kind: 'snippet',
            label: plain.slice(0, 34),
            content: plain,
          });
        }
      }}
      style={{
        background: isLight ? 'rgba(246, 246, 249, 0.86)' : 'rgba(34, 36, 42, 0.84)',
        backdropFilter: 'blur(44px) saturate(200%)',
        WebkitBackdropFilter: 'blur(44px) saturate(200%)',
        border: isLight
          ? '0.5px solid rgba(0, 0, 0, 0.14)'
          : '0.5px solid rgba(255, 255, 255, 0.2)',
        boxShadow: '0 20px 50px rgba(0, 0, 0, 0.36)',
        color: isLight ? '#1d1d1f' : '#f5f5f7',
      }}
      className={`fixed right-3 top-[34px] w-[252px] max-h-[calc(100vh-130px)] rounded-[16px] z-[460] p-3 flex flex-col gap-2.5 select-none nova-pop-in transition ${
        dragActive ? 'ring-2 ring-[#007AFF] scale-[1.02]' : ''
      }`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] font-semibold">Drop Shelf</span>
        <div className="flex items-center gap-1">
          {items.length > 0 && (
            <button
              type="button"
              onClick={clearDropShelf}
              title="Clear Shelf"
              className="p-1 rounded-[6px] opacity-60 hover:opacity-100 hover:bg-current/10"
            >
              <Trash2 size={12} />
            </button>
          )}
          <button
            type="button"
            onClick={() => toggleDropShelf(false)}
            className="p-1 rounded-[6px] opacity-60 hover:opacity-100 hover:bg-current/10"
          >
            <X size={13} />
          </button>
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!snippetInput.trim()) return;
          addToDropShelf({
            kind: 'snippet',
            label: snippetInput.trim().slice(0, 36),
            content: snippetInput.trim(),
          });
          setSnippetInput('');
        }}
        className="flex gap-1.5"
      >
        <input
          value={snippetInput}
          onChange={(e) => setSnippetInput(e.target.value)}
          placeholder="Add note or drop file…"
          className={`flex-1 px-2.5 py-1 rounded-[7px] text-[12px] outline-none border ${
            isLight
              ? 'bg-black/[0.05] border-black/[0.1] focus:border-[#007AFF]'
              : 'bg-white/[0.08] border-white/[0.12] focus:border-[#0A84FF]'
          }`}
        />
        <button
          type="submit"
          className="px-2 rounded-[7px] bg-[#007AFF] text-white flex items-center justify-center"
        >
          <Plus size={13} />
        </button>
      </form>

      <div className="flex-1 overflow-y-auto flex flex-col gap-1 pr-0.5">
        {items.length === 0 ? (
          <div className="py-7 rounded-[10px] border border-dashed border-current/15 text-center text-[11.5px] opacity-50 px-3">
            Drag files from Finder here to hold across Spaces
          </div>
        ) : (
          items.map((item) => (
            <div
              key={item.id}
              draggable
              onDragStart={(e) => {
                if (item.filePath) {
                  e.dataTransfer.setData('text/nova-vfs-path', item.filePath);
                  e.dataTransfer.setData('text/plain', item.filePath);
                } else if (item.content) {
                  e.dataTransfer.setData('text/plain', item.content);
                }
              }}
              onClick={() => {
                if (item.filePath) {
                  const node = stat(item.filePath);
                  if (node) openVfsNode(node);
                } else if (item.content) {
                  copyToClipboard(item.content, 'Drop Shelf');
                }
              }}
              className="group flex items-center justify-between gap-2 p-2 rounded-[9px] bg-current/[0.05] hover:bg-current/[0.1] cursor-grab active:cursor-grabbing text-[12px] transition"
            >
              <div className="flex items-center gap-2 min-w-0">
                <FileText size={14} className="text-[#007AFF] shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium truncate leading-tight">{item.label}</div>
                  <div className="text-[10px] opacity-50 truncate mt-0.5">
                    {item.filePath ?? 'Text Clipping'}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                {item.filePath && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setQuickLookPath(item.filePath!);
                    }}
                    title="Quick Look"
                    className="p-1 rounded hover:bg-current/10"
                  >
                    <Eye size={11} />
                  </button>
                )}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    copyToClipboard(item.content ?? item.filePath ?? item.label, 'Drop Shelf');
                  }}
                  title="Copy"
                  className="p-1 rounded hover:bg-current/10"
                >
                  <Copy size={11} />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeFromDropShelf(item.id);
                  }}
                  title="Remove"
                  className="p-1 rounded hover:bg-[#FF3B30]/20 hover:text-[#FF3B30]"
                >
                  <X size={11} />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
