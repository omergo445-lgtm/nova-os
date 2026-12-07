import React, { useEffect, useRef, useState } from 'react';
import { useOsStore } from '../core/os/osStore';
import { useSettingsStore } from '../core/theme/settingsStore';

export const LockScreen: React.FC = () => {
  const unlockSession = useOsStore((s) => s.unlockSession);
  const userName = useSettingsStore((s) => s.userName);
  const wifiEnabled = useSettingsStore((s) => s.wifiEnabled);

  const [now, setNow] = useState(() => new Date());
  const [password, setPassword] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, []);

  const triggerUnlock = () => {
    if (unlocking) return;
    setUnlocking(true);
    window.setTimeout(() => {
      unlockSession();
    }, 200);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        triggerUnlock();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const hours12 = now.getHours() % 12 || 12;
  const minutesStr = String(now.getMinutes()).padStart(2, '0');
  const timeStr = `${hours12}:${minutesStr}`;
  const dateStr = now.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div
      className={`fixed inset-0 z-[900] flex flex-col items-center justify-between select-none transition-all duration-300 ${
        unlocking ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
      style={{
        background:
          'linear-gradient(180deg, rgba(0,0,0,0.12) 0%, rgba(0,0,0,0.04) 45%, rgba(0,0,0,0.28) 100%)',
      }}
    >
      {/* Top-Right Subtle macOS Lock Screen Status Icons */}
      <div className="w-full h-[28px] px-4 flex items-center justify-end gap-3 text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.4)]">
        <span className="px-1.5 py-[1px] rounded-[3px] border border-white/55 text-[9.5px] font-semibold leading-tight tracking-wide">
          U.S.
        </span>

        {/* Wi-Fi Fan */}
        <svg
          viewBox="0 0 18 14"
          className={`w-[15px] h-[12px] ${wifiEnabled ? 'opacity-95' : 'opacity-40'}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="1.65"
          strokeLinecap="round"
        >
          <path d="M1.6 4.3C5.7 0.7 12.3 0.7 16.4 4.3" />
          <path d="M4.3 7.3C7.0 4.9 11.0 4.9 13.7 7.3" />
          <path d="M7.0 10.3C8.2 9.2 9.8 9.2 11.0 10.3" />
          <circle cx="9" cy="12.5" r="1.15" fill="currentColor" stroke="none" />
        </svg>

        {/* Battery */}
        <div className="flex items-center gap-1.5">
          <span className="nova-tabular text-[11.5px] font-medium">100%</span>
          <svg viewBox="0 0 25 12" className="w-[22px] h-[11px]" fill="none">
            <rect
              x="0.75"
              y="0.75"
              width="20.5"
              height="10.5"
              rx="2.75"
              stroke="currentColor"
              strokeOpacity="0.55"
              strokeWidth="1.1"
            />
            <rect x="2.3" y="2.3" width="17.4" height="7.4" rx="1.4" fill="currentColor" />
            <path
              d="M22.6 4.1C23.4 4.35 23.95 5.1 23.95 6C23.95 6.9 23.4 7.65 22.6 7.9V4.1Z"
              fill="currentColor"
              fillOpacity="0.55"
            />
          </svg>
        </div>
      </div>

      {/* Upper-Center macOS 26/27 Liquid Glass Date & Massive 112px Clock */}
      <div
        onClick={() => inputRef.current?.focus()}
        className="flex flex-col items-center text-center mt-[6vh]"
      >
        <div
          className="text-[20px] font-medium tracking-[-0.01em] text-white/92 mb-1"
          style={{
            textShadow: '0 2px 12px rgba(0, 0, 0, 0.32)',
          }}
        >
          {dateStr}
        </div>
        <div
          className="nova-tabular text-[112px] leading-[0.94] font-bold tracking-[-0.035em]"
          style={{
            fontFamily:
              '"SF Pro Rounded", "SF Pro Display", -apple-system, BlinkMacSystemFont, sans-serif',
            background:
              'linear-gradient(180deg, rgba(255,255,255,0.96) 0%, rgba(255,255,255,0.74) 60%, rgba(235,244,255,0.62) 100%)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            filter: 'drop-shadow(0 12px 34px rgba(0, 0, 0, 0.32))',
          }}
        >
          {timeStr}
        </div>
      </div>

      {/* Spacer */}
      <div className="flex-1" />

      {/* Bottom-Center 48px User Avatar + Password Capsule + Touch ID Hint */}
      <div className="flex flex-col items-center gap-2.5 pb-[6.5vh]">
        {/* 48px Circular User Avatar */}
        <button
          type="button"
          onClick={triggerUnlock}
          title="Unlock with Touch ID"
          className="w-[48px] h-[48px] rounded-full relative overflow-hidden shadow-[0_8px_24px_rgba(0,0,0,0.38)] ring-1 ring-white/45 transition-transform hover:scale-105 active:scale-95 focus:outline-none"
          style={{
            background: 'linear-gradient(155deg, #64D2FF 0%, #0A84FF 52%, #5E5CE6 100%)',
          }}
        >
          <svg viewBox="0 0 48 48" className="w-full h-full">
            <circle cx="24" cy="18.5" r="8.2" fill="rgba(255,255,255,0.94)" />
            <path
              d="M9.5 43.5 C10.8 33.2 16.5 29.2 24 29.2 C31.5 29.2 37.2 33.2 38.5 43.5 Z"
              fill="rgba(255,255,255,0.92)"
            />
          </svg>
        </button>

        {/* User Name */}
        <div
          className="text-[13.5px] font-semibold text-white tracking-[-0.01em]"
          style={{ textShadow: '0 1px 6px rgba(0,0,0,0.45)' }}
        >
          {userName || 'Mac User'}
        </div>

        {/* Translucent Frosted Enter Password Capsule */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            triggerUnlock();
          }}
          className="w-[196px] h-[30px] rounded-full flex items-center pl-3.5 pr-1.5 gap-1.5"
          style={{
            background: 'rgba(255, 255, 255, 0.24)',
            backdropFilter: 'blur(32px) saturate(180%)',
            WebkitBackdropFilter: 'blur(32px) saturate(180%)',
            border: '0.5px solid rgba(255, 255, 255, 0.42)',
            boxShadow:
              '0 8px 24px rgba(0, 0, 0, 0.26), inset 0 0.5px 0 rgba(255, 255, 255, 0.45)',
          }}
        >
          <input
            ref={inputRef}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter Password"
            className="flex-1 min-w-0 bg-transparent outline-none text-[12px] text-white placeholder:text-white/70 font-medium tracking-wide"
          />
          <button
            type="submit"
            onClick={triggerUnlock}
            data-testid="unlock-button"
            aria-label="Unlock Mac"
            className="w-[20px] h-[20px] rounded-full bg-white/25 hover:bg-white/40 flex items-center justify-center text-white transition shrink-0 cursor-pointer"
          >
            <svg
              viewBox="0 0 12 12"
              className="w-[11px] h-[11px]"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="6" cy="6" r="5" strokeOpacity="0.35" />
              <path d="M3.8 6H8.2M6.3 4.1L8.2 6L6.3 7.9" />
            </svg>
          </button>
        </form>

        {/* Subtle Touch ID Hint */}
        <button
          type="button"
          onClick={triggerUnlock}
          className="mt-0.5 flex items-center gap-1.5 text-[11px] text-white/75 hover:text-white font-medium transition"
          style={{ textShadow: '0 1px 4px rgba(0,0,0,0.4)' }}
        >
          <svg
            viewBox="0 0 16 16"
            className="w-[13px] h-[13px] opacity-85"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.2"
            strokeLinecap="round"
          >
            <path d="M4.5 6.2a3.5 3.5 0 0 1 7 0v2.5" />
            <path d="M6.3 6.5a1.7 1.7 0 0 1 3.4 0v3.5" />
            <path d="M8 7v4.5" />
            <path d="M2.8 5.2a5.3 5.3 0 0 1 10.4 0" />
          </svg>
          <span>Touch ID or Enter Password</span>
        </button>
      </div>
    </div>
  );
};
