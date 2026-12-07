import React from 'react';
import { Plus, X } from 'lucide-react';
import { useWmStore } from '../core/wm/wmStore';
import { useSettingsStore } from '../core/theme/settingsStore';
import { AppIcon } from './AppIcon';

export const StageRail: React.FC = () => {
  const stageRailOpen = useSettingsStore((s) => s.stageRailOpen);
  const theme = useSettingsStore((s) => s.theme);

  const frames = useWmStore((s) => s.frames);
  const activeSpaceId = useWmStore((s) => s.activeSpaceId);
  const activateFromStage = useWmStore((s) => s.activateFromStage);
  const parkFrameToStage = useWmStore((s) => s.parkFrameToStage);
  const closeFrame = useWmStore((s) => s.closeFrame);

  if (!stageRailOpen) return null;

  const isLight = theme === 'light';
  const parked = frames.filter((f) => f.spaceId === activeSpaceId && f.parkedInStage);
  const activeOnDesktop = frames.filter(
    (f) => f.spaceId === activeSpaceId && !f.parkedInStage && !f.minimized
  );

  return (
    <aside
      data-testid="stage-rail"
      className="fixed left-2.5 top-[36px] bottom-[84px] w-[150px] z-[420] flex flex-col justify-center gap-4 pointer-events-none select-none"
    >
      {parked.length === 0 ? (
        <div
          style={{
            perspective: '720px',
          }}
          className="pointer-events-auto"
        >
          <div
            style={{
              transform: 'rotateY(14deg)',
              transformOrigin: 'left center',
              background: isLight
                ? 'rgba(248, 249, 252, 0.72)'
                : 'rgba(32, 34, 42, 0.66)',
              backdropFilter: 'blur(34px) saturate(190%)',
              WebkitBackdropFilter: 'blur(34px) saturate(190%)',
              border: isLight
                ? '0.5px solid rgba(255, 255, 255, 0.85)'
                : '0.5px solid rgba(255, 255, 255, 0.2)',
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.28)',
              color: isLight ? '#1d1d1f' : '#f5f5f7',
            }}
            className="rounded-[12px] p-3 text-center transition-transform duration-200 hover:translate-x-1"
          >
            <div className="text-[11px] font-semibold opacity-80">Stage Manager</div>
            <div className="text-[10px] opacity-55 mt-1 leading-snug">
              Recent windows appear here
            </div>
            {activeOnDesktop.length > 0 && (
              <button
                type="button"
                onClick={() => activeOnDesktop.forEach((f) => parkFrameToStage(f.id))}
                className="mt-2.5 w-full py-1 px-2 rounded-[7px] bg-[#007AFF] text-white text-[10.5px] font-medium"
              >
                Stage Desktop ({activeOnDesktop.length})
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="max-h-full overflow-y-auto py-3 flex flex-col justify-center gap-4 pr-1 pointer-events-auto">
          {parked.map((f) => {
            const activeTab = f.tabs.find((t) => t.id === f.activeTabId) ?? f.tabs[0];
            return (
              <div
                key={f.id}
                style={{ perspective: '720px' }}
                className="group relative pl-1"
              >
                {/* 3D-Angled macOS Stage Manager Miniature Window Card */}
                <div
                  onClick={() => activateFromStage(f.id, false)}
                  style={{
                    transform: 'rotateY(15deg)',
                    transformOrigin: 'left center',
                    background: isLight
                      ? 'rgba(248, 249, 252, 0.82)'
                      : 'rgba(36, 38, 46, 0.78)',
                    backdropFilter: 'blur(34px) saturate(195%)',
                    WebkitBackdropFilter: 'blur(34px) saturate(195%)',
                    border: isLight
                      ? '0.5px solid rgba(255, 255, 255, 0.9)'
                      : '0.5px solid rgba(255, 255, 255, 0.22)',
                    boxShadow: '0 14px 30px rgba(0, 0, 0, 0.34)',
                    color: isLight ? '#1d1d1f' : '#f5f5f7',
                  }}
                  className="relative h-[88px] w-[132px] rounded-[10px] overflow-hidden cursor-pointer transition-all duration-200 group-hover:translate-x-1.5 group-hover:scale-[1.03]"
                >
                  {/* Mini Window Top Strip */}
                  <div className="h-[16px] px-2 bg-current/[0.06] border-b border-current/[0.08] flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FF5F57]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#FEBC2E]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-[#28C840]" />
                    </div>
                    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          activateFromStage(f.id, true);
                        }}
                        title="Add Window to Current Set"
                        className="p-0.5 rounded hover:bg-[#007AFF] hover:text-white"
                      >
                        <Plus size={9} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          closeFrame(f.id);
                        }}
                        title="Close"
                        className="p-0.5 rounded hover:bg-[#FF5F57] hover:text-white"
                      >
                        <X size={9} />
                      </button>
                    </div>
                  </div>

                  {/* Mini Content Preview Lines */}
                  <div className="p-2.5 flex flex-col gap-1.5">
                    <div className="text-[10.5px] font-medium truncate opacity-85 pl-5">
                      {activeTab.title}
                    </div>
                    <div className="h-1.5 w-4/5 rounded-full bg-current/10 ml-5" />
                    <div className="h-1.5 w-3/5 rounded-full bg-current/10 ml-5" />
                  </div>
                </div>

                {/* Overlapping Bottom-Left macOS Stage Manager App Icon Badge */}
                <div
                  onClick={() => activateFromStage(f.id, false)}
                  className="absolute -bottom-1.5 left-0 z-10 cursor-pointer transition-transform duration-200 group-hover:scale-105"
                >
                  <AppIcon appId={activeTab.appId} size={30} />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </aside>
  );
};
