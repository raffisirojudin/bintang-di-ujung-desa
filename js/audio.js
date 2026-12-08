/* ============================================================
   AudioEngine — tiny WebAudio synth (no external audio files)
   A soft pentatonic loop + a handful of chiptune SFX.
   ============================================================ */
const AudioEngine = (() => {
  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let musicTimer = null;
  let nextTime = 0;
  let step = 0;
  let stepDur = 60 / 74 / 2;
  let musicPlaying = false;
  let muted = false;

  const BPM = 74;
  const bars = [
    { root: 48, chord: [60, 64, 67, 71], mel: [72, 76, 79, 76, 74, 79, 76, 72] },
    { root: 45, chord: [57, 60, 64, 67], mel: [69, 72, 76, 72, 71, 76, 72, 69] },
    { root: 41, chord: [53, 57, 60, 65], mel: [65, 69, 72, 69, 67, 72, 69, 65] },
    { root: 43, chord: [55, 59, 62, 67], mel: [67, 71, 74, 71, 69, 74, 71, 67] }
  ];

  const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.62;
    master.connect(ctx.destination);

    musicBus = ctx.createGain();
    musicBus.gain.value = 0.55;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2600;
    musicBus.connect(lp);
    lp.connect(master);

    sfxBus = ctx.createGain();
    sfxBus.gain.value = 0.9;
    sfxBus.connect(master);
  }

  function tone(freq, at, dur, type, gain, bus, attack = 0.015) {
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.linearRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(g);
    g.connect(bus || musicBus);
    osc.start(at);
    osc.stop(at + dur + 0.05);
  }

  function scheduleStep(s, at) {
    const bar = bars[Math.floor(s / 8) % bars.length];
    const pos = s % 8;
    const eighth = stepDur;

    // bass
    if (pos === 0 || pos === 4) {
      const b = pos === 0 ? bar.root : bar.root + 7;
      tone(midi(b), at, eighth * 2.1, 'triangle', 0.045, musicBus, 0.02);
    }

    // warm pad at the top of each bar
    if (pos === 0) {
      bar.chord.forEach((n, i) => {
        tone(midi(n), at, eighth * 8.2, 'sine', 0.016, musicBus, 0.5 + i * 0.04);
      });
      // airy upper sparkle
      tone(midi(bar.chord[2] + 12), at + eighth * 2, eighth * 4.6, 'sine', 0.008, musicBus, 0.6);
    }

    // melody: leave breathing room (rests)
    const playSteps = [0, 2, 3, 5, 6];
    if (playSteps.includes(pos)) {
      const n = bar.mel[pos];
      tone(midi(n), at, eighth * 1.6, 'triangle', 0.032, musicBus, 0.012);
    }
  }

  function scheduler() {
    if (!ctx || !musicPlaying) return;
    const ahead = 0.35;
    while (nextTime < ctx.currentTime + ahead) {
      scheduleStep(step, nextTime);
      step = (step + 1) % 32;
      nextTime += stepDur;
    }
  }

  function playMusic() {
    init();
    if (!ctx || musicPlaying) return;
    if (ctx.state === 'suspended') ctx.resume();
    musicPlaying = true;
    step = 0;
    nextTime = ctx.currentTime + 0.12;
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = setInterval(scheduler, 110);
  }

  function stopMusic() {
    musicPlaying = false;
    if (musicTimer) {
      clearInterval(musicTimer);
      musicTimer = null;
    }
  }

  function setMusicVolume(v) {
    if (!musicBus || !ctx) return;
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setTargetAtTime(v, ctx.currentTime, 0.15);
  }

  function duck(on) {
    setMusicVolume(on ? 0.18 : 0.55);
  }

  function toggleMute() {
    muted = !muted;
    if (ctx && master) {
      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setTargetAtTime(muted ? 0 : 0.62, ctx.currentTime, 0.08);
    }
    return muted;
  }

  function isMuted() {
    return muted;
  }

  function blip() {
    if (!ctx) return;
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.setValueAtTime(690, t);
    o.frequency.exponentialRampToValueAtTime(620, t + 0.03);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.018, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.045);
    o.connect(g);
    g.connect(sfxBus);
    o.start(t);
    o.stop(t + 0.06);
  }

  function pickup() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(880, t, 0.16, 'sine', 0.075, sfxBus, 0.005);
    tone(1174.66, t + 0.075, 0.22, 'sine', 0.065, sfxBus, 0.005);
    tone(1567.98, t + 0.15, 0.3, 'sine', 0.04, sfxBus, 0.01);
  }

  function success() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
      tone(f, t + i * 0.085, 0.32, 'triangle', 0.06, sfxBus, 0.008);
    });
    tone(1567.98, t + 0.35, 0.6, 'sine', 0.03, sfxBus, 0.03);
  }

  function deny() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(196, t, 0.12, 'square', 0.025, sfxBus, 0.005);
    tone(155, t + 0.09, 0.14, 'square', 0.02, sfxBus, 0.005);
  }

  function door() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(392, t, 0.18, 'triangle', 0.04, sfxBus, 0.01);
    tone(293.66, t + 0.08, 0.28, 'triangle', 0.035, sfxBus, 0.01);
  }

  function sparkle() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [1174.66, 1567.98, 2093.0].forEach((f, i) => {
      tone(f, t + i * 0.06, 0.24, 'sine', 0.05, sfxBus, 0.004);
    });
    tone(2637.02, t + 0.16, 0.4, 'sine', 0.026, sfxBus, 0.01);
  }

  function saveChime() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(523.25, t, 0.2, 'sine', 0.038, sfxBus, 0.01);
    tone(783.99, t + 0.09, 0.32, 'sine', 0.03, sfxBus, 0.01);
  }

  function coin() {
    if (!ctx) return;
    const t = ctx.currentTime;
    tone(1046.5, t, 0.08, 'square', 0.03, sfxBus, 0.003);
    tone(1567.98, t + 0.06, 0.16, 'square', 0.024, sfxBus, 0.003);
    tone(2093.0, t + 0.13, 0.2, 'sine', 0.02, sfxBus, 0.004);
  }

  function fanfare() {
    if (!ctx) return;
    const t = ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      tone(f, t + i * 0.07, 0.4, 'triangle', 0.055, sfxBus, 0.008);
    });
    tone(1567.98, t + 0.38, 0.7, 'sine', 0.035, sfxBus, 0.02);
  }

  return {
    init,
    playMusic,
    stopMusic,
    toggleMute,
    isMuted,
    duck,
    blip,
    pickup,
    success,
    deny,
    door,
    sparkle,
    saveChime,
    coin,
    fanfare
  };
})();
