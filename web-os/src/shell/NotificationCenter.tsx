import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useOsStore } from '../core/os/osStore';
import { useSettingsStore } from '../core/theme/settingsStore';
import { useWmStore } from '../core/wm/wmStore';
import { AppIcon } from './AppIcon';

export const NotificationCenter: React.FC = () => {
  const open = useOsStore((s) => s.notificationCenterOpen);
  const toggleNotificationCenter = useOsStore((s) => s.toggleNotificationCenter);
  const notifications = useOsStore((s) => s.notifications);
  const dismissNotification = useOsStore((s) => s.dismissNotification);
  const clearNotifications = useOsStore((s) => s.clearNotifications);

  const theme = useSettingsStore((s) => s.theme);
  const showDesktopWidgets = useSettingsStore((s) => s.showDesktopWidgets);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const openApp = useWmStore((s) => s.openApp);

  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    if (!open) return;
    setNow(new Date());
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [open]);

  if (!open) return null;

  const isLight = theme === 'light';

  // Calendar month calculation
  const year = now.getFullYear();
  const month = now.getMonth();
  const today = now.getDate();
  const firstDayIdx = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const weekdayUpper = now.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase();

  // Analog clock angles
  const secAngle = now.getSeconds() * 6;
  const minAngle = now.getMinutes() * 6 + now.getSeconds() * 0.1;
  const hourAngle = ((now.getHours() % 12) + now.getMinutes() / 60) * 30;

  const bannerStyle: React.CSSProperties = {
    background: isLight ? 'rgba(248, 248, 252, 0.82)' : 'rgba(38, 40, 46, 0.78)',
    backdropFilter: 'blur(42px) saturate(200%)',
    WebkitBackdropFilter: 'blur(42px) saturate(200%)',
    border: isLight
      ? '0.5px solid rgba(0, 0, 0, 0.12)'
      : '0.5px solid rgba(255, 255, 255, 0.18)',
    boxShadow: isLight
      ? '0 10px 28px rgba(0, 0, 0, 0.12), inset 0 0.5px 0 rgba(255, 255, 255, 0.85)'
      : '0 14px 34px rgba(0, 0, 0, 0.42), inset 0 0.5px 0 rgba(255, 255, 255, 0.22)',
    color: isLight ? '#1d1d1f' : '#f5f5f7',
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[480]"
        onClick={() => toggleNotificationCenter(false)}
      />
      <aside
        data-testid="notification-center-panel"
        onClick={(e) => e.stopPropagation()}
        className="fixed right-3 top-[34px] bottom-[82px] w-[344px] max-w-[calc(100vw-24px)] z-[650] flex flex-col gap-3 overflow-y-auto pr-0.5 select-none nova-pop-in"
      >
        {/* Stacked macOS Notification Banners */}
        {notifications.length > 0 && (
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between px-1">
              <span className="text-[12px] font-semibold text-white drop-shadow">
                Notification Center
              </span>
              <button
                type="button"
                onClick={clearNotifications}
                className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/30 hover:bg-black/45 text-white backdrop-blur-md border border-white/15 transition"
              >
                Clear
              </button>
            </div>

            {notifications.map((n) => (
              <div
                key={n.id}
                style={bannerStyle}
                className="group relative rounded-[16px] p-3 flex items-start gap-2.5 text-[12.5px]"
              >
                <button
                  type="button"
                  onClick={() => dismissNotification(n.id)}
                  aria-label="Dismiss Notification"
                  className="opacity-0 group-hover:opacity-100 absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-neutral-700/90 text-white border border-white/25 flex items-center justify-center shadow transition"
                >
                  <X size={11} />
                </button>

                <div className="shrink-0 mt-0.5">
                  <AppIcon appId={n.appId ?? 'settings'} size={32} />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-semibold truncate">{n.title}</span>
                    <span className="text-[10.5px] opacity-50 shrink-0">now</span>
                  </div>
                  <p className="text-[12px] opacity-80 leading-snug mt-0.5 m-0 line-clamp-3">
                    {n.body}
                  </p>
                  {n.actionLabel && n.onAction && (
                    <button
                      type="button"
                      onClick={() => {
                        n.onAction?.();
                        toggleNotificationCenter(false);
                      }}
                      className="mt-2 px-2.5 py-0.5 rounded-[6px] bg-[#007AFF] text-white text-[11px] font-medium"
                    >
                      {n.actionLabel}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Apple Squircle Widgets Grid (rounded-[22px]) */}
        <div className="grid grid-cols-2 gap-3">
          {/* 1. Apple Calendar Month Squircle Widget */}
          <button
            type="button"
            onClick={() => {
              openApp('calendar');
              toggleNotificationCenter(false);
            }}
            style={bannerStyle}
            className="rounded-[22px] p-3.5 h-[164px] flex flex-col justify-between text-left hover:brightness-105 transition"
          >
            <div>
              <div className="text-[10px] font-bold tracking-wider text-[#FF3B30]">
                {weekdayUpper}
              </div>
              <div className="nova-tabular text-[32px] font-light leading-none mt-0.5">
                {today}
              </div>
            </div>

            <div className="grid grid-cols-7 gap-y-[2px] text-center text-[8.5px] nova-tabular">
              {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                <span key={i} className="opacity-45 font-bold">
                  {d}
                </span>
              ))}
              {Array.from({ length: firstDayIdx }).map((_, i) => (
                <span key={`pad-${i}`} />
              ))}
              {Array.from({ length: Math.min(28, daysInMonth) }).map((_, i) => {
                const d = i + 1;
                const isToday = d === today;
                return (
                  <span
                    key={d}
                    className={`w-3.5 h-3.5 mx-auto flex items-center justify-center rounded-full ${
                      isToday ? 'bg-[#FF3B30] text-white font-bold' : 'opacity-75'
                    }`}
                  >
                    {d}
                  </span>
                );
              })}
            </div>
          </button>

          {/* 2. Cupertino Weather Gradient Squircle Widget */}
          <button
            type="button"
            onClick={() => {
              openApp('weather');
              toggleNotificationCenter(false);
            }}
            className="rounded-[22px] p-3.5 h-[164px] flex flex-col justify-between text-left text-white shadow-lg hover:brightness-105 transition relative overflow-hidden"
            style={{
              background: 'linear-gradient(180deg, #1E63D6 0%, #3E8EF2 58%, #68B3FA 100%)',
              border: '0.5px solid rgba(255,255,255,0.32)',
            }}
          >
            <div>
              <div className="flex items-center gap-1 text-[12.5px] font-semibold leading-tight">
                <span>Cupertino</span>
                <svg viewBox="0 0 12 12" className="w-2.5 h-2.5 fill-current opacity-90">
                  <polygon points="11,1 1,5.2 5.4,6.6 6.8,11" />
                </svg>
              </div>
              <div className="nova-tabular text-[40px] font-light leading-none tracking-tight mt-1">
                72°
              </div>
            </div>

            <div>
              <svg viewBox="0 0 32 24" className="w-6 h-5 mb-0.5">
                <circle cx="11" cy="10" r="5.5" fill="#FFD60A" />
                <path
                  d="M12 19h11a4.5 4.5 0 0 0 .4-9 6 6 0 0 0-11.5-1.2A4.2 4.2 0 0 0 12 19z"
                  fill="rgba(255,255,255,0.92)"
                />
              </svg>
              <div className="text-[11.5px] font-medium leading-tight">Mostly Sunny</div>
              <div className="text-[11px] opacity-85 nova-tabular">H:76° L:54°</div>
            </div>
          </button>

          {/* 3. Analog Cupertino Clock Squircle Widget */}
          <button
            type="button"
            onClick={() => {
              openApp('clock');
              toggleNotificationCenter(false);
            }}
            className="rounded-[22px] p-3 h-[164px] flex flex-col items-center justify-center bg-[#1C1C1E] border border-white/15 shadow-lg hover:brightness-110 transition"
          >
            <svg viewBox="0 0 100 100" className="w-[126px] h-[126px]">
              <circle cx="50" cy="50" r="47" fill="#F5F5F7" />
              {Array.from({ length: 12 }).map((_, i) => {
                const a = (i * 30 * Math.PI) / 180;
                const x1 = 50 + Math.sin(a) * 39;
                const y1 = 50 - Math.cos(a) * 39;
                const x2 = 50 + Math.sin(a) * 43.5;
                const y2 = 50 - Math.cos(a) * 43.5;
                return (
                  <line
                    key={i}
                    x1={x1}
                    y1={y1}
                    x2={x2}
                    y2={y2}
                    stroke="#1C1C1E"
                    strokeWidth={i % 3 === 0 ? 2 : 1.1}
                    strokeLinecap="round"
                  />
                );
              })}
              <text
                x="50"
                y="67"
                textAnchor="middle"
                fontSize="6.5"
                fontWeight="600"
                fill="#8E8E93"
                letterSpacing="0.5"
              >
                CUPERTINO
              </text>
              {/* Hour Hand */}
              <line
                x1="50"
                y1="50"
                x2="50"
                y2="27"
                stroke="#1C1C1E"
                strokeWidth="3.2"
                strokeLinecap="round"
                transform={`rotate(${hourAngle} 50 50)`}
              />
              {/* Minute Hand */}
              <line
                x1="50"
                y1="50"
                x2="50"
                y2="16"
                stroke="#1C1C1E"
                strokeWidth="2.2"
                strokeLinecap="round"
                transform={`rotate(${minAngle} 50 50)`}
              />
              {/* Orange Second Hand */}
              <line
                x1="50"
                y1="57"
                x2="50"
                y2="13"
                stroke="#FF9F0A"
                strokeWidth="1.2"
                strokeLinecap="round"
                transform={`rotate(${secAngle} 50 50)`}
              />
              <circle cx="50" cy="50" r="2.6" fill="#FF9F0A" />
            </svg>
          </button>

          {/* 4. Apple Batteries & Silicon Activity Squircle Widget */}
          <button
            type="button"
            onClick={() => {
              openApp('monitor');
              toggleNotificationCenter(false);
            }}
            style={bannerStyle}
            className="rounded-[22px] p-3.5 h-[164px] flex flex-col justify-between text-left hover:brightness-105 transition"
          >
            <div className="flex items-center justify-between">
              <div className="relative w-12 h-12">
                <svg viewBox="0 0 44 44" className="w-12 h-12 -rotate-90">
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="currentColor"
                    strokeOpacity="0.12"
                    strokeWidth="4.5"
                  />
                  <circle
                    cx="22"
                    cy="22"
                    r="18"
                    fill="none"
                    stroke="#34C759"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    strokeDasharray="113"
                    strokeDashoffset="4"
                  />
                </svg>
                <span className="absolute inset-0 flex items-center justify-center text-[11px] font-bold">
                  💻
                </span>
              </div>
              <span className="nova-tabular text-[22px] font-semibold text-[#34C759]">100%</span>
            </div>

            <div>
              <div className="text-[12px] font-semibold">MacBook Pro</div>
              <div className="text-[10.5px] opacity-60 mt-0.5">M5 Max • Optimal Thermal</div>
            </div>
          </button>
        </div>

        {/* Bottom Edit Widgets Pill */}
        <div className="flex justify-center pt-1 pb-2">
          <button
            type="button"
            onClick={() => updateSettings({ showDesktopWidgets: !showDesktopWidgets })}
            className="px-4 py-1.5 rounded-full text-[12px] font-medium bg-black/30 hover:bg-black/45 text-white backdrop-blur-xl border border-white/18 shadow transition"
          >
            {showDesktopWidgets ? 'Hide Desktop Widgets' : 'Show Desktop Widgets'}
          </button>
        </div>
      </aside>
    </>
  );
};
