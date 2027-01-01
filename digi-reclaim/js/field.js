(function () {
  const canvas = document.getElementById("field-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const palettes = {
    file: { skyTop: "#07101f", skyMid: "#163e68", horizon: "#f2b56c", sea: "#1b86a0", seaDeep: "#083044", sand: "#efd29a", grass: "#4fe08a", grassDark: "#1b8a4e", cliff: "#b8884c", hill: "#1c4e60", hillFar: "#163848", accent: "#c8f7ff", prop: "#2f6a48" },
    coast: { skyTop: "#061824", skyMid: "#1a5d7c", horizon: "#f6cf92", sea: "#249eb4", seaDeep: "#0c4258", sand: "#f3dcae", grass: "#55d6aa", grassDark: "#1f7c66", cliff: "#c8a66e", hill: "#1a5868", hillFar: "#143e4c", accent: "#e4fdff", prop: "#d7c08a" },
    server: { skyTop: "#0c0920", skyMid: "#2a2768", horizon: "#9b84e0", sea: "#314f90", seaDeep: "#12183c", sand: "#cbb892", grass: "#738ee0", grassDark: "#3c529c", cliff: "#8a84b4", hill: "#241f52", hillFar: "#18143a", accent: "#d4c4ff", prop: "#6d78c8" },
    gear: { skyTop: "#1c0e08", skyMid: "#6a3818", horizon: "#f0a24c", sea: "#8c522c", seaDeep: "#4a2814", sand: "#e4b872", grass: "#cc9240", grassDark: "#7c501c", cliff: "#a86c34", hill: "#5a3018", hillFar: "#3e2010", accent: "#ffd89a", prop: "#8a5a28" },
    dark: { skyTop: "#10070c", skyMid: "#3c1424", horizon: "#b44c5c", sea: "#3c1826", seaDeep: "#180a10", sand: "#8e5c54", grass: "#6e3242", grassDark: "#3a1824", cliff: "#6c3c42", hill: "#261018", hillFar: "#180a10", accent: "#ff9aab", prop: "#4a2030" },
    kernel: { skyTop: "#031018", skyMid: "#0a3444", horizon: "#4ed4c4", sea: "#0e5060", seaDeep: "#052830", sand: "#96d8cc", grass: "#3ed4c4", grassDark: "#187c74", cliff: "#4eaaa0", hill: "#0a3c48", hillFar: "#062830", accent: "#8dfff2", prop: "#2a8c84" },
  };

  let zoneId = "file";
  let virus = 8;
  let width = 0;
  let height = 0;
  let standY = 0;
  let skyFloor = 0;
  const stars = Array.from({ length: 110 }, (_, i) => ({
    x: ((i * 97) % 1000) / 1000,
    y: ((i * 53) % 420) / 1000,
    r: 0.45 + (i % 5) * 0.28,
    tw: (i % 9) * 0.35,
  }));
  const motes = Array.from({ length: 28 }, (_, i) => ({
    x: ((i * 61) % 100) / 100,
    y: 0.18 + ((i * 37) % 46) / 100,
    s: 1 + (i % 3),
    sp: 0.025 + (i % 5) * 0.01,
  }));

  function resize() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    canvas.style.width = width + "px";
    canvas.style.height = height + "px";
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    layout();
  }

  function layout() {
    const arena = document.querySelector(".arena");
    if (!arena) {
      standY = Math.round(height * 0.62);
      skyFloor = Math.round(height * 0.18);
    } else {
      const arenaBox = arena.getBoundingClientRect();
      const mobile = width < 980;
      const room = mobile ? 68 : 28;
      standY = Math.round(arenaBox.bottom - room);
      standY = Math.max(standY, Math.round(arenaBox.top + (mobile ? 188 : 250)));
      skyFloor = Math.round(arenaBox.top);
      const local = Math.max(170, Math.round(standY - arenaBox.top));
      document.documentElement.style.setProperty("--stand-local", local + "px");
    }
    document.documentElement.style.setProperty("--stand-y", standY + "px");
  }

  function horizonY() {
    const lift = width < 980 ? 128 : 168;
    return Math.max(height * 0.36, standY - lift);
  }

  function drawSky(p, t) {
    const horizon = horizonY();
    const g = ctx.createLinearGradient(0, 0, 0, horizon + 40);
    g.addColorStop(0, p.skyTop);
    g.addColorStop(0.42, p.skyMid);
    g.addColorStop(1, p.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    const sunWash = ctx.createRadialGradient(width * 0.72, horizon, 20, width * 0.72, horizon, width * 0.42);
    sunWash.addColorStop(0, "rgba(255, 214, 150, 0.28)");
    sunWash.addColorStop(1, "rgba(255, 214, 150, 0)");
    ctx.fillStyle = sunWash;
    ctx.fillRect(0, 0, width, horizon + 80);

    stars.forEach((star) => {
      const alpha = 0.22 + Math.sin(t * 1.5 + star.tw) * 0.2;
      ctx.fillStyle = `rgba(232, 246, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x * width, skyFloor * 0.15 + star.y * Math.max(80, horizon * 0.72), star.r, 0, Math.PI * 2);
      ctx.fill();
    });

    const mobile = width < 980;
    const mx = width * (mobile ? 0.78 : 0.84);
    const my = skyFloor + (mobile ? 36 : 42);
    const radius = mobile ? 11 : 15;
    const glow = ctx.createRadialGradient(mx, my, 4, mx, my, mobile ? 46 : 64);
    glow.addColorStop(0, "rgba(255, 250, 240, 0.9)");
    glow.addColorStop(0.28, "rgba(255, 220, 170, 0.22)");
    glow.addColorStop(1, "rgba(255, 220, 170, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, mobile ? 46 : 64, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8ee";
    ctx.beginPath();
    ctx.arc(mx, my, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255, 236, 210, 0.35)";
    ctx.beginPath();
    ctx.arc(mx - radius * 0.28, my - radius * 0.2, radius * 0.28, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 4; i += 1) {
      const cx = ((t * (8 + i) + i * 280) % (width + 280)) - 100;
      const cy = skyFloor + 28 + i * 22;
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 78 + i * 8, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 36, cy + 4, 42, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(p) {
    const horizon = horizonY();
    ctx.fillStyle = p.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 8);
    ctx.quadraticCurveTo(width * 0.12, horizon - 46, width * 0.28, horizon - 8);
    ctx.quadraticCurveTo(width * 0.4, horizon + 18, width * 0.55, horizon - 28);
    ctx.quadraticCurveTo(width * 0.74, horizon - 70, width, horizon - 6);
    ctx.lineTo(width, horizon + 30);
    ctx.lineTo(0, horizon + 30);
    ctx.fill();

    ctx.fillStyle = p.hill;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 18);
    ctx.quadraticCurveTo(width * 0.18, horizon - 18, width * 0.34, horizon + 10);
    ctx.quadraticCurveTo(width * 0.52, horizon + 36, width * 0.7, horizon + 4);
    ctx.quadraticCurveTo(width * 0.86, horizon - 24, width, horizon + 16);
    ctx.lineTo(width, horizon + 48);
    ctx.lineTo(0, horizon + 48);
    ctx.fill();

    const haze = ctx.createLinearGradient(0, horizon - 20, 0, horizon + 50);
    haze.addColorStop(0, "rgba(255, 220, 180, 0)");
    haze.addColorStop(1, "rgba(8, 24, 36, 0.18)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizon - 20, width, 70);
  }

  function drawSea(p, t) {
    const top = horizonY() + 18;
    const sea = ctx.createLinearGradient(0, top, 0, height);
    sea.addColorStop(0, p.sea);
    sea.addColorStop(0.45, p.seaDeep);
    sea.addColorStop(1, "#041018");
    ctx.fillStyle = sea;
    ctx.fillRect(0, top, width, height - top);

    const shine = ctx.createLinearGradient(width * 0.55, top, width * 0.8, top + 80);
    shine.addColorStop(0, "rgba(255, 230, 180, 0.16)");
    shine.addColorStop(1, "rgba(255, 230, 180, 0)");
    ctx.fillStyle = shine;
    ctx.fillRect(width * 0.48, top, width * 0.4, 90);

    ctx.lineWidth = 1.2;
    for (let row = 0; row < 9; row += 1) {
      const depth = row / 8;
      ctx.strokeStyle = `rgba(220, 248, 255, ${0.18 - depth * 0.1})`;
      ctx.beginPath();
      const y = top + 10 + row * (10 + depth * 8);
      for (let x = 0; x <= width; x += 14) {
        const yy = y + Math.sin(x * 0.016 + t * (1.1 + depth) + row) * (1.6 + depth * 2.2);
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  function drawIsland(p, t) {
    const cx = width * 0.5;
    const gy = standY - 8;
    const rx = Math.min(width * (width < 980 ? 0.42 : 0.3), width < 980 ? 188 : 390);
    const ry = Math.max(width < 980 ? 36 : 48, height * (width < 980 ? 0.055 : 0.068));

    ctx.fillStyle = "rgba(2, 10, 16, 0.34)";
    ctx.beginPath();
    ctx.ellipse(cx, gy + ry * 0.85, rx * 1.08, ry * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.cliff;
    ctx.beginPath();
    ctx.ellipse(cx, gy + 18, rx, ry * 1.05, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(40, 24, 12, 0.22)";
    ctx.beginPath();
    ctx.ellipse(cx, gy + 26, rx * 0.98, ry * 0.55, 0, 0, Math.PI);
    ctx.fill();

    ctx.fillStyle = p.sand;
    ctx.beginPath();
    ctx.ellipse(cx, gy + 8, rx * 0.98, ry * 0.94, 0, 0, Math.PI * 2);
    ctx.fill();

    const grass = ctx.createLinearGradient(0, gy - ry, 0, gy + ry * 0.7);
    grass.addColorStop(0, p.grass);
    grass.addColorStop(1, p.grassDark);
    ctx.fillStyle = grass;
    ctx.beginPath();
    ctx.ellipse(cx, gy - 2, rx * 0.84, ry * 0.74, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.08, gy - ry * 0.28, rx * 0.34, ry * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(230, 250, 255, ${0.28 + Math.sin(t * 1.6) * 0.08})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(cx, gy + 10, rx * 1.01, ry * 0.98, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();

    const scale = width < 980 ? 0.72 : 1;
    drawTree(cx - rx * 0.72, gy + 2, scale, p);
    drawTree(cx + rx * 0.7, gy, scale * 0.86, p);
    drawBush(cx - rx * 0.38, gy + ry * 0.22, p);
    drawBush(cx + rx * 0.34, gy + ry * 0.26, p);
    drawProps(cx, gy, rx, ry, p);
  }

  function drawTree(x, y, scale, p) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath();
    ctx.ellipse(0, 20, 18, 5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5a3c28";
    ctx.fillRect(-4, -4, 8, 26);
    ctx.fillStyle = "#3e281c";
    ctx.fillRect(-1.5, -4, 2, 26);
    ctx.fillStyle = p.grassDark;
    ctx.beginPath();
    ctx.ellipse(0, -16, 20, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.grass;
    ctx.beginPath();
    ctx.ellipse(-8, -26, 13, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(8, -24, 12, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -34, 11, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.ellipse(-6, -30, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBush(x, y, p) {
    ctx.fillStyle = p.grassDark;
    ctx.beginPath();
    ctx.ellipse(x, y, 15, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 11, y + 2, 11, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.grass;
    ctx.beginPath();
    ctx.ellipse(x - 2, y - 2, 8, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawProps(cx, gy, rx, ry, p) {
    if (zoneId === "coast") {
      ctx.fillStyle = p.prop;
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.2, gy + ry * 0.42, 16, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + rx * 0.18, gy + ry * 0.46, 12, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (zoneId === "server") {
      ctx.fillStyle = p.prop;
      ctx.fillRect(cx - rx * 0.22, gy - 28, 7, 34);
      ctx.fillRect(cx + rx * 0.16, gy - 22, 6, 28);
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(cx - rx * 0.22, gy - 32, 7, 5);
      ctx.fillRect(cx + rx * 0.16, gy - 26, 6, 5);
      ctx.globalAlpha = 1;
    } else if (zoneId === "gear") {
      ctx.strokeStyle = p.prop;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx + rx * 0.18, gy + 4, 12, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + rx * 0.18, gy + 4, 4, 0, Math.PI * 2);
      ctx.stroke();
    } else if (zoneId === "dark") {
      ctx.fillStyle = p.prop;
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.2, gy + 8);
      ctx.lineTo(cx - rx * 0.14, gy - 22);
      ctx.lineTo(cx - rx * 0.06, gy + 8);
      ctx.fill();
    } else if (zoneId === "kernel") {
      ctx.strokeStyle = p.accent;
      ctx.globalAlpha = 0.45;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, gy - 8, rx * 0.28, ry * 0.22, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawMotes(p, t) {
    motes.forEach((mote, i) => {
      const x = ((mote.x + t * mote.sp) % 1) * width;
      const y = skyFloor + 20 + mote.y * Math.max(120, standY - skyFloor - 40) + Math.sin(t + i) * 7;
      ctx.globalAlpha = 0.28;
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(x, y, mote.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  function frame(now) {
    const t = now / 1000;
    const p = palettes[zoneId] || palettes.file;
    drawSky(p, t);
    drawHills(p);
    drawSea(p, t);
    drawIsland(p, t);
    drawMotes(p, t);
    if (virus >= 20) {
      ctx.fillStyle = `rgba(180, 30, 70, ${Math.min(0.28, (virus - 20) / 220)})`;
      ctx.fillRect(0, 0, width, height);
    }
    requestAnimationFrame(frame);
  }

  window.DigiField = {
    setZone(id) { zoneId = palettes[id] ? id : "file"; },
    setVirus(value) { virus = Number(value) || 0; },
    layout,
  };

  window.addEventListener("resize", resize);
  resize();
  requestAnimationFrame(() => layout());
  requestAnimationFrame(frame);
})();
