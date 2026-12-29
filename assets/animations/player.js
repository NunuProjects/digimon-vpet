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
  let running = false;

  function getIndex() {
    if (!indexPromise) indexPromise = fetch(BASE + "index.json").then((r) => r.json());
    return indexPromise;
  }

  function normalize(id) {
    return String(id || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  async function resolve(id) {
    const index = await getIndex();
    let key = normalize(id);
    key = index.aliases[key] || key;
    return index.species[key] ? key : null;
  }

  async function loadManifest(id) {
    const key = await resolve(id);
    if (!key) throw new Error(`No animations for "${id}"`);
    if (!manifests.has(key)) {
      const index = await getIndex();
      const dir = BASE + index.species[key].path;
      manifests.set(key, fetch(dir + "animations.json").then((r) => r.json()).then((m) => ({ ...m, dir })));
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
    for (const p of players) p.update(now);
    if (players.size) requestAnimationFrame(frame);
    else running = false;
  }

  class Sprite {
    constructor(container) {
      this.container = container;
      this.canvas = document.createElement("canvas");
      this.canvas.className = "digimon-sprite";
      Object.assign(this.canvas.style, { width: "100%", height: "100%", objectFit: "contain", imageRendering: "pixelated", display: "block" });
      this.ctx = this.canvas.getContext("2d");
      container.appendChild(this.canvas);
      this.loopName = "idle";
      this.facing = "left";
      this.current = null;
      this.onEvent = null;
      this.speed = 1;
      this.fidgets = true;
      this.nextFidget = performance.now() + 3000 + Math.random() * 4000;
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
      await this.start(this.loopName in m.animations ? this.loopName : "idle");
      return this;
    }

    has(name) {
      return Boolean(this.manifest && this.manifest.animations[name]);
    }

    preload(names) {
      const m = this.manifest;
      return Promise.all((names || Object.keys(m.animations)).filter((n) => m.animations[n]).map((n) => loadImage(m.dir + m.animations[n].file)));
    }

    async start(name, opts = {}) {
      const m = this.manifest;
      const a = m && m.animations[name];
      if (!a) return false;
      const token = (this.token = (this.token || 0) + 1);
      const img = await loadImage(m.dir + a.file);
      if (token !== this.token || m !== this.manifest) return false;
      if (this.current && this.current.done) this.current.done(false);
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
      const dt = Math.min(250, now - c.last) * this.speed;
      c.last = now;
      if (c.finished) return;
      c.time += dt;
      let f = Math.floor(c.time / c.a.frameMs);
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
        this.nextFidget = now + 4000 + Math.random() * 6000;
        this.play(Math.random() < 0.7 ? "blink" : "idle_fidget");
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
      ctx.drawImage(c.img, f * m.frameWidth, 0, m.frameWidth, m.frameHeight, 0, 0, m.frameWidth, m.frameHeight);
    }

    destroy() {
      players.delete(this);
      this.token = (this.token || 0) + 1;
      this.canvas.remove();
    }
  }

  async function create(container, species, opts = {}) {
    const s = new Sprite(container);
    if (opts.loop) s.loopName = opts.loop;
    if (opts.facing) s.facing = opts.facing;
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

  window.DigimonAnimations = {
    create,
    attachAll,
    has: async (id) => Boolean(await resolve(id)),
    list: async () => Object.keys((await getIndex()).species),
    manifest: loadManifest,
  };
})();
