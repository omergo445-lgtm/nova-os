import React, { useEffect } from 'react';
import { ExternalLink } from 'lucide-react';
import { useOsStore, openVfsNode } from '../core/os/osStore';
import { useVfsStore } from '../core/vfs/vfsStore';
import { useSettingsStore } from '../core/theme/settingsStore';

export const QuickLookModal: React.FC = () => {
  const path = useOsStore((s) => s.quickLookPath);
  const setQuickLookPath = useOsStore((s) => s.setQuickLookPath);
  const stat = useVfsStore((s) => s.stat);
  const theme = useSettingsStore((s) => s.theme);

  useEffect(() => {
    if (!path) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === ' ') {
        e.preventDefault();
        setQuickLookPath(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [path, setQuickLookPath]);

  if (!path) return null;
  const node = stat(path);
  if (!node) return null;

  const isLight = theme === 'light';
  const appTarget = node.mimeType.startsWith('image/')
    ? 'Photos'
    : node.mimeType === 'text/markdown'
      ? 'Notes'
      : 'TextEdit';

  return (
    <div
      data-testid="quick-look-modal"
      onClick={() => setQuickLookPath(null)}
      className="fixed inset-0 z-[820] flex items-center justify-center p-6 bg-black/25 select-none"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[80vh] rounded-[14px] flex flex-col overflow-hidden nova-pop-in"
        style={{
          background: isLight
            ? 'rgba(248, 248, 250, 0.92)'
            : 'rgba(34, 35, 40, 0.9)',
          backdropFilter: 'blur(48px) saturate(200%)',
          WebkitBackdropFilter: 'blur(48px) saturate(200%)',
          border: isLight
            ? '0.5px solid rgba(0, 0, 0, 0.14)'
            : '0.5px solid rgba(255, 255, 255, 0.22)',
          boxShadow:
            '0 30px 80px rgba(0, 0, 0, 0.5), inset 0 0.5px 0 rgba(255, 255, 255, 0.35)',
          color: isLight ? '#1d1d1f' : '#f5f5f7',
        }}
      >
        {/* macOS Quick Look Titlebar */}
        <div
          className={`h-[38px] px-3.5 grid grid-cols-[auto_1fr_auto] items-center border-b ${
            isLight ? 'border-black/[0.08]' : 'border-white/[0.1]'
          }`}
        >
          <button
            type="button"
            onClick={() => setQuickLookPath(null)}
            title="Close Quick Look"
            className="group w-3 h-3 rounded-full bg-[#FF5F57] border-[0.5px] border-[#E0443E] flex items-center justify-center"
          >
            <span className="text-[8px] font-bold text-[#4D0000] opacity-0 group-hover:opacity-100 leading-none">
              ×
            </span>
          </button>

          <div className="px-3 text-center text-[13px] font-semibold truncate">{node.name}</div>

          <button
            type="button"
            onClick={() => {
              openVfsNode(node);
              setQuickLookPath(null);
            }}
            className={`px-2.5 py-1 rounded-[6px] text-[12px] font-medium flex items-center gap-1.5 border transition ${
              isLight
                ? 'bg-white hover:bg-black/[0.04] border-black/[0.12] shadow-2xs'
                : 'bg-white/[0.1] hover:bg-white/[0.16] border-white/[0.14]'
            }`}
          >
            <span>Open with {appTarget}</span>
            <ExternalLink size={11} className="opacity-70" />
          </button>
        </div>

        {/* Preview Content */}
        <div className="flex-1 overflow-auto p-6">
          {node.mimeType.startsWith('image/') ? (
            <img
              src={node.content}
              alt={node.name}
              className="max-h-[62vh] mx-auto rounded-[8px] shadow-lg object-contain"
            />
          ) : (
            <pre
              className={`nova-selectable text-[12.5px] font-mono whitespace-pre-wrap leading-relaxed p-5 rounded-[10px] border ${
                isLight
                  ? 'bg-white border-black/[0.08] text-[#1d1d1f]'
                  : 'bg-black/25 border-white/[0.1] text-[#f5f5f7]'
              }`}
            >
              {node.content || '(Empty document)'}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
};
