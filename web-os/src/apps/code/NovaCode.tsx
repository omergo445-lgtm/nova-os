import React, { useMemo, useRef, useState } from 'react';
import {
  FileText,
  FileCode2,
  Plus,
  Check,
  Eye,
  EyeOff,
  PanelLeft,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Italic,
  Underline,
  RotateCw,
  Save,
} from 'lucide-react';
import { useVfsStore } from '../../core/vfs/vfsStore';
import { useOsStore } from '../../core/os/osStore';
import { useSettingsStore } from '../../core/theme/settingsStore';

interface NovaCodeProps {
  initialPath?: string;
}

type EditorMode = 'document' | 'source';
type FontFamilyKey = 'sf-sans' | 'new-york' | 'helvetica' | 'sf-mono';
type TextAlignKey = 'left' | 'center' | 'right' | 'justify';

const FONT_FAMILIES: Record<FontFamilyKey, { label: string; css: string }> = {
  'sf-sans': {
    label: 'SF Pro Text',
    css: '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, sans-serif',
  },
  'new-york': {
    label: 'New York',
    css: '"New York", Charter, Georgia, Cambria, serif',
  },
  helvetica: {
    label: 'Helvetica Neue',
    css: '"Helvetica Neue", Helvetica, Arial, sans-serif',
  },
  'sf-mono': {
    label: 'SF Mono',
    css: '"SF Mono", Menlo, Monaco, ui-monospace, monospace',
  },
};

function isSourceExtension(path: string): boolean {
  return /\.(html?|css|tsx?|jsx?|json|sh|py)$/i.test(path);
}

function detectLanguageLabel(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'html':
    case 'htm':
      return 'HTML';
    case 'ts':
    case 'tsx':
      return 'TypeScript';
    case 'js':
    case 'jsx':
      return 'JavaScript';
    case 'css':
      return 'CSS';
    case 'json':
      return 'JSON';
    case 'md':
    case 'markdown':
      return 'Markdown';
    default:
      return 'Plain Text';
  }
}

export const NovaCode: React.FC<NovaCodeProps> = ({ initialPath }) => {
  const nodes = useVfsStore((s) => s.nodes);
  const readFile = useVfsStore((s) => s.readFile);
  const writeFile = useVfsStore((s) => s.writeFile);
  const flashPillHud = useOsStore((s) => s.flashPillHud);
  const theme = useSettingsStore((s) => s.theme);
  const isLight = theme === 'light';

  const codeGutterRef = useRef<HTMLDivElement | null>(null);
  const codeTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const docTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  const editableFiles = useMemo(
    () =>
      nodes
        .filter(
          (n) =>
            !n.trashed &&
            n.type === 'file' &&
            !n.mimeType.startsWith('image/') &&
            !n.mimeType.startsWith('audio/')
        )
        .sort((a, b) => a.name.localeCompare(b.name)),
    [nodes]
  );

  const resolvedInitialPath = useMemo(() => {
    if (initialPath && editableFiles.some((f) => f.path === initialPath)) {
      return initialPath;
    }
    const playgroundHtml = editableFiles.find((f) => f.path.endsWith('index.html'));
    if (playgroundHtml) return playgroundHtml.path;
    return editableFiles[0]?.path ?? '/Users/nova/Documents/Untitled.txt';
  }, [initialPath, editableFiles]);

  const [activePath, setActivePath] = useState<string>(resolvedInitialPath);
  const [editorMode, setEditorMode] = useState<EditorMode>(() =>
    isSourceExtension(resolvedInitialPath) ? 'source' : 'document'
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [showPreview, setShowPreview] = useState(true);
  const [previewNonce, setPreviewNonce] = useState(0);
  const [savedFlash, setSavedFlash] = useState(false);

  // Rich Document controls
  const [fontFamily, setFontFamily] = useState<FontFamilyKey>('sf-sans');
  const [fontSize, setFontSize] = useState<number>(14);
  const [textAlign, setTextAlign] = useState<TextAlignKey>('left');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);
  const [isUnderline, setIsUnderline] = useState(false);
  const [lineHeight, setLineHeight] = useState<'1.45' | '1.7' | '2.0'>('1.7');
  const [paperSheetWhite, setPaperSheetWhite] = useState(true);

  const content = readFile(activePath) ?? '';
  const isHtml = /\.html?$/i.test(activePath);

  const selectFile = (path: string) => {
    setActivePath(path);
    setEditorMode(isSourceExtension(path) ? 'source' : 'document');
  };

  const handleChange = (val: string) => {
    writeFile(activePath, val);
  };

  const triggerSaveFeedback = () => {
    writeFile(activePath, content);
    setSavedFlash(true);
    flashPillHud({
      icon: 'check',
      label: 'Document Saved',
      sublabel: activePath.split('/').pop() ?? activePath,
    });
    window.setTimeout(() => setSavedFlash(false), 1300);
  };

  const handleNewDocument = () => {
    if (editorMode === 'source') {
      let idx = 1;
      let p = '/Users/nova/Projects/nova-playground/page.html';
      while (useVfsStore.getState().stat(p)) {
        idx++;
        p = `/Users/nova/Projects/nova-playground/page-${idx}.html`;
      }
      writeFile(
        p,
        `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <style>\n    body { font-family: -apple-system, sans-serif; padding: 32px; background: #f5f5f7; color: #1d1d1f; }\n    .card { background: white; border-radius: 14px; padding: 24px; box-shadow: 0 8px 24px rgba(0,0,0,0.08); }\n  </style>\n</head>\n<body>\n  <div class="card">\n    <h2>macOS 27 Web Sheet</h2>\n    <p>Live preview updates automatically as you edit.</p>\n  </div>\n</body>\n</html>\n`,
        'text/html'
      );
      setActivePath(p);
    } else {
      let idx = 1;
      let p = '/Users/nova/Documents/Untitled.txt';
      while (useVfsStore.getState().stat(p)) {
        idx++;
        p = `/Users/nova/Documents/Untitled ${idx}.txt`;
      }
      writeFile(
        p,
        `Untitled Document${idx > 1 ? ` ${idx}` : ''}\n\nBegin typing in TextEdit…\n`,
        'text/plain'
      );
      setActivePath(p);
    }
  };

  const handleCodeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      triggerSaveFeedback();
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const next = content.slice(0, start) + '  ' + content.slice(end);
      handleChange(next);
      window.setTimeout(() => {
        if (codeTextareaRef.current) {
          codeTextareaRef.current.selectionStart = start + 2;
          codeTextareaRef.current.selectionEnd = start + 2;
        }
      }, 0);
    }
  };

  const previewSrcDoc = useMemo(() => {
    if (isHtml) return content;
    const escaped = content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
    return `<!DOCTYPE html><html><head><meta charset="utf-8"><style>
      body { margin: 0; padding: 24px 28px; font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", sans-serif; background: #ffffff; color: #1d1d1f; line-height: 1.6; font-size: 13.5px; }
      pre { white-space: pre-wrap; word-break: break-word; font-family: "SF Mono", Menlo, monospace; font-size: 12.5px; background: #f5f5f7; padding: 16px; border-radius: 10px; border: 1px solid rgba(0,0,0,0.08); }
    </style></head><body><pre>${escaped}</pre></body></html>`;
  }, [content, isHtml]);

  const lineCount = Math.max(1, content.split('\n').length);
  const wordCount = useMemo(() => {
    const trimmed = content.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  }, [content]);

  const activeFileName = activePath.split('/').pop() || 'Untitled';

  return (
    <div
      className={`flex flex-col h-full text-[12.5px] select-none ${
        isLight ? 'bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1C1C1E] text-[#F5F5F7]'
      }`}
    >
      {/* Unified macOS TextEdit + Developer Toolbar */}
      <div
        className={`h-11 px-3 border-b flex items-center justify-between gap-2 shrink-0 ${
          isLight
            ? 'bg-[#ECECEF]/90 border-black/[0.08]'
            : 'bg-[#28282B]/90 border-white/[0.08]'
        }`}
      >
        {/* Left: Sidebar Toggle + Document Proxy Title */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            title="Toggle Documents Sidebar"
            className={`p-1.5 rounded-[7px] transition ${
              isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
            }`}
          >
            <PanelLeft size={14} className="opacity-75" />
          </button>

          <button
            onClick={handleNewDocument}
            title="New Document"
            className={`p-1.5 rounded-[7px] transition ${
              isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.08]'
            }`}
          >
            <Plus size={14} className="opacity-80" />
          </button>

          <div className="flex items-center gap-1.5 min-w-0 pl-1">
            {isSourceExtension(activePath) ? (
              <FileCode2 size={14} className="text-[#007AFF] shrink-0" />
            ) : (
              <FileText size={14} className="text-[#007AFF] shrink-0" />
            )}
            <span className="font-semibold truncate text-[13px]">{activeFileName}</span>
            <span className="text-[11px] opacity-45 hidden sm:inline">— Edited</span>
          </div>
        </div>

        {/* Center: macOS Segmented Mode Switch (Document | Source Code) */}
        <div
          className={`flex items-center p-0.5 rounded-[8px] border shrink-0 ${
            isLight
              ? 'bg-black/[0.06] border-black/[0.06]'
              : 'bg-black/35 border-white/[0.07]'
          }`}
        >
          <button
            onClick={() => setEditorMode('document')}
            className={`px-3 py-1 rounded-[6px] text-[12px] font-medium transition ${
              editorMode === 'document'
                ? isLight
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'bg-[#48484D] text-white shadow-xs'
                : 'opacity-65 hover:opacity-100'
            }`}
          >
            Document
          </button>
          <button
            onClick={() => setEditorMode('source')}
            className={`px-3 py-1 rounded-[6px] text-[12px] font-medium transition ${
              editorMode === 'source'
                ? isLight
                  ? 'bg-white text-[#1D1D1F] shadow-xs'
                  : 'bg-[#48484D] text-white shadow-xs'
                : 'opacity-65 hover:opacity-100'
            }`}
          >
            Source Code
          </button>
        </div>

        {/* Right: Preview Toggle (in Source mode) + Save */}
        <div className="flex items-center gap-1.5 shrink-0">
          {editorMode === 'source' && (
            <button
              onClick={() => setShowPreview((v) => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[7px] text-[12px] font-medium transition ${
                showPreview
                  ? 'bg-[#007AFF]/15 text-[#007AFF]'
                  : isLight
                    ? 'hover:bg-black/[0.06] opacity-75'
                    : 'hover:bg-white/[0.08] opacity-75'
              }`}
              title="Toggle Live HTML Preview"
            >
              {showPreview ? <Eye size={13} /> : <EyeOff size={13} />}
              <span className="hidden md:inline">Live Preview</span>
            </button>
          )}

          <button
            onClick={triggerSaveFeedback}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-[7px] text-[12px] font-medium transition ${
              savedFlash
                ? 'bg-[#34C759] text-white'
                : 'bg-[#007AFF] hover:bg-[#0071EB] text-white shadow-xs'
            }`}
          >
            {savedFlash ? <Check size={12.5} /> : <Save size={12.5} />}
            <span>{savedFlash ? 'Saved' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Left Inset Floating Sidebar: VFS Documents & Project Files */}
        {sidebarOpen && (
          <aside
            className={`w-[196px] m-2 mr-0 rounded-[10px] p-2 flex flex-col gap-1.5 shrink-0 backdrop-blur-xl border ${
              isLight
                ? 'bg-white/75 border-black/[0.08]'
                : 'bg-white/[0.04] border-white/[0.09]'
            }`}
          >
            <div className="px-2 pt-0.5 pb-1 flex items-center justify-between">
              <span className="text-[11px] font-semibold opacity-50">iCloud & Projects</span>
              <span className="text-[10.5px] opacity-40 nova-tabular">
                {editableFiles.length}
              </span>
            </div>

            <div className="flex-1 overflow-y-auto space-y-0.5">
              {editableFiles.map((file) => {
                const selected = file.path === activePath;
                const isCode = isSourceExtension(file.path);
                return (
                  <button
                    key={file.id}
                    onClick={() => selectFile(file.path)}
                    className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-[7px] text-left transition ${
                      selected
                        ? 'bg-[#007AFF] text-white font-medium'
                        : isLight
                          ? 'hover:bg-black/[0.05] text-[#1D1D1F]'
                          : 'hover:bg-white/[0.06] text-[#F5F5F7]'
                    }`}
                  >
                    {isCode ? (
                      <FileCode2
                        size={13.5}
                        className={selected ? 'text-white shrink-0' : 'text-[#007AFF] shrink-0'}
                      />
                    ) : (
                      <FileText
                        size={13.5}
                        className={selected ? 'text-white shrink-0' : 'opacity-65 shrink-0'}
                      />
                    )}
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[12px] leading-tight">{file.name}</div>
                      <div
                        className={`truncate text-[10px] ${
                          selected ? 'text-white/75' : 'opacity-45'
                        }`}
                      >
                        {file.parentPath?.replace('/Users/nova', '~')}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </aside>
        )}

        {/* Right Content Area: Rich Document Mode vs Source Code Mode */}
        {editorMode === 'document' ? (
          <div className="flex-1 flex flex-col min-w-0">
            {/* macOS TextEdit Rich Formatting Bar */}
            <div
              className={`h-9 px-3 border-b flex items-center justify-between gap-2 overflow-x-auto shrink-0 ${
                isLight
                  ? 'bg-[#F7F7F9] border-black/[0.07]'
                  : 'bg-[#232326] border-white/[0.07]'
              }`}
            >
              <div className="flex items-center gap-1.5">
                {/* Font Family Selector */}
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value as FontFamilyKey)}
                  className={`h-6 px-2 rounded-[6px] text-[11.5px] border outline-none ${
                    isLight
                      ? 'bg-white border-black/12 text-[#1D1D1F]'
                      : 'bg-[#323236] border-white/12 text-white'
                  }`}
                >
                  {(Object.keys(FONT_FAMILIES) as FontFamilyKey[]).map((key) => (
                    <option key={key} value={key}>
                      {FONT_FAMILIES[key].label}
                    </option>
                  ))}
                </select>

                {/* Font Size Selector */}
                <select
                  value={fontSize}
                  onChange={(e) => setFontSize(Number(e.target.value))}
                  className={`h-6 px-1.5 rounded-[6px] text-[11.5px] border outline-none nova-tabular ${
                    isLight
                      ? 'bg-white border-black/12 text-[#1D1D1F]'
                      : 'bg-[#323236] border-white/12 text-white'
                  }`}
                >
                  {[11, 12, 13, 14, 16, 18, 22, 28].map((sz) => (
                    <option key={sz} value={sz}>
                      {sz} pt
                    </option>
                  ))}
                </select>

                <span
                  className={`h-4 w-[0.5px] mx-0.5 ${
                    isLight ? 'bg-black/15' : 'bg-white/15'
                  }`}
                />

                {/* B / I / U Toggles */}
                <div
                  className={`flex items-center rounded-[6px] border overflow-hidden ${
                    isLight ? 'border-black/12 bg-white' : 'border-white/12 bg-[#323236]'
                  }`}
                >
                  <button
                    onClick={() => setIsBold((b) => !b)}
                    className={`p-1 px-1.5 transition ${
                      isBold ? 'bg-[#007AFF] text-white' : 'opacity-75 hover:opacity-100'
                    }`}
                    title="Bold"
                  >
                    <Bold size={12} />
                  </button>
                  <button
                    onClick={() => setIsItalic((i) => !i)}
                    className={`p-1 px-1.5 border-x transition ${
                      isLight ? 'border-black/10' : 'border-white/10'
                    } ${isItalic ? 'bg-[#007AFF] text-white' : 'opacity-75 hover:opacity-100'}`}
                    title="Italic"
                  >
                    <Italic size={12} />
                  </button>
                  <button
                    onClick={() => setIsUnderline((u) => !u)}
                    className={`p-1 px-1.5 transition ${
                      isUnderline ? 'bg-[#007AFF] text-white' : 'opacity-75 hover:opacity-100'
                    }`}
                    title="Underline"
                  >
                    <Underline size={12} />
                  </button>
                </div>

                {/* Alignment Controls */}
                <div
                  className={`flex items-center rounded-[6px] border overflow-hidden ${
                    isLight ? 'border-black/12 bg-white' : 'border-white/12 bg-[#323236]'
                  }`}
                >
                  {(
                    [
                      { id: 'left', icon: AlignLeft },
                      { id: 'center', icon: AlignCenter },
                      { id: 'right', icon: AlignRight },
                      { id: 'justify', icon: AlignJustify },
                    ] as const
                  ).map((al) => {
                    const Icon = al.icon;
                    return (
                      <button
                        key={al.id}
                        onClick={() => setTextAlign(al.id)}
                        className={`p-1 px-1.5 transition ${
                          textAlign === al.id
                            ? 'bg-[#007AFF] text-white'
                            : 'opacity-75 hover:opacity-100'
                        }`}
                        title={`Align ${al.id}`}
                      >
                        <Icon size={12} />
                      </button>
                    );
                  })}
                </div>

                {/* Line Spacing */}
                <select
                  value={lineHeight}
                  onChange={(e) => setLineHeight(e.target.value as '1.45' | '1.7' | '2.0')}
                  title="Line Spacing"
                  className={`h-6 px-1.5 rounded-[6px] text-[11px] border outline-none ${
                    isLight
                      ? 'bg-white border-black/12 text-[#1D1D1F]'
                      : 'bg-[#323236] border-white/12 text-white'
                  }`}
                >
                  <option value="1.45">1.0×</option>
                  <option value="1.7">1.5×</option>
                  <option value="2.0">2.0×</option>
                </select>
              </div>

              <button
                onClick={() => setPaperSheetWhite((w) => !w)}
                className={`px-2 py-0.5 rounded-[6px] text-[11px] border transition shrink-0 ${
                  isLight
                    ? 'border-black/12 bg-white text-black/75'
                    : 'border-white/12 bg-[#323236] text-white/80'
                }`}
              >
                {paperSheetWhite ? 'White Paper' : 'Dark Sheet'}
              </button>
            </div>

            {/* Subtle macOS TextEdit Horizontal Ruler */}
            <div
              className={`h-6 border-b flex items-end justify-center overflow-hidden select-none shrink-0 ${
                isLight
                  ? 'bg-[#EFEFF2] border-black/[0.08] text-black/45'
                  : 'bg-[#202023] border-white/[0.08] text-white/40'
              }`}
            >
              <div className="w-full max-w-[680px] px-8 relative h-full flex items-end justify-between">
                {/* Left & Right Margin Indent Markers */}
                <div
                  className="absolute left-8 top-1 w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#007AFF]"
                  title="Left Indent"
                />
                <div
                  className="absolute right-8 top-1 w-0 h-0 border-l-[4px] border-r-[4px] border-t-[6px] border-l-transparent border-r-transparent border-t-[#007AFF]"
                  title="Right Indent"
                />
                {Array.from({ length: 25 }, (_, idx) => {
                  const isInch = idx % 4 === 0;
                  const isHalf = idx % 2 === 0;
                  return (
                    <div key={idx} className="flex flex-col items-center">
                      {isInch && (
                        <span className="text-[9px] leading-none mb-0.5 nova-tabular">
                          {idx / 4}
                        </span>
                      )}
                      <div
                        className={`w-[1px] ${
                          isInch ? 'h-2' : isHalf ? 'h-1.5' : 'h-1'
                        } bg-current opacity-55`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Rich Document Sheet */}
            <div
              className={`flex-1 overflow-y-auto p-5 flex justify-center ${
                isLight ? 'bg-[#E5E5EA]/70' : 'bg-[#161618]'
              }`}
            >
              <div
                className={`w-full max-w-[680px] min-h-full rounded-[4px] shadow-md border flex flex-col ${
                  paperSheetWhite
                    ? 'bg-white text-[#1D1D1F] border-black/10'
                    : 'bg-[#1E1E22] text-[#F5F5F7] border-white/10'
                }`}
              >
                <textarea
                  ref={docTextareaRef}
                  value={content}
                  onChange={(e) => handleChange(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
                      e.preventDefault();
                      triggerSaveFeedback();
                    }
                  }}
                  placeholder="Start writing in TextEdit…"
                  style={{
                    fontFamily: FONT_FAMILIES[fontFamily].css,
                    fontSize: `${fontSize}px`,
                    textAlign,
                    fontWeight: isBold ? 700 : 400,
                    fontStyle: isItalic ? 'italic' : 'normal',
                    textDecoration: isUnderline ? 'underline' : 'none',
                    lineHeight,
                  }}
                  className="flex-1 w-full p-10 bg-transparent outline-none resize-none nova-selectable"
                />
              </div>
            </div>

            {/* Document Footer Bar */}
            <div
              className={`h-6 px-3.5 border-t flex items-center justify-between text-[11px] opacity-60 shrink-0 ${
                isLight ? 'border-black/[0.08] bg-[#F2F2F5]' : 'border-white/[0.08] bg-[#202023]'
              }`}
            >
              <span>{activePath}</span>
              <span className="nova-tabular">
                {wordCount} words • {content.length} characters
              </span>
            </div>
          </div>
        ) : (
          /* Source Code Developer Mode + Live HTML Split Pane */
          <div className="flex-1 flex flex-col min-w-0">
            <div className="flex-1 flex min-h-0">
              {/* SF Mono Line-Numbered Editor */}
              <div
                className={`flex-1 flex min-w-0 font-mono ${
                  isLight ? 'bg-[#FFFFFF] text-[#1D1D1F]' : 'bg-[#161618] text-[#F5F5F7]'
                }`}
              >
                <div
                  ref={codeGutterRef}
                  className={`w-11 py-3 pr-2.5 text-right select-none text-[11.5px] leading-[21px] border-r overflow-hidden shrink-0 nova-tabular ${
                    isLight
                      ? 'bg-[#F7F7F9] border-black/[0.07] text-black/35'
                      : 'bg-[#1B1B1E] border-white/[0.07] text-white/30'
                  }`}
                >
                  {Array.from({ length: lineCount }, (_, i) => (
                    <div key={i}>{i + 1}</div>
                  ))}
                </div>

                <textarea
                  ref={codeTextareaRef}
                  value={content}
                  onChange={(e) => handleChange(e.target.value)}
                  onKeyDown={handleCodeKeyDown}
                  onScroll={(e) => {
                    if (codeGutterRef.current) {
                      codeGutterRef.current.scrollTop = e.currentTarget.scrollTop;
                    }
                  }}
                  spellCheck={false}
                  style={{
                    fontFamily: '"SF Mono", Menlo, Monaco, ui-monospace, monospace',
                  }}
                  className="flex-1 p-3 bg-transparent outline-none resize-none text-[12.5px] leading-[21px] whitespace-pre overflow-auto nova-selectable"
                />
              </div>

              {/* Toggleable Live Sandboxed HTML Preview Split Pane */}
              {showPreview && (
                <div
                  className={`flex-1 border-l flex flex-col min-w-0 ${
                    isLight ? 'border-black/[0.08] bg-white' : 'border-white/[0.08] bg-[#1E1E20]'
                  }`}
                >
                  <div
                    className={`h-8 px-3 border-b flex items-center justify-between text-[11px] shrink-0 ${
                      isLight
                        ? 'bg-[#F5F5F7] border-black/[0.07] text-black/65'
                        : 'bg-[#252528] border-white/[0.07] text-white/70'
                    }`}
                  >
                    <span className="font-medium truncate">
                      {isHtml ? 'Live WebKit HTML Preview' : 'Document Preview'} — {activeFileName}
                    </span>
                    <button
                      onClick={() => setPreviewNonce((n) => n + 1)}
                      title="Reload Preview"
                      className="p-1 rounded hover:bg-black/10 dark:hover:bg-white/10"
                    >
                      <RotateCw size={11.5} />
                    </button>
                  </div>
                  <iframe
                    key={previewNonce}
                    title="TextEdit Live HTML Preview"
                    srcDoc={previewSrcDoc}
                    sandbox="allow-scripts"
                    className="flex-1 w-full border-0 bg-white"
                  />
                </div>
              )}
            </div>

            {/* Developer Status Bar */}
            <div
              className={`h-6 px-3.5 border-t flex items-center justify-between text-[11px] shrink-0 ${
                isLight
                  ? 'bg-[#F2F2F5] border-black/[0.08] text-black/60'
                  : 'bg-[#202023] border-white/[0.08] text-white/55'
              }`}
            >
              <div className="flex items-center gap-3 truncate">
                <span className="font-medium text-[#007AFF]">
                  {detectLanguageLabel(activePath)}
                </span>
                <span className="truncate opacity-80">{activePath}</span>
              </div>
              <div className="flex items-center gap-3 nova-tabular shrink-0">
                <span>UTF-8</span>
                <span>Spaces: 2</span>
                <span>{lineCount} lines</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
