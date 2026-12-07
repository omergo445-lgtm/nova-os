import React, { useMemo, useState } from 'react';
import {
  Images,
  CalendarDays,
  Sparkles,
  Heart,
  Download,
  SlidersHorizontal,
  ChevronLeft,
  Square,
  RectangleHorizontal,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Share,
  Wallpaper,
  Upload,
} from 'lucide-react';
import { useVfsStore } from '../../core/vfs/vfsStore';
import { useSettingsStore } from '../../core/theme/settingsStore';
import { useOsStore } from '../../core/os/osStore';

interface PhotosAppProps {
  initialPath?: string;
}

type PhotosSection = 'library' | 'days' | 'memories' | 'favorites' | 'imports';

interface PhotoAdjustments {
  lightExposure: number; // -50..50
  lightContrast: number; // -50..50
  lightHighlights: number; // -50..50
  colorSaturation: number; // -100..100
  colorWarmth: number; // -40..40
  bwIntensity: number; // 0..100
}

const DEFAULT_ADJUSTMENTS: PhotoAdjustments = {
  lightExposure: 0,
  lightContrast: 0,
  lightHighlights: 0,
  colorSaturation: 0,
  colorWarmth: 0,
  bwIntensity: 0,
};

function buildCssFilter(adj: PhotoAdjustments): string {
  const brightness = Math.max(40, 100 + adj.lightExposure + Math.round(adj.lightHighlights * 0.35));
  const contrast = Math.max(50, 100 + adj.lightContrast);
  const saturate = Math.max(0, 100 + adj.colorSaturation);
  const grayscale = Math.max(0, Math.min(100, adj.bwIntensity));
  const sepia = adj.colorWarmth > 0 ? Math.round(adj.colorWarmth * 0.6) : 0;
  const hue = adj.colorWarmth < 0 ? Math.round(adj.colorWarmth * 0.45) : 0;
  return `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturate}%) grayscale(${grayscale}%) sepia(${sepia}%) hue-rotate(${hue}deg)`;
}

export const PhotosApp: React.FC<PhotosAppProps> = ({ initialPath }) => {
  const nodes = useVfsStore((s) => s.nodes);
  const writeFile = useVfsStore((s) => s.writeFile);
  const theme = useSettingsStore((s) => s.theme);
  const addCustomWallpaper = useSettingsStore((s) => s.addCustomWallpaper);
  const addToDropShelf = useOsStore((s) => s.addToDropShelf);
  const flashPillHud = useOsStore((s) => s.flashPillHud);

  const isLight = theme === 'light';

  const images = useMemo(
    () =>
      nodes
        .filter((n) => !n.trashed && n.type === 'file' && n.mimeType.startsWith('image/'))
        .sort((a, b) => b.updatedAt - a.updatedAt),
    [nodes]
  );

  const [section, setSection] = useState<PhotosSection>('library');
  const [selectedPath, setSelectedPath] = useState<string>(
    initialPath ?? images[0]?.path ?? ''
  );
  const [loupeOpen, setLoupeOpen] = useState<boolean>(Boolean(initialPath));
  const [editMode, setEditMode] = useState<boolean>(false);

  // Grid presentation controls
  const [gridMode, setGridMode] = useState<'square' | 'aspect'>('square');
  const [zoomCols, setZoomCols] = useState<number>(3); // 2..5 columns (lower = larger tiles)

  // Favorites & per-photo non-destructive adjustments
  const [favoritePaths, setFavoritePaths] = useState<Record<string, boolean>>(() => {
    const seed: Record<string, boolean> = {};
    if (images[0]) seed[images[0].path] = true;
    return seed;
  });
  const [adjustmentsMap, setAdjustmentsMap] = useState<Record<string, PhotoAdjustments>>({});

  const visibleImages = useMemo(() => {
    if (section === 'favorites') {
      return images.filter((img) => Boolean(favoritePaths[img.path]));
    }
    if (section === 'imports') {
      return images.filter(
        (img) =>
          /freeform|sketch|import/i.test(img.name) || !img.id.startsWith('seed-')
      );
    }
    return images;
  }, [images, section, favoritePaths]);

  const currentPhoto = useMemo(() => {
    const exact = images.find((i) => i.path === selectedPath);
    return exact ?? visibleImages[0] ?? images[0] ?? null;
  }, [images, visibleImages, selectedPath]);

  const currentAdj = currentPhoto
    ? adjustmentsMap[currentPhoto.path] ?? DEFAULT_ADJUSTMENTS
    : DEFAULT_ADJUSTMENTS;

  const updateCurrentAdj = (patch: Partial<PhotoAdjustments>) => {
    if (!currentPhoto) return;
    setAdjustmentsMap((prev) => ({
      ...prev,
      [currentPhoto.path]: {
        ...(prev[currentPhoto.path] ?? DEFAULT_ADJUSTMENTS),
        ...patch,
      },
    }));
  };

  const resetCurrentAdj = () => {
    if (!currentPhoto) return;
    setAdjustmentsMap((prev) => ({
      ...prev,
      [currentPhoto.path]: DEFAULT_ADJUSTMENTS,
    }));
  };

  const toggleFavorite = (path: string) => {
    setFavoritePaths((prev) => ({ ...prev, [path]: !prev[path] }));
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
      const targetPath = `/Users/nova/Pictures/${safeName}`;
      writeFile(targetPath, reader.result, file.type || 'image/png');
      setSelectedPath(targetPath);
      setSection('imports');
    };
    reader.readAsDataURL(file);
  };

  const handleSetWallpaper = async () => {
    if (!currentPhoto) return;
    const cleanTitle = currentPhoto.name.replace(/\.[^.]+$/, '');
    await addCustomWallpaper(cleanTitle, currentPhoto.content);
    flashPillHud({
      icon: 'sparkles',
      label: 'Desktop Picture Updated',
      sublabel: `${cleanTitle} applied to macOS 27 Desktop`,
    });
  };

  const isCurrentFav = currentPhoto ? Boolean(favoritePaths[currentPhoto.path]) : false;
  const gridColsClass =
    zoomCols <= 2
      ? 'grid-cols-2'
      : zoomCols === 3
        ? 'grid-cols-3'
        : zoomCols === 4
          ? 'grid-cols-4'
          : 'grid-cols-5';

  // Studio Dark surface overrides light mode when inside Edit Studio Inspector
  const studioDark = editMode;

  return (
    <div
      className={`flex h-full text-[13px] select-none overflow-hidden transition-colors duration-200 ${
        studioDark
          ? 'bg-[#121214] text-white'
          : isLight
            ? 'bg-[#F5F5F7] text-[#1D1D1F]'
            : 'bg-[#18181B] text-[#F5F5F7]'
      }`}
    >
      {/* Left Floating Liquid Glass Sidebar (hidden during Studio Edit mode for full focus) */}
      {!editMode && (
        <aside
          className={`w-[192px] m-2 mr-0 rounded-[12px] p-2.5 flex flex-col justify-between shrink-0 backdrop-blur-2xl border ${
            isLight
              ? 'bg-white/75 border-black/[0.08] shadow-[0_2px_10px_rgba(0,0,0,0.04)]'
              : 'bg-white/[0.05] border-white/[0.10] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.16)]'
          }`}
        >
          <div className="space-y-4">
            <div>
              <div className="px-2.5 mb-1 text-[11px] font-semibold tracking-tight opacity-45">
                Photos
              </div>
              <div className="space-y-0.5">
                {(
                  [
                    { id: 'library', label: 'Library', icon: Images, count: images.length },
                    { id: 'days', label: 'Days', icon: CalendarDays },
                    { id: 'memories', label: 'Memories', icon: Sparkles },
                    {
                      id: 'favorites',
                      label: 'Favorites',
                      icon: Heart,
                      count: Object.values(favoritePaths).filter(Boolean).length,
                    },
                    { id: 'imports', label: 'Imports', icon: Download },
                  ] as const
                ).map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setSection(item.id);
                        setLoupeOpen(false);
                      }}
                      className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-[8px] text-[12.5px] transition ${
                        active
                          ? isLight
                            ? 'bg-black/[0.08] font-semibold'
                            : 'bg-white/[0.12] font-semibold'
                          : isLight
                            ? 'hover:bg-black/[0.04]'
                            : 'hover:bg-white/[0.06]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 truncate">
                        <Icon
                          size={14.5}
                          className={
                            item.id === 'favorites'
                              ? 'text-[#FF2D55] shrink-0'
                              : 'text-[#007AFF] shrink-0'
                          }
                        />
                        <span className="truncate">{item.label}</span>
                      </span>
                      {'count' in item && typeof item.count === 'number' && (
                        <span className="text-[11px] opacity-45 nova-tabular">
                          {item.count}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Import Photo into VFS Pictures */}
          <div
            className={`pt-2.5 border-t ${
              isLight ? 'border-black/[0.07]' : 'border-white/[0.08]'
            }`}
          >
            <label
              className={`w-full py-1.5 px-3 rounded-[8px] font-medium text-[12px] cursor-pointer flex items-center justify-center gap-1.5 border transition ${
                isLight
                  ? 'bg-white border-black/10 hover:bg-black/[0.03]'
                  : 'bg-white/[0.07] border-white/10 hover:bg-white/[0.12]'
              }`}
            >
              <Upload size={13} className="text-[#007AFF]" />
              <span>Import Photo</span>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleImportFile(f);
                }}
                className="hidden"
              />
            </label>
          </div>
        </aside>
      )}

      {/* Main Content + Studio Inspector */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top macOS Photos Toolbar */}
        <div
          className={`h-11 px-3.5 border-b flex items-center justify-between gap-3 shrink-0 ${
            studioDark
              ? 'bg-[#1C1C1E] border-white/[0.09]'
              : isLight
                ? 'bg-[#ECECEF]/85 border-black/[0.08]'
                : 'bg-[#242428]/85 border-white/[0.08]'
          }`}
        >
          {/* Left: Back Button or Aspect/Square + Zoom Density Slider */}
          <div className="flex items-center gap-2.5">
            {loupeOpen || editMode ? (
              <button
                onClick={() => {
                  setEditMode(false);
                  setLoupeOpen(false);
                }}
                className="flex items-center gap-1 px-2 py-1 rounded-[7px] text-[12.5px] font-medium hover:bg-current/10 transition"
              >
                <ChevronLeft size={15} />
                <span>Library</span>
              </button>
            ) : (
              <>
                {/* Aspect / Square Grid Toggle */}
                <div
                  className={`flex items-center p-0.5 rounded-[7px] border ${
                    isLight
                      ? 'bg-black/[0.05] border-black/[0.06]'
                      : 'bg-white/[0.06] border-white/[0.08]'
                  }`}
                >
                  <button
                    onClick={() => setGridMode('square')}
                    title="Square Photo Grid"
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-[5px] text-[11.5px] font-medium transition ${
                      gridMode === 'square'
                        ? isLight
                          ? 'bg-white shadow-xs text-[#1D1D1F]'
                          : 'bg-white/18 text-white'
                        : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    <Square size={11} />
                    <span>Square</span>
                  </button>
                  <button
                    onClick={() => setGridMode('aspect')}
                    title="Aspect Ratio Grid"
                    className={`flex items-center gap-1 px-2 py-0.5 rounded-[5px] text-[11.5px] font-medium transition ${
                      gridMode === 'aspect'
                        ? isLight
                          ? 'bg-white shadow-xs text-[#1D1D1F]'
                          : 'bg-white/18 text-white'
                        : 'opacity-65 hover:opacity-100'
                    }`}
                  >
                    <RectangleHorizontal size={11} />
                    <span>Aspect</span>
                  </button>
                </div>

                {/* Zoom Density Slider */}
                <div className="hidden sm:flex items-center gap-1.5 ml-1">
                  <ZoomOut size={12.5} className="opacity-50" />
                  <input
                    type="range"
                    min={2}
                    max={5}
                    step={1}
                    // Invert visually so dragging right zooms IN (fewer columns = bigger photos)
                    value={7 - zoomCols}
                    onChange={(e) => setZoomCols(7 - Number(e.target.value))}
                    className="w-20 accent-[#007AFF] cursor-pointer h-1"
                    title="Grid Zoom Density"
                  />
                  <ZoomIn size={12.5} className="opacity-50" />
                </div>
              </>
            )}
          </div>

          {/* Center Title */}
          <div className="font-semibold text-[13px] truncate">
            {editMode && currentPhoto
              ? `Adjust — ${currentPhoto.name.replace(/\.[^.]+$/, '')}`
              : loupeOpen && currentPhoto
                ? currentPhoto.name.replace(/\.[^.]+$/, '')
                : section === 'library'
                  ? `All Photos (${images.length})`
                  : section === 'days'
                    ? 'Days'
                    : section === 'memories'
                      ? 'Memories'
                      : section === 'favorites'
                        ? 'Favorites'
                        : 'Imports'}
          </div>

          {/* Right Actions: ♡ Favorite, Share, Set Wallpaper, Edit / Done */}
          <div className="flex items-center gap-1.5 shrink-0">
            {currentPhoto && (
              <>
                <button
                  onClick={() => toggleFavorite(currentPhoto.path)}
                  title={isCurrentFav ? 'Unfavorite' : 'Favorite (♡)'}
                  className={`p-1.5 rounded-[7px] transition ${
                    isCurrentFav
                      ? 'text-[#FF2D55] bg-[#FF2D55]/12'
                      : 'opacity-75 hover:opacity-100 hover:bg-current/10'
                  }`}
                >
                  <Heart
                    size={15}
                    fill={isCurrentFav ? '#FF2D55' : 'none'}
                  />
                </button>

                <button
                  onClick={() =>
                    addToDropShelf({
                      kind: 'image',
                      label: currentPhoto.name,
                      filePath: currentPhoto.path,
                    })
                  }
                  title="Share to Drop Shelf"
                  className="p-1.5 rounded-[7px] opacity-75 hover:opacity-100 hover:bg-current/10 transition"
                >
                  <Share size={14.5} />
                </button>

                <button
                  onClick={() => {
                    if (editMode) {
                      setEditMode(false);
                    } else {
                      setLoupeOpen(true);
                      setEditMode(true);
                    }
                  }}
                  className={`flex items-center gap-1 px-3 py-1 rounded-[7px] text-[12px] font-medium transition ${
                    editMode
                      ? 'bg-[#FFD60A] text-[#1C1C1E] font-semibold'
                      : 'bg-[#007AFF] hover:bg-[#0071EB] text-white'
                  }`}
                >
                  <SlidersHorizontal size={12.5} />
                  <span>{editMode ? 'Done' : 'Edit'}</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Workspace Body */}
        {!currentPhoto ? (
          <div className="flex-1 flex items-center justify-center opacity-45">
            No photos found in Library
          </div>
        ) : editMode || loupeOpen ? (
          /* Single Photo Loupe + Dark Studio Inspector (when editMode is true) */
          <div className="flex-1 flex min-h-0">
            {/* Loupe Canvas */}
            <div className="flex-1 p-6 flex flex-col items-center justify-center overflow-hidden relative">
              <img
                src={currentPhoto.content}
                alt={currentPhoto.name}
                style={{ filter: buildCssFilter(currentAdj) }}
                className="max-h-full max-w-full rounded-[12px] shadow-2xl object-contain transition-[filter] duration-75"
              />

              {/* Bottom Filmstrip in Loupe Mode */}
              {!editMode && images.length > 1 && (
                <div className="mt-4 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full backdrop-blur-xl bg-black/25 border border-white/10 overflow-x-auto max-w-full">
                  {images.map((img) => {
                    const active = img.path === currentPhoto.path;
                    return (
                      <button
                        key={img.id}
                        onClick={() => setSelectedPath(img.path)}
                        className={`h-9 rounded-[5px] overflow-hidden transition-all shrink-0 ${
                          active ? 'w-14 ring-2 ring-[#007AFF]' : 'w-9 opacity-60 hover:opacity-100'
                        }`}
                      >
                        <img
                          src={img.content}
                          alt={img.name}
                          className="h-full w-full object-cover"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* macOS Photos Dark Studio Inspector */}
            {editMode && (
              <aside className="w-[272px] bg-[#1C1C1E] border-l border-white/10 p-4 flex flex-col justify-between overflow-y-auto shrink-0 text-white">
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="text-[13px] font-semibold tracking-tight">Adjust</span>
                    <button
                      onClick={resetCurrentAdj}
                      className="flex items-center gap-1 text-[11.5px] text-[#FFD60A] hover:opacity-85"
                    >
                      <RotateCcw size={11.5} />
                      <span>Reset</span>
                    </button>
                  </div>

                  {/* Light Section */}
                  <div className="rounded-[11px] bg-[#262629] border border-white/8 p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold">Light</span>
                      <span className="text-[10.5px] text-white/45 nova-tabular">
                        {currentAdj.lightExposure >= 0
                          ? `+${currentAdj.lightExposure}`
                          : currentAdj.lightExposure}
                      </span>
                    </div>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-white/70">
                        <span>Exposure</span>
                        <span className="nova-tabular">{currentAdj.lightExposure}</span>
                      </div>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        value={currentAdj.lightExposure}
                        onChange={(e) =>
                          updateCurrentAdj({ lightExposure: Number(e.target.value) })
                        }
                        className="w-full accent-[#FFD60A] h-1 cursor-pointer"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-white/70">
                        <span>Brilliance</span>
                        <span className="nova-tabular">{currentAdj.lightHighlights}</span>
                      </div>
                      <input
                        type="range"
                        min={-50}
                        max={50}
                        value={currentAdj.lightHighlights}
                        onChange={(e) =>
                          updateCurrentAdj({ lightHighlights: Number(e.target.value) })
                        }
                        className="w-full accent-[#FFD60A] h-1 cursor-pointer"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-white/70">
                        <span>Contrast</span>
                        <span className="nova-tabular">{currentAdj.lightContrast}</span>
                      </div>
                      <input
                        type="range"
                        min={-40}
                        max={50}
                        value={currentAdj.lightContrast}
                        onChange={(e) =>
                          updateCurrentAdj({ lightContrast: Number(e.target.value) })
                        }
                        className="w-full accent-[#FFD60A] h-1 cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* Color Section */}
                  <div className="rounded-[11px] bg-[#262629] border border-white/8 p-3 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold">Color</span>
                      <span className="text-[10.5px] text-white/45 nova-tabular">
                        {currentAdj.colorSaturation}
                      </span>
                    </div>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-white/70">
                        <span>Saturation</span>
                        <span className="nova-tabular">{currentAdj.colorSaturation}</span>
                      </div>
                      <input
                        type="range"
                        min={-100}
                        max={100}
                        value={currentAdj.colorSaturation}
                        onChange={(e) =>
                          updateCurrentAdj({ colorSaturation: Number(e.target.value) })
                        }
                        className="w-full accent-[#0A84FF] h-1 cursor-pointer"
                      />
                    </label>

                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-white/70">
                        <span>Warmth</span>
                        <span className="nova-tabular">{currentAdj.colorWarmth}</span>
                      </div>
                      <input
                        type="range"
                        min={-40}
                        max={40}
                        value={currentAdj.colorWarmth}
                        onChange={(e) =>
                          updateCurrentAdj({ colorWarmth: Number(e.target.value) })
                        }
                        className="w-full accent-[#FF9F0A] h-1 cursor-pointer"
                      />
                    </label>
                  </div>

                  {/* B&W Section */}
                  <div className="rounded-[11px] bg-[#262629] border border-white/8 p-3 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] font-semibold">B&amp;W</span>
                      <span className="text-[10.5px] text-white/45 nova-tabular">
                        {currentAdj.bwIntensity}%
                      </span>
                    </div>
                    <label className="block space-y-1">
                      <div className="flex justify-between text-[11px] text-white/70">
                        <span>Intensity</span>
                        <span className="nova-tabular">{currentAdj.bwIntensity}%</span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={currentAdj.bwIntensity}
                        onChange={(e) =>
                          updateCurrentAdj({ bwIntensity: Number(e.target.value) })
                        }
                        className="w-full accent-white h-1 cursor-pointer"
                      />
                    </label>
                  </div>
                </div>

                {/* Set Wallpaper Button wired to useSettingsStore */}
                <div className="pt-4 border-t border-white/10">
                  <button
                    onClick={handleSetWallpaper}
                    className="w-full py-2 px-3 rounded-[9px] bg-[#0A84FF] hover:bg-[#0071EB] text-white font-semibold text-[12.5px] flex items-center justify-center gap-2 shadow-md transition"
                  >
                    <Wallpaper size={14} />
                    <span>Set Wallpaper</span>
                  </button>
                </div>
              </aside>
            )}
          </div>
        ) : (
          /* Library / Days / Memories / Favorites / Imports Grid View */
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {/* Memories / Days Curated Hero Banner */}
            {(section === 'memories' || section === 'days') && images[0] && (
              <div
                onClick={() => {
                  setSelectedPath(images[0].path);
                  setLoupeOpen(true);
                }}
                className="relative h-52 rounded-[16px] overflow-hidden cursor-pointer group shadow-md"
              >
                <img
                  src={images[0].content}
                  alt={images[0].name}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent flex flex-col justify-end p-5 text-white">
                  <span className="text-[11px] uppercase tracking-widest font-semibold text-white/80">
                    {section === 'memories' ? 'FEATURED MEMORY' : 'RECENT HIGHLIGHTS'}
                  </span>
                  <h2 className="text-[22px] font-bold tracking-tight">
                    {section === 'memories' ? 'Sierra Light & Glass' : 'December Collection'}
                  </h2>
                  <span className="text-[12px] text-white/80">
                    {images.length} Photos • Click to view
                  </span>
                </div>
              </div>
            )}

            {visibleImages.length === 0 ? (
              <div className="py-16 text-center opacity-45 text-[13px]">
                {section === 'favorites'
                  ? 'No Favorites yet — click ♡ on any photo to add it here.'
                  : 'No imported items yet — export from Freeform or click Import Photo.'}
              </div>
            ) : (
              <div className={`grid ${gridColsClass} gap-2.5`}>
                {visibleImages.map((img) => {
                  const selected = currentPhoto?.id === img.id;
                  const fav = Boolean(favoritePaths[img.path]);
                  const imgAdj = adjustmentsMap[img.path] ?? DEFAULT_ADJUSTMENTS;
                  return (
                    <div
                      key={img.id}
                      onClick={() => setSelectedPath(img.path)}
                      onDoubleClick={() => {
                        setSelectedPath(img.path);
                        setLoupeOpen(true);
                      }}
                      className={`group relative rounded-[10px] overflow-hidden cursor-pointer border transition ${
                        gridMode === 'square' ? 'aspect-square' : 'aspect-[16/10]'
                      } ${
                        selected
                          ? 'ring-2 ring-[#007AFF] border-[#007AFF]'
                          : isLight
                            ? 'border-black/[0.08]'
                            : 'border-white/[0.08]'
                      }`}
                    >
                      <img
                        src={img.content}
                        alt={img.name}
                        style={{ filter: buildCssFilter(imgAdj) }}
                        className={`w-full h-full ${
                          gridMode === 'square' ? 'object-cover' : 'object-contain bg-black/20'
                        } group-hover:scale-[1.02] transition-transform duration-200`}
                      />

                      {/* Subtle Bottom Metadata & Quick Open */}
                      <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/65 to-transparent flex items-center justify-between text-white opacity-0 group-hover:opacity-100 transition-opacity">
                        <span className="text-[11px] font-medium truncate pr-2">
                          {img.name.replace(/\.[^.]+$/, '')}
                        </span>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPath(img.path);
                            setLoupeOpen(true);
                          }}
                          className="px-2 py-0.5 rounded bg-white/25 backdrop-blur-md text-[10px] font-semibold"
                        >
                          Open
                        </button>
                      </div>

                      {/* Heart Badge */}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavorite(img.path);
                        }}
                        className={`absolute top-2 right-2 p-1 rounded-full backdrop-blur-md transition ${
                          fav
                            ? 'bg-black/35 text-[#FF2D55] opacity-100'
                            : 'bg-black/25 text-white opacity-0 group-hover:opacity-100'
                        }`}
                      >
                        <Heart size={12} fill={fav ? '#FF2D55' : 'none'} />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
