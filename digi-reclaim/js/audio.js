(function (global) {
  // All sound is synthesized, so the game ships no audio files.
  const TRACKS = {
    file: { bpm: 104, root: 60, scale: [0, 2, 4, 7, 9], chords: [0, 5, 7, 0], wave: "triangle" },
    coast: { bpm: 88, root: 62, scale: [0, 2, 4, 7, 11], chords: [0, 9, 5, 7], wave: "sine" },
    server: { bpm: 124, root: 57, scale: [0, 3, 5, 7, 10], chords: [0, 8, 3, 10], wave: "square" },
    gear: { bpm: 112, root: 55, scale: [0, 2, 3, 7, 9], chords: [0, 5, 0, 10], wave: "sawtooth" },
    dark: { bpm: 80, root: 52, scale: [0, 1, 5, 7, 8], chords: [0, 1, 0, 8], wave: "triangle" },
    kernel: { bpm: 132, root: 58, scale: [0, 2, 6, 7, 11], chords: [0, 4, 9, 7], wave: "square" },
  };
  const SFX = {
    hit: [[220, 0, 0.06, "square", 0.025, 110]],
    crit: [[440, 0, 0.1, "square", 0.04, 120]],
    win: [[660, 0, 0.07, "triangle", 0.05], [990, 0.06, 0.1, "triangle", 0.05]],
    lose: [[330, 0, 0.18, "sawtooth", 0.04, 220], [220, 0.16, 0.3, "sawtooth", 0.04, 110]],
    special: [[200, 0, 0.35, "sawtooth", 0.05, 1200], [1200, 0.3, 0.2, "square", 0.04, 300]],
    buy: [[880, 0, 0.06, "square", 0.03], [1320, 0.05, 0.1, "square", 0.03]],
    click: [[600, 0, 0.03, "triangle", 0.04]],
    rare: [[784, 0, 0.1, "sine", 0.08], [988, 0.08, 0.1, "sine", 0.08], [1175, 0.16, 0.1, "sine", 0.08], [1568, 0.24, 0.3, "sine", 0.08]],
    boss: [[392, 0, 0.12, "square", 0.05], [523, 0.12, 0.12, "square", 0.05], [659, 0.24, 0.12, "square", 0.05], [784, 0.36, 0.45, "square", 0.05]],
    evolve: [[262, 0, 1.6, "sawtooth", 0.035, 1046], ...[523, 659, 784, 1046, 1319, 1568].map((f, i) => [f, 1.7 + i * 0.09, 0.5, "triangle", 0.07])],
    ko: [[300, 0, 0.25, "triangle", 0.06, 80]],
    boom: [[120, 0, 0.9, "sawtooth", 0.09, 30], [80, 0, 1.1, "square", 0.06, 25]],
    glitch: [[900, 0, 0.04, "square", 0.04], [300, 0.05, 0.04, "square", 0.04], [1400, 0.1, 0.03, "square", 0.04], [150, 0.15, 0.08, "sawtooth", 0.05]],
    heal: [[520, 0, 0.15, "sine", 0.05, 780]],
  };

  let ctx = null;
  let master = null;
  let musicBus = null;
  let sfxBus = null;
  let vols = [0.6, 0.8];
  let muted = true;
  let track = "file";
  let timer = null;
  let step = 0;
  let nextAt = 0;
  const last = {};

  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  function tone(freq, at, dur, type, vol, slide, bus = musicBus) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, at);
    if (slide) osc.frequency.exponentialRampToValueAtTime(slide, at + dur);
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(vol, at + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    osc.connect(gain).connect(bus);
    osc.start(at);
    osc.stop(at + dur + 0.02);
  }

  function schedule() {
    if (!ctx || muted || document.hidden) { if (ctx) nextAt = ctx.currentTime + 0.05; return; }
    const t = TRACKS[track] || TRACKS.file;
    const beat = 60 / t.bpm / 2;
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.3) {
      const bar = Math.floor(step / 8) % 4;
      const s = step % 8;
      const chord = t.root + t.chords[bar];
      if (s % 4 === 0) tone(hz(chord - 12), nextAt, beat * 3.5, "triangle", 0.07);
      if (s % 2 === 0) tone(hz(chord + [0, 7, 12, 7][s / 2]), nextAt, beat * 1.6, "sine", 0.025);
      const seed = (step * 7 + bar * 3 + Math.floor(step / 32) * 5) % 11;
      if (seed < 7) tone(hz(t.root + 12 + t.scale[(seed + bar) % t.scale.length]), nextAt, beat * 1.4, t.wave, t.wave === "square" || t.wave === "sawtooth" ? 0.012 : 0.035);
      nextAt += beat;
      step += 1;
    }
  }

  function unlock() {
    if (muted) return;
    if (!ctx) {
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.8;
      master.connect(ctx.destination);
      musicBus = ctx.createGain();
      sfxBus = ctx.createGain();
      musicBus.connect(master);
      sfxBus.connect(master);
      setVolume(vols[0], vols[1]);
      nextAt = ctx.currentTime + 0.05;
      timer = setInterval(schedule, 100);
    }
    if (ctx.state === "suspended") ctx.resume();
  }

  function setMuted(value) {
    muted = !!value;
    if (master) master.gain.value = muted ? 0 : 0.8;
    if (!muted) unlock();
  }

  function play(name) {
    if (muted || !ctx || !SFX[name] || document.hidden) return;
    const now = ctx.currentTime;
    if (now - (last[name] || 0) < 0.08) return;
    last[name] = now;
    SFX[name].forEach(([f, d, dur, type, vol, slide]) => tone(f, now + d, dur, type, vol, slide, sfxBus));
  }

  function setVolume(music, sfx) {
    vols = [music, sfx];
    if (musicBus) { musicBus.gain.value = music * 1.5; sfxBus.gain.value = sfx * 1.25; }
  }

  global.addEventListener("pointerdown", unlock);
  global.addEventListener("keydown", unlock);
  global.DigiAudio = { setMuted, setVolume, play, setTrack: (id) => { track = id; }, running: () => !!timer && !muted };
})(window);
