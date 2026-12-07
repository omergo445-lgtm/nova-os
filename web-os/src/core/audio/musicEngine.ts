import { create } from 'zustand';
import { useSettingsStore } from '../theme/settingsStore';

export interface NovaTrack {
  id: string;
  title: string;
  artist: string;
  album: string;
  durationSec: number;
  gradient: [string, string];
  bpm: number;
  scaleHz: number[];
  audioUrl?: string;
}

export const BUILTIN_TRACKS: NovaTrack[] = [
  {
    id: 'neon-horizon',
    title: 'Neon Horizon',
    artist: 'NOVA Synth Ensemble',
    album: 'Liquid Optics Vol. 1',
    durationSec: 164,
    gradient: ['#38bdf8', '#6366f1'],
    bpm: 96,
    scaleHz: [261.63, 329.63, 392.0, 493.88, 523.25, 659.25],
  },
  {
    id: 'glass-meridian',
    title: 'Glass Meridian',
    artist: 'Aeroforms',
    album: 'Refraction Studies',
    durationSec: 192,
    gradient: ['#2dd4bf', '#0ea5e9'],
    bpm: 84,
    scaleHz: [220.0, 261.63, 329.63, 392.0, 440.0, 523.25],
  },
  {
    id: 'midnight-drift',
    title: 'Midnight Drift',
    artist: 'Obsidian Waves',
    album: 'Zero Glare',
    durationSec: 210,
    gradient: ['#818cf8', '#c084fc'],
    bpm: 76,
    scaleHz: [196.0, 246.94, 293.66, 369.99, 392.0, 493.88],
  },
  {
    id: 'alpine-static',
    title: 'Alpine Static',
    artist: 'Boreal Field',
    album: 'Crystalline',
    durationSec: 148,
    gradient: ['#34d399', '#3b82f6'],
    bpm: 108,
    scaleHz: [293.66, 369.99, 440.0, 554.37, 587.33, 739.99],
  },
  {
    id: 'solaris-pulse',
    title: 'Solaris Pulse',
    artist: 'Helios Lab',
    album: 'Horizon Silk',
    durationSec: 178,
    gradient: ['#fb923c', '#f43f5e'],
    bpm: 114,
    scaleHz: [246.94, 293.66, 369.99, 440.0, 493.88, 587.33],
  },
];

let ctx: AudioContext | null = null;
let analyser: AnalyserNode | null = null;
let masterGain: GainNode | null = null;
let synthTimer: number | null = null;
let progressTimer: number | null = null;
let htmlAudio: HTMLAudioElement | null = null;
let htmlSourceConnected = false;
let stepCounter = 0;

function ensureAudioGraph() {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!ctx) {
    ctx = new AudioCtx();
    analyser = ctx.createAnalyser();
    analyser.fftSize = 64;
    analyser.smoothingTimeConstant = 0.78;
    masterGain = ctx.createGain();
    masterGain.gain.value = (useSettingsStore.getState().masterVolume / 100) * 0.25;
    masterGain.connect(analyser);
    analyser.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }
  return { ctx, analyser: analyser!, masterGain: masterGain! };
}

function stopInternalLoops() {
  if (synthTimer !== null) {
    window.clearInterval(synthTimer);
    synthTimer = null;
  }
  if (progressTimer !== null) {
    window.clearInterval(progressTimer);
    progressTimer = null;
  }
  if (htmlAudio) {
    htmlAudio.pause();
  }
}

function triggerAmbientNote(track: NovaTrack) {
  const graph = ensureAudioGraph();
  if (!graph) return;
  const { ctx: audioCtx, masterGain: out } = graph;
  const vol = useSettingsStore.getState().masterVolume / 100;
  out.gain.setValueAtTime(vol * 0.24, audioCtx.currentTime);

  const now = audioCtx.currentTime;
  const freq = track.scaleHz[stepCounter % track.scaleHz.length];
  const bassFreq = track.scaleHz[0] * 0.5;

  // Warm pad/pluck voice
  const osc = audioCtx.createOscillator();
  const noteGain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  osc.type = stepCounter % 2 === 0 ? 'triangle' : 'sine';
  osc.frequency.setValueAtTime(freq, now);

  filter.type = 'lowpass';
  filter.frequency.setValueAtTime(1400 + (stepCounter % 4) * 320, now);

  noteGain.gain.setValueAtTime(0.0001, now);
  noteGain.gain.exponentialRampToValueAtTime(0.28, now + 0.04);
  noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

  osc.connect(filter);
  filter.connect(noteGain);
  noteGain.connect(out);
  osc.start(now);
  osc.stop(now + 0.58);

  // Sub-bass pulse every 4 steps
  if (stepCounter % 4 === 0) {
    const bass = audioCtx.createOscillator();
    const bGain = audioCtx.createGain();
    bass.type = 'sine';
    bass.frequency.setValueAtTime(bassFreq, now);
    bGain.gain.setValueAtTime(0.0001, now);
    bGain.gain.exponentialRampToValueAtTime(0.34, now + 0.06);
    bGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.95);
    bass.connect(bGain);
    bGain.connect(out);
    bass.start(now);
    bass.stop(now + 1.0);
  }
  stepCounter++;
}

export function sampleSpectrumBars(barCount = 16): number[] {
  if (!analyser) return Array(barCount).fill(0.08);
  const buf = new Uint8Array(analyser.frequencyBinCount);
  analyser.getByteFrequencyData(buf);
  const out: number[] = [];
  for (let i = 0; i < barCount; i++) {
    const idx = Math.min(buf.length - 1, Math.floor((i / barCount) * (buf.length * 0.75)));
    out.push(Math.max(0.08, buf[idx] / 255));
  }
  return out;
}

export interface MusicState {
  tracks: NovaTrack[];
  currentTrackId: string;
  isPlaying: boolean;
  elapsedSec: number;
  shuffle: boolean;
  repeat: boolean;

  getCurrentTrack: () => NovaTrack;
  playTrack: (id: string) => void;
  togglePlay: () => void;
  pause: () => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seek: (sec: number) => void;
  toggleShuffle: () => void;
  toggleRepeat: () => void;
  addUploadedTrack: (file: File) => void;
}

export const useMusicStore = create<MusicState>((set, get) => {
  const startPlaybackForTrack = (track: NovaTrack, startSec = 0) => {
    stopInternalLoops();
    const graph = ensureAudioGraph();
    if (track.audioUrl && typeof Audio !== 'undefined') {
      if (!htmlAudio) {
        htmlAudio = new Audio();
        htmlAudio.crossOrigin = 'anonymous';
      }
      htmlAudio.src = track.audioUrl;
      htmlAudio.currentTime = startSec;
      htmlAudio.volume = useSettingsStore.getState().masterVolume / 100;
      if (graph && !htmlSourceConnected) {
        try {
          const mediaSrc = graph.ctx.createMediaElementSource(htmlAudio);
          mediaSrc.connect(graph.analyser);
          htmlSourceConnected = true;
        } catch {
          // Ignore duplicate media source attachment
        }
      }
      void htmlAudio.play().catch(() => {});
      progressTimer = window.setInterval(() => {
        if (!htmlAudio) return;
        const cur = Math.floor(htmlAudio.currentTime);
        if (htmlAudio.ended) {
          if (get().repeat) {
            htmlAudio.currentTime = 0;
            void htmlAudio.play();
          } else {
            get().nextTrack();
          }
        } else {
          set({ elapsedSec: cur });
        }
      }, 400);
      return;
    }

    const stepMs = Math.round((60 / track.bpm / 2) * 1000);
    triggerAmbientNote(track);
    synthTimer = window.setInterval(() => {
      if (get().isPlaying) {
        triggerAmbientNote(track);
      }
    }, stepMs);

    progressTimer = window.setInterval(() => {
      const st = get();
      if (!st.isPlaying) return;
      const curTrack = st.getCurrentTrack();
      if (st.elapsedSec + 1 >= curTrack.durationSec) {
        if (st.repeat) {
          set({ elapsedSec: 0 });
        } else {
          st.nextTrack();
        }
      } else {
        set({ elapsedSec: st.elapsedSec + 1 });
      }
    }, 1000);
  };

  return {
    tracks: BUILTIN_TRACKS,
    currentTrackId: BUILTIN_TRACKS[0].id,
    isPlaying: false,
    elapsedSec: 0,
    shuffle: false,
    repeat: false,

    getCurrentTrack: () => {
      const st = get();
      return st.tracks.find((t) => t.id === st.currentTrackId) ?? st.tracks[0];
    },

    playTrack: (id) => {
      const target = get().tracks.find((t) => t.id === id) ?? get().tracks[0];
      set({ currentTrackId: target.id, elapsedSec: 0, isPlaying: true });
      startPlaybackForTrack(target, 0);
    },

    togglePlay: () => {
      const st = get();
      if (st.isPlaying) {
        stopInternalLoops();
        set({ isPlaying: false });
      } else {
        const cur = st.getCurrentTrack();
        set({ isPlaying: true });
        startPlaybackForTrack(cur, st.elapsedSec);
      }
    },

    pause: () => {
      stopInternalLoops();
      set({ isPlaying: false });
    },

    nextTrack: () => {
      const st = get();
      const idx = st.tracks.findIndex((t) => t.id === st.currentTrackId);
      const nextIdx = st.shuffle
        ? Math.floor(Math.random() * st.tracks.length)
        : (idx + 1) % st.tracks.length;
      const next = st.tracks[nextIdx];
      set({ currentTrackId: next.id, elapsedSec: 0 });
      if (st.isPlaying) {
        startPlaybackForTrack(next, 0);
      }
    },

    prevTrack: () => {
      const st = get();
      if (st.elapsedSec > 4) {
        get().seek(0);
        return;
      }
      const idx = st.tracks.findIndex((t) => t.id === st.currentTrackId);
      const prevIdx = (idx - 1 + st.tracks.length) % st.tracks.length;
      const prev = st.tracks[prevIdx];
      set({ currentTrackId: prev.id, elapsedSec: 0 });
      if (st.isPlaying) {
        startPlaybackForTrack(prev, 0);
      }
    },

    seek: (sec) => {
      const cur = get().getCurrentTrack();
      const clamped = Math.max(0, Math.min(cur.durationSec, Math.round(sec)));
      set({ elapsedSec: clamped });
      if (htmlAudio && cur.audioUrl) {
        htmlAudio.currentTime = clamped;
      }
    },

    toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),
    toggleRepeat: () => set((s) => ({ repeat: !s.repeat })),

    addUploadedTrack: (file) => {
      const url = URL.createObjectURL(file);
      const id = `local-${Date.now()}`;
      const newTrack: NovaTrack = {
        id,
        title: file.name.replace(/\.[^.]+$/, ''),
        artist: 'Local Audio',
        album: 'Imported',
        durationSec: 180,
        gradient: ['#ec4899', '#8b5cf6'],
        bpm: 100,
        scaleHz: BUILTIN_TRACKS[0].scaleHz,
        audioUrl: url,
      };
      set((s) => ({ tracks: [newTrack, ...s.tracks] }));
      get().playTrack(id);
    },
  };
});
