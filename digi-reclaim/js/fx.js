(function (global) {
  // Lightweight battle effects drawn on one overlay canvas that sleeps when idle.
  const EL = {
    burn: { c: "#ff8a3a", c2: "#ffe08a" },
    freeze: { c: "#7ad8ff", c2: "#ffffff" },
    poison: { c: "#b46bff", c2: "#8aff7a" },
    stun: { c: "#ffe14a", c2: "#ffffff" },
  };
  let cv = null;
  let g = null;
  let items = [];
  let running = false;
  let last = 0;
  let lastShot = 0;
  let on = true;

  function ensure() {
    if (!cv) {
      cv = document.createElement("canvas");
      cv.id = "fx-canvas";
      cv.setAttribute("aria-hidden", "true");
      document.body.appendChild(cv);
      g = cv.getContext("2d");
    }
    if (cv.width !== innerWidth || cv.height !== innerHeight) { cv.width = innerWidth; cv.height = innerHeight; }
  }
  const mid = (el) => { const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height * 0.55]; };
  const ok = () => on && !document.hidden && !document.body.classList.contains("calm");

  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(loop); } }
  function burst(x, y, el, n, power) {
    const e = EL[el] || EL.burn;
    items.push({ k: "ring", x, y, t: 0, d: 0.35, r: 40 * power, c: e.c });
    for (let i = 0; i < n; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const v = (80 + Math.random() * 220) * power;
      items.push({ k: "p", el, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, d: 0.3 + Math.random() * 0.35, s: 2 + Math.random() * 3 * power, c: i % 2 ? e.c : e.c2 });
    }
  }
  function shake(px) {
    const a = document.querySelector(".arena");
    if (!ok() || !a || !a.animate) return;
    a.animate([{ translate: "0 0" }, { translate: `${px}px ${-px / 2}px` }, { translate: `${-px}px ${px / 2}px` }, { translate: `${px / 2}px 0` }, { translate: "0 0" }], { duration: 260 });
  }
  function shoot(from, to, el, kind) {
    if (!ok() || !from || !to) return;
    const now = performance.now();
    if (kind === "tap" && now - lastShot < 110) return;
    if (items.length > 220) return;
    lastShot = now;
    ensure();
    const [x, y] = mid(from);
    const [tx, ty] = mid(to);
    const big = kind === "special" ? 2.2 : kind === "crit" ? 1.4 : kind === "tap" ? 0.7 : 1;
    if (el === "stun" || kind === "special") {
      items.push({ k: el === "stun" ? "bolt" : "beam", x, y, tx, ty, t: 0, d: kind === "special" ? 0.4 : 0.18, w: 5 * big, c: (EL[el] || EL.burn).c });
      burst(tx, ty, el, Math.round(8 * big), big);
    } else items.push({ k: "shot", el, x, y, tx, ty: ty + (Math.random() - 0.5) * 30, t: 0, d: 0.22, big, arc: 20 + Math.random() * 40 });
    if (kind === "special") shake(7); else if (kind === "crit") shake(3);
    start();
  }
  function flash(color) {
    if (!ok()) return;
    ensure();
    items.push({ k: "flash", t: 0, d: 0.4, c: color });
    start();
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    g.clearRect(0, 0, cv.width, cv.height);
    g.globalCompositeOperation = "lighter";
    const next = [];
    for (const it of items) {
      it.t += dt;
      const k = it.t / it.d;
      if (k >= 1) { if (it.k === "shot") { const keep = items; items = next; burst(it.tx, it.ty, it.el, Math.round(6 * it.big), it.big); items = keep; } continue; }
      next.push(it);
      g.globalAlpha = 1 - k;
      if (it.k === "shot") {
        const e = EL[it.el] || EL.burn;
        g.globalAlpha = 1;
        for (let i = 0; i < 4; i += 1) {
          const q = Math.max(0, k - i * 0.07);
          const x = it.x + (it.tx - it.x) * q;
          const y = it.y + (it.ty - it.y) * q - Math.sin(q * Math.PI) * it.arc;
          g.fillStyle = i ? e.c : e.c2;
          g.globalAlpha = 1 - i * 0.22;
          g.beginPath(); g.arc(x, y, (7 - i * 1.4) * it.big, 0, 7); g.fill();
        }
      } else if (it.k === "p") {
        it.x += it.vx * dt; it.y += it.vy * dt;
        it.vy += it.el === "burn" ? -200 : it.el === "freeze" ? 300 : 0;
        it.vx *= 0.94; it.vy *= 0.96;
        g.fillStyle = it.c;
        if (it.el === "freeze" || it.el === "stun") g.fillRect(it.x, it.y, it.s * 2, it.s * 0.7);
        else { g.beginPath(); g.arc(it.x, it.y, it.s, 0, 7); g.fill(); }
      } else if (it.k === "ring") {
        g.strokeStyle = it.c; g.lineWidth = 4 * (1 - k) + 1;
        g.beginPath(); g.arc(it.x, it.y, it.r * (0.3 + k), 0, 7); g.stroke();
      } else if (it.k === "beam") {
        g.lineCap = "round";
        g.strokeStyle = it.c; g.lineWidth = it.w * 2 * (1 - k * 0.6);
        g.beginPath(); g.moveTo(it.x, it.y); g.lineTo(it.tx, it.ty); g.stroke();
        g.strokeStyle = "#fff"; g.lineWidth = it.w * 0.6;
        g.stroke();
      } else if (it.k === "bolt") {
        g.strokeStyle = it.c; g.lineWidth = 3;
        g.beginPath(); g.moveTo(it.x, it.y);
        for (let i = 1; i < 8; i += 1) g.lineTo(it.x + ((it.tx - it.x) * i) / 8, it.y + ((it.ty - it.y) * i) / 8 + (Math.random() - 0.5) * 36);
        g.lineTo(it.tx, it.ty); g.stroke();
      } else if (it.k === "flash") {
        g.globalAlpha = 0.35 * (1 - k); g.fillStyle = it.c; g.fillRect(0, 0, cv.width, cv.height);
      }
    }
    g.globalAlpha = 1;
    items = next;
    if (items.length) requestAnimationFrame(loop);
    else { running = false; g.clearRect(0, 0, cv.width, cv.height); }
  }
  global.DigiFx = { shoot, shake, flash, enable: (v) => { on = !!v; } };
})(window);
