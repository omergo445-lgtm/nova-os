import React, { useEffect, useId, useState } from 'react';
import type { AppId } from '../core/wm/types';

interface AppIconProps {
  appId: AppId;
  size?: number;
  className?: string;
}

const SQUIRCLE_PATH =
  'M 50,4 C 83,4 96,17 96,50 C 96,83 83,96 50,96 C 17,96 4,83 4,50 C 4,17 17,4 50,4 Z';

const WEEKDAYS = ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'];

function useLiveTime(enabled: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!enabled) return;
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [enabled]);
  return now;
}

export const AppIcon: React.FC<AppIconProps> = ({ appId, size = 44, className = '' }) => {
  const rawId = useId();
  const uid = rawId.replace(/[^a-zA-Z0-9]/g, '');
  const needsClock = appId === 'clock' || appId === 'calendar';
  const now = useLiveTime(needsClock);

  const renderArtwork = () => {
    switch (appId) {
      case 'files': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-left`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#359BFF" />
                <stop offset="100%" stopColor="#005CE6" />
              </linearGradient>
              <linearGradient id={`${uid}-right`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F5FAFF" />
                <stop offset="100%" stopColor="#C4E2FF" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-right)`} />
            <path
              d="M 0,0 L 56,0 C 49,24 46,40 45,55 L 55,55 C 54,70 55,84 58,100 L 0,100 Z"
              fill={`url(#${uid}-left)`}
            />
            <path
              d="M 56,4 C 49,25 46,40 45,55 L 55,55 C 54,70 55,83 58,96"
              fill="none"
              stroke="rgba(10, 35, 78, 0.35)"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Eyes */}
            <rect x="27.5" y="29" width="6.2" height="12.5" rx="3.1" fill="#1B2432" />
            <rect x="66.5" y="29" width="6.2" height="12.5" rx="3.1" fill="#1B2432" />
            {/* Smile */}
            <path
              d="M 25.5,64.5 Q 50,83 74.5,64.5"
              fill="none"
              stroke="#1B2432"
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <path
              d="M 25.5,66.2 Q 50,84.5 74.5,66.2"
              fill="none"
              stroke="rgba(255,255,255,0.45)"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </>
        );
      }

      case 'safari': {
        const ticks = Array.from({ length: 36 }, (_, i) => {
          const deg = i * 10;
          const major = i % 3 === 0;
          const r1 = 39.5;
          const r2 = major ? 34.2 : 36.8;
          const rad = (deg * Math.PI) / 180;
          return {
            x1: 50 + Math.cos(rad) * r1,
            y1: 50 + Math.sin(rad) * r1,
            x2: 50 + Math.cos(rad) * r2,
            y2: 50 + Math.sin(rad) * r2,
            major,
          };
        });
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#DCE4EE" />
              </linearGradient>
              <radialGradient id={`${uid}-dial`} cx="50%" cy="38%" r="58%">
                <stop offset="0%" stopColor="#42C6FF" />
                <stop offset="55%" stopColor="#0C82F5" />
                <stop offset="100%" stopColor="#0055CC" />
              </radialGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-rim)`} />
            <circle cx="50" cy="50" r="42" fill={`url(#${uid}-dial)`} stroke="rgba(0,0,0,0.12)" strokeWidth="0.8" />
            {ticks.map((t, idx) => (
              <line
                key={idx}
                x1={t.x1}
                y1={t.y1}
                x2={t.x2}
                y2={t.y2}
                stroke={t.major ? 'rgba(255,255,255,0.92)' : 'rgba(255,255,255,0.55)'}
                strokeWidth={t.major ? 1.5 : 0.9}
                strokeLinecap="round"
              />
            ))}
            {/* Compass Needle Shadow */}
            <g transform="translate(0, 1.8) rotate(45 50 50)" opacity="0.28">
              <polygon points="50,14 56,50 44,50" fill="#000" />
              <polygon points="50,86 56,50 44,50" fill="#000" />
            </g>
            {/* Compass Needle */}
            <g transform="rotate(45 50 50)">
              <polygon points="50,14 50,50 44,50" fill="#FF453A" />
              <polygon points="50,14 56,50 50,50" fill="#D9261C" />
              <polygon points="50,86 50,50 44,50" fill="#FFFFFF" />
              <polygon points="50,86 56,50 50,50" fill="#D5DEE8" />
              <circle cx="50" cy="50" r="3.2" fill="#F8FAFC" stroke="rgba(0,0,0,0.22)" strokeWidth="0.6" />
            </g>
          </>
        );
      }

      case 'messages': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#65F87E" />
                <stop offset="55%" stopColor="#2FD149" />
                <stop offset="100%" stopColor="#12A82C" />
              </linearGradient>
              <linearGradient id={`${uid}-bub`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#E6F8EA" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-bg)`} />
            <g transform="translate(0, 2)" opacity="0.18">
              <ellipse cx="50" cy="46.5" rx="29.5" ry="23.5" fill="#000" />
              <path d="M 32,62 Q 26,73 20,75 Q 34,74 42,66 Z" fill="#000" />
            </g>
            <ellipse cx="50" cy="46" rx="29.5" ry="23.5" fill={`url(#${uid}-bub)`} />
            <path d="M 32,61.5 Q 26,72.5 20,74.5 Q 34,73.5 42,65.5 Z" fill={`url(#${uid}-bub)`} />
          </>
        );
      }

      case 'mail': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1874F2" />
                <stop offset="100%" stopColor="#58CAFF" />
              </linearGradient>
              <linearGradient id={`${uid}-env`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#EBF3FC" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-bg)`} />
            <rect x="17" y="29" width="66" height="45" rx="6.5" fill="rgba(0, 35, 90, 0.22)" />
            <rect x="17" y="27" width="66" height="45" rx="6.5" fill={`url(#${uid}-env)`} />
            {/* Bottom fold creases */}
            <path
              d="M 19,70 L 42,49 M 81,70 L 58,49"
              stroke="#C9DCF2"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Top flap shadow + crease */}
            <path
              d="M 18.5,29.5 L 50,55.5 L 81.5,29.5"
              fill="none"
              stroke="#B5CDEA"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 18.5,28.2 L 50,53.8 L 81.5,28.2"
              fill="#FFFFFF"
            />
          </>
        );
      }

      case 'photos': {
        const petals = [
          { deg: 0, color: '#FF9500' },
          { deg: 45, color: '#FFCC00' },
          { deg: 90, color: '#34C759' },
          { deg: 135, color: '#30B0C7' },
          { deg: 180, color: '#007AFF' },
          { deg: 225, color: '#5856D6' },
          { deg: 270, color: '#AF52DE' },
          { deg: 315, color: '#FF2D55' },
        ];
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#EEF1F7" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-bg)`} />
            {petals.map((p) => (
              <g key={p.deg} transform={`rotate(${p.deg} 50 50)`}>
                <rect
                  x="40.5"
                  y="14"
                  width="19"
                  height="33"
                  rx="9.5"
                  fill={p.color}
                  fillOpacity="0.82"
                  style={{ mixBlendMode: 'multiply' }}
                />
              </g>
            ))}
            <circle cx="50" cy="50" r="4.5" fill="rgba(255,255,255,0.65)" />
          </>
        );
      }

      case 'music': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FF5B71" />
                <stop offset="55%" stopColor="#FA243C" />
                <stop offset="100%" stopColor="#D61132" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-bg)`} />
            <g transform="translate(0, 2)" opacity="0.2">
              <path d="M 41,28 L 72,21.5 L 72,61.5 L 65.5,61.5 L 65.5,33 L 47.5,36.8 L 47.5,67.5 L 41,67.5 Z" fill="#000" />
              <ellipse cx="36.5" cy="68.5" rx="9.5" ry="7.2" transform="rotate(-16 36.5 68.5)" fill="#000" />
              <ellipse cx="61" cy="62.5" rx="9.5" ry="7.2" transform="rotate(-16 61 62.5)" fill="#000" />
            </g>
            <path
              d="M 41,26.5 L 72,20 L 72,61.5 L 65.5,61.5 L 65.5,31.8 L 47.5,35.6 L 47.5,67.5 L 41,67.5 Z"
              fill="#FFFFFF"
            />
            <ellipse
              cx="36.8"
              cy="68.2"
              rx="9.6"
              ry="7.3"
              transform="rotate(-16 36.8 68.2)"
              fill="#FFFFFF"
            />
            <ellipse
              cx="61.2"
              cy="62.2"
              rx="9.6"
              ry="7.3"
              transform="rotate(-16 61.2 62.2)"
              fill="#FFFFFF"
            />
          </>
        );
      }

      case 'calendar': {
        const weekday = WEEKDAYS[now.getDay()];
        const dayNum = now.getDate();
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#EFF1F5" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-bg)`} />
            <text
              x="50"
              y="30"
              textAnchor="middle"
              fill="#FF3B30"
              fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Text', sans-serif"
              fontSize="16.5"
              fontWeight="700"
              letterSpacing="1.2"
            >
              {weekday}
            </text>
            <text
              x="50"
              y="77"
              textAnchor="middle"
              fill="#1D1D1F"
              fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif"
              fontSize="50"
              fontWeight="300"
            >
              {dayNum}
            </text>
          </>
        );
      }

      case 'weather': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-sky`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1B6EF3" />
                <stop offset="100%" stopColor="#58C4FF" />
              </linearGradient>
              <radialGradient id={`${uid}-sun`} cx="38%" cy="35%" r="60%">
                <stop offset="0%" stopColor="#FFF275" />
                <stop offset="55%" stopColor="#FFD014" />
                <stop offset="100%" stopColor="#FF9500" />
              </radialGradient>
              <linearGradient id={`${uid}-cloud`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="rgba(255,255,255,0.97)" />
                <stop offset="100%" stopColor="rgba(226,240,255,0.88)" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-sky)`} />
            {/* Sun + Halo */}
            <circle cx="35" cy="36" r="21" fill="#FFD60A" fillOpacity="0.22" />
            <circle cx="35" cy="36" r="16.5" fill={`url(#${uid}-sun)`} />
            {/* Cloud shadow */}
            <path
              d="M 31,74 L 71,74 C 79,74 84,68.5 84,61.5 C 84,55 79.2,50 72.5,49.4 C 70.5,39.5 61.8,32.5 51.5,32.5 C 40.8,32.5 32,40.4 31,50.8 C 24.5,51.8 20,57.2 20,63.5 C 20,69.5 24.8,74 31,74 Z"
              transform="translate(0, 2.5)"
              fill="rgba(8, 48, 115, 0.22)"
            />
            {/* Translucent Glass Cloud */}
            <path
              d="M 31,74 L 71,74 C 79,74 84,68.5 84,61.5 C 84,55 79.2,50 72.5,49.4 C 70.5,39.5 61.8,32.5 51.5,32.5 C 40.8,32.5 32,40.4 31,50.8 C 24.5,51.8 20,57.2 20,63.5 C 20,69.5 24.8,74 31,74 Z"
              fill={`url(#${uid}-cloud)`}
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="0.9"
            />
          </>
        );
      }

      case 'notes': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-pad`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#F5F3EC" />
              </linearGradient>
              <linearGradient id={`${uid}-hdr`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFE047" />
                <stop offset="100%" stopColor="#F5B21B" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-pad)`} />
            <rect x="0" y="0" width="100" height="29" fill={`url(#${uid}-hdr)`} />
            <rect x="0" y="29" width="100" height="3.2" fill="#D5C89E" opacity="0.55" />
            <line x1="14" y1="32" x2="86" y2="32" stroke="#C7BEB0" strokeWidth="1" strokeDasharray="2 2.5" />
            <line x1="16" y1="49" x2="84" y2="49" stroke="#DFDDD4" strokeWidth="2" strokeLinecap="round" />
            <line x1="16" y1="64" x2="84" y2="64" stroke="#DFDDD4" strokeWidth="2" strokeLinecap="round" />
            <line x1="16" y1="79" x2="68" y2="79" stroke="#DFDDD4" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      }

      case 'sketch': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="100%" stopColor="#EEF2F8" />
              </linearGradient>
              <linearGradient id={`${uid}-loop1`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#007AFF" />
                <stop offset="100%" stopColor="#32ADE6" />
              </linearGradient>
              <linearGradient id={`${uid}-loop2`} x1="0" y1="1" x2="1" y2="0">
                <stop offset="0%" stopColor="#FF3B30" />
                <stop offset="100%" stopColor="#FF9F0A" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-bg)`} />
            {/* Sticky note accent */}
            <rect
              x="56"
              y="22"
              width="21"
              height="21"
              rx="4.5"
              transform="rotate(10 66.5 32.5)"
              fill="#FFD60A"
              opacity="0.92"
            />
            {/* Lavender shape */}
            <circle cx="33" cy="34" r="11" fill="#AF52DE" opacity="0.82" />
            {/* Creative Freeform curves */}
            <path
              d="M 22,68 C 26,44 50,42 52,60 C 54,76 74,72 78,48"
              fill="none"
              stroke={`url(#${uid}-loop1)`}
              strokeWidth="7.5"
              strokeLinecap="round"
            />
            <path
              d="M 28,76 C 42,78 46,56 62,56 C 72,56 76,68 72,76"
              fill="none"
              stroke={`url(#${uid}-loop2)`}
              strokeWidth="6"
              strokeLinecap="round"
            />
          </>
        );
      }

      case 'code': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#EAEEF5" />
                <stop offset="100%" stopColor="#C8D1DF" />
              </linearGradient>
              <linearGradient id={`${uid}-pen`} x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#3A3F4B" />
                <stop offset="50%" stopColor="#1D2026" />
                <stop offset="100%" stopColor="#0E1014" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-bg)`} />
            {/* Crisp Page Sheet */}
            <rect
              x="21"
              y="15"
              width="56"
              height="70"
              rx="5"
              fill="rgba(0,0,0,0.14)"
              transform="translate(0, 2)"
            />
            <rect x="21" y="15" width="56" height="70" rx="5" fill="#FFFFFF" />
            {/* Ruled Typography Lines */}
            <line x1="29" y1="28" x2="55" y2="28" stroke="#007AFF" strokeWidth="2.8" strokeLinecap="round" />
            <line x1="29" y1="38" x2="68" y2="38" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="29" y1="47" x2="66" y2="47" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="29" y1="56" x2="62" y2="56" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="29" y1="65" x2="52" y2="65" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
            {/* 3D Pen resting diagonally */}
            <g transform="rotate(36 60 52)">
              <rect x="56" y="17" width="8.5" height="52" rx="3" fill="rgba(0,0,0,0.22)" transform="translate(2, 2)" />
              <rect x="56" y="17" width="8.5" height="50" rx="3" fill={`url(#${uid}-pen)`} />
              <rect x="56" y="25" width="8.5" height="3.2" fill="#D4AF37" />
              <polygon points="56,67 64.5,67 60.25,78" fill="#E2E8F0" />
              <polygon points="58.8,74 61.7,74 60.25,78.5" fill="#1E293B" />
            </g>
          </>
        );
      }

      case 'calculator': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#3B3B40" />
                <stop offset="100%" stopColor="#1B1B1E" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-bg)`} />
            {/* Mini LCD Display */}
            <rect x="17" y="15" width="66" height="19" rx="5.5" fill="#121214" />
            <text
              x="77"
              y="29"
              textAnchor="end"
              fill="#FFFFFF"
              fontFamily="-apple-system, BlinkMacSystemFont, 'SF Pro Display', sans-serif"
              fontSize="13"
              fontWeight="400"
            >
              0
            </text>
            {/* Button Grid (3 rows x 4 cols) */}
            {[0, 1, 2].map((row) =>
              [0, 1, 2, 3].map((col) => {
                const cx = 24 + col * 17.3;
                const cy = 46 + row * 17;
                const isOp = col === 3;
                const isTop = row === 0 && col < 3;
                const fill = isOp ? '#FF9F0A' : isTop ? '#6E6E73' : '#48484A';
                return <circle key={`${row}-${col}`} cx={cx} cy={cy} r="6.8" fill={fill} />;
              })
            )}
            {/* Crisp glyphs on orange operators */}
            <text x="75.9" y="49.5" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700">÷</text>
            <text x="75.9" y="66.5" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700">×</text>
            <text x="75.9" y="83.5" textAnchor="middle" fill="#FFF" fontSize="11" fontWeight="700">=</text>
          </>
        );
      }

      case 'clock': {
        const sec = now.getSeconds();
        const min = now.getMinutes() + sec / 60;
        const hr = (now.getHours() % 12) + min / 60;
        const hrDeg = hr * 30;
        const minDeg = min * 6;
        const secDeg = sec * 6;
        const hourTicks = Array.from({ length: 12 }, (_, i) => i * 30);
        return (
          <>
            <rect x="0" y="0" width="100" height="100" fill="#1C1C1E" />
            <circle cx="50" cy="50" r="39.5" fill="#FFFFFF" />
            {hourTicks.map((deg) => (
              <line
                key={deg}
                x1="50"
                y1="14"
                x2="50"
                y2={deg % 90 === 0 ? '19.5' : '17.5'}
                stroke="#1D1D1F"
                strokeWidth={deg % 90 === 0 ? 2.4 : 1.5}
                strokeLinecap="round"
                transform={`rotate(${deg} 50 50)`}
              />
            ))}
            {/* Hour hand */}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="28"
              stroke="#1D1D1F"
              strokeWidth="3.4"
              strokeLinecap="round"
              transform={`rotate(${hrDeg} 50 50)`}
            />
            {/* Minute hand */}
            <line
              x1="50"
              y1="50"
              x2="50"
              y2="18.5"
              stroke="#1D1D1F"
              strokeWidth="2.4"
              strokeLinecap="round"
              transform={`rotate(${minDeg} 50 50)`}
            />
            {/* Live Orange Second hand */}
            <line
              x1="50"
              y1="57"
              x2="50"
              y2="16"
              stroke="#FF9500"
              strokeWidth="1.4"
              strokeLinecap="round"
              transform={`rotate(${secDeg} 50 50)`}
            />
            <circle cx="50" cy="50" r="3" fill="#1D1D1F" />
            <circle cx="50" cy="50" r="1.5" fill="#FF9500" />
          </>
        );
      }

      case 'terminal': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#464952" />
                <stop offset="100%" stopColor="#1D1F24" />
              </linearGradient>
              <linearGradient id={`${uid}-scr`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#1A1C20" />
                <stop offset="100%" stopColor="#0B0C0E" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-rim)`} />
            <rect x="8.5" y="8.5" width="83" height="83" rx="17" fill={`url(#${uid}-scr)`} />
            <path
              d="M 24,31 L 39,42.5 L 24,54"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="5.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <line
              x1="45"
              y1="54"
              x2="63"
              y2="54"
              stroke="#FFFFFF"
              strokeWidth="5.2"
              strokeLinecap="round"
            />
          </>
        );
      }

      case 'monitor': {
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-rim`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#4A4E57" />
                <stop offset="100%" stopColor="#202328" />
              </linearGradient>
              <linearGradient id={`${uid}-scr`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0D1914" />
                <stop offset="100%" stopColor="#070E0B" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-rim)`} />
            <rect x="9" y="9" width="82" height="82" rx="16.5" fill={`url(#${uid}-scr)`} />
            {/* Subtle oscilloscope grid */}
            <line x1="12" y1="36" x2="88" y2="36" stroke="rgba(48, 209, 88, 0.14)" strokeWidth="0.9" />
            <line x1="12" y1="54" x2="88" y2="54" stroke="rgba(48, 209, 88, 0.18)" strokeWidth="0.9" />
            <line x1="12" y1="72" x2="88" y2="72" stroke="rgba(48, 209, 88, 0.14)" strokeWidth="0.9" />
            <line x1="36" y1="12" x2="36" y2="88" stroke="rgba(48, 209, 88, 0.12)" strokeWidth="0.9" />
            <line x1="64" y1="12" x2="64" y2="88" stroke="rgba(48, 209, 88, 0.12)" strokeWidth="0.9" />
            {/* ECG Glow */}
            <polyline
              points="15,55 31,55 37,43 43,66 51,23 58,74 64,46 70,55 85,55"
              fill="none"
              stroke="rgba(48, 209, 88, 0.36)"
              strokeWidth="6.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Crisp ECG Waveform */}
            <polyline
              points="15,55 31,55 37,43 43,66 51,23 58,74 64,46 70,55 85,55"
              fill="none"
              stroke="#32E668"
              strokeWidth="3.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        );
      }

      case 'settings': {
        const teeth = Array.from({ length: 12 }, (_, i) => i * 30);
        const spokes = [0, 120, 240];
        return (
          <>
            <defs>
              <linearGradient id={`${uid}-bg`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#E1E5EC" />
                <stop offset="55%" stopColor="#A6AEBC" />
                <stop offset="100%" stopColor="#7A8291" />
              </linearGradient>
              <linearGradient id={`${uid}-gear`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#F8FAFC" />
                <stop offset="50%" stopColor="#C4CBD6" />
                <stop offset="100%" stopColor="#8E96A4" />
              </linearGradient>
            </defs>
            <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-bg)`} />
            {/* Recessed inner well */}
            <circle cx="50" cy="50" r="35" fill="#2B2F37" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
            {/* Metallic Gear Teeth */}
            <g>
              {teeth.map((deg) => (
                <rect
                  key={deg}
                  x="45.5"
                  y="11.5"
                  width="9"
                  height="11"
                  rx="2.2"
                  fill={`url(#${uid}-gear)`}
                  transform={`rotate(${deg} 50 50)`}
                />
              ))}
              {/* Outer machined ring */}
              <circle
                cx="50"
                cy="50"
                r="29"
                fill="none"
                stroke={`url(#${uid}-gear)`}
                strokeWidth="7.5"
              />
              {/* 3 Y-Spokes */}
              {spokes.map((deg) => (
                <rect
                  key={deg}
                  x="46.5"
                  y="22"
                  width="7"
                  height="28"
                  rx="2"
                  fill={`url(#${uid}-gear)`}
                  transform={`rotate(${deg} 50 50)`}
                />
              ))}
              {/* Center hub */}
              <circle cx="50" cy="50" r="11.5" fill={`url(#${uid}-gear)`} stroke="rgba(0,0,0,0.28)" strokeWidth="0.9" />
              <circle cx="50" cy="50" r="4.5" fill="#323741" />
            </g>
          </>
        );
      }
    }
  };

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${className}`}
      style={{
        width: size,
        height: size,
        filter:
          size >= 32
            ? 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.28)) drop-shadow(0 1px 2px rgba(0, 0, 0, 0.18))'
            : 'drop-shadow(0 1.5px 3px rgba(0, 0, 0, 0.24))',
      }}
    >
      <svg
        viewBox="0 0 100 100"
        width={size}
        height={size}
        className="block overflow-visible"
        aria-hidden="true"
      >
        <defs>
          <clipPath id={`${uid}-squircle`}>
            <path d={SQUIRCLE_PATH} />
          </clipPath>
          <linearGradient id={`${uid}-sheen`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.28)" />
            <stop offset="32%" stopColor="rgba(255,255,255,0.04)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.08)" />
          </linearGradient>
          <linearGradient id={`${uid}-bevel`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="rgba(255,255,255,0.68)" />
            <stop offset="45%" stopColor="rgba(255,255,255,0.18)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.26)" />
          </linearGradient>
        </defs>

        <g clipPath={`url(#${uid}-squircle)`}>
          {renderArtwork()}
          {/* Liquid Glass subtle surface specular sheen */}
          <rect x="0" y="0" width="100" height="100" fill={`url(#${uid}-sheen)`} pointerEvents="none" />
        </g>

        {/* Continuous-curvature squircle inner/outer bevel stroke */}
        <path
          d={SQUIRCLE_PATH}
          fill="none"
          stroke={`url(#${uid}-bevel)`}
          strokeWidth="1.4"
          pointerEvents="none"
        />
      </svg>
    </div>
  );
};
