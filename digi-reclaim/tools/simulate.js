// Plays a full run headlessly with the real game code and prints when milestones land.
// Usage: node tools/simulate.js [runs] [maxHours]
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const files = {};
const loadJson = (f) => (files[f] = files[f] || JSON.parse(read(f)));

function stub() {
  const classes = new Set();
  const el = {
    dataset: {}, style: { setProperty() {} }, children: [], classList: {
      add: (...c) => c.forEach((x) => classes.add(x)), remove: (...c) => c.forEach((x) => classes.delete(x)),
      toggle: (c, on) => (on ? classes.add(c) : classes.delete(c)), contains: (c) => classes.has(c),
    },
    setAttribute() {}, getAttribute() {}, appendChild() {}, remove() {}, addEventListener() {},
    querySelector: () => null, querySelectorAll: () => [], getBoundingClientRect: () => ({}),
    textContent: "", innerHTML: "", childElementCount: 99, offsetWidth: 0,
  };
  return el;
}

async function run(maxHours, seed) {
  let now = 1.8e12;
  let rng = seed;
  const math = Object.create(Math);
  math.random = () => ((rng = (rng * 1664525 + 1013904223) >>> 0) / 4294967296);
  const els = {};
  const get = (id) => (els[id] = els[id] || stub());
  get("modal").classList.add("hidden");
  get("drawer").classList.add("hidden");
  const store = {};
  const ctx = {
    console, Math: math, Promise, JSON, Object, Array, Set, Map, Number, String, Error, RegExp, Infinity, isFinite,
    Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])); } static now() { return now; } },
    document: { getElementById: get, querySelector: () => null, querySelectorAll: () => [], createElement: stub, body: stub(), addEventListener() {} },
    localStorage: { getItem: (k) => store[k] || null, setItem() {}, removeItem() {} },
    setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, requestAnimationFrame() {}, addEventListener() {},
    fetch: async (u) => ({ ok: true, json: async () => loadJson(u) }),
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  for (const f of ["numbers", "content", "story", "catalog", "save"]) vm.runInContext(read(`js/${f}.js`), ctx);
  const src = read("js/game.js").replace(/\n  boot\(\);\n\}\)\(\);\s*$/, `
  renderResources = renderGoals = renderMap = renderStage = renderSide = mountSprites = refreshCombatUi = toast = floatGain = updateTip = refreshLive = refreshDock = () => {};
  openModal = closeModal = () => {};
  render = () => { checkGoals(); if (!fight) spawnFoe(); };
  globalThis.G = { init: async () => { catalog = await DigiCatalog.loadCatalog(); state = defaultState(); normalizeState(); state.settings.skipScenes = true; state.settings.story = false; hatch(); },
    step(dt) { lastTick = Date.now() - dt * 1000; tick(); },
    get s() { return state; }, get f() { return fight; },
    act: { train, canEvolve, applyEvolve: (i) => { tryEvolve(); return applyEvolve(i); }, convert, readyScans, autoEquip, travel, buyBuilding, buySlot, slotCost, clean, toFront, teamPower, bossNeed, dataRate, evolveCost, nextTier, movePartner, partnerPower, catalog: () => catalog, BUILDINGS, ZONES } };
})();`);
  vm.runInContext(src, ctx);
  const G = ctx.G;
  await G.init();
  const A = G.act;
  const log = [];
  const mark = (m, t) => log.push(`${m}@${(t / 60).toFixed(0)}m`);
  let t = 0;
  let best = 0;
  let losses = 0;
  while (t < maxHours * 3600 && G.s.run.best < 30) {
    for (let i = 0; i < 4; i += 1) { now += 250; G.step(0.25); }
    t += 1;
    const s = G.s;
    if (s.run.best > best) {
      best = s.run.best;
      A.autoEquip();
      if (process.env.LEVELS) mark(`d${best}`, t);
      if (best % 5 === 0) { mark(`Z${best / 5}`, t); if (best < 30) A.travel(A.ZONES[best / 5].id); }
    }
    if (t % 5) continue;
    if (!process.env.NOCONVERT) for (const id of A.readyScans()) A.convert(id);
    // Keep the strongest partners in the party.
    const lead = s.partners[0];
    if (A.canEvolve(lead)) {
      const tier = A.nextTier(lead);
      await A.applyEvolve(0);
      mark(tier, t);
    }
    if (s.partners.length < s.slots && s.bank.length) {
      const b = s.bank.slice().sort((x, y) => A.partnerPower(y) - A.partnerPower(x))[0];
      A.movePartner("withdraw", b.uid);
    }
    if (s.zones[s.zoneId].virus > 40) A.clean(false);
    const cost = A.evolveCost(lead);
    if (!isFinite(cost) || s.data < cost * 0.5 || A.teamPower() < A.bossNeed(s.run.best)) {
      A.train(true);
      for (const b of A.BUILDINGS) if (b.cost.code || s.data > 0) A.buyBuilding(b.id, false);
    }
    if (t % (process.env.LEVELS ? 300 : 1800) === 0) mark(`[d${s.run.best} ${lead.stage} w${lead.wins} $${Math.round(s.data)} tr${s.run.train} n${s.partners.length} ${(A.teamPower() / A.bossNeed(s.run.best)).toFixed(2)}]`, t);
  }
  losses = G.s.stats.losses;
  return `${log.join(" ")} | end d${G.s.run.best} ${(t / 60).toFixed(0)}m losses ${losses} team ${G.s.partners.length}`;
}

(async () => {
  const runs = Number(process.argv[2]) || 2;
  const hours = Number(process.argv[3]) || 6;
  for (let i = 0; i < runs; i += 1) console.log(await run(hours, 1234 + i * 77));
})();
