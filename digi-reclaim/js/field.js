(function () {
  const canvas = document.getElementById("field-canvas");
  if (!canvas) return;
  const main = canvas.getContext("2d", { alpha: false });
  let ctx = main;
  let scale = 1;
  let layers = null;
  let lastDraw = 0;
  const palettes = {
    file: { skyTop: "#071428", skyMid: "#1d5a86", horizon: "#f2c27a", sea: "#1d97b0", seaDeep: "#063044", sand: "#f3d7a0", grass: "#62e89a", grassDark: "#1d9456", cliff: "#c89454", hill: "#1b5a6c", hillFar: "#123844", accent: "#d8f8ff", prop: "#2f6a48" },
    coast: { skyTop: "#061826", skyMid: "#21708e", horizon: "#f6d6a2", sea: "#2aadc0", seaDeep: "#0a4658", sand: "#f7e2b4", grass: "#64e0b4", grassDark: "#1f8870", cliff: "#d4b278", hill: "#1b6272", hillFar: "#144452", accent: "#e8feff", prop: "#d7c08a" },
    server: { skyTop: "#0c0a22", skyMid: "#34307a", horizon: "#b09af0", sea: "#3a5aa0", seaDeep: "#12183e", sand: "#d4c09c", grass: "#84a0ea", grassDark: "#465ca8", cliff: "#9892c0", hill: "#2a2460", hillFar: "#1a1640", accent: "#e4d8ff", prop: "#6d78c8" },
    gear: { skyTop: "#1a0e08", skyMid: "#7a421c", horizon: "#f4b05a", sea: "#9c6034", seaDeep: "#4c2812", sand: "#ecc480", grass: "#d6a04c", grassDark: "#865820", cliff: "#b67a3c", hill: "#643618", hillFar: "#442410", accent: "#ffe4b0", prop: "#8a5a28" },
    dark: { skyTop: "#10070c", skyMid: "#4a1a2c", horizon: "#c85a6a", sea: "#4a2030", seaDeep: "#180a10", sand: "#9c6860", grass: "#7c3c4c", grassDark: "#421c28", cliff: "#78484c", hill: "#2c121a", hillFar: "#1a0c12", accent: "#ffb8c4", prop: "#4a2030" },
    kernel: { skyTop: "#031018", skyMid: "#0e4254", horizon: "#62e4d0", sea: "#146070", seaDeep: "#052c36", sand: "#a4e0d0", grass: "#4ee0cc", grassDark: "#1a8880", cliff: "#5ab8ae", hill: "#0e4854", hillFar: "#073038", accent: "#a8fff6", prop: "#2a8c84" },
  };

  let zoneId = "file";
  let virus = 8;
  let width = 0;
  let height = 0;
  let standY = 0;
  let skyFloor = 0;
  const stars = Array.from({ length: 140 }, (_, i) => ({
    x: ((i * 97) % 1000) / 1000,
    y: ((i * 53) % 420) / 1000,
    r: 0.4 + (i % 5) * 0.26,
    tw: (i % 9) * 0.35,
  }));
  const motes = Array.from({ length: 40 }, (_, i) => ({
    x: ((i * 61) % 100) / 100,
    y: 0.1 + ((i * 37) % 58) / 100,
    s: 1 + (i % 3),
    sp: 0.018 + (i % 5) * 0.01,
  }));
  const speckles = Array.from({ length: 56 }, (_, i) => ({
    x: ((i * 47) % 100) / 100 - 0.5,
    y: ((i * 29) % 100) / 100 - 0.45,
    r: 1.1 + (i % 4) * 0.4,
  }));
  const blades = Array.from({ length: 28 }, (_, i) => ({
    x: ((i * 37) % 100) / 100 - 0.5,
    y: 0.08 + ((i * 19) % 40) / 100,
    h: 6 + (i % 5),
  }));

  function resize() {
    const dpr = Math.min(1.5, window.devicePixelRatio || 1);
    scale = dpr;
    layers = null;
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
    const consoleEl = document.querySelector(".console");
    const mapEl = document.querySelector(".map-nodes");
    const mobile = width < 980;
    if (!arena) {
      standY = Math.round(height * 0.68);
      skyFloor = 72;
    } else {
      const arenaBox = arena.getBoundingClientRect();
      let floor = arenaBox.bottom;
      if (!mobile && consoleEl) floor = consoleEl.getBoundingClientRect().top - 108;
      if (mobile && mapEl) floor = Math.min(floor, mapEl.getBoundingClientRect().top - 78);
      standY = Math.round(floor - (mobile ? 2 : 2));
      standY = Math.max(standY, Math.round(arenaBox.top + (mobile ? 300 : 360)));
      standY = Math.min(standY, Math.round(height - (mobile ? 220 : 220)));
      skyFloor = Math.round(Math.max(48, document.querySelector(".hud")?.getBoundingClientRect().bottom || 64));
      const local = Math.max(200, Math.round(standY - arenaBox.top));
      document.documentElement.style.setProperty("--stand-local", local + "px");
    }
    document.documentElement.style.setProperty("--stand-y", standY + "px");
    window.dispatchEvent(new Event("digi-field-layout"));
  }

  function horizonY() {
    const lift = width < 980 ? 128 : 166;
    return Math.max(height * 0.34, standY - lift);
  }

  function drawSky(p, t) {
    const horizon = horizonY();
    const g = ctx.createLinearGradient(0, 0, 0, horizon + 70);
    g.addColorStop(0, p.skyTop);
    g.addColorStop(0.42, p.skyMid);
    g.addColorStop(1, p.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    const sunWash = ctx.createRadialGradient(width * 0.72, horizon - 8, 18, width * 0.72, horizon, width * 0.55);
    sunWash.addColorStop(0, "rgba(255, 226, 170, 0.42)");
    sunWash.addColorStop(1, "rgba(255, 226, 170, 0)");
    ctx.fillStyle = sunWash;
    ctx.fillRect(0, 0, width, horizon + 110);

    stars.forEach((star) => {
      const alpha = 0.22 + Math.sin(star.tw * 3) * 0.14;
      ctx.fillStyle = `rgba(236, 248, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x * width, 6 + star.y * Math.max(80, horizon * 0.58), star.r, 0, Math.PI * 2);
      ctx.fill();
    });

    const mobile = width < 980;
    const mx = width * (mobile ? 0.8 : 0.76);
    const my = skyFloor + (mobile ? 36 : 28);
    const radius = mobile ? 13 : 20;
    const glow = ctx.createRadialGradient(mx, my, 4, mx, my, mobile ? 58 : 88);
    glow.addColorStop(0, "rgba(255, 250, 240, 0.96)");
    glow.addColorStop(0.28, "rgba(255, 220, 170, 0.28)");
    glow.addColorStop(1, "rgba(255, 220, 170, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, mobile ? 58 : 88, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8ee";
    ctx.beginPath();
    ctx.arc(mx, my, radius, 0, Math.PI * 2);
    ctx.fill();

  }

  function drawClouds(t) {
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    for (let i = 0; i < 6; i += 1) {
      const cx = ((t * (6 + i * 0.7) + i * 240) % (width + 320)) - 140;
      const cy = skyFloor + 22 + (i % 3) * 22;
      ctx.fillStyle = "rgba(255,255,255,0.08)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 110 + i * 8, 18, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 46, cy + 6, 54, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(p) {
    const horizon = horizonY();
    ctx.fillStyle = p.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 8);
    ctx.lineTo(width * 0.08, horizon - 34);
    ctx.lineTo(width * 0.16, horizon - 8);
    ctx.quadraticCurveTo(width * 0.28, horizon - 62, width * 0.4, horizon - 12);
    ctx.quadraticCurveTo(width * 0.55, horizon + 18, width * 0.68, horizon - 48);
    ctx.lineTo(width * 0.8, horizon - 18);
    ctx.quadraticCurveTo(width * 0.9, horizon - 70, width, horizon - 6);
    ctx.lineTo(width, horizon + 40);
    ctx.lineTo(0, horizon + 40);
    ctx.fill();

    ctx.fillStyle = p.hill;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 26);
    ctx.quadraticCurveTo(width * 0.14, horizon - 16, width * 0.3, horizon + 10);
    ctx.quadraticCurveTo(width * 0.48, horizon + 42, width * 0.66, horizon + 4);
    ctx.quadraticCurveTo(width * 0.84, horizon - 24, width, horizon + 20);
    ctx.lineTo(width, horizon + 58);
    ctx.lineTo(0, horizon + 58);
    ctx.fill();

    drawFarIsland(width * 0.16, horizon + 34, width < 980 ? 28 : 46, p);
    drawFarIsland(width * 0.86, horizon + 38, width < 980 ? 22 : 38, p);

    const haze = ctx.createLinearGradient(0, horizon - 18, 0, horizon + 64);
    haze.addColorStop(0, "rgba(255, 220, 180, 0)");
    haze.addColorStop(1, "rgba(8, 24, 36, 0.18)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizon - 18, width, 90);
  }

  function drawFarIsland(x, y, r, p) {
    ctx.fillStyle = "rgba(6, 18, 24, 0.28)";
    ctx.beginPath();
    ctx.ellipse(x, y + 8, r * 1.15, r * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.cliff;
    ctx.beginPath();
    ctx.ellipse(x, y + 4, r, r * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.grassDark;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.86, r * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawSea(p, t) {
    const top = horizonY() + 18;
    const sea = ctx.createLinearGradient(0, top, 0, height);
    sea.addColorStop(0, p.sea);
    sea.addColorStop(0.34, p.seaDeep);
    sea.addColorStop(1, "#020c14");
    ctx.fillStyle = sea;
    ctx.fillRect(0, top, width, height - top);

    const shine = ctx.createLinearGradient(0, top, width, top);
    shine.addColorStop(0, "rgba(255, 232, 186, 0)");
    shine.addColorStop(0.58, "rgba(255, 232, 186, 0)");
    shine.addColorStop(0.76, "rgba(255, 232, 186, 0.16)");
    shine.addColorStop(1, "rgba(255, 232, 186, 0)");
    ctx.fillStyle = shine;
    ctx.fillRect(0, top, width, 150);

    const waterline = ctx.createLinearGradient(0, top - 8, 0, top + 46);
    waterline.addColorStop(0, "rgba(255, 220, 176, 0.28)");
    waterline.addColorStop(1, "rgba(255, 220, 176, 0)");
    ctx.fillStyle = waterline;
    ctx.fillRect(0, top - 8, width, 54);

  }

  function drawWaves(t) {
    const top = horizonY() + 18;
    ctx.lineWidth = 1.2;
    for (let row = 0; row < 14; row += 1) {
      const depth = row / 13;
      ctx.strokeStyle = `rgba(226, 250, 255, ${0.22 - depth * 0.14})`;
      ctx.beginPath();
      const y = top + 8 + row * (10 + depth * 12);
      for (let x = 0; x <= width + 24; x += 24) {
        const yy = y + Math.sin(x * 0.016 + t * (1.1 + depth) + row) * (1.6 + depth * 2.8);
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  function drawIsland(p, t) {
    const mobile = width < 980;
    const cx = width * 0.5;
    const gy = standY - (mobile ? 8 : 12);
    const rx = Math.min(width * (mobile ? 0.42 : 0.4), mobile ? 164 : 580);
    const ry = mobile ? 60 : 86;

    ctx.fillStyle = "rgba(2, 10, 16, 0.4)";
    ctx.beginPath();
    ctx.ellipse(cx, gy + ry * 1.02, rx * 1.16, ry * 0.72, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = shade(p.cliff, -28);
    ctx.beginPath();
    ctx.ellipse(cx, gy + ry * 0.5, rx * 1.02, ry * 1.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.cliff;
    ctx.beginPath();
    ctx.ellipse(cx, gy + ry * 0.38, rx, ry * 1.08, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(40, 22, 10, 0.26)";
    ctx.beginPath();
    ctx.ellipse(cx, gy + ry * 0.66, rx * 0.98, ry * 0.58, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = "rgba(60, 32, 16, 0.2)";
    ctx.lineWidth = 1.2;
    for (let i = -5; i <= 5; i += 1) {
      const x = cx + i * rx * 0.15;
      ctx.beginPath();
      ctx.moveTo(x, gy + ry * 0.26);
      ctx.quadraticCurveTo(x + (i % 2 ? 6 : -5), gy + ry * 0.52, x + (i % 2 ? 2 : -2), gy + ry * 0.82);
      ctx.stroke();
    }

    ctx.fillStyle = p.sand;
    ctx.beginPath();
    ctx.ellipse(cx, gy + 8, rx * 1.01, ry * 1.02, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(p.sand, -18);
    ctx.beginPath();
    ctx.ellipse(cx, gy + ry * 0.42, rx * 0.92, ry * 0.28, 0, 0, Math.PI);
    ctx.fill();

    const grass = ctx.createLinearGradient(0, gy - ry, 0, gy + ry * 0.7);
    grass.addColorStop(0, shade(p.grass, 18));
    grass.addColorStop(0.55, p.grass);
    grass.addColorStop(1, p.grassDark);
    ctx.fillStyle = grass;
    ctx.beginPath();
    ctx.ellipse(cx, gy - 6, rx * 0.88, ry * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.grass;
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.28, gy - ry * 0.18, rx * 0.22, ry * 0.2, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + rx * 0.3, gy - ry * 0.08, rx * 0.2, ry * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();

    speckles.forEach((spot) => {
      if (spot.x * spot.x * 1.5 + spot.y * spot.y > 0.2) return;
      ctx.fillStyle = spot.r > 2.2 ? "rgba(255,255,255,0.12)" : "rgba(8, 60, 36, 0.16)";
      ctx.beginPath();
      ctx.ellipse(cx + spot.x * rx * 1.2, gy + spot.y * ry * 0.95, spot.r * 1.7, spot.r, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    blades.forEach((blade) => {
      if (blade.x * blade.x * 1.6 + blade.y * blade.y > 0.18) return;
      const x = cx + blade.x * rx * 1.15;
      const y = gy + blade.y * ry;
      ctx.strokeStyle = "rgba(12, 70, 36, 0.28)";
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 2, y - blade.h * 0.6, x + 1, y - blade.h);
      ctx.stroke();
    });

    ctx.fillStyle = "rgba(255,255,255,0.12)";
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.08, gy - ry * 0.32, rx * 0.34, ry * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(92, 58, 28, 0.16)";
    ctx.beginPath();
    ctx.ellipse(cx, gy + 2, rx * 0.28, ry * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();

    const foam = 0.38 + Math.sin(t * 1.8) * 0.12;
    ctx.strokeStyle = `rgba(236, 252, 255, ${foam})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, gy + 12, rx * 1.03, ry * 1.05, 0, Math.PI * 0.04, Math.PI * 0.96);
    ctx.stroke();
    ctx.strokeStyle = `rgba(180, 230, 240, ${0.18 + Math.sin(t * 1.3) * 0.06})`;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(cx, gy + 16, rx * 1.08, ry * 1.12, 0, Math.PI * 0.08, Math.PI * 0.92);
    ctx.stroke();

    drawRock(cx - rx * 0.78, gy + ry * 0.42, mobile ? 10 : 14, p);
    drawRock(cx + rx * 0.74, gy + ry * 0.46, mobile ? 8 : 12, p);
    drawRock(cx + rx * 0.52, gy + ry * 0.58, mobile ? 6 : 9, p);

    const scale = mobile ? 0.78 : 1.05;
    drawTree(cx - rx * 0.76, gy + 2, scale, p);
    drawTree(cx + rx * 0.74, gy, scale * 0.9, p);
    drawTree(cx - rx * 0.54, gy - ry * 0.22, scale * 0.64, p);
    drawTree(cx + rx * 0.46, gy - ry * 0.28, scale * 0.52, p);
    drawCrystal(cx - rx * 0.18, gy + ry * 0.18, mobile ? 16 : 24, p.accent);
    drawCrystal(cx + rx * 0.22, gy + ry * 0.22, mobile ? 12 : 18, p.accent);
    drawBush(cx - rx * 0.36, gy + ry * 0.3, p);
    drawBush(cx + rx * 0.32, gy + ry * 0.34, p);
    drawBush(cx + rx * 0.52, gy + ry * 0.16, p);
    drawProps(cx, gy, rx, ry, p);
  }

  function shade(hex, amount) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, Math.min(255, (n >> 16) + amount));
    const g = Math.max(0, Math.min(255, ((n >> 8) & 255) + amount));
    const b = Math.max(0, Math.min(255, (n & 255) + amount));
    return `rgb(${r}, ${g}, ${b})`;
  }

  function drawRock(x, y, r, p) {
    ctx.fillStyle = "rgba(0,0,0,0.2)";
    ctx.beginPath();
    ctx.ellipse(x, y + 4, r * 1.1, r * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = shade(p.cliff, -10);
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.7, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.ellipse(x - r * 0.25, y - r * 0.2, r * 0.35, r * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawCrystal(x, y, h, color) {
    ctx.fillStyle = "rgba(0,0,0,0.18)";
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 8, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.82;
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + 7, y - 2);
    ctx.lineTo(x, y + 2);
    ctx.lineTo(x - 6, y - 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath();
    ctx.moveTo(x, y - h);
    ctx.lineTo(x + 2, y - h * 0.35);
    ctx.lineTo(x - 1, y - 2);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  function drawTree(x, y, scale, p) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(0,0,0,0.24)";
    ctx.beginPath();
    ctx.ellipse(0, 22, 18, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#6a4630";
    ctx.beginPath();
    ctx.moveTo(-5, 20);
    ctx.lineTo(-3, -26);
    ctx.lineTo(3.5, -26);
    ctx.lineTo(6.5, 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = "#4a2e1e";
    ctx.fillRect(-1, -22, 2, 40);
    ctx.fillStyle = p.grassDark;
    ctx.beginPath();
    ctx.ellipse(-2, -34, 20, 16, -0.2, 0, Math.PI * 2);
    ctx.ellipse(12, -30, 14, 12, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.grass;
    ctx.beginPath();
    ctx.ellipse(-12, -44, 13, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(8, -42, 14, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(-1, -56, 12, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.2)";
    ctx.beginPath();
    ctx.ellipse(-8, -50, 5, 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBush(x, y, p) {
    ctx.fillStyle = p.grassDark;
    ctx.beginPath();
    ctx.ellipse(x, y, 18, 9, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 13, y + 2, 13, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.grass;
    ctx.beginPath();
    ctx.ellipse(x - 2, y - 3, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawProps(cx, gy, rx, ry, p) {
    if (zoneId === "coast") {
      ctx.fillStyle = p.prop;
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.18, gy + ry * 0.42, 20, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + rx * 0.16, gy + ry * 0.46, 14, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (zoneId === "server") {
      ctx.fillStyle = p.prop;
      ctx.fillRect(cx - rx * 0.22, gy - 40, 9, 46);
      ctx.fillRect(cx + rx * 0.16, gy - 32, 8, 38);
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.65;
      ctx.fillRect(cx - rx * 0.22, gy - 46, 9, 6);
      ctx.fillRect(cx + rx * 0.16, gy - 38, 8, 6);
      ctx.globalAlpha = 1;
    } else if (zoneId === "gear") {
      ctx.strokeStyle = p.prop;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx + rx * 0.18, gy, 16, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + rx * 0.18, gy, 6, 0, Math.PI * 2);
      ctx.stroke();
    } else if (zoneId === "dark") {
      ctx.fillStyle = p.prop;
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.2, gy + 12);
      ctx.lineTo(cx - rx * 0.13, gy - 32);
      ctx.lineTo(cx - rx * 0.04, gy + 12);
      ctx.fill();
    } else if (zoneId === "kernel") {
      ctx.strokeStyle = p.accent;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, gy - 12, rx * 0.32, ry * 0.26, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawMotes(p, t) {
    motes.forEach((mote, i) => {
      const x = ((mote.x + t * mote.sp) % 1) * width;
      const y = skyFloor + 20 + mote.y * Math.max(150, standY - skyFloor - 40) + Math.sin(t + i) * 8;
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = p.accent;
      ctx.beginPath();
      ctx.arc(x, y, mote.s, 0, Math.PI * 2);
      ctx.fill();
      ctx.globalAlpha = 1;
    });
  }

  function layer(paint) {
    const c = document.createElement("canvas");
    c.width = canvas.width;
    c.height = canvas.height;
    ctx = c.getContext("2d");
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    paint();
    ctx = main;
    return c;
  }

  // The sky, hills, and island barely change, so they're painted once per zone
  // and size. Only clouds, waves, and motes redraw, at about 24 fps.
  function frame(now) {
    requestAnimationFrame(frame);
    const key = `${zoneId}|${width}|${height}|${standY}|${skyFloor}`;
    const stale = !layers || layers.key !== key;
    const calm = document.body.classList.contains("calm");
    const tint = virus >= 20 ? Math.round(virus / 5) : 0;
    if (!stale && (now - lastDraw < 41 || (calm && layers.tint === tint && layers.calm))) return;
    lastDraw = now;
    const p = palettes[zoneId] || palettes.file;
    if (stale) {
      layers = {
        key,
        back: layer(() => { drawSky(p, 0); drawHills(p); drawSea(p, 0); }),
        front: layer(() => drawIsland(p, 0)),
      };
    }
    layers.tint = tint;
    layers.calm = calm;
    const t = calm ? 0 : now / 1000;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layers.back, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawClouds(t);
    drawWaves(t);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(layers.front, 0, 0);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    drawMotes(p, t);
    if (virus >= 20) {
      ctx.fillStyle = `rgba(180, 30, 70, ${Math.min(0.28, (virus - 20) / 220)})`;
      ctx.fillRect(0, 0, width, height);
    }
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
