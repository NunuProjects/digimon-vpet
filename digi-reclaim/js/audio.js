(function (global) {
  // All sound is synthesized, so the game ships no audio files.
  // Each track: tempo, key, mode, an 8-bar chord loop (scale degrees), and two composed
  // melodies in eighth notes. Numbers are scale steps, "-" holds, "." rests.
  const MODES = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10], dor: [0, 2, 3, 5, 7, 9, 10], phr: [0, 1, 3, 5, 7, 8, 10], lyd: [0, 2, 4, 6, 7, 9, 11], har: [0, 2, 3, 5, 7, 8, 11] };
  const TRACKS = {
    file: { bpm: 108, root: 60, mode: "maj", prog: [0, 4, 5, 3, 0, 4, 3, 4], wave: "triangle", drums: "k.h.s.h.k.k.s.h.", arp: [0, 2, 4, 2],
      a: "4 - 2 4 7 - 6 4|4 - - 1 2 - . .|2 - 4 5 7 - 9 7|5 - - - 3 - . .", b: "7 - 9 7 11 - 9 7|8 - 6 4 6 - - .|5 6 7 - 5 - 3 5|4 - - - - - . ." },
    coast: { bpm: 84, root: 62, mode: "lyd", prog: [0, 1, 5, 4, 0, 1, 3, 4], wave: "sine", drums: "k...h...k.h.h...", arp: [0, 4, 2, 7],
      a: "4 - - 6 7 - - -|8 - - 7 5 - - -|7 - - 5 4 - 2 -|4 - - - - - . .", b: "9 - - 8 7 - 4 -|5 - - 7 8 - - -|10 - 9 7 5 - 7 -|6 - - - - - . ." },
    server: { bpm: 128, root: 57, mode: "min", prog: [0, 5, 2, 6, 0, 5, 3, 4], wave: "square", drums: "k.h.s.hkk.h.s.hh", arp: [0, 2, 4, 7],
      a: "7 . 7 9 7 . 6 4|5 . 5 7 5 - 4 .|4 . 4 6 9 - 8 6|6 - - 8 6 - . .", b: "11 - 9 7 9 - 7 -|12 - 11 9 7 - - .|10 - 9 7 5 7 9 10|11 - - - 8 - 6 -" },
    gear: { bpm: 116, root: 55, mode: "dor", prog: [0, 3, 0, 6, 0, 3, 4, 4], wave: "sawtooth", drums: "k.kks.h.k.kks.hs", arp: [0, 0, 4, 2],
      a: "0 0 4 . 3 4 6 4|5 . 5 3 . 5 7 -|7 7 6 4 . 2 3 4|3 - 1 - - - . .", b: "7 - 7 9 11 - 9 -|10 - 9 7 5 - 7 -|8 8 . 8 6 . 4 .|6 - - - 4 - . ." },
    dark: { bpm: 76, root: 52, mode: "phr", prog: [0, 1, 0, 5, 0, 1, 6, 5], wave: "triangle", drums: "k.....k.s.......", arp: [0, 4, 7, 4],
      a: "7 - - - 8 - 7 -|5 - - - - - . .|4 - - 5 7 - 11 -|9 - - - - - . .", b: "11 - - 12 11 - 9 -|8 - - - 7 - 8 -|10 - - 8 6 - - -|5 - - - - - . ." },
    kernel: { bpm: 136, root: 58, mode: "lyd", prog: [0, 1, 4, 5, 3, 1, 4, 4], wave: "square", drums: "k.hks.h.k.hks.hh", arp: [0, 4, 7, 9],
      a: "7 9 11 10 11 - 9 -|8 10 12 - 10 - 8 -|11 - 8 6 8 - 11 -|9 - - - 7 - . .", b: "14 - 12 11 12 - 9 -|10 - 12 - 15 - - .|13 - 11 10 11 - 8 -|11 - - - - - . ." },
    iliad: { bpm: 96, root: 64, mode: "har", prog: [0, 3, 4, 0, 5, 3, 1, 4], wave: "triangle", drums: "k..h..k.s..h..h.", arp: [0, 2, 4, 2],
      a: "4 - 5 4 2 - 0 -|3 - 5 - 7 - - .|6 - 8 6 4 - 6 -|7 - - - - - . .", b: "9 - 8 7 9 - 11 -|10 - 9 7 5 - - .|8 - 7 5 8 - 7 -|6 - - - 4 - . ." },
    shambala: { bpm: 100, root: 62, mode: "dor", prog: [0, 6, 3, 0, 2, 6, 3, 4], wave: "sine", drums: "k..hk.h.s..hk.h.", arp: [0, 4, 7, 4],
      a: "7 . 9 10 11 - 10 9|10 - 8 - 6 - . .|5 7 9 - 10 - 9 7|7 - - - - - . .", b: "11 - 13 - 11 10 9 -|10 - - 8 10 - - .|12 - 10 9 10 - 7 -|8 - - - - - . ." },
    witchelny: { bpm: 90, root: 59, mode: "min", prog: [0, 3, 6, 2, 5, 3, 4, 4], wave: "sine", drums: "k...h.h.s...h...", arp: [0, 2, 4, 7],
      a: "7 - 9 - 11 - 10 9|10 - - 7 - - . .|8 - 10 - 13 - 12 10|9 - - - - - . .", b: "12 - 11 9 - - 7 -|10 - 9 7 - - . .|8 - 9 11 - 10 8 -|8 - - - - - . ." },
    boss: { bpm: 150, root: 52, mode: "har", prog: [0, 0, 5, 4, 0, 3, 5, 4], wave: "sawtooth", drums: "k.hks.hkk.hks.ss", arp: [0, 0, 7, 4], drive: true,
      a: "7 7 . 7 8 7 . 6|7 - - 4 7 - 9 -|9 9 . 9 10 9 . 7|8 - - 6 8 - 11 -", b: "14 - 13 14 11 - 9 -|10 - 9 10 12 - 10 -|12 11 12 14 - 12 9 -|13 - - - 11 - - -" },
    victory: { bpm: 140, root: 60, mode: "maj", prog: [0, 3, 4, 0], wave: "square", drums: "k.h.s.h.k.kks.s.", arp: [0, 2, 4, 7], once: true,
      a: "4 4 4 7 - - 6 7|9 - 7 - 5 - 7 9|11 - 10 - 8 - 10 -|14 - - - - - - -" },
  };
  const parse = (m) => (m ? m.split("|").map((bar) => bar.trim().split(/\s+/)) : []);
  Object.values(TRACKS).forEach((t) => { t.bars = [...parse(t.a), ...parse(t.b || t.a)]; });
  function deg(t, d) {
    const m = MODES[t.mode];
    return t.root + m[((d % 7) + 7) % 7] + 12 * Math.floor(d / 7);
  }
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
    splash: [[500, 0, 0.2, "sine", 0.06, 120], [900, 0.05, 0.1, "sine", 0.03, 400]],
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

  let noise = null;
  let resume = null;
  function hiss(at, dur, vol, freq) {
    if (!noise) {
      noise = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i += 1) d[i] = Math.random() * 2 - 1;
    }
    const src = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    src.buffer = noise;
    f.type = "highpass";
    f.frequency.value = freq;
    g.gain.setValueAtTime(vol, at);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    src.connect(f).connect(g).connect(musicBus);
    src.start(at);
    src.stop(at + dur);
  }
  function pad(freq, at, dur, vol) {
    [-6, 6].forEach((cents) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = "triangle";
      o.frequency.value = freq;
      o.detune.value = cents;
      g.gain.setValueAtTime(0.0001, at);
      g.gain.linearRampToValueAtTime(vol, at + dur * 0.3);
      g.gain.linearRampToValueAtTime(0.0001, at + dur);
      o.connect(g).connect(musicBus);
      o.start(at);
      o.stop(at + dur + 0.05);
    });
  }

  function schedule() {
    if (!ctx || muted || document.hidden || vols[0] <= 0) { if (ctx) nextAt = ctx.currentTime + 0.05; return; }
    if (nextAt < ctx.currentTime) nextAt = ctx.currentTime + 0.05;
    while (nextAt < ctx.currentTime + 0.3) {
      let t = TRACKS[track] || TRACKS.file;
      if (t.once && step >= t.bars.length * 16) { track = resume || "file"; resume = null; step = 0; t = TRACKS[track] || TRACKS.file; }
      const six = 60 / t.bpm / 4;
      const barN = Math.floor(step / 16);
      const s = step % 16;
      const loop = Math.floor(barN / 8);
      const c = t.prog[barN % t.prog.length];
      const at = nextAt;
      if (s === 0) [0, 2, 4].forEach((i) => pad(hz(deg(t, c + i)), at, six * 17, 0.012));
      const bass = hz(deg(t, c) - 24);
      if (t.drive ? s % 2 === 0 : s === 0 || s === 6 || s === 8 || (s === 14 && barN % 2)) tone(s === 14 ? bass * 1.5 : bass, at, six * (t.drive ? 1.8 : 5), "triangle", 0.08);
      if (s % 2 === 0) tone(hz(deg(t, c + t.arp[(s / 2) % 4]) + 12), at, six * 3, "sine", 0.016);
      const dr = t.drums[s];
      if (loop > 0 || barN >= 2 || t.drive || t.once) {
        if (dr === "k") tone(130, at, 0.16, "sine", 0.12, 42);
        if (dr === "s") hiss(at, 0.14, 0.035, 1400);
        if (dr === "h") hiss(at, 0.04, 0.018, 7000);
      }
      if (s % 2 === 0) {
        const bar = t.bars[barN % t.bars.length];
        const i = s / 2;
        const n = bar[i];
        // Every fourth pass rests the melody so long sessions stay easy on the ear.
        if (n !== "-" && n !== "." && n !== undefined && (t.drive || t.once || loop % 4 !== 3)) {
          let len = 1;
          while (bar[i + len] === "-") len += 1;
          const soft = t.wave === "square" || t.wave === "sawtooth";
          const f = hz(deg(t, Number(n)) + (t.root < 56 ? 12 : 0));
          tone(f, at, six * 2 * len * 1.1 + 0.08, t.wave, soft ? 0.014 : 0.045);
          if (loop % 2) tone(f * 2, at, six * 2 * len, "sine", 0.01);
        }
      }
      nextAt += six;
      step += 1;
    }
  }

  function setTrack(id) {
    if (!TRACKS[id]) id = "file";
    if (resume) { resume = id; return; }
    if (id !== track) { track = id; step = 0; }
  }
  function fanfare() {
    if (!ctx || muted) return;
    if (!resume) resume = track;
    track = "victory";
    step = 0;
    nextAt = ctx.currentTime + 0.05;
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
      const lp = ctx.createBiquadFilter();
      lp.type = "lowpass";
      lp.frequency.value = 5000;
      musicBus.connect(lp).connect(master);
      const echo = ctx.createDelay(1);
      const fb = ctx.createGain();
      echo.delayTime.value = 0.28;
      fb.gain.value = 0.22;
      musicBus.connect(echo).connect(fb).connect(echo);
      fb.connect(lp);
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
  global.DigiAudio = { setMuted, setVolume, play, setTrack, fanfare, running: () => !!timer && !muted };
})(window);
