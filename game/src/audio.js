// All sound is synthesized with WebAudio oscillators and filtered noise —
// no audio files, nothing fetched. The context is created on the first
// user gesture, as browsers require; until then every call is a no-op.

export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type, vol, slideTo, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, filterFreq, delay = 0) {
    if (!ctx) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = vol;
    src.connect(filter).connect(gain).connect(master);
    src.start(t0);
  }

  return {
    unlock: ensure,
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    muted: () => muted,
    castWhoosh() { noise(0.35, 0.16, 1800); tone(320, 0.3, 'sine', 0.05, 90); },
    plop() { tone(420, 0.16, 'sine', 0.18, 110); noise(0.12, 0.1, 900); },
    nibble() { tone(880, 0.07, 'triangle', 0.08); },
    bite() { tone(1175, 0.12, 'triangle', 0.16); tone(1568, 0.18, 'triangle', 0.14, null, 0.09); noise(0.2, 0.14, 1200); },
    reelTick() { tone(2100, 0.03, 'square', 0.025); },
    splash() { noise(0.3, 0.2, 700); },
    snap() { tone(1400, 0.2, 'sawtooth', 0.1, 200); noise(0.15, 0.12, 2500); },
    escape() { tone(520, 0.35, 'sine', 0.1, 240); },
    coin() { tone(1319, 0.09, 'square', 0.06); tone(1760, 0.16, 'square', 0.06, null, 0.07); },
    buy() { tone(784, 0.1, 'triangle', 0.12); tone(1047, 0.14, 'triangle', 0.12, null, 0.08); tone(1319, 0.2, 'triangle', 0.1, null, 0.16); },
    deny() { tone(196, 0.18, 'square', 0.07); },
    fanfare(rarity) {
      const base = [523, 587, 659, 784, 1047][Math.min(4, rarity)];
      [0, 4, 7, 12].forEach((semi, i) => {
        tone(base * 2 ** (semi / 12), 0.34, 'triangle', 0.13, null, i * 0.11);
      });
      if (rarity >= 3) tone(base * 2, 0.7, 'sine', 0.1, null, 0.45);
    },
    dayEnd() { [659, 587, 523, 392].forEach((f, i) => tone(f, 0.4, 'triangle', 0.11, null, i * 0.22)); },
    // A distant dawn bird, two falling notes; called sparingly by the loop.
    chirp() {
      const base = 2400 + Math.random() * 900;
      tone(base, 0.14, 'sine', 0.028, base * 0.78);
      tone(base * 1.12, 0.18, 'sine', 0.024, base * 0.84, 0.19);
    },
    lapWater() { noise(0.7, 0.035, 420); },
  };
}
