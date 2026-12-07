import React, { useEffect } from 'react';
import { useOsStore } from '../core/os/osStore';
import { useSettingsStore } from '../core/theme/settingsStore';

export const ContextMenu: React.FC = () => {
  const menu = useOsStore((s) => s.contextMenu);
  const closeContextMenu = useOsStore((s) => s.closeContextMenu);
  const theme = useSettingsStore((s) => s.theme);

  useEffect(() => {
    if (!menu) return;
    const onGlobal = () => closeContextMenu();
    window.addEventListener('click', onGlobal);
    window.addEventListener('blur', onGlobal);
    return () => {
      window.removeEventListener('click', onGlobal);
      window.removeEventListener('blur', onGlobal);
    };
  }, [menu, closeContextMenu]);

  if (!menu) return null;

  const isLight = theme === 'light';

  return (
    <div
      data-testid="global-context-menu"
      onClick={(e) => e.stopPropagation()}
      style={{
        left: menu.x,
        top: menu.y,
        background: isLight ? 'rgba(246, 246, 249, 0.88)' : 'rgba(36, 36, 41, 0.86)',
        backdropFilter: 'blur(44px) saturate(200%)',
        WebkitBackdropFilter: 'blur(44px) saturate(200%)',
        border: isLight
          ? '0.5px solid rgba(0, 0, 0, 0.15)'
          : '0.5px solid rgba(255, 255, 255, 0.2)',
        boxShadow: isLight
          ? '0 14px 36px rgba(0, 0, 0, 0.18), 0 2px 6px rgba(0, 0, 0, 0.08), inset 0 0.5px 0 rgba(255, 255, 255, 0.85)'
          : '0 18px 44px rgba(0, 0, 0, 0.52), 0 2px 8px rgba(0, 0, 0, 0.35), inset 0 0.5px 0 rgba(255, 255, 255, 0.24)',
        color: isLight ? '#1d1d1f' : '#f5f5f7',
      }}
      className="fixed z-[880] min-w-[208px] rounded-[11px] p-[5px] text-[13px] select-none nova-pop-in"
    >
      {menu.items.map((item) => (
        <React.Fragment key={item.id}>
          <button
            type="button"
            onClick={() => {
              item.onSelect();
              closeContextMenu();
            }}
            className={`group w-full flex items-center justify-between gap-5 px-2.5 py-[3.5px] rounded-[6px] text-left leading-[18px] transition-none cursor-default ${
              item.danger
                ? 'text-[#FF3B30] hover:bg-[#FF3B30] hover:text-white'
                : 'hover:bg-[#007AFF] hover:text-white'
            }`}
          >
            <span>{item.label}</span>
            {item.shortcut && (
              <span className="text-[12px] opacity-55 group-hover:opacity-95 group-hover:text-white">
                {item.shortcut}
              </span>
            )}
          </button>
          {item.dividerAfter && (
            <div
              className={`my-[4px] mx-2.5 h-[0.5px] ${
                isLight ? 'bg-black/[0.11]' : 'bg-white/[0.14]'
              }`}
            />
          )}
        </React.Fragment>
      ))}
    </div>
  );
};
