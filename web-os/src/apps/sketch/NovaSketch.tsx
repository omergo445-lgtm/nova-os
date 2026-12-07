import React, { useEffect, useRef, useState } from 'react';
import {
  PenTool,
  Highlighter,
  Pencil,
  StickyNote,
  Shapes,
  Eraser,
  Undo2,
  Trash2,
  ImagePlus,
  Square,
  Circle,
  ArrowUpRight,
  Star,
  X,
} from 'lucide-react';
import { useVfsStore } from '../../core/vfs/vfsStore';
import { useOsStore } from '../../core/os/osStore';
import { useSettingsStore } from '../../core/theme/settingsStore';

type FreeformTool = 'pen' | 'marker' | 'fineliner' | 'eraser';
type ShapeKind = 'rect' | 'circle' | 'arrow' | 'star';

interface StickyCard {
  id: string;
  x: number;
  y: number;
  text: string;
  bg: string;
}

const APPLE_FREEFORM_COLORS = [
  '#007AFF', // Apple Blue
  '#AF52DE', // Purple
  '#FF2D55', // Pink
  '#FF9500', // Orange
  '#FFCC00', // Yellow
  '#34C759', // Green
  '#1D1D1F', // Ink Dark
  '#FFFFFF', // Ink White
];

const STICKY_PALETTE = ['#FEF08A', '#FBCFE8', '#BAE6FD', '#BBF7D0'];

export const NovaSketch: React.FC = () => {
  const writeFile = useVfsStore((s) => s.writeFile);
  const pushNotification = useOsStore((s) => s.pushNotification);
  const flashPillHud = useOsStore((s) => s.flashPillHud);
  const theme = useSettingsStore((s) => s.theme);
  const isLight = theme === 'light';

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const draggingStickyRef = useRef<{ id: string; offsetX: number; offsetY: number } | null>(null);

  const [tool, setTool] = useState<FreeformTool>('pen');
  const [color, setColor] = useState<string>('#007AFF');
  const [shapesMenuOpen, setShapesMenuOpen] = useState<boolean>(false);
  const [snapshots, setSnapshots] = useState<string[]>([]);
  const [stickies, setStickies] = useState<StickyCard[]>([
    {
      id: 'st-seed',
      x: 56,
      y: 84,
      text: 'macOS 27 Tahoe\nLiquid Glass Board',
      bg: '#FEF08A',
    },
  ]);

  // Seed clean starter Freeform curve on transparent stroke canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    const grad = ctx.createLinearGradient(240, 160, 680, 360);
    grad.addColorStop(0, '#007AFF');
    grad.addColorStop(0.5, '#AF52DE');
    grad.addColorStop(1, '#FF2D55');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 4.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(250, 290);
    ctx.bezierCurveTo(370, 130, 510, 410, 670, 210);
    ctx.stroke();
    ctx.restore();
  }, []);

  const pushSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSnapshots((prev) => [canvas.toDataURL('image/png'), ...prev.slice(0, 14)]);
  };

  const getCanvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const configureStrokeContext = (ctx: CanvasRenderingContext2D) => {
    if (tool === 'eraser') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.globalAlpha = 1;
      ctx.lineWidth = 26;
      ctx.strokeStyle = 'rgba(0,0,0,1)';
    } else if (tool === 'marker') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 0.32;
      ctx.lineWidth = 18;
      ctx.strokeStyle = color;
    } else if (tool === 'fineliner') {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = color;
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      ctx.lineWidth = 4.5;
      ctx.strokeStyle = color;
    }
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const handlePointerDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (shapesMenuOpen) setShapesMenuOpen(false);
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    pushSnapshot();
    drawingRef.current = true;
    const pt = getCanvasCoords(e);
    lastPtRef.current = pt;
    ctx.save();
    configureStrokeContext(ctx);
    ctx.beginPath();
    ctx.moveTo(pt.x, pt.y);
    ctx.lineTo(pt.x + 0.1, pt.y + 0.1);
    ctx.stroke();
    ctx.restore();
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPtRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const pt = getCanvasCoords(e);
    ctx.save();
    configureStrokeContext(ctx);
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    ctx.restore();
    lastPtRef.current = pt;
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const handleStampSticky = () => {
    const idx = stickies.length;
    const bg = STICKY_PALETTE[idx % STICKY_PALETTE.length];
    setStickies((prev) => [
      ...prev,
      {
        id: `sticky-${Date.now()}`,
        x: 90 + (idx % 5) * 34,
        y: 110 + (idx % 4) * 28,
        text: 'New Idea…',
        bg,
      },
    ]);
  };

  const handleStampShape = (shape: ShapeKind) => {
    setShapesMenuOpen(false);
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    pushSnapshot();

    const cx = canvas.width / 2 + (Math.random() * 140 - 70);
    const cy = canvas.height / 2 + (Math.random() * 80 - 40);

    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.strokeStyle = color;
    ctx.fillStyle = `${color}22`;
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    if (shape === 'rect') {
      ctx.beginPath();
      ctx.roundRect(cx - 70, cy - 48, 140, 96, 16);
      ctx.fill();
      ctx.stroke();
    } else if (shape === 'circle') {
      ctx.beginPath();
      ctx.arc(cx, cy, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (shape === 'arrow') {
      ctx.beginPath();
      ctx.moveTo(cx - 65, cy + 35);
      ctx.lineTo(cx + 55, cy - 35);
      ctx.moveTo(cx + 32, cy - 38);
      ctx.lineTo(cx + 55, cy - 35);
      ctx.lineTo(cx + 46, cy - 13);
      ctx.stroke();
    } else if (shape === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? 54 : 24;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        const px = cx + Math.cos(a) * r;
        const py = cy + Math.sin(a) * r;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
  };

  const handleUndo = () => {
    const [latest, ...rest] = snapshots;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!latest || !canvas || !ctx) return;
    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = latest;
    setSnapshots(rest);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    pushSnapshot();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setStickies([]);
  };

  const handleExportToPhotos = () => {
    const strokeCanvas = canvasRef.current;
    if (!strokeCanvas) return;

    // Composite dot-grid background + strokes + sticky notes into a clean PNG
    const out = document.createElement('canvas');
    out.width = strokeCanvas.width;
    out.height = strokeCanvas.height;
    const octx = out.getContext('2d');
    if (!octx) return;

    octx.fillStyle = isLight ? '#F5F5F7' : '#1C1C1E';
    octx.fillRect(0, 0, out.width, out.height);

    // Subtle Freeform dot grid
    octx.fillStyle = isLight ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.12)';
    for (let x = 20; x < out.width; x += 22) {
      for (let y = 20; y < out.height; y += 22) {
        octx.beginPath();
        octx.arc(x, y, 1, 0, Math.PI * 2);
        octx.fill();
      }
    }

    // Draw freehand & shape strokes
    octx.drawImage(strokeCanvas, 0, 0);

    // Render sticky notes onto exported board
    const boardRect = strokeCanvas.getBoundingClientRect();
    const scaleX = boardRect.width > 0 ? out.width / boardRect.width : 1;
    const scaleY = boardRect.height > 0 ? out.height / boardRect.height : 1;

    for (const st of stickies) {
      const sx = st.x * scaleX;
      const sy = st.y * scaleY;
      const sw = 156 * scaleX;
      const sh = 120 * scaleY;
      octx.save();
      octx.shadowColor = 'rgba(0,0,0,0.22)';
      octx.shadowBlur = 14;
      octx.shadowOffsetY = 6;
      octx.fillStyle = st.bg;
      octx.beginPath();
      octx.roundRect(sx, sy, sw, sh, 10);
      octx.fill();
      octx.restore();

      octx.fillStyle = '#1D1D1F';
      octx.font = `600 ${Math.round(13 * scaleX)}px -apple-system, sans-serif`;
      st.text.split('\n').forEach((line, lIdx) => {
        octx.fillText(line, sx + 14 * scaleX, sy + (28 + lIdx * 18) * scaleY);
      });
    }

    const pngUrl = out.toDataURL('image/png');
    const stamp = new Date().toTimeString().slice(0, 8).replace(/:/g, '');
    const fileName = `Freeform-${stamp}.png`;
    const fullPath = `/Users/nova/Pictures/${fileName}`;
    writeFile(fullPath, pngUrl, 'image/png');

    flashPillHud({
      icon: 'check',
      label: 'Exported to Photos',
      sublabel: fullPath,
    });
    pushNotification({
      appId: 'sketch',
      title: 'Exported to Photos',
      body: `${fileName} saved to /Users/nova/Pictures.`,
    });
  };

  return (
    <div
      onMouseMove={(e) => {
        if (!draggingStickyRef.current || !canvasRef.current) return;
        const rect = canvasRef.current.getBoundingClientRect();
        const nx = Math.max(12, Math.min(rect.width - 168, e.clientX - rect.left - draggingStickyRef.current.offsetX));
        const ny = Math.max(56, Math.min(rect.height - 130, e.clientY - rect.top - draggingStickyRef.current.offsetY));
        const targetId = draggingStickyRef.current.id;
        setStickies((prev) =>
          prev.map((s) => (s.id === targetId ? { ...s, x: nx, y: ny } : s))
        );
      }}
      onMouseUp={() => {
        draggingStickyRef.current = null;
      }}
      style={{
        backgroundColor: isLight ? '#F5F5F7' : '#1C1C1E',
        backgroundImage: isLight
          ? 'radial-gradient(rgba(0, 0, 0, 0.16) 1.1px, transparent 1.1px)'
          : 'radial-gradient(rgba(255, 255, 255, 0.15) 1.1px, transparent 1.1px)',
        backgroundSize: '22px 22px',
      }}
      className={`relative h-full w-full overflow-hidden select-none ${
        isLight ? 'text-[#1D1D1F]' : 'text-[#F5F5F7]'
      }`}
    >
      {/* Floating Rounded Liquid Glass Top Tool Pill */}
      <div className="absolute top-3 inset-x-3 flex items-center justify-between pointer-events-none z-20">
        {/* Board Title Pill */}
        <div
          className={`pointer-events-auto px-3 py-1.5 rounded-full backdrop-blur-2xl border text-[12px] font-semibold shadow-sm ${
            isLight
              ? 'bg-white/82 border-black/[0.08]'
              : 'bg-[#2C2C2E]/85 border-white/[0.12]'
          }`}
        >
          Untitled Board
        </div>

        {/* Center Freeform Drawing & Stamp Pill */}
        <div
          className={`pointer-events-auto flex items-center gap-1 px-2.5 py-1.5 rounded-full backdrop-blur-2xl border ${
            isLight
              ? 'bg-white/86 border-black/[0.09] shadow-[0_8px_28px_rgba(0,0,0,0.10),inset_0_1px_0_rgba(255,255,255,0.9)]'
              : 'bg-[#28282C]/88 border-white/[0.14] shadow-[0_12px_32px_rgba(0,0,0,0.48),inset_0_0.5px_0_rgba(255,255,255,0.2)]'
          }`}
        >
          {/* Pen, Marker, Fineliner, Eraser */}
          {(
            [
              { id: 'pen', label: 'Pen', icon: PenTool },
              { id: 'marker', label: 'Marker', icon: Highlighter },
              { id: 'fineliner', label: 'Fineliner', icon: Pencil },
              { id: 'eraser', label: 'Eraser', icon: Eraser },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = tool === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setTool(item.id)}
                title={item.label}
                className={`p-1.5 rounded-full transition ${
                  active
                    ? 'bg-[#007AFF] text-white shadow-xs'
                    : isLight
                      ? 'hover:bg-black/[0.06] opacity-75'
                      : 'hover:bg-white/[0.1] opacity-80'
                }`}
              >
                <Icon size={14.5} />
              </button>
            );
          })}

          <span
            className={`h-4 w-[1px] mx-1 ${
              isLight ? 'bg-black/12' : 'bg-white/15'
            }`}
          />

          {/* Sticky Note Stamp */}
          <button
            onClick={handleStampSticky}
            title="Add Sticky Note"
            className={`p-1.5 rounded-full transition ${
              isLight ? 'hover:bg-black/[0.06]' : 'hover:bg-white/[0.1]'
            }`}
          >
            <StickyNote size={14.5} className="text-[#FF9500]" />
          </button>

          {/* Shapes Popover */}
          <div className="relative">
            <button
              onClick={() => setShapesMenuOpen((o) => !o)}
              title="Insert Shape"
              className={`p-1.5 rounded-full transition ${
                shapesMenuOpen
                  ? 'bg-[#007AFF]/15 text-[#007AFF]'
                  : isLight
                    ? 'hover:bg-black/[0.06]'
                    : 'hover:bg-white/[0.1]'
              }`}
            >
              <Shapes size={14.5} className="text-[#007AFF]" />
            </button>

            {shapesMenuOpen && (
              <div
                className={`absolute left-1/2 -translate-x-1/2 top-10 p-1.5 rounded-[12px] backdrop-blur-2xl border flex items-center gap-1 shadow-xl z-30 ${
                  isLight
                    ? 'bg-white/95 border-black/10 text-[#1D1D1F]'
                    : 'bg-[#2C2C2E]/95 border-white/15 text-white'
                }`}
              >
                {(
                  [
                    { id: 'rect', label: 'Rounded Box', icon: Square },
                    { id: 'circle', label: 'Circle', icon: Circle },
                    { id: 'arrow', label: 'Arrow', icon: ArrowUpRight },
                    { id: 'star', label: 'Star', icon: Star },
                  ] as const
                ).map((sh) => {
                  const Icon = sh.icon;
                  return (
                    <button
                      key={sh.id}
                      onClick={() => handleStampShape(sh.id)}
                      title={sh.label}
                      className="p-2 rounded-[8px] hover:bg-[#007AFF] hover:text-white transition"
                    >
                      <Icon size={15} />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <span
            className={`h-4 w-[1px] mx-1 ${
              isLight ? 'bg-black/12' : 'bg-white/15'
            }`}
          />

          {/* Color Dots */}
          <div className="flex items-center gap-1 px-0.5">
            {APPLE_FREEFORM_COLORS.map((hex) => {
              const active = color === hex && tool !== 'eraser';
              return (
                <button
                  key={hex}
                  onClick={() => {
                    setColor(hex);
                    if (tool === 'eraser') setTool('pen');
                  }}
                  style={{ backgroundColor: hex }}
                  className={`h-4 w-4 rounded-full border transition ${
                    active
                      ? 'scale-125 ring-2 ring-[#007AFF] border-white'
                      : 'border-black/20 hover:scale-110'
                  }`}
                />
              );
            })}
          </div>

          <span
            className={`h-4 w-[1px] mx-1 ${
              isLight ? 'bg-black/12' : 'bg-white/15'
            }`}
          />

          {/* Undo & Clear */}
          <button
            disabled={snapshots.length === 0}
            onClick={handleUndo}
            title="Undo"
            className="p-1.5 rounded-full hover:bg-current/10 disabled:opacity-30 transition"
          >
            <Undo2 size={14} />
          </button>
          <button
            onClick={handleClear}
            title="Clear Board"
            className="p-1.5 rounded-full hover:bg-red-500/15 hover:text-red-500 transition"
          >
            <Trash2 size={14} />
          </button>
        </div>

        {/* Right: Export to Photos Pill */}
        <button
          onClick={handleExportToPhotos}
          className="pointer-events-auto flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#007AFF] hover:bg-[#0071EB] text-white text-[12px] font-semibold shadow-md transition active:scale-95"
        >
          <ImagePlus size={13.5} />
          <span>Export to Photos</span>
        </button>
      </div>

      {/* Draggable & Editable Sticky Notes Layer */}
      {stickies.map((st) => (
        <div
          key={st.id}
          style={{ left: st.x, top: st.y, backgroundColor: st.bg }}
          className="group absolute w-[156px] min-h-[116px] rounded-[10px] p-2.5 shadow-[0_10px_24px_rgba(0,0,0,0.18)] border border-black/10 text-[#1D1D1F] z-10 flex flex-col"
        >
          <div
            onMouseDown={(e) => {
              const cardRect = e.currentTarget.parentElement!.getBoundingClientRect();
              draggingStickyRef.current = {
                id: st.id,
                offsetX: e.clientX - cardRect.left,
                offsetY: e.clientY - cardRect.top,
              };
            }}
            className="h-4 flex items-center justify-between cursor-grab active:cursor-grabbing opacity-60 hover:opacity-100 mb-0.5"
          >
            <span className="text-[9px] uppercase tracking-wider font-bold">Note</span>
            <button
              onClick={() =>
                setStickies((prev) => prev.filter((item) => item.id !== st.id))
              }
              className="opacity-0 group-hover:opacity-100 p-0.5 rounded hover:bg-black/10"
            >
              <X size={10} />
            </button>
          </div>
          <textarea
            value={st.text}
            onChange={(e) => {
              const val = e.target.value;
              setStickies((prev) =>
                prev.map((item) => (item.id === st.id ? { ...item, text: val } : item))
              );
            }}
            rows={3}
            className="w-full flex-1 bg-transparent outline-none resize-none text-[12.5px] font-medium leading-snug text-[#1D1D1F] nova-selectable"
          />
        </div>
      ))}

      {/* Infinite-Feel Transparent Ink Canvas over Dot-Grid */}
      <canvas
        ref={canvasRef}
        width={1100}
        height={700}
        onMouseDown={handlePointerDown}
        onMouseMove={handlePointerMove}
        onMouseUp={handlePointerUp}
        onMouseLeave={handlePointerUp}
        className="h-full w-full cursor-crosshair"
      />

      {/* Bottom-Left Zoom Readout Pill */}
      <div
        className={`absolute left-3 bottom-3 px-2.5 py-1 rounded-full backdrop-blur-xl border text-[11px] font-medium nova-tabular pointer-events-none ${
          isLight
            ? 'bg-white/80 border-black/[0.08] text-black/65'
            : 'bg-[#2C2C2E]/80 border-white/[0.1] text-white/65'
        }`}
      >
        100% • Dot Grid
      </div>
    </div>
  );
};
