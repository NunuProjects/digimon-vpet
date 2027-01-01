(function () {
  const canvas = document.getElementById("field-canvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const palettes = {
    file: { skyTop: "#06101c", skyMid: "#1a4d78", horizon: "#f0b56a", sea: "#1c8eaa", seaDeep: "#062838", sand: "#f0d49a", grass: "#54e492", grassDark: "#1c8a50", cliff: "#c49252", hill: "#1a5264", hillFar: "#143646", accent: "#d4f8ff", prop: "#2f6a48" },
    coast: { skyTop: "#051622", skyMid: "#1d6484", horizon: "#f6d29a", sea: "#27a6bc", seaDeep: "#0a4054", sand: "#f6e0b0", grass: "#5adcb0", grassDark: "#1e8068", cliff: "#d0ae74", hill: "#1a5c6c", hillFar: "#143e4c", accent: "#e8feff", prop: "#d7c08a" },
    server: { skyTop: "#0a081c", skyMid: "#2c286c", horizon: "#a08ae8", sea: "#355496", seaDeep: "#10163a", sand: "#d0bc96", grass: "#7894e6", grassDark: "#3e54a0", cliff: "#908ab8", hill: "#262054", hillFar: "#18143a", accent: "#ddd0ff", prop: "#6d78c8" },
    gear: { skyTop: "#180c08", skyMid: "#6e3a1a", horizon: "#f2a850", sea: "#945830", seaDeep: "#462410", sand: "#e8bc76", grass: "#d09844", grassDark: "#7e521e", cliff: "#ae7238", hill: "#5c3218", hillFar: "#3e2010", accent: "#ffe0a4", prop: "#8a5a28" },
    dark: { skyTop: "#0e060a", skyMid: "#401626", horizon: "#bc5060", sea: "#401a28", seaDeep: "#16080e", sand: "#946058", grass: "#743646", grassDark: "#3c1a26", cliff: "#704044", hill: "#281018", hillFar: "#180a10", accent: "#ffb0bc", prop: "#4a2030" },
    kernel: { skyTop: "#020e16", skyMid: "#0c3848", horizon: "#56dcc8", sea: "#105464", seaDeep: "#04262e", sand: "#9adccc", grass: "#44dcc8", grassDark: "#187e76", cliff: "#52b0a6", hill: "#0c404c", hillFar: "#062830", accent: "#9dfff4", prop: "#2a8c84" },
  };

  let zoneId = "file";
  let virus = 8;
  let width = 0;
  let height = 0;
  let standY = 0;
  let skyFloor = 0;
  const stars = Array.from({ length: 120 }, (_, i) => ({
    x: ((i * 97) % 1000) / 1000,
    y: ((i * 53) % 420) / 1000,
    r: 0.4 + (i % 5) * 0.26,
    tw: (i % 9) * 0.35,
  }));
  const motes = Array.from({ length: 34 }, (_, i) => ({
    x: ((i * 61) % 100) / 100,
    y: 0.12 + ((i * 37) % 52) / 100,
    s: 1 + (i % 3),
    sp: 0.02 + (i % 5) * 0.01,
  }));
  const speckles = Array.from({ length: 42 }, (_, i) => ({
    x: ((i * 47) % 100) / 100 - 0.5,
    y: ((i * 29) % 100) / 100 - 0.45,
    r: 1.2 + (i % 3),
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
    const consoleEl = document.querySelector(".console");
    const mobile = width < 980;
    if (!arena) {
      standY = Math.round(height * 0.7);
      skyFloor = 72;
    } else {
      const arenaBox = arena.getBoundingClientRect();
      let floor = arenaBox.bottom;
      if (!mobile && consoleEl) floor = consoleEl.getBoundingClientRect().top - 28;
      standY = Math.round(floor - (mobile ? 66 : 8));
      standY = Math.max(standY, Math.round(arenaBox.top + (mobile ? 210 : 300)));
      standY = Math.min(standY, Math.round(height - (mobile ? 168 : 132)));
      skyFloor = Math.round(Math.max(56, arenaBox.top));
      const local = Math.max(190, Math.round(standY - arenaBox.top));
      document.documentElement.style.setProperty("--stand-local", local + "px");
    }
    document.documentElement.style.setProperty("--stand-y", standY + "px");
  }

  function horizonY() {
    const lift = width < 980 ? 146 : 214;
    return Math.max(height * 0.4, standY - lift);
  }

  function drawSky(p, t) {
    const horizon = horizonY();
    const g = ctx.createLinearGradient(0, 0, 0, horizon + 50);
    g.addColorStop(0, p.skyTop);
    g.addColorStop(0.48, p.skyMid);
    g.addColorStop(1, p.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, width, height);

    const sunWash = ctx.createRadialGradient(width * 0.7, horizon - 10, 16, width * 0.7, horizon, width * 0.5);
    sunWash.addColorStop(0, "rgba(255, 220, 160, 0.34)");
    sunWash.addColorStop(1, "rgba(255, 220, 160, 0)");
    ctx.fillStyle = sunWash;
    ctx.fillRect(0, 0, width, horizon + 90);

    stars.forEach((star) => {
      const alpha = 0.18 + Math.sin(t * 1.5 + star.tw) * 0.18;
      ctx.fillStyle = `rgba(232, 246, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x * width, 8 + star.y * Math.max(70, horizon * 0.62), star.r, 0, Math.PI * 2);
      ctx.fill();
    });

    const mobile = width < 980;
    const mx = width * (mobile ? 0.8 : 0.78);
    const my = skyFloor + (mobile ? 28 : 18);
    const radius = mobile ? 12 : 18;
    const glow = ctx.createRadialGradient(mx, my, 4, mx, my, mobile ? 54 : 78);
    glow.addColorStop(0, "rgba(255, 250, 240, 0.95)");
    glow.addColorStop(0.3, "rgba(255, 220, 170, 0.24)");
    glow.addColorStop(1, "rgba(255, 220, 170, 0)");
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, mobile ? 54 : 78, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#fff8ee";
    ctx.beginPath();
    ctx.arc(mx, my, radius, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 5; i += 1) {
      const cx = ((t * (7 + i) + i * 260) % (width + 300)) - 120;
      const cy = skyFloor + 18 + i * 18;
      ctx.fillStyle = "rgba(255,255,255,0.07)";
      ctx.beginPath();
      ctx.ellipse(cx, cy, 90 + i * 10, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 40, cy + 5, 48, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHills(p) {
    const horizon = horizonY();
    ctx.fillStyle = p.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 10);
    ctx.quadraticCurveTo(width * 0.1, horizon - 58, width * 0.24, horizon - 10);
    ctx.quadraticCurveTo(width * 0.38, horizon + 16, width * 0.52, horizon - 36);
    ctx.quadraticCurveTo(width * 0.72, horizon - 78, width, horizon - 8);
    ctx.lineTo(width, horizon + 36);
    ctx.lineTo(0, horizon + 36);
    ctx.fill();

    ctx.fillStyle = p.hill;
    ctx.beginPath();
    ctx.moveTo(0, horizon + 22);
    ctx.quadraticCurveTo(width * 0.16, horizon - 22, width * 0.32, horizon + 8);
    ctx.quadraticCurveTo(width * 0.5, horizon + 40, width * 0.68, horizon + 2);
    ctx.quadraticCurveTo(width * 0.86, horizon - 28, width, horizon + 18);
    ctx.lineTo(width, horizon + 54);
    ctx.lineTo(0, horizon + 54);
    ctx.fill();

    ctx.fillStyle = "rgba(8, 20, 28, 0.28)";
    ctx.beginPath();
    ctx.ellipse(width * 0.18, horizon + 28, 46, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(width * 0.84, horizon + 24, 58, 12, 0, 0, Math.PI * 2);
    ctx.fill();

    const haze = ctx.createLinearGradient(0, horizon - 24, 0, horizon + 56);
    haze.addColorStop(0, "rgba(255, 220, 180, 0)");
    haze.addColorStop(1, "rgba(8, 24, 36, 0.16)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, horizon - 24, width, 80);
  }

  function drawSea(p, t) {
    const top = horizonY() + 16;
    const sea = ctx.createLinearGradient(0, top, 0, height);
    sea.addColorStop(0, p.sea);
    sea.addColorStop(0.38, p.seaDeep);
    sea.addColorStop(1, "#031018");
    ctx.fillStyle = sea;
    ctx.fillRect(0, top, width, height - top);

    const shine = ctx.createLinearGradient(width * 0.52, top, width * 0.82, top + 110);
    shine.addColorStop(0, "rgba(255, 230, 180, 0.18)");
    shine.addColorStop(1, "rgba(255, 230, 180, 0)");
    ctx.fillStyle = shine;
    ctx.fillRect(width * 0.42, top, width * 0.46, 120);

    ctx.lineWidth = 1.15;
    for (let row = 0; row < 12; row += 1) {
      const depth = row / 11;
      ctx.strokeStyle = `rgba(220, 248, 255, ${0.2 - depth * 0.12})`;
      ctx.beginPath();
      const y = top + 8 + row * (11 + depth * 10);
      for (let x = 0; x <= width; x += 12) {
        const yy = y + Math.sin(x * 0.015 + t * (1.05 + depth) + row) * (1.5 + depth * 2.4);
        if (x === 0) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }

  function drawIsland(p, t) {
    const mobile = width < 980;
    const cx = width * 0.5;
    const gy = standY - (mobile ? 14 : 22);
    const rx = Math.min(width * (mobile ? 0.48 : 0.34), mobile ? 204 : 470);
    const ry = mobile ? 58 : 86;

    ctx.fillStyle = "rgba(2, 10, 16, 0.38)";
    ctx.beginPath();
    ctx.ellipse(cx, gy + ry * 0.95, rx * 1.12, ry * 0.7, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = p.cliff;
    ctx.beginPath();
    ctx.ellipse(cx, gy + ry * 0.42, rx, ry * 1.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(40, 22, 10, 0.28)";
    ctx.beginPath();
    ctx.ellipse(cx, gy + ry * 0.62, rx * 0.98, ry * 0.62, 0, 0, Math.PI);
    ctx.fill();
    ctx.strokeStyle = "rgba(60, 32, 16, 0.22)";
    ctx.lineWidth = 1;
    for (let i = -4; i <= 4; i += 1) {
      const x = cx + i * rx * 0.16;
      ctx.beginPath();
      ctx.moveTo(x, gy + ry * 0.28);
      ctx.lineTo(x + (i % 2 ? 4 : -3), gy + ry * 0.78);
      ctx.stroke();
    }

    ctx.fillStyle = p.sand;
    ctx.beginPath();
    ctx.ellipse(cx, gy + 10, rx * 0.99, ry * 0.98, 0, 0, Math.PI * 2);
    ctx.fill();

    const grass = ctx.createLinearGradient(0, gy - ry, 0, gy + ry * 0.72);
    grass.addColorStop(0, p.grass);
    grass.addColorStop(1, p.grassDark);
    ctx.fillStyle = grass;
    ctx.beginPath();
    ctx.ellipse(cx, gy - 4, rx * 0.86, ry * 0.78, 0, 0, Math.PI * 2);
    ctx.fill();

    speckles.forEach((spot) => {
      if (spot.x * spot.x * 1.4 + spot.y * spot.y > 0.22) return;
      ctx.fillStyle = spot.r > 2.4 ? "rgba(255,255,255,0.1)" : "rgba(8, 60, 36, 0.16)";
      ctx.beginPath();
      ctx.ellipse(cx + spot.x * rx * 1.15, gy + spot.y * ry * 0.9, spot.r * 1.6, spot.r, 0, 0, Math.PI * 2);
      ctx.fill();
    });

    ctx.fillStyle = "rgba(255,255,255,0.1)";
    ctx.beginPath();
    ctx.ellipse(cx - rx * 0.06, gy - ry * 0.3, rx * 0.36, ry * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = `rgba(236, 252, 255, ${0.34 + Math.sin(t * 1.7) * 0.1})`;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cx, gy + 12, rx * 1.015, ry * 1.02, 0, Math.PI * 0.06, Math.PI * 0.94);
    ctx.stroke();

    const scale = mobile ? 0.78 : 1.12;
    drawTree(cx - rx * 0.74, gy + 4, scale, p);
    drawTree(cx + rx * 0.72, gy + 1, scale * 0.88, p);
    drawTree(cx - rx * 0.52, gy - ry * 0.18, scale * 0.62, p);
    drawBush(cx - rx * 0.34, gy + ry * 0.28, p);
    drawBush(cx + rx * 0.3, gy + ry * 0.32, p);
    drawBush(cx + rx * 0.5, gy + ry * 0.18, p);
    drawProps(cx, gy, rx, ry, p);
  }

  function drawTree(x, y, scale, p) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.fillStyle = "rgba(0,0,0,0.22)";
    ctx.beginPath();
    ctx.ellipse(0, 22, 20, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#5a3c28";
    ctx.fillRect(-4.5, -6, 9, 30);
    ctx.fillStyle = "#3e281c";
    ctx.fillRect(-1.5, -6, 2.2, 30);
    ctx.fillStyle = p.grassDark;
    ctx.beginPath();
    ctx.ellipse(0, -18, 22, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.grass;
    ctx.beginPath();
    ctx.ellipse(-9, -28, 14, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(9, -26, 13, 12, 0, 0, Math.PI * 2);
    ctx.ellipse(0, -38, 12, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.16)";
    ctx.beginPath();
    ctx.ellipse(-7, -34, 5, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawBush(x, y, p) {
    ctx.fillStyle = p.grassDark;
    ctx.beginPath();
    ctx.ellipse(x, y, 16, 8, 0, 0, Math.PI * 2);
    ctx.ellipse(x + 12, y + 2, 12, 7, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.grass;
    ctx.beginPath();
    ctx.ellipse(x - 2, y - 3, 9, 5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawProps(cx, gy, rx, ry, p) {
    if (zoneId === "coast") {
      ctx.fillStyle = p.prop;
      ctx.beginPath();
      ctx.ellipse(cx - rx * 0.18, gy + ry * 0.4, 18, 8, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + rx * 0.16, gy + ry * 0.44, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (zoneId === "server") {
      ctx.fillStyle = p.prop;
      ctx.fillRect(cx - rx * 0.2, gy - 36, 8, 42);
      ctx.fillRect(cx + rx * 0.14, gy - 28, 7, 34);
      ctx.fillStyle = p.accent;
      ctx.globalAlpha = 0.6;
      ctx.fillRect(cx - rx * 0.2, gy - 42, 8, 6);
      ctx.fillRect(cx + rx * 0.14, gy - 34, 7, 6);
      ctx.globalAlpha = 1;
    } else if (zoneId === "gear") {
      ctx.strokeStyle = p.prop;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx + rx * 0.16, gy + 2, 14, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx + rx * 0.16, gy + 2, 5, 0, Math.PI * 2);
      ctx.stroke();
    } else if (zoneId === "dark") {
      ctx.fillStyle = p.prop;
      ctx.beginPath();
      ctx.moveTo(cx - rx * 0.18, gy + 10);
      ctx.lineTo(cx - rx * 0.12, gy - 28);
      ctx.lineTo(cx - rx * 0.04, gy + 10);
      ctx.fill();
    } else if (zoneId === "kernel") {
      ctx.strokeStyle = p.accent;
      ctx.globalAlpha = 0.5;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(cx, gy - 10, rx * 0.3, ry * 0.24, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  }

  function drawMotes(p, t) {
    motes.forEach((mote, i) => {
      const x = ((mote.x + t * mote.sp) % 1) * width;
      const y = skyFloor + 16 + mote.y * Math.max(140, standY - skyFloor - 30) + Math.sin(t + i) * 8;
      ctx.globalAlpha = 0.3;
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
