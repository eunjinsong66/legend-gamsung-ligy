import {EMOTION_MAP} from '../constants/emotions';
import type {EmotionId} from '../types/diary';

class AmbientSoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private intervalId: number | null = null;
  private isPlayingState = false;
  private currentEmotion: EmotionId = 'peaceful';
  private volume = 0.28;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = 0;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  private playWarmTone(freq: number, durationSec: number, gainPeak: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const subOsc = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const env = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq * 0.5, now);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(680, now);

    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(gainPeak, now + 0.9);
    env.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(filter);
    subOsc.connect(filter);
    filter.connect(env);
    env.connect(master);

    osc.start(now);
    subOsc.start(now);
    osc.stop(now + durationSec + 0.08);
    subOsc.stop(now + durationSec + 0.08);
  }

  private triggerChordNote(): void {
    const meta = EMOTION_MAP[this.currentEmotion];
    const freqs = meta.chordFrequencies;
    const primary = freqs[this.stepIndex % freqs.length];
    const harmony = freqs[(this.stepIndex + 2) % freqs.length];
    this.stepIndex += 1;

    this.playWarmTone(primary, meta.pulseSeconds, 0.22);
    window.setTimeout(() => {
      if (this.isPlayingState) {
        this.playWarmTone(harmony, meta.pulseSeconds * 0.85, 0.12);
      }
    }, 480);
  }

  public async start(emotion: EmotionId): Promise<boolean> {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return false;

    if (ctx.state === 'suspended') {
      await ctx.resume();
    }

    this.currentEmotion = emotion;
    this.isPlayingState = true;
    this.stepIndex = 0;

    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }

    const now = ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
    this.masterGain.gain.linearRampToValueAtTime(this.volume, now + 0.6);

    this.triggerChordNote();
    const intervalMs = Math.max(2200, Math.round((EMOTION_MAP[emotion].pulseSeconds * 1000) / 2.2));
    this.intervalId = window.setInterval(() => {
      if (this.isPlayingState) {
        this.triggerChordNote();
      }
    }, intervalMs);

    return true;
  }

  public stop(): void {
    this.isPlayingState = false;
    if (this.intervalId !== null) {
      window.clearInterval(this.intervalId);
      this.intervalId = null;
    }
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
      this.masterGain.gain.linearRampToValueAtTime(0.0001, now + 0.45);
    }
  }

  public switchEmotion(emotion: EmotionId): void {
    this.currentEmotion = emotion;
    if (this.isPlayingState) {
      void this.start(emotion);
    }
  }

  public setVolume(nextVolume: number): void {
    this.volume = Math.max(0.02, Math.min(0.8, nextVolume));
    if (this.ctx && this.masterGain && this.isPlayingState) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setValueAtTime(this.volume, now);
    }
  }

  public getVolume(): number {
    return this.volume;
  }

  public isPlaying(): boolean {
    return this.isPlayingState;
  }
}

export const ambientEngine = new AmbientSoundEngine();
