/*
 * Runtime animator: builds every animation frame in the browser from one sprite.
 * Loaded on demand by player.js. Coordinates are in the 384x336 frame space.
 */
(function () {
  const FW = 384, FH = 336, OX = 64, OY = 56, AX = 192, AY = 310;
  const HOVER = new Set(["idle", "walk", "run", "battle_idle"]);
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const wave = (i, n) => Math.sin((2 * Math.PI * i) / n);
  const css = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;

  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }

  const noise = new Float32Array((FW / 4) * (FH / 4));
  let seed = 7;
  for (let i = 0; i < noise.length; i++) {
    seed = (seed * 16807) % 2147483647;
    noise[i] = seed / 2147483647;
  }

  let fxCanvas = null, fxCtx = null;

  function adapt(rig, src) {
    const p = { ...src };
    let parts = { ...(src.parts || {}) };
    const get = (k) => parts[k] || [0, 0, 0];
    const tail = get("tail"), al = get("armL"), lf = get("legF"), lb = get("legB");
    if (rig.parts.wingL || rig.parts.wingR) {
      const flap = tail[2] * 1.3 + (lf[2] - lb[2]) * 0.4;
      parts.wingL = [0, -Math.abs(flap) * 0.3, flap];
      parts.wingR = [0, -Math.abs(flap) * 0.3, -flap];
    }
    if (rig.body === "blob") {
      const head = get("head");
      const energy = head[1] + al[1] + lf[1];
      p.sy = (p.sy ?? 1) * (1 - energy * 0.006);
      p.sx = (p.sx ?? 1) * (1 + energy * 0.004);
      p.rot = (p.rot ?? 0) + head[2] * 0.6;
      const drive = Math.abs(tail[2]) > 0.05 ? tail[2] : head[2] * 3.5;
      const kept = {};
      if (rig.parts.tail) kept.tail = tail;
      for (const name of Object.keys(rig.parts || {})) {
        if (name === "tail") continue;
        if (name === "flame") kept[name] = [drive * 0.2, -Math.abs(drive) * 0.55, drive * 1.1];
        else if (name === "wingL") kept[name] = [0, -Math.abs(drive) * 0.3, drive * 1.6];
        else if (name === "wingR") kept[name] = [0, -Math.abs(drive) * 0.3, -drive * 1.6];
        else if (name === "drip") kept[name] = [drive * 0.25, Math.abs(drive) * 0.45, drive * 0.5];
        else if (name === "swayL") kept[name] = [0, 0, drive * 1.2];
        else if (name === "swayR") kept[name] = [0, 0, -drive * 1.2];
        else if (name === "sway") kept[name] = [drive * 0.2, 0, drive * 1.15];
        else kept[name] = parts[name] || [0, 0, drive * 0.7];
      }
      parts = kept;
    } else {
      const head = get("head");
      const drive = Math.abs(tail[2]) > 0.05 ? tail[2] : head[2] * 3.5;
      if (rig.parts.flame) parts.flame = [drive * 0.2, -Math.abs(drive) * 0.55, drive * 1.1];
      if (rig.parts.drip) parts.drip = [drive * 0.25, Math.abs(drive) * 0.45, drive * 0.5];
      if (rig.parts.swayL) parts.swayL = [0, 0, drive * 1.2];
      if (rig.parts.swayR) parts.swayR = [0, 0, -drive * 1.2];
      if (rig.parts.sway) parts.sway = [drive * 0.2, 0, drive * 1.15];
    }
    if (rig.body === "heavy") {
      for (const k in parts) parts[k] = parts[k].map((v) => v * 0.6);
    } else if (rig.body === "serpent") {
      parts.legF = [lf[0] + lf[2], lf[1], lf[2] * 1.5];
      parts.legB = [lb[0] + lb[2], lb[1], lb[2] * 1.5];
    }
    p.parts = parts;
    return p;
  }

  const BABY_PERSONALITY = {
    curious: { amp: 1, bounce: 1, look: 1.2 },
    gentle: { amp: 0.75, bounce: 0.8, look: 0.9 },
    eager: { amp: 1.2, bounce: 1.45, look: 1.1 },
    bold: { amp: 1.15, bounce: 1.25, look: 1 },
    picky: { amp: 0.95, bounce: 0.95, look: 1.15 },
    sleepy: { amp: 0.7, bounce: 0.55, look: 0.7 },
    steady: { amp: 0.9, bounce: 0.85, look: 0.9 },
    stubborn: { amp: 1.05, bounce: 1, look: 0.8 },
  };
  const BABY_MOOD = {
    idle: { amp: 1, flame: 1, wing: 1, drip: 1, sway: 1 },
    idle_fidget: { amp: 1.1, flame: 1.15, wing: 1.1, drip: 1, sway: 1.15 },
    hungry: { amp: 0.7, flame: 0.4, wing: 0.7, drip: 0.75, sway: 0.55 },
    sick: { amp: 0.5, flame: 0.45, wing: 0.45, drip: 0.5, sway: 0.45 },
    tired: { amp: 0.55, flame: 0.5, wing: 0.5, drip: 0.6, sway: 0.5 },
    sad: { amp: 0.65, flame: 0.55, wing: 0.6, drip: 0.8, sway: 0.55 },
    happy: { amp: 1.25, flame: 1.2, wing: 1.3, drip: 1.1, sway: 1.2 },
    sleep: { amp: 0.35, flame: 0.3, wing: 0.2, drip: 0.35, sway: 0.3 },
    angry: { amp: 1.2, flame: 1.25, wing: 1.15, drip: 1.05, sway: 1.1 },
    eat: { amp: 1, flame: 1.05, wing: 1, drip: 1, sway: 0.9 },
    refuse: { amp: 1, flame: 0.9, wing: 0.9, drip: 0.9, sway: 0.9 },
    petted: { amp: 1.15, flame: 1.1, wing: 1.15, drip: 1, sway: 1.1 },
    special: { amp: 1.2, flame: 1.7, wing: 1.55, drip: 1.4, sway: 1.2 },
    charge: { amp: 1.1, flame: 1.4, wing: 1.3, drip: 1.15, sway: 1.1 },
  };
  const BABY_HOVER = new Set(["idle", "walk", "run", "battle_idle", "idle_fidget"]);

  function babyWave(frame, period, phase) {
    return Math.sin(2 * Math.PI * (frame / period + (phase || 0)));
  }

  function addPart(parts, name, dx, dy) {
    const cur = parts[name] || [0, 0, 0];
    parts[name] = [cur[0] + dx, cur[1] + dy, cur[2]];
  }

  function strengthenActionPose(rig, pose, name, frame) {
    const p = { ...pose };
    const parts = { ...(pose.parts || {}) };
    const present = rig.parts || {};
    const hasLegs = present.legF || present.legB;
    if (name === "walk" || name === "run") {
      const step = name === "run" ? 8 : 6;
      const lift = name === "run" ? 6 : 4;
      const cycle = name === "run" ? frame % 6 : frame % 8;
      if (hasLegs) {
        if (cycle === 0 || cycle === 4) {
          const dir = cycle === 0 ? 1 : -1;
          if (present.legF) addPart(parts, "legF", -step * dir, 0);
          if (present.legB) addPart(parts, "legB", step * dir, 0);
          if (present.armL) addPart(parts, "armL", step * dir * 0.6, 0);
          if (present.armR) addPart(parts, "armR", -step * dir * 0.6, 0);
        } else if (cycle === 1 || cycle === 5 || (name === "run" && (cycle === 2 || cycle === 4))) {
          if (present.legF) addPart(parts, "legF", cycle < 3 ? -2 : 2, -lift);
          if (present.legB) addPart(parts, "legB", cycle < 3 ? 2 : -2, 0);
        } else if (cycle === 3 || cycle === 7) {
          if (present.legF) addPart(parts, "legF", 2, 0);
          if (present.legB) addPart(parts, "legB", -2, -lift);
        }
      } else {
        p.y = (p.y || 0) - (cycle % 2 ? lift : 0);
      }
    } else if (name === "attack" || name === "special") {
      if (frame <= 2) {
        if (present.armR) addPart(parts, "armR", 5, -3);
        if (present.armL) addPart(parts, "armL", 3, -2);
        if (present.head) addPart(parts, "head", 2, 0);
        p.x = (p.x || 0) + 4;
      } else if (frame <= 5) {
        if (present.armR) addPart(parts, "armR", -8, 2);
        if (present.armL) addPart(parts, "armL", -6, 1);
        if (present.head) addPart(parts, "head", -3, 1);
        if (present.legF) addPart(parts, "legF", -3, 0);
        p.x = (p.x || 0) - 6;
      }
    }
    p.parts = parts;
    return p;
  }

  function snapPixelPose(pose, scale) {
    const p = { ...pose };
    const k = scale || 1;
    let x = p.x || 0;
    let y = p.y || 0;
    let sx = p.sx ?? 1;
    let sy = p.sy ?? 1;
    let rot = p.rot || 0;
    if (Math.abs(sx - 1) < 0.08) sx = 1;
    if (Math.abs(sy - 1) < 0.08) {
      if (sy > 1.004) y -= k;
      else if (sy < 0.996) y += k;
      sy = 1;
    }
    if (Math.abs(rot) < 8) {
      x += Math.round(rot);
      rot = 0;
    }
    p.x = Math.round(x / k) * k;
    p.y = Math.round(y / k) * k;
    p.sx = sx;
    p.sy = sy;
    p.rot = rot;
    return p;
  }

  function partShift(def, move, scale) {
    const tx = clamp(move[0] || 0, -16, 16);
    const ty = clamp(move[1] || 0, -16, 16);
    const ang = clamp(move[2] || 0, -18, 18);
    const [, y0, , y1, px, py] = def;
    const reach = Math.max(8, Math.abs((y1 || py) - py), Math.abs(py - (y0 || py)), Math.abs((def[2] || px) - px));
    const a = (ang * Math.PI) / 180;
    const k = scale || 1;
    const sx = clamp(Math.round((tx + Math.sin(a) * reach * 0.7) / k) * k, -16, 16);
    const sy = clamp(Math.round((ty + (1 - Math.cos(a)) * Math.sign(ang || 1) * 2) / k) * k, -16, 16);
    return [sx, sy];
  }

  function babyMotion(rig, pose, anim, frame, personality) {
    if (rig.stage !== "baby" && rig.stage !== "baby2" && rig.stage !== "rookie" && rig.stage !== "champion" && rig.stage !== "ultimate" && rig.stage !== "mega" && rig.stage !== "armor" && rig.stage !== "hybrid" && rig.stage !== "unknown") return pose;
    const p = { ...pose };
    const parts = { ...(pose.parts || {}) };
    const present = rig.parts || {};
    const trait = BABY_PERSONALITY[personality] || BABY_PERSONALITY.curious;
    const mood = BABY_MOOD[anim] || BABY_MOOD.idle;
    const amp = trait.amp * mood.amp;
    if (present.flame) {
      const flicker = babyWave(frame, 3, 0.1);
      parts.flame = [flicker * 1.4 * amp * mood.flame, -Math.abs(flicker) * 3.2 * amp * mood.flame, flicker * 7.5 * amp * mood.flame];
    }
    if (present.wingL || present.wingR) {
      const flap = babyWave(frame, 4, 0.05);
      const fold = anim === "sleep" ? 0.15 : 1;
      const spread = anim === "special" || anim === "charge" || anim === "happy" ? 1.35 : 1;
      parts.wingL = [0, -Math.abs(flap) * 2.2 * amp * mood.wing * fold, flap * 10 * amp * mood.wing * fold * spread];
      parts.wingR = [0, -Math.abs(flap) * 2.2 * amp * mood.wing * fold, -flap * 10 * amp * mood.wing * fold * spread];
      if (BABY_HOVER.has(anim)) p.y = (p.y || 0) - 8 - Math.round(3 * Math.abs(flap));
    }
    if (present.drip) {
      const fall = babyWave(frame, 6, 0.28);
      parts.drip = [fall * 1.6 * amp * mood.drip, Math.abs(fall) * 3.4 * amp * mood.drip, fall * 3.2 * amp * mood.drip];
      p.y = (p.y || 0) + Math.round(Math.abs(fall) * 1.5 * mood.drip);
    }
    if (present.sway) {
      const lean = babyWave(frame, 10, 0.12);
      parts.sway = [lean * 1.5 * amp * mood.sway, 0, lean * 8 * amp * mood.sway];
      p.rot = (p.rot || 0) + lean * 1.4 * mood.sway;
    }
    if (present.swayL) parts.swayL = [0, 0, babyWave(frame, 8, 0.18) * 8 * amp * mood.sway];
    if (present.swayR) parts.swayR = [0, 0, -babyWave(frame, 8, 0.32) * 8 * amp * mood.sway];
    if (present.tail && anim !== "sleep") parts.tail = [0, 0, babyWave(frame, 7, 0.22) * 7 * amp];
    p.y = (p.y || 0) - Math.round(2.4 * babyWave(frame, 8) * trait.bounce * mood.amp);
    if (personality === "bold" && (anim === "idle" || anim === "angry" || anim === "battle_idle")) {
      p.sy = (p.sy ?? 1) * (frame % 2 ? 0.98 : 1);
    }
    const head = [...(parts.head || [0, 0, 0])];
    const look = trait.look;
    if (anim === "eat") {
      head[0] -= 4 * look;
      if (personality === "picky" && frame < 3) head[1] += 2;
    } else if (anim === "refuse") {
      head[0] += (personality === "stubborn" ? 6 : 4) * look;
    } else if (anim === "hungry") {
      head[0] -= 3 * look;
    } else if (anim === "petted") {
      head[0] -= 2 * look;
      head[2] += 3;
    } else if (anim === "idle_fidget" && personality === "curious") {
      head[2] += 4 * babyWave(frame, 10);
    }
    parts.head = head;
    p.parts = parts;
    return p;
  }

  function eyeVariant(base, eyes, kind) {
    const c = canvas(256, 256);
    const g = c.getContext("2d");
    g.drawImage(base, 0, 0);
    const line = (pts, col, w) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      g.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) g.lineTo(pts[i], pts[i + 1]);
      g.stroke();
    };
    for (const e of eyes) {
      const [x0, y0, x1, y1] = e;
      const lid = css(e.slice(4, 7)), col = css(e.slice(7, 10));
      const my = (y0 + y1) / 2, mx = (x0 + x1) / 2;
      const lw = Math.max(2, Math.floor((y1 - y0) / 8));
      g.save();
      if (kind === "half") {
        g.beginPath();
        g.rect(0, 0, 256, my);
        g.clip();
      }
      g.fillStyle = lid;
      g.beginPath();
      g.ellipse(mx, my, (x1 - x0) / 2, (y1 - y0) / 2, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
      const h = Math.max(3, Math.floor((y1 - y0) / 4));
      if (kind === "half") line([x0, my, x1, my], col, lw);
      if (kind === "closed") line([x0 + 2, my, x1 - 2, my], col, lw);
      if (kind === "happy") line([x0 + 2, my + h / 2, mx, my - h, x1 - 2, my + h / 2], col, lw);
      if (kind === "ko") {
        line([x0 + 2, y0 + 2, x1 - 2, y1 - 2], col, lw);
        line([x1 - 2, y0 + 2, x0 + 2, y1 - 2], col, lw);
      }
    }
    const d = new Uint32Array(g.getImageData(0, 0, 256, 256).data.buffer);
    const o = new Uint32Array(base.getContext("2d").getImageData(0, 0, 256, 256).data.buffer);
    for (let i = 0; i < d.length; i++) d[i] = o[i] ? d[i] | 0xff000000 : 0;
    return d;
  }

  class Rig {
    constructor(rig, img, motions) {
      this.rig = rig;
      this.motions = motions;
      this.personality = "curious";
      this.k = rig.scale;
      this.w = FW / this.k;
      this.h = FH / this.k;
      const base = canvas(256, 256);
      const g = base.getContext("2d", { willReadFrequently: true });
      g.imageSmoothingEnabled = false;
      g.drawImage(img, 0, 0, 256, 256);
      const open = new Uint32Array(g.getImageData(0, 0, 256, 256).data.buffer);
      this.variants = { open };
      for (const kind of ["half", "closed", "happy", "ko"]) {
        // Built on first use; most fights never need them.
        Object.defineProperty(this.variants, kind, { configurable: true, get: () => {
          const v = rig.eyes.length ? eyeVariant(base, rig.eyes, kind) : open;
          Object.defineProperty(this.variants, kind, { value: v });
          return v;
        } });
      }
      this.points = [];
      let x0 = 256, y0 = 256, x1 = 0, y1 = 0;
      for (let y = 0; y < 256; y += 4) {
        for (let x = 0; x < 256; x += 4) {
          if (!open[y * 256 + x]) continue;
          this.points.push(x + OX, y + OY + rig.drop);
          x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
        }
      }
      this.box = [x0 - 24, y0 - 24, x1 + 28, y1 + 28];
      this.body = { x: (x0 + OX) / this.k, y: (y0 + OY + rig.drop) / this.k, w: (x1 - x0 + 4) / this.k, h: (y1 - y0 + 4) / this.k };
      const pt = (v) => [OX + v[0], OY + v[1] + rig.drop];
      const head = pt(rig.head), hand = pt(rig.hand);
      this.anchors = [
        pt([Math.max(rig.mouth[0], 70), Math.min(rig.mouth[1], 220 - rig.drop)]),
        [clamp(head[0], 110, FW - 170), Math.max(head[1], 40)],
        pt(rig.eye),
        [Math.max(hand[0], 110), hand[1]],
        ...rig.spots.map(pt),
      ];
      this.cache = new Map();
      this.owner = this.buildOwner();
    }

    buildOwner() {
      const names = Object.keys(this.rig.parts || {});
      const owner = new Int16Array(256 * 256);
      owner.fill(-1);
      const areas = names.map((name) => {
        const [x0, y0, x1, y1] = this.rig.parts[name];
        return Math.max(1, (x1 - x0) * (y1 - y0));
      });
      const order = names.map((_, i) => i).sort((a, b) => areas[a] - areas[b]);
      for (const i of order) {
        const def = this.rig.parts[names[i]];
        const [x0, y0, x1, y1] = def;
        for (let y = Math.max(0, Math.ceil(y0)); y < Math.min(256, y1); y++) {
          for (let x = Math.max(0, Math.ceil(x0)); x < Math.min(256, x1); x++) {
            const at = y * 256 + x;
            if (owner[at] < 0 && this.partMovesPixel(names[i], def, x, y)) owner[at] = i;
          }
        }
      }
      this.partNames = names;
      return owner;
    }

    overlapsLimb(x, y, hipOnly) {
      for (const limb of ["legF", "legB"]) {
        const def = this.rig.parts[limb];
        if (!def) continue;
        const [x0, y0, x1, y1, px, py] = def;
        if (x < x0 || x >= x1 || y < y0 || y >= y1) continue;
        if (!hipOnly || y < y0 + (y1 - y0) * 0.42) return true;
        if (Math.hypot(x - px, y - py) < 40) return true;
      }
      return false;
    }

    closerToArmThanLeg(name, x, y) {
      const arm = this.rig.parts[name];
      if (!arm) return false;
      const armD = Math.hypot(x - arm[4], y - arm[5]);
      for (const limb of ["legF", "legB"]) {
        const def = this.rig.parts[limb];
        if (!def) continue;
        if (Math.hypot(x - def[4], y - def[5]) <= armD) return false;
      }
      return true;
    }

    partMovesPixel(name, def, x, y) {
      const [x0, y0, x1, y1, px, py, blur] = def;
      const joint = Math.max(10, (blur || 4) * 2);
      if (Math.hypot(x - px, y - py) < joint) return false;
      if (name === "legF" || name === "legB") return y >= y0 + (y1 - y0) * 0.42;
      if (name === "armL" || name === "armR") {
        if (this.overlapsLimb(x, y, true)) return false;
        if (this.overlapsLimb(x, y) && !this.closerToArmThanLeg(name, x, y)) return false;
        return Math.hypot(x - px, y - py) >= 14;
      }
      if (name === "head" || name === "jaw") return Math.hypot(x - px, y - py) >= joint;
      if (name === "tail" || name === "wingL" || name === "wingR" || name === "sway" || name === "swayL" || name === "swayR") {
        if (this.overlapsLimb(x, y)) return false;
        return Math.hypot(x - px, y - py) >= 16;
      }
      return true;
    }

    color(c) {
      return c && c[0] === "s" ? css(this.rig.special[+c[1]]) : c;
    }

    frame(name, i) {
      const motion = this.motions[name];
      if (!motion || !motion.data || !motion.data[i]) i = 0;
      const key = name + i + ":" + this.personality;
      let c = this.cache.get(key);
      if (!c) {
        c = this.render(name, i);
        if (this.cache.size >= 160) this.cache.delete(this.cache.keys().next().value);
        this.cache.set(key, c);
      }
      return c;
    }

    pose(name, i) {
      const m = this.motions[name];
      if (!m || !m.data || !m.data[i]) i = 0;
      let p = m.data[i].p;
      if (name === "blink" && !this.rig.eyes.length) p = { parts: { head: [0, i === 1 ? 2 : 1, 0] } };
      if ((this.rig.body === "flyer" || this.rig.body === "insect") && HOVER.has(name)) {
        p = { ...p, y: (p.y || 0) - 8 - Math.round(4 * wave(i, m.frames)) };
      }
      const q = snapPixelPose(strengthenActionPose(this.rig, babyMotion(this.rig, adapt(this.rig, p), name, i, this.personality), name, i), this.k);
      if (name === "sleep") {
        q.sx = 1;
        q.sy = 1;
      }
      if (name === "ko") {
        const [px, py] = q.pivot;
        const a = (q.rot * Math.PI) / 180, ca = Math.cos(a), sa = Math.sin(a);
        let minX = 1e9, maxX = -1e9, maxY = -1e9;
        for (let j = 0; j < this.points.length; j += 2) {
          const rx = (this.points[j] - px) * q.sx, ry = (this.points[j + 1] - py) * q.sy;
          const fx = px + rx * ca - ry * sa + q.x, fy = py + rx * sa + ry * ca + q.y;
          minX = Math.min(minX, fx); maxX = Math.max(maxX, fx); maxY = Math.max(maxY, fy);
        }
        q.y -= Math.floor(Math.max(0, maxY - (FH - 12)));
        q.x += Math.floor(Math.max(0, 12 - minX)) - Math.floor(Math.max(0, maxX - (FW - 12)));
      }
      return q;
    }

    poseSolidParts(src, parts) {
      const names = this.partNames || [];
      const owner = this.owner;
      const out = new Uint32Array(src);
      const order = names.map((name, i) => i).sort((a, b) => {
        const rank = (n) => {
          if (n === "tail" || n === "wingL" || n === "wingR" || n === "flame" || n === "drip" || n === "sway" || n === "swayL" || n === "swayR") return 0;
          if (n === "legB" || n === "legF") return 1;
          if (n === "armL" || n === "armR") return 2;
          if (n === "jaw") return 3;
          if (n === "head") return 4;
          return 2;
        };
        return rank(names[a]) - rank(names[b]);
      });
      for (const idx of order) {
        const name = names[idx];
        const move = parts[name];
        if (!move) continue;
        const [sx, sy] = partShift(this.rig.parts[name], move, this.k);
        if (!sx && !sy) continue;
        const taken = [];
        for (let o = 0; o < out.length; o++) {
          if (owner[o] !== idx || !src[o]) continue;
          taken.push(o);
          out[o] = 0;
        }
        for (const o of taken) {
          const x = o % 256, y = (o / 256) | 0;
          const nx = x + sx, ny = y + sy;
          if (nx < 0 || ny < 0 || nx > 255 || ny > 255) continue;
          out[ny * 256 + nx] = src[o];
        }
        this.fillSolidGaps(out, src, owner, idx, taken, sx, sy);
      }
      this.closeSolidSeams(out);
      this.fillInteriorHoles(out, src);
      return out;
    }

    fillInteriorHoles(out, src) {
      const reach = 14;
      const look = (x, y, dx, dy) => {
        for (let i = 1; i <= reach; i++) {
          const nx = x + dx * i, ny = y + dy * i;
          if (nx < 0 || ny < 0 || nx > 255 || ny > 255) return 0;
          const v = out[ny * 256 + nx];
          if (v) return v;
        }
        return 0;
      };
      for (let pass = 0; pass < 4; pass++) {
        const fill = [];
        for (let y = 1; y < 255; y++) {
          for (let x = 1; x < 255; x++) {
            const o = y * 256 + x;
            if (out[o] || !src[o]) continue;
            const left = look(x, y, -1, 0), right = look(x, y, 1, 0);
            const up = look(x, y, 0, -1), down = look(x, y, 0, 1);
            if (left && right) fill.push([o, left]);
            else if (up && down) fill.push([o, up]);
          }
        }
        for (const [o, v] of fill) out[o] = v;
      }
    }

    fillSolidGaps(out, src, owner, idx, taken, sx, sy) {
      const radius = Math.max(2, Math.abs(sx) + Math.abs(sy) + 2);
      for (const o of taken) {
        if (out[o]) continue;
        const x = o % 256, y = (o / 256) | 0;
        let best = 0, bestD = 1e9;
        for (let dy = -radius; dy <= radius; dy++) {
          for (let dx = -radius; dx <= radius; dx++) {
            const nx = x + dx, ny = y + dy;
            if (nx < 0 || ny < 0 || nx > 255 || ny > 255) continue;
            const n = ny * 256 + nx;
            if (!out[n] || owner[n] === idx) continue;
            const d = dx * dx + dy * dy;
            if (d < bestD) {
              bestD = d;
              best = out[n];
            }
          }
        }
        if (best) out[o] = best;
      }
    }

    closeSolidSeams(out) {
      for (let pass = 0; pass < 3; pass++) {
        const fill = [];
        for (let y = 1; y < 255; y++) {
          for (let x = 1; x < 255; x++) {
            const o = y * 256 + x;
            if (out[o]) continue;
            const left = out[o - 1], right = out[o + 1], up = out[o - 256], down = out[o + 256];
            if (left && right) fill.push([o, left]);
            else if (up && down) fill.push([o, up]);
          }
        }
        for (const [o, v] of fill) out[o] = v;
      }
    }

    fillOutputHoles(px32) {
      for (let pass = 0; pass < 2; pass++) {
        const fill = [];
        for (let y = 1; y < this.h - 1; y++) {
          for (let x = 1; x < this.w - 1; x++) {
            const o = y * this.w + x;
            if (px32[o]) continue;
            const left = px32[o - 1], right = px32[o + 1], up = px32[o - this.w], down = px32[o + this.w];
            if (left && right) fill.push([o, left]);
            else if (up && down) fill.push([o, up]);
          }
        }
        for (const [o, v] of fill) px32[o] = v;
      }
    }

    render(name, i) {
      const motion = this.motions[name];
      if (!motion || !motion.data || !motion.data[i]) i = 0;
      const data = this.motions[name].data[i];
      const p = this.pose(name, i);
      const out = canvas(this.w, this.h);
      const g = out.getContext("2d");
      const img = g.createImageData(this.w, this.h);
      const px32 = new Uint32Array(img.data.buffer);
      const k = this.k;
      if (!p.hidden) {
        const src = name === "sleep"
          ? this.variants[p.eyes || "open"]
          : this.poseSolidParts(this.variants[p.eyes || "open"], p.parts || {});
        const gx = p.x || 0, gy = p.y || 0, sx = p.sx ?? 1, sy = p.sy ?? 1;
        const rot = ((p.rot || 0) * Math.PI) / 180, ca = Math.cos(rot), sa = Math.sin(rot);
        const [pvx, pvy] = p.pivot || [AX, AY];
        const drop = OY + this.rig.drop;
        let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
        const b = this.box;
        for (const [bx, by] of [[b[0], b[1]], [b[2], b[1]], [b[0], b[3]], [b[2], b[3]]]) {
          let ux = bx + OX;
          if (p.flip) ux = 2 * AX - ux;
          const rx = (ux - pvx) * sx, ry = (by + drop - pvy) * sy;
          const fx = pvx + rx * ca - ry * sa + gx, fy = pvy + rx * sa + ry * ca + gy;
          minX = Math.min(minX, fx); maxX = Math.max(maxX, fx); minY = Math.min(minY, fy); maxY = Math.max(maxY, fy);
        }
        const X0 = clamp(Math.floor(minX / k), 0, this.w), X1 = clamp(Math.ceil(maxX / k), 0, this.w);
        const Y0 = clamp(Math.floor(minY / k), 0, this.h), Y1 = clamp(Math.ceil(maxY / k), 0, this.h);
        let tr = 0, tg = 0, tb = 0, ta = 0;
        if (p.tint) {
          const col = typeof p.tint[0] === "string" ? this.rig.special[+p.tint[0][1]] : p.tint[0];
          [tr, tg, tb] = col;
          ta = p.tint[1];
        }
        const fade = p.dissolve || 0;
        for (let Y = Y0; Y < Y1; Y++) {
          const cy = Y * k, qy = cy - gy - pvy;
          for (let X = X0; X < X1; X++) {
            const cx = X * k, qx = cx - gx - pvx;
            let ux = (qx * ca + qy * sa) / sx + pvx;
            const uy = (-qx * sa + qy * ca) / sy + pvy;
            if (p.flip) ux = 2 * AX - ux;
            const bx = ux - OX, by = uy - drop;
            const ix = Math.round(bx);
            const iy = Math.round(by);
            if (ix < 0 || iy < 0 || ix > 255 || iy > 255) continue;
            let v = src[iy * 256 + ix];
            if (!v) continue;
            if (ta) {
              const r = (v & 255) * (1 - ta) + tr * ta;
              const gg = ((v >>> 8) & 255) * (1 - ta) + tg * ta;
              const bb = ((v >>> 16) & 255) * (1 - ta) + tb * ta;
              v = 0xff000000 | (bb << 16) | (gg << 8) | r;
            }
            if (fade > 0) {
              const nz = noise[(cy >> 2) * (FW / 4) + (cx >> 2)];
              if (nz < fade) continue;
              if (nz < fade + 0.08) v = 0xffffe678;
            }
            px32[Y * this.w + X] = v;
          }
        }
        if (sx !== 1 || sy !== 1) this.fillOutputHoles(px32);
      }
      if (data.f) this.effects(data.f, px32);
      g.putImageData(img, 0, 0);
      return out;
    }

    effects(ops, px32) {
      if (!fxCanvas) {
        fxCanvas = canvas(FW, FH);
        fxCtx = fxCanvas.getContext("2d", { willReadFrequently: true });
      }
      const g = fxCtx;
      g.clearRect(0, 0, FW, FH);
      g.lineJoin = "round";
      for (const [kind, anchor, xy0, fill0, outline0, width] of ops) {
        const fill = this.color(fill0), outline = this.color(outline0);
        let xy = xy0;
        if (anchor >= 0) {
          const [ax, ay] = this.anchors[anchor];
          xy = xy0.slice();
          const n = kind === "a" || kind === "s" ? 4 : xy.length;
          for (let q = 0; q < n; q++) xy[q] += q % 2 ? ay : ax;
        }
        g.beginPath();
        if (kind === "l") {
          g.moveTo(xy[0], xy[1]);
          for (let q = 2; q < xy.length; q += 2) g.lineTo(xy[q], xy[q + 1]);
          g.strokeStyle = fill;
          g.lineWidth = width;
          g.stroke();
          continue;
        }
        if (kind === "r") g.rect(xy[0], xy[1], xy[2] - xy[0] + 1, xy[3] - xy[1] + 1);
        else if (kind === "p") {
          g.moveTo(xy[0], xy[1]);
          for (let q = 2; q < xy.length; q += 2) g.lineTo(xy[q], xy[q + 1]);
          g.closePath();
        } else {
          const cx = (xy[0] + xy[2]) / 2, cy = (xy[1] + xy[3]) / 2;
          const rx = Math.max(0.5, (xy[2] - xy[0]) / 2), ry = Math.max(0.5, (xy[3] - xy[1]) / 2);
          if (kind === "e") g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
          else {
            if (kind === "s") g.moveTo(cx, cy);
            g.ellipse(cx, cy, rx, ry, 0, (xy[4] * Math.PI) / 180, (xy[5] * Math.PI) / 180);
            if (kind === "s") g.closePath();
            else {
              g.strokeStyle = fill;
              g.lineWidth = width;
              g.stroke();
              continue;
            }
          }
        }
        if (fill) {
          g.fillStyle = fill;
          g.fill();
        }
        if (outline) {
          g.strokeStyle = outline;
          g.lineWidth = width;
          g.stroke();
        }
      }
      const f = new Uint32Array(g.getImageData(0, 0, FW, FH).data.buffer);
      const k = this.k;
      for (let Y = 0; Y < this.h; Y++) {
        for (let X = 0; X < this.w; X++) {
          let best = 0, alpha = 0;
          for (let j = 0; j < k; j++) {
            for (let i = 0; i < k; i++) {
              const v = f[(Y * k + j) * FW + X * k + i];
              const a = v >>> 24;
              if (a > alpha) { alpha = a; best = v; }
            }
          }
          if (alpha > 100) px32[Y * this.w + X] = best | 0xff000000;
        }
      }
    }
  }

  window.DigimonRuntime = {
    create(rig, img, motions) {
      return new Rig(rig, img, motions);
    },
    manifest(id, entry, motions) {
      const k = entry.rig.scale;
      const animations = {};
      for (const [name, m] of Object.entries(motions)) {
        animations[name] = { file: entry.sprite, frames: m.frames, frameMs: m.frameMs, loop: m.loop,
          priority: m.priority, hold: m.hold, events: m.events };
      }
      return { species: id, stage: entry.stage, frameWidth: FW / k, frameHeight: FH / k,
        anchor: [AX / k, AY / k], facing: "left", animations, rig: entry.rig, sprite: entry.sprite };
    },
  };
})();
