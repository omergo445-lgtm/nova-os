import React, { useEffect, useMemo, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Upload,
  Search,
  Home,
  Sparkles,
  Radio,
  Clock3,
  Mic2,
  Disc3,
  Music,
  Volume2,
  VolumeX,
  AudioWaveform,
  X,
} from 'lucide-react';
import {
  useMusicStore,
  sampleSpectrumBars,
  type NovaTrack,
} from '../../core/audio/musicEngine';
import { useSettingsStore } from '../../core/theme/settingsStore';

type MusicNavSection =
  | 'home'
  | 'new'
  | 'radio'
  | 'recent'
  | 'artists'
  | 'albums'
  | 'songs';

const LYRICS_BY_TRACK: Record<string, string[]> = {
  'neon-horizon': [
    'Light bends across the alpine bay',
    'Silver ripples in the morning haze',
    'Every window holds the sky inside',
    'Weightless motion on a crystal tide',
    'Tahoe twilight drifting into blue',
    'Horizon glowing clear and new',
  ],
  'glass-meridian': [
    'Refraction lines along the shore',
    'Quiet echoes through an open door',
    'Soft harmonics in a prism frame',
    'Warmth and shadowplay without a name',
    'Meridian of calm and space',
    'Time suspended in a gentle pace',
  ],
  'midnight-drift': [
    'City lights beneath the coastal clouds',
    'Velvet silence far above the crowds',
    'Subtle pulses in the midnight air',
    'Starlight resting on the mountain stair',
    'Drifting weightless into deep repose',
    'Where the quiet midnight river flows',
  ],
};

const DEFAULT_LYRICS = [
  'Spatial harmonics filling up the room',
  'Warm analog waves in gentle bloom',
  'Clear horizon under Sierra skies',
  'Rhythm breathing as the evening flies',
  'Pure lossless sound in crystal air',
  'Every note suspended cleanly there',
];

function fmtTime(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

const AlbumCoverArt: React.FC<{
  track: NovaTrack;
  sizeClass?: string;
  roundedClass?: string;
}> = ({ track, sizeClass = 'h-10 w-10', roundedClass = 'rounded-[8px]' }) => {
  return (
    <div
      className={`${sizeClass} ${roundedClass} relative overflow-hidden shrink-0 shadow-sm border border-white/15 flex items-center justify-center`}
      style={{
        background: `linear-gradient(135deg, ${track.gradient[0]} 0%, ${track.gradient[1]} 100%)`,
      }}
    >
      <svg viewBox="0 0 80 80" className="w-full h-full opacity-85">
        <circle cx="62" cy="18" r="28" fill="rgba(255,255,255,0.22)" />
        <circle cx="20" cy="64" r="32" fill="rgba(0,0,0,0.18)" />
        <circle
          cx="40"
          cy="40"
          r="15"
          fill="none"
          stroke="rgba(255,255,255,0.55)"
          strokeWidth="1.6"
        />
        <circle cx="40" cy="40" r="4" fill="rgba(255,255,255,0.85)" />
      </svg>
    </div>
  );
};

export const NovaMusic: React.FC = () => {
  const music = useMusicStore();
  const currentTrack = music.getCurrentTrack();

  const theme = useSettingsStore((s) => s.theme);
  const masterVolume = useSettingsStore((s) => s.masterVolume);
  const updateSettings = useSettingsStore((s) => s.updateSettings);
  const isLight = theme === 'light';

  const [nav, setNav] = useState<MusicNavSection>('home');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedArtist, setSelectedArtist] = useState<string | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'lyrics' | 'spectrum'>('lyrics');
  const [bars, setBars] = useState<number[]>(() => Array(24).fill(0.12));

  useEffect(() => {
    if (!music.isPlaying) {
      setBars(Array(24).fill(0.1));
      return;
    }
    const id = window.setInterval(() => {
      setBars(sampleSpectrumBars(24));
    }, 85);
    return () => window.clearInterval(id);
  }, [music.isPlaying, music.currentTrackId]);

  const filteredTracks = useMemo(() => {
    let list = music.tracks;
    if (nav === 'artists' && selectedArtist) {
      list = list.filter((t) => t.artist === selectedArtist);
    }
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (t) =>
          t.title.toLowerCase().includes(q) ||
          t.artist.toLowerCase().includes(q) ||
          t.album.toLowerCase().includes(q)
      );
    }
    return list;
  }, [music.tracks, nav, selectedArtist, searchQuery]);

  const uniqueArtists = useMemo(() => {
    const map = new Map<string, NovaTrack>();
    for (const t of music.tracks) {
      if (!map.has(t.artist)) map.set(t.artist, t);
    }
    return Array.from(map.entries());
  }, [music.tracks]);

  const activeLyrics = LYRICS_BY_TRACK[currentTrack.id] ?? DEFAULT_LYRICS;
  const activeLyricIdx =
    Math.floor((music.elapsedSec / Math.max(1, currentTrack.durationSec)) * activeLyrics.length) %
    activeLyrics.length;

  const remainingSec = Math.max(0, currentTrack.durationSec - music.elapsedSec);
  const progressPct =
    currentTrack.durationSec > 0
      ? Math.min(100, (music.elapsedSec / currentTrack.durationSec) * 100)
      : 0;

  return (
    <div
      className={`flex h-full text-[13px] select-none overflow-hidden ${
        isLight ? 'bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#18181B] text-[#F5F5F7]'
      }`}
    >
      {/* Floating Liquid Glass Left Sidebar */}
      <aside
        className={`w-[204px] m-2 mr-0 rounded-[12px] p-2.5 flex flex-col justify-between shrink-0 backdrop-blur-2xl border ${
          isLight
            ? 'bg-white/75 border-black/[0.08] shadow-[0_2px_10px_rgba(0,0,0,0.04)]'
            : 'bg-white/[0.05] border-white/[0.10] shadow-[inset_0_0.5px_0_rgba(255,255,255,0.16)]'
        }`}
      >
        <div className="space-y-4 overflow-y-auto">
          {/* Search Bar */}
          <div
            className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-[8px] border ${
              isLight
                ? 'bg-black/[0.04] border-black/[0.08]'
                : 'bg-white/[0.06] border-white/[0.08]'
            }`}
          >
            <Search size={13} className="text-[#FA2D48] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search"
              className="w-full bg-transparent outline-none text-[12px] placeholder:opacity-45"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="opacity-50 hover:opacity-100">
                <X size={11} />
              </button>
            )}
          </div>

          {/* Apple Music Primary Browse */}
          <div className="space-y-0.5">
            {(
              [
                { id: 'home', label: 'Home', icon: Home },
                { id: 'new', label: 'New', icon: Sparkles },
                { id: 'radio', label: 'Radio', icon: Radio },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = nav === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => {
                    setNav(item.id);
                    setSelectedArtist(null);
                  }}
                  className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] text-[13px] transition ${
                    active
                      ? isLight
                        ? 'bg-black/[0.08] font-semibold'
                        : 'bg-white/[0.12] font-semibold'
                      : isLight
                        ? 'hover:bg-black/[0.04]'
                        : 'hover:bg-white/[0.06]'
                  }`}
                >
                  <Icon size={15} className="text-[#FA2D48] shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Library Section */}
          <div>
            <div className="px-2.5 mb-1 text-[11px] font-semibold tracking-tight opacity-45">
              Library
            </div>
            <div className="space-y-0.5">
              {(
                [
                  { id: 'recent', label: 'Recently Added', icon: Clock3 },
                  { id: 'artists', label: 'Artists', icon: Mic2 },
                  { id: 'albums', label: 'Albums', icon: Disc3 },
                  { id: 'songs', label: 'Songs', icon: Music },
                ] as const
              ).map((item) => {
                const Icon = item.icon;
                const active = nav === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setNav(item.id);
                      if (item.id !== 'artists') setSelectedArtist(null);
                    }}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-1.5 rounded-[8px] text-[12.5px] transition ${
                      active
                        ? isLight
                          ? 'bg-black/[0.08] font-semibold'
                          : 'bg-white/[0.12] font-semibold'
                        : isLight
                          ? 'hover:bg-black/[0.04]'
                          : 'hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon size={14.5} className="text-[#FA2D48] shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bottom Import Audio Button */}
        <div
          className={`pt-2.5 border-t ${
            isLight ? 'border-black/[0.07]' : 'border-white/[0.08]'
          }`}
        >
          <label className="w-full py-1.5 px-3 rounded-[8px] bg-[#FA2D48] hover:bg-[#E6223D] text-white font-medium text-[12px] cursor-pointer flex items-center justify-center gap-1.5 shadow-xs transition">
            <Upload size={13} />
            <span>Import Audio</span>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => {
                const f = e.target.files?.[0];
                if (f) music.addUploadedTrack(f);
              }}
              className="hidden"
            />
          </label>
        </div>
      </aside>

      {/* Center Content + Floating Bottom Liquid Glass Player Bar */}
      <div className="flex-1 flex flex-col min-w-0 relative">
        <div className="flex-1 flex min-h-0">
          {/* Scrollable Main View */}
          <div className="flex-1 overflow-y-auto px-6 pt-5 pb-28 space-y-6">
            {/* Section Title */}
            <div className="flex items-baseline justify-between">
              <h1 className="text-[26px] font-bold tracking-tight">
                {nav === 'home'
                  ? 'Home'
                  : nav === 'new'
                    ? 'New'
                    : nav === 'radio'
                      ? 'Apple Music Radio'
                      : nav === 'recent'
                        ? 'Recently Added'
                        : nav === 'artists'
                          ? 'Artists'
                          : nav === 'albums'
                            ? 'Albums'
                            : 'Songs'}
              </h1>
              <span className="text-[11.5px] opacity-50 font-medium">
                Dolby Atmos • Lossless
              </span>
            </div>

            {/* Featured Album Hero Cards (shown on Home, New, Radio) */}
            {(nav === 'home' || nav === 'new' || nav === 'radio') && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {music.tracks.slice(0, 2).map((heroTrack, idx) => (
                  <div
                    key={heroTrack.id}
                    onClick={() => music.playTrack(heroTrack.id)}
                    className="group relative h-44 rounded-[14px] p-4 flex flex-col justify-between overflow-hidden cursor-pointer text-white shadow-md border border-white/15"
                    style={{
                      background: `linear-gradient(135deg, ${heroTrack.gradient[0]} 0%, ${heroTrack.gradient[1]} 100%)`,
                    }}
                  >
                    <div className="absolute -right-8 -top-8 h-40 w-40 rounded-full bg-white/15 blur-xl pointer-events-none" />
                    <div>
                      <div className="text-[10.5px] uppercase tracking-wider font-semibold text-white/85">
                        {nav === 'radio'
                          ? 'LIVE STATION • SPATIAL AUDIO'
                          : idx === 0
                            ? 'FEATURED PREMIERE'
                            : 'MADE FOR YOU'}
                      </div>
                      <div className="text-[20px] font-bold tracking-tight mt-0.5 leading-snug">
                        {heroTrack.album}
                      </div>
                      <div className="text-[13px] text-white/85">{heroTrack.artist}</div>
                    </div>

                    <div className="flex items-center justify-between">
                      <span className="px-2 py-0.5 rounded-full bg-black/25 backdrop-blur-md text-[10.5px] font-medium">
                        {heroTrack.title}
                      </span>
                      <span className="h-9 w-9 rounded-full bg-[#FA2D48] text-white flex items-center justify-center shadow-lg group-hover:scale-105 transition">
                        {music.isPlaying && currentTrack.id === heroTrack.id ? (
                          <Pause size={16} fill="currentColor" />
                        ) : (
                          <Play size={16} fill="currentColor" className="ml-0.5" />
                        )}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Artists Filter Strip when in Artists Tab */}
            {nav === 'artists' && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {uniqueArtists.map(([artistName, repTrack]) => {
                  const active = selectedArtist === artistName;
                  return (
                    <button
                      key={artistName}
                      onClick={() => setSelectedArtist(active ? null : artistName)}
                      className={`flex items-center gap-2.5 px-3 py-2 rounded-full border transition shrink-0 ${
                        active
                          ? 'bg-[#FA2D48] text-white border-[#FA2D48]'
                          : isLight
                            ? 'bg-white border-black/[0.08] hover:border-[#FA2D48]/50'
                            : 'bg-white/[0.05] border-white/[0.09] hover:border-[#FA2D48]/50'
                      }`}
                    >
                      <AlbumCoverArt
                        track={repTrack}
                        sizeClass="h-7 w-7"
                        roundedClass="rounded-full"
                      />
                      <span className="text-[12.5px] font-medium">{artistName}</span>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Albums Grid when in Albums or Recently Added Tab */}
            {(nav === 'albums' || nav === 'recent') && (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {filteredTracks.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => music.playTrack(t.id)}
                    className="group text-left space-y-1.5"
                  >
                    <div className="relative">
                      <AlbumCoverArt
                        track={t}
                        sizeClass="w-full aspect-square"
                        roundedClass="rounded-[12px]"
                      />
                      <span className="absolute bottom-2.5 right-2.5 h-8 w-8 rounded-full bg-[#FA2D48] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-md">
                        <Play size={14} fill="currentColor" className="ml-0.5" />
                      </span>
                    </div>
                    <div className="font-semibold text-[12.5px] truncate">{t.album}</div>
                    <div className="text-[11.5px] opacity-60 truncate">{t.artist}</div>
                  </button>
                ))}
              </div>
            )}

            {/* Clean Apple Music Song Table (#, Title, Artist, Album, Time) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-[15px] font-semibold">
                  {nav === 'songs' ? 'All Songs' : 'Top Songs'}
                </h2>
                <span className="text-[11.5px] opacity-50 nova-tabular">
                  {filteredTracks.length} songs
                </span>
              </div>

              <div
                className={`rounded-[12px] border overflow-hidden ${
                  isLight
                    ? 'bg-white border-black/[0.07]'
                    : 'bg-white/[0.03] border-white/[0.08]'
                }`}
              >
                {/* Table Header */}
                <div
                  className={`grid grid-cols-[36px_1.6fr_1.1fr_1.1fr_56px] items-center px-3 py-2 text-[11px] font-semibold opacity-50 border-b ${
                    isLight ? 'border-black/[0.06]' : 'border-white/[0.06]'
                  }`}
                >
                  <span className="text-center">#</span>
                  <span>Title</span>
                  <span>Artist</span>
                  <span>Album</span>
                  <span className="text-right">Time</span>
                </div>

                {/* Song Rows */}
                <div className="divide-y divide-current/5">
                  {filteredTracks.map((t, idx) => {
                    const isCurrent = t.id === currentTrack.id;
                    return (
                      <div
                        key={t.id}
                        onClick={() => music.playTrack(t.id)}
                        className={`group grid grid-cols-[36px_1.6fr_1.1fr_1.1fr_56px] items-center px-3 py-2 text-[12.5px] cursor-pointer transition ${
                          isCurrent
                            ? 'bg-[#FA2D48]/12 font-medium'
                            : isLight
                              ? 'hover:bg-black/[0.035]'
                              : 'hover:bg-white/[0.05]'
                        }`}
                      >
                        {/* Track Number or Active Coral Equalizer */}
                        <div className="flex items-center justify-center">
                          {isCurrent && music.isPlaying ? (
                            <div className="flex items-end gap-[2px] h-3">
                              {[0, 4, 8].map((bIdx) => (
                                <span
                                  key={bIdx}
                                  className="w-[2.5px] rounded-full bg-[#FA2D48] transition-all duration-100"
                                  style={{
                                    height: `${Math.max(25, Math.round((bars[bIdx] ?? 0.4) * 100))}%`,
                                  }}
                                />
                              ))}
                            </div>
                          ) : (
                            <>
                              <span
                                className={`nova-tabular text-[11.5px] group-hover:hidden ${
                                  isCurrent ? 'text-[#FA2D48] font-semibold' : 'opacity-45'
                                }`}
                              >
                                {idx + 1}
                              </span>
                              <Play
                                size={12}
                                fill="currentColor"
                                className="hidden group-hover:block text-[#FA2D48]"
                              />
                            </>
                          )}
                        </div>

                        {/* Title + Mini Art */}
                        <div className="flex items-center gap-2.5 min-w-0 pr-2">
                          <AlbumCoverArt
                            track={t}
                            sizeClass="h-8 w-8"
                            roundedClass="rounded-[6px]"
                          />
                          <span
                            className={`truncate ${
                              isCurrent ? 'text-[#FA2D48] font-semibold' : ''
                            }`}
                          >
                            {t.title}
                          </span>
                        </div>

                        <span className="truncate opacity-75 pr-2">{t.artist}</span>
                        <span className="truncate opacity-60 pr-2">{t.album}</span>
                        <span className="text-right nova-tabular text-[11.5px] opacity-55">
                          {fmtTime(t.durationSec)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Toggleable Real-Time Audio Spectrum & Synced Lyrics Drawer */}
          {drawerOpen && (
            <aside
              className={`w-64 border-l p-4 pb-28 flex flex-col gap-3 shrink-0 backdrop-blur-2xl ${
                isLight
                  ? 'bg-white/85 border-black/[0.08]'
                  : 'bg-[#202024]/90 border-white/[0.09]'
              }`}
            >
              <div className="flex items-center justify-between">
                <div
                  className={`flex items-center p-0.5 rounded-[8px] ${
                    isLight ? 'bg-black/[0.06]' : 'bg-white/[0.08]'
                  }`}
                >
                  <button
                    onClick={() => setDrawerTab('lyrics')}
                    className={`px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium transition ${
                      drawerTab === 'lyrics'
                        ? 'bg-[#FA2D48] text-white'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    Lyrics
                  </button>
                  <button
                    onClick={() => setDrawerTab('spectrum')}
                    className={`px-2.5 py-1 rounded-[6px] text-[11.5px] font-medium transition ${
                      drawerTab === 'spectrum'
                        ? 'bg-[#FA2D48] text-white'
                        : 'opacity-70 hover:opacity-100'
                    }`}
                  >
                    Spectrum
                  </button>
                </div>

                <button
                  onClick={() => setDrawerOpen(false)}
                  className="p-1 rounded-md opacity-60 hover:opacity-100"
                >
                  <X size={14} />
                </button>
              </div>

              {drawerTab === 'lyrics' ? (
                <div className="flex-1 overflow-y-auto space-y-3 py-2">
                  {activeLyrics.map((line, idx) => {
                    const active = idx === activeLyricIdx;
                    return (
                      <p
                        key={idx}
                        onClick={() =>
                          music.seek(
                            Math.floor((idx / activeLyrics.length) * currentTrack.durationSec)
                          )
                        }
                        className={`cursor-pointer transition-all duration-300 leading-snug ${
                          active
                            ? 'text-[16px] font-bold opacity-100 text-[#FA2D48]'
                            : 'text-[13.5px] font-semibold opacity-35 hover:opacity-65'
                        }`}
                      >
                        {line}
                      </p>
                    );
                  })}
                </div>
              ) : (
                <div className="flex-1 flex flex-col justify-between py-2">
                  <div className="text-[11.5px] opacity-60">
                    Real-Time Web Audio FFT Analyzer ({currentTrack.bpm} BPM)
                  </div>
                  <div
                    className={`h-40 p-3 rounded-[14px] border flex items-end gap-1 ${
                      isLight
                        ? 'bg-black/[0.04] border-black/[0.07]'
                        : 'bg-black/30 border-white/[0.08]'
                    }`}
                  >
                    {bars.map((b, idx) => (
                      <div
                        key={idx}
                        className="flex-1 rounded-t-full transition-all duration-75"
                        style={{
                          height: `${Math.max(10, Math.round(b * 100))}%`,
                          background: `linear-gradient(to top, #FA2D48, ${currentTrack.gradient[0]})`,
                        }}
                      />
                    ))}
                  </div>
                  <div className="text-[11px] opacity-50 text-center">
                    24-bit / 96 kHz Apple Lossless Audio Engine
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>

        {/* Floating Translucent Liquid Glass Player Bar */}
        <div
          className={`absolute left-3 right-3 bottom-3 h-[66px] px-4 rounded-[16px] backdrop-blur-2xl border flex items-center justify-between gap-4 z-20 ${
            isLight
              ? 'bg-white/82 border-black/[0.09] shadow-[0_12px_32px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.9)]'
              : 'bg-[#26262A]/82 border-white/[0.14] shadow-[0_16px_40px_rgba(0,0,0,0.55),inset_0_0.5px_0_rgba(255,255,255,0.22)]'
          }`}
        >
          {/* Left Transport Controls */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={music.toggleShuffle}
              title="Shuffle"
              className={`p-1.5 rounded-full transition ${
                music.shuffle
                  ? 'text-[#FA2D48] bg-[#FA2D48]/15'
                  : 'opacity-55 hover:opacity-100'
              }`}
            >
              <Shuffle size={14} />
            </button>

            <button
              onClick={music.prevTrack}
              title="Previous"
              className="p-1.5 rounded-full opacity-80 hover:opacity-100 transition"
            >
              <SkipBack size={17} fill="currentColor" />
            </button>

            <button
              data-testid="music-play-btn"
              onClick={music.togglePlay}
              title={music.isPlaying ? 'Pause' : 'Play'}
              className="h-9 w-9 rounded-full bg-[#FA2D48] hover:bg-[#E6223D] text-white flex items-center justify-center shadow-md transition active:scale-95"
            >
              {music.isPlaying ? (
                <Pause size={17} fill="currentColor" />
              ) : (
                <Play size={17} fill="currentColor" className="ml-0.5" />
              )}
            </button>

            <button
              onClick={music.nextTrack}
              title="Next"
              className="p-1.5 rounded-full opacity-80 hover:opacity-100 transition"
            >
              <SkipForward size={17} fill="currentColor" />
            </button>

            <button
              onClick={music.toggleRepeat}
              title="Repeat"
              className={`p-1.5 rounded-full transition ${
                music.repeat
                  ? 'text-[#FA2D48] bg-[#FA2D48]/15'
                  : 'opacity-55 hover:opacity-100'
              }`}
            >
              <Repeat size={14} />
            </button>
          </div>

          {/* Center Track Art + Live Scrubber */}
          <div className="flex-1 max-w-[440px] flex items-center gap-3 min-w-0">
            <AlbumCoverArt
              track={currentTrack}
              sizeClass="h-11 w-11"
              roundedClass="rounded-[9px]"
            />

            <div className="flex-1 min-w-0">
              <div className="flex items-baseline justify-between gap-2">
                <div className="truncate text-[12.5px] font-semibold">
                  {currentTrack.title}
                  <span className="font-normal opacity-60">
                    {' '}
                    — {currentTrack.artist}
                  </span>
                </div>
                <span className="text-[9.5px] px-1.5 py-0.2 rounded bg-current/10 opacity-65 font-semibold shrink-0">
                  LOSSLESS
                </span>
              </div>

              {/* Scrubber Bar */}
              <div className="flex items-center gap-2 mt-1">
                <span className="text-[10px] opacity-55 nova-tabular w-7">
                  {fmtTime(music.elapsedSec)}
                </span>
                <div className="relative flex-1 h-4 flex items-center">
                  <div
                    className={`w-full h-1 rounded-full overflow-hidden ${
                      isLight ? 'bg-black/12' : 'bg-white/15'
                    }`}
                  >
                    <div
                      className="h-full bg-[#FA2D48] rounded-full"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={currentTrack.durationSec}
                    value={music.elapsedSec}
                    onChange={(e) => music.seek(Number(e.target.value))}
                    className="absolute inset-0 w-full opacity-0 cursor-pointer"
                  />
                </div>
                <span className="text-[10px] opacity-55 nova-tabular w-8 text-right">
                  −{fmtTime(remainingSec)}
                </span>
              </div>
            </div>
          </div>

          {/* Right Volume Slider + Spectrum/Lyrics Drawer Toggle */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex items-center gap-1.5 w-24">
              <button
                onClick={() =>
                  updateSettings({ masterVolume: masterVolume === 0 ? 75 : 0 })
                }
                className="opacity-65 hover:opacity-100"
              >
                {masterVolume === 0 ? <VolumeX size={14} /> : <Volume2 size={14} />}
              </button>
              <input
                type="range"
                min={0}
                max={100}
                value={masterVolume}
                onChange={(e) => updateSettings({ masterVolume: Number(e.target.value) })}
                className="w-full accent-[#FA2D48] cursor-pointer h-1"
                title="Volume"
              />
            </div>

            <button
              onClick={() => setDrawerOpen((o) => !o)}
              title="Toggle Lyrics & Audio Spectrum"
              className={`p-2 rounded-[9px] transition ${
                drawerOpen
                  ? 'bg-[#FA2D48] text-white'
                  : isLight
                    ? 'hover:bg-black/[0.07] opacity-75'
                    : 'hover:bg-white/[0.1] opacity-75'
              }`}
            >
              <AudioWaveform size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
