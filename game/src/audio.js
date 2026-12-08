// Tiny generated stadium sounds: whistle, kick thump and crowd swell. No audio files.
export class StadiumAudio {
  constructor() {
    this.context = null;
    this.muted = false;
  }
  unlock() {
    if (!this.context) {
      const AudioCtor = window.AudioContext || window.webkitAudioContext;
      if (AudioCtor) this.context = new AudioCtor();
    }
    this.context?.resume?.();
  }
  toggleMute() {
    this.muted = !this.muted;
    return this.muted;
  }
  tone(frequency, seconds, gainValue, type = "sine", slideTo = null) {
    if (!this.context || this.muted) return;
    const now = this.context.currentTime;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, now);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, now + seconds);
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + seconds);
    oscillator.connect(gain).connect(this.context.destination);
    oscillator.start(now);
    oscillator.stop(now + seconds);
  }
  kick(power = 0.5) { this.tone(95 + power * 55, 0.11, 0.10 + power * 0.08, "triangle", 48); }
  whistle(long = false) {
    this.tone(2350, long ? 0.65 : 0.22, 0.045, "square", 2250);
    if (long) setTimeout(() => this.tone(2350, 0.5, 0.04, "square", 2250), 260);
  }
  crowdGoal() {
    if (!this.context || this.muted) return;
    const seconds = 1.35;
    const buffer = this.context.createBuffer(1, this.context.sampleRate * seconds, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const swell = Math.sin((i / data.length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * swell * 0.16;
    }
    const source = this.context.createBufferSource();
    const filter = this.context.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.value = 850;
    source.buffer = buffer;
    source.connect(filter).connect(this.context.destination);
    source.start();
    this.tone(523, 0.5, 0.05, "triangle");
    setTimeout(() => this.tone(659, 0.6, 0.05, "triangle"), 130);
  }
}
