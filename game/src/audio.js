// All sound is synthesized with WebAudio — no audio files to ship. The
// context is created only after the player's first gesture (autoplay rules),
// and every call is guarded so a browser without audio just stays quiet.
export function createAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let musicTimer = null;
  let musicStep = 0;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = muted ? 0 : 0.4;
      master.connect(ctx.destination);
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
    if (!ctx || muted) return;
    try {
      const t0 = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      // A tone that cannot play is a tone skipped, never a crash.
    }
  }

  function noiseBurst(dur, vol = 0.25, cutoff = 900) {
    if (!ctx || muted) return;
    try {
      const t0 = ctx.currentTime;
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = cutoff;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(vol, t0);
      gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(t0);
    } catch {
      // See tone().
    }
  }

  // A quiet two-bar bass loop in A minor, stepped every 260 ms.
  const BASS_LINE = [110, 0, 130.8, 0, 98, 0, 130.8, 164.8, 110, 0, 130.8, 0, 146.8, 164.8, 196, 0];

  function startMusic() {
    if (musicTimer || !ctx) return;
    musicTimer = window.setInterval(() => {
      if (muted || !ctx) return;
      const freq = BASS_LINE[musicStep % BASS_LINE.length];
      musicStep += 1;
      if (freq) tone(freq, 0.24, 'triangle', 0.07);
      if (musicStep % 32 === 0) tone(220, 1.6, 'sine', 0.035);
    }, 260);
  }

  return {
    /** Call from the first click/keypress; resumes a suspended context. */
    unlock() {
      const c = ensure();
      if (c && c.state === 'suspended') c.resume().catch(() => {});
      if (c) startMusic();
    },
    setMuted(m) {
      muted = m;
      if (master) master.gain.value = m ? 0 : 0.4;
    },
    isMuted() {
      return muted;
    },
    catch(combo) {
      tone(520 + Math.min(combo, 14) * 42, 0.12, 'sine', 0.22, 780 + Math.min(combo, 14) * 42);
    },
    gold() {
      [880, 1174.7, 1568].forEach((f, i) => tone(f, 0.16, 'triangle', 0.18, null, i * 0.06));
    },
    hit() {
      noiseBurst(0.3, 0.3, 700);
      tone(160, 0.3, 'sawtooth', 0.2, 55);
    },
    shatter() {
      noiseBurst(0.16, 0.22, 2400);
      tone(1244, 0.1, 'square', 0.1, 622);
    },
    graze() {
      tone(1568, 0.07, 'sine', 0.1);
    },
    fever() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.14, 'triangle', 0.18, null, i * 0.07));
    },
    wave() {
      tone(392, 0.12, 'triangle', 0.16);
      tone(523, 0.16, 'triangle', 0.16, null, 0.1);
    },
    dash() {
      noiseBurst(0.18, 0.14, 3200);
    },
    over() {
      [392, 311, 233, 175].forEach((f, i) => tone(f, 0.32, 'triangle', 0.18, null, i * 0.16));
    },
  };
}
