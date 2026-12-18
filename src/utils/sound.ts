let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export type KeyTone = 'digit' | 'operator' | 'equals' | 'utility';

/**
 * Synthesizes a subtle, crisp tactile key click via Web Audio API.
 */
export function playKeyClick(tone: KeyTone = 'digit'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    const freqMap: Record<KeyTone, number> = {
      digit: 520,
      operator: 640,
      utility: 420,
      equals: 760,
    };

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freqMap[tone], now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.028);

    gain.gain.setValueAtTime(0.055, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.035);
  } catch {
    // Ignore audio context autoplay restrictions silently
  }
}
