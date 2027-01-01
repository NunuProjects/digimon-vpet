/*
 * Digimon animation player.
 *
 *   const sprite = await DigimonAnimations.create(element, "agumon");
 *   sprite.play("eat");            // one-shot, then back to the current loop
 *   sprite.setLoop("hungry");      // change the resting loop
 *   sprite.setFacing("right");
 *   await sprite.setSpecies("greymon");
 *   sprite.onEvent = (event, animation) => { ... };   // "hit", "bite", "swap", ...
 *   sprite.destroy();
 *
 * Any element with data-digimon="agumon" is attached automatically.
 * Optional attributes: data-animation="walk", data-facing="right".
 */
(function () {
  const script = document.currentScript;
  const configuredBase = typeof window !== "undefined" && window.VPET_ASSET_BASE ? String(window.VPET_ASSET_BASE) : "";
  const BASE = configuredBase
    ? configuredBase.replace(/\/?$/, "/")
    : new URL(".", script ? script.src : location.href).href;
  const reducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let indexPromise = null;
  const manifests = new Map();
  const images = new Map();
  const players = new Set();
  const boundsCache = new Map();
  const speciesBounds = new Map();
  let measureCanvas = null;
  let measureCtx = null;
  let running = false;

  function unionBox(a, b) {
    if (!a) return b ? { x: b.x, y: b.y, w: b.w, h: b.h } : null;
    if (!b) return { x: a.x, y: a.y, w: a.w, h: a.h };
    const x = Math.min(a.x, b.x);
    const y = Math.min(a.y, b.y);
    const right = Math.max(a.x + a.w, b.x + b.w);
    const bottom = Math.max(a.y + a.h, b.y + b.h);
    return { x, y, w: right - x, h: bottom - y };
  }

  function measureImage(img, fw, fh, frames) {
    if (!measureCanvas) {
      measureCanvas = document.createElement("canvas");
      measureCtx = measureCanvas.getContext("2d", { willReadFrequently: true });
    }
    measureCanvas.width = fw;
    measureCanvas.height = fh;
    const frameBoxes = [];
    let union = null;
    for (let f = 0; f < frames; f += 1) {
      measureCtx.clearRect(0, 0, fw, fh);
      measureCtx.drawImage(img, f * fw, 0, fw, fh, 0, 0, fw, fh);
      const data = measureCtx.getImageData(0, 0, fw, fh).data;
      let minX = fw;
      let minY = fh;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < fh; y += 1) {
        for (let x = 0; x < fw; x += 1) {
          if (data[(y * fw + x) * 4 + 3] > 16) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      const box = maxX >= 0 ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } : null;
      frameBoxes.push(box);
      union = unionBox(union, box);
    }
    return { frames: frameBoxes, union };
  }

  function measureCanvasFrames(sourceFor, fw, fh, frames) {
    if (!measureCanvas) {
      measureCanvas = document.createElement("canvas");
      measureCtx = measureCanvas.getContext("2d", { willReadFrequently: true });
    }
    measureCanvas.width = fw;
    measureCanvas.height = fh;
    const frameBoxes = [];
    let union = null;
    for (let f = 0; f < frames; f += 1) {
      measureCtx.clearRect(0, 0, fw, fh);
      measureCtx.drawImage(sourceFor(f), 0, 0, fw, fh, 0, 0, fw, fh);
      const data = measureCtx.getImageData(0, 0, fw, fh).data;
      let minX = fw;
      let minY = fh;
      let maxX = -1;
      let maxY = -1;
      for (let y = 0; y < fh; y += 1) {
        for (let x = 0; x < fw; x += 1) {
          if (data[(y * fw + x) * 4 + 3] > 16) {
            if (x < minX) minX = x;
            if (y < minY) minY = y;
            if (x > maxX) maxX = x;
            if (y > maxY) maxY = y;
          }
        }
      }
      const box = maxX >= 0 ? { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } : null;
      frameBoxes.push(box);
      union = unionBox(union, box);
    }
    return { frames: frameBoxes, union };
  }

  async function boundsFor(manifest, name) {
    const anim = manifest && manifest.animations[name];
    if (!anim) return null;
    const src = manifest.runtime ? `${manifest.species}:${name}` : manifest.dir + anim.file;
    if (!boundsCache.has(src)) {
      if (manifest.runtime) {
        boundsCache.set(src, measureCanvasFrames((f) => manifest.runtime.frame(name, f), manifest.frameWidth, manifest.frameHeight, anim.frames));
      } else {
        const img = await loadImage(src);
        boundsCache.set(src, measureImage(img, manifest.frameWidth, manifest.frameHeight, anim.frames));
      }
    }
    return boundsCache.get(src);
  }

  function warmSpeciesBounds(manifest) {
    if (!manifest) return Promise.resolve(null);
    if (speciesBounds.has(manifest.species)) {
      const cached = speciesBounds.get(manifest.species);
      return cached && typeof cached.then === "function" ? cached : Promise.resolve(cached || null);
    }
    const pending = (async () => {
      let union = null;
      const area = manifest.frameWidth * manifest.frameHeight;
      for (const name of Object.keys(manifest.animations)) {
        const measured = await boundsFor(manifest, name);
        if (!measured || !measured.union) continue;
        const cover = (measured.union.w * measured.union.h) / area;
        if (cover > 0.86) continue;
        union = unionBox(union, measured.union);
      }
      speciesBounds.set(manifest.species, union);
      for (const player of players) {
        if (player.manifest === manifest) player.layout();
      }
      return union;
    })();
    speciesBounds.set(manifest.species, pending);
    pending.catch(() => speciesBounds.delete(manifest.species));
    return pending;
  }

  function orientBox(box, frameWidth, flipped) {
    if (!box) return null;
    if (!flipped) return box;
    return { x: frameWidth - box.x - box.w, y: box.y, w: box.w, h: box.h };
  }

  function getIndex() {
    if (!indexPromise) indexPromise = fetch(BASE + "index.json?v=63").then((r) => r.json());
    return indexPromise;
  }

  function normalize(id) {
    return String(id || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  async function resolve(id) {
    const index = await getIndex();
    let key = normalize(id);
    key = index.aliases[key] || key;
    if (index.species[key]) return key;
    const creature = window.VPET_DATA && window.VPET_DATA.CREATURES && window.VPET_DATA.CREATURES[String(id || "").toLowerCase()];
    if (creature && creature.animation) {
      let anim = normalize(creature.animation);
      anim = index.aliases[anim] || anim;
      if (index.species[anim]) return anim;
    }
    return null;
  }

  let runtimePromise = null;
  function loadRuntime() {
    if (!runtimePromise) {
      const script = new Promise((done, fail) => {
        const s = document.createElement("script");
        s.src = BASE + "runtime.js?v=63";
        s.onload = done;
        s.onerror = () => fail(new Error("Could not load runtime.js"));
        document.head.appendChild(s);
      });
      const motions = fetch(BASE + "motions.json?v=63").then((r) => r.json());
      runtimePromise = Promise.all([script, motions]).then(([, m]) => m);
    }
    return runtimePromise;
  }

  async function loadManifest(id) {
    const key = await resolve(id);
    if (!key) throw new Error(`No animations for "${id}"`);
    if (!manifests.has(key)) {
      const index = await getIndex();
      const entry = index.species[key];
      const dir = BASE + entry.path;
      if (entry.sprite) {
        manifests.set(key, Promise.all([loadRuntime(), loadImage(dir + entry.sprite)]).then(([motions, img]) => {
          const m = { ...window.DigimonRuntime.manifest(key, entry, motions), dir };
          m.runtime = window.DigimonRuntime.create(entry.rig, img, motions);
          return m;
        }));
      } else {
        manifests.set(key, fetch(dir + "animations.json").then((r) => r.json()).then((m) => ({ ...m, dir })));
      }
    }
    return manifests.get(key);
  }

  function loadImage(src) {
    if (!images.has(src)) {
      images.set(src, new Promise((resolveImg, reject) => {
        const img = new Image();
        img.onload = () => resolveImg(img);
        img.onerror = () => reject(new Error(`Could not load ${src}`));
        img.src = src;
      }));
    }
    return images.get(src);
  }

  function frame(now) {
    for (const p of players) {
      try {
        p.update(now);
      } catch (err) {
        console.warn(err);
      }
    }
    if (players.size) requestAnimationFrame(frame);
    else running = false;
  }

  class Sprite {
    constructor(container) {
      this.container = container;
      this.canvas = document.createElement("canvas");
      this.canvas.className = "digimon-sprite";
      Object.assign(this.canvas.style, {
        position: "absolute",
        left: "0px",
        top: "0px",
        width: "100%",
        height: "100%",
        objectFit: "contain",
        imageRendering: "pixelated",
        display: "block",
        pointerEvents: "none",
        zIndex: "1",
      });
      this.ctx = this.canvas.getContext("2d");
      container.appendChild(this.canvas);
      this.loopName = "idle";
      this.facing = "left";
      this.current = null;
      this.frameBox = null;
      this.animBox = null;
      this.onEvent = null;
      this.speed = 1;
      this.fidgets = true;
      this.personality = "curious";
      this.nextFidget = performance.now() + 3000 + Math.random() * 4000;
      this.resizeObserver = typeof ResizeObserver === "function" ? new ResizeObserver(() => this.layout()) : null;
      if (this.resizeObserver) this.resizeObserver.observe(container);
      players.add(this);
      if (!running) {
        running = true;
        requestAnimationFrame(frame);
      }
    }

    async setSpecies(id) {
      const m = await loadManifest(id);
      this.manifest = m;
      this.species = m.species;
      this.canvas.width = m.frameWidth;
      this.canvas.height = m.frameHeight;
      this.ctx.imageSmoothingEnabled = false;
      this.current = null;
      this.frameBox = null;
      this.animBox = null;
      if (m.runtime) m.runtime.personality = this.personality;
      warmSpeciesBounds(m);
      await this.start(this.loopName in m.animations ? this.loopName : "idle");
      return this;
    }

    setPersonality(id) {
      this.personality = id || "curious";
      if (this.manifest && this.manifest.runtime) this.manifest.runtime.personality = this.personality;
      if (this.current) this.draw(Math.max(0, this.current.frame));
    }

    has(name) {
      return Boolean(this.manifest && this.manifest.animations[name]);
    }

    preload(names) {
      const m = this.manifest;
      if (m.runtime) return loadImage(m.dir + m.sprite);
      return Promise.all((names || Object.keys(m.animations)).filter((n) => m.animations[n]).map((n) => loadImage(m.dir + m.animations[n].file)));
    }

    async start(name, opts = {}) {
      const m = this.manifest;
      const a = m && m.animations[name];
      if (!a) return false;
      const token = (this.token = (this.token || 0) + 1);
      const img = await loadImage(m.dir + a.file);
      if (token !== this.token || m !== this.manifest) return false;
      const measured = await boundsFor(m, name);
      if (token !== this.token || m !== this.manifest) return false;
      if (this.current && this.current.done) this.current.done(false);
      this.animBox = measured ? measured.union : null;
      this.frameBoxes = measured ? measured.frames : null;
      this.current = { name, a, img, time: 0, last: performance.now(), frame: -1, done: opts.done || null };
      this.draw(0);
      return true;
    }

    /** Play an animation. Resolves true when a one-shot finishes, false if interrupted. */
    play(name, opts = {}) {
      const a = this.manifest && this.manifest.animations[name];
      if (!a) return Promise.resolve(false);
      const cur = this.current;
      if (cur && !opts.force && !cur.a.loop && cur.a.priority > a.priority && !cur.finished) return Promise.resolve(false);
      if (a.loop) {
        this.loopName = name;
        if (cur && cur.name === name && !opts.restart) return Promise.resolve(true);
        return this.start(name);
      }
      return new Promise((resolvePlay) => {
        this.start(name, { done: resolvePlay }).then((ok) => { if (!ok) resolvePlay(false); });
      });
    }

    /** Change the resting loop. A one-shot in progress finishes first. */
    setLoop(name) {
      if (!this.has(name)) return;
      this.loopName = name;
      const cur = this.current;
      if (!cur || (cur.a.loop && cur.name !== name)) this.start(name);
    }

    setFacing(dir) {
      this.facing = dir === "right" ? "right" : "left";
      if (this.current) this.draw(Math.max(0, this.current.frame));
    }

    update(now) {
      const c = this.current;
      if (!c) return;
      const dt = Math.max(0, Math.min(250, now - c.last)) * this.speed;
      c.last = now;
      if (c.finished) return;
      c.time += dt;
      let f = Math.floor(c.time / c.a.frameMs);
      if (f < 0) f = 0;
      if (f >= c.a.frames) {
        if (c.a.loop) {
          f %= c.a.frames;
        } else {
          c.finished = true;
          this.emitUpTo(c, c.a.frames - 1);
          const done = c.done;
          c.done = null;
          if (done) done(true);
          if (!c.a.hold && this.current === c) this.start(this.loopName);
          return;
        }
      }
      if (f !== c.frame) {
        this.emitUpTo(c, f);
        this.draw(reducedMotion ? 0 : f);
        c.frame = f;
      }
      if (this.fidgets && !reducedMotion && c.name === "idle" && now > this.nextFidget) {
        const sleepy = this.personality === "sleepy";
        const eager = this.personality === "eager";
        this.nextFidget = now + (sleepy ? 8000 : eager ? 2500 : 4000) + Math.random() * (sleepy ? 8000 : 6000);
        const blinkChance = sleepy ? 0.85 : this.personality === "curious" ? 0.45 : 0.7;
        this.play(Math.random() < blinkChance ? "blink" : "idle_fidget");
      }
    }

    emitUpTo(c, f) {
      if (!this.onEvent) return;
      for (const [event, at] of Object.entries(c.a.events || {})) {
        const prev = c.frame;
        const crossed = f >= prev ? at > prev && at <= f : at > prev || at <= f;
        if (crossed) this.onEvent(event, c.name);
      }
    }

    draw(f) {
      const c = this.current;
      const m = this.manifest;
      const { ctx } = this;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, m.frameWidth, m.frameHeight);
      if (this.facing !== m.facing) ctx.setTransform(-1, 0, 0, 1, m.frameWidth, 0);
      if (m.runtime) ctx.drawImage(m.runtime.frame(c.name, f), 0, 0);
      else ctx.drawImage(c.img, f * m.frameWidth, 0, m.frameWidth, m.frameHeight, 0, 0, m.frameWidth, m.frameHeight);
      this.frameBox = this.frameBoxes && this.frameBoxes[f] ? this.frameBoxes[f] : this.animBox;
      this.layout();
    }

    layout() {
      const el = this.container;
      const m = this.manifest;
      if (!el || !m || !this.canvas) return;
      const cw = el.clientWidth;
      const ch = el.clientHeight;
      if (cw < 8 || ch < 8) return;
      const flipped = this.facing !== m.facing;
      const centered = el.dataset.fit === "center";
      const cachedBounds = speciesBounds.get(m.species);
      const speciesBox = cachedBounds && cachedBounds.w ? cachedBounds : null;
      const fitSource = centered ? (this.animBox || this.frameBox || speciesBox) : (unionBox(speciesBox, this.animBox) || this.frameBox);
      const fitBox = orientBox(fitSource, m.frameWidth, flipped);
      if (!fitBox || fitBox.w < 1 || fitBox.h < 1) return;
      const pad = centered ? 2 : 4;
      const availW = Math.max(8, cw - pad * 2);
      const availH = Math.max(8, ch - pad * 2);
      const scale = Math.min(availW / fitBox.w, availH / fitBox.h);
      const dispW = m.frameWidth * scale;
      const dispH = m.frameHeight * scale;
      const left = centered
        ? (cw - fitBox.w * scale) / 2 - fitBox.x * scale
        : (cw - fitBox.w * scale) / 2 - fitBox.x * scale;
      const top = centered
        ? (ch - fitBox.h * scale) / 2 - fitBox.y * scale
        : ch - pad - (fitBox.y + fitBox.h) * scale;
      Object.assign(this.canvas.style, {
        width: `${dispW}px`,
        height: `${dispH}px`,
        left: `${left}px`,
        top: `${top}px`,
        right: "auto",
        bottom: "auto",
        transform: "none",
      });
      this.layoutShadow(centered, left, top, scale, flipped);
    }

    layoutShadow(centered, left, top, scale, flipped) {
      const el = this.container;
      let shadow = el.querySelector(":scope > .sprite-shadow");
      if (centered) {
        if (shadow) shadow.hidden = true;
        return;
      }
      if (!shadow) {
        shadow = document.createElement("div");
        shadow.className = "sprite-shadow";
        shadow.setAttribute("aria-hidden", "true");
        el.insertBefore(shadow, el.firstChild);
      }
      shadow.hidden = false;
      const m = this.manifest;
      const foot = orientBox(this.frameBox || this.animBox, m.frameWidth, flipped);
      if (!foot) return;
      const footX = left + (foot.x + foot.w / 2) * scale;
      const footY = top + (foot.y + foot.h) * scale;
      const shadowW = Math.max(28, Math.min(el.clientWidth - 8, foot.w * scale * 0.78));
      shadow.style.width = `${shadowW}px`;
      shadow.style.height = `${Math.max(8, shadowW * 0.18)}px`;
      shadow.style.left = `${footX}px`;
      shadow.style.top = `${footY}px`;
    }

    destroy() {
      players.delete(this);
      if (this.resizeObserver) this.resizeObserver.disconnect();
      this.token = (this.token || 0) + 1;
      this.canvas.remove();
    }
  }

  async function create(container, species, opts = {}) {
    const s = new Sprite(container);
    if (opts.loop) s.loopName = opts.loop;
    if (opts.facing) s.facing = opts.facing;
    if (opts.personality) s.personality = opts.personality;
    try {
      await s.setSpecies(species);
    } catch (err) {
      s.destroy();
      throw err;
    }
    container.digimonSprite = s;
    return s;
  }

  function attachAll(root = document) {
    root.querySelectorAll("[data-digimon]").forEach((el) => {
      if (el.digimonSprite || el.dataset.digimonLoading) return;
      el.dataset.digimonLoading = "1";
      create(el, el.dataset.digimon, { loop: el.dataset.animation, facing: el.dataset.facing })
        .catch((err) => console.warn(err.message))
        .finally(() => delete el.dataset.digimonLoading);
    });
  }

  const observer = new MutationObserver((records) => {
    for (const r of records) {
      if (r.type === "attributes") {
        const el = r.target;
        const s = el.digimonSprite;
        if (!s) continue;
        if (r.attributeName === "data-digimon") s.setSpecies(el.dataset.digimon).catch(() => {});
        if (r.attributeName === "data-animation") s.play(el.dataset.animation);
        if (r.attributeName === "data-facing") s.setFacing(el.dataset.facing);
      } else if (r.addedNodes.length) {
        attachAll();
      }
    }
  });

  function init() {
    attachAll();
    observer.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ["data-digimon", "data-animation", "data-facing"] });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  window.addEventListener("resize", () => {
    for (const player of players) player.layout();
  });

  window.DigimonAnimations = {
    create,
    attachAll,
    layoutAll: () => { for (const player of players) player.layout(); },
    has: async (id) => Boolean(await resolve(id)),
    list: async () => Object.keys((await getIndex()).species),
    manifest: loadManifest,
  };
})();
