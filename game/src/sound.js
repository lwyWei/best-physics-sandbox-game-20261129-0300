// sound.js — every sound is synthesized with WebAudio: no audio files, no network.
// One job: thocks, whooshes and chimes that match what the player sees.
export function createSound() {
  const sound = {
    ctx: null,
    muted: false,
    enabled: false,
  };
  sound.ensure = function ensure() {
    if (sound.ctx) {
      if (sound.ctx.state === 'suspended') sound.ctx.resume();
      return;
    }
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      sound.ctx = new AudioContext();
      sound.enabled = true;
    } catch {
      sound.enabled = false;
    }
  };
  function tone(freq, duration, type, gain, slideTo) {
    if (!sound.enabled || sound.muted || !sound.ctx) return;
    const now = sound.ctx.currentTime;
    const osc = sound.ctx.createOscillator();
    const amp = sound.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(amp);
    amp.connect(sound.ctx.destination);
    osc.start(now);
    osc.stop(now + duration);
  }
  function noiseBurst(duration, gain, filterFreq) {
    if (!sound.enabled || sound.muted || !sound.ctx) return;
    const now = sound.ctx.currentTime;
    const length = Math.floor(sound.ctx.sampleRate * duration);
    const buffer = sound.ctx.createBuffer(1, length, sound.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / length);
    const source = sound.ctx.createBufferSource();
    source.buffer = buffer;
    const filter = sound.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const amp = sound.ctx.createGain();
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.001, now + duration);
    source.connect(filter);
    filter.connect(amp);
    amp.connect(sound.ctx.destination);
    source.start(now);
  }
  // A wooden thock whose pitch falls with the body's size: small balls ping, planks thunk.
  sound.thock = function thock(strength, size = 40) {
    const pitch = Math.max(90, 320 - size * 3);
    tone(pitch, 0.09, 'triangle', Math.min(0.25, strength / 2400));
    noiseBurst(0.05, Math.min(0.15, strength / 4000), 900);
  };
  sound.whoosh = function whoosh() {
    noiseBurst(0.25, 0.2, 2400);
    tone(220, 0.22, 'sine', 0.08, 520);
  };
  sound.pop = function pop() {
    tone(520, 0.07, 'square', 0.08, 880);
  };
  sound.chime = function chime() {
    tone(880, 0.18, 'sine', 0.12);
    setTimeout(() => tone(1318, 0.24, 'sine', 0.1), 90);
  };
  sound.fanfare = function fanfare() {
    [523, 659, 784, 1046].forEach((freq, i) => {
      setTimeout(() => tone(freq, 0.22, 'triangle', 0.12), i * 110);
    });
  };
  sound.boom = function boom() {
    noiseBurst(0.5, 0.4, 500);
    tone(70, 0.5, 'sine', 0.35, 32);
  };
  return sound;
}
