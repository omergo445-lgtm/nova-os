import { useSettingsStore } from '../theme/settingsStore';

let sharedAudioCtx: AudioContext | null = null;

function getAudioCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    try {
      sharedAudioCtx = new Ctx();
    } catch {
      return null;
    }
  }
  if (sharedAudioCtx.state === 'suspended') {
    void sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playToneSequence(
  notes: Array<{ freq: number; dur: number; delay: number; type?: OscillatorType; gain?: number }>
) {
  const { uiSoundsEnabled, masterVolume, doNotDisturb } = useSettingsStore.getState();
  if (!uiSoundsEnabled || doNotDisturb || masterVolume <= 0) return;

  const ctx = getAudioCtx();
  if (!ctx) return;
  const volScale = (masterVolume / 100) * 0.14;
  const now = ctx.currentTime;

  for (const n of notes) {
    const osc = ctx.createOscillator();
    const gainNode = ctx.createGain();
    osc.type = n.type ?? 'sine';
    osc.frequency.setValueAtTime(n.freq, now + n.delay);

    const peak = (n.gain ?? 0.6) * volScale;
    gainNode.gain.setValueAtTime(0.0001, now + n.delay);
    gainNode.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), now + n.delay + 0.015);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, now + n.delay + n.dur);

    osc.connect(gainNode);
    gainNode.connect(ctx.destination);
    osc.start(now + n.delay);
    osc.stop(now + n.delay + n.dur + 0.02);
  }
}

export const soundEngine = {
  unlock() {
    playToneSequence([
      { freq: 523.25, dur: 0.18, delay: 0, type: 'sine', gain: 0.5 },
      { freq: 659.25, dur: 0.22, delay: 0.06, type: 'sine', gain: 0.55 },
      { freq: 987.77, dur: 0.34, delay: 0.13, type: 'triangle', gain: 0.45 },
    ]);
  },
  snap() {
    playToneSequence([
      { freq: 680, dur: 0.06, delay: 0, type: 'triangle', gain: 0.4 },
      { freq: 920, dur: 0.08, delay: 0.025, type: 'sine', gain: 0.35 },
    ]);
  },
  pop() {
    playToneSequence([{ freq: 740, dur: 0.065, delay: 0, type: 'sine', gain: 0.32 }]);
  },
  notify() {
    playToneSequence([
      { freq: 587.33, dur: 0.14, delay: 0, type: 'sine', gain: 0.5 },
      { freq: 880, dur: 0.24, delay: 0.09, type: 'sine', gain: 0.5 },
    ]);
  },
  timerComplete() {
    playToneSequence([
      { freq: 659.25, dur: 0.16, delay: 0, type: 'sine', gain: 0.65 },
      { freq: 783.99, dur: 0.16, delay: 0.16, type: 'sine', gain: 0.65 },
      { freq: 1046.5, dur: 0.35, delay: 0.32, type: 'triangle', gain: 0.7 },
    ]);
  },
};
