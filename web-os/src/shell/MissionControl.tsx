import React, { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { useOsStore } from '../core/os/osStore';
import { useWmStore, APP_TITLES } from '../core/wm/wmStore';
import { useSettingsStore } from '../core/theme/settingsStore';
import { AppIcon } from './AppIcon';

export const MissionControl: React.FC = () => {
  const missionControlOpen = useOsStore((s) => s.missionControlOpen);
  const toggleMissionControl = useOsStore((s) => s.toggleMissionControl);
  const flashPillHud = useOsStore((s) => s.flashPillHud);

  const spaces = useWmStore((s) => s.spaces);
  const activeSpaceId = useWmStore((s) => s.activeSpaceId);
  const frames = useWmStore((s) => s.frames);
  const switchSpace = useWmStore((s) => s.switchSpace);
  const createSpace = useWmStore((s) => s.createSpace);
  const deleteSpace = useWmStore((s) => s.deleteSpace);
  const focusFrame = useWmStore((s) => s.focusFrame);
  const closeFrame = useWmStore((s) => s.closeFrame);
  const moveFrameToSpace = useWmStore((s) => s.moveFrameToSpace);

  const getActiveWallpaper = useSettingsStore((s) => s.getActiveWallpaper);

  const [dragOverSpaceId, setDragOverSpaceId] = useState<string | null>(null);

  if (!missionControlOpen) return null;

  const wp = getActiveWallpaper();
  const wpColors = wp.colors ?? ['#0f172a', '#1e3a8a', '#0284c7', '#38bdf8'];
  const spaceFrames = frames.filter((f) => f.spaceId === activeSpaceId);

  return (
    <div
      data-testid="mission-control-overlay"
      onClick={() => toggleMissionControl(false)}
      className="fixed inset-0 z-[750] flex flex-col select-none nova-pop-in"
      style={{
        background: 'rgba(12, 14, 22, 0.56)',
        backdropFilter: 'blur(28px) saturate(165%)',
        WebkitBackdropFilter: 'blur(28px) saturate(165%)',
      }}
    >
      {/* Top macOS Spaces Bar with Miniature Desktop Preview Thumbnails */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full pt-3 pb-3.5 px-6 flex items-center justify-center gap-4 border-b border-white/[0.1] bg-black/25 backdrop-blur-2xl"
      >
        <div className="flex items-center gap-4 overflow-x-auto py-1 px-2">
          {spaces.map((sp, idx) => {
            const spFrames = frames.filter((f) => f.spaceId === sp.id);
            const isCurrent = sp.id === activeSpaceId;
            const isDropHover = dragOverSpaceId === sp.id;
            const displayLabel = sp.name.startsWith('Workspace ')
              ? `Desktop ${idx + 1}`
              : sp.name;

            return (
              <div
                key={sp.id}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragOverSpaceId(sp.id);
                }}
                onDragLeave={() => setDragOverSpaceId(null)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragOverSpaceId(null);
                  const draggedFrameId = e.dataTransfer.getData('text/nova-frame-id');
                  if (draggedFrameId) {
                    moveFrameToSpace(draggedFrameId, sp.id);
                    flashPillHud({
                      icon: 'check',
                      label: `Moved to ${displayLabel}`,
                    });
                  }
                }}
                onClick={() => switchSpace(sp.id)}
                className="group relative flex flex-col items-center gap-1.5 cursor-pointer shrink-0"
              >
                {/* Miniature 16:10 Desktop Thumbnail */}
                <div
                  className={`relative w-[132px] h-[78px] rounded-[9px] overflow-hidden transition-all duration-150 ${
                    isDropHover
                      ? 'ring-2 ring-[#0A84FF] scale-105'
                      : isCurrent
                        ? 'ring-2 ring-white shadow-[0_8px_22px_rgba(0,0,0,0.45)]'
                        : 'ring-1 ring-white/25 opacity-80 hover:opacity-100 hover:ring-white/55'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${wpColors[0]} 0%, ${wpColors[1] ?? wpColors[0]} 55%, ${wpColors[2] ?? wpColors[0]} 100%)`,
                  }}
                >
                  {/* Mini Menu Bar Strip */}
                  <div className="h-[4px] w-full bg-white/25" />

                  {/* Scaled Mini Window Rectangles */}
                  {spFrames.slice(0, 5).map((mf, i) => {
                    const leftPct = Math.max(6, Math.min(62, (mf.x / 1440) * 100));
                    const topPct = Math.max(10, Math.min(58, (mf.y / 900) * 100));
                    const widthPct = Math.max(22, Math.min(54, (mf.w / 1440) * 100));
                    const heightPct = Math.max(24, Math.min(52, (mf.h / 900) * 100));
                    return (
                      <div
                        key={mf.id}
                        style={{
                          left: `${leftPct}%`,
                          top: `${topPct}%`,
                          width: `${widthPct}%`,
                          height: `${heightPct}%`,
                          zIndex: i + 1,
                        }}
                        className="absolute rounded-[2.5px] bg-white/75 border border-white/80 shadow-xs"
                      />
                    );
                  })}

                  {/* Mini Dock Strip */}
                  <div className="absolute bottom-1 left-1/2 -translate-x-1/2 h-[4px] w-14 rounded-full bg-white/40" />
                </div>

                {/* Hover Close Desktop Button */}
                {spaces.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSpace(sp.id);
                    }}
                    title="Delete Desktop"
                    className="opacity-0 group-hover:opacity-100 absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-neutral-800/95 border border-white/30 text-white flex items-center justify-center shadow transition"
                  >
                    <X size={11} />
                  </button>
                )}

                <span
                  className={`text-[11.5px] font-medium ${
                    isCurrent ? 'text-white font-semibold' : 'text-white/75'
                  }`}
                >
                  {displayLabel}
                </span>
              </div>
            );
          })}

          {/* '+' Add New Desktop Space Button */}
          <div className="flex flex-col items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => createSpace(`Desktop ${spaces.length + 1}`)}
              data-testid="create-space-btn"
              title="Add Desktop"
              className="w-[82px] h-[78px] rounded-[9px] bg-white/[0.08] hover:bg-white/[0.15] border border-white/20 flex items-center justify-center text-white/85 hover:text-white transition"
            >
              <Plus size={22} strokeWidth={1.8} />
            </button>
            <span className="text-[11.5px] text-transparent select-none">+</span>
          </div>
        </div>
      </div>

      {/* Center Scaled Window Exposé */}
      <div className="flex-1 w-full max-w-6xl mx-auto px-8 py-8 flex items-center justify-center overflow-y-auto">
        {spaceFrames.length === 0 ? (
          <div className="text-center text-white/60 text-[13px] font-medium">
            No Open Windows
          </div>
        ) : (
          <div
            onClick={(e) => e.stopPropagation()}
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8 w-full content-center"
          >
            {spaceFrames.map((f) => {
              const activeTab = f.tabs.find((t) => t.id === f.activeTabId) ?? f.tabs[0];
              return (
                <div
                  key={f.id}
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/nova-frame-id', f.id);
                  }}
                  onClick={() => {
                    focusFrame(f.id);
                    toggleMissionControl(false);
                  }}
                  className="group flex flex-col items-center cursor-pointer"
                >
                  {/* Scaled Window Preview Card */}
                  <div className="relative w-full h-[186px] rounded-[12px] overflow-hidden bg-neutral-900/75 backdrop-blur-2xl border border-white/20 group-hover:ring-3 group-hover:ring-[#007AFF] shadow-[0_20px_50px_rgba(0,0,0,0.5)] transition-all duration-150 flex flex-col">
                    {/* Mini Window Header */}
                    <div className="h-[24px] px-2.5 bg-white/[0.07] border-b border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#FF5F57]" />
                        <span className="w-2 h-2 rounded-full bg-[#FEBC2E]" />
                        <span className="w-2 h-2 rounded-full bg-[#28C840]" />
                      </div>
                      <span className="text-[10.5px] text-white/70 truncate max-w-[160px]">
                        {activeTab.title}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeFrame(f.id);
                        }}
                        title="Close Window"
                        className="opacity-0 group-hover:opacity-100 w-4 h-4 rounded-full bg-white/15 hover:bg-[#FF5F57] text-white flex items-center justify-center transition"
                      >
                        <X size={9} />
                      </button>
                    </div>

                    {/* Preview Surface */}
                    <div className="flex-1 flex flex-col items-center justify-center p-4 bg-gradient-to-b from-white/[0.04] to-transparent">
                      <AppIcon appId={activeTab.appId} size={44} className="mb-2" />
                      <span className="text-[11px] text-white/60">
                        {APP_TITLES[activeTab.appId]}
                        {f.minimized
                          ? ' — Minimized'
                          : f.parkedInStage
                            ? ' — Stage Manager'
                            : ''}
                      </span>
                    </div>
                  </div>

                  {/* macOS Exposé Window Title Pill Below Thumbnail */}
                  <div className="mt-2.5 px-3 py-0.5 rounded-full bg-black/45 group-hover:bg-[#007AFF] text-white text-[12px] font-medium truncate max-w-[240px] shadow transition-colors">
                    {activeTab.title}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
