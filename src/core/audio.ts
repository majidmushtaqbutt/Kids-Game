import type { ToneKind } from './types';

let sharedCtx: AudioContext | null = null;
let soundEnabled = true;
let voiceEnabled = true;
let voiceLang = 'en-IN';

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;

  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new AudioCtor();
  }
  if (sharedCtx.state === 'suspended') {
    sharedCtx.resume().catch(() => {
      // Ignore autoplay errors until next user gesture.
    });
  }
  return sharedCtx;
}

function scheduleNote(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = 'sine',
  peakGain = 0.11,
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const now = ctx.currentTime + startOffset;

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(peakGain, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function configureAudio(opts: { soundOn: boolean; voiceOn: boolean; voiceLang: string }): void {
  soundEnabled = opts.soundOn;
  voiceEnabled = opts.voiceOn;
  voiceLang = opts.voiceLang || 'en-IN';
  if (!voiceEnabled) stopSpeech();
}

export function playTone(kind: ToneKind, countStep = 0): void {
  if (!soundEnabled) return;
  try {
    const ctx = getContext();
    if (!ctx) return;

    switch (kind) {
      case 'tap':
        scheduleNote(ctx, 520, 0, 0.07, 'sine', 0.07);
        break;
      case 'snap':
        scheduleNote(ctx, 440, 0, 0.06, 'triangle', 0.08);
        scheduleNote(ctx, 660, 0.04, 0.09, 'sine', 0.09);
        break;
      case 'pop':
        scheduleNote(ctx, 360, 0, 0.07, 'sine', 0.08);
        scheduleNote(ctx, 260, 0.04, 0.08, 'sine', 0.06);
        break;
      case 'count': {
        // Gentle rising pentatonic scale while tapping objects to count!
        const pitch = Math.min(980, 380 + countStep * 28);
        scheduleNote(ctx, pitch, 0, 0.1, 'triangle', 0.1);
        break;
      }
      case 'correct':
        scheduleNote(ctx, 587, 0, 0.12, 'sine', 0.11);
        scheduleNote(ctx, 784, 0.09, 0.14, 'sine', 0.12);
        scheduleNote(ctx, 988, 0.19, 0.22, 'sine', 0.11);
        break;
      case 'wrong':
        scheduleNote(ctx, 290, 0, 0.16, 'triangle', 0.09);
        scheduleNote(ctx, 240, 0.11, 0.18, 'triangle', 0.08);
        break;
      case 'lose':
        // Gentle, playful descending "aww, try again" motif (never harsh).
        scheduleNote(ctx, 392, 0, 0.18, 'triangle', 0.1);
        scheduleNote(ctx, 349, 0.16, 0.18, 'triangle', 0.1);
        scheduleNote(ctx, 311, 0.32, 0.22, 'triangle', 0.09);
        scheduleNote(ctx, 262, 0.5, 0.34, 'sine', 0.09);
        break;
      case 'win':
        scheduleNote(ctx, 523, 0, 0.14, 'triangle', 0.11);
        scheduleNote(ctx, 659, 0.11, 0.14, 'triangle', 0.11);
        scheduleNote(ctx, 784, 0.22, 0.14, 'triangle', 0.12);
        scheduleNote(ctx, 1046, 0.34, 0.36, 'sine', 0.13);
        break;
      case 'reward':
        scheduleNote(ctx, 659, 0, 0.12, 'sine', 0.11);
        scheduleNote(ctx, 880, 0.1, 0.12, 'sine', 0.12);
        scheduleNote(ctx, 1175, 0.2, 0.28, 'sine', 0.13);
        break;
    }
  } catch {
    // Ignore audio hardware failures gracefully.
  }
}

export function stopSpeech(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // Ignore speech synthesis errors.
  }
}

export function speak(text: string): void {
  if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (!text.trim()) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 0.9;
    utterance.pitch = 1.12;
    utterance.lang = voiceLang;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore speech synthesis errors.
  }
}

export function speakQuickNumber(num: number): void {
  if (!voiceEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(String(num));
    utterance.rate = 1.05;
    utterance.pitch = 1.15;
    utterance.lang = voiceLang;
    window.speechSynthesis.speak(utterance);
  } catch {
    // Ignore.
  }
}
