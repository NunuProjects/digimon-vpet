(function () {
  const $ = (id) => document.getElementById(id);
  const fmt = (v) => DigiNumbers.format(v, state.settings.numbers);
  const STAGE_MULT = { baby: 1, baby2: 12, rookie: 180, champion: 3200, ultimate: 72000, mega: 2100000, ultra: 25000000, armor: 4800, hybrid: 90000, unknown: 40 };
  const STAGE_POWER = { baby: 10, baby2: 30, rookie: 100, champion: 300, ultimate: 1000, mega: 3000, ultra: 6000, armor: 400, hybrid: 1200, unknown: 50 };
  const LINE = ["baby", "baby2", "rookie", "champion", "ultimate", "mega", "ultra"];
  const NEXT_STAGE = { baby: "baby2", baby2: "rookie", rookie: "champion", champion: "ultimate", ultimate: "mega", mega: "ultra" };
  // What a partner needs to reach each stage. Wins count only in the current form.
  const GATES = {
    baby2: { cost: 150, sync: 10, wins: 0, levels: 0 },
    rookie: { cost: 4000, sync: 20, wins: 30, levels: 3 },
    champion: { cost: 250000, sync: 35, wins: 65, levels: 7 },
    ultimate: { cost: 9000000, sync: 45, wins: 75, levels: 12 },
    mega: { cost: 500000000, sync: 55, wins: 120, levels: 17 },
    ultra: { cost: 8000000000, sync: 80, wins: 120, levels: 25 },
  };
  const JOBS = ["striker", "guard", "scout", "farmer"];
  const JOB_INFO = { striker: "+15% Data, +15% power", guard: "+25% power, more Energy", scout: "Faster Sync, +10% crit chance", farmer: "More Code" };
  const ITEM_JOB = { sparkchip: "striker", dawncrest: "guard", calmribbon: "farmer", glowseed: "scout" };
  const PERSONALITY_JOB = { eager: "striker", bold: "guard", curious: "scout", sleepy: "farmer", gentle: "farmer", picky: "scout", steady: "guard", stubborn: "striker" };
  const LEVELS = 5;
  const KILLS = 5;
  const FOE_SECONDS = 8;
  const FOE_TIME = 15;
  const BOSS_TIME = 30;
  const TRAIN_PER_LEVEL = 4;
  const TRAIN_GAIN = 1.04;
  // Scan percent gained each time a Digimon of this stage is faced.
  const SCAN_RATE = { baby: 5, baby2: 5, rookie: 4, champion: 3, ultimate: 2, mega: 1, armor: 3, hybrid: 2, unknown: 4 };
  const SCAN_MAX = 200;
  const BEATS = { Vaccine: "Virus", Virus: "Data", Data: "Vaccine" };
  const MECHS = [
    { id: "shield", name: "Shield", info: "break it with taps or Special", hp: 0.85 },
    { id: "regen", name: "Regen", info: "Special seals its healing", hp: 0.85 },
    { id: "enrage", name: "Enrage", info: "clock speeds up below half HP", hp: 0.8 },
  ];
  const SPECIALS = {
    Vaccine: ["Holy Burst", "Radiant Lance", "Solar Flare", "Aegis Strike"],
    Virus: ["Dark Crusher", "Venom Surge", "Abyss Claw", "Corrupt Wave"],
    Data: ["Frost Nova", "Gale Cutter", "Tidal Crash", "Thorn Storm"],
    Free: ["Meteor Rush", "Primal Roar", "Star Breaker", "Wild Impact"],
  };
  const PERKS = [
    { id: "might", name: "Courage", cost: 2, max: 10, info: "+15% team power." },
    { id: "shortcut", name: "Shortcut", cost: 4, max: 3, info: "One fewer fight before each boss." },
    { id: "clock", name: "Extra Time", cost: 3, max: 4, info: "+5 seconds on the boss timer." },
    { id: "scan", name: "Deep Scan", cost: 4, max: 4, info: "+50% scan data from every source." },
    { id: "charge", name: "Overcharge", cost: 3, max: 4, info: "Special charges 1.5 seconds faster." },
    { id: "luck", name: "Fortune", cost: 3, max: 3, info: "+2% chance of rare encounters." },
  ];
  const DAILY_RULES = [
    { name: "Vaccine Surge", attr: "Vaccine", info: "Vaccine partners deal double damage." },
    { name: "Virus Outbreak", attr: "Virus", info: "Virus partners deal double damage." },
    { name: "Data Storm", attr: "Data", info: "Data partners deal double damage." },
    { name: "Overload", special: true, info: "Special moves deal double damage." },
  ];
  const FUSIONS = [
    ["wargreymon", "metalgarurumon", "omnimon"],
    ["blackwargreymon", "metalgarurumonblack", "omnimonzwart"],
    ["blitzgreymon", "cresgarurumon", "omnimonalters"],
    ["exveemon", "stingmon", "paildramon"],
    ["aquilamon", "gatomon", "silphymon"],
    ["ankylomon", "angemon", "shakkoumon"],
    ["angewomon", "ladydevimon", "mastemon"],
    ["kimeramon", "machinedramon", "millenniummon"],
    ["bancholeomon", "darkdramon", "chaosmon"],
    ["slayerdramon", "breakdramon", "examon"],
    ["apollomon", "dianamon", "gracenovamon"],
    ["alphamon", "ouryumon", "alphamonouryuken"],
    ["siriusmon", "arcturusmon", "proximamon"],
    ["imperialdramonfightermode", "omnimon", "imperialdramonpaladinmode"],
  ];

  const ZONES = [
    { id: "file", name: "File Island", short: "File", unlock: true, bias: "data", wild: ["baby2", "rookie"], boss: "devimon", par: [12, 280], foes: ["baby", "baby2", "rookie"], minibosses: ["kuwagamon", "shellmon", "meramon", "ogremon"], natives: ["botamon", "agumon", "gabumon", "patamon", "piyomon", "tailmon", "palmon", "tentomon", "gomamon"] },
    { id: "coast", name: "Folder Coast", short: "Coast", unlock: false, bias: "code", wild: ["champion"], boss: "dragomon", par: [700, 4500], foes: ["rookie", "champion"], minibosses: ["coelamon", "seadramon", "gesomon", "ebidramon"], natives: ["gomamon", "ikkakumon", "seadramon", "whamon", "scorpiomon"] },
    { id: "server", name: "Server Continent", short: "Server", unlock: false, bias: "energy", wild: ["champion", "ultimate"], boss: "machinedramon", par: [9000, 45000], foes: ["champion", "ultimate"], minibosses: ["kokatorimon", "tankmon", "datamon", "megadramon"], natives: ["greymon", "garurumon", "angemon", "kabuterimon", "birdramon", "togemon", "andromon", "datamon"] },
    { id: "gear", name: "Gear Savannah", short: "Gear", unlock: false, bias: "code", wild: ["ultimate"], boss: "piedmon", par: [90000, 420000], foes: ["ultimate", "mega"], minibosses: ["triceramon", "mammothmon", "skullgreymon", "puppetmon"], natives: ["metalgreymon", "weregarurumon", "angewomon", "lillymon", "etemon", "okuwamon"] },
    { id: "dark", name: "Dark Area", short: "Dark", unlock: false, bias: "energy", wild: ["mega"], boss: "venommyotismon", par: [1100000, 4500000], foes: ["ultimate", "mega"], minibosses: ["phantomon", "myotismon", "ladydevimon", "marinedevimon"], natives: ["wargreymon", "metalgarurumon", "magnadramon", "myotismon", "ladydevimon", "skullgreymon"] },
    { id: "kernel", name: "Kernel Depths", short: "Kernel", unlock: false, bias: "data", wild: ["mega"], boss: "apocalymon", par: [7000000, 17000000], foes: ["mega"], minibosses: ["barbamon", "lilithmon", "creepymon", "millenniummon"], natives: ["rapidmon", "seraphimon", "gallantmon", "alphamon", "imperialdramondragonmode"] },
  ];

  const BUILDINGS = [
    { id: "farm", name: "Server Farm", cost: { data: 80 }, info: "Generates Code and boosts Code income by 10%." },
    { id: "chamber", name: "Digivolution Chamber", cost: { data: 150 }, max: 8, info: "Digivolution costs 5% less Data." },
    { id: "scanner", name: "Scanner", cost: { data: 60 }, max: 10, info: "Converted Digimon get 2% more power and income." },
    { id: "node", name: "Network Node", cost: { code: 40 }, info: "+10% Data income." },
    { id: "firewall", name: "Firewall", cost: { code: 70 }, max: 6, info: "Virus spreads 10% slower." },
    { id: "hatchery", name: "Hatchery", cost: { code: 90 }, max: 10, info: "Partners gain Sync 15% faster." },
    { id: "bank", name: "DigiBank", cost: { code: 50 }, max: 10, info: "Stored Digimon earn 3% of their Data income." },
    { id: "digifarm", name: "DigiFarm", cost: { data: 120 }, info: "+10% Data income." },
    { id: "arena", name: "Training Arena", cost: { code: 120 }, max: 15, info: "+10% battle power." },
  ];

  let catalog = null;
  let sprites = [];
  let mountToken = 0;
  let state = null;
  let lastTick = Date.now();
  let combo = 0;
  let comboUntil = 0;
  let activeTab = "party";
  let modalSprites = [];
  let modalToken = 0;
  let evolveOptions = [];
  let evolving = false;
  let toastTimer = 0;
  let zonePools = {};
  let fight = null;
  let foeSprite = null;
  let foeToken = 0;
  let charge = 0;
  let daily = null;

  function uid() {
    return "p" + Math.random().toString(36).slice(2, 9);
  }

  function defaultState() {
    return {
      version: 1,
      started: false,
      seenOpening: false,
      data: 0,
      code: 0,
      energy: 12,
      clickPower: 1,
      slots: 1,
      partners: [],
      bank: [],
      egg: true,
      zoneId: "file",
      zones: Object.fromEntries(ZONES.map((z) => [z.id, { unlocked: !!z.unlock, virus: z.id === "file" ? 8 : 0, cleaned: 0, rivalDown: false, spire: false }])),
      buildings: {},
      scans: {},
      guide: {},
      prosperity: 0,
      license: 0,
      aptitudePeak: 0,
      crests: 0,
      generation: 1,
      kernel: 0,
      world: 1,
      weather: rollWeather(),
      alignment: { moral: 0, harmony: 0, wrath: 0 },
      settings: { mute: false, skipScenes: false, numbers: "short", confirmPrestige: true, paused: false, autoRetry: true, autoSpecial: true },
      goals: {},
      stats: { wins: 0, losses: 0, recruits: 0, peak: 0, rift: 0, bestRift: 0 },
      trophies: {},
      claimed: {},
      scanV2: true,
      audioV1: true,
      bonds: {}, ach: {}, tips: {}, sets: {}, cleared: {}, chips: [], trips: [], presets: [], title: "",
      perks: {},
      crestSpent: 0,
      hunt: null,
      dailyDone: "",
      run: { best: 0, depth: 0, kills: 0, farm: false, train: 0 },
      lastSeen: Date.now(),
      rebootAt: Date.now() + 8 * 60 * 1000,
      toast: "",
    };
  }

  function rollWeather() {
    const list = [
      { id: "coast-code", text: "Folder Coast weather: Code up" },
      { id: "virus-energy", text: "Virus fights drop extra Energy" },
      { id: "file-data", text: "File Island weather: Data up" },
    ];
    return list[Math.floor(Math.random() * list.length)];
  }

  function speciesOf(id) {
    const key = catalog.resolve(id) || id;
    return catalog.species[key];
  }

  function partnerName(p) {
    if (p.nick) return p.nick;
    const s = speciesOf(p.species);
    return (s && s.name) || p.species;
  }

  function livePartners() {
    return state.partners.filter(Boolean);
  }

  function tierOf(p) {
    return p.ultra ? "ultra" : p.stage;
  }

  function tierName(tier) {
    return tier === "ultra" ? "Mega+" : (catalog.gameStage[tier] || tier);
  }

  function tierRank(tier) {
    if (tier === "armor") return 3;
    if (tier === "hybrid") return 4;
    return Math.max(0, LINE.indexOf(tier));
  }

  function built(id) {
    return state.buildings[id] || 0;
  }

  function bossesDown() {
    return ZONES.filter((z) => state.zones[z.id].rivalDown).length;
  }

  function portrait(id) {
    const spec = speciesOf(id);
    return spec && spec.portrait ? `<img class="thumb" src="${spec.portrait}" alt="" loading="lazy">` : `<span class="thumb"></span>`;
  }

  function toast(text) {
    let node = $("toast");
    if (!node) {
      node = document.createElement("div");
      node.id = "toast";
      node.setAttribute("role", "status");
      document.body.appendChild(node);
    }
    node.textContent = text;
    node.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => node.classList.remove("show"), 3200);
  }

  function freshForm(p) {
    p.wins = 0;
    p.mistakes = 0;
    p.age = 0;
    return p;
  }

  function normalizePartner(p) {
    const spec = speciesOf(p.species);
    if (spec) {
      p.species = spec.id;
      p.stage = spec.stage;
      p.attribute = spec.attribute;
    }
    if (!state.zones[p.zoneId]) p.zoneId = "file";
    if (!/^[a-z0-9]+$/i.test(String(p.uid))) p.uid = uid();
    if (!Array.isArray(p.path)) p.path = [];
    ["wins", "mistakes", "age", "sync", "aptitude", "cam", "talent"].forEach((k) => { p[k] = Number(p[k]) || 0; });
    p.sync = Math.min(100, p.sync);
    if (!JOBS.includes(p.job)) p.job = "striker";
    return p;
  }

  function normalizeState() {
    const base = defaultState();
    state.stats = { ...base.stats, ...(state.stats || {}) };
    state.settings = { ...base.settings, ...(state.settings || {}) };
    state.zones = { ...base.zones, ...(state.zones || {}) };
    ["perks", "goals", "trophies", "claimed", "guide", "scans", "buildings"].forEach((k) => { state[k] = state[k] || {}; });
    ["data", "code", "energy", "slots", "crests", "crestSpent", "generation", "kernel", "world", "clickPower"].forEach((k) => { state[k] = Number(state[k]) || base[k] || 0; });
    state.slots = Math.max(1, Math.min(6, Math.floor(state.slots)));
    if (!ZONES.some((z) => z.id === state.zoneId)) state.zoneId = "file";
    if (!state.weather || typeof state.weather !== "object") state.weather = base.weather;
    state.partners = (state.partners || []).filter((p) => p && speciesOf(p.species)).map(normalizePartner);
    state.bank = (state.bank || []).filter((p) => p && speciesOf(p.species)).map(normalizePartner);
    ZONES.forEach((z, i) => {
      if (state.zones[z.id].rivalDown) {
        state.trophies[z.id] = true;
        if (ZONES[i + 1]) state.zones[ZONES[i + 1].id].unlocked = true;
      }
    });
    if (!state.scanV2) {
      // Older saves handed out a free 100% scan for every owned or boss species.
      state.scans = {};
      state.scanV2 = true;
    }
    const cleared = bossesDown() * LEVELS + (state.zones.kernel.rivalDown ? state.stats.rift : 0);
    if (!state.run || state.run.best < cleared) {
      const zi = Math.max(0, ZONES.findIndex((z) => z.id === state.zoneId));
      const train = (state.run && state.run.train) || 0;
      state.run = { best: cleared, depth: 0, kills: 0, farm: false, train };
      state.run.depth = maxDepthIn(zi);
      state.run.farm = state.run.depth < cleared;
    }
    ["best", "depth", "kills", "train"].forEach((k) => { state.run[k] = Math.max(0, Math.floor(Number(state.run[k]) || 0)); });
    state.run.depth = Math.min(state.run.depth, state.run.best);
    if (state.hunt && !catalog.species[state.hunt]) state.hunt = null;
    initExtras();
    initExtras2();
    initExtras3();
    initExtras4();
    initExtras5();
    if (state.goals.recruit) state.stats.recruits = Math.max(1, state.stats.recruits);
    [...state.partners, ...state.bank].forEach((p) => { state.stats.peak = Math.max(state.stats.peak, tierRank(tierOf(p))); });
    if (state.egg && state.partners.length) {
      // Older saves could leave a kept partner hidden behind an unhatched egg.
      state.bank.push(...state.partners);
      state.partners = [];
    }
  }

  function makePartner(speciesId, extra) {
    const spec = speciesOf(speciesId) || { id: speciesId, stage: "baby", attribute: "Free", personality: "steady" };
    return {
      uid: uid(),
      species: spec.id,
      stage: spec.stage,
      attribute: spec.attribute,
      personality: spec.personality,
      job: PERSONALITY_JOB[spec.personality] || "striker",
      zoneId: "file",
      sync: extra && extra.sync ? extra.sync : 8,
      aptitude: extra && extra.aptitude ? extra.aptitude : 0,
      cam: 0,
      talent: (extra && extra.talent) || 0,
      wins: 0,
      mistakes: 0,
      age: 0,
      path: [],
      locked: false,
      ultra: false,
      scans: 0,
    };
  }

  function partnerRate(p) {
    let v = STAGE_MULT[tierOf(p)] || 1;
    v *= 1 + p.sync / 200;
    v *= 1 + p.aptitude / 100;
    v *= 1 + (p.talent || 0) / 100;
    v *= 1 + chipVal(p, "income") / 100;
    v *= (1 + skill(p, "income") / 100) * (1 + (p.lb || 0) * 0.1) * moodMult(p, "happy", 1.4);
    if (p.job === "striker") v *= 1.15;
    return v;
  }

  function globalMult() {
    return (1 + crestBonus()) * (1 + state.kernel * 0.5) * (1 + bossesDown() * 0.25)
      * (1 + (built("digifarm") + built("node")) * 0.1) * (1 + state.stats.rift * 0.1) * (1 + Math.min(30, state.run.best) * 0.04)
      * (1 + Math.min(1, Math.floor(Object.keys(state.guide).length / 10) * 0.05)) * setBonus("income") * worldIncome();
  }

  // Crests past 100 give diminishing returns.
  const crestBonus = () => Math.min(100, state.crests) * 0.25 + Math.sqrt(Math.max(0, state.crests - 100)) * 2.5;

  function dataRate() {
    let rate = 0;
    livePartners().forEach((p) => {
      let v = partnerRate(p);
      const zone = state.zones[p.zoneId];
      if (zone) v *= Math.max(0.25, 1 - zone.virus / 140);
      if (state.weather.id === "file-data" && p.zoneId === "file") v *= 1.25;
      rate += v;
    });
    if (built("bank")) state.bank.forEach((p) => { rate += partnerRate(p) * 0.03 * built("bank"); });
    rate *= globalMult();
    if (state.burstUntil && Date.now() < state.burstUntil) rate *= 2.5;
    return rate;
  }

  function codeRate() {
    let rate = 0.4 * built("farm");
    livePartners().forEach((p) => {
      const share = p.job === "farmer" ? 1 : p.job === "guard" ? 0.6 : 0.3;
      rate += share * (0.3 + tierRank(tierOf(p)) * 0.5);
    });
    rate *= 1 + built("farm") * 0.1;
    if (state.weather.id === "coast-code") rate *= 1.25;
    if (holds("code")) rate *= 1.15;
    rate *= (1 + lab("code") * 0.15) * (1 + perkG("vault") * 0.08);
    return rate;
  }

  function energyRate() {
    return 0.3 + livePartners().filter((p) => p.job === "guard").length * 0.08;
  }

  function syncRate(p) {
    return 0.06 * (1 + built("hatchery") * 0.15) * (p.job === "scout" ? 1.5 : 1) * (1 + skill(p, "grow") / 100) * moodMult(p, "focused", 1.6);
  }

  function addSync(p, n) {
    p.sync = Math.max(0, Math.min(100, p.sync + n));
  }

  function partnerPower(p) {
    let v = (STAGE_POWER[tierOf(p)] || 10) * (1 + p.sync / 100) * (1 + p.aptitude / 100) * (1 + (p.talent || 0) / 100);
    v *= (1 + chipVal(p, "power") / 100) * ROLE_DMG[roleOf(p)] * rowMult(p) * monBoost(p);
    v *= masteryMult(p);
    if (p.job === "guard") v *= 1.25;
    if (p.job === "striker") v *= 1.15;
    return v;
  }

  // Megas earn Mastery in the last two zones, so steady play always breaks a wall.
  function canMaster(p) {
    return p.stage === "mega";
  }
  const masteryMult = (p) => (p.mastery && canMaster(p) ? 1 + p.mastery / (p.ultra ? 100 : 60) : 1);

  function teamPower() {
    return livePartners().reduce((sum, p) => sum + (allowed(p) ? partnerPower(p) : 0), 0) * extraPower() * Math.pow(TRAIN_GAIN, state.run.train) * (1 + perk("might") * 0.15) * (1 + built("arena") * 0.1) * (1 + state.kernel * 0.2) * worldPower();
  }

  function markGuide(id) {
    const key = catalog.resolve(id) || id;
    if (!catalog.species[key]) return;
    state.guide[key] = true;
  }

  function hasEncountered(id) {
    const key = catalog.resolve(id) || id;
    return !!state.guide[key] || (state.scans[key] || 0) > 0;
  }

  function rememberOwned() {
    if (state.egg) return;
    [...livePartners(), ...(state.bank || [])].forEach((p) => {
      if (p && catalog.species[p.species]) state.guide[p.species] = true;
    });
  }

  function addScan(id, amount) {
    const key = catalog.resolve(id);
    if (!key) return 0;
    const before = state.scans[key] || 0;
    const after = Math.min(SCAN_MAX, before + amount);
    state.scans[key] = after;
    state.guide[key] = true;
    if (before < 100 && after >= 100) toast(`${catalog.species[key].name} reached 100% scan and can be converted.`);
    else if (before < SCAN_MAX && after >= SCAN_MAX) toast(`${catalog.species[key].name} reached 200% scan for the full conversion bonus.`);
    return after - before;
  }

  function scanRate(id) {
    return SCAN_RATE[catalog.species[id].stage] || 1;
  }

  // Percent bonus to power and income: 0 at 100% scan, rising to 50 at 200%.
  function scanGain(id) {
    return Math.round(scanRate(id) * (1 + perk("scan") * 0.5) * (holds("scan") ? 1.25 : 1) * (1 + lab("scan") * 0.25) * (1 + perkG("library") * 0.1));
  }

  function convertBonus(scan) {
    return Math.round(Math.max(0, Math.min(100, scan - 100)) / 2) + built("scanner") * 2;
  }

  function readyScans() {
    return Object.keys(state.scans).filter((id) => state.scans[id] >= 100 && catalog.species[id]);
  }

  function addLicense(n) {
    state.license += n;
  }

  function saveNow() {
    state.lastSeen = Date.now();
    DigiSave.save(state);
    $("save-pip").textContent = "Saved";
  }

  function clearModalSprites() {
    modalToken += 1;
    modalSprites.forEach((s) => s.destroy());
    modalSprites = [];
  }

  function mountModalSprites() {
    const token = modalToken;
    if (!window.DigimonAnimations) return;
    document.querySelectorAll("#modal-body [data-portrait]").forEach(async (host) => {
      try {
        const sprite = await DigimonAnimations.create(host, host.dataset.portrait, { loop: "idle", facing: "left" });
        if (token === modalToken) modalSprites.push(sprite);
        else sprite.destroy();
      } catch (err) {
        host.textContent = "";
      }
    });
  }

  function openModal(title, html) {
    clearModalSprites();
    $("modal-title").textContent = title;
    $("modal-body").innerHTML = html;
    $("modal").classList.remove("hidden", "wide");
    document.body.classList.add("modal-open");
    mountModalSprites();
  }

  function closeModal() {
    clearModalSprites();
    $("modal").classList.add("hidden");
    document.body.classList.remove("modal-open");
  }

  // Sprites survive re-renders, so switching zones or menus doesn't rebuild the team.
  async function mountSprites() {
    const token = ++mountToken;
    const hosts = [...document.querySelectorAll("#partner-stage [data-sprite]"), ...document.querySelectorAll("#party-rail [data-sprite]")];
    const pool = sprites.slice();
    const keep = hosts.map((host) => {
      const i = pool.findIndex((sp) => sp && sp.species === host.getAttribute("data-sprite"));
      return i < 0 ? null : pool.splice(i, 1)[0];
    });
    pool.forEach((sp) => sp.destroy());
    sprites = keep.filter(Boolean);
    const mounted = await Promise.all(hosts.map(async (host, i) => {
      const id = host.getAttribute("data-sprite");
      if (!id || !window.DigimonAnimations) return null;
      const old = keep[i];
      if (old) { old.attach(host); return old; }
      try {
        return await DigimonAnimations.create(host, id, { loop: host.getAttribute("data-loop") || "idle", facing: "right", personality: host.getAttribute("data-personality") });
      } catch (err) {
        host.textContent = id;
        return null;
      }
    }));
    if (token !== mountToken) { mounted.forEach((sp, i) => sp && !keep[i] && sp.destroy()); return; }
    sprites = mounted.filter(Boolean);
    placeLeadPlate.tries = 0;
    watchLeadPlate();
    requestAnimationFrame(() => requestAnimationFrame(placeLeadPlate));
  }

  function watchLeadPlate() {
    const canvas = document.querySelector(".partner-card.lead canvas.digimon-sprite");
    if (!canvas || canvas.dataset.plateWatch) return;
    canvas.dataset.plateWatch = "1";
    const observer = new ResizeObserver(() => placeLeadPlate());
    observer.observe(canvas);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
  }

  function goalList() {
    const st = state.stats;
    const found = Object.keys(state.guide).length;
    const team = livePartners().length;
    const boss = (i) => [`Clear ${ZONES[i].name}`, Math.max(0, state.run.best - i * LEVELS), LEVELS];
    return [
      ["hatch", "Hatch the Digi-Egg", state.started ? 1 : 0, 1],
      ["combo", "Land a 5-click combo", state.goals.combo || st.peak >= 1 ? 1 : 0, 1],
      ["baby2", "Digivolve to In-Training", st.peak, 1],
      ["win3", "Win 3 battles", st.wins, 3],
      ["train", "Train your team", state.run.train || state.run.best ? 1 : 0, 1],
      ["level1", "Clear level 1-1", Math.max(state.run.best, Object.keys(state.trophies).length), 1],
      ["recruit", "Convert a Digimon at 100% scan", st.recruits, 1],
      ["rookie", "Digivolve to Rookie", st.peak >= 2 ? 1 : 0, 1],
      ["boss0", ...boss(0)],
      ["team2", "Have 2 Digimon in your party", team, 2],
      ["champion", "Digivolve to Champion", st.peak >= 3 ? 1 : 0, 1],
      ["guide15", "Discover 15 Digimon", found, 15],
      ["boss1", ...boss(1)],
      ["ultimate", "Digivolve to Ultimate", st.peak >= 4 ? 1 : 0, 1],
      ["boss2", ...boss(2)],
      ["guide40", "Discover 40 Digimon", found, 40],
      ["mega", "Digivolve to Mega", st.peak >= 5 ? 1 : 0, 1],
      ["team4", "Have 4 Digimon in your party", team, 4],
      ["boss3", ...boss(3)],
      ["boss4", ...boss(4)],
      ["ultra", "Reach a Mega+ form", st.peak >= 6 ? 1 : 0, 1],
      ["boss5", ...boss(5)],
      ["rift5", "Clear Rift floor 5", st.bestRift, 5],
      ["guide100", "Discover 100 Digimon", found, 100],
      ["rift15", "Clear Rift floor 15", st.bestRift, 15],
      ["guide250", "Discover 250 Digimon", found, 250],
    ].map(([id, text, have, need]) => ({ id, text, have: Math.min(have, need), need, done: !!state.claimed[id] }));
  }

  function checkGoals() {
    if (!state.started) return;
    livePartners().forEach((p) => { state.stats.peak = Math.max(state.stats.peak, tierRank(tierOf(p))); });
    const fresh = goalList().filter((g) => !g.done && g.have >= g.need);
    if (!fresh.length) return;
    fresh.forEach((g) => {
      state.claimed[g.id] = true;
      state.data += Math.max(20, dataRate() * 45);
      state.code += Math.max(10, codeRate() * 45);
    });
    toast(fresh.length > 1 ? `${fresh.length} objectives complete! Bonus Data and Code.` : `Objective complete: ${fresh[0].text}. Bonus Data and Code!`);
    renderGoals();
  }

  function renderResources() {
    const host = $("resources");
    if (!host.firstElementChild) {
      host.innerHTML = [["data", "Data"], ["code", "Code"], ["energy", "Energy"]].map(([cls, label]) =>
        `<button type="button" class="res ${cls}" data-inspect="${cls}"><span>${label}</span><strong></strong><em></em></button>`).join("");
    }
    [[state.data, dataRate()], [state.code, codeRate()], [state.energy, energyRate()]].forEach(([v, rate], i) => {
      const el = host.children[i];
      setText(el.children[1], fmt(v));
      setText(el.children[2], fmt(rate) + "/s");
    });
    if (renderResources.quiet) return;
    const seen = Object.keys(state.guide).length;
    const total = Object.keys(catalog.species).length;
    const fileNatives = ZONES[0].natives.filter((id) => catalog.species[catalog.resolve(id) || id]);
    const fileSeen = fileNatives.filter((id) => state.guide[catalog.resolve(id) || id]).length;
    $("guide-count").textContent = `Field Guide ${seen} / ${total} · File Island ${fileSeen}/${fileNatives.length || 0}`;
    $("weather-line").textContent = (titleName() ? titleName() + " · " : "") + (state.weather.text || "");
  }

  function renderGoals() {
    const goals = goalList();
    const next = goals.find((goal) => !goal.done);
    const doneCount = goals.filter((goal) => goal.done).length;
    const html = next
      ? `<b>Objective</b><span>${next.text}${next.need > 1 ? ` (${next.have}/${next.need})` : ""}</span><span class="muted">${doneCount}/${goals.length}</span>`
      : `<b>Objective</b><span>Climb the Rift in Kernel Depths</span><span class="muted">${doneCount}/${goals.length}</span>`;
    if ($("goals").dataset.html !== html) {
      $("goals").dataset.html = html;
      $("goals").innerHTML = html;
    }
  }

  function renderMap() {
    const here = ZONES.findIndex((z) => z.id === state.zoneId);
    const ch = challenge();
    $("zone-map").innerHTML = `<button type="button" id="map-btn" class="zone active" data-x="map">🗺 World map · ${ZONES[here].name}${ch ? ` · ${ch.name}` : ""}</button>`;
    const zone = ZONES.find((z) => z.id === state.zoneId);
    const z = state.zones[zone.id];
    const forecast = z.virus >= 70 ? "critical" : Math.max(0, Math.round((70 - z.virus) / 0.12)) + "s to critical";
    $("zone-detail").innerHTML = `
      <div class="field-copy">
        <h3>${zone.name}</h3>
        <p id="virus-line">Virus ${Math.round(z.virus)} · ${forecast}</p>
        <span class="virus-meter"><i id="virus-fill" style="width:${Math.min(100, z.virus)}%"></i></span>
      </div>
      <div class="row">
        <button type="button" id="train-btn" data-act="train" ${state.egg ? "disabled" : ""}>Train</button>
        <button type="button" id="push-btn" data-act="push" ${state.egg ? "disabled" : ""}>Boss</button>
        <button type="button" id="convert-btn" data-act="scan">Convert</button>
        <button type="button" data-act="talk" ${state.egg ? "disabled" : ""}>Talk</button>
        <button type="button" data-act="clean" class="${z.virus > 55 ? "hint" : ""}">Clean</button>
      </div>`;
    const haze = $("virus-haze");
    if (haze) haze.classList.toggle("hot", z.virus > 55);
    if (window.DigiField) {
      syncWorld.z = null;
      syncWorld();
      window.DigiField.setVirus(z.virus);
    }
  }

  function renderStage() {
    $("egg-stage").classList.toggle("hidden", !state.egg);
    $("partner-stage").classList.toggle("hidden", state.egg);
    document.body.classList.toggle("in-combat", !state.egg);
    $("arena-hint").classList.toggle("hidden", state.egg);
    $("arena-hint").textContent = state.egg ? "" : "Tap your partner to gather Data";
    if ($("party-rail")) {
      const partners = livePartners();
      document.body.classList.toggle("has-party", partners.length > 1 && !state.egg);
      $("party-rail").innerHTML = state.egg ? "" : partners.slice(1).map((p, i) => `
        <div class="party-chip ally ally-${i} ${rowOf(p)}" data-drawer="party" title="${partnerName(p)} · open party">
          <div class="sprite-box" data-sprite="${p.species}" data-personality="${p.personality}" data-loop="battle_idle"></div><span class="hp"><i></i></span>
        </div>`).join("");
    }
    const dockParty = document.querySelector('.dock [data-drawer="party"]');
    refreshDock();
    if (dockParty) dockParty.textContent = `Party ${livePartners().length}/${state.slots}`;
    if (state.egg) {
      $("stage-actions").innerHTML = `<button type="button" class="primary" id="command-hatch">Hatch Egg</button>`;
      const hatchCmd = $("command-hatch");
      if (hatchCmd) hatchCmd.onclick = hatch;
      return;
    }
    $("partner-stage").innerHTML = `<div class="partner-row">${livePartners().slice(0, 1).map((p, i) => `
      <article class="partner-card ${i === 0 ? "lead" : ""}" data-partner="${p.uid}">
        <div class="sprite-box" data-sprite="${p.species}" data-personality="${p.personality}" data-loop="battle_idle"></div>
        <div class="plate">
          <h3>${partnerName(p)}</h3>
          <p>${tierName(tierOf(p))} · ${p.attribute} · ${p.job}</p>
          <span class="hp"><i></i></span>
          <span class="sync"><b style="width:${Math.max(6, Math.min(100, p.sync))}%"></b></span>
        </div>
      </article>`).join("")}</div>`;
    const lead = livePartners()[0];
    const final = lead && !nextTier(lead);
    $("stage-actions").innerHTML = `
      <button type="button" class="primary" data-act="click">Attack</button>
      <button type="button" id="special-btn" data-act="special" title="${lead ? specialName(lead) : ""}">Special</button>
      <button type="button" data-act="evolve" class="${canEvolve(lead) ? "hint" : ""}" ${lead ? "" : "disabled"}>${final ? (lead && fusionsFor(lead).length ? "DNA" : "Max form") : "Digivolve"}</button>
      <button type="button" data-act="reset-path" ${lead && resetTarget(lead) ? "" : "disabled"}>Path Reset</button>
      <button type="button" data-act="burst" title="Spend 8 Energy for 2.5x Data and 1.5x damage for 15s" ${state.energy >= 8 ? "" : "disabled"}>Burst</button>
    `;
  }

  function nextTier(p) {
    if (!p || p.ultra) return null;
    const next = NEXT_STAGE[p.stage];
    return next && catalog.branchesFor(p.species).length ? next : null;
  }

  function evolveCost(partner) {
    const gate = GATES[nextTier(partner)];
    if (!gate) return Infinity;
    return gate.cost * (1 - 0.05 * built("chamber"));
  }

  function gateChecks(p) {
    const gate = GATES[nextTier(p)];
    if (!gate) return [];
    const checks = [
      { label: `${fmt(evolveCost(p))} Data`, have: fmt(state.data), ok: state.data >= evolveCost(p) },
      { label: `${gate.sync} Sync`, have: Math.floor(p.sync), ok: p.sync >= gate.sync },
    ];
    const wins = Math.round(gate.wins * (1 - proto("memory") * 0.2));
    if (wins) checks.push({ label: `${wins} wins in this form (bosses count 5)`, have: p.wins, ok: p.wins >= wins });
    if (gate.levels) checks.push({ label: `Clear level ${depthName(gate.levels - 1)}`, have: `${levelsCleared()}/${gate.levels}`, ok: levelsCleared() >= gate.levels });
    return checks;
  }

  // The first path needs only the stage gate. Other paths ask for something extra,
  // translated from the care rules in the species data.
  function branchCheck(p, to, index) {
    const tier = nextTier(p);
    const gate = GATES[tier];
    if (!gate || index === 0) return null;
    const rule = catalog.ruleFor(p.species, to);
    const rank = LINE.indexOf(tier);
    let kind;
    if (rule.minCareMistakes || rule.maxWinRate) kind = "mistakes";
    else if (rule.minBattles || rule.minTrain || rule.minDiscipline || rule.minWinRate) kind = "wins";
    else if (rule.minHappiness) kind = "sync";
    else if (rule.minAgeMs) kind = "age";
    else if (rule.needItem || rule.maxTrain !== undefined || rule.maxCareMistakes !== undefined) kind = "job";
    else kind = ["job", "wins", "sync", "mistakes"][(index - 1 + p.species.length) % 4];
    if (tier === "baby2" && (kind === "wins" || kind === "mistakes")) kind = index % 2 ? "sync" : "job";
    if (kind === "wins") {
      const need = gate.wins + Math.ceil(gate.wins * 0.5);
      return { label: `${need} wins in this form (${p.wins}/${need})`, ok: p.wins >= need };
    }
    if (kind === "mistakes") {
      const need = 1 + Math.floor(rank / 3);
      return { label: `${need} care mistake${need > 1 ? "s" : ""} (${p.mistakes}/${need})`, ok: p.mistakes >= need, tip: p.mistakes < need };
    }
    if (kind === "sync") {
      const need = Math.min(100, gate.sync + 10);
      return { label: `${need} Sync (${Math.floor(p.sync)}/${need})`, ok: p.sync >= need };
    }
    if (kind === "age") {
      const need = 60 * rank * rank;
      return { label: `${Math.round(need / 60)} min in this form (${Math.min(need / 60, Math.floor(p.age / 60))}/${need / 60})`, ok: p.age >= need };
    }
    const job = ITEM_JOB[rule.needItem] || JOBS[(index + p.species.length) % JOBS.length];
    return { label: `${job[0].toUpperCase() + job.slice(1)} job`, ok: p.job === job };
  }

  function canEvolve(p) {
    return !!nextTier(p) && gateChecks(p).every((c) => c.ok);
  }

  function slotCost() {
    return [0, 5000, 200000, 8000000, 400000000, 15000000000][state.slots] || Infinity;
  }

  function buildCost(def) {
    const scale = Math.pow(def.max ? 3 : 2.2, built(def.id));
    return { data: (def.cost.data || 0) * scale, code: (def.cost.code || 0) * scale };
  }

  function partnerCard(p, i, banked) {
    const gate = GATES[nextTier(p)];
    const head = `<div class="mon-head"><button type="button" class="linkish" data-y="info:${p.species}" aria-label="${partnerName(p)} details">${portrait(p.species)}</button><div>
      <h3>${partnerName(p)} ${!banked && i === 0 ? `<span class="tag">Lead</span>` : ""}${mood(p) ? ` <span title="${MOODS[mood(p)][1]}: ${MOODS[mood(p)][2]}">${MOODS[mood(p)][0]}</span>` : ""}</h3>
      <p class="muted">${p.nick ? catalog.species[p.species].name + " · " : ""}${tierName(tierOf(p))} · ${p.attribute} · Power ${fmt(partnerPower(p))}${p.talent ? ` · <span class="good">+${p.talent}% scan bonus</span>` : ""}${p.mastery && canMaster(p) ? ` · <span class="good">Mastery +${Math.round((masteryMult(p) - 1) * 100)}%</span>` : ""}</p>
      <p class="muted">Sync ${Math.floor(p.sync)} · Wins ${p.wins}${gate && gate.wins ? "/" + Math.round(gate.wins * (1 - proto("memory") * 0.2)) : ""} · Mistakes ${p.mistakes}</p>
      <p class="small"><b class="role ${roleOf(p)}">${ROLES[roleOf(p)].name}</b> ${ROLES[roleOf(p)].info} <span class="muted">${familyOf(p.species)[2]} ${familyOf(p.species)[1]}</span></p>
      ${allowed(p) ? "" : `<p class="bad small">Benched by the Virus only challenge.</p>`}
    </div></div>`;
    const sheet = `<button type="button" class="${skillReady(p) ? "hint" : ""}" data-z="sheet:${p.uid}">${skillReady(p) ? "New skill!" : "Care & skills"}</button>`;
    if (banked) {
      const full = livePartners().length >= partyCap();
      return `<div class="card">${head}<div class="row"><button type="button" data-withdraw="${p.uid}" ${state.egg || onTrip(p) ? "disabled" : ""}>${onTrip(p) ? "On expedition" : full ? "Swap with lead" : "Add to party"}</button>${sheet}</div></div>`;
    }
    const chip = chipOf(p);
    const bond = bestBond(p);
    return `<div class="card">${head}
      <div class="row jobs">${JOBS.map((job) => `<button type="button" class="${p.job === job ? "active" : ""}" data-job="${job}" data-uid="${p.uid}" title="${JOB_INFO[job]}">${job}</button>`).join("")}</div>
      <p class="muted small">${JOB_INFO[p.job]} · Special: ${specialName(p)} ${STATUS[statusOf(p.species)].icon}</p>
      ${bond ? `<p class="small ${bond.v >= BOND_AT ? "good" : "muted"}">Bond with ${partnerName(bond.o)}: ${bond.v >= BOND_AT ? `combo unlocked (${bond.v}/${BOND_MAX})` : `${bond.v}/${BOND_AT} wins to combo`}</p>` : ""}
      <div class="row">
        <button type="button" data-y="row:${p.uid}" title="Front: +10% damage, targeted more. Back: -10% damage, targeted less.">${rowOf(p) === "front" ? "Front row" : "Back row"}</button>
        ${sheet}
        <button type="button" data-x="chips:${p.uid}">${chip ? chipName(chip) : "Equip chip"}</button>
        ${i > 0 ? `<button type="button" data-lead="${p.uid}">Make lead</button>` : ""}
        ${livePartners().length > 1 ? `<button type="button" data-store="${p.uid}">Send to DigiBank</button>` : ""}
      </div></div>`;
  }

  function renderSide() {
    renderSideBody();
    document.querySelectorAll('input[data-filter]').forEach((el) => { el.value = filters[el.dataset.filter.split(":")[0]].q; });
    const msg = $("social-msg");
    if (msg) msg.textContent = social.msg;
  }

  function renderSideBody() {
    if (sub[activeTab] && !isOpen(sub[activeTab])) sub[activeTab] = GROUPS[activeTab][0][0];
    document.querySelectorAll("#side-tabs button").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === activeTab));
    if ($("drawer").classList.contains("hidden")) return;
    if (activeTab === "online") { $("side-body").innerHTML = onlineHtml(); return; }
    if (renderExtraTab()) return;
    if (activeTab === "party") {
      const goals = goalList().filter((g) => !g.done).slice(0, 3);
      $("side-body").innerHTML = `
        <h4 class="side-title">Party ${livePartners().length}/${partyCap()}</h4>
        ${state.egg ? "" : synHtml()}${helperHtml()}${livePartners().map((p, i) => partnerCard(p, i, false)).join("") || `<p class="muted">Hatch your egg first.</p>`}
        ${presetsHtml()}
        <h4 class="side-title">DigiBank · ${state.bank.length}</h4>
        ${state.bank.length > 3 || filtering(filters.bank) ? filterHtml("bank") : ""}<div id="results-bank" class="results">${bankResults()}</div>
        <div class="card"><h3>Next objectives</h3>
          ${goals.map((g) => `<p>${g.text}${g.need > 1 ? ` <span class="muted">(${g.have}/${g.need})</span>` : ""}</p>`).join("") || "<p>All objectives complete. Keep climbing the Rift.</p>"}
          <p class="muted small">Team power ${fmt(teamPower())} · Training ${state.run.train}/${trainCap()} · Income bonus x${globalMult().toFixed(2)}</p>
          <button type="button" data-act="train-max">Train max (+4% power each)</button>
          ${state.slots < 6 ? `<button type="button" data-act="buy-slot">Buy slot · ${fmt(slotCost())} Data</button>` : ""}
          <button type="button" data-act="clean-all">Clean all zones</button>
        </div>
`;
    } else if (activeTab === "guide") {
      const all = Object.keys(catalog.species);
      const found = all.filter((id) => state.guide[id]);
      $("side-body").innerHTML = `<p class="muted small">Discovered ${found.length} of ${all.length}. Every 10 discoveries add 5% Data income, up to 100%. Tap a Digimon for details.</p>
        <p class="muted small">Each encounter adds scan data: Baby 5%, Rookie 4%, Champion 3%, Ultimate 2%, Mega 1%. Convert from 100%. Waiting up to 200% gives up to +50% power and income. Boss wins give 10x, rematches 4x.</p>
        ${wishHtml()}${filterHtml("guide")}<div id="results-guide">${guideResults()}</div>`;
    } else if (activeTab === "build") {
      const alt = { lab: labHtml, forge: forgeHtml, decor: decorHtml, auto: autosHtml }[sub.build];
      if (alt) { $("side-body").innerHTML = subnav("build") + alt(); return; }
      $("side-body").innerHTML = subnav("build") + BUILDINGS.map((b) => {
        const count = built(b.id);
        const cost = buildCost(b);
        const maxed = b.max && count >= b.max;
        return `<div class="card"><h3>${b.name} · ${count}${b.max ? "/" + b.max : ""}</h3>
          <p class="muted small">${b.info}</p>
          ${maxed ? `<p class="muted">Maxed</p>` : `<div class="row"><button type="button" data-build="${b.id}">Build · ${cost.data ? fmt(cost.data) + " Data" : fmt(cost.code) + " Code"}</button>
          <button type="button" data-build-max="${b.id}">Buy max</button></div>`}</div>`;
      }).join("");
    } else {
      const payout = transferPayout();
      const ready = bossesDown() >= 2;
      if (sub.prestige !== "reset") { $("side-body").innerHTML = subnav("prestige") + (sub.prestige === "shop" ? shopHtml() : challengeHtml()); return; }
      $("side-body").innerHTML = `${subnav("prestige")}<div class="card">
        <h3>Generation ${state.generation}</h3>
        <p>Legacy Crests ${state.crests} <span class="muted">(+25% Data each, less after 100)</span></p>
        <p class="muted small">Resets Data, Code, buildings, and zones. Your Digimon are reborn at the start of their lines with bonus aptitude and wait in the DigiBank. Discoveries stay.</p>
        <button type="button" class="primary" data-act="transfer" ${ready ? "" : "disabled"}>${ready ? `Transfer for +${payout} Crests` : `Clear 2 zones (${bossesDown()}/2)`}</button>
      </div>
      <div class="card">
        <h3>World ${state.world}</h3>
        <p>Kernel ${state.kernel} <span class="muted">(+50% Data, +20% power each)</span></p>
        <p class="muted small">Trades your Crests and generations for Kernel. Requires generation 3 and the Kernel Depths boss defeated in this run.</p>
        <button type="button" data-act="world-reset" ${canWorldReset() ? "" : "disabled"}>${canWorldReset() ? `World Reset for +${state.generation} Kernel` : "World Reset locked"}</button>
      </div>${rootHtml()}`;
    }
  }

  function render() {
    checkGoals();
    renderResources();
    renderGoals();
    renderMap();
    renderStage();
    renderSide();
    mountSprites();
    if (state.egg) clearFoe();
    else if (!fight) spawnFoe();
    refreshVitals();
    renderBase();
    lockUi();
    festSky();
    refreshCombatUi();
    if (window.DigiField && window.DigiField.layout) window.DigiField.layout();
    requestAnimationFrame(placeLeadPlate);
  }

  function placeLeadPlate() {
    const card = document.querySelector(".partner-card.lead");
    if (!card) return;
    const plate = card.querySelector(".plate");
    const canvas = card.querySelector("canvas.digimon-sprite");
    if (!plate || !canvas || !canvas.width) return;
    const sprite = card.querySelector("[data-sprite]").digimonSprite;
    const box = sprite && (sprite.footBox || sprite.animBox);
    if (!box) return;
    const top = box.y;
    placeLeadPlate.tries = 0;
    const canvasBox = canvas.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    const visualTop = canvasBox.top + (top / canvas.height) * canvasBox.height;
    const next = Math.round(visualTop - cardBox.top - plate.offsetHeight - 22) + "px";
    if (plate.style.top !== next) { plate.style.top = next; plate.style.bottom = "auto"; }
  }

  function inspect(kind) {
    const lines = livePartners().map((p) => `${partnerName(p)}: ${tierName(tierOf(p))}, Sync ${Math.round(p.sync)}, ${p.job}`);
    openModal(kind.toUpperCase() + " inspector", `<p>Current rate ${fmt(kind === "data" ? dataRate() : kind === "code" ? codeRate() : energyRate())}/s</p><p>${lines.join("<br>") || "No partners yet."}</p><p>Total bonus x${globalMult().toFixed(2)} · Weather ${state.weather.text}</p><button type="button" data-w="stats">Open stats</button>`);
  }

  function hatch() {
    const id = catalog.starterEgg();
    state.egg = false;
    state.started = true;
    const partner = makePartner(id);
    partner.zoneId = state.zoneId;
    for (let i = 0; state.run.best >= LEVELS && i < 1 + Math.floor(state.run.best / LEVELS); i += 1) {
      const to = catalog.branchesFor(partner.species)[0];
      if (!to) break;
      const sp = catalog.species[to];
      partner.path.push({ species: partner.species, stage: partner.stage, ultra: false });
      Object.assign(partner, { species: sp.id, stage: sp.stage, attribute: sp.attribute, sync: 40 });
      markGuide(sp.id);
    }
    sfx("rare");
    state.partners = [partner];
    speedStart();
    markGuide(id);
    addLicense(2);
    saveNow();
    render();
    checkStory();
  }

  function floatGain(text, kind) {
    const layer = $("float-layer");
    if (!layer || layer.childElementCount > 14) return;
    const node = document.createElement("div");
    node.className = "float-num" + (kind ? " " + kind : "");
    node.textContent = text;
    if (kind) node.style.marginLeft = Math.round((Math.random() - 0.5) * 60) + "px";
    layer.appendChild(node);
    setTimeout(() => node.remove(), 800);
  }

  function damageMult() {
    return state.burstUntil && Date.now() < state.burstUntil ? 1.5 : 1;
  }

  function clickPartner() {
    const now = Date.now();
    bump("taps");
    combo = now < comboUntil ? combo + 1 : 1;
    comboUntil = now + 900;
    state.data += dataRate() * 0.2 + state.clickPower * Math.min(combo, 20);
    livePartners().forEach((p) => addSync(p, 0.05 * (1 + built("hatchery") * 0.15)));
    if (combo >= 5) state.goals.combo = true;
    if (tipShown === "attack" && combo >= 3) clearTip(true);
    if (sprites[0] && !evolving) sprites[0].play("attack");
    if (!evolving) if (fight) { charge = Math.min(1, charge + 0.01); hitFoe(fight.dps * 0.25 * damageMult(), "tap"); }
    refreshCombatUi();
    renderResources();
  }

  function setDrawer(open, tab) {
    const drawer = $("drawer");
    if (!drawer) return;
    if (tab) activeTab = tab;
    drawer.classList.toggle("hidden", !open);
    drawer.setAttribute("aria-hidden", open ? "false" : "true");
    const backdrop = $("drawer-backdrop");
    if (backdrop) backdrop.classList.toggle("hidden", !open);
    if (open) renderSide();
  }

  function tryEvolve() {
    const lead = livePartners()[0];
    if (!lead || evolving) return;
    const tier = nextTier(lead);
    if (!tier) {
      const dna = fusionHtml(lead);
      openModal(dna ? "DNA digivolution" : "Final form", dna || `<p>${partnerName(lead)} has reached the end of its line. Some Megas can go further into a Mega+ form or fuse with another Digimon. Use Path Reset to explore another branch, or raise another partner.</p>`);
      return;
    }
    const checks = gateChecks(lead);
    const ready = checks.every((c) => c.ok);
    const options = catalog.branchesFor(lead.species);
    evolveOptions = options;
    const hidden = options.some((id) => !hasEncountered(id));
    let tip = false;
    const list = options.map((id, i) => {
      const extra = branchCheck(lead, id, i);
      if (extra && extra.tip) tip = true;
      const open = ready && (!extra || extra.ok);
      const req = extra ? `<span class="req ${extra.ok ? "ok" : ""}">${extra.ok ? "✓" : "🔒"} ${extra.label}</span>` : "";
      const attrs = `type="button" data-evolve-index="${i}" ${open ? "" : "disabled"}`;
      if (!hasEncountered(id)) {
        return `<button ${attrs} class="choice evo-choice mystery" aria-label="Unknown Digimon, path ${i + 1}${extra ? ", needs " + extra.label : ""}">
          <span class="evo-art" aria-hidden="true">?</span>
          <span class="evo-copy"><strong>???</strong><span class="muted">Path ${i + 1} · Never encountered</span>${req}</span>
        </button>`;
      }
      const spec = catalog.species[id];
      return `<button ${attrs} class="choice evo-choice">
        <span class="evo-art" data-portrait="${id}" data-fit="center" aria-hidden="true"></span>
        <span class="evo-copy"><strong>${spec.name}</strong><span class="muted">${tierName(tier)} · ${spec.attribute} · ${fmt(STAGE_MULT[tier])} Data/s base</span>${req}</span>
      </button>`;
    }).join("");
    openModal("Digivolve " + partnerName(lead), `
      <p class="muted small">To reach ${tierName(tier)}:</p>
      <ul class="checks">${checks.map((c) => `<li class="${c.ok ? "ok" : ""}"><span>${c.ok ? "✓" : "○"} ${c.label}</span><span>${c.have}</span></li>`).join("")}</ul>
      <div class="evo-list">${list}</div>
      ${fusionHtml(lead)}
      ${hidden ? `<p class="muted evo-note">Digimon you have never met stay hidden until you digivolve into them or find them in the wild.</p>` : ""}
      ${tip ? `<div class="card"><p class="small">Some paths need care mistakes. They have no downside beyond the Sync you spend here.</p>
        <button type="button" data-v="slack" id="slack-btn" ${slackWait(lead) ? "disabled" : ""}>${slackLabel(lead)}</button>
        <p class="muted evo-note">You also get one for losing or retreating from a fight, and every 20 seconds while Virus is above 40.</p></div>` : ""}`);
  }

  async function applyEvolve(index) {
    const lead = livePartners()[0];
    const to = evolveOptions[index];
    if (!lead || !to || evolving || !canEvolve(lead)) return;
    if (catalog.branchesFor(lead.species)[index] !== to) return;
    const extra = branchCheck(lead, to, index);
    if (extra && !extra.ok) return;
    const tier = nextTier(lead);
    evolving = true;
    state.data -= evolveCost(lead);
    const spec = catalog.species[to];
    const discovered = !hasEncountered(to);
    const fromName = partnerName(lead);
    const fromId = lead.species;
    closeModal();
    lead.path = [...(lead.path || []), { species: lead.species, stage: lead.stage, ultra: !!lead.ultra }];
    lead.species = spec.id;
    lead.stage = spec.stage;
    lead.attribute = spec.attribute;
    lead.ultra = tier === "ultra";
    lead.aptitude += 2;
    freshForm(lead);
    state.aptitudePeak = Math.max(state.aptitudePeak, lead.aptitude);
    state.stats.peak = Math.max(state.stats.peak, tierRank(tier));
    markGuide(spec.id);
    addLicense(3);
    saveNow();
    bump("evolves");
    await evolveScene(fromId, spec.id, fromName);
    evolving = false;
    render();
    if (sprites[0]) sprites[0].play("evolve_in");
    if (discovered) {
      openModal("New discovery!", `<div class="evo-reveal">
        <div class="evo-reveal-art" data-portrait="${spec.id}" data-fit="center" aria-hidden="true"></div>
        <p>${fromName} digivolved into</p>
        <h3>${spec.name}</h3>
        <p class="muted">${tierName(tier)} · ${spec.attribute} · ${fmt(STAGE_MULT[tier])} Data/s base</p>
      </div>`);
    }
  }

  function resetTarget(p) {
    const path = p.path || [];
    const last = path[path.length - 1];
    if (last && catalog.species[last.species]) return last.species;
    const idx = LINE.indexOf(p.stage);
    if (p.ultra) return catalog.previousFor(p.species, "mega");
    return idx > 0 ? catalog.previousFor(p.species, LINE[idx - 1]) : null;
  }

  function stepBack(p) {
    const to = resetTarget(p);
    if (!to) return false;
    const spec = catalog.species[to];
    const last = (p.path || [])[(p.path || []).length - 1];
    p.path = (p.path || []).slice(0, -1);
    p.ultra = last && last.ultra !== undefined ? last.ultra : !!(p.ultra && p.path.length && catalog.species[p.path[p.path.length - 1].species].stage === "mega");
    if (last && last.mate) {
      p.talent = Math.max(0, (p.talent || 0) - 20);
      state.bank.push(normalizePartner(last.mate));
    }
    p.species = spec.id;
    p.stage = spec.stage;
    p.attribute = spec.attribute;
    freshForm(p);
    return true;
  }

  function pathReset() {
    const lead = livePartners()[0];
    if (!lead || evolving) return;
    const to = resetTarget(lead);
    if (!to) return;
    openModal("Path Reset", `<p>Return ${partnerName(lead)} to ${catalog.species[to].name}? It gains 4 aptitude, but its wins in this form reset and you'll need to digivolve again.</p><button type="button" class="primary" data-act="confirm-reset">Reset path</button>`);
  }

  function confirmReset() {
    const lead = livePartners()[0];
    closeModal();
    if (!lead || !stepBack(lead)) return;
    lead.aptitude = Math.min(100, lead.aptitude + 4);
    state.guide[lead.species] = true;
    addLicense(1);
    saveNow();
    render();
  }

  function currentZone() {
    return ZONES.find((z) => z.id === state.zoneId) || ZONES[0];
  }

  function scanZone() {
    const ready = readyScans().sort((a, b) => state.scans[b] - state.scans[a]);
    const near = Object.keys(state.scans).filter((id) => state.scans[id] > 0 && state.scans[id] < 100 && catalog.species[id])
      .sort((a, b) => state.scans[b] - state.scans[a]).slice(0, 4);
    const row = (id) => {
      const scan = Math.floor(state.scans[id]);
      const bonus = convertBonus(scan);
      return `<button type="button" class="choice evo-choice" data-convert="${id}" ${state.egg ? "disabled" : ""}>${portrait(id)}
        <span class="evo-copy"><strong>${catalog.species[id].name} · ${scan}%</strong><span class="muted">${tierName(catalog.species[id].stage)} · ${bonus ? `+${bonus}% power and income` : "No bonus yet"}</span></span></button>`;
    };
    openModal("Convert", `<p class="muted small">Face Digimon to gather scan data. Convert at 100%, or keep going to 200% for up to +50% power and income. Converting uses all of that Digimon's scan data.</p>
      ${ready.length ? `<div class="evo-list">${ready.map(row).join("")}</div>` : `<p>No Digimon is at 100% yet.</p>`}
      ${near.length ? `<ul class="checks near">${near.map((id) => `<li><span>${catalog.species[id].name}</span><span>${Math.floor(state.scans[id])}% ${!state.egg && huntSpot(id) ? `<button type="button" class="hunt-btn" data-hunt="${id}">Hunt</button>` : ""}</span></li>`).join("")}</ul>` : ""}
      <p><button type="button" data-drawer="guide">Open Guide</button></p>`);
  }

  function recruit(p) {
    const name = partnerName(p);
    const joined = livePartners().length < partyCap();
    sfx("rare");
    if (joined) {
      p.zoneId = state.zoneId;
      state.partners.push(p);
    } else {
      state.bank.push(p);
    }
    state.prosperity += 1;
    state.goals.recruit = true;
    state.stats.recruits += 1;
    markGuide(p.species);
    openModal(joined ? "Recruited" : "Sent to DigiBank", `<div class="mon-head">${portrait(p.species)}<p>${p.talent ? `<span class="good">+${p.talent}% scan bonus.</span> ` : ""}${joined
      ? `${name} joined your party (${livePartners().length}/${state.slots}).`
      : `${name} is yours, but your party is full (${livePartners().length}/${state.slots}), so it's waiting in the DigiBank. Open Party to swap it in or buy another slot.`}</p></div>
      <button type="button" class="primary" data-drawer="party">Open Party</button>`);
    saveNow();
    render();
  }

  function convert(id) {
    const scan = state.scans[id] || 0;
    if (scan < 100 || state.egg || !catalog.species[id]) return;
    const p = makePartner(id, { talent: convertBonus(scan), sync: 8 + Math.round((Math.min(SCAN_MAX, scan) - 100) / 5) });
    state.scans[id] = 0;
    recruit(p);
  }

  function talk() {
    openModal("Talk", `
      <p>A wild Digimon asks: why are you here?</p>
      <button type="button" class="choice" data-talk="moral">To protect this island.</button>
      <button type="button" class="choice" data-talk="harmony">To live alongside Digimon.</button>
      <button type="button" class="choice" data-talk="wrath">To crush the Virus.</button>
    `);
  }

  function resolveTalk(kind) {
    if (state.egg) return;
    state.alignment[kind] += 1;
    const lead = livePartners()[0];
    const id = foeAt(state.run.depth);
    const now = Date.now();
    const tired = now < (state.talkAt || 0);
    const chance = tired ? 0 : Math.min(0.6, 0.3 + state.alignment[kind] * 0.01);
    if (lead && Math.random() < chance) {
      state.talkAt = now + 60000;
      const got = addScan(id, scanGain(id) * 3);
      openModal("Friendly chat", `<div class="mon-head">${portrait(id)}<p>${catalog.species[id].name} shared its data. +${got}% scan, now ${Math.floor(state.scans[id])}%.</p></div>
        ${state.scans[id] >= 100 ? `<button type="button" class="primary" data-convert="${id}">Convert</button>` : ""}`);
      saveNow();
      renderResources();
      refreshCombatUi();
      return;
    }
    const gift = Math.max(3, codeRate() * 5);
    const paid = !tired && now >= (state.giftAt || 0);
    if (paid) { state.code += gift; state.giftAt = now + 10000; }
    openModal("Talk", tired
      ? `<p>The wild Digimon are wary for now. Try again in ${Math.ceil((state.talkAt - now) / 1000)}s.</p>`
      : `<p>The Digimon wandered off${paid ? `, but left ${fmt(gift)} Code` : ""}.</p>`);
    saveNow();
    renderResources();
  }

  function clean(all) {
    const ids = all ? Object.keys(state.zones) : [state.zoneId];
    let cleaned = 0;
    ids.forEach((id) => {
      const z = state.zones[id];
      if (!z.unlocked) return;
      const cost = 12 + z.virus * 0.2;
      if (state.code < cost) {
        if (!all) openModal("Clean", `<p>Need ${fmt(cost)} Code. You have ${fmt(state.code)}.</p>`);
        return;
      }
      state.code -= cost;
      z.virus = Math.max(0, z.virus - 30);
      z.cleaned += 1;
      cleaned += 1;
    });
    if (all) toast(cleaned ? `Cleaned ${cleaned} zone${cleaned > 1 ? "s" : ""}.` : "Not enough Code to clean.");
    if (!cleaned) return;
    addLicense(1);
    saveNow();
    render();
  }

  // ---- Levels and combat ----
  // A "depth" is one number across the whole run: 5 levels per zone, then the Rift.
  function depthInfo(depth) {
    const total = ZONES.length * LEVELS;
    if (depth >= total) return { zone: ZONES[5], zi: 5, level: depth - total, rift: true };
    const zi = Math.floor(depth / LEVELS);
    return { zone: ZONES[zi], zi, level: depth % LEVELS, rift: false };
  }

  function depthName(depth) {
    const info = depthInfo(depth);
    return info.rift ? `Rift ${info.level + 1}` : `${info.zi + 1}-${info.level + 1}`;
  }

  function parPower(depth) {
    const info = depthInfo(depth);
    const [lo, hi] = info.zone.par;
    const base = info.rift ? hi * Math.pow(1.25, info.level + 1) : lo * Math.pow(hi / lo, info.level / (LEVELS - 1));
    return base * (1 + (state.world - 1) * 0.25);
  }

  function bossAt(depth) {
    const info = depthInfo(depth);
    if (info.rift) {
      const megas = catalog.byStage.mega;
      return megas[(info.level * 37 + 11) % megas.length].id;
    }
    return info.level === LEVELS - 1 ? info.zone.boss : info.zone.minibosses[info.level];
  }

  function isFinal(depth) {
    const info = depthInfo(depth);
    return !info.rift && info.level === LEVELS - 1;
  }

  function killsNeeded() {
    return KILLS - perk("shortcut");
  }

  function bossTime() {
    return (BOSS_TIME + perk("clock") * 5) * (state.run.challenge === "rush" ? 0.5 : 1);
  }

  function mechAt(depth) {
    if (depth === 0) return null;
    return MECHS[(depth - 1) % MECHS.length];
  }

  function bossHp(depth) {
    const mech = mechAt(depth);
    return parPower(depth) * BOSS_TIME * (isFinal(depth) ? 1.15 : 1) * (mech ? mech.hp : 1);
  }

  // Each zone's last boss demands a partner of a certain stage.
  const FINAL_TIER = [2, 3, 4, 5, 5, 5];

  function tierBlocked(depth) {
    if (!isFinal(depth)) return null;
    const need = FINAL_TIER[depthInfo(depth).zi];
    return livePartners().some((p) => tierRank(tierOf(p)) >= need) ? null : LINE[need];
  }

  function bossNeed(depth) {
    return (bossHp(depth) / bossTime()) * (mechAt(depth) ? 1.15 : 1);
  }

  function foeStage(depth) {
    const info = depthInfo(depth);
    const stages = info.rift ? ["mega"] : info.zone.foes;
    return stages[Math.min(stages.length - 1, Math.floor((info.level / LEVELS) * stages.length))];
  }

  // Each level has a small fixed group, so repeat encounters build up scan data.
  function levelPool(depth) {
    return levelPool.cache[depth] || (levelPool.cache[depth] = buildPool(depth));
  }
  levelPool.cache = {};

  function buildPool(depth) {
    const info = depthInfo(depth);
    const stage = foeStage(depth);
    const key = info.zi + stage;
    if (!zonePools[key]) {
      const natives = info.zone.natives.map((id) => catalog.resolve(id)).filter((id) => id && catalog.species[id].stage === stage);
      const extra = catalog.byStage[stage].filter((s, i) => i % 6 === info.zi).map((s) => s.id);
      zonePools[key] = [...new Set([...natives, ...extra])];
    }
    const pool = zonePools[key];
    let first = info.level;
    if (!info.rift) while (first > 0 && foeStage(depth - (info.level - first) - 1) === stage) first -= 1;
    const start = (info.level - (info.rift ? 0 : first)) * 3;
    return Array.from({ length: Math.min(3, pool.length) }, (_, i) => pool[(start + i) % pool.length]);
  }

  function huntSpot(id) {
    const best = state.run.best;
    if (!huntSpot.map || huntSpot.best !== best) {
      const map = {};
      for (let d = Math.min(best - 1, 60); d >= 0; d -= 1) if (!map[bossAt(d)]) map[bossAt(d)] = { depth: d, boss: true };
      for (let d = 0; d <= Math.min(best, 60); d += 1) levelPool(d).forEach((f) => { map[f] = { depth: d, boss: false }; });
      huntSpot.map = map;
      huntSpot.best = best;
    }
    return huntSpot.map[id] || null;
  }

  function foeAt(depth) {
    const pool = levelPool(depth);
    if (state.hunt && pool.includes(state.hunt) && Math.random() < 0.7) return state.hunt;
    if (Y().wish.length && Math.random() < 0.12) {
      const near5 = Y().wish.filter((id) => catalog.species[id].stage === foeStage(depth) && (state.scans[id] || 0) < SCAN_MAX);
      if (near5.length) return pick(near5);
    }
    const stage = foeStage(depth);
    const lead = livePartners()[0];
    if (lead && Math.random() < 0.15) {
      const near = catalog.branchesFor(lead.species).filter((id) => catalog.species[id].stage === stage);
      if (near.length) return near[Math.floor(Math.random() * near.length)];
    }
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function levelsCleared() {
    return state.run.best;
  }

  function maxDepthIn(zi) {
    if (zi === 5) return state.zones.kernel.rivalDown ? Math.max(30, state.run.best) : Math.min(29, state.run.best);
    return Math.min(zi * LEVELS + LEVELS - 1, state.run.best);
  }

  function trainCap() {
    return (state.run.best + 1) * TRAIN_PER_LEVEL;
  }

  // Past the soft cap each level costs 50% more, so grinding can always break a wall.
  function trainCost(n = state.run.train) {
    const cap = trainCap();
    const base = (k) => 15 * Math.pow(10, (k / TRAIN_PER_LEVEL) * 0.27);
    return n < cap ? base(n) : base(cap) * Math.pow(cap < 80 ? 1.45 : 1.3, n - cap + 1);
  }

  function train(max) {
    if (state.run.challenge === "notrain") return toast("Training is disabled in this challenge.");
    let bought = 0;
    while ((state.run.train < trainCap() || !max || !bought) && state.data >= trainCost()) {
      state.data -= trainCost();
      state.run.train += 1;
      bought += 1;
      if (!max || bought >= 50) break;
    }
    if (!bought) {
      toast(`Training costs ${fmt(trainCost())} Data.${state.run.train >= trainCap() ? " Clearing a level makes it cheaper." : ""}`);
      return;
    }
    bump("trains", bought);
    if (sprites[0]) sprites[0].play("buff");
    sfx("buy");
    state.tips.train = true;
    floatGain(`Power ${fmt(teamPower())}`, "buff");
    saveNow();
    renderResources();
    refreshCombatUi();
    if (!$("drawer").classList.contains("hidden")) renderSide();
  }

  function clearFoe() {
    foeToken += 1;
    if (foeSprite) foeSprite.destroy();
    foeSprite = null;
    fight = null;
    const host = $("foe-sprite");
    if (host) host.innerHTML = "";
  }

  function advantage(att, def) {
    if (BEATS[att] === def) return 1.3;
    if (BEATS[def] === att) return 0.85;
    return 1;
  }

  // Team damage per second against one enemy, after attributes and daily rules.
  function powerVs(id, rule) {
    const def = catalog.species[id].attribute;
    const team = livePartners().filter(allowed);
    const raw = team.reduce((sum, p) => sum + partnerPower(p), 0);
    if (!raw) return 0;
    const adj = team.filter((p) => hpOf(p) > 0).reduce((sum, p) => sum + partnerPower(p) * advantage(p.attribute, def) * (rule && rule.attr === p.attribute ? 2 : 1), 0);
    return teamPower() * (adj / raw) * delveDmg() * ((fight && fight.aid && fight.id === id && fight.aid) || 1);
  }

  function goDepth(depth) {
    const run = state.run;
    run.depth = depth;
    const info = depthInfo(depth);
    if (state.zoneId !== info.zone.id) {
      state.zoneId = info.zone.id;
      livePartners().forEach((p) => { p.zoneId = info.zone.id; });
      renderMap();
    }
  }

  function leaveModes() {
    state.run.rematch = false;
    state.run.auto = false;
    daily = null;
  }

  function spawnFoe() {
    clearFoe();
    if (state.egg || !livePartners().length) return;
    const run = state.run;
    let f;
    if (daily && daily.duel) {
      f = duelFoe();
    } else if (daily && daily.mode) {
      f = modeFoe();
    } else if (daily && daily.delve) {
      f = delveFoe();
    } else if (daily && daily.raid) {
      const hp = daily.power * RAID_HP;
      f = { id: daily.boss, boss: true, daily: true, raid: true, mech: daily.mech, hp, limit: BOSS_TIME, gained: 0, par: daily.power };
    } else if (daily) {
      const boss = daily.wave >= 3;
      const id = boss ? daily.boss : daily.foes[daily.wave];
      const hp = daily.power * (boss ? BOSS_TIME * 0.9 : FOE_SECONDS);
      f = { id, boss, daily: true, mech: boss ? daily.mech : null, hp, limit: boss ? bossTime() : FOE_TIME, gained: addScan(id, scanGain(id)), par: daily.power };
    } else {
      const rematch = !!run.rematch && run.depth < run.best;
      const boss = rematch || (run.kills >= killsNeeded() && !run.farm && run.depth === run.best && !tierBlocked(run.depth));
      // An abandoned encounter comes back without paying scan data twice.
      const slotKey = run.depth + (boss ? "b" : "f");
      run.pending = run.pending || {};
      run.rare = run.rare || {};
      const held = catalog.species[run.pending[slotKey]] ? run.pending[slotKey] : null;
      const id = held || (boss ? bossAt(run.depth) : foeAt(run.depth));
      let rare = held ? run.rare[slotKey] || null : null;
      if (!held && !boss && Math.random() < 0.04 + perk("luck") * 0.02) rare = Math.random() < 0.5 ? "gold" : "glitch";
      const gained = held ? 0 : addScan(id, scanGain(id));
      if (!held) wishSeen(id);
      run.pending[slotKey] = id;
      if (rare) run.rare[slotKey] = rare;
      if (!held && boss) DigiSave.save(state);
      const hp = boss ? bossHp(run.depth) : parPower(run.depth) * FOE_SECONDS * (0.85 + (run.kills % KILLS) * 0.075) * (rare ? 1.5 : 1);
      f = { id, slotKey, gained, boss, rematch, rare, final: boss && !rematch && isFinal(run.depth), mech: boss ? mechAt(run.depth) : null, hp, limit: boss ? bossTime() : FOE_TIME, par: parPower(run.depth) };
      if (rare && !held) sfx("rare");
      if (rare && !held) toast(rare === "gold" ? `A golden ${catalog.species[id].name} appeared!` : `A glitched ${catalog.species[id].name} appeared!`);
    }
    fight = { ...f, max: f.hp, time: 0, swing: 0.6, dead: 0, shield: 0, shieldMax: 0, phase: 0, broken: 0, dps: powerVs(f.id, f.daily ? daily.rule : null) };
    if (f.duel) { if (daily.wave === 0) startFightVitals(fight); else healTeam(0.2); fight.dps = f.fixed; }
    else {
      if (f.delve) delveVitals(fight); else startFightVitals(fight);
      const aid = helperBoost(f);
      if (aid > 1) { fight.aid = aid; floatGain(`${catalog.species[state.helper.species].name} assists! +${Math.round((aid - 1) * 100)}%`, "call"); }
      fight.dps = powerVs(f.id, f.daily ? daily.rule : null);
    }
    if (f.raid) fight.hp = fight.max * (1 - raidState().done);
    const el = $("foe");
    el.classList.toggle("boss", f.boss);
    el.classList.toggle("gold", f.rare === "gold");
    el.classList.toggle("glitch", f.rare === "glitch");
    el.classList.remove("down", "shielded");
    setup4(fight);
    const prefix = f.duel ? `${daily.duel.name}'s ` : f.delve ? ROOMS[f.delve][1] + " · " : f.mode ? (f.mode === "arc" ? (f.boss ? "Boss · " : "") : f.mode === "fest" ? "Event · " : "Wanted · ") : f.boss ? "Boss · " : f.rare === "gold" ? "Golden " : f.rare === "glitch" ? "Glitched " : "";
    $("foe-name").textContent = prefix + catalog.species[f.id].name;
    const lead = livePartners()[0];
    const adv = advantage(lead.attribute, catalog.species[f.id].attribute);
    const tag = $("foe-attr");
    tag.textContent = catalog.species[f.id].attribute + (adv > 1 ? " · Weak to you" : adv < 1 ? " · Resists you" : "");
    tag.className = adv > 1 ? "good" : adv < 1 ? "bad" : "";
    const token = foeToken;
    if (window.DigimonAnimations) {
      DigimonAnimations.create($("foe-sprite"), f.id, { loop: "battle_idle", facing: "left" }).then((s) => {
        if (token !== foeToken) s.destroy();
        else { foeSprite = s; warmNext(); }
      }).catch(() => {});
    }
    refreshCombatUi();
  }

  // Load the next likely opponents one at a time while the browser is idle.
  function warmNext() {
    const d = state.run.depth;
    if (warmNext.d === d || !DigimonAnimations.preload) return;
    warmNext.d = d;
    const queue = [...levelPool(d), bossAt(d), ...levelPool(d + 1)];
    const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 200));
    const step = () => {
      if (warmNext.d !== d || !queue.length) return;
      DigimonAnimations.preload(queue.shift()).then(() => idle(step, { timeout: 1500 }));
    };
    idle(step, { timeout: 1500 });
  }

  function hitFoe(amount, kind) {
    const f = fight;
    if (!f || f.dead) return;
    if (f.broken > 0) amount *= 1.5;
    if (!f.duel && proto("echo") && Math.random() < proto("echo") * 0.1) { amount *= 2; if (kind !== "tap") floatGain("Echo!", "buff"); }
    if (f.poison > 0) amount *= 1.2;
    if (f.mech && f.mech.id === "regen" && kind === "special") f.sealed = 6;
    if (f.shield > 0) {
      const mult = kind === "special" ? 3 : kind === "tap" ? 2 : 0.5;
      const dealt = amount * mult;
      const used = Math.min(f.shield, dealt);
      f.shield -= used;
      amount = (dealt - used) / mult;
      if (f.shield <= 0) {
        f.broken = 5;
        floatGain("Shield break!", "call");
      }
    }
    f.hp = Math.max(0, f.hp - amount);
    // A phase-two boss always gets to transform.
    if (f.p2 && !f.shifted && f.hp < f.max * 0.45) f.hp = f.max * 0.45;
    if (kind !== "special") sfx(kind === "crit" ? "crit" : "hit");
    fx(kind);
    if (amount > 0) floatGain(fmt(amount), kind === "special" || kind === "crit" ? "hit big" : "hit");
    const el = $("foe");
    const art = $("foe-sprite");
    if (art.animate && !state.settings.calm) art.animate([{ transform: "translateX(6px)" }, { transform: "none" }], { duration: 120 });
    if (f.hp <= 0) winFight();
  }

  function mechTick(f, dt) {
    if (!f.mech) return;
    f.broken = Math.max(0, f.broken - dt);
    f.sealed = Math.max(0, (f.sealed || 0) - dt);
    const pct = f.hp / f.max;
    if (f.raid) {
      if (f.mech.id === "shield" && f.time > 10 && !f.phase) { f.phase = 1; f.shield = f.shieldMax = f.par * 4; floatGain("Shield up!", "call"); }
      if (f.mech.id === "enrage" && f.time > 15) { if (!f.phase) { f.phase = 1; floatGain("Enraged!", "call"); } f.time += dt * 0.5; }
      return;
    }
    if (f.mech.id === "shield" && ((f.phase === 0 && pct < 0.7) || (f.phase === 1 && pct < 0.35))) {
      f.phase += 1;
      f.shield = f.shieldMax = f.max * 0.12;
      floatGain("Shield up!", "call");
    } else if (f.mech.id === "regen" && !f.sealed) {
      f.hp = Math.min(f.max, f.hp + f.max * 0.008 * dt);
    } else if (f.mech.id === "enrage" && pct < 0.5) {
      if (!f.phase) { f.phase = 1; floatGain("Enraged!", "call"); }
      f.time += dt;
    }
  }

  function endEncounter(f) {
    if (!f.slotKey) return;
    delete state.run.pending[f.slotKey];
    if (state.run.rare) delete state.run.rare[f.slotKey];
  }

  function winFight() {
    const run = state.run;
    const f = fight;
    f.dead = 0.9;
    endEncounter(f);
    sfx(f.boss ? "boss" : "win");
    growBonds();
    growTrust(f.boss ? 10 : 1);
    useHelper(f);
    if (!f.duel) { addTokens(f.boss ? 3 : Math.random() < 0.25 ? 1 : 0); X().ult = Math.min(1, X().ult + 0.03); }
    $("foe").classList.add("down");
    if (foeSprite) foeSprite.play("ko");
    if (f.duel) {
      daily.wave += 1;
      if (daily.wave >= daily.duel.foes.length) endDuel(true);
      return;
    }
    if (f.delve) { state.stats.wins += 1; livePartners().forEach((p) => { p.wins += 1; }); delveWon(f); return; }
    if (f.boss) bump("bosses");
    if (f.rare) bump(f.rare);
    const rate = Math.max(1, dataRate());
    const behind = Math.max(0.2, 1 - (run.best - run.depth) * 0.15);
    let secs = f.boss ? (f.rematch ? 10 * behind : 60) : 3 * behind;
    if (f.rare === "gold") secs = 60;
    const data = rate * secs;
    const code = Math.max(0.5, codeRate()) * secs;
    state.data += data;
    state.code += code;
    state.stats.wins += 1;
    if (state.weather.id === "virus-energy") state.energy = Math.min(99, state.energy + 1);
    const z = state.zones[state.zoneId];
    z.virus = Math.max(0, z.virus - (f.boss ? 10 : 0.3));
    // Partners at the end of their line keep growing through battle.
    if (run.best >= 20) livePartners().forEach((p) => { if (canMaster(p)) p.mastery = Math.min(150, (p.mastery || 0) + (f.boss ? 4 : 0.4)); });
    livePartners().forEach((p) => { p.wins += f.boss && !f.rematch && !f.daily ? 5 : 1; addSync(p, f.boss && !f.rematch ? 4 : 0.2); });
    floatGain("+" + fmt(data), "loot");
    if (f.rare === "glitch") {
      const got = addScan(f.id, scanGain(f.id) * 5);
      toast(`Glitch data recovered: +${got}% ${catalog.species[f.id].name} scan.`);
    }
    if (f.rare === "gold") toast(`Golden ${catalog.species[f.id].name} dropped ${fmt(data)} Data!`);
    if (f.boss) addScan(f.id, scanGain(f.id) * (f.rematch || f.daily ? 4 : 10));
    checkHunt();
    if (f.raid) { bankRaid(); return; }
    if (f.mode === "arc") { arcWon(f); return; }
    if (f.mode) { modeEnd(true); return; }
    if (f.boss && !f.daily && (!f.rematch || Math.random() < 0.15)) {
      rollChip(f.final ? 2 : 0);
      if (f.rematch) floatGain("Chip found!", "loot");
    }
    if (f.daily) {
      if (f.boss) finishDaily();
      else daily.wave += 1;
      return;
    }
    if (!f.boss) {
      if (run.depth === run.best && run.kills < killsNeeded()) run.kills += 1;
      return;
    }
    markGuide(f.id);
    if (f.rematch) {
      run.rematch = !!(state.hunt === f.id);
      toast(`Rematch won! ${catalog.species[f.id].name} scan is ${Math.floor(state.scans[f.id] || 0)}%.`);
      saveNow();
      return;
    }
    const info = depthInfo(run.depth);
    run.best += 1;
    run.kills = 0;
    run.farm = false;
    run.auto = false;
    if (info.rift) {
      state.stats.rift = run.best - ZONES.length * LEVELS;
      state.stats.bestRift = Math.max(state.stats.bestRift, state.stats.rift);
      livePartners().forEach((p) => { p.aptitude = Math.min(100, p.aptitude + 3); });
      run.depth = run.best;
      toast(`${depthName(run.best - 1)} cleared! +10% Data, +3 aptitude.`);
    } else if (f.final) {
      clearZone(info.zone);
    } else {
      run.depth = run.best;
      toast(`Level ${depthName(run.best - 1)} cleared! +${fmt(data)} Data and a chip. On to ${depthName(run.depth)}.`);
    }
    saveNow();
  }

  function loseFight() {
    const run = state.run;
    const f = fight;
    endEncounter(f);
    if (f.raid) { bankRaid(); spawnFoe(); return; }
    if (f.delve) { sfx("lose"); endDelve(false); return; }
    if (f.mode) { sfx("lose"); modeEnd(false); spawnFoe(); return; }
    if (f.duel) { sfx("lose"); endDuel(false); spawnFoe(); return; }
    state.stats.losses += 1;
    vitals = {};
    sfx("lose");
    if (sprites[0]) sprites[0].play("defeat");
    const name = catalog.species[f.id].name;
    if (f.daily) {
      daily = null;
      toast("The Daily Rift pushed you out. Try again any time today.");
      spawnFoe();
      return;
    }
    if (f.rare) {
      toast(`${name} escaped.`);
      spawnFoe();
      return;
    }
    addMistake();
    if (f.rematch) {
      run.rematch = false;
      toast(`${name} won the rematch.`);
    } else {
      run.farm = true;
      run.auto = !state.hunt;
      run.retryAt = teamPower() * 1.15;
      run.farmed = 0;
      if (f.boss) {
        toast(`${name} held out. Farming until your team is stronger.`);
      } else if (run.depth > 0) {
        if (state.hunt) state.hunt = null;
        goDepth(run.depth - 1);
        toast(`Too strong! Falling back to farm ${depthName(run.depth)}.`);
      } else {
        toast("That one got away. Train to hit harder.");
      }
    }
    spawnFoe();
  }

  function maybeRetry() {
    const run = state.run;
    if (!run.auto || !state.settings.autoRetry || state.hunt || daily) return;
    const need = bossNeed(run.best);
    const have = powerVs(bossAt(run.best));
    run.farmed = (run.farmed || 0) + 1;
    if (have >= need || teamPower() >= (run.retryAt || Infinity) * 1.1 || (run.farmed >= 40 && have >= need * 0.6)) {
      run.farmed = 0;
      goDepth(run.best);
      run.farm = false;
      run.auto = false;
      toast("Your team is stronger and pushes on again.");
    }
  }

  function combatTick(dt) {
    if (state.egg || evolving || scene) return;
    if (!fight) { spawnFoe(); return; }
    const f = fight;
    if (f.dead) {
      f.dead -= dt;
      if (f.dead <= 0) {
        maybeRetry();
        spawnFoe();
      }
      return;
    }
    // Hold the boss clock while a menu covers the fight.
    const covered = !$("modal").classList.contains("hidden");
    if (covered && f.boss) return;
    if (!(f.stun > 0)) f.time += dt;
    f.swing += dt;
    mechTick(f, dt);
    statusTick(f, dt);
    if (f.dead) { refreshCombatUi(); return; }
    combat4(f, dt);
    if (f.dead || fight !== f) { refreshCombatUi(); return; }
    supportTick(f, dt);
    if (!standing().length) { loseFight(); refreshCombatUi(); return; }
    charge = Math.min(1, charge + (dt / (12 - perk("charge") * 1.5)) * (1 + Math.min(100, teamChip("charge") + teamSkill("charge")) / 100 + relic("spark") * 0.4 + syn("charge") / 100 + perkG("beacon") * 0.05 + (holds("charge") ? 0.15 : 0)));
    if (charge >= 1 && state.settings.autoSpecial && !(f.shield <= 0 && f.mech && f.mech.id === "shield" && f.phase === 0 && f.hp / f.max < 0.8)) useSpecial();
    if (f.swing >= 1 && !f.dead) {
      f.swing -= 1;
      f.dps = f.duel ? f.fixed * (standing().length / livePartners().length) : powerVs(f.id, f.daily && daily ? daily.rule : null);
      if (!f.duel && Math.random() < 0.06) { const t = standing(); if (t.length) applyStatus(f, statusOf(t[Math.floor(Math.random() * t.length)].species), 0.6); }
      const crit = Math.random() < 0.1 + 0.1 * Math.min(3, livePartners().filter((p) => p.job === "scout").length) + Math.min(40, teamChip("crit")) / 100 + Math.min(20, teamSkill("crit")) / 100 + relic("eye") * 0.15 + syn("crit") / 100 + (holds("crit") ? 0.05 : 0);
      const dmg = f.dps * damageMult() * (0.9 + Math.random() * 0.2) * (crit ? 1.8 : 0.91);
      if (!covered) {
        const team = livePartners();
        sprites.forEach((s, i) => {
          if (!team[i] || hpOf(team[i]) <= 0) return;
          if (!i) s.play("attack");
          else setTimeout(() => { if (sprites.includes(s)) s.play("attack"); }, i * 110);
        });
      }
      hitFoe(dmg, crit ? "crit" : "hit");
    }
    if (fight === f && !f.dead && f.time >= f.limit) loseFight();
    refreshCombatUi();
  }

  function specialName(p) {
    if (DigiContent.MOVES[p.species]) return DigiContent.MOVES[p.species];
    const list = SPECIALS[p.attribute] || SPECIALS.Free;
    let h = 0;
    for (const ch of p.species) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    return list[h % list.length];
  }

  function useSpecial() {
    const lead = livePartners()[0];
    if (!lead || !fight || fight.dead || evolving) return;
    if (charge < 1) return toast(`${specialName(lead)} is still charging.`);
    charge = 0;
    sprites.forEach((s) => s.play("special"));
    const bond = bestBond(lead);
    const combo2 = bond && bond.v >= BOND_AT && hpOf(bond.o) > 0;
    const boost = combo2 ? 1.3 + (0.5 * (bond.v - BOND_AT)) / (BOND_MAX - BOND_AT) : 1;
    floatGain(combo2 ? `Combo! ${specialName(lead)} + ${specialName(bond.o)}` : specialName(lead) + "!", "call special");
    sfx("special");
    bump("specials");
    const rule = fight.daily && daily ? daily.rule : null;
    applyStatus(fight, statusOf(lead.species));
    hitFoe(fight.dps * damageMult() * (rule && rule.special ? 10 : 5) * boost * (1 + Math.min(75, teamSkill("special")) / 100 + relic("comet") * 0.6 + syn("special") / 100), "special");
    refreshCombatUi();
  }

  function pushOn() {
    const run = state.run;
    if (state.egg) return;
    if (daily && daily.raid) { bankRaid(); spawnFoe(); return; }
    if (daily && daily.duel) { endDuel(false); spawnFoe(); return; }
    if (daily && daily.delve) { endDelve(false); return; }
    if (daily && daily.mode) { modeEnd(false); spawnFoe(); return; }
    if (daily) {
      daily = null;
      toast("Left the Daily Rift.");
      spawnFoe();
      return;
    }
    if (fight && fight.boss && !fight.dead) {
      if (!fight.rematch) run.farm = true;
      if (fight.time > 3) addMistake();
      run.rematch = false;
      run.auto = false;
      if (state.hunt === fight.id) state.hunt = null;
      toast("Retreated to farm this level.");
      spawnFoe();
      return;
    }
    if (run.depth < run.best) {
      run.rematch = true;
      spawnFoe();
      return;
    }
    if (tierBlocked(run.depth)) return toast(`Bring a ${tierName(tierBlocked(run.depth))} partner to face ${catalog.species[bossAt(run.depth)].name}.`);
    if (run.kills < killsNeeded()) {
      run.farm = false;
      toast(`Defeat ${killsNeeded() - run.kills} more to face ${catalog.species[bossAt(run.depth)].name}.`);
      refreshCombatUi();
      return;
    }
    if (run.farm) {
      run.farm = false;
      run.auto = false;
      state.hunt = null;
      spawnFoe();
    }
  }

  function toFront() {
    leaveModes();
    state.hunt = null;
    state.run.farm = false;
    goDepth(state.run.best);
    spawnFoe();
  }

  function stepLevel(dir) {
    const run = state.run;
    if (daily) return;
    const info = depthInfo(run.depth);
    const next = Math.max(info.zi * LEVELS, Math.min(maxDepthIn(info.zi), run.depth + dir));
    if (next === run.depth) return;
    leaveModes();
    state.hunt = null;
    run.depth = next;
    run.farm = next < run.best;
    spawnFoe();
  }

  function hunt(id) {
    if (state.egg) return;
    if (state.hunt === id) {
      state.hunt = null;
      state.run.rematch = false;
      toast("Stopped hunting.");
      renderSide();
      spawnFoe();
      return;
    }
    const spot = huntSpot(id);
    if (!spot) return toast(`${catalog.species[id].name} doesn't roam any level you've reached.`);
    if ((state.scans[id] || 0) >= SCAN_MAX) return toast("That scan is already full.");
    leaveModes();
    state.hunt = id;
    state.huntGoal = (state.scans[id] || 0) >= 100 ? SCAN_MAX : 100;
    goDepth(spot.depth);
    state.run.farm = true;
    state.run.rematch = spot.boss;
    setDrawer(false);
    closeModal();
    toast(`Hunting ${catalog.species[id].name} in ${depthName(spot.depth)} until ${state.huntGoal}%.`);
    spawnFoe();
  }

  function checkHunt() {
    if (!state.hunt || (state.scans[state.hunt] || 0) < (state.huntGoal || 100)) return;
    const name = catalog.species[state.hunt].name;
    state.hunt = null;
    state.run.rematch = false;
    toast(`Hunt complete: ${name} is at ${state.huntGoal || 100}% scan.`);
  }

  // ---- Daily Rift ----
  function today() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function dailyPlan() {
    const key = today();
    let h = 7;
    for (const ch of key) h = (h * 131 + ch.charCodeAt(0)) >>> 0;
    const depth = Math.max(0, state.run.best);
    const stage = foeStage(depth);
    const pool = catalog.byStage[stage];
    const bossPool = catalog.byStage[LINE[Math.min(5, LINE.indexOf(stage) + 1)]];
    const pick = (list, n) => list[(h + n * 7919) % list.length].id;
    return { key, rule: DAILY_RULES[h % DAILY_RULES.length], mech: MECHS[(h >>> 3) % MECHS.length], foes: [1, 2, 3].map((n) => pick(pool, n)), boss: pick(bossPool, 4) };
  }

  function openDaily() {
    if (state.egg) return toast("Hatch your egg first.");
    const plan = dailyPlan();
    const done = state.dailyDone === plan.key;
    openModal("Daily Rift", `<div class="evo-reveal">
      <div class="evo-reveal-art" data-portrait="${plan.boss}" data-fit="center" aria-hidden="true"></div>
      <h3>${plan.rule.name}</h3>
      <p>${plan.rule.info}</p>
      <p class="muted small">Three fights, then ${catalog.species[plan.boss].name} (${plan.mech.name}).</p>
      <p class="muted small">Reward: 2 Legacy Crests, 10 minutes of Data, and +5 aptitude for your team.</p>
      ${done ? `<p class="good">Cleared today. A new Rift opens tomorrow.</p>` : `<button type="button" class="primary" data-act="daily-go">Enter</button>`}
    </div>`);
  }

  function startDaily() {
    const plan = dailyPlan();
    if (state.dailyDone === plan.key || state.egg) return;
    leaveModes();
    state.hunt = null;
    daily = { ...plan, wave: 0, power: teamPower() };
    closeModal();
    setDrawer(false);
    spawnFoe();
  }

  function finishDaily() {
    state.dailyDone = daily.key;
    daily = null;
    const data = Math.max(100, dataRate() * 600);
    state.crests += 2;
    state.data += data;
    livePartners().forEach((p) => { p.aptitude = Math.min(100, p.aptitude + 5); });
    openModal("Daily Rift cleared!", `<p>+2 Legacy Crests, +${fmt(data)} Data, and +5 aptitude for your team.</p><button type="button" class="primary" data-drawer="prestige" data-w="toshop">Visit the Crest shop</button>`);
    saveNow();
    render();
  }

  function setWidth(el, w) {
    if (el.dataset.w !== w) { el.dataset.w = w; el.style.width = w; }
  }

  function setText(el, text) {
    if (el && el.textContent !== text) el.textContent = text;
  }

  function refreshCombatUi() {
    const run = state.run;
    const on = !state.egg && !!fight;
    $("foe").classList.toggle("hidden", !on);
    $("track").classList.toggle("hidden", !on);
    if (!on) return;
    const f = fight;
    const info = depthInfo(run.depth);
    const front = run.depth === run.best;
    const inDaily = !!daily;
    const need = inDaily ? (daily.mode === "arc" ? 2 : daily.raid || daily.duel || daily.delve || daily.mode ? 0 : 3) : killsNeeded();
    const have = inDaily ? daily.wave : run.kills;
    setText($("track-level"), inDaily ? (daily.mode ? daily.rule.name : daily.delve ? `Depths ${state.delve.run.floor + 1}/${FLOORS}` : daily.duel ? "Duel" : daily.raid ? "Weekly Raid" : "Daily Rift") : info.rift ? depthName(run.depth) : `Level ${depthName(run.depth)}`);
    [...$("track-pips").children].forEach((pip, i) => {
      const isBoss = i === KILLS;
      pip.classList.toggle("hidden", !isBoss && i >= need);
      const cleared = !inDaily && !front;
      pip.classList.toggle("done", cleared || (!isBoss && i < have));
      pip.classList.toggle("now", isBoss ? f.boss : !cleared && i === have);
    });
    const power = teamPower();
    const target = front ? run.best : run.depth;
    const req = bossNeed(target);
    let status = `${run.farm || !front ? "Farming · " : ""}Power ${fmt(power)} · Boss needs ~${fmt(req)}`;
    const blocked = front && tierBlocked(run.depth);
    if (blocked && run.kills >= need) status = `Boss needs a ${tierName(blocked)} partner`;
    if (inDaily && daily.mode) status = daily.mode === "arc" ? `Stage ${Math.floor(daily.arc / 5) + 1}-${(daily.arc % 5) + 1} · ${Math.min(3, daily.wave + 1)}/3` : `Power ${fmt(power)}`;
    else if (inDaily && daily.delve) status = `${state.delve.run.relics.length} relic${state.delve.run.relics.length === 1 ? "" : "s"} · ${ROOMS[state.delve.run.room][1]}`;
    else if (inDaily) status = daily.duel ? `vs ${daily.duel.name} · ${Math.min(daily.wave + 1, daily.duel.foes.length)}/${daily.duel.foes.length}` : daily.raid ? `${((1 - f.hp / f.max) * 100).toFixed(1)}% defeated` : daily.rule.name;
    else if (f.aid && state.helper) status = `With ${catalog.species[state.helper.species].name} · +${Math.round((f.aid - 1) * 100)}% power`;
    else if (state.hunt) status = `Hunting ${catalog.species[state.hunt].name} · ${Math.floor(state.scans[state.hunt] || 0)}/${state.huntGoal || 100}%`;
    setText($("track-info"), status);
    $("track-prev").disabled = inDaily || run.depth <= info.zi * LEVELS;
    $("track-next").disabled = inDaily || run.depth >= maxDepthIn(info.zi);
    $("track-front").classList.toggle("hidden", inDaily || (front && !state.hunt));
    setWidth($("foe-fill"), (f.hp / f.max) * 100 + "%");
    setWidth($("foe-shield"), f.shieldMax ? (f.shield / f.shieldMax) * 100 + "%" : "0");
    $("foe").classList.toggle("shielded", f.shield > 0);
    setText($("foe-hp"), f.shield > 0 ? `Shield ${fmt(Math.ceil(f.shield))}` : `${fmt(Math.ceil(f.hp))} HP`);
    const left = Math.max(0, Math.ceil(f.limit - f.time));
    setText($("foe-time"), f.boss || f.time > 5 ? `${left}s` : "");
    setWidth($("foe-clock"), (1 - Math.min(1, f.time / f.limit)) * 100 + "%");
    let mech = "";
    if (f.mech) mech = f.broken > 0 ? "Broken! +50% damage" : f.sealed > 0 ? "Healing sealed" : f.mech.id === "enrage" && f.phase ? "Enraged: clock runs 2x" : `${f.mech.name}: ${f.mech.info}`;
    setText($("foe-mech"), mech);
    setText($("foe-status"), statusText(f));
    $("foe").classList.toggle("frozen", f.frozen > 0 || f.stun > 0);
    setText($("foe-scan"), `Scan ${Math.floor(state.scans[f.id] || 0)}%${f.gained ? ` (+${f.gained}%)` : ""}`);
    $("foe-scan").classList.toggle("good", (state.scans[f.id] || 0) >= 100);
    const cb = $("convert-btn");
    if (cb) {
      const ready = readyScans().length;
      setText(cb, ready ? `Convert ${ready}` : "Convert");
      cb.classList.toggle("hint", ready > 0);
    }
    const capped = run.train >= trainCap();
    const tb = $("train-btn");
    if (tb) {
      const off = run.challenge === "notrain";
      setText(tb, off ? "No train" : `Train ${fmt(trainCost())}`);
      tb.classList.toggle("dim", off || state.data < trainCost());
      tb.classList.toggle("over", capped);
    }
    const pb = $("push-btn");
    if (pb) {
      const fighting = f.boss && !f.dead;
      const ready = front && run.kills >= need && run.farm;
      setText(pb, inDaily ? "Leave" : fighting ? "Retreat" : !front ? "Rematch" : ready ? "Boss!" : `Boss ${Math.min(run.kills, need)}/${need}`);
      pb.classList.toggle("hint", !fighting && ready && !blocked && power >= req);
    }
    refreshVitals();
    ui4(f);
    syncWorld();
    const sb = $("special-btn");
    if (sb) {
      const pct = Math.round(charge * 50) * 2 + "%";
      if (sb.dataset.c !== pct) { sb.dataset.c = pct; sb.style.setProperty("--charge", pct); }
      sb.classList.toggle("ready", charge >= 1);
      setText(sb, charge >= 1 ? "Special!" : `Special ${Math.floor(charge * 100)}%`);
    }
  }

  function clearZone(zone) {
    const z = state.zones[zone.id];
    z.rivalDown = true;
    speedSplit(ZONES.indexOf(zone));
    if (window.DigiAudio) DigiAudio.fanfare();
    z.virus = 0;
    const first = !state.trophies[zone.id];
    state.trophies[zone.id] = true;
    if (first) state.crests += 1;
    // Clearing a zone completes the scan of one local Digimon, so teams keep growing.
    const zi = ZONES.indexOf(zone);
    const gift = [...levelPool(zi * LEVELS), ...levelPool(zi * LEVELS + 1)].find((id) => !dupeOf(id) && (state.scans[id] || 0) < 100);
    if (gift) { state.scans[gift] = 100; state.guide[gift] = true; }
    const slot = state.slots < 6;
    if (slot) state.slots += 1;
    state.code += Math.max(25, codeRate() * 120);
    state.energy = Math.min(99, state.energy + 20);
    addLicense(4);
    const next = ZONES[ZONES.indexOf(zone) + 1];
    if (next) {
      state.zones[next.id].unlocked = true;
      state.zones[next.id].virus = Math.max(state.zones[next.id].virus, 15);
      state.run.farm = true;
    } else {
      state.run.depth = state.run.best;
    }
    openModal(next ? "Zone reclaimed!" : "Digital World reclaimed!", `<div class="mon-head">${portrait(zone.boss)}<p>${catalog.species[zone.boss].name} has fallen. ${next ? `${next.name} is now open.` : "You freed every zone. The endless Rift is now open in Kernel Depths."}</p></div>
      <p class="muted">+25% Data income${slot ? " · +1 party slot" : ""}${first ? " · +1 Legacy Crest" : ""} · bonus Code, Energy, and a chip</p>${gift ? `<p class="good">${catalog.species[gift].name} scan filled to 100%. Convert it to add it to your team.</p>` : ""}
      ${next ? `<button type="button" class="primary" data-travel="${next.id}">Travel to ${next.name}</button>` : `<button type="button" class="primary" data-act="close">Enter the Rift</button>`}`);
    saveNow();
    render();
  }

  // ---- Crest shop, feeding, DNA, new game ----
  function perk(id) {
    return (state.perks && state.perks[id]) || 0;
  }

  function crestsFree() {
    return Math.max(0, state.crests - (state.crestSpent || 0));
  }

  function perkCost(def) {
    return def.cost * (perk(def.id) + 1);
  }

  function buyPerk(id) {
    const def = PERKS.find((d) => d.id === id);
    if (!def || perk(id) >= def.max) return;
    const cost = perkCost(def);
    if (crestsFree() < cost) return toast(`You need ${cost} Crests to spend.`);
    state.crestSpent = (state.crestSpent || 0) + cost;
    state.perks[id] = perk(id) + 1;
    sfx("buy");
    saveNow();
    render();
  }

  function shopHtml() {
    return `<h4 class="side-title">Crest shop · ${crestsFree()} to spend</h4>
      <p class="muted small">Spending Crests keeps their income bonus. Upgrades last through every reset.</p>
      ${PERKS.map((d) => {
        const n = perk(d.id);
        return `<div class="card"><h3>${d.name} · ${n}/${d.max}</h3><p class="muted small">${d.info}</p>
          ${n >= d.max ? `<p class="muted">Maxed</p>` : `<button type="button" data-perk="${d.id}" ${crestsFree() >= perkCost(d) ? "" : "disabled"}>Buy · ${perkCost(d)} Crests</button>`}</div>`;
      }).join("")}`;
  }

  function owned() {
    return [...livePartners(), ...state.bank];
  }

  function dupeOf(id) {
    return owned().find((p) => p.species === id) || owned().find((p) => (p.path || []).some((step) => step.species === id));
  }

  function feedGain(scan) {
    return 10 + Math.round(convertBonus(scan) / 2);
  }

  function askConvert(id) {
    const scan = state.scans[id] || 0;
    if (scan < 100 || state.egg || !catalog.species[id]) return;
    const dupe = dupeOf(id);
    if (!dupe) return convert(id);
    openModal(`Convert ${catalog.species[id].name}`, `<div class="mon-head">${portrait(id)}<p>You already have ${partnerName(dupe)}${dupe.species === id ? "" : `, which came from ${catalog.species[id].name}`}.</p></div>
      <button type="button" class="choice evo-choice" data-feed="${id}"><span class="evo-copy"><strong>Feed to ${partnerName(dupe)}</strong><span class="muted">+${feedGain(scan)}% power and income, up to +150%</span></span></button>
      <button type="button" class="choice evo-choice" data-keep="${id}"><span class="evo-copy"><strong>Keep as a new Digimon</strong><span class="muted">${convertBonus(scan) ? `+${convertBonus(scan)}% power and income` : "No bonus"}</span></span></button>`);
  }

  function feed(id) {
    const scan = state.scans[id] || 0;
    const dupe = dupeOf(id);
    if (scan < 100 || !dupe || state.egg) return;
    dupe.talent = Math.min(150, (dupe.talent || 0) + feedGain(scan));
    state.scans[id] = 0;
    state.stats.recruits += 1;
    closeModal();
    toast(`${partnerName(dupe)} absorbed the data. Bonus is now +${dupe.talent}%.`);
    saveNow();
    render();
  }

  function fusionsFor(p) {
    return FUSIONS.filter(([a, b, to]) => catalog.species[to] && (a === p.species || b === p.species)).map(([a, b, to]) => {
      const other = a === p.species ? b : a;
      const tier = catalog.species[to].stage === "mega" && p.stage === "mega" ? "ultra" : catalog.species[to].stage;
      const levels = (GATES[tier] || {}).levels || 0;
      return { other, to, levels, open: state.run.best >= levels, mate: owned().find((m) => m !== p && m.species === other && !onTrip(m)) };
    });
  }

  function fusionHtml(lead) {
    const list = fusionsFor(lead);
    if (!list.length) return "";
    return `<p class="muted small">DNA digivolution fuses two Digimon you own into one. It costs no Data.</p><div class="evo-list">${list.map((fz, i) => {
      const known = hasEncountered(fz.to);
      const mateName = hasEncountered(fz.other) || fz.mate ? catalog.species[fz.other].name : "???";
      return `<button type="button" class="choice evo-choice dna" data-fuse="${i}" ${fz.mate && fz.open ? "" : "disabled"}>
        ${known ? `<span class="evo-art" data-portrait="${fz.to}" data-fit="center" aria-hidden="true"></span>` : `<span class="evo-art" aria-hidden="true">?</span>`}
        <span class="evo-copy"><strong>DNA: ${known ? catalog.species[fz.to].name : "???"}</strong><span class="req ${fz.mate ? "ok" : ""}">${fz.mate ? "✓" : "🔒"} Fuse with ${mateName}</span>${fz.open ? "" : `<span class="req">🔒 Clear level ${depthName(fz.levels - 1)}</span>`}</span></button>`;
    }).join("")}</div>`;
  }

  async function fuse(index) {
    const lead = livePartners()[0];
    if (!lead || evolving) return;
    const fz = fusionsFor(lead)[index];
    if (!fz || !fz.mate || !fz.open) return;
    const spec = catalog.species[fz.to];
    const from = `${partnerName(lead)} and ${partnerName(fz.mate)}`;
    const fromId = lead.species;
    evolving = true;
    bump("fusions");
    closeModal();
    state.partners = state.partners.filter((p) => p !== fz.mate);
    state.bank = state.bank.filter((p) => p !== fz.mate);
    lead.path = [...(lead.path || []), { species: lead.species, stage: lead.stage, ultra: !!lead.ultra, mate: fz.mate }];
    lead.ultra = spec.stage === "mega" && lead.stage === "mega";
    lead.species = spec.id;
    lead.stage = spec.stage;
    lead.attribute = spec.attribute;
    lead.talent = Math.min(150, Math.max(lead.talent || 0, fz.mate.talent || 0) + 20);
    lead.sync = Math.max(lead.sync, fz.mate.sync);
    lead.aptitude = Math.min(100, Math.max(lead.aptitude, fz.mate.aptitude) + 5);
    freshForm(lead);
    state.stats.peak = Math.max(state.stats.peak, tierRank(tierOf(lead)));
    markGuide(spec.id);
    saveNow();
    await evolveScene(fromId, spec.id, from);
    evolving = false;
    render();
    if (sprites[0]) sprites[0].play("evolve_in");
    openModal("DNA digivolution!", `<div class="evo-reveal">
      <div class="evo-reveal-art" data-portrait="${spec.id}" data-fit="center" aria-hidden="true"></div>
      <p>${from} fused into</p><h3>${spec.name}</h3>
      <p class="muted">${tierName(tierOf(lead))} · ${spec.attribute} · +${lead.talent}% bonus</p></div>`);
  }

  function askNewGame() {
    openModal("Start a new game?", `<p>This erases all progress in this browser, including your Digimon, discoveries, and Crests. Export your save first if you might want it back.${cloudLink() ? " This browser will be unlinked from your cloud save, which stays intact." : ""}</p>
      <div class="row"><button type="button" data-act="close">Cancel</button><button type="button" class="danger" data-act="new-game-go">Erase and start over</button></div>`);
  }

  function newGame() {
    const settings = { ...state.settings, paused: false };
    state = defaultState();
    state.settings = settings;
    setCloudLink(null);
    bonusCache = null;
    vitals = {};
    state.seenOpening = true;
    daily = null;
    charge = 0;
    clearFoe();
    closeModal();
    setDrawer(false);
    saveNow();
    render();
    toast("A new Digi-Egg is waiting.");
  }

  function travel(id) {
    const idx = ZONES.findIndex((z) => z.id === id);
    if (idx < 0) return;
    if (!state.zones[id].unlocked) {
      const prev = ZONES[idx - 1];
      toast(`${ZONES[idx].name} is sealed. Clear all 5 levels of ${prev.name} to open it.`);
      return;
    }
    if (id !== state.zoneId || depthInfo(state.run.depth).zi !== idx) {
      leaveModes();
      state.hunt = null;
      state.run.depth = maxDepthIn(idx);
      state.run.farm = state.run.depth < state.run.best;
      clearFoe();
    }
    state.zoneId = id;
    livePartners().forEach((p) => { p.zoneId = id; });
    closeModal();
    render();
  }

  function buyBuilding(id, max) {
    const def = BUILDINGS.find((b) => b.id === id);
    if (!def) return;
    let bought = 0;
    do {
      const count = built(id);
      if (def.max && count >= def.max) break;
      const cost = buildCost(def);
      if (state.data < cost.data || state.code < cost.code) break;
      state.data -= cost.data;
      state.code -= cost.code;
      state.buildings[id] = count + 1;
      bought += 1;
    } while (max && bought < 25);
    if (!bought) {
      toast("Not enough resources for that building.");
      return;
    }
    saveNow();
    render();
  }

  function buySlot() {
    if (state.slots >= 6) return toast("Your party is already at the maximum of 6 slots.");
    const cost = slotCost();
    if (state.data < cost) {
      openModal("Party slot", `<p>The next slot costs ${fmt(cost)} Data. You have ${fmt(state.data)}.</p><p class="muted small">Each boss you defeat also gives a free slot.</p>`);
      return;
    }
    state.data -= cost;
    state.slots += 1;
    toast(`Party slot unlocked (${state.slots}/6).`);
    saveNow();
    render();
  }

  function movePartner(kind, id) {
    if (state.egg || evolving) return;
    if (kind === "withdraw") {
      const i = state.bank.findIndex((p) => p.uid === id);
      if (i < 0 || onTrip(state.bank[i])) return;
      const [p] = state.bank.splice(i, 1);
      p.zoneId = state.zoneId;
      if (livePartners().length < partyCap()) state.partners.push(p);
      else state.bank.unshift(state.partners.splice(0, 1, p)[0]);
    } else {
      const i = state.partners.findIndex((p) => p.uid === id);
      if (i < 0) return;
      if (kind === "store") {
        if (state.partners.length < 2) return;
        state.bank.unshift(state.partners.splice(i, 1)[0]);
      } else {
        state.partners.unshift(state.partners.splice(i, 1)[0]);
      }
    }
    saveNow();
    render();
  }

  function transferPayout() {
    const ch = challenge();
    return Math.round((Math.floor(Math.min(30, state.run.best) / 2) + state.stats.peak + Math.floor(state.stats.rift / 2)) * (ch ? ch.mult : 1) * (1 + proto("legacy") * 0.5));
  }

  function canWorldReset() {
    return state.generation >= 3 && state.zones.kernel.rivalDown;
  }

  function resetRun() {
    bestDepth();
    const owned = [...livePartners(), ...state.bank];
    state.bank = [];
    for (let i = 0; i < owned.length; i += 1) {
      const p = owned[i];
      for (let n = 0; n < 10 && stepBack(p); n += 1) state.guide[p.species] = true;
      owned.push(...state.bank.splice(0));
      if (LINE.indexOf(p.stage) > 0) {
        // No earlier form on record, so this partner is reborn as a new baby.
        const spec = catalog.species[catalog.starterEgg()];
        Object.assign(p, { species: spec.id, stage: spec.stage, attribute: spec.attribute, ultra: false, path: [] });
        state.guide[spec.id] = true;
      }
      p.aptitude = Math.min(100, p.aptitude + 5);
      p.sync = Math.max(8, p.sync * 0.3);
      p.zoneId = "file";
      p.mastery = 0;
      freshForm(p);
    }
    const base = defaultState();
    Object.assign(state, {
      data: 0, code: 0, energy: 12, egg: true, started: false, partners: [], bank: owned,
      zoneId: "file", zones: base.zones, buildings: {}, weather: base.weather, rebootAt: base.rebootAt, burstUntil: 0, run: base.run, hunt: null,
      slots: Math.min(6, 1 + Math.floor(state.generation / 2)),
    });
    state.run.challenge = state.nextChallenge || null;
    state.nextChallenge = null;
    headStart();
    vitals = {};
    state.stats.peak = 0;
    state.stats.rift = 0;
    daily = null;
    clearFoe();
    closeModal();
    setDrawer(false);
    saveNow();
    render();
  }

  function transfer() {
    if (bossesDown() < 2) return;
    const payout = transferPayout();
    const run = () => {
      state.crests += payout;
      if (state.run.challenge) { state.cleared[state.run.challenge] = true; bump("challenges"); }
      state.generation += 1;
      resetRun();
    };
    if (state.settings.confirmPrestige) {
      openModal("Generation Transfer", `<p>Reset this generation for +${payout} Legacy Crests?</p>${state.nextChallenge ? `<p>Next run challenge: ${CHALLENGES.find((c) => c.id === state.nextChallenge).name}.</p>` : ""}<button type="button" class="primary" id="confirm-transfer">Confirm</button>`);
      $("confirm-transfer").onclick = run;
    } else run();
  }

  function worldReset() {
    if (!canWorldReset()) return;
    openModal("World Reset", `<p>Give up ${state.crests} Crests for +${state.generation} Kernel? Bosses in the new world are stronger.</p><button type="button" class="primary" id="confirm-world">Confirm</button>`);
    $("confirm-world").onclick = () => {
      state.kernel += state.generation;
      state.world += 1;
      state.generation = 1;
      state.crests = 0;
      state.crestSpent = 0;
      resetRun();
    };
  }

  function catchUp() {
    const elapsed = Math.min(8 * 3600, Math.max(0, (Date.now() - (state.lastSeen || Date.now())) / 1000));
    if (elapsed < 5 || !state.started) return;
    const dataGain = dataRate() * elapsed * (0.5 + lab("off") * 0.05);
    const codeGain = codeRate() * elapsed * (0.5 + lab("off") * 0.05);
    state.data += dataGain;
    state.code += codeGain;
    state.energy = Math.min(99, state.energy + energyRate() * elapsed);
    const away = Math.floor(elapsed / 30);
    livePartners().forEach((p) => { addSync(p, syncRate(p) * elapsed * 0.5); p.age += elapsed; p.wins += away; p.xp = (p.xp || 0) + Math.min(100, away / 4); });
    state.stats.wins += away;
    const off = offlineProgress(elapsed);
    const top = Object.entries(off.scans).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const z = state.zones[state.zoneId];
    z.virus = Math.min(100, z.virus + elapsed * 0.01);
    if (elapsed < 60) return;
    openModal("Return report", `<p>You were away ${Math.round(elapsed / 60)} min.</p><p>Data +${fmt(dataGain)} · Code +${fmt(codeGain)}</p><p>Your team won ${away} battles while you were away.</p>
      ${off.levels ? `<p class="good">Cleared ${off.levels} level${off.levels > 1 ? "s" : ""} and reached ${depthName(state.run.best)}.</p>` : ""}
      ${top.length ? `<ul class="checks near">${top.map(([id, v]) => `<li><span>${catalog.species[id].name}</span><span>+${v}% scan</span></li>`).join("")}</ul>` : ""}`);
  }

  function refreshLive() {
    const z = state.zones[state.zoneId];
    const line = $("virus-line");
    if (line) line.textContent = `Virus ${Math.round(z.virus)} · ${z.virus >= 70 ? "critical" : Math.max(0, Math.round((70 - z.virus) / 0.12)) + "s to critical"}`;
    const fill = $("virus-fill");
    if (fill) setWidth(fill, Math.min(100, z.virus) + "%");
    const cleanBtn = document.querySelector('[data-act="clean"]');
    if (cleanBtn) cleanBtn.classList.toggle("hint", z.virus > 55);
    const haze = $("virus-haze");
    if (haze) haze.classList.toggle("hot", z.virus > 55);
    if (window.DigiField) window.DigiField.setVirus(z.virus);
    const lead = livePartners()[0];
    const evo = document.querySelector('#stage-actions [data-act="evolve"]');
    if (evo) evo.classList.toggle("hint", canEvolve(lead));
    const burst = document.querySelector('[data-act="burst"]');
    if (burst) burst.disabled = state.energy < 8;
    const bar = document.querySelector(".partner-card.lead .sync b");
    if (bar && lead) setWidth(bar, Math.max(6, Math.min(100, lead.sync)) + "%");
  }

  function tick() {
    const now = Date.now();
    const dt = Math.min(1, (now - lastTick) / 1000);
    lastTick = now;
    if (state && now - (slowTick.t || 0) > 2000) { slowTick.t = now; slowTick(now); }
    if (!state || state.settings.paused) return;
    state.energy = Math.min(99, state.energy + energyRate() * dt);
    if (state.started) {
      state.data += dataRate() * dt;
      state.code += codeRate() * dt;
      combatTick(dt);
      const z = state.zones[state.zoneId];
      z.virus = Math.min(100, z.virus + 0.12 * dt * (1 - built("firewall") * 0.1));
      livePartners().forEach((p) => {
        p.age += dt;
        addSync(p, syncRate(p) * dt);
        if (z.virus > 40) {
          p.neglect = (p.neglect || 0) + dt;
          if (p.neglect >= 20) { p.neglect = 0; p.mistakes += 1; }
        }
      });
      if (now >= state.rebootAt) {
        z.virus = Math.min(100, z.virus + 20);
        state.rebootAt = now + 8 * 60 * 1000;
        state.goals.reboot = true;
        toast(`Reboot! Virus surged in ${currentZone().name}.`);
      }
    }
    renderResources.quiet = true;
    renderResources();
    renderResources.quiet = false;
    if (now - (tick.last || 0) >= 1000) {
      renderResources();
      tick.last = now;
      checkGoals();
      const sl = $("slack-btn");
      if (sl && livePartners()[0]) { sl.disabled = !!slackWait(livePartners()[0]); setText(sl, slackLabel(livePartners()[0])); }
      if (state.started) checkAchievements();
      runAutos();
      cupScore();
      if (now - (tick.hub || (tick.hub = now)) > 120000) { tick.hub = now; if (profile() && !document.hidden) hubSync().catch(() => {}); }
      checkStory();
      renderGoals();
      refreshLive();
      refreshDock();
      updateTip();
      if (activeTab === "events" && !$("drawer").classList.contains("hidden") && Math.floor(now / 1000) % 10 === 0 && !(document.activeElement && document.activeElement.tagName === "SELECT")) renderSide();
      if (now - (tick.cloud || (tick.cloud = now)) > 300000) { tick.cloud = now; cloudUpload(false, true); }
    }
    if (now - (state.lastSeen || 0) >= 10000) saveNow();
  }

  // ---- Expansion systems ----
  const ROLES = DigiContent.ROLES;
  const ROLE_DMG = { attacker: 1, healer: 0.85, tank: 0.85, buffer: 0.85 };
  const CHIP_STATS = { power: "power", income: "income", hp: "HP", crit: "crit chance", charge: "Special charge" };
  const CHIP_TIERS = [["Common", 1, 50], ["Rare", 1.6, 32], ["Epic", 2.4, 14], ["Legendary", 3.5, 4]];
  const CHIP_BASE = { power: 6, income: 8, hp: 10, crit: 2, charge: 5 };
  const TRIPS = [
    { id: "short", name: "Scout", mins: 5, data: 300, scan: 3, chip: 0 },
    { id: "mid", name: "Survey", mins: 30, data: 1500, scan: 10, chip: 1 },
    { id: "long", name: "Expedition", mins: 120, data: 5000, scan: 25, chip: 2 },
  ];
  const CHALLENGES = [
    { id: "virus", name: "Virus only", info: "Only Virus partners deal damage. Babies are exempt.", mult: 1.5 },
    { id: "notrain", name: "No training", info: "Training is disabled.", mult: 2 },
    { id: "solo", name: "Lone wolf", info: "Only one party slot.", mult: 1.75 },
    { id: "rush", name: "Sudden death", info: "Boss timer is halved.", mult: 1.5 },
  ];
  const RAID_BOSSES = ["zeedmillenniummon", "lucemonsatanmode", "apocalymon", "armageddemon", "deathxmon", "ordinemon", "belphemonragemode", "diaboromon"];
  const BOND_AT = 150;
  const BOND_MAX = 1000;
  const ACHIEVEMENTS = [
    ["w100", "Brawler", "Win 100 battles", () => state.stats.wins, 100, 1],
    ["w1000", "Veteran", "Win 1,000 battles", () => state.stats.wins, 1000, 3],
    ["w10000", "Warlord", "Win 10,000 battles", () => state.stats.wins, 10000, 10],
    ["b10", "Boss Hunter", "Defeat 10 bosses", () => stat("bosses"), 10, 1],
    ["b100", "Giant Slayer", "Defeat 100 bosses", () => stat("bosses"), 100, 5],
    ["g5", "Prospector", "Defeat 5 golden Digimon", () => stat("gold"), 5, 2],
    ["g50", "Midas", "Defeat 50 golden Digimon", () => stat("gold"), 50, 8],
    ["x10", "Debugger", "Defeat 10 glitched Digimon", () => stat("glitch"), 10, 3],
    ["c10", "Recruiter", "Convert 10 Digimon", () => state.stats.recruits, 10, 2],
    ["c50", "Commander", "Convert 50 Digimon", () => state.stats.recruits, 50, 5],
    ["d100", "Researcher", "Discover 100 Digimon", () => Object.keys(state.guide).length, 100, 3],
    ["d500", "Archivist", "Discover 500 Digimon", () => Object.keys(state.guide).length, 500, 10],
    ["e10", "Mentor", "Digivolve 10 times", () => stat("evolves"), 10, 1],
    ["f1", "Geneticist", "Perform a DNA digivolution", () => stat("fusions"), 1, 3],
    ["t5", "Explorer", "Finish 5 expeditions", () => stat("trips"), 5, 2],
    ["k1", "World Saver", "Clear Kernel Depths", () => (state.trophies.kernel ? 1 : 0), 1, 5],
    ["r1", "Raider", "Defeat a weekly raid boss", () => stat("raids"), 1, 5],
    ["ch1", "Daredevil", "Finish a challenge run", () => stat("challenges"), 1, 5],
    ["s100", "Specialist", "Use Special 100 times", () => stat("specials"), 100, 2],
    ["dl1", "Delver", "Clear the Glitch Depths", () => stat("delves"), 1, 3],
    ["al5", "Fellowship", "Recruit 5 story allies", () => Object.keys(state.allies || {}).length, 5, 3],
    ["q1", "Confidant", "Finish a side story", () => Object.values(state.quests || {}).filter((n) => n >= 3).length, 1, 3],
    ["root1", "Architect", "Gain Root Access", () => (state.root ? state.root.n : 0), 1, 10],
    ["bond", "Inseparable", "Max out a bond", () => Math.max(0, ...Object.values(state.bonds)), BOND_MAX, 3],
  ];
  const TIPS = [
    ["attack", '[data-act="click"]', "Your partner fights on its own. Tap Attack or the enemy for extra hits.", () => true],
    ["train", "#train-btn", "Spend Data here to train. Each level adds 4% power.", () => state.data >= trainCost() && state.run.train < trainCap()],
    ["special", "#special-btn", "Special charges as you fight and lands a huge hit.", () => charge >= 0.8],
    ["evolve", '[data-act="evolve"]', "Your partner is ready to digivolve!", () => canEvolve(livePartners()[0])],
    ["map", "#map-btn", "Open the world map to travel and see where Digimon live.", () => state.run.best >= 1],
    ["convert", "#convert-btn", "A scan hit 100%. Convert it into a new partner.", () => readyScans().length > 0],
    ["events", '.dock [data-drawer="events"]', "Events holds dungeons, side stories, the Daily Rift, raids, and expeditions.", () => state.run.best >= 3],
  ];
  let vitals = {};
  let teamShield = 0;
  let supportClock = 0;
  let tipShown = null;
  let mapPick = 0;
  let bonusCache = null;

  function sfx(name) {
    if (window.DigiAudio) DigiAudio.play(name);
  }

  function stat(k) {
    return state.stats[k] || 0;
  }

  function bump(k, n = 1) {
    state.stats[k] = stat(k) + n;
  }

  function initExtras() {
    ["bonds", "ach", "tips", "sets", "cleared"].forEach((k) => { if (!state[k] || typeof state[k] !== "object") state[k] = {}; });
    ["chips", "trips", "presets"].forEach((k) => { if (!Array.isArray(state[k])) state[k] = []; });
    state.chips = state.chips.filter((c) => c && CHIP_STATS[c.stat] && CHIP_TIERS[c.tier]);
    state.trips = state.trips.filter((t) => t && TRIPS.some((d) => d.id === t.kind));
    if (!ACHIEVEMENTS.some((a) => a[0] === state.title)) state.title = "";
    if (state.run.challenge && !CHALLENGES.some((c) => c.id === state.run.challenge)) state.run.challenge = null;
    if (state.nextChallenge && !CHALLENGES.some((c) => c.id === state.nextChallenge)) state.nextChallenge = null;
    if (!state.audioV1) { state.settings.mute = false; state.audioV1 = true; }
    bonusCache = null;
  }

  // ---- Bonuses ----
  function setDone(set) {
    return set.ids.every((id) => state.guide[id]);
  }

  function setBonus(kind) {
    const n = Object.keys(state.guide).length;
    if (!bonusCache || bonusCache.n !== n) {
      bonusCache = { n, power: 0, income: 0 };
      DigiContent.SETS.forEach((set) => { if (setDone(set)) bonusCache[set.kind] += set.bonus; });
    }
    return 1 + bonusCache[kind] / 100;
  }

  function roleOf(p) {
    const s = catalog.species[p.species];
    return (s && s.role) || "attacker";
  }

  function chipOf(p) {
    return p.chip ? state.chips.find((c) => c.id === p.chip) : null;
  }

  function chipVal(p, k) {
    const c = chipOf(p);
    return c && c.stat === k ? Number(c.val) || 0 : 0;
  }

  function teamChip(k) {
    return livePartners().reduce((sum, p) => sum + chipVal(p, k), 0);
  }

  function allowed(p) {
    return state.run.challenge !== "virus" || p.attribute === "Virus" || tierRank(p.stage) < 2;
  }

  function partyCap() {
    return state.run.challenge === "solo" ? 1 : state.slots;
  }

  function extraPower() {
    const boosters = Math.min(2, livePartners().filter((p) => roleOf(p) === "buffer" && allowed(p)).length);
    return setBonus("power") * (1 + boosters * 0.15);
  }

  // ---- Team health ----
  function maxHp(p) {
    return 100 * (roleOf(p) === "tank" ? 2 : 1) * (1 + (chipVal(p, "hp") + skill(p, "hp")) / 100) * delveHp() * (1 + syn("hp") / 100);
  }

  function hpOf(p) {
    return vitals[p.uid] === undefined ? maxHp(p) : Math.min(maxHp(p), vitals[p.uid]);
  }

  function standing() {
    return livePartners().filter((p) => hpOf(p) > 0);
  }

  function healTeam(frac) {
    livePartners().forEach((p) => {
      const hp = hpOf(p);
      vitals[p.uid] = frac >= 1 ? maxHp(p) : Math.min(maxHp(p), hp + maxHp(p) * frac);
    });
  }

  function startFightVitals(f) {
    if (f.boss || !standing().length) vitals = {};
    else healTeam(0.35);
    teamShield = livePartners().some((p) => roleOf(p) === "tank") ? 40 : 0;
    supportClock = 0;
  }

  function foeStrike(f) {
    const up = standing();
    if (!up.length) return;
    if (f.frozen > 0 || f.stun > 0) return;
    const mine = f.duel ? daily.duel.myPower : teamPower();
    const ratio = Math.max(0.3, Math.min(3, (f.par || f.dps || 1) / Math.max(0.001, mine)));
    let dmg = (f.boss ? 7 : 9) * ratio * (1 + (up.length - 1) * 0.35);
    if (f.mech && f.mech.id === "enrage" && f.phase) dmg *= 1.5;
    if (f.shifted) dmg *= 1.2;
    if (teamShield > 0) {
      const used = Math.min(teamShield, dmg);
      teamShield -= used;
      dmg -= used;
    }
    if (dmg <= 0) return;
    const tanks = up.filter((p) => roleOf(p) === "tank");
    const pool = tanks.length && Math.random() < 0.7 ? tanks : up;
    const target = pickTarget(pool);
    if (rowOf(target) === "back") dmg *= 0.8;
    dmg *= (1 - syn("guard") / 100) * (1 - skill(target, "guard") / 100) * Math.max(0.4, 1 - relic("shell") * 0.2);
    vitals[target.uid] = Math.max(0, hpOf(target) - dmg);
    if (vitals[target.uid] <= 0) {
      sfx("ko");
      floatGain(`${partnerName(target)} is down!`, "buff");
      const s = sprites[livePartners().indexOf(target)];
      if (s) s.play("ko");
    }
  }

  function supportTick(f, dt) {
    f.strike = (f.strike || 0) + dt;
    supportClock += dt;
    if (f.strike >= 1.5) {
      f.strike = 0;
      if (foeSprite) foeSprite.play("attack");
      foeStrike(f);
    }
    if (supportClock >= 3) {
      supportClock = 0;
      const up = standing();
      up.filter((p) => roleOf(p) === "healer").slice(0, 2).forEach(() => {
        const hurt = up.slice().sort((a, b) => hpOf(a) / maxHp(a) - hpOf(b) / maxHp(b))[0];
        if (hurt && hpOf(hurt) < maxHp(hurt)) {
          vitals[hurt.uid] = Math.min(maxHp(hurt), hpOf(hurt) + maxHp(hurt) * 0.18);
          sfx("heal");
        }
      });
      if (up.some((p) => roleOf(p) === "tank")) teamShield = Math.min(60, teamShield + 8);
    }
  }

  function refreshVitals() {
    livePartners().forEach((p, i) => {
      const el = i === 0 ? document.querySelector(".partner-card.lead") : document.querySelector(".ally-" + (i - 1));
      if (!el) return;
      const pct = (hpOf(p) / maxHp(p)) * 100;
      el.classList.toggle("ko", pct <= 0);
      const bar = el.querySelector(".hp i");
      if (bar) setWidth(bar, pct + "%");
    });
  }

  // ---- Bonds ----
  function bondKey(a, b) {
    return [a.uid, b.uid].sort().join("|");
  }

  function growBonds() {
    const team = livePartners();
    for (let i = 0; i < team.length; i += 1) for (let j = i + 1; j < team.length; j += 1) {
      const k = bondKey(team[i], team[j]);
      const before = state.bonds[k] || 0;
      state.bonds[k] = Math.min(BOND_MAX, before + 1);
      if (before < BOND_AT && state.bonds[k] >= BOND_AT) toast(`${partnerName(team[i])} and ${partnerName(team[j])} unlocked a combo attack!`);
    }
  }

  function bestBond(p) {
    let best = null;
    livePartners().forEach((o) => {
      if (o === p) return;
      const v = state.bonds[bondKey(p, o)] || 0;
      if (!best || v > best.v) best = { o, v };
    });
    return best;
  }

  // ---- Chips ----
  function rollChip(luck = 0) {
    let r = Math.random() * 100 + luck * 15;
    let tier = 0;
    for (let acc = 0; tier < CHIP_TIERS.length - 1; tier += 1) { acc += CHIP_TIERS[tier][2]; if (r < acc) break; }
    const keys = Object.keys(CHIP_STATS);
    const k = keys[Math.floor(Math.random() * keys.length)];
    const depthBoost = 1 + Math.min(30, state.run.best) / 30;
    const val = Math.max(1, Math.round(CHIP_BASE[k] * CHIP_TIERS[tier][1] * (k === "crit" || k === "charge" ? 1 : depthBoost) * (0.8 + Math.random() * 0.4)));
    const chip = { id: uid(), stat: k, tier, val };
    state.chips.push(chip);
    if (state.chips.length > 60) {
      const used = new Set(owned().map((p) => p.chip));
      const worst = state.chips.filter((c) => !used.has(c.id)).sort((a, b) => a.tier - b.tier)[0];
      if (worst) state.chips = state.chips.filter((c) => c !== worst);
    }
    return chip;
  }

  function chipName(c) {
    return `<span class="chip t${c.tier}">${CHIP_TIERS[c.tier][0]} +${Number(c.val)}% ${CHIP_STATS[c.stat]}</span>`;
  }

  function chipScore(c) {
    return c.tier * 100 + c.val;
  }

  function openChips(id) {
    const p = owned().find((x) => x.uid === id);
    if (!p) return;
    const list = state.chips.slice().sort((a, b) => chipScore(b) - chipScore(a));
    openModal(`Chip for ${partnerName(p)}`, list.length ? `<div class="evo-list">${list.map((c) => {
      const holder = owned().find((x) => x.chip === c.id);
      return `<button type="button" class="choice" data-equip="${c.id}" data-uid="${p.uid}">${chipName(c)} <span class="muted small">${holder === p ? "Equipped (tap to remove)" : holder ? "On " + partnerName(holder) : ""}</span></button>`;
    }).join("")}</div>` : `<p>No chips yet. Bosses and longer expeditions drop them.</p>`);
  }

  function equipChip(id, chipId) {
    const p = owned().find((x) => x.uid === id);
    if (!p) return;
    const same = p.chip === chipId;
    owned().forEach((x) => { if (x.chip === chipId) x.chip = null; });
    if (!same) p.chip = chipId;
    sfx("buy");
    closeModal();
    saveNow();
    render();
  }

  function autoEquip() {
    const list = state.chips.slice().sort((a, b) => chipScore(b) - chipScore(a));
    owned().forEach((x) => { x.chip = null; });
    livePartners().forEach((p, i) => { if (list[i]) p.chip = list[i].id; });
    toast(list.length ? "Equipped your best chips." : "No chips yet. Bosses drop them.");
    saveNow();
    render();
  }

  // ---- Presets ----
  function savePreset(i) {
    if (state.egg) return;
    state.presets[i] = livePartners().map((p) => p.uid);
    toast(`Saved team ${i + 1}.`);
    saveNow();
    renderSide();
  }

  function loadPreset(i) {
    const ids = state.presets[i];
    if (!ids || state.egg || evolving) return;
    const all = owned();
    const team = ids.map((id) => all.find((p) => p.uid === id)).filter((p) => p && !onTrip(p)).slice(0, partyCap());
    if (!team.length) return toast("None of that team is available.");
    team.forEach((p) => { p.zoneId = state.zoneId; });
    state.bank = all.filter((p) => !team.includes(p));
    state.partners = team;
    vitals = {};
    toast(`Switched to team ${i + 1}.`);
    saveNow();
    render();
  }

  function presetsHtml() {
    if (state.egg) return "";
    return `<div class="card"><h3>Teams</h3>${[0, 1, 2].map((i) => {
      const ids = state.presets[i];
      const mons = (ids || []).map((id) => owned().find((p) => p.uid === id)).filter(Boolean);
      return `<div class="preset"><span>${i + 1}</span><span class="preset-mons">${mons.map((p) => portrait(p.species)).join("") || `<span class="muted small">Empty</span>`}</span>
        ${mons.length ? `<button type="button" data-x="load:${i}">Use</button>` : ""}<button type="button" data-x="save:${i}">Save</button></div>`;
    }).join("")}
      <div class="row"><button type="button" data-x="autoequip">Auto-equip chips (${state.chips.length})</button></div></div>`;
  }

  // ---- Expeditions ----
  function onTrip(p) {
    return state.trips.some((t) => t.uid === p.uid);
  }

  function freeBank() {
    return state.bank.filter((p) => !onTrip(p));
  }

  function startTrip(kind) {
    const def = TRIPS.find((t) => t.id === kind);
    if (!def) return;
    if (state.trips.length >= 3) return toast("Three expeditions are already out.");
    const p = freeBank().sort((a, b) => partnerPower(b) - partnerPower(a))[0];
    if (!p) return toast("Send a Digimon to the DigiBank first.");
    state.trips.push({ uid: p.uid, kind, end: Date.now() + def.mins * 60000, depth: state.run.best });
    saveNow();
    renderSide();
  }

  function claimTrip(id, quiet) {
    const t = state.trips.find((x) => x.uid === id);
    if (!t || Date.now() < t.end) return;
    const def = TRIPS.find((d) => d.id === t.kind);
    state.trips = state.trips.filter((x) => x !== t);
    const data = Math.max(50, dataRate() * def.data);
    state.data += data;
    const depth = Math.min(state.run.best, Number(t.depth) || 0);
    const pool = levelPool(depth);
    const target = state.hunt && catalog.species[state.hunt] ? state.hunt : pool[Math.floor(Math.random() * pool.length)];
    const got = addScan(target, scanGain(target) * def.scan);
    const chips = Array.from({ length: def.chip }, () => rollChip(def.chip - 1));
    bump("trips");
    if (quiet) { toast(`${def.name} auto-claimed: +${fmt(data)} Data.`); return; }
    sfx("rare");
    openModal(`${def.name} complete`, `<p>+${fmt(data)} Data</p><p>+${got}% ${catalog.species[target].name} scan</p>${chips.map((c) => `<p>${chipName(c)}</p>`).join("")}`);
    saveNow();
    render();
  }

  function minsLeft(end) {
    const s = Math.max(0, Math.ceil((end - Date.now()) / 1000));
    return s >= 3600 ? `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m` : s >= 60 ? `${Math.ceil(s / 60)}m` : `${s}s`;
  }

  // ---- Weekly raid ----
  function weekKey() {
    return Math.floor((Date.now() / 86400000 + 3) / 7);
  }

  function raidState() {
    const wk = weekKey();
    if (!state.raid || state.raid.wk !== wk) state.raid = { wk, done: 0, paid: 0, next: 0, tries: 0 };
    return state.raid;
  }

  function raidBoss() {
    return RAID_BOSSES[weekKey() % RAID_BOSSES.length];
  }

  // Raid health is measured in seconds of the team's own damage, so it stays fair all week.
  const RAID_HP = 300;

  function startRaid() {
    const r = raidState();
    if (state.egg || r.done >= 1 || Date.now() < r.next) return;
    leaveModes();
    state.hunt = null;
    r.tries += 1;
    daily = { raid: true, wave: 3, boss: raidBoss(), foes: [], rule: { name: "Weekly Raid" }, mech: MECHS[weekKey() % 2 ? 0 : 2], power: teamPower() };
    closeModal();
    setDrawer(false);
    spawnFoe();
  }

  function bankRaid() {
    if (!daily || !daily.raid || !fight || !fight.raid) return;
    const r = raidState();
    r.done = Math.min(1, Math.max(r.done, 1 - fight.hp / fight.max));
    r.next = fight.time >= 5 ? Date.now() + 5 * 60000 : 0;
    const marks = Math.floor(r.done * 4 + 1e-9);
    const lines = [];
    while (r.paid < marks) {
      r.paid += 1;
      const crests = r.paid === 4 ? 6 : 2;
      state.crests += crests;
      lines.push(`${r.paid * 25}%: +${crests} Crests, ${chipName(rollChip(r.paid))}`);
      if (r.paid === 4) {
        bump("raids");
        addScan(fight.id, 100);
        lines.push(`+100% ${catalog.species[fight.id].name} scan`);
      }
    }
    if (lines.length) sfx("boss");
    if (profile()) hubSync().catch(() => {});
    openModal(r.done >= 1 ? "Raid boss defeated!" : "Raid attempt over", `<p>${catalog.species[fight.id].name} is ${Math.floor(r.done * 100)}% down. Damage carries over all week.</p>${lines.map((l) => `<p>${l}</p>`).join("")}`);
    daily = null;
    saveNow();
  }

  // ---- Challenges ----
  function challenge() {
    return CHALLENGES.find((c) => c.id === state.run.challenge) || null;
  }

  function pickChallenge(id) {
    state.nextChallenge = state.nextChallenge === id ? null : id;
    saveNow();
    renderSide();
  }

  function quitChallenge() {
    state.run.challenge = null;
    toast("Challenge abandoned. This run pays normally.");
    saveNow();
    render();
  }

  function challengeHtml() {
    const cur = challenge();
    return `<h4 class="side-title">Challenge runs</h4>
      ${cur ? `<div class="card"><h3>Active: ${cur.name}</h3><p class="muted small">${cur.info} Pays x${cur.mult} Crests.</p><button type="button" data-x="quitch">Abandon</button></div>` : ""}
      <p class="muted small">Pick one for your next Generation Transfer.</p>
      ${CHALLENGES.map((c) => `<div class="card"><h3>${c.name} · x${c.mult}${state.cleared[c.id] ? " ✓" : ""}</h3><p class="muted small">${c.info}</p>
        <button type="button" data-x="ch:${c.id}" class="${state.nextChallenge === c.id ? "hint" : ""}">${state.nextChallenge === c.id ? "Selected" : "Select"}</button></div>`).join("")}`;
  }

  // ---- Achievements ----
  function checkAchievements() {
    const fresh = ACHIEVEMENTS.filter((a) => !state.ach[a[0]] && a[3]() >= a[4]);
    if (!fresh.length) return;
    fresh.forEach((a) => { state.ach[a[0]] = true; state.crests += a[5]; });
    if (!state.title) state.title = fresh[0][0];
    sfx("rare");
    toast(fresh.length > 1 ? `${fresh.length} achievements unlocked!` : `Achievement: ${fresh[0][1]}! +${fresh[0][5]} Crest${fresh[0][5] > 1 ? "s" : ""}.`);
  }

  function titleName() {
    const a = ACHIEVEMENTS.find((x) => x[0] === state.title);
    return a ? a[1] : "";
  }

  function bar(v) {
    return `<span class="scan-bar"><i style="width:${Math.min(100, v * 100)}%"></i></span>`;
  }

  function renderExtraTab() {
    if (activeTab === "events") {
      const r = raidState();
      const plan = dailyPlan();
      const done = state.dailyDone === plan.key;
      const wait = Date.now() < r.next;
      const g = sub.events;
      if (g !== "battle" && g !== "away") { $("side-body").innerHTML = subnav("events") + ({ story: talesHtml, arc: arcHtml, games: gamesHtml }[g] || todayHtml)(); return true; }
      $("side-body").innerHTML = subnav("events") + (g === "battle" ? `${helperHtml()}${delveCard()}
        <div class="card"><h3>Daily Rift</h3><div class="mon-head">${portrait(plan.boss)}<p class="small"><strong>${plan.rule.name}</strong><br>${plan.rule.info}</p></div>
          <button type="button" data-act="daily" ${state.egg ? "disabled" : ""}>${done ? "Cleared today" : "View"}</button></div>
        <div class="card"><h3>Weekly Raid</h3><div class="mon-head">${portrait(raidBoss())}<p class="small"><strong>${catalog.species[raidBoss()].name}</strong><br>Damage carries over between 30s attempts. Rewards at every 25%.</p></div>
          ${bar(r.done)}<p class="muted small">${Math.floor(r.done * 100)}% defeated</p>
          <button type="button" data-x="raid" ${state.egg || r.done >= 1 || wait ? "disabled" : ""}>${r.done >= 1 ? "Defeated this week" : wait ? `Next attempt in ${minsLeft(r.next)}` : "Attack"}</button></div>
        ${bountyHtml()}` : `${breedHtml()}
        <h4 class="side-title">Expeditions ${state.trips.length}/3</h4>
        ${state.trips.map((t) => {
          const p = owned().find((x) => x.uid === t.uid);
          const def = TRIPS.find((d) => d.id === t.kind);
          const ready = Date.now() >= t.end;
          return `<div class="card"><div class="mon-head">${p ? portrait(p.species) : ""}<p>${p ? partnerName(p) : "Team"} · ${def.name}</p></div>
            <button type="button" class="${ready ? "primary" : ""}" data-x="claim:${t.uid}" ${ready ? "" : "disabled"}>${ready ? "Claim" : `Back in ${minsLeft(t.end)}`}</button></div>`;
        }).join("")}
        <p class="muted small">Sends your strongest free DigiBank Digimon (${freeBank().length} free). Scan data goes to your hunt target if you have one.</p>
        ${TRIPS.map((d) => `<div class="card"><h3>${d.name} · ${d.mins < 60 ? d.mins + " min" : d.mins / 60 + " hr"}</h3>
          <p class="muted small">${Math.round(d.data / 60)} min of Data, ${d.scan}x scan${d.chip ? `, ${d.chip} chip${d.chip > 1 ? "s" : ""}` : ""}</p>
          <button type="button" data-x="trip:${d.id}" ${state.trips.length >= 3 || !freeBank().length ? "disabled" : ""}>Send</button></div>`).join("")}`);
      return true;
    }
    if (activeTab === "records") {
      const g = sub.records;
      $("side-body").innerHTML = subnav("records") + (g === "stats" ? `<button type="button" data-v="recap">📸 Share recap card</button>` + statsHtml() : g === "speed" ? speedHtml() : g === "story" ? storyLog() : g === "ach" ? `<h4 class="side-title">Achievements ${Object.keys(state.ach).length}/${ACHIEVEMENTS.length}</h4>
        ${ACHIEVEMENTS.map((a) => {
          const got = state.ach[a[0]];
          const v = Math.min(a[4], a[3]());
          return `<div class="card"><h3>${a[1]}</h3><p class="muted small">${a[2]} · ${fmt(v)}/${fmt(a[4])} · ${a[5]} Crest${a[5] > 1 ? "s" : ""}</p>${bar(v / a[4])}
            ${got ? `<div class="row"><button type="button" data-x="title:${a[0]}" class="${state.title === a[0] ? "hint" : ""}">${state.title === a[0] ? "Title in use" : "Use title"}</button></div>` : ""}</div>`;
        }).join("")}` : `<h4 class="side-title">Collection sets</h4>
        ${DigiContent.SETS.map((set) => {
          const ids = set.ids.filter((id) => catalog.species[id]);
          const n = ids.filter((id) => state.guide[id]).length;
          return `<div class="card"><h3>${set.name} · ${n}/${ids.length}</h3><p class="${n === ids.length ? "good" : "muted"} small">+${set.bonus}% ${set.kind}</p>
            <div class="preset-mons">${ids.map((id) => (state.guide[id] ? `<span title="${catalog.species[id].name}">${portrait(id)}</span>` : `<span class="unknown-mon">?</span>`)).join("")}</div></div>`;
        }).join("")}`);
      return true;
    }
    return false;
  }

  // ---- World map ----
  const MAP_POS = [[16, 72], [30, 34], [50, 62], [66, 26], [80, 66], [90, 30]];

  function openWorldMap(pick) {
    mapPick = pick === undefined ? depthInfo(state.run.depth).zi : pick;
    const zone = ZONES[mapPick];
    const z = state.zones[zone.id];
    const path = MAP_POS.map(([x, y]) => `${x},${y}`).join(" ");
    const levels = Array.from({ length: LEVELS }, (_, l) => {
      const d = mapPick * LEVELS + l;
      const open = z.unlocked && d <= state.run.best && !state.egg;
      const mon = (id) => (hasEncountered(id) ? `<span title="${catalog.species[id].name}">${portrait(id)}</span>` : `<span class="unknown-mon">?</span>`);
      return `<div class="map-level ${d === state.run.depth ? "here" : ""}"><strong>${depthName(d)}</strong>
        <span class="preset-mons">${levelPool(d).map(mon).join("")}<em>vs</em>${mon(bossAt(d))}</span>
        <button type="button" data-x="go:${d}" ${open ? "" : "disabled"}>${d < state.run.best ? "Farm" : open ? "Go" : "🔒"}</button></div>`;
    }).join("");
    openModal("World map", `<div class="world">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${path}"/></svg>
      ${ZONES.map((zn, i) => {
        const s = state.zones[zn.id];
        const n = Math.max(0, Math.min(LEVELS, state.run.best - i * LEVELS));
        return `<button type="button" class="node n${i} ${s.unlocked ? "" : "locked"} ${s.rivalDown ? "cleared" : ""} ${i === mapPick ? "picked" : ""}" style="left:${MAP_POS[i][0]}%;top:${MAP_POS[i][1]}%" data-x="map:${i}"><b>${s.rivalDown ? "✓" : s.unlocked ? i + 1 : "🔒"}</b><span>${zn.short}</span><small>${n}/${LEVELS}</small></button>`;
      }).join("")}</div>
      <h3 class="map-title">${zone.name}</h3>${levels}`);
    $("modal").classList.add("wide");
  }

  function goLevel(d) {
    if (state.egg || d < 0 || d > state.run.best) return;
    leaveModes();
    state.hunt = null;
    goDepth(d);
    state.run.farm = d < state.run.best;
    closeModal();
    clearFoe();
    render();
  }

  // ---- Evolution scene ----
  function evolveScene(fromId, toId, fromName) {
    if (state.settings.skipScenes || state.settings.calm) return Promise.resolve();
    return new Promise((resolve) => {
      const el = document.createElement("div");
      el.className = "evo-scene";
      const bits = Array.from({ length: 36 }, (_, i) => `<i style="--a:${i * 10}deg;--d:${(i % 6) * 0.12}s;--r:${30 + (i % 5) * 8}vmin"></i>`).join("");
      el.innerHTML = `<div class="rays"></div><div class="ring"></div><div class="ring r2"></div><div class="bits">${bits}</div>
        <div class="evo-from">${portrait(fromId)}</div><div class="evo-to">${portrait(toId)}</div><div class="flash"></div>
        <p class="evo-cap c1">${fromName} digivolve to...</p><p class="evo-cap c2">${catalog.species[toId].name}!</p><small>Tap to skip</small>`;
      document.body.appendChild(el);
      sfx("evolve");
      const end = () => { clearTimeout(timer); el.remove(); resolve(); };
      const timer = setTimeout(end, 4200);
      el.onclick = end;
    });
  }

  // ---- Tutorial ----
  function clearTip(done) {
    if (!tipShown) return;
    if (done) state.tips[tipShown] = true;
    document.querySelectorAll(".tip-target").forEach((e) => e.classList.remove("tip-target"));
    const el = $("tip");
    if (el) el.remove();
    tipShown = null;
  }

  function updateTip() {
    const blocked = state.egg || evolving || !!scene || !$("modal").classList.contains("hidden") || !$("drawer").classList.contains("hidden");
    if (blocked) { clearTip(false); return; }
    if (tipShown) {
      const tip = TIPS.find((t) => t[0] === tipShown);
      const target = document.querySelector(tip[1]);
      if (!target || !tip[3]()) clearTip(true);
      else target.classList.add("tip-target");
      return;
    }
    const tip = TIPS.find((t) => !state.tips[t[0]] && t[3]());
    if (!tip) return;
    const target = document.querySelector(tip[1]);
    if (!target) return;
    tipShown = tip[0];
    target.classList.add("tip-target");
    const el = document.createElement("div");
    el.id = "tip";
    el.innerHTML = `<span>${tip[2]}</span><button type="button" data-x="tip">Got it</button>`;
    document.body.appendChild(el);
    const box = target.getBoundingClientRect();
    const w = el.offsetWidth;
    const h = el.offsetHeight;
    el.style.left = Math.max(8, Math.min(innerWidth - w - 8, box.left + box.width / 2 - w / 2)) + "px";
    el.style.top = (box.top - h - 12 > 8 ? box.top - h - 12 : box.bottom + 12) + "px";
  }

  // ---- Cloud saves ----
  function cloudLink() {
    try { return JSON.parse(localStorage.getItem("digi-reclaim-cloud") || "null"); } catch (e) { return null; }
  }

  function setCloudLink(link) {
    if (link) localStorage.setItem("digi-reclaim-cloud", JSON.stringify(link));
    else localStorage.removeItem("digi-reclaim-cloud");
  }

  async function cloudCall(method, code, body) {
    const res = await fetch("/api/save", { method, headers: { "X-Save-Code": code, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
    let data = {};
    try { data = await res.json(); } catch (e) { throw new Error("Cloud saves only work on the live site."); }
    if (!res.ok) { const err = new Error(data.error || "Cloud save failed."); err.status = res.status; throw err; }
    return data;
  }

  function newCode() {
    const abc = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    return [...bytes].map((b) => abc[b % 32]).join("").match(/.{4}/g).join("-");
  }

  function cloudMsg(text) {
    const el = $("cloud-msg");
    if (el) el.textContent = text;
  }

  function openCloud(msg) {
    const link = cloudLink();
    openModal("Cloud save", `${link ? `<p class="small">Your save code. Keep it private, because anyone with it can load or replace this save.</p>
      <p class="cloud-code">${link.code}</p>
      <div class="row"><button type="button" data-x="cloud-copy">Copy code</button><button type="button" class="primary" data-x="cloud-up">Upload now</button>
      <button type="button" data-x="cloud-down">Load from cloud</button><button type="button" data-x="cloud-off">Unlink</button></div>
      <p class="muted small">Uploads automatically every 5 minutes.</p>`
      : `<p class="small">Back up your progress and carry it to another device with a private code.</p>
      <button type="button" class="primary" data-x="cloud-new">Create cloud save</button>
      <p class="small">Already have a code?</p>
      <div class="row"><input id="cloud-code" placeholder="XXXX-XXXX-XXXX-XXXX" autocomplete="off" maxlength="24"><button type="button" data-x="cloud-link">Load</button></div>`}
      <p id="cloud-msg" class="small" role="status"></p>`);
    if (msg) cloudMsg(msg);
  }

  async function cloudUpload(force, quiet) {
    const link = cloudLink();
    if (!link || cloudUpload.busy) return;
    cloudUpload.busy = true;
    try {
      saveNow();
      const res = await cloudCall("PUT", link.code, { rev: link.rev || 0, force: !!force, save: state });
      setCloudLink({ code: link.code, rev: res.rev });
      if (!quiet) openCloud("Uploaded.");
    } catch (err) {
      if (err.status === 409) {
        if (!quiet) openModal("Cloud save changed", `<p>Another device uploaded a newer save.</p><div class="row"><button type="button" class="primary" data-x="cloud-down">Load theirs</button><button type="button" class="danger" data-x="cloud-force">Overwrite with mine</button></div>`);
        else if (!cloudUpload.warned) { cloudUpload.warned = true; toast("A newer cloud save exists. Open Settings to choose one."); }
      } else if (!quiet) cloudMsg(err.message);
    }
    cloudUpload.busy = false;
  }

  async function cloudDownload(code) {
    try {
      const res = await cloudCall("GET", code);
      cloudDownload.pending = { code, ...res };
      const s = res.save || {};
      const lead = s.partners && s.partners[0] && catalog.species[s.partners[0].species];
      openModal("Load cloud save?", `<p>${lead ? lead.name + " · " : ""}Generation ${Number(s.generation) || 1} · ${Object.keys(s.guide || {}).length} discovered</p>
        <p class="muted small">Saved ${new Date(Number(res.at)).toLocaleString()}. This replaces the progress in this browser.</p>
        <div class="row"><button type="button" data-act="close">Cancel</button><button type="button" class="primary" data-x="cloud-apply">Load</button></div>`);
    } catch (err) { cloudMsg(err.message); }
  }

  function applySave(raw) {
    if (!raw || typeof raw !== "object" || !raw.zones) throw new Error("bad save");
    const prev = state;
    try {
      state = { ...defaultState(), scanV2: false, audioV1: false, ...scrub(raw) };
      normalizeState();
      if (!state.egg && !state.partners.length) { state.egg = true; state.started = false; }
      rememberOwned();
      dataRate();
    } catch (err) { state = prev; bonusCache = null; throw err; }
    daily = null;
    vitals = {};
    clearFoe();
    syncAudio();
    saveNow();
    closeModal();
    render();
  }

  // Saves can arrive from someone else's code, so strip anything that could become markup.
  function scrub(v, depth = 0) {
    if (depth > 30) return null;
    if (typeof v === "string") return v.replace(/[<>"'`&]/g, "");
    if (typeof v === "number") return Number.isFinite(v) ? v : 0;
    if (Array.isArray(v)) return v.map((x) => scrub(x, depth + 1));
    if (v && typeof v === "object") {
      const out = {};
      Object.keys(v).forEach((k) => { if (k !== "__proto__" && k !== "constructor" && !/[<>"'`&]/.test(k)) out[k] = scrub(v[k], depth + 1); });
      return out;
    }
    return v;
  }

  function syncAudio() {
    if (window.DigiAudio) DigiAudio.setMuted(state.settings.mute);
    applyPrefs();
    const b = $("sound-btn");
    if (b) { b.textContent = state.settings.mute ? "🔇" : "🔊"; b.setAttribute("aria-label", state.settings.mute ? "Turn sound on" : "Turn sound off"); }
  }

  function extraAction(cmd) {
    const [a, b] = cmd.split(":");
    if (a === "save") savePreset(Number(b));
    else if (a === "load") loadPreset(Number(b));
    else if (a === "chips") openChips(b);
    else if (a === "autoequip") autoEquip();
    else if (a === "trip") startTrip(b);
    else if (a === "claim") claimTrip(b);
    else if (a === "raid") startRaid();
    else if (a === "ch") pickChallenge(b);
    else if (a === "quitch") quitChallenge();
    else if (a === "title") { state.title = b; saveNow(); render(); }
    else if (a === "map") openWorldMap(b === undefined ? undefined : Number(b));
    else if (a === "go") goLevel(Number(b));
    else if (a === "tip") clearTip(true);
    else if (a === "sound") { state.settings.mute = !state.settings.mute; syncAudio(); saveNow(); }
    else if (a === "cloud") openCloud();
    else if (a === "cloud-new") { setCloudLink({ code: newCode(), rev: 0 }); cloudUpload(false).then(() => { const l = cloudLink(); if (l && !l.rev) { setCloudLink(null); } }); }
    else if (a === "cloud-up") cloudUpload(false);
    else if (a === "cloud-force") { openCloud(); cloudUpload(true); }
    else if (a === "cloud-down") cloudDownload(cloudLink().code);
    else if (a === "cloud-link") {
      const raw = $("cloud-code").value.toUpperCase().replace(/[^A-Z0-9]/g, "");
      if (raw.length !== 16) cloudMsg("That code should have 16 letters and numbers.");
      else cloudDownload(raw.match(/.{4}/g).join("-"));
    }
    else if (a === "cloud-apply" && cloudDownload.pending) {
      const p = cloudDownload.pending;
      try { applySave(p.save); setCloudLink({ code: p.code, rev: p.rev }); toast("Cloud save loaded."); } catch (e) { openModal("Load failed", "<p>That cloud save could not be read.</p>"); }
    }
    else if (a === "cloud-copy") { if (navigator.clipboard) navigator.clipboard.writeText(cloudLink().code).then(() => cloudMsg("Copied."), () => cloudMsg("Select the code to copy it.")); }
    else if (a === "cloud-off") { setCloudLink(null); openCloud("Unlinked. The cloud copy is kept."); }
  }

  // ---- Automation, search, details ----
  const AUTOS = [
    { id: "train", name: "Auto-train", need: "Clear File Island", ok: () => !!state.trophies.file, info: "Buys training up to the soft cap." },
    { id: "convert", name: "Auto-convert", need: "Convert 5 Digimon", ok: () => state.stats.recruits >= 5, info: "Converts at 200% scan. Duplicates are fed to your copy." },
    { id: "trips", name: "Auto-expedition", need: "Finish 3 expeditions", ok: () => stat("trips") >= 3, info: "Claims finished expeditions and sends them out again." },
    { id: "clean", name: "Auto-clean", need: "Clear Folder Coast", ok: () => !!state.trophies.coast, info: "Cleans the zone when Virus passes 50." },
  ];
  const STATUS = {
    burn: { name: "Burn", icon: "🔥", info: "Takes damage over 5s." },
    poison: { name: "Poison", icon: "☠", info: "Takes 20% more damage for 6s." },
    freeze: { name: "Freeze", icon: "❄", info: "Can't attack for 3s." },
    stun: { name: "Stun", icon: "⚡", info: "Can't attack and the clock stops for 2s." },
  };
  const filters = { guide: { q: "", stage: "", attr: "", role: "" }, bank: { q: "", stage: "", attr: "", role: "" } };
  let parents = null;
  const breedPick = {};
  let installPrompt = null;
  let social = { board: null, rivals: null, trades: null, offer: null, msg: "" };

  function initExtras2() {
    ["auto", "story"].forEach((k) => { if (!state[k] || typeof state[k] !== "object") state[k] = {}; });
    if (state.breed && !(catalog.species[state.breed.species] && Number(state.breed.end))) state.breed = null;
    const st = state.settings;
    st.music = st.music === undefined ? 60 : Math.max(0, Math.min(100, Number(st.music) || 0));
    st.sfx = st.sfx === undefined ? 80 : Math.max(0, Math.min(100, Number(st.sfx) || 0));
    st.text = [100, 115, 130].includes(Number(st.text)) ? Number(st.text) : 100;
    st.calm = !!st.calm;
    if (!state.duels || typeof state.duels !== "object") state.duels = { day: "", n: 0 };
  }

  function autoOn(id) {
    const a = AUTOS.find((x) => x.id === id);
    return !!state.auto[id] && a.ok();
  }

  function runAutos() {
    if (!state.started || state.egg || evolving) return;
    if (autoOn("train") && state.run.challenge !== "notrain") {
      let n = 0;
      while (state.run.train < trainCap() && state.data >= trainCost() && n < 10) { state.data -= trainCost(); state.run.train += 1; n += 1; }
    }
    if (autoOn("convert")) {
      readyScans().filter((id) => state.scans[id] >= SCAN_MAX).forEach((id) => {
        const dupe = dupeOf(id);
        const scan = state.scans[id];
        state.scans[id] = 0;
        if (dupe) { dupe.talent = Math.min(150, (dupe.talent || 0) + feedGain(scan)); state.stats.recruits += 1; toast(`Auto-fed ${partnerName(dupe)}.`); }
        else { stash(makePartner(id, { talent: convertBonus(scan), sync: 28 })); state.stats.recruits += 1; toast(`Auto-converted ${catalog.species[id].name}.`); render(); }
      });
    }
    if (autoOn("trips")) {
      state.trips.filter((t) => Date.now() >= t.end).forEach((t) => {
        claimTrip(t.uid, true);
        if (state.bank.some((p) => p.uid === t.uid)) {
          const def = TRIPS.find((d) => d.id === t.kind);
          state.trips.push({ uid: t.uid, kind: t.kind, end: Date.now() + def.mins * 60000, depth: state.run.best });
        }
      });
    }
    if (autoOn("clean")) {
      const z = state.zones[state.zoneId];
      const cost = 12 + z.virus * 0.2;
      if (z.virus > 50 && state.code >= cost) { state.code -= cost; z.virus = Math.max(0, z.virus - 30); }
    }
  }

  function stash(p) {
    markGuide(p.species);
    if (!state.egg && livePartners().length < partyCap()) { p.zoneId = state.zoneId; state.partners.push(p); }
    else state.bank.push(p);
    return p;
  }

  function autosHtml() {
    return `<h4 class="side-title">Automation</h4>${AUTOS.map((a) => `<div class="card"><h3>${a.name}</h3><p class="muted small">${a.info}</p>
      ${a.ok() ? `<button type="button" data-y="auto:${a.id}" class="${state.auto[a.id] ? "hint" : ""}">${state.auto[a.id] ? "On" : "Off"}</button>` : `<p class="muted small">🔒 ${a.need}</p>`}</div>`).join("")}`;
  }

  function matches(id, f) {
    const s = catalog.species[id];
    if (!s) return false;
    if (f.q && !s.name.toLowerCase().includes(f.q.toLowerCase())) return false;
    if (f.stage && s.stage !== f.stage) return false;
    if (f.attr && s.attribute !== f.attr) return false;
    if (f.role && s.role !== f.role) return false;
    return true;
  }

  function filtering(f) {
    return !!(f.q || f.stage || f.attr || f.role);
  }

  function filterHtml(scope) {
    const f = filters[scope];
    const sel = (k, label, opts) => `<select data-filter="${scope}:${k}" aria-label="${label}"><option value="">${label}</option>${opts.map(([v, t]) => `<option value="${v}" ${f[k] === v ? "selected" : ""}>${t}</option>`).join("")}</select>`;
    return `<div class="filters"><input type="search" data-filter="${scope}:q" placeholder="Search by name" aria-label="Search by name" maxlength="30">
      ${sel("stage", "Any stage", LINE.slice(0, 6).map((s) => [s, tierName(s)]))}
      ${sel("attr", "Any attribute", ["Vaccine", "Virus", "Data", "Free"].map((s) => [s, s]))}
      ${sel("role", "Any role", Object.keys(ROLES).map((r) => [r, ROLES[r].name]))}</div>`;
  }

  function onFilter(e) {
    if (e.target.id === "breed-a" || e.target.id === "breed-b") { breedPick[e.target.id] = e.target.value; return; }
    const key = e.target.dataset && e.target.dataset.filter;
    if (!key) return;
    const [scope, k] = key.split(":");
    filters[scope][k] = e.target.value;
    const box = $("results-" + scope);
    if (box) box.innerHTML = scope === "guide" ? guideResults() : bankResults();
  }

  function bankResults() {
    const list = state.bank.filter((p) => matches(p.species, filters.bank));
    return list.map((p, i) => partnerCard(p, i, true)).join("") || `<p class="muted">${state.bank.length ? "No Digimon match." : "Recruits wait here when your party is full."}</p>`;
  }

  function guideResults() {
    const f = filters.guide;
    const all = Object.keys(catalog.species);
    const found = all.filter((id) => state.guide[id] && matches(id, f)).sort((a, b) => (state.scans[b] || 0) - (state.scans[a] || 0));
    const items = filtering(f) ? found.slice(0, 120) : [...found, ...all.filter((id) => !state.guide[id]).slice(0, Math.max(0, 80 - found.length))];
    if (!items.length) return `<p class="muted">No discovered Digimon match.</p>`;
    return `<div class="guide-grid">${items.map((id) => {
      if (!state.guide[id]) return `<div class="guide-item unknown">??????<br>0%</div>`;
      const spec = catalog.species[id];
      const scan = Math.floor(state.scans[id] || 0);
      return `<div class="guide-item ${scan >= 100 ? "ready" : ""}"><button type="button" class="linkish" data-y="info:${id}">${portrait(id)}<strong>${spec.name}</strong></button>
        <span class="scan-bar"><i style="width:${Math.min(100, scan)}%"></i><b style="width:${Math.max(0, scan - 100)}%"></b></span>
        <span>${scan}% scan</span>
        ${scan >= 100 ? `<button type="button" data-convert="${id}" ${state.egg ? "disabled" : ""}>Convert${convertBonus(scan) ? ` +${convertBonus(scan)}%` : ""}</button>` : ""}
        ${!state.egg && scan < SCAN_MAX && huntSpot(id) ? `<button type="button" class="hunt-btn" data-hunt="${id}">${state.hunt === id ? "Stop hunt" : "Hunt"}</button>` : ""}</div>`;
    }).join("")}</div>`;
  }

  function parentsOf(id) {
    if (!parents) {
      parents = {};
      Object.keys(catalog.species).forEach((from) => catalog.branchesFor(from).forEach((to) => { (parents[to] = parents[to] || []).push(from); }));
    }
    return parents[id] || [];
  }

  function monLink(id) {
    return hasEncountered(id) ? `<button type="button" class="monlink" data-y="info:${id}">${portrait(id)}<span>${catalog.species[id].name}</span></button>` : `<span class="monlink"><span class="unknown-mon">?</span><span>???</span></span>`;
  }

  function openInfo(id) {
    const s = catalog.species[id];
    if (!s) return;
    const homes = [];
    for (let d = 0; d < 30; d += 1) {
      if (levelPool(d).includes(id)) homes.push(depthName(d));
      else if (bossAt(d) === id) homes.push(depthName(d) + " boss");
    }
    const next = catalog.branchesFor(id);
    const prev = parentsOf(id);
    const knownPrev = prev.filter(hasEncountered);
    const fx = STATUS[statusOf(id)];
    const scan = Math.floor(state.scans[id] || 0);
    const weak = Object.keys(BEATS).find((k) => BEATS[k] === s.attribute);
    openModal(s.name, `<div class="info-art" data-portrait="${id}" data-fit="center" aria-hidden="true"></div>
      <ul class="checks near">
        <li><span>Stage</span><span>${s.gameStage}</span></li>
        <li><span>Attribute</span><span>${s.attribute}${weak ? ` · weak to ${weak}` : ""}</span></li>
        ${s.type ? `<li><span>Type</span><span>${s.type}</span></li>` : ""}
        <li><span>Role</span><span>${ROLES[s.role].name}</span></li>
        <li><span>Base power · income</span><span>${fmt(STAGE_POWER[s.stage] || 10)} · ${fmt(STAGE_MULT[s.stage] || 1)}/s</span></li>
        <li><span>Special</span><span>${specialName({ species: id, attribute: s.attribute })} ${fx.icon}</span></li>
        <li><span>Scan</span><span>${scan}% (+${scanGain(id)}% each)</span></li>
      </ul>
      <p class="small muted">${fx.name}: ${fx.info} ${ROLES[s.role].info}</p>
      <p class="small"><b>Found in:</b> ${homes.length ? homes.slice(0, 8).join(", ") : "No fixed habitat"}</p>
      ${prev.length ? `<p class="small"><b>Evolves from</b></p><div class="monlinks">${knownPrev.slice(0, 8).map(monLink).join("")}${knownPrev.length < prev.length ? monLink("") : ""}</div>` : ""}
      <p class="small"><b>Evolves into</b></p><div class="monlinks">${next.map(monLink).join("") || `<span class="muted small">Final form</span>`}</div>
      <p class="small"><b>Family:</b> ${familyOf(id)[2]} ${familyOf(id)[1]}</p>
      <div class="row"><button type="button" data-v="wish:${id}" class="${wished(id) ? "hint" : ""}">${wished(id) ? "★ Wished" : "☆ Wish"}</button>${scan >= 100 && !state.egg ? `<button type="button" class="primary" data-convert="${id}">Convert</button>` : ""}
      ${!state.egg && scan < SCAN_MAX && huntSpot(id) ? `<button type="button" data-hunt="${id}">${state.hunt === id ? "Stop hunt" : "Hunt"}</button>` : ""}</div>`);
  }

  // ---- Offline progress ----
  function offlineProgress(elapsed) {
    const run = state.run;
    const out = { levels: 0, scans: {} };
    if (elapsed < 60 || state.egg || !livePartners().length) return out;
    let budget = Math.floor(elapsed / 60);
    const farm = (d, n) => {
      const pool = levelPool(d);
      for (let i = 0; i < n; i += 1) {
        const id = state.hunt && pool.includes(state.hunt) && Math.random() < 0.7 ? state.hunt : pool[i % pool.length];
        const before = state.scans[id] || 0;
        state.scans[id] = Math.min(SCAN_MAX, before + scanGain(id));
        state.guide[id] = true;
        out.scans[id] = (out.scans[id] || 0) + state.scans[id] - before;
      }
    };
    // Offline pushing stops at zone bosses and at anything close to a fair fight.
    while (!run.farm && !state.hunt && run.depth === run.best && out.levels < 5 && budget > 5) {
      const d = run.best;
      if (isFinal(d) || powerVs(bossAt(d)) < bossNeed(d) * 1.5) break;
      farm(d, killsNeeded());
      budget -= 5;
      markGuide(bossAt(d));
      rollChip(0);
      bump("bosses");
      run.best += 1;
      run.depth = run.best;
      run.kills = 0;
      out.levels += 1;
      if (run.best > 30) { state.stats.rift = run.best - 30; state.stats.bestRift = Math.max(state.stats.bestRift, state.stats.rift); }
    }
    if (powerVs(levelPool(run.depth)[0]) * FOE_TIME >= parPower(run.depth) * FOE_SECONDS) farm(run.depth, Math.min(budget, 60));
    return out;
  }

  // ---- Status and formation ----
  function statusOf(id) {
    const move = (DigiContent.MOVES[id] || "").toLowerCase();
    if (/flame|fire|burn|blaze|blast|inferno|pyro|pepper|flare|volcan|meteor|solar|nova/.test(move) && !/blue|ice/.test(move)) return "burn";
    if (/ice|frost|freez|arctic|blizzard|blue|wolf|tidal|cold|sorrow/.test(move)) return "freeze";
    if (/poison|venom|dark|needle|sting|thorn|abyss|corrupt|sticky|party|ivy/.test(move)) return "poison";
    if (/shock|thunder|electric|lightning|volt|spark|stun/.test(move)) return "stun";
    let h = 0;
    for (const ch of id) h = (h * 33 + ch.charCodeAt(0)) >>> 0;
    return ["burn", "freeze", "poison", "stun"][h % 4];
  }

  function applyStatus(f, kind, scale = 1) {
    if (!f || f.dead) return;
    const k = f.boss ? 0.6 * scale : scale;
    if (kind === "burn") f.burn = 5;
    if (kind === "poison") f.poison = 6;
    if (kind === "freeze") f.frozen = 3 * k;
    if (kind === "stun") f.stun = 2 * k;
  }

  function statusTick(f, dt) {
    ["poison", "frozen", "stun"].forEach((k) => { if (f[k] > 0) f[k] = Math.max(0, f[k] - dt); });
    if (f.burn > 0) {
      f.burn = Math.max(0, f.burn - dt);
      if (f.shield <= 0) {
        f.hp = Math.max(0, f.hp - f.dps * 0.4 * dt);
        if (f.hp <= 0) winFight();
      }
    }
  }

  function statusText(f) {
    return [["burn", "burn"], ["poison", "poison"], ["frozen", "freeze"], ["stun", "stun"]].filter(([k]) => f[k] > 0).map(([, s]) => `${STATUS[s].icon} ${STATUS[s].name}`).join("  ");
  }

  function rowOf(p) {
    if (p.row === "front" || p.row === "back") return p.row;
    const r = roleOf(p);
    return r === "healer" || r === "buffer" ? "back" : "front";
  }

  function rowMult(p) {
    return rowOf(p) === "front" ? 1.1 : 0.9;
  }

  function pickTarget(up) {
    const front = up.filter((p) => rowOf(p) === "front");
    const back = up.filter((p) => rowOf(p) === "back");
    const pool = !back.length || (front.length && Math.random() < 0.75) ? front : back;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  // ---- Breeding ----
  const CANON = { agumon: "koromon", koromon: "botamon", gabumon: "tsunomon", tsunomon: "punimon", patamon: "tokomon", tokomon: "poyomon", gomamon: "bukamon", bukamon: "pichimon", tentomon: "motimon", motimon: "pabumon", palmon: "tanemon", tanemon: "yuramon", piyomon: "yokomon", yokomon: "nyokimon", guilmon: "gigimon", gigimon: "jyarimon", greymon: "agumon", garurumon: "gabumon", angemon: "patamon" };

  function rootOf(p) {
    const first = (p.path || [])[0];
    let id = first && catalog.species[first.species] ? first.species : p.species;
    for (let i = 0; i < 8; i += 1) {
      const idx = LINE.indexOf(catalog.species[id].stage);
      if (idx <= 0) break;
      const ups = parentsOf(id).filter((u) => catalog.species[u].stage === LINE[idx - 1]);
      const up = ups.find((u) => CANON[id] === u) || ups.find((u) => catalog.branchesFor(u)[0] === id && state.guide[u]) || ups.find((u) => catalog.branchesFor(u)[0] === id) || ups[0];
      if (!up) break;
      id = up;
    }
    return id;
  }

  function breedHtml() {
    const b = state.breed;
    if (b) {
      const ready = Date.now() >= b.end;
      return `<div class="card"><h3>Nursery</h3><p class="small">An egg is incubating. It will hatch with +${Math.round(b.talent)}% bonus and ${Math.round(b.aptitude)} aptitude.</p>
        <button type="button" class="${ready ? "primary" : ""}" data-y="hatch" ${ready ? "" : "disabled"}>${ready ? "Hatch egg" : `Ready in ${minsLeft(b.end)}`}</button></div>`;
    }
    const list = owned().filter((p) => tierRank(p.stage) >= 2);
    const opts = (sel, k) => { const cur = list.some((p) => p.uid === breedPick[k]) ? breedPick[k] : list[sel].uid; return list.map((p) => `<option value="${p.uid}" ${p.uid === cur ? "selected" : ""}>${partnerName(p)} (+${Math.round(p.talent || 0)}%, ${Math.round(p.aptitude)} apt)</option>`).join(""); };
    return `<div class="card"><h3>Nursery</h3><p class="muted small">Pair two Rookie-or-higher Digimon. After 10 minutes an egg hatches from the first parent's line with inherited bonuses. You keep both parents.</p>
      ${list.length < 2 ? `<p class="muted small">You need two eligible Digimon.</p>` : `<div class="row"><select id="breed-a" aria-label="First parent">${opts(0, "breed-a")}</select><select id="breed-b" aria-label="Second parent">${opts(1, "breed-b")}</select><button type="button" data-y="breed">Breed</button></div>`}</div>`;
  }

  function startBreed() {
    const a = owned().find((p) => p.uid === $("breed-a").value);
    const b = owned().find((p) => p.uid === $("breed-b").value);
    if (!a || !b || state.breed) return;
    if (a === b) return toast("Pick two different Digimon.");
    state.breed = {
      species: rootOf(a), end: Date.now() + 600000,
      talent: Math.min(150, Math.round(((a.talent || 0) + (b.talent || 0)) / 2 + 10)),
      aptitude: Math.min(100, Math.round((a.aptitude + b.aptitude) / 2 + 5)),
    };
    saveNow();
    renderSide();
  }

  function hatchBred() {
    const b = state.breed;
    if (!b || Date.now() < b.end) return;
    state.breed = null;
    bump("bred");
    recruit(makePartner(b.species, { talent: Math.min(150, Number(b.talent) || 0), aptitude: Math.min(100, Number(b.aptitude) || 0), sync: 20 }));
  }

  // ---- Island base ----
  const BASE_ART = {
    farm: ["#7aa7ff", "M4 28V8h16v20zM7 12h10M7 17h10M7 22h10"],
    chamber: ["#c79bff", "M12 2l9 10v16H3V12zM12 10v10"],
    scanner: ["#6cc8ff", "M12 28V12M4 6a10 10 0 0 0 16 0zM8 28h8"],
    node: ["#5dffc2", "M12 28V6M6 28l6-18 6 18M12 4v0M7 20h10"],
    firewall: ["#ff9a6a", "M2 28V14h20v14zM2 21h20M8 14v7M16 14v7M12 21v7"],
    hatchery: ["#ffe08a", "M12 4c6 0 9 12 9 16a9 8 0 0 1-18 0c0-4 3-16 9-16z"],
    bank: ["#ffd27a", "M2 12L12 4l10 8zM5 12v14M12 12v14M19 12v14M2 28h20"],
    digifarm: ["#8dffa0", "M3 28V14l9-8 9 8v14zM9 28v-8h6v8"],
    arena: ["#ff7a8a", "M2 28V12h20v16zM2 12V8h4v4M10 12V8h4v4M18 12V8h4v4M9 28v-8h6v8"],
  };

  function renderBase() {
    const el = $("base");
    if (!el) return;
    const built_ = BUILDINGS.filter((b) => built(b.id));
    const roam = state.egg ? [] : freeBank().slice(0, 4);
    const key = JSON.stringify(X().decor) + built_.map((b) => b.id + Math.min(3, built(b.id))).join() + roam.map((p) => p.species).join();
    if (el.dataset.key === key) return;
    el.dataset.key = key;
    el.innerHTML = built_.map((b) => {
      const i = BUILDINGS.indexOf(b);
      const [color, d] = BASE_ART[b.id];
      const x = 14 + i * 9;
      const y = 62 + (i - 4) * (i - 4) * 2.2;
      const size = 34 + Math.min(3, built(b.id)) * 7;
      return `<svg class="bldg" style="left:${x}%;top:${y}px;width:${size}px;height:${size * 1.25}px;color:${color}" viewBox="0 0 24 30"><title>${b.name}</title><path d="${d}"/></svg>`;
    }).join("") + `<div class="basedeco">${decorItems(X().decor)}</div>` + roam.map((p, i) => `<span class="roamer" style="left:${[42, 80, 18, 58][i]}%;top:${[70, 95, 120, 125][i]}px;animation-delay:-${i * 3.1}s;animation-duration:${12 + i * 2}s">${portrait(p.species)}</span>`).join("");
  }

  // ---- Story ----
  let scene = null;

  function storyOn() {
    return state.settings.story !== false;
  }

  function castMon(sc, who, override) {
    if (override) return override;
    const c = DigiStory.CAST[who];
    if (c.mon === "me" && sc.mon) return sc.mon;
    if (c.mon === "me") { const l = livePartners()[0] || state.bank[0]; return l ? l.species : "agumon"; }
    if (c.mon === "boss") return bossAt(sc.at);
    if (c.mon === "vex") return DigiStory.VEX.filter(([at]) => at <= sc.at).pop()[1];
    return c.mon || null;
  }

  function storyText(sc, t) {
    const me = catalog.species[castMon(sc, "me")];
    const boss = catalog.species[bossAt(sc.at)];
    return t.replace(/\{me\}/g, sc.monName || me.name).replace(/\{boss\}/g, boss.name);
  }

  function playScene(sc, done, again) {
    if (scene) return;
    sc = stageScene(sc);
    clearTip(false);
    const el = document.createElement("div");
    el.className = "cine " + (sc.arc ? "z" + DigiStory.ARC.zones[Math.min(2, Math.floor(sc.at / 5))].id : "z" + depthInfo(Math.min(sc.at, 40)).zi);
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", sc.title);
    el.innerHTML = `<div class="cine-bg"></div><div class="cine-fx"></div>
      <div class="cine-actor left"></div><div class="cine-actor right"></div>
      <div class="cine-title"><small>${sc.kicker}</small><h2>${sc.title}</h2></div>
      <div class="cine-box hidden"><div class="cine-face"></div><div class="cine-copy"><b></b><p aria-live="polite"></p></div><i>▼</i></div>
      <button type="button" class="cine-skip">Skip »</button>`;
    document.body.appendChild(el);
    scene = { sc, el, i: -1, actors: {}, typing: 0, full: "", done, replay: !!again };
    setActor("left", "me", castMon(sc, "me"));
    sfx("boss");
    el.onclick = (e) => {
      const opt = e.target.closest("[data-pick]");
      if (opt) choose(Number(opt.dataset.pick));
      else if (e.target.closest(".cine-skip")) skipScene();
      else nextBeat();
    };
    scene.timer = setTimeout(() => { if (scene && scene.i < 0) nextBeat(); }, state.settings.calm ? 900 : 1800);
  }

  function setActor(side, who, mon) {
    const host = scene.el.querySelector(".cine-actor." + side);
    const cur = scene.actors[side];
    if (cur && cur.mon === mon) return cur;
    if (cur && cur.sprite) cur.sprite.destroy();
    host.innerHTML = "";
    const actor = { mon, who, sprite: null };
    scene.actors[side] = actor;
    if (mon && window.DigimonAnimations) {
      const sc = scene;
      DigimonAnimations.create(host, mon, { loop: "idle", facing: side === "left" ? "right" : "left" }).then((s) => {
        if (scene !== sc || sc.actors[side] !== actor) s.destroy();
        else actor.sprite = s;
      }).catch(() => {});
    }
    return actor;
  }

  function nextBeat() {
    const sc = scene;
    if (sc.choosing) return;
    const line = sc.el.querySelector(".cine-copy p");
    if (sc.typing) { clearInterval(sc.typing); sc.typing = 0; line.textContent = sc.full; return; }
    sc.i += 1;
    if (sc.i >= sc.sc.beats.length) return endScene();
    const beat = sc.sc.beats[sc.i];
    if (beat[0] === "?") {
      const prior = state.choices[beat[1]];
      if (prior === undefined) return showChoice(beat);
      sc.sc.beats.splice(sc.i, 1 + beat[3], ...expand(beat[4][prior ? 1 : 0][1]));
      sc.i -= 1;
      return nextBeat();
    }
    const [who, text, fx, override] = beat;
    const c = DigiStory.CAST[who];
    sc.el.classList.add("rolling");
    const box = sc.el.querySelector(".cine-box");
    box.classList.remove("hidden");
    box.classList.toggle("narr", who === "n");
    box.style.setProperty("--who", c.color || "#dfe");
    sc.el.querySelector(".cine-copy b").textContent = storyText(sc.sc, c.name);
    const face = sc.el.querySelector(".cine-face");
    face.textContent = c.face || "";
    face.classList.toggle("hidden", !c.face);
    const mon = castMon(sc.sc, who, override);
    const side = c.left || ["me", "huck", "leo", "gankoo", "alpha", "omni", "gallant", "jes", "imp", "susa", "jiji"].includes(who) ? "left" : "right";
    if (mon && catalog.species[mon]) {
      const actor = setActor(side, who, mon);
      if (actor.sprite) actor.sprite.play(fx === "boom" || fx === "rise" ? "special" : fx === "shake" ? "attack" : fx === "gold" ? "happy" : "idle_fidget");
    }
    ["left", "right"].forEach((s) => sc.el.querySelector(".cine-actor." + s).classList.toggle("dim", !!mon && s !== side));
    const layer = sc.el.querySelector(".cine-fx");
    sc.el.classList.remove("fx-shake", "fx-glitch");
    layer.className = "cine-fx";
    if (fx) {
      void layer.offsetWidth;
      layer.className = "cine-fx fx-" + fx;
      if (fx === "shake" || fx === "boom" || fx === "glitch") sc.el.classList.add(fx === "glitch" ? "fx-glitch" : "fx-shake");
      sfx({ shake: "crit", boom: "boom", flash: "rare", red: "lose", glitch: "glitch", dark: "ko", gold: "boss", rise: "special" }[fx]);
    } else sfx("click");
    sc.full = storyText(sc.sc, text);
    if (state.settings.calm) { line.textContent = sc.full; return; }
    let n = 0;
    line.textContent = "";
    sc.typing = setInterval(() => {
      n += 2;
      line.textContent = sc.full.slice(0, n);
      if (n >= sc.full.length) { clearInterval(sc.typing); sc.typing = 0; }
    }, 28);
  }

  function endScene() {
    const sc = scene;
    if (!sc) return;
    scene = null;
    clearTimeout(sc.timer);
    clearInterval(sc.typing);
    Object.values(sc.actors).forEach((a) => a.sprite && a.sprite.destroy());
    sc.el.remove();
    state.story[sc.sc.id] = true;
    saveNow();
    if (sc.done) sc.done();
  }

  // Plays the newest unseen scene. Older missed scenes go straight to the log.
  function checkStory() {
    if (scene || state.egg || evolving || !storyOn()) return;
    if (!$("modal").classList.contains("hidden") || !$("drawer").classList.contains("hidden")) return;
    const best = state.run.best;
    const due = DigiStory.SCENES.filter((s) => !s.pre && s.at <= best && !state.story[s.id]);
    let next = due.pop();
    due.forEach((s) => { state.story[s.id] = true; });
    if (!next && fight && fight.boss && fight.final && !fight.dead) next = DigiStory.SCENES.find((s) => s.pre && s.at === state.run.depth && !state.story[s.id]);
    if (next) playScene(next);
  }

  function storyLog() {
    const all = [...DigiStory.SCENES, ...DigiStory.ARC.scenes];
    const seen = all.filter((s) => state.story[s.id]);
    const made = Object.keys(state.choices).length;
    return `<h4 class="side-title">Story ${seen.length}/${all.length}</h4>
      ${made ? `<p class="small">Rook: <b>${storyTest("trust") ? "Trusted ally" : "Bitter rival"}</b> · Toward NULL: <b>${storyTest("mercy") ? "Merciful" : "Unyielding"}</b>${state.story.s30 ? ` · Ending: <b>${DigiStory.ENDINGS[endingId()].name}</b>` : ""}</p>` : ""}
      <div class="row">${seen.map((s) => `<button type="button" class="chapter" data-y="scene:${s.id}">▶ ${s.id === "s30" ? DigiStory.ENDINGS[endingId()].title : s.title}</button>`).join("") || `<p class="muted small">Hatch an egg to begin.</p>`}</div>`;
  }

  // ---- Accessibility and install ----
  function applyPrefs() {
    const st = state.settings;
    if (window.DigiAudio) DigiAudio.setVolume(st.music / 100, st.sfx / 100);
    document.body.classList.toggle("calm", !!st.calm);
    if (window.DigiFx) DigiFx.enable(st.fx !== false);
    document.documentElement.style.setProperty("--zoom", st.text / 100);
  }

  function prefsHtml() {
    const st = state.settings;
    return `<label class="slide">Music <input type="range" id="set-music" min="0" max="100" value="${st.music}"></label>
      <label class="slide">Effects <input type="range" id="set-sfx" min="0" max="100" value="${st.sfx}"></label>
      <label>Menu text <select id="set-text"><option value="100">Normal</option><option value="115">Large</option><option value="130">Larger</option></select></label><br>
      <label><input type="checkbox" id="set-story" ${storyOn() ? "checked" : ""}/> Play story scenes</label><br>
      <label><input type="checkbox" id="set-calm" ${st.calm ? "checked" : ""}/> Reduce motion and flashes</label><br>
      <label><input type="checkbox" id="set-notify" ${st.notify ? "checked" : ""}/> Notifications for expeditions, gifts, duels, and rank changes</label><br>
      ${st.notify ? `<p class="muted small">Alerts arrive while the game is open, including in a background tab.</p>` : ""}
      <label><input type="checkbox" id="set-hold" ${st.hold ? "checked" : ""}/> Hold to attack</label><br>
      <label><input type="checkbox" id="set-ult" ${st.autoUlt ? "checked" : ""}/> Auto ultimate in boss fights</label><br>
      <label><input type="checkbox" id="set-fx" ${st.fx ? "checked" : ""}/> Battle effects</label><br>
      <label><input type="checkbox" id="set-all" ${st.allOpen ? "checked" : ""}/> Show all features right away</label><br>
      <p><button type="button" data-w="guide">Feature guide</button></p>
      ${installPrompt ? `<p><button type="button" data-y="install">Install app</button></p>` : ""}`;
  }

  function bindPrefs() {
    const st = state.settings;
    const on = (id, ev, fn) => { $(id)[ev] = (e) => { fn(e.target); applyPrefs(); saveNow(); }; };
    $("set-text").value = String(st.text);
    on("set-music", "oninput", (t) => { st.music = Number(t.value); });
    on("set-sfx", "oninput", (t) => { st.sfx = Number(t.value); });
    on("set-text", "onchange", (t) => { st.text = Number(t.value); });
    on("set-calm", "onchange", (t) => { st.calm = t.checked; });
    on("set-fx", "onchange", (t) => { st.fx = t.checked; });
    on("set-all", "onchange", (t) => { st.allOpen = t.checked; lockUi(); });
    on("set-hold", "onchange", (t) => { st.hold = t.checked; });
    on("set-ult", "onchange", (t) => { st.autoUlt = t.checked; });
    on("set-notify", "onchange", (t) => setNotify(t.checked));
    on("set-story", "onchange", (t) => { st.story = t.checked; });
  }

  function setupInstall() {
    if (navigator.serviceWorker && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => {});
    window.addEventListener("beforeinstallprompt", (e) => { e.preventDefault(); installPrompt = e; });
  }

  // ---- Social ----
  function profile() {
    try { return JSON.parse(localStorage.getItem("digi-reclaim-player") || "null"); } catch (e) { return null; }
  }

  function esc(t) {
    return String(t).replace(/[^A-Za-z0-9 _-]/g, "");
  }

  async function api(route, body, key) {
    const k = key || (profile() || {}).key;
    let res;
    let data;
    try {
      res = await fetch("/api/social/" + route, { method: body ? "POST" : "GET", headers: { "X-Player-Key": k, "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      data = await res.json();
    } catch (e) { throw new Error("Online features need a connection to the live site."); }
    if (!res.ok) throw new Error(data.error || "Something went wrong.");
    return data;
  }

  function packMon(p) {
    return { species: p.species, stage: p.stage, talent: Math.round(p.talent || 0), aptitude: Math.round(p.aptitude || 0), sync: Math.round(p.sync || 0) };
  }

  function validMon(m) {
    const s = m && catalog.species[m.species];
    return !!s && s.stage === m.stage && LINE.includes(s.stage);
  }

  function unpackMon(m) {
    const c = (v, hi) => Math.max(0, Math.min(hi, Number(v) || 0));
    return makePartner(m.species, { talent: c(m.talent, 150), aptitude: c(m.aptitude, 100), sync: Math.max(8, c(m.sync, 100)) });
  }

  function tradable() {
    return freeBank().filter((p) => LINE.includes(p.stage) && !p.ally);
  }

  function syncProfile(name, key) {
    return api("profile", { name, team: livePartners().map(packMon).filter(validMon), rift: state.stats.bestRift, raid: raidState().done }, key);
  }

  async function socialDo(fn) {
    if (social.busy) return;
    social.busy = true;
    social.msg = "";
    try { await fn(); } catch (e) { social.msg = e.message; }
    social.busy = false;
    if (activeTab === "online") renderSide();
  }

  function refreshSocial() {
    if (!profile()) return;
    return socialDo(async () => { await hubSync(); await hubLoad(); });
  }

  function monOptions(list) {
    return list.map((p) => `<option value="${p.uid}">${partnerName(p)} · ${tierName(p.stage)}</option>`).join("");
  }

  function onlineHtml() {
    const me = profile();
    const msg = `<p class="small bad" id="social-msg" role="status"></p>`;
    if (!me) return `<div class="card"><h3>Join online</h3><p class="muted small">Compete on leaderboards, in ranked duels, weekly cups, guilds, and a shared World Boss. The world is filled with AI tamers, marked <span class="ai">AI</span>, who start fresh alongside you and progress at a human pace.</p>
      <p class="muted small">Pick a public name. Your team and scores will be visible to other players.</p>
      <div class="row"><input id="social-name" maxlength="16" placeholder="Tamer name" aria-label="Tamer name"><button type="button" class="primary" data-y="join">Join</button></div>${msg}</div>`;
    return `<div class="row spread"><span><b>${esc(me.name)}</b> <span class="muted small">#${esc(me.tag)}</span></span><button type="button" data-y="refresh">Refresh</button></div>${msg}${hubHtml()}`;
  }

  function privateTradesHtml() {
    const mine = tradable();
    const o = social.offer;
    return `      <div class="card"><h3>Offer a Digimon</h3>${mine.length ? `<p class="muted small">It leaves your DigiBank until the trade completes or you cancel.</p>
        <div class="row"><select id="trade-give" aria-label="Digimon to give">${monOptions(mine)}</select><input id="trade-want" maxlength="40" placeholder="Want (optional name)" aria-label="Digimon wanted"><button type="button" data-y="offer">Create code</button></div>` : `<p class="muted small">Put a Digimon in the DigiBank to offer it.</p>`}</div>
      ${(social.trades || []).filter((t) => validMon(t.mon)).map((t) => `<div class="card"><div class="mon-head">${portrait(t.mon.species)}<p>${catalog.species[t.mon.species].name} · <b class="trade-code">${esc(t.code)}</b><br>
        <span class="muted small">${t.state === "done" && validMon(t.back) ? `Traded for ${catalog.species[t.back.species].name}` : catalog.species[t.want] ? `Asking for ${catalog.species[t.want].name}` : "Open to any offer"}</span></p></div>
        <button type="button" class="${t.state === "done" ? "primary" : ""}" data-y="close:${esc(t.code)}">${t.state === "done" ? "Collect" : "Cancel"}</button></div>`).join("")}
      <div class="card"><h3>Accept a trade</h3><div class="row"><input id="trade-code" maxlength="8" placeholder="Trade code" aria-label="Trade code"><button type="button" data-y="look">Look up</button></div>
        ${o ? `<div class="mon-head">${portrait(o.mon.species)}<p>You get <b>${catalog.species[o.mon.species].name}</b> <span class="muted small">+${Number(o.mon.talent) || 0}% · ${Number(o.mon.aptitude) || 0} apt</span></p></div>
          ${(() => { const ok = mine.filter((p) => !o.want || p.species === o.want); return o.mine ? `<p class="muted small">This is your own trade.</p>` : ok.length ? `<div class="row"><select id="trade-back" aria-label="Digimon to give">${monOptions(ok)}</select><button type="button" class="primary" data-y="accept">Trade</button></div>` : `<p class="muted small">${catalog.species[o.want] ? `You need ${catalog.species[o.want].name} in your DigiBank.` : "You need a Digimon in your DigiBank."}</p>`; })()}` : ""}</div>`;
  }

  function duelPower(team) {
    return team.filter(validMon).reduce((s, m) => s + partnerPower({ ...unpackMon(m), job: "none" }), 0);
  }

  function startDuel(i) {
    const r = social.rivals && social.rivals[i];
    if (!r || state.egg) return;
    const foes = r.team.filter(validMon).map((m) => ({ ...unpackMon(m), job: "none" }));
    const mine = livePartners().map(packMon).filter(validMon).map((m) => ({ ...unpackMon(m), job: "none" }));
    const myPower = mine.reduce((s, p) => s + partnerPower(p), 0);
    const theirPower = foes.reduce((s, p) => s + partnerPower(p), 0);
    if (!foes.length || !myPower) return;
    leaveModes();
    state.hunt = null;
    // Both sides use unscaled stats, so training and buildings don't decide duels.
    daily = { duel: { ticket: r.ticket, revenge: r.revenge, tag: r.tag, name: esc(r.name), foes, mine, myPower, theirPower }, wave: 0, rule: { name: "Duel" }, power: myPower };
    closeModal();
    setDrawer(false);
    spawnFoe();
  }

  function duelFoe() {
    const d = daily.duel;
    const foe = d.foes[daily.wave];
    const share = partnerPower(foe) / d.theirPower;
    const adv = d.mine.reduce((s, p) => s + partnerPower(p) * advantage(p.attribute, foe.attribute), 0) / d.myPower;
    return { id: foe.species, boss: true, daily: true, duel: true, mech: null, hp: d.theirPower * share * 20, limit: 30, gained: 0, par: d.theirPower, fixed: d.myPower * adv };
  }

  async function endDuel(won) {
    const d = daily.duel;
    daily = null;
    vitals = {};
    let prize = "";
    if (won) {
      if (state.duels.day !== today()) state.duels = { day: today(), n: 0 };
      if (state.duels.n < 3) {
        state.duels.n += 1;
        const data = Math.max(100, dataRate() * 300);
        state.data += data;
        prize = `<p>+${fmt(data)} Data · ${chipName(rollChip(1))}</p>`;
      }
      bump("duels");
    }
    openModal(won ? "Duel won!" : "Duel lost", `<p>${won ? `You beat ${d.name}'s team.` : `${d.name}'s team held firm.`}</p>${prize}`);
    saveNow();
    try {
      const r = await api("o/ranked", { id: d.ticket, won });
      if (d.revenge && r.won) grant(1, 10, 0, "Revenge");
      const note = document.createElement("p");
      note.className = r.delta >= 0 && !r.rejected ? "good" : "bad";
      if (r.tourney) { const back = document.createElement("button"); back.type = "button"; back.className = "primary"; back.dataset.drawer = "online"; back.textContent = "Back to bracket"; if ($("modal-title").textContent.startsWith("Duel")) $("modal-body").appendChild(back); }
      note.textContent = r.rejected ? "The server couldn't verify this win, so it was scored as a loss." : r.tourney ? (r.won ? "You advance in the tournament!" : "You're out of this week's tournament.") : r.capped ? "Unrated: daily limit reached for this duel." : `Rating ${r.delta >= 0 ? "+" : ""}${r.delta} → ${r.rating} (${tierBadge(r.rating)})`;
      if ($("modal-title").textContent.startsWith("Duel")) $("modal-body").appendChild(note);
    } catch (e) { /* The result still counts locally. */ }
  }

  function takeFromBank(id) {
    const i = state.bank.findIndex((p) => p.uid === id);
    return i < 0 ? null : state.bank.splice(i, 1)[0];
  }

  function receive(m) {
    if (!validMon(m)) throw new Error("Received an unknown Digimon.");
    const p = unpackMon(m);
    markGuide(p.species);
    state.bank.unshift(p);
    saveNow();
    return p;
  }

  // ---- Online hub ----
  const CUPS = [["slayer", "wins", 0.2], ["boss", "bosses", 4], ["recruit", "recruits", 8], ["duel", "duels", 10]];
  const CHEERS = ["gg!", "Nice team!", "Good luck out there!", "Let's push the raid!", "That was close!", "Welcome!", "Thanks for the gift!", "Onward!"];
  const BOARD_NAMES = { best: "Progress", raid: "Raid", cup: "Cup", rating: "Arena", found: "Collection" };
  const HUB = [["rank", "Ranks"], ["arena", "Arena"], ["events", "Events"], ["guild", "Guild"], ["friends", "Friends"], ["market", "Market"], ["card", "Card"]];
  const hub = { tab: "rank", board: "best", home: null, arena: null, guild: null, market: null, found: null };

  function cupScore() {
    const wk = weekKey();
    const [, k, per] = CUPS[wk % CUPS.length];
    if (!state.cup || state.cup.wk !== wk) state.cup = { wk, base: stat(k) };
    return Math.floor(Math.max(0, stat(k) - state.cup.base) * per);
  }

  function bestDepth() {
    state.bestDepth = Math.max(Number(state.bestDepth) || 0, state.run.best, state.stats.bestRift ? state.stats.bestRift + 30 : 0);
    return state.bestDepth;
  }

  async function hubSync() {
    await syncProfile();
    await api("o/sync", { best: bestDepth(), depth: state.run.best, found: Object.keys(state.guide).length, cup: cupScore(), island: { b: state.buildings, show: showcase(), gen: state.generation, decor: X().decor } }).then((r) => { hub.held = !!r.held; });
  }

  async function hubLoad() {
    hub.home = await api("o/home?board=" + hub.board);
    state.held = hub.home.held || [];
    alerts.n = hub.home.mail.length;
    if (hub.tab === "rank") { if (hub.board === "speed") hub.speed = await api("o/speed"); else hub.nem = await api("o/nemesis"); }
    if (hub.tab === "events") { await commSync(); [hub.tour, hub.comm] = await Promise.all([api("o/tourney"), api("o/community")]); }
    if (hub.tab === "arena") [hub.arena, hub.history] = await Promise.all([api("o/arena"), api("o/history")]);
    if (hub.tab === "guild") { hub.guild = await api("o/guild"); [hub.war, hub.gbase] = hub.guild.mine ? await Promise.all([api("o/war"), api("o/gbase")]) : [null, null];
      Y().perks = hub.gbase ? Object.fromEntries(Object.entries(hub.gbase.b).map(([k, v]) => [k, v.lv])) : {}; }
    if (hub.tab === "market") { hub.market = await api("o/market"); social.trades = (await api("trades")).trades; }
  }

  function who(r) {
    return `${r.online === undefined ? "" : `<i class="dot ${r.online ? "on" : ""}"></i>`}${esc(r.name)}${r.ai ? `<span class="ai">AI</span>` : ""}`;
  }

  function scoreText(k, v) {
    v = Number(v) || 0;
    if (k === "best") return v > 30 ? `Rift ${v - 30}` : v ? `${depthName(v - 1)}` : "—";
    if (k === "raid") return Math.round(v * 100) + "%";
    if (k === "speed") return clock(v);
    return fmt(v);
  }

  function tierBadge(r) {
    return r >= 1600 ? "Diamond" : r >= 1400 ? "Platinum" : r >= 1200 ? "Gold" : r >= 1050 ? "Silver" : "Bronze";
  }

  function rankRows(rows, k) {
    return `<div class="ranks">${rows.map((r) => `<div class="rank ${r.me ? "me" : ""} r${r.rank}"><b>${r.rank <= 3 ? ["🥇", "🥈", "🥉"][r.rank - 1] : r.rank}</b>
      ${catalog.species[r.lead] ? portrait(r.lead) : "<span></span>"}<span>${r.tag ? `<button type="button" class="namelink" data-z="visit:${esc(r.tag)}">${who(r)}${r.me ? " (you)" : ""}</button>` : who(r)}</span><strong>${scoreText(k, r.score)}</strong></div>`).join("")}</div>`;
  }

  function tamerCard(r, actions) {
    return `<div class="card tamer"><div class="spread row"><b><button type="button" class="namelink" data-z="visit:${esc(r.tag)}">${who(r)}</button></b><span class="muted small">${scoreText("best", r.best)} · ${tierBadge(r.rating)}</span></div>
      <div class="preset-mons">${(r.team || []).filter(validMon).map((m) => portrait(m.species)).join("")}</div><div class="row">${actions}</div></div>`;
  }

  function hubHtml() {
    const h = hub.home;
    const nav = `<div class="hubnav">${HUB.map(([k, n]) => `<button type="button" data-y="hub:${k}" class="${hub.tab === k ? "active" : ""}">${n}${k === "friends" && h && h.mail.length ? ` (${h.mail.length})` : ""}</button>`).join("")}</div>`;
    if (!h) return nav + (social.msg ? "" : `<p class="muted">Loading…</p>`);
    const head = `<div class="hubhead"><div><small>Global rank</small><b>#${h.ranks.best}</b><small>of ${h.board.total}</small></div><div><small>${tierBadge(h.me.rating)}</small><b>${h.me.rating}</b><small>rating</small></div><div><small>Online</small><b>${h.online}</b><small>tamers</small></div></div>`;
    let body = "";
    if (hub.tab === "rank") {
      const b = h.board;
      body = `${hub.held ? `<p class="muted small">Some of your progress is still being verified and will appear over time.</p>` : ""}${nemesisHtml()}<div class="hubnav sub">${Object.entries(BOARD_NAMES).map(([k, n]) => `<button type="button" data-y="board:${k}" class="${hub.board !== "speed" && b.key === k ? "active" : ""}">${n} #${h.ranks[k]}</button>`).join("")}<button type="button" data-y="board:speed" class="${hub.board === "speed" ? "active" : ""}">⏱ Speedrun</button></div>
        ${hub.board === "speed" ? speedBoard() : rankRows(b.top, b.key) + (b.near.length ? `<p class="muted center">···</p>${rankRows(b.near, b.key)}` : "")}
        ${h.feed.length ? `<h4 class="side-title">Around the world</h4>${h.feed.map((f) => `<p class="small feed">${catalog.species[f.lead] ? portrait(f.lead) : ""}<span>${who(f)} ${f.gen > 1 ? `is on generation ${Number(f.gen)}` : "is climbing"} · best ${scoreText("best", f.best)}</span></p>`).join("")}` : ""}`;
    } else if (hub.tab === "arena") {
      const list = [...(hub.found ? [hub.found] : []), ...((hub.arena && hub.arena.rivals) || [])];
      body = `${seasonHtml()}<p class="muted small">Ranked duels use base stats only. Up to 15 rated duels a day, and your first 3 wins pay a prize.</p>
        <div class="row"><input id="duel-tag" maxlength="8" placeholder="Tamer tag" aria-label="Tamer tag"><button type="button" data-y="seek">Find</button></div>
        ${list.map((r) => tamerCard(r, `<span class="small">${fmt(duelPower(r.team))} vs ${fmt(duelPower(livePartners().map(packMon)))}</span><button type="button" class="primary" data-y="fight:${esc(r.tag)}" ${state.egg ? "disabled" : ""}>Fight</button>`)).join("")}${historyHtml()}`;
    } else if (hub.tab === "events") {
      const c = h.cup;
      const bs = h.boss;
      const marks = Math.floor((bs.dmg / bs.hp) * 4);
      const got = state.wboss && state.wboss.wk === bs.wk ? state.wboss.got : 0;
      body = `${h.reward ? `<div class="card"><h3>Last week's cup: #${h.reward}</h3><button type="button" class="primary" data-y="cupclaim">Claim reward</button></div>` : ""}${commHtml()}${tourneyHtml()}
        <div class="card"><h3>${esc(c.name)}</h3><p class="small">${esc(c.goal)} for points. Ends in ${Math.ceil((c.ends - Date.now()) / 3600000)}h. Top 3 win the most Crests.</p>${rankRows(c.rows, "cup")}</div>
        <div class="card"><h3>World Boss</h3><div class="mon-head">${portrait(RAID_BOSSES[(bs.wk + 3) % RAID_BOSSES.length])}<p class="small">Every tamer chips away at one shared health bar. Strike every 10 minutes.</p></div>
          ${bar(1 - bs.dmg / bs.hp)}<p class="muted small">${fmt(bs.hp - bs.dmg)} HP left · your damage ${fmt(bs.mine)}</p>
          <div class="row"><button type="button" class="primary" data-y="strike" ${bs.ready && (bs.dmg < bs.hp || !bs.mine) ? "" : "disabled"}>${bs.dmg >= bs.hp ? (bs.mine ? "Defeated" : "Join in") : bs.ready ? "Strike" : "Recharging"}</button>
          ${marks > got && bs.mine > 0 ? `<button type="button" class="hint" data-y="wbclaim">Claim ${marks * 25}% reward</button>` : ""}</div></div>`;
    } else if (hub.tab === "guild" && hub.guild) {
      const g = hub.guild.mine;
      if (!g) body = `<div class="card"><h3>Found a guild</h3><div class="row"><input id="guild-name" maxlength="16" placeholder="Guild name" aria-label="Guild name"><button type="button" data-y="gnew">Create</button></div></div>
        ${hub.guild.list.map((x) => `<div class="card"><h3>${esc(x.name)}</h3><p class="muted small">${esc(x.motto.replace(/[.,']/g, ""))} · ${x.size} members · ${fmt(x.score)} pts</p><button type="button" data-y="gjoin:${esc(x.id)}">Join</button></div>`).join("")}`;
      else {
        const done = g.score >= g.goal;
        body = `<div class="card"><h3>${esc(g.name)}</h3><p class="small">Weekly guild goal: earn cup points together.</p>${bar(g.score / g.goal)}<p class="muted small">${fmt(g.score)} / ${fmt(g.goal)}</p>
          <div class="row">${done && state.guildPaid !== weekKey() ? `<button type="button" class="primary" data-y="gclaim">Claim guild chest</button>` : ""}<button type="button" data-y="gjoin:">Leave</button></div></div>${gbaseHtml()}${warHtml()}
          <div class="card"><h3>Chat</h3><div class="chat">${g.chat.map((m) => `<p class="small"><b>${who({ name: m.src, ai: m.ai })}</b> ${CHEERS[m.msg] || ""}</p>`).join("") || `<p class="muted small">Quiet in here.</p>`}</div>
          <div class="row"><select id="cheer" aria-label="Message">${CHEERS.map((m, i) => `<option value="${i}">${m}</option>`).join("")}</select><button type="button" data-y="gsay">Send</button></div></div>
          ${rankRows(g.members.map((m, i) => ({ ...m, rank: i + 1, score: m.cup, me: m.tag === h.me.tag })), "cup")}
          <h4 class="side-title">Guild standings</h4>${hub.guild.list.slice(0, 8).map((x, i) => `<p class="small spread row"><span>${i + 1}. ${esc(x.name)}</span><b>${fmt(x.score)}</b></p>`).join("")}`;
      }
    } else if (hub.tab === "friends") {
      const line = (m) => m.kind === "gift" ? "sent you a gift 🎁" : m.kind === "cheer" ? `says “${CHEERS[m.body.msg] || "gg!"}”` : m.kind === "lent" ? `borrowed your ${catalog.species[m.body.mon] ? catalog.species[m.body.mon].name : "Digimon"} and sent thanks.` : m.kind === "passed" ? "passed you as their nemesis!" : m.kind === "like" ? "liked your island ♥" : m.kind === "duel" ? (m.body.won ? "challenged your team and lost." : "beat your team in the arena.") : `added you as a friend (#${esc(m.body.tag)}).`;
      body = `${h.mail.length ? `<div class="card"><h3>Inbox</h3>${h.mail.map((m) => `<p class="small"><b>${who({ name: m.src, ai: m.body.ai })}</b> ${line(m)}</p>`).join("")}<button type="button" class="primary" data-y="mail">Collect all</button></div>` : ""}
        <div class="row"><input id="friend-tag" maxlength="8" placeholder="Add by tag" aria-label="Friend tag"><button type="button" data-y="fadd">Add</button></div>
        ${helperHtml()}<h4 class="side-title">Friends ${h.friends.length}</h4>
        ${h.friends.map((f) => tamerCard(f, `<button type="button" data-y="gift:${esc(f.tag)}">Gift</button><button type="button" data-y="cheer:${esc(f.tag)}">Cheer</button><button type="button" class="primary" data-z="live:${esc(f.tag)}" ${state.egg || (!f.ai && !f.online) ? "disabled" : ""}>Live duel</button><button type="button" data-y="fight:${esc(f.tag)}" ${state.egg ? "disabled" : ""}>Ranked</button><button type="button" data-z="borrow:${esc(f.tag)}">Borrow</button><button type="button" data-z="visit:${esc(f.tag)}">Visit</button><button type="button" data-y="fdel:${esc(f.tag)}" aria-label="Remove friend">✕</button>`)).join("") || `<p class="muted small">No friends yet.</p>`}
        <h4 class="side-title">Tamers nearby</h4>${h.people.map((f) => tamerCard(f, `<button type="button" data-y="fadd:${esc(f.tag)}">Add friend</button><button type="button" data-z="visit:${esc(f.tag)}">Visit</button>`)).join("")}`;
    } else if (hub.tab === "market" && hub.market) {
      const mine = tradable();
      const mon = (m) => `${portrait(m.species)}<span><b>${catalog.species[m.species].name}</b><br><span class="muted small">${tierName(m.stage)} · +${Number(m.talent) || 0}%</span></span>`;
      body = `<div class="card"><h3>List a Digimon</h3><p class="muted small">Swap for any Digimon of the same stage. If no player bites within 20 minutes, an AI tamer will.</p>
        ${mine.length ? `<div class="row"><select id="mk-give" aria-label="Digimon to list">${monOptions(mine)}</select><button type="button" data-y="mlist">List</button></div>` : `<p class="muted small">Your DigiBank is empty.</p>`}</div>
        ${hub.market.mine.filter((o) => validMon(o.give)).map((o) => `<div class="card"><div class="mon-head">${mon(o.back && validMon(o.back) ? o.back : o.give)}</div><button type="button" class="${o.back ? "primary" : ""}" data-y="mclose:${esc(o.id)}">${o.back ? "Collect" : "Cancel listing"}</button></div>`).join("")}
        <h4 class="side-title">Offers</h4>
        ${hub.market.offers.filter((o) => validMon(o.give)).sort((a, b) => wished(b.give.species) - wished(a.give.species)).map((o, i) => {
          const ok = mine.filter((p) => p.stage === o.stage);
          return `<div class="card"><p class="muted small">${wished(o.give.species) ? `<b class="good">★ Wishlist</b> · ` : ""}From ${who({ name: o.by, ai: o.ai })}</p><div class="mon-head">${mon(o.give)}</div>
            ${ok.length ? `<div class="row"><select id="mk-${i}" aria-label="Your offer">${monOptions(ok)}</select><button type="button" data-y="mtake:${esc(o.id)}:${i}">Swap</button></div>` : `<p class="muted small">Needs a ${tierName(o.stage)} in your DigiBank.</p>`}</div>`;
        }).join("")}
        <h4 class="side-title">Private trades</h4>${privateTradesHtml()}`;
    }
    else if (hub.tab === "card") body = `<button type="button" data-v="recap">📸 Share recap card</button>` + cardTab();
    const inv = alerts.invite ? `<div class="card"><b>${esc(alerts.invite.name)} wants a live duel!</b><button type="button" class="primary" data-z="invite">Respond</button></div>` : "";
    return nav + inv + head + body;
  }

  function grant(crests, mins, chips, label) {
    state.crests += crests;
    const data = Math.max(100, dataRate() * mins * 60);
    state.data += data;
    for (let i = 0; i < chips; i += 1) rollChip(1);
    sfx("rare");
    toast(`${label}: ${crests ? `+${crests} Crests, ` : ""}+${fmt(data)} Data${chips ? `, ${chips} chip${chips > 1 ? "s" : ""}` : ""}`);
    saveNow();
  }

  async function swapAway(uidv, route, extra) {
    const p = tradable().find((x) => x.uid === uidv);
    if (!p) return;
    takeFromBank(p.uid);
    let r;
    try { r = await api(route, { ...extra, mon: packMon(p) }); } catch (e) { state.bank.push(p); throw e; }
    saveNow();
    if (r.mon) toast(`${partnerName(receive(r.mon))} joined your DigiBank.`);
  }

  function hubAction(a, b, c) {
    const val = (id) => ($(id) ? $(id).value.trim() : "");
    const go = (fn) => socialDo(async () => { await fn(); await hubLoad(); });
    const h = hub.home;
    switch (a) {
      case "hub": hub.tab = b; renderSide(); return go(async () => {});
      case "board": hub.board = b; return go(async () => {});
      case "seek": { const tag = esc(val("duel-tag")); return go(async () => { hub.found = await api("o/lookup?tag=" + tag); }); }
      case "fight": {
        const all = [hub.found, ...((hub.arena && hub.arena.rivals) || []), ...((h && h.friends) || [])].filter(Boolean);
        const r = all.find((x) => x.tag === b);
        if (r) rankedDuel(r);
        return;
      }
      case "cupclaim": return go(async () => { const { rank } = await api("o/claim", {}); grant(rank === 1 ? 10 : rank <= 3 ? 6 : rank <= 6 ? 3 : 1, 30, rank <= 3 ? 2 : 1, `Cup #${rank}`); });
      case "strike": return go(async () => { const r = await api("o/strike", { effort: Math.random() }); sfx("boom"); grant(0, 5, 0, `Hit for ${r.dmg}`); });
      case "wbclaim": {
        const bs = h.boss;
        const marks = Math.floor((bs.dmg / bs.hp) * 4);
        const got = state.wboss && state.wboss.wk === bs.wk ? state.wboss.got : 0;
        if (marks > got && bs.mine > 0) { state.wboss = { wk: bs.wk, got: marks }; grant(2 * (marks - got), 15, marks - got, "World Boss"); renderSide(); }
        return;
      }
      case "gnew": { const name = val("guild-name"); return go(() => api("o/guild/new", { name })); }
      case "gjoin": return go(() => api("o/guild/join", { id: b }));
      case "gsay": { const msg = Number(val("cheer")); return go(() => api("o/guild/say", { msg })); }
      case "gclaim": if (state.guildPaid !== weekKey()) { state.guildPaid = weekKey(); grant(5, 30, 2, "Guild chest"); renderSide(); } return;
      case "fadd": { const tag = b || esc(val("friend-tag")); return go(() => api("o/friend", { tag })); }
      case "fdel": return go(() => api("o/friend", { tag: b, remove: true }));
      case "gift": return go(async () => { await api("o/gift", { tag: b }); toast("Gift sent."); });
      case "cheer": return go(async () => { await api("o/cheer", { tag: b, msg: Math.floor(Math.random() * 4) }); toast("Cheer sent."); });
      case "mail": return go(async () => { const r = await api("o/mail", {}); const n = r.gifts + (r.lent || 0); if (n) grant(0, 5 * n, n >= 3 ? 1 : 0, `${n} thank-you gift${n > 1 ? "s" : ""}`); });
      case "mlist": { const id = val("mk-give"); return go(() => swapAway(id, "o/market/list", {})); }
      case "mtake": { const id = val("mk-" + c); return go(() => swapAway(id, "o/market/take", { id: b })); }
      case "mclose": return go(async () => { const r = await api("o/market/close", { id: b }); receive(r.mon); });
      default: return undefined;
    }
  }

  function extraAction2(cmd) {
    const [a, b, c] = cmd.split(":");
    hubAction(a, b, c);
    if (a === "auto") { state.auto[b] = !state.auto[b]; saveNow(); renderSide(); }
    else if (a === "info") openInfo(b);
    else if (a === "scene") { const sc = [...DigiStory.SCENES, ...DigiStory.ARC.scenes].find((x) => x.id === b); if (sc) { setDrawer(false); playScene(sc, null, true); } }
    else if (a === "row") { const p = owned().find((x) => x.uid === b); if (p) { p.row = rowOf(p) === "front" ? "back" : "front"; saveNow(); render(); } }
    else if (a === "breed") startBreed();
    else if (a === "hatch") hatchBred();
    else if (a === "install" && installPrompt) { installPrompt.prompt(); installPrompt = null; closeModal(); }
    else if (a === "join") {
      const name = $("social-name").value.trim();
      const key = [...crypto.getRandomValues(new Uint8Array(16))].map((x) => x.toString(16).padStart(2, "0")).join("");
      socialDo(async () => { const r = await api("profile", { name, team: [] }, key); localStorage.setItem("digi-reclaim-player", JSON.stringify({ key, tag: r.tag, name: r.name })); }).then(refreshSocial);
    }
    else if (a === "refresh") refreshSocial();
    else if (a === "find") { const tag = esc($("duel-tag").value.trim()); socialDo(async () => { social.rivals = (await api("rivals" + (tag ? "?tag=" + encodeURIComponent(tag) : ""))).rivals; }); }
    else if (a === "duel") startDuel(Number(b));
    else if (a === "offer") {
      const p = tradable().find((x) => x.uid === $("trade-give").value);
      const wantText = $("trade-want").value.trim().toLowerCase();
      socialDo(async () => {
        if (!p) return;
        let want = "";
        if (wantText) {
          want = Object.keys(catalog.species).find((id) => catalog.species[id].name.toLowerCase() === wantText) || catalog.resolve(wantText);
          if (!want) throw new Error("No Digimon has that name.");
        }
        takeFromBank(p.uid);
        try { const r = await api("trade/new", { mon: packMon(p), want }); toast(`Trade code ${esc(r.code)} created.`); }
        catch (e) { state.bank.push(p); throw e; }
        saveNow();
        social.trades = (await api("trades")).trades;
      });
    }
    else if (a === "look") {
      const code = $("trade-code").value.trim();
      social.offer = null;
      socialDo(async () => { const o = await api("trade/view", { code }); if (!validMon(o.mon)) throw new Error("That trade has an unknown Digimon."); social.offer = o; });
    }
    else if (a === "accept" && social.offer) {
      const p = tradable().find((x) => x.uid === $("trade-back").value);
      const code = social.offer.code;
      socialDo(async () => {
        if (!p) return;
        takeFromBank(p.uid);
        let r;
        try { r = await api("trade/accept", { code, mon: packMon(p) }); } catch (e) { state.bank.push(p); throw e; }
        social.offer = null;
        toast(`${partnerName(receive(r.mon))} arrived in your DigiBank.`);
      });
    }
    else if (a === "close") socialDo(async () => {
      const r = await api("trade/close", { code: b });
      toast(`${partnerName(receive(r.mon))} is in your DigiBank.`);
      social.trades = (await api("trades")).trades;
    });
  }

  // ---- Third expansion ----
  const SKILLS = [
    { at: 50, opts: [["edge", "Sharpened Edge", "+15% power"], ["hide", "Thick Hide", "+30% HP"], ["mint", "Data Miner", "+25% Data"]] },
    { at: 200, opts: [["focus", "Keen Eye", "+5% team crit chance"], ["flow", "Flow State", "+10% team Special charge"], ["bond", "Quick Study", "+50% Sync and trust"]] },
    { at: 500, opts: [["fury", "Berserker", "+25% power, -15% HP"], ["aegis", "Aegis", "+50% HP, -10% damage taken"], ["sage", "Sage", "+15% power, +30% Data"]] },
    { at: 1000, opts: [["apex", "Apex", "+30% power"], ["titan", "Titan", "+20% power, +40% HP"], ["nova", "Supernova", "+25% team Special damage"]] },
  ];
  const SKILL_FX = { edge: { power: 15 }, hide: { hp: 30 }, mint: { income: 25 }, focus: { crit: 5 }, flow: { charge: 10 }, bond: { grow: 50 }, fury: { power: 25, hp: -15 }, aegis: { hp: 50, guard: 10 }, sage: { power: 15, income: 30 }, apex: { power: 30 }, titan: { power: 20, hp: 40 }, nova: { special: 25 } };
  const QUEST_AT = [60, 250, 600];
  const RELICS = {
    blade: ["Blade", "+25% damage"], heart: ["Heart", "+30% max HP"], clock: ["Hourglass", "+5s on every timer"], fang: ["Fang", "Heal 15% after each win"],
    spark: ["Spark", "+40% Special charge"], eye: ["Hawk Eye", "+15% crit chance"], shell: ["Shell", "Take 20% less damage"], comet: ["Comet", "+60% Special damage"],
    greed: ["Gilded Idol", "+50% rewards"], glass: ["Glass Cannon", "+60% damage, -25% max HP"], thorn: ["Opening Gambit", "Foes start at 85% HP"],
  };
  const ROOMS = { fight: ["⚔", "Battle", "Win a fight, pick a relic"], elite: ["💀", "Elite", "Hard fight, better rewards"], rest: ["♨", "Camp", "Heal 50%"], chest: ["◆", "Cache", "Free relic"], event: ["?", "Anomaly", "Anything could happen"], boss: ["♛", "Warden", "Final battle"] };
  const FLOORS = 8;
  const PROTOCOLS = [
    { id: "overclock", name: "Overclock", cost: 1, max: 5, info: "+50% power and +100% Data per rank." },
    { id: "head", name: "Head Start", cost: 2, max: 3, info: "Each run begins one zone further. Your hatchling arrives evolved and trained to match." },
    { id: "memory", name: "Muscle Memory", cost: 2, max: 3, info: "Digivolution needs 20% fewer wins per rank." },
    { id: "echo", name: "Echo Strike", cost: 3, max: 3, info: "10% chance per rank for any hit to strike twice." },
    { id: "vault", name: "Deep Vault", cost: 3, max: 3, info: "+1 dungeon run per day and +1 starting relic per rank." },
    { id: "legacy", name: "Legacy Engine", cost: 4, max: 3, info: "+50% Crests from Generation Transfer per rank." },
    { id: "awaken", name: "Awakening", cost: 5, max: 1, info: "Unlocks Limit Break: spend Data to push a Mega past its limits, up to 10 times." },
  ];
  const TERRITORY = [["+10% Data", "income"], ["+15% Code", "code"], ["+10% power", "power"], ["+25% scan", "scan"], ["+5% crit", "crit"], ["+15% Special charge", "charge"]];
  const FRAMES = { 0: "Plain", 1: "Circuit", 2: "Leaf", 10: "Bronze", 11: "Silver", 12: "Gold", 13: "Platinum", 14: "Diamond" };
  const TITLES = { 0: "Rookie Tamer", 1: "Wanderer", 2: "Collector", 10: "Arena Initiate", 11: "Arena Adept", 12: "Arena Ace", 13: "Arena Master", 14: "Arena Legend" };
  const TIER_NAMES = ["Bronze", "Silver", "Gold", "Platinum", "Diamond"];
  const MOTTOS = ["Just getting started.", "Gotta scan them all.", "Here for the raids.", "Duel me anytime.", "Trading is my passion.", "Slow and steady.", "For the Digital World!", "Powered by snacks."];
  const COLORS = ["#1f6f5c", "#27548f", "#6a3d9a", "#9a3d4f", "#8a6420", "#3b4656"];
  let live = null;
  let replayTimer = 0;
  let alerts = { n: 0, invite: null };

  const cleanNick = (v) => String(v || "").replace(/[^\p{L}\p{N} _.-]/gu, "").trim().slice(0, 16);
  const obj = (v) => (v && typeof v === "object" && !Array.isArray(v) ? v : {});
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const shuffle = (a) => a.map((v) => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map((v) => v[1]);

  function initExtras3() {
    ["choices", "allies", "quests", "seenAlert"].forEach((k) => { state[k] = obj(state[k]); });
    const r = obj(state.root);
    state.root = { n: Number(r.n) || 0, pts: Number(r.pts) || 0, up: obj(r.up) };
    const d = obj(state.delve);
    state.delve = { day: d.day || "", used: Number(d.used) || 0, best: Number(d.best) || 0, run: d.run && Array.isArray(d.run.relics) ? d.run : null };
    if (state.delve.run) { state.delve.run.relics = state.delve.run.relics.filter((k) => RELICS[k]); state.delve.run.hp = obj(state.delve.run.hp); state.delve.run.room = null; }
    if (state.helper && !(catalog.species[state.helper.species] && state.helper.left > 0)) state.helper = null;
    state.held = Array.isArray(state.held) ? state.held.filter((i) => TERRITORY[i]) : [];
    state.show = Array.isArray(state.show) ? state.show.slice(0, 4) : [];
    owned().forEach((p) => {
      p.nick = cleanNick(p.nick);
      p.xp = Math.max(0, Number(p.xp) || 0);
      p.skills = Array.isArray(p.skills) ? p.skills.filter((k, i) => SKILLS[i] && SKILLS[i].opts.some((o) => o[0] === k)) : [];
      p.lb = Math.max(0, Math.min(10, Number(p.lb) || 0));
    });
  }

  // ---- Bonuses ----
  function skill(p, k) {
    let v = 0;
    if (p.skills) for (const s of p.skills) v += (SKILL_FX[s] && SKILL_FX[s][k]) || 0;
    return v;
  }
  const teamSkill = (k) => livePartners().reduce((s, p) => s + skill(p, k), 0);
  const proto = (id) => (state.root && state.root.up[id]) || 0;
  const holds = (k) => (state.held || []).some((i) => TERRITORY[i][1] === k);
  const relic = (k) => (daily && daily.delve && state.delve.run ? state.delve.run.relics.filter((r) => r === k).length : 0);
  const monBoost = (p) => (1 + skill(p, "power") / 100) * (1 + (p.lb || 0) * 0.1) * moodMult(p, "fed", 1.25);
  const worldPower = () => (1 + lab("atk") * 0.05) * pow5() * (1 + proto("overclock") * 0.5) * (holds("power") ? 1.1 : 1);
  const worldIncome = () => inc5() * (1 + lab("eco") * 0.15) * (1 + proto("overclock")) * (holds("income") ? 1.1 : 1);
  const delveDmg = () => (1 + relic("blade") * 0.25 + relic("glass") * 0.6);
  const delveHp = () => Math.max(0.4, 1 + relic("heart") * 0.3 - relic("glass") * 0.25);

  function growTrust(n) {
    livePartners().forEach((p) => {
      const before = p.xp || 0;
      p.xp = before + n * (1 + skill(p, "grow") / 100) * moodMult(p, "focused", 1.6);
      const s = SKILLS.findIndex((t, i) => before < t.at && p.xp >= t.at && !(p.skills || [])[i]);
      if (s >= 0) toast(`${partnerName(p)} can learn a new skill. Open Party to choose.`);
      else if (QUEST_AT.some((q, i) => before < q && p.xp >= q && (state.quests[questOf(p).id] || 0) === i)) notify(`${partnerName(p)} has a story to share. Check Events.`);
    });
  }

  // ---- Partner sheet: nickname, skills, limit break ----
  const skillReady = (p) => { const i = (p.skills || []).length; return !!SKILLS[i] && (p.xp || 0) >= SKILLS[i].at; };
  const lbCost = (p) => GATES.ultra.cost * Math.pow(4, p.lb || 0);

  function openSheet(id) {
    const p = owned().find((x) => x.uid === id);
    if (!p) return;
    p.skills = p.skills || [];
    const xp = Math.floor(p.xp || 0);
    openModal(partnerName(p), `<div class="mon-head">${portrait(p.species)}<p>${catalog.species[p.species].name} · ${tierName(tierOf(p))}<br><span class="muted small">Trust ${xp} · grows with every win together</span></p></div>
      <div class="row"><input id="nick" maxlength="16" placeholder="Nickname" aria-label="Nickname" value="${cleanNick(p.nick)}"><button type="button" data-z="nick:${p.uid}">Rename</button></div>
      ${isOpen("care") ? careHtml(p) : `<p class="muted small">🔒 ${lockText("care")}</p>`}
      <h4 class="side-title">Skill tree</h4>
      <div class="tree">${SKILLS.map((t, i) => {
        const have = p.skills[i];
        const open = !have && i === p.skills.length && xp >= t.at;
        return `<div class="tier ${have ? "done" : open ? "open" : "locked"}"><small>${have ? "✓ Learned" : xp >= t.at ? (open ? "Choose one" : "Pick the tier above first") : `🔒 Trust ${xp}/${t.at}`}</small>
          <div>${t.opts.map(([k, n, d]) => `<button type="button" class="${have === k ? "chosen" : ""}" data-z="skill:${p.uid}:${k}" ${open ? "" : "disabled"}><b>${n}</b><span>${d}</span></button>`).join("")}</div></div>`;
      }).join("")}</div>
      ${p.skills.length ? `<button type="button" data-z="respec:${p.uid}">Reset skills</button>` : ""}
      ${proto("awaken") && p.stage === "mega" ? `<h4 class="side-title">Limit Break ${p.lb || 0}/10</h4><p class="muted small">+10% power and Data each.</p>${(p.lb || 0) < 10 ? `<button type="button" class="primary" data-z="lb:${p.uid}">Break · ${fmt(lbCost(p))} Data</button>` : ""}` : ""}`);
  }

  // ---- Story branches ----
  function lean(ids) {
    // Unmade choices follow the original, kinder path.
    return ids.reduce((s, id) => s + (state.choices[id] === 1 ? -1 : 1), 0) > 0;
  }
  function storyTest(k) {
    if (k === "trust") return lean(DigiStory.TRUST);
    if (k === "mercy") return lean(DigiStory.MERCY);
    if (k === "spared") return state.choices.c25 === 0;
    return state.choices[k] !== 1;
  }
  function endingId() {
    const t = storyTest("trust");
    return storyTest("mercy") ? (t ? "dawn" : "rivals") : (t ? "seal" : "ash");
  }
  function expand(beats) {
    return beats.flatMap((b) => (b[0] === "if" ? expand(storyTest(b[1]) ? b[2] : b[3]) : [b]));
  }
  function stageScene(sc) {
    if (sc.id !== "s30") return { ...sc, beats: expand(sc.beats) };
    const e = DigiStory.ENDINGS[endingId()];
    return { ...sc, title: e.title, kicker: "Ending · " + e.name, beats: e.beats };
  }
  function showChoice(b) {
    const [, , prompt, , opts] = b;
    scene.choosing = b;
    scene.el.classList.add("rolling");
    scene.el.querySelector(".cine-box").classList.add("hidden");
    const el = document.createElement("div");
    el.className = "cine-choice";
    el.innerHTML = `<p>${prompt}</p>${opts.map(([label], i) => `<button type="button" data-pick="${i}">${label}</button>`).join("")}`;
    scene.el.appendChild(el);
    sfx("rare");
  }
  function choose(i) {
    const [, id, , drop, opts] = scene.choosing;
    scene.choosing = null;
    scene.el.querySelector(".cine-choice").remove();
    if (!scene.replay || state.choices[id] === undefined) state.choices[id] = i;
    scene.sc.beats.splice(scene.i + 1, drop, ...expand(opts[i][1]));
    saveNow();
    nextBeat();
  }
  function skipScene() {
    // Skipping stops at the next unanswered choice.
    if (scene.choosing) return;
    if (!scene.replay) {
      const j = scene.sc.beats.findIndex((b, i) => i > scene.i && b[0] === "?" && state.choices[b[1]] === undefined);
      if (j >= 0) { clearInterval(scene.typing); scene.typing = 0; scene.i = j - 1; nextBeat(); return; }
    }
    endScene();
  }

  // ---- Allies and side stories ----
  const storyDepth = () => Math.max(bestDepth(), ...Object.keys(state.story).map((k) => (/^s\d+$/.test(k) ? Number(k.slice(1)) : 0)));
  const allyOpen = (a) => storyDepth() >= a.at && (!a.need || storyTest(a.need)) && !!catalog.species[a.mon];
  const alliesReady = () => DigiStory.ALLIES.filter((a) => !state.allies[a.id] && allyOpen(a));

  function recruitAlly(id) {
    const a = alliesReady().find((x) => x.id === id);
    if (!a || state.egg) return;
    state.allies[id] = true;
    const p = makePartner(a.mon, { talent: a.talent, sync: 50, aptitude: 10 });
    p.nick = a.nick || "";
    p.ally = id;
    state.stats.peak = Math.max(state.stats.peak, tierRank(p.stage));
    recruit(p);
  }

  function questOf(p) {
    const line = [p.species, ...(p.path || []).map((s) => s.species).reverse()];
    for (const sp of line) for (const id in DigiStory.QUESTS) if (DigiStory.QUESTS[id].ids.includes(sp)) return { id, ...DigiStory.QUESTS[id] };
    const r = DigiStory.GENERIC[roleOf(p)] ? roleOf(p) : "attacker";
    return { id: "g" + r, ...DigiStory.GENERIC[r] };
  }
  function questList() {
    const seen = {};
    owned().slice().sort((a, b) => (b.xp || 0) - (a.xp || 0)).forEach((p) => { const q = questOf(p); if (!seen[q.id]) seen[q.id] = { q, p, n: state.quests[q.id] || 0 }; });
    return Object.values(seen);
  }
  const questReady = (e) => e.n < 3 && (e.p.xp || 0) >= QUEST_AT[e.n];

  function playQuest(id) {
    const e = questList().find((x) => x.q.id === id);
    if (!e || !questReady(e) || scene) return;
    setDrawer(false);
    closeModal();
    playScene({ id: "q" + id + e.n, at: Math.min(29, state.run.best), title: e.q.title, kicker: `Side story · ${e.n + 1}/3`, beats: e.q.ch[e.n], mon: e.p.species, monName: partnerName(e.p) }, () => {
      if ((state.quests[id] || 0) !== e.n) return;
      state.quests[id] = e.n + 1;
      e.p.aptitude = Math.min(100, e.p.aptitude + 5);
      if (e.n === 2) e.p.talent = Math.min(150, (e.p.talent || 0) + 20);
      grant(e.n + 1, 10, e.n === 2 ? 1 : 0, `${e.q.title} (+5 aptitude${e.n === 2 ? ", +20% bonus" : ""})`);
      render();
    });
  }

  function talesHtml() {
    const qs = questList().filter((e) => livePartners().includes(e.p) || questReady(e)).slice(0, 6);
    const ready = alliesReady();
    const next = DigiStory.ALLIES.find((a) => !state.allies[a.id] && storyDepth() < a.at);
    const joined = Object.keys(state.allies).length;
    return `<h4 class="side-title">Side stories</h4>
      ${qs.map((e) => `<div class="card"><div class="mon-head">${portrait(e.p.species)}<p><b>${e.q.title}</b><br><span class="muted small">${partnerName(e.p)} · chapter ${Math.min(3, e.n + (e.n < 3 ? 1 : 0))}/3</span></p></div>
        ${e.n >= 3 ? `<p class="good small">Complete</p>` : questReady(e) ? `<button type="button" class="primary" data-z="quest:${e.q.id}">Play</button>` : `${bar((e.p.xp || 0) / QUEST_AT[e.n])}<p class="muted small">Trust ${Math.floor(e.p.xp || 0)}/${QUEST_AT[e.n]}</p>`}</div>`).join("") || `<p class="muted small">Win battles with a partner to unlock their story.</p>`}
      <h4 class="side-title">Story allies · ${joined} joined</h4>
      ${ready.map((a) => `<div class="card"><div class="mon-head">${portrait(a.mon)}<p><b>${a.nick || catalog.species[a.mon].name}</b> <span class="good small">+${a.talent}%</span><br><span class="small">“${a.line}”</span></p></div><button type="button" class="primary" data-z="ally:${a.id}" ${state.egg ? "disabled" : ""}>Recruit</button></div>`).join("")}
      ${next ? `<p class="muted small">Another ally may join after ${depthName(next.at - 1)}.</p>` : ready.length ? "" : `<p class="muted small">No other allies are waiting on this path.</p>`}`;
  }

  // ---- Roguelike dungeon ----
  const delveMax = () => 3 + proto("vault");
  function delveLeft() {
    if (state.delve.day !== today()) { state.delve.day = today(); state.delve.used = 0; }
    return Math.max(0, delveMax() - state.delve.used);
  }
  const relicOffer = () => shuffle(Object.keys(RELICS)).slice(0, 3);
  function doors(floor) {
    if (floor >= FLOORS - 1) return ["boss"];
    if (floor === 0) return ["fight", "fight"];
    if (floor === FLOORS - 2) return ["rest", "elite"];
    return shuffle(["fight", "elite", "rest", "chest", "event", "fight"]).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3);
  }
  function delveCard() {
    const d = state.delve;
    const locked = bestDepth() < 3;
    return `<div class="card"><h3>Glitch Depths</h3><p class="muted small">An ${FLOORS}-room roguelike. Choose your path and stack relics that last one run. Health carries between rooms.${d.best ? ` Best: ${d.best}/${FLOORS}.` : ""}</p>
      <button type="button" class="${d.run ? "primary" : ""}" data-z="delve" ${locked || state.egg || (!d.run && !delveLeft()) ? "disabled" : ""}>${locked ? "Clear 1-3 to unlock" : d.run ? `Continue · room ${d.run.floor + 1}` : delveLeft() ? `Enter (${delveLeft()} left today)` : "Come back tomorrow"}</button></div>`;
  }
  function startDelve() {
    if (state.egg || state.delve.run || !delveLeft()) return;
    state.delve.used += 1;
    const relics = shuffle(Object.keys(RELICS)).slice(0, proto("vault"));
    state.delve.run = { floor: 0, relics, hp: {}, offer: relicOffer(), doors: doors(0), loot: 0, depth: state.run.best, note: "Choose your first relic." };
    saveNow();
    openDelve();
  }
  const teamHp = (run) => { const t = livePartners(); return t.reduce((s, p) => s + (run.hp[p.uid] === undefined ? 1 : run.hp[p.uid]), 0) / Math.max(1, t.length); };
  const healRun = (run, f) => livePartners().forEach((p) => { run.hp[p.uid] = Math.max(0.05, Math.min(1, (run.hp[p.uid] === undefined ? 1 : run.hp[p.uid]) + f)); });

  function openDelve() {
    const run = state.delve.run;
    if (!run) return startDelve();
    if (state.egg) return;
    const hp = teamHp(run);
    openModal(`Glitch Depths · ${run.floor + 1}/${FLOORS}`, `
      <div class="floors">${Array.from({ length: FLOORS }, (_, i) => `<i class="${i < run.floor ? "done" : i === run.floor ? "now" : ""}"></i>`).join("")}</div>
      <p class="small">Team health ${Math.round(hp * 100)}%</p>${bar(hp)}
      <div class="relics">${run.relics.map((k) => `<span title="${RELICS[k][1]}">${RELICS[k][0]}</span>`).join("") || `<small class="muted">No relics yet</small>`}</div>
      ${run.note ? `<p>${run.note}</p>` : ""}
      <div class="evo-list">${run.offer
        ? run.offer.map((k) => `<button type="button" class="choice evo-choice" data-z="relic:${k}"><span class="evo-copy"><strong>${RELICS[k][0]}</strong><span class="muted">${RELICS[k][1]}</span></span></button>`).join("")
        : run.doors.map((k, i) => `<button type="button" class="choice evo-choice door ${k}" data-z="door:${i}"><span class="door-ic">${ROOMS[k][0]}</span><span class="evo-copy"><strong>${ROOMS[k][1]}</strong><span class="muted">${ROOMS[k][2]}</span></span></button>`).join("")}</div>
      <p><button type="button" data-z="abandon">Leave with current loot</button></p>`);
  }
  function nextFloor(run, offer) {
    run.floor += 1;
    state.delve.best = Math.max(state.delve.best, run.floor);
    run.doors = doors(run.floor);
    run.offer = offer ? relicOffer() : null;
    run.room = null;
    saveNow();
    openDelve();
  }
  function enterDoor(i) {
    const run = state.delve.run;
    if (!run || run.offer || !run.doors[i]) return;
    const k = run.doors[i];
    run.note = "";
    if (k === "rest") { healRun(run, 0.5); run.note = "Your team rests and recovers."; sfx("heal"); return nextFloor(run); }
    if (k === "chest") { run.note = "A forgotten cache holds something useful."; run.loot += 1; return nextFloor(run, true); }
    if (k === "event") {
      const r = Math.random();
      if (r < 0.35) { healRun(run, -0.2); run.loot += 3; run.note = "A cursed terminal. You grab triple loot, but it bites back (-20% health)."; return nextFloor(run); }
      if (r < 0.7) { const g = pick(Object.keys(RELICS)); run.relics.push(g); run.note = `A wandering merchant hands you ${RELICS[g][0]}: ${RELICS[g][1]}.`; return nextFloor(run); }
      healRun(run, 0.25); run.loot += 1; run.note = "A friendly Numemon shares its snacks. +25% health."; return nextFloor(run);
    }
    leaveModes();
    state.hunt = null;
    run.room = k;
    daily = { delve: true, wave: 0, rule: { name: "Glitch Depths" }, power: Math.max(1, teamPower()) };
    closeModal();
    setDrawer(false);
    spawnFoe();
  }
  function delveFoe() {
    const run = state.delve.run;
    const k = run.room;
    const stage = foeStage(run.depth);
    const up = LINE[Math.min(5, LINE.indexOf(stage) + 1)];
    const id = pick(catalog.byStage[k === "fight" ? stage : up]).id;
    const scale = 1 + (run.floor * 0.12);
    const secs = (k === "boss" ? 27 : k === "elite" ? 17 : 11) * scale;
    return { id, boss: true, daily: true, delve: k, mech: k === "fight" ? null : pick(MECHS), hp: daily.power * secs, limit: (k === "boss" ? 35 : 22) + relic("clock") * 5, gained: addScan(id, scanGain(id)), par: daily.power * (k === "fight" ? 0.7 : 0.95) * scale };
  }
  function delveVitals(f) {
    const run = state.delve.run;
    vitals = {};
    livePartners().forEach((p) => { vitals[p.uid] = maxHp(p) * (run.hp[p.uid] === undefined ? 1 : run.hp[p.uid]); });
    teamShield = livePartners().some((p) => roleOf(p) === "tank") ? 40 : 0;
    f.hp = f.max * Math.max(0.4, 1 - relic("thorn") * 0.15);
  }
  function delveWon(f) {
    const run = state.delve.run;
    livePartners().forEach((p) => { run.hp[p.uid] = Math.max(0.1, hpOf(p) / maxHp(p)); });
    if (relic("fang")) healRun(run, 0.15 * relic("fang"));
    run.loot += f.delve === "elite" ? 3 : f.delve === "boss" ? 6 : 1;
    if (f.delve === "elite") run.relics.push(pick(Object.keys(RELICS)));
    daily = null;
    vitals = {};
    if (f.delve === "boss") { run.floor = FLOORS; state.delve.best = FLOORS; return endDelve(true); }
    run.note = f.delve === "elite" ? `Elite down! You also found ${RELICS[run.relics[run.relics.length - 1]][0]}.` : "Victory. Choose a relic.";
    nextFloor(run, true);
  }
  function endDelve(won) {
    const run = state.delve.run;
    if (!run) return;
    const mult = 1 + run.relics.filter((r) => r === "greed").length * 0.5;
    const loot = run.loot * mult;
    const crests = Math.min(5, Math.floor(loot / 6) + (won ? 1 : 0));
    const chips = Math.min(4, Math.floor(loot / 4));
    const data = Math.max(50, dataRate() * 60 * loot * 1.5);
    state.delve.best = Math.max(state.delve.best, run.floor);
    state.delve.run = null;
    if (daily && daily.delve) daily = null;
    vitals = {};
    state.crests += crests;
    state.data += loot ? data : 0;
    const got = Array.from({ length: chips }, () => rollChip(won ? 2 : 0));
    if (won) { bump("delves"); livePartners().forEach((p) => { p.xp = (p.xp || 0) + 50; }); }
    saveNow();
    render();
    openModal(won ? "Glitch Depths cleared!" : "Run over", `<p>Rooms cleared: ${run.floor}/${FLOORS}</p>
      ${loot ? `<p>+${fmt(data)} Data${crests ? ` · +${crests} Crests` : ""}${won ? " · +50 trust" : ""}</p>${got.map((c) => `<p>${chipName(c)}</p>`).join("")}` : "<p>No loot this time.</p>"}`);
  }

  // ---- Root Access prestige ----
  const rootPay = () => Math.floor(state.kernel / 2) + (state.world - 1) * 2;
  const canRoot = () => state.kernel >= 6 && state.zones.kernel.rivalDown;
  const protoCost = (d) => d.cost * (proto(d.id) + 1);
  function rootHtml() {
    const r = state.root;
    return `<div class="card root"><h3>Root Access${r.n ? " · " + r.n : ""}</h3>
      <p>Root Keys ${r.pts}</p>
      <p class="muted small">The deepest reset. Give up Crests, Kernel, and your World count for Root Keys, which unlock permanent Protocols. Requires 6 Kernel and the Kernel Depths boss defeated in this run.</p>
      <button type="button" class="${canRoot() ? "primary" : ""}" data-z="root" ${canRoot() ? "" : "disabled"}>${canRoot() ? `Reboot for +${rootPay()} Root Keys` : `Locked · Kernel ${Math.min(6, state.kernel)}/6`}</button></div>
      ${r.n ? PROTOCOLS.map((d) => `<div class="card"><h3>${d.name} · ${proto(d.id)}/${d.max}</h3><p class="muted small">${d.info}</p>
        ${proto(d.id) >= d.max ? `<p class="muted">Maxed</p>` : `<button type="button" data-z="proto:${d.id}" ${r.pts >= protoCost(d) ? "" : "disabled"}>Install · ${protoCost(d)} Keys</button>`}</div>`).join("") : `<p class="muted small">Protocols: ${PROTOCOLS.map((d) => d.name).join(", ")}.</p>`}`;
  }
  function askRoot() {
    if (!canRoot()) return;
    openModal("Root Access", `<p>Give up ${state.crests} Crests and ${state.kernel} Kernel for +${rootPay()} Root Keys?</p><button type="button" class="primary" data-z="rootgo">Reboot reality</button>`);
  }
  function doRoot() {
    if (!canRoot()) return;
    state.root.pts += rootPay();
    state.root.n += 1;
    Object.assign(state, { kernel: 0, world: 1, generation: 1, crests: 0, crestSpent: 0 });
    resetRun();
    toast("Root Access granted. Install Protocols in the Prestige tab.");
  }
  function headStart() {
    const n = proto("head");
    if (!n) return;
    for (let i = 0; i < n; i += 1) { state.zones[ZONES[i].id].rivalDown = true; state.zones[ZONES[i + 1].id].unlocked = true; }
    state.run.best = state.run.depth = n * LEVELS;
    state.run.train = n * LEVELS * TRAIN_PER_LEVEL;
    state.data = 15 * Math.pow(10, n * LEVELS * 0.27) * 20;
    state.zoneId = ZONES[n].id;
    state.slots = Math.min(6, state.slots + n);
  }

  // ---- Borrowed helper ----
  function helperBoost(f) {
    const h = state.helper;
    if (!h || !f.boss || f.duel || f.delve) return 1;
    const ratio = partnerPower(unpackMon(h)) / Math.max(1, livePartners().reduce((s, p) => s + partnerPower(p), 0));
    return 1 + Math.max(0.15, Math.min(0.6, ratio));
  }
  function useHelper(f) {
    if (!f.aid || !state.helper) return;
    state.helper.left -= 1;
    if (state.helper.left <= 0) { toast(`${catalog.species[state.helper.species].name} heads home to ${esc(state.helper.by)}.`); state.helper = null; }
  }
  function helperHtml() {
    const h = state.helper;
    return h ? `<div class="card"><div class="mon-head">${portrait(h.species)}<p><b>${catalog.species[h.species].name}</b> on loan from ${esc(h.by)}<br><span class="muted small">Fights beside you for ${h.left} more boss${h.left > 1 ? "es" : ""}.</span></p></div></div>` : "";
  }

  // ---- Notifications ----
  function notify(text) {
    if (!state.settings.notify) return;
    toast(text);
    if (document.hidden && window.Notification && Notification.permission === "granted") {
      const opts = { body: text, icon: "icon-192.png", tag: text.slice(0, 20) };
      try {
        if (navigator.serviceWorker && navigator.serviceWorker.controller) navigator.serviceWorker.ready.then((r) => r.showNotification("Digi Reclaim", opts)).catch(() => {});
        else new Notification("Digi Reclaim", opts);
      } catch (e) { /* The in-game toast already showed. */ }
    }
  }
  async function setNotify(on) {
    state.settings.notify = on;
    if (on && window.Notification && Notification.permission === "default") { try { await Notification.requestPermission(); } catch (e) { /* In-game alerts still work. */ } }
    if (on) toast("Notifications on.");
    saveNow();
  }
  function once(key, val) {
    const s = state.seenAlert;
    const prev = s[key];
    s[key] = val;
    return prev === undefined ? null : prev;
  }
  async function poll() {
    if (!profile() || poll.busy) return;
    poll.busy = true;
    try {
      const r = await api("o/ping" + (Y().wish.length ? "?wish=" + Y().wish.join(",") : ""));
      onPing5(r);
      state.held = r.held || [];
      onPing4(r);
      alerts.n = r.count;
      const m = once("mail", Math.max(r.mail, state.seenAlert.mail || 0));
      if (m !== null && r.mail > m) notify(r.gifts ? "You have a gift waiting in your inbox." : "New message in your inbox.");
      const d = once("def", r.def);
      if (d !== null && r.def > d) notify("Someone challenged your team in the arena.");
      const k = once("rank", r.rank);
      if (k !== null && r.rank > k) notify(`${esc(r.above) || "Someone"} passed you on the leaderboard. You're now #${r.rank}.`);
      if (r.invite && (!alerts.invite || alerts.invite.id !== r.invite.id)) {
        alerts.invite = r.invite;
        notify(`${esc(r.invite.name)} challenges you to a live duel!`);
        if (!live && !scene && $("modal").classList.contains("hidden")) showInvite();
      }
      if (!r.invite) alerts.invite = null;
    } catch (e) { /* Offline is fine. */ }
    poll.busy = false;
  }
  function slowTick(now) {
    tick4();
    tick5(now);
    state.trips.forEach((t) => { if (now >= t.end && !t.told) { t.told = true; notify("An expedition has returned."); } });
    if (state.breed && now >= state.breed.end && !state.breed.told) { state.breed.told = true; notify("Your egg in the Nursery is ready to hatch."); }
    if (now - (slowTick.at || 0) > (document.hidden ? 90000 : 30000)) { slowTick.at = now; if (!document.hidden || state.settings.notify) poll(); }
  }

  // ---- Online additions ----
  const ago = (t) => { const m = Math.max(1, Math.round((Date.now() - t) / 60000)); return m < 60 ? `${m}m ago` : m < 1440 ? `${Math.round(m / 60)}h ago` : `${Math.round(m / 1440)}d ago`; };
  const daysLeft = (t) => { const h = Math.max(1, Math.ceil((t - Date.now()) / 3600000)); return h > 48 ? `${Math.ceil(h / 24)} days` : `${h}h`; };

  function seasonHtml() {
    const s = hub.home.season;
    if (!s) return "";
    return `${s.owed >= 0 ? `<div class="card"><h3>Season complete: ${TIER_NAMES[s.owed]}</h3><p class="small">You earned the ${FRAMES[10 + s.owed]} frame and the title “${TITLES[10 + s.owed]}”.</p><button type="button" class="primary" data-z="season">Claim</button></div>` : ""}
      <div class="card season f${10 + TIER_NAMES.indexOf(tierBadge(s.peak))}"><div class="row spread"><h3>Season ${Math.max(1, Number(s.n) || 1)}</h3><span class="small">Ends in ${daysLeft(s.ends)}</span></div>
      <p class="small">Peak: <b>${tierBadge(s.peak)}</b> (${Number(s.peak)}) · ${s.games >= s.need ? `<span class="good">Reward secured</span>` : `${Number(s.games)}/${Number(s.need)} duels for a reward`}</p>
      ${bar(s.games / s.need)}<p class="muted small">Your peak tier earns an exclusive frame and title. Ratings move halfway back to 1000 each month.</p></div>`;
  }
  function historyHtml() {
    const rows = (hub.history && hub.history.rows) || [];
    return `<h4 class="side-title">Duel history</h4>${rows.map((r) => `<div class="card duelrow ${r.won ? "w" : "l"}"><div class="row spread"><b class="${r.won ? "good" : "bad"}">${r.side === "def" ? (r.won ? "Defended" : "Overrun") : r.won ? "Victory" : "Defeat"}</b><span class="muted small">${r.delta ? (r.delta > 0 ? "+" : "") + Number(r.delta) + " · " : ""}${ago(r.at)}</span></div>
      <p class="small">${r.side === "def" ? `${who(r)} attacked you` : `You challenged ${who(r)}`}</p>
      <div class="row"><button type="button" data-z="replay:${Number(r.n)}">▶ Replay</button>${!r.won && !r.avenged ? `<button type="button" class="primary" data-z="revenge:${esc(r.foe)}:${Number(r.n)}" ${state.egg ? "disabled" : ""}>Revenge</button>` : r.avenged ? `<span class="good small">Avenged</span>` : ""}</div></div>`).join("") || `<p class="muted small">No duels yet. Rivals may attack while you're away.</p>`}`;
  }
  function versus(a, b, an, bn) {
    const side = (id, list, name) => `<div class="vside" id="${id}"><b>${name}</b><div class="vlead">${portrait(list[0])}</div><span class="vbar"><i></i></span><small></small><div class="preset-mons">${list.map((m) => portrait(m)).join("")}</div></div>`;
    return `<div class="versus">${side("va", a, an)}<em>VS</em>${side("vb", b, bn)}</div><p id="vlog" class="center" aria-live="polite"></p>`;
  }
  function paintSide(id, hp, lead) {
    const el = $(id);
    if (!el) return;
    el.querySelector(".vbar i").style.width = hp + "%";
    el.querySelector("small").textContent = Math.ceil(hp) + "%";
    const box = el.querySelector(".vlead");
    if (lead && box.dataset.m !== lead) { box.dataset.m = lead; box.innerHTML = portrait(lead); }
  }
  function playReplay(r) {
    const a = r.a.filter((m) => catalog.species[m]);
    const b = r.b.filter((m) => catalog.species[m]);
    if (!a.length || !b.length) return;
    openModal("Duel replay", versus(a, b, "You", esc(r.name)));
    paintSide("va", 100, a[0]); paintSide("vb", 100, b[0]);
    let i = 0;
    clearInterval(replayTimer);
    replayTimer = setInterval(() => {
      if (!$("vlog") || $("modal").classList.contains("hidden")) return clearInterval(replayTimer);
      const f = r.frames[i++];
      if (!f) { clearInterval(replayTimer); $("vlog").textContent = r.won ? "Victory!" : "Defeat."; return; }
      const [ha, hb, side, idx, big] = f;
      const mon = (side ? b : a)[idx % (side ? b : a).length];
      paintSide("va", ha, side ? null : mon); paintSide("vb", hb, side ? mon : null);
      const sp = catalog.species[mon];
      $("vlog").textContent = big ? `${sp.name} uses ${specialName({ species: mon, attribute: sp.attribute })}!` : `${sp.name} attacks.`;
      const hit = $((side ? "va" : "vb")).querySelector(".vlead");
      if (hit.animate && !state.settings.calm) hit.animate([{ transform: "translateX(8px)", opacity: 0.5 }, { transform: "none" }], { duration: 200 });
    }, 550);
  }

  function showInvite() {
    const v = alerts.invite;
    if (!v) return;
    openModal("Live duel!", `<p><b>${esc(v.name)}</b> wants to fight right now.</p><div class="row"><button type="button" class="primary" data-z="accept:${esc(v.id)}">Accept</button><button type="button" data-z="decline:${esc(v.id)}">Decline</button></div>`);
  }
  function openLive(v) {
    clearInterval(replayTimer);
    if (live) clearInterval(live.timer);
    setDrawer(false);
    live = { v, busy: false, queue: null };
    openModal("Live duel", `<div id="livebox"></div>`);
    live.timer = setInterval(() => liveSend(""), 1000);
    paintLive(true);
  }
  function paintLive(full) {
    const v = live.v;
    const box = $("livebox");
    if (!box) return;
    if (v.state === "wait") { box.innerHTML = `<p>Waiting for ${esc(v.foe.name)} to accept…</p><button type="button" data-z="lact:quit">Cancel</button>`; return; }
    if (v.state === "off") { box.innerHTML = `<p>The challenge expired or was declined.</p>`; stopLive(); return; }
    if (full || !$("va")) box.innerHTML = versus(v.me.team, v.foe.team, "You", who(v.foe)) + `<p class="center small" id="ltime"></p><span class="scan-bar"><i id="lcharge"></i></span>
      <div class="row lacts"><button type="button" class="primary" data-z="lact:hit">Attack</button><button type="button" data-z="lact:special" id="lsp">Special</button><button type="button" data-z="lact:guard" id="lgd">Guard</button><button type="button" data-z="lact:quit">Forfeit</button></div>`;
    const lead = (s) => s.team[Math.min(s.team.length - 1, Math.floor((1 - s.hp / 100) * s.team.length))];
    paintSide("va", v.me.hp, lead(v.me)); paintSide("vb", v.foe.hp, lead(v.foe));
    $("va").classList.toggle("guarding", v.me.guard); $("vb").classList.toggle("guarding", v.foe.guard);
    $("ltime").textContent = `${v.left}s · Guard blocks 70% for 3s. Save it for their Special.`;
    $("lcharge").style.width = v.me.charge + "%";
    $("lsp").disabled = v.me.charge < 100;
    $("lsp").textContent = v.me.charge < 100 ? `Special ${v.me.charge}%` : "Special!";
    $("lgd").disabled = v.me.guardIn > 0;
    $("lgd").textContent = v.me.guardIn > 0 ? `Guard ${v.me.guardIn}s` : "Guard";
    if (v.last) $("vlog").textContent = `${v.last.by === v.me.tag ? "You hit" : "Enemy hits"} for ${Number(v.last.dmg)}${v.last.big ? "!" : ""}`;
    if (v.state === "done") {
      stopLive();
      box.querySelector(".lacts").innerHTML = `<button type="button" class="primary" data-drawer="online">Back to Online</button>`;
      $("vlog").innerHTML = `<b class="${v.won ? "good" : "bad"}">${v.won ? "Victory!" : "Defeat."}</b>`;
      sfx(v.won ? "boss" : "lose");
      if (v.won) {
        if (state.duels.day !== today()) state.duels = { day: today(), n: 0 };
        if (state.duels.n < 3) { state.duels.n += 1; grant(0, 5, 1, "Live duel"); }
      }
    }
  }
  function stopLive() { if (live) clearInterval(live.timer); live = null; }
  async function liveSend(act) {
    const L = live;
    if (!L) return;
    if (!$("livebox") || $("modal").classList.contains("hidden")) { stopLive(); api("o/live", { id: L.v.id, act: "quit" }).catch(() => {}); return; }
    if (L.busy) { if (act) L.queue = act; return; }
    L.busy = true;
    try {
      const v = await api("o/live", { id: L.v.id, act });
      if (live !== L) return;
      L.v = v;
      if (act === "special") sfx("special"); else if (act === "hit") sfx("hit");
      paintLive(false);
    } catch (e) {
      L.errs = (L.errs || 0) + 1;
      if (L.errs > 4 && live === L) { stopLive(); if ($("livebox")) $("livebox").textContent = e.message; }
    }
    L.busy = false;
    if (L.queue && live === L) { const q = L.queue; L.queue = null; liveSend(q); }
  }

  function warHtml() {
    const w = hub.war;
    if (!w) return "";
    return `<h4 class="side-title">Territory war</h4><p class="muted small">Push sectors for your guild every 10 minutes. Each sector held gives every member its bonus. Control resets weekly.</p>
      <div class="war">${w.map.map((m) => {
        const mine = m.owner === w.guild;
        return `<div class="sector ${mine ? "mine" : ""}"><b>${ZONES[m.s].name}</b><span class="good small">${TERRITORY[m.s][0]}</span>
          <span class="small">${mine ? "⚑ Your guild" : esc(m.name)}</span>
          ${m.top.map((t) => `<div class="infl ${t.g === w.guild ? "me" : ""}"><i style="width:${(t.pts / m.top[0].pts) * 100}%"></i><span>${esc(t.name)}</span><em>${fmt(t.pts)}</em></div>`).join("")}
          ${m.top.some((t) => t.g === w.guild) ? "" : `<small class="muted">Your guild: ${fmt(m.mine)}</small>`}
          <button type="button" data-z="push:${Number(m.s)}" ${w.ready ? "" : "disabled"}>${w.ready ? (mine ? "Fortify" : "Attack") : "Regrouping"}</button></div>`;
      }).join("")}</div>`;
  }

  function cardHtml(r) {
    const c = r.card || {};
    const av = catalog.species[c.avatar] ? c.avatar : r.team && r.team[0] && r.team[0].species;
    const fr = FRAMES[c.frame] ? c.frame : 0;
    return `<div class="tcard f${fr}" style="--tc:${COLORS[c.color] || COLORS[0]}"><div class="tav">${av ? portrait(av) : ""}</div><div><h3>${who(r)}</h3><p class="ttitle">${TITLES[c.title] || TITLES[0]}</p><p class="small"><i>${MOTTOS[c.motto] || MOTTOS[0]}</i></p></div></div>`;
  }
  function islandHtml(r) {
    const isl = r.island || {};
    const b = isl.b || {};
    const show = (isl.show && isl.show.length ? isl.show : (r.team || []).map((m) => m.species)).filter((m) => catalog.species[m]).slice(0, 4);
    const list = BUILDINGS.filter((d) => b[d.id]);
    return `<div class="isle" id="isle">${decorItems(isl.decor)}${list.map((d) => {
      const i = BUILDINGS.indexOf(d);
      const [color, path] = BASE_ART[d.id];
      const size = 24 + Math.min(4, b[d.id]) * 4;
      return `<button type="button" class="ibld" style="left:${20 + (i % 5) * 15 + (i > 4 ? 7 : 0)}%;top:${i > 4 ? 54 : 36}%;color:${color}" data-z="look:${d.id}:${Number(b[d.id])}" aria-label="${d.name}"><svg viewBox="0 0 24 30" width="${size}" height="${size * 1.25}"><path d="${path}"/></svg></button>`;
    }).join("")}
      ${show.map((m, i) => `<button type="button" class="imon" style="left:${24 + i * 17}%;top:${72 + (i % 2) * 8}%;animation-delay:-${i * 1.7}s" data-z="pet:${m}" aria-label="${catalog.species[m].name}">${portrait(m)}</button>`).join("")}
      <span class="walker" id="walker">${portrait((livePartners()[0] || { species: show[0] }).species)}</span></div>
      <p class="small center" id="isletxt">${list.length || show.length ? "Tap around the island to explore." : "This island is still empty."}</p>`;
  }
  function openVisit(r) {
    hub.visit = r;
    openModal(r.self ? "Your island" : `${esc(r.name)}'s island`, `${cardHtml(r)}
      <ul class="checks near"><li><span>Best</span><span>${scoreText("best", r.best)}</span></li><li><span>Arena</span><span>${tierBadge(r.rating)} ${Number(r.rating)} · ${Number(r.wins) || 0} wins</span></li>
      <li><span>Discovered</span><span>${Number(r.found) || 0}</span></li><li><span>Generation</span><span>${Number(r.island.gen) || 1}</span></li>${r.guildName ? `<li><span>Guild</span><span>${esc(r.guildName)}</span></li>` : ""}</ul>
      <div class="row">${r.self ? "" : `<button type="button" class="primary" data-z="like:${esc(r.tag)}" ${r.liked ? "disabled" : ""}>♥ ${r.liked ? "Liked" : "Like"} · ${Number(r.likes) || 0}</button>${r.friend ? "" : `<button type="button" data-z="vadd:${esc(r.tag)}">Add friend</button>`}`}${r.self ? `<span>♥ ${Number(r.likes) || 0} likes</span>` : ""}</div>${islandHtml(r)}`);
    $("isle").onclick = (e) => {
      const box = $("isle").getBoundingClientRect();
      const w = $("walker");
      let x = ((e.clientX - box.left) / box.width) * 100;
      let y = ((e.clientY - box.top) / box.height) * 100;
      const t = e.target.closest("button");
      if (t) { x = parseFloat(t.style.left) + 6; y = parseFloat(t.style.top) + 12; }
      w.style.left = Math.max(8, Math.min(92, x)) + "%";
      w.style.top = Math.max(30, Math.min(90, y)) + "%";
    };
  }
  function showcase() {
    const picked = state.show.map((u) => owned().find((p) => p.uid === u)).filter(Boolean);
    return (picked.length ? picked : owned().slice().sort((a, b) => partnerPower(b) - partnerPower(a)).slice(0, 4)).map((p) => p.species);
  }
  function cardTab() {
    const h = hub.home;
    const c = hub.draft || (hub.draft = { frame: 0, title: 0, motto: 0, color: 0, avatar: "", ...(h.me.card || {}) });
    const keys = [0, 1, 2, ...((h.season && h.season.owned) || [])];
    const sel = (k, label, opts) => `<label class="fld">${label}<select data-card="${k}">${opts.map(([v, t]) => `<option value="${v}" ${String(c[k]) === String(v) ? "selected" : ""}>${t}</option>`).join("")}</select></label>`;
    const mons = [...new Set(owned().map((p) => p.species))].slice(0, 60);
    if (c.avatar && catalog.species[c.avatar] && !mons.includes(c.avatar)) mons.unshift(c.avatar);
    return `<div id="cardprev">${cardHtml({ ...h.me, card: c })}</div>
      <div class="card">${sel("title", "Title", keys.map((k) => [k, TITLES[k]]))}${sel("frame", "Frame", keys.map((k) => [k, FRAMES[k]]))}
      ${sel("motto", "Motto", MOTTOS.map((m, i) => [i, m]))}${sel("color", "Color", ["Jade", "Ocean", "Violet", "Crimson", "Amber", "Slate"].map((m, i) => [i, m]))}
      ${sel("avatar", "Avatar", [["", "Party lead"], ...mons.map((m) => [m, catalog.species[m].name])])}
      <p class="muted small">More frames and titles come from ranked seasons.</p><button type="button" class="primary" data-z="savecard">Save card</button></div>
      <div class="card"><h3>Island showcase</h3><p class="muted small">Pick up to 4 Digimon to roam your island when others visit.</p>
      <div class="pickmon">${owned().slice(0, 40).map((p) => `<button type="button" class="${state.show.includes(p.uid) ? "active" : ""}" title="${partnerName(p)}" aria-label="${partnerName(p)}" data-z="show:${p.uid}">${portrait(p.species)}</button>`).join("")}</div>
      <button type="button" data-z="visit:${esc(h.me.tag)}">View my island</button></div>`;
  }
  function onCardInput(e) {
    const k = e.target.dataset && e.target.dataset.card;
    if (!k || !hub.draft) return;
    hub.draft[k] = k === "avatar" ? e.target.value : Number(e.target.value);
    $("cardprev").innerHTML = cardHtml({ ...hub.home.me, card: hub.draft });
  }

  async function rankedDuel(r, revenge) {
    if (!r || state.egg || rankedDuel.busy) return;
    rankedDuel.busy = true;
    try {
      await hubSync();
      const t = await api("o/duel/start", { tag: r.tag, revenge: revenge || 0 });
      social.rivals = [{ ...r, team: t.team, ticket: t.id, revenge }];
      startDuel(0);
    } catch (e) { toast(e.message); }
    rankedDuel.busy = false;
  }

  function extraAction3(cmd) {
    const [a, b, c] = cmd.split(":");
    const mon = () => owned().find((x) => x.uid === b);
    const go = (fn) => socialDo(async () => { await fn(); await hubLoad(); });
    const run = state.delve.run;
    const safe = (fn) => fn().catch((e) => toast(e.message));
    switch (a) {
      case "sheet": return openSheet(b);
      case "nick": { const p = mon(); if (p) { p.nick = cleanNick($("nick").value); saveNow(); render(); openSheet(b); toast(p.nick ? `Renamed to ${p.nick}.` : "Nickname cleared."); } return; }
      case "skill": { const p = mon(); if (p && skillReady(p) && SKILLS[(p.skills || []).length].opts.some((o) => o[0] === c)) { p.skills = [...(p.skills || []), c]; sfx("buy"); saveNow(); render(); openSheet(b); } return; }
      case "respec": { const p = mon(); if (p) { p.skills = []; saveNow(); render(); openSheet(b); } return; }
      case "lb": { const p = mon(); if (!p || !proto("awaken") || (p.lb || 0) >= 10) return; if (state.data < lbCost(p)) return toast("Not enough Data."); state.data -= lbCost(p); p.lb = (p.lb || 0) + 1; sfx("boss"); saveNow(); render(); return openSheet(b); }
      case "quest": return playQuest(b);
      case "ally": return recruitAlly(b);
      case "delve": if (daily && daily.delve) { setDrawer(false); return; } return openDelve();
      case "relic": if (run && run.offer && run.offer.includes(b)) { run.relics.push(b); run.offer = null; run.note = "Choose your path."; sfx("buy"); saveNow(); openDelve(); } return;
      case "door": return enterDoor(Number(b));
      case "abandon": return endDelve(false);
      case "root": return askRoot();
      case "rootgo": return doRoot();
      case "proto": { const d = PROTOCOLS.find((x) => x.id === b); if (d && proto(b) < d.max && state.root.pts >= protoCost(d)) { state.root.pts -= protoCost(d); state.root.up[b] = proto(b) + 1; sfx("buy"); saveNow(); render(); } return; }
      case "season": return go(async () => { const r = await api("o/season/claim", {}); hub.draft = null; grant(3 + r.tier * 3, 30, 1 + Math.floor(r.tier / 2), `${TIER_NAMES[r.tier]} season reward`); });
      case "replay": return safe(async () => playReplay(await api("o/replay?n=" + Number(b))));
      case "revenge": return safe(async () => rankedDuel(await api("o/lookup?tag=" + b), Number(c)));
      case "live": return safe(async () => { await hubSync(); openLive(await api("o/live/new", { tag: b })); });
      case "invite": return showInvite();
      case "accept": alerts.invite = null; return safe(async () => openLive(await api("o/live", { id: b, act: "accept" })));
      case "decline": alerts.invite = null; closeModal(); return safe(() => api("o/live", { id: b, act: "quit" }));
      case "lact": return liveSend(b);
      case "borrow": if (state.helper) return toast("You already have a helper with you."); return go(async () => { const r = await api("o/borrow", { tag: b }); if (validMon(r.mon)) { state.helper = { ...packMon(unpackMon(r.mon)), by: esc(r.by), left: 3 }; saveNow(); toast(`${catalog.species[r.mon.species].name} will join your next 3 boss fights.`); } });
      case "push": return go(async () => { const r = await api("o/war/push", { s: Number(b) }); sfx("boom"); grant(0, 3, 0, `+${r.pts} influence`); });
      case "visit": return safe(async () => { if (hub.home && b === hub.home.me.tag) await hubSync(); openVisit(await api("o/visit?tag=" + b)); });
      case "like": return safe(async () => { await api("o/like", { tag: b }); sfx("rare"); openVisit({ ...hub.visit, liked: true, likes: hub.visit.likes + 1 }); });
      case "vadd": return safe(async () => { await api("o/friend", { tag: b }); toast("Friend added."); openVisit({ ...hub.visit, friend: true }); go(async () => {}); });
      case "look": { const d = BUILDINGS.find((x) => x.id === b); if (d) $("isletxt").textContent = `${d.name} · level ${Number(c)}`; return; }
      case "pet": if (catalog.species[b]) { $("isletxt").textContent = `${catalog.species[b].name} ${pick(["waves hello!", "does a happy spin.", "strikes a pose.", "seems proud of this island."])}`; sfx("click"); } return;
      case "savecard": return go(async () => { await api("o/card", hub.draft); hub.draft = null; toast("Tamer card saved."); });
      case "show": state.show = state.show.includes(b) ? state.show.filter((u) => u !== b) : [...state.show.filter((u) => owned().some((p) => p.uid === u)), b].slice(-4); saveNow(); return renderSide();
      default: return undefined;
    }
  }

  // ---- Fourth expansion ----
  const NEWS = 5;
  const PHASE2 = { devimon: ["myotismon", "regen"], dragomon: ["leviamon", "shield"], machinedramon: ["chaosdramon", "enrage"], piedmon: [null, "regen"], venommyotismon: [null, "shield"], apocalymon: [null, "enrage"] };
  const ULTS = { Vaccine: "Judgment of Dawn", Virus: "Cataclysm Protocol", Data: "Infinite Overwrite", Free: "Primal Genesis" };
  const CAL = [[0, 10, 0], [0, 15, 1], [1, 10, 0], [0, 20, 1], [1, 15, 1], [0, 30, 2], [4, 45, 2]];
  const MISSIONS = [["wins", "Win 60 battles", 60], ["bosses", "Defeat 3 bosses", 3], ["specials", "Use Special 15 times", 15], ["taps", "Attack 150 times", 150], ["counters", "Counter 2 boss attacks", 2], ["ults", "Unleash 2 team ultimates", 2], ["care", "Care for partners 3 times", 3], ["recruits", "Convert a Digimon", 1], ["trains", "Train 10 times", 10]];
  const RESEARCH = [
    { id: "atk", name: "Combat Theory", info: "+5% power", max: 10 },
    { id: "eco", name: "Data Compression", info: "+15% Data", max: 10 },
    { id: "code", name: "Compiler Design", info: "+15% Code", max: 10 },
    { id: "off", name: "Night Shift", info: "+10% offline income", max: 5 },
    { id: "ult", name: "Resonance", info: "+15% ultimate charge", max: 5 },
    { id: "care", name: "Nutrition", info: "Moods last 50% longer", max: 4 },
    { id: "scan", name: "Spectroscopy", info: "+25% scan data", max: 4 },
    { id: "forge", name: "Metallurgy", info: "Crafted chips are 10% stronger", max: 5 },
  ];
  const MOODS = { fed: ["🍖", "Well fed", "+25% power"], happy: ["♪", "Happy", "+40% Data"], focused: ["◎", "Focused", "+60% Sync and trust"] };
  const CARE = { feed: ["Feed", "fed", 60], play: ["Play", "happy", 0], drill: ["Drill", "focused", 30] };
  // [id, name, icon, start m/d, end m/d, boss, decor, token, color]
  const FESTS = [
    ["newyear", "New Year Spark", "🎆", [1, 1], [1, 14], "kingetemon", "crystal", "Sparks", "#ffd36b"],
    ["heart", "Heartlink Festival", "♥", [2, 7], [2, 21], "marineangemon", "flower", "Hearts", "#ff8fc0"],
    ["bloom", "Spring Bloom", "✿", [3, 20], [4, 20], "bloomlordmon", "blossom", "Petals", "#ffb7d5"],
    ["summer", "Midsummer Blaze", "☀", [6, 20], [7, 20], "marsmon", "torch", "Embers", "#ff9a4a"],
    ["odaiba", "Odaiba Memorial", "◆", [8, 1], [8, 14], "diaboromon", "statue", "Crests of Light", "#7fd4ff"],
    ["spooky", "Haunted Network", "🎃", [10, 15], [11, 5], "pumpkinmon", "pumpkin", "Candy", "#ff8a2a"],
    ["frost", "Frostfall", "❄", [12, 10], [12, 31], "frigimon", "snowman", "Snowflakes", "#bfe8ff"],
  ];
  const DECOR = { tree: ["🌳", "Tree", 2], pine: ["🌲", "Pine", 2], flower: ["🌷", "Flowers", 1], lamp: ["🏮", "Lantern", 2], bench: ["🪑", "Seat", 1], fountain: ["⛲", "Fountain", 5], path: ["🟫", "Path", 0.5], statue: ["🗿", "Statue", 6], tent: ["⛺", "Tent", 3], pond: ["🪷", "Lily pond", 3], flag: ["🚩", "Flag", 1], crystal: ["💎", "Crystal", 0], snowman: ["⛄", "Snowman", 0], pumpkin: ["🎃", "Pumpkin", 0], blossom: ["🌸", "Blossom", 0], torch: ["🔥", "Brazier", 0] };
  const GROUPS = {
    events: [["today", "Today"], ["battle", "Battles"], ["arc", "Worlds"], ["games", "Games"], ["story", "Stories"], ["away", "Away"]],
    build: [["base", "Buildings"], ["lab", "Research"], ["forge", "Forge"], ["decor", "Decorate"], ["auto", "Automation"]],
    records: [["stats", "Stats"], ["speed", "Speedrun"], ["story", "Story"], ["ach", "Achievements"], ["sets", "Sets"]],
    prestige: [["reset", "Reset"], ["shop", "Shop"], ["chal", "Challenges"]],
  };
  const sub = { events: "today", build: "base", records: "stats", prestige: "reset" };
  let hold = null;
  let coop = null;
  let decorPick = "tree";
  let forgePick = [];

  function initExtras4() {
    const o = obj(state.x4);
    state.x4 = {
      cal: obj(o.cal), mis: obj(o.mis), lab: obj(o.lab), job: o.job && RESEARCH.some((r) => r.id === o.job.id) ? o.job : null,
      fest: obj(o.fest), decor: (Array.isArray(o.decor) ? o.decor : []).filter((d) => Array.isArray(d) && DECOR[d[0]]).slice(0, 30),
      unlocked: obj(o.unlocked), bounty: obj(o.bounty), hist: (Array.isArray(o.hist) ? o.hist : []).filter(Array.isArray).slice(-120),
      ult: Math.max(0, Math.min(1, Number(o.ult) || 0)), news: Number(o.news) || 0, marks: (Array.isArray(o.marks) ? o.marks : []).slice(-30),
    };
    if (!state.started && !state.stats.wins) state.x4.news = NEWS;
    if (state.settings.hold === undefined) state.settings.hold = true;
    if (state.settings.autoUlt === undefined) state.settings.autoUlt = true;
  }
  const X = () => state.x4 || { lab: {}, cal: {}, mis: {}, fest: {}, decor: [], unlocked: {}, bounty: {}, hist: [], marks: [], ult: 0 };
  const lab = (id) => X().lab[id] || 0;
  const dayNo = () => { const d = new Date(); return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000); };
  const seeded = (n) => { let s = n * 2654435761 % 4294967296; return () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296); };

  // ---- Hold to attack ----
  function stopHold() {
    if (!hold) return;
    clearTimeout(hold.t);
    clearInterval(hold.i);
    if (hold.fired) stopHold.until = Date.now() + 350;
    hold = null;
    document.body.classList.remove("holding");
  }
  function bindHold() {
    document.body.addEventListener("pointerdown", (e) => {
      stopHold.until = 0;
      if (!state.settings.hold || e.button > 0 || state.egg) return;
      const t = e.target.closest('[data-act="click"], [data-partner], #foe');
      if (!t || (e.target.closest("button") && !e.target.closest('[data-act="click"]'))) return;
      stopHold();
      hold = { fired: false };
      hold.t = setTimeout(() => {
        if (!hold) return;
        hold.fired = true;
        document.body.classList.add("holding");
        clickPartner();
        hold.i = setInterval(() => { if (state.settings.paused || scene || !$("modal").classList.contains("hidden")) return stopHold(); clickPartner(); }, 160);
      }, 300);
    });
    ["pointerup", "pointercancel", "blur"].forEach((k) => window.addEventListener(k, stopHold));
    document.body.addEventListener("contextmenu", (e) => { if (e.target.closest('[data-act="click"], [data-partner], #foe')) e.preventDefault(); });
  }

  // ---- Counters, ultimates, phases ----
  const bigFight = (f) => f && f.boss && !f.duel;
  function combat4(f, dt) {
    if (!f.duel) X().ult = Math.min(1, X().ult + (dt / 75) * (1 + lab("ult") * 0.15));
    if (bigFight(f)) {
      f.clock4 = (f.clock4 || 0) + dt;
      if (f.warn > 0) {
        f.warn -= dt;
        if (f.warn <= 0) {
          f.warn = 0;
          f.nextWarn = f.clock4 + 9;
          if (foeSprite) foeSprite.play("special");
          floatGain("Crushing blow!", "call");
          sfx("boom");
          standing().forEach((p) => { vitals[p.uid] = Math.max(1, hpOf(p) - maxHp(p) * 0.12); });
        }
      } else if (f.clock4 >= (f.nextWarn || 5) && f.limit - f.time > 3) {
        f.warn = 2.2;
        sfx("glitch");
      }
    }
    if (f.p2 && !f.shifted && f.hp < f.max / 2) shiftPhase(f);
    if (X().ult >= 1 && state.settings.autoUlt && bigFight(f) && f.time > 2) useUlt();
  }
  function counter() {
    const f = fight;
    if (!f || f.dead || !(f.warn > 0)) return;
    const perfect = f.warn < 1.1;
    f.warn = 0;
    f.nextWarn = f.clock4 + 8;
    f.stun = Math.max(f.stun || 0, perfect ? 2.5 : 1.5);
    bump("counters");
    sfx("crit");
    if (sprites[0]) sprites[0].play("attack");
    floatGain(perfect ? "PERFECT COUNTER!" : "Counter!", "call special");
    hitFoe(f.dps * (perfect ? 4 : 2.5), "special");
    refreshCombatUi();
  }
  function shiftPhase(f) {
    f.shifted = true;
    const [form, mech] = f.p2;
    f.mech = MECHS.find((m) => m.id === mech && (!f.mech || m.id !== f.mech.id)) || MECHS.find((m) => !f.mech || m.id !== f.mech.id);
    f.phase = 0; f.shield = 0; f.shieldMax = 0; f.broken = 0;
    f.limit += 6;
    f.time = Math.max(0, f.time);
    $("foe").classList.add("phase2");
    if (window.DigiFx) { DigiFx.flash("#ff3060"); DigiFx.shake(10); }
    sfx("boom");
    const name = catalog.species[form || f.id].name;
    floatGain(form ? `Phase 2: ${name}!` : `Phase 2: ${name} awakens!`, "call special");
    $("foe-name").textContent = `Phase 2 · ${name}`;
    if (form && window.DigimonAnimations) {
      markGuide(form);
      const adv = advantage(livePartners()[0].attribute, catalog.species[form].attribute);
      $("foe-attr").className = adv > 1 ? "good" : adv < 1 ? "bad" : "";
      $("foe-attr").textContent = catalog.species[form].attribute + (adv > 1 ? " · Weak to you" : adv < 1 ? " · Resists you" : "");
      const token = ++foeToken;
      if (foeSprite) foeSprite.destroy();
      foeSprite = null;
      $("foe-sprite").innerHTML = "";
      DigimonAnimations.create($("foe-sprite"), form, { loop: "battle_idle", facing: "left" }).then((s) => { if (token !== foeToken) s.destroy(); else foeSprite = s; }).catch(() => {});
    }
  }
  function setup4(f) {
    $("foe").classList.remove("phase2");
    if (f.boss && !f.daily && isFinal(state.run.depth)) {
      const p = PHASE2[f.id];
      if (p) f.p2 = [p[0] && catalog.species[p[0]] ? p[0] : null, p[1]];
    }
    if (f.mode === "fest" || (f.mode === "arc" && f.boss && daily.fin)) f.p2 = [null, "enrage"];
  }
  function useUlt() {
    const f = fight;
    if (!f || f.dead || f.duel || evolving) return;
    if (X().ult < 1) return toast("The team ultimate is still charging.");
    X().ult = 0;
    bump("ults");
    const team = livePartners();
    const name = ULTS[team[0].attribute] || ULTS.Free;
    sprites.forEach((s) => s.play("special"));
    sfx("boom");
    if (!state.settings.calm) {
      const el = document.createElement("div");
      el.className = "ult-cut " + team[0].attribute;
      el.innerHTML = `<div>${team.map((p, i) => `<span style="animation-delay:${i * 0.07}s">${portrait(p.species)}</span>`).join("")}</div><b>${name}</b>`;
      document.body.appendChild(el);
      setTimeout(() => el.remove(), 1600);
    }
    healTeam(0.25);
    const strike = () => {
      const g = fight;
      if (!g || g.dead || g.duel) { X().ult = 1; return; }
      g.shield = 0;
      if (window.DigiFx) { DigiFx.flash("#c080ff"); DigiFx.shake(12); }
      hitFoe(g.dps * damageMult() * 10, "special");
      refreshCombatUi();
    };
    if (state.settings.calm) strike(); else setTimeout(strike, 700);
  }
  function ui4(f) {
    const u = $("ult-btn");
    const c = $("counter-btn");
    if (!u || !c) return;
    const pct = Math.floor(X().ult * 100);
    u.classList.toggle("hidden", !!f.duel);
    u.classList.toggle("ready", pct >= 100);
    setText(u, pct >= 100 ? "✦ ULTIMATE" : `✦ ${pct}%`);
    if (u.dataset.c !== String(pct)) { u.dataset.c = pct; u.style.setProperty("--u", pct + "%"); }
    const warn = f.warn > 0 && !f.dead;
    c.classList.toggle("hidden", !warn);
    if (warn) { c.classList.toggle("perfect", f.warn < 1.1); setText(c, f.warn < 1.1 ? "NOW! Counter" : "⚠ Counter!"); }
    $("foe").classList.toggle("warning", warn);
  }

  // ---- Calendar and missions ----
  const calReady = () => X().cal.last !== dayNo();
  const calStreak = () => { const c = X().cal; return c.last >= dayNo() - 1 ? c.streak || 0 : 0; };
  const prizeText = ([cr, m, ch]) => [cr ? `${cr} Crest${cr > 1 ? "s" : ""}` : "", `${m} min Data`, ch ? `${ch} chip${ch > 1 ? "s" : ""}` : ""].filter(Boolean).join("<br>");
  function claimCal() {
    if (!calReady()) return;
    const n = calStreak();
    X().cal = { last: dayNo(), streak: n + 1 };
    grant(...CAL[n % 7], `Day ${(n % 7) + 1}`);
    renderSide();
  }
  function missions() {
    const x = X();
    if (x.mis.day !== dayNo() || !Array.isArray(x.mis.list)) {
      const r = seeded(dayNo());
      const pool = MISSIONS.map((m) => [r(), m]).sort((a, b) => a[0] - b[0]).slice(0, 3);
      x.mis = { day: dayNo(), list: pool.map(([, m]) => ({ k: m[0], base: stat(m[0]), got: false })), bonus: false };
    }
    return x.mis;
  }
  const misDef = (m) => MISSIONS.find((d) => d[0] === m.k) || MISSIONS[0];
  const misHave = (m) => Math.max(0, Math.min(misDef(m)[2], stat(m.k) - m.base));
  const misReady = () => missions().list.some((m) => !m.got && misHave(m) >= misDef(m)[2]);
  function claimMis(i) {
    const ms = missions();
    const m = ms.list[i];
    if (!m || m.got || misHave(m) < misDef(m)[2]) return;
    m.got = true;
    addTokens(10);
    grant(0, 10, 1, "Mission complete");
    if (ms.list.every((q) => q.got) && !ms.bonus) { ms.bonus = true; grant(2, 15, 0, "All missions done"); }
    renderSide();
  }
  function todayHtml() {
    const streak = calStreak();
    const ready = calReady();
    const at = ready ? streak % 7 : (streak - 1) % 7;
    const ms = missions();
    return `<div class="card"><div class="row spread"><h3>Login calendar</h3><span class="small">🔥 ${streak} day streak</span></div>
      <div class="cal">${CAL.map((c, i) => `<div class="${i < at || (i === at && !ready) ? "got" : i === at ? "now" : ""}"><b>${i + 1}</b><span>${prizeText(c)}</span></div>`).join("")}</div>
      <button type="button" class="${ready ? "primary" : ""}" data-w="cal" ${ready ? "" : "disabled"}>${ready ? `Claim day ${at + 1}` : "Come back tomorrow"}</button></div>
      <div class="card"><h3>Daily missions</h3>${ms.list.map((m, i) => {
        const [, label, need] = misDef(m);
        const v = misHave(m);
        return `<div class="mis"><div class="row spread"><span class="small">${label}</span><span class="muted small">${v}/${need}</span></div>${bar(v / need)}
          ${m.got ? `<span class="good small">✓ Claimed</span>` : v >= need ? `<button type="button" class="primary" data-w="mis:${i}">Claim</button>` : ""}</div>`;
      }).join("")}<p class="muted small">${ms.bonus ? "All done for today!" : "Finish all three for +2 Crests."}</p></div>${festHtml()}`;
  }

  // ---- Seasonal events ----
  function fest() {
    const d = new Date();
    const md = (d.getMonth() + 1) * 100 + d.getDate();
    const f = FESTS.find((e) => md >= e[3][0] * 100 + e[3][1] && md <= e[4][0] * 100 + e[4][1]);
    if (!f) return null;
    const key = f[0] + d.getFullYear();
    if (X().fest.key !== key) X().fest = { key, tok: 0, tries: 0, day: 0, bought: {} };
    const s = X().fest;
    s.bought = obj(s.bought);
    if (s.day !== dayNo()) { s.day = dayNo(); s.tries = 0; }
    return { id: f[0], name: f[1], icon: f[2], end: f[4], boss: catalog.species[f[5]] ? f[5] : "etemon", decor: f[6], token: f[7], color: f[8], s };
  }
  function addTokens(n) { const f = fest(); if (f) f.s.tok += n; }
  const FEST_SHOP = [["decor", 40, 1], ["chip", 30, 5], ["crest", 50, 3], ["mon", 150, 1]];
  function festHtml() {
    const f = fest();
    if (!f) {
      const d = new Date();
      const md = (d.getMonth() + 1) * 100 + d.getDate();
      const n = FESTS.find((e) => e[3][0] * 100 + e[3][1] > md) || FESTS[0];
      return `<div class="card"><h3>${n[2]} Next event: ${n[1]}</h3><p class="muted small">Starts ${new Date(2000, n[3][0] - 1, n[3][1]).toLocaleDateString(undefined, { month: "long", day: "numeric" })}.</p></div>`;
    }
    const label = { decor: `${DECOR[f.decor][0]} ${DECOR[f.decor][1]} decoration`, chip: "Epic or better chip", crest: "2 Crests", mon: `${catalog.species[f.boss].name} (+40%)` };
    return `<div class="card fest" style="--fc:${f.color}"><h3>${f.icon} ${f.name}</h3><div class="mon-head">${portrait(f.boss)}<p class="small">Limited event until ${f.end[0]}/${f.end[1]}. Earn ${f.token} from battles, missions, and the event boss.<br><b>${f.s.tok} ${f.token}</b></p></div>
      <button type="button" class="primary" data-w="fest" ${state.egg || f.s.tries >= 3 ? "disabled" : ""}>Challenge ${catalog.species[f.boss].name} (${3 - f.s.tries} left)</button>
      ${FEST_SHOP.map(([k, cost, max]) => { const left = max - (f.s.bought[k] || 0); return `<div class="row spread"><span class="small">${label[k]} <span class="muted">×${left}</span></span><button type="button" data-w="fbuy:${k}" ${left > 0 && f.s.tok >= cost ? "" : "disabled"}>${left > 0 ? `${f.icon} ${cost}` : "Sold out"}</button></div>`; }).join("")}</div>`;
  }
  function festBuy(k) {
    const f = fest();
    const it = FEST_SHOP.find((i) => i[0] === k);
    if (!f || !it || f.s.tok < it[1] || (f.s.bought[k] || 0) >= it[2]) return;
    f.s.tok -= it[1];
    f.s.bought[k] = (f.s.bought[k] || 0) + 1;
    if (k === "decor") { X().unlocked[f.decor] = true; toast("Decoration unlocked in Build → Decorate."); }
    if (k === "chip") { const c = makeChip(Math.random() < 0.25 ? 3 : 2, pick(Object.keys(CHIP_STATS))); state.chips.push(c); toast(`${CHIP_TIERS[c.tier][0]} chip received.`); }
    if (k === "crest") { state.crests += 2; toast("+2 Crests"); }
    sfx("buy");
    saveNow();
    if (k === "mon" && !state.egg) return recruit(makePartner(f.boss, { talent: 40, sync: 40 }));
    if (k === "mon") stash(makePartner(f.boss, { talent: 40, sync: 40 }));
    render();
  }
  function festSky() {
    const f = fest();
    let el = $("fest-sky");
    const key = f ? f.id : "";
    if (!el) { el = document.createElement("div"); el.id = "fest-sky"; el.setAttribute("aria-hidden", "true"); document.body.appendChild(el); }
    if (el.dataset.k === key) return;
    el.dataset.k = key;
    el.style.color = f ? f.color : "";
    el.innerHTML = f ? Array.from({ length: 14 }, (_, i) => `<i style="left:${(i * 37) % 100}%;animation-delay:-${i * 1.3}s;animation-duration:${10 + (i % 5) * 2}s">${{ newyear: "✦", spooky: "✧", odaiba: "◆" }[f.id] || f.icon}</i>`).join("") : "";
  }

  // ---- Bounties and one-off fights ----
  function bounties() {
    const x = X();
    if (x.bounty.day !== dayNo() || !Array.isArray(x.bounty.list)) {
      const r = seeded(dayNo() + 77);
      const d = Math.max(0, Math.min(state.run.best, 40));
      const stage = foeStage(d);
      const up = LINE[Math.min(5, LINE.indexOf(stage) + 1)];
      x.bounty = { day: dayNo(), list: [0, 1, 2].map((i) => { const pool = catalog.byStage[i === 2 ? up : stage]; return { id: pool[Math.floor(r() * pool.length)].id, lv: i, done: false }; }) };
    }
    x.bounty.list = x.bounty.list.filter((b) => catalog.species[b.id]);
    return x.bounty.list;
  }
  function bountyHtml() {
    return `<h4 class="side-title">Bounty board</h4>${bounties().map((b, i) => `<div class="card bounty"><div class="mon-head">${portrait(b.id)}<p><small>WANTED</small><br><b>${catalog.species[b.id].name}</b> ${"★".repeat(b.lv + 1)}<br><span class="muted small">+${(b.lv + 1) * 15}% scan · ${b.lv ? `${b.lv} Crest${b.lv > 1 ? "s" : ""} · ` : ""}${b.lv + 1 > 1 ? "2 chips" : "1 chip"}</span></p></div>
      <button type="button" data-w="bounty:${i}" ${b.done || state.egg ? "disabled" : ""}>${b.done ? "Claimed" : "Hunt"}</button></div>`).join("")}`;
  }
  function startMode(mode, id, secs, extra) {
    if (state.egg) return;
    leaveModes();
    state.hunt = null;
    daily = { mode, id, secs, wave: 3, rule: { name: mode === "fest" ? fest().name : "Bounty hunt" }, power: Math.max(1, teamPower()), ...extra };
    closeModal();
    setDrawer(false);
    spawnFoe();
  }
  function modeFoe() {
    if (daily.mode === "arc") return arcFight();
    return { id: daily.id, boss: true, daily: true, mode: daily.mode, mech: pick(MECHS), hp: daily.power * daily.secs, limit: bossTime() + 5, gained: 0, par: daily.power * 0.9 };
  }
  function modeEnd(won) {
    const d = daily;
    daily = null;
    vitals = {};
    if (!won && d.mode === "arc") { toast("Your team was pushed back. Grow stronger in the Rift and try again."); return; }
    if (!won) { toast(d.mode === "fest" ? "The event boss held on. Try again!" : "Your target escaped. The bounty is still open."); return; }
    if (d.mode === "fest") {
      const f = fest();
      if (f) { f.s.tries += 1; f.s.tok += 40; }
      addScan(d.id, 10);
      grant(1, 10, 1, f ? `+40 ${f.token}` : "Event boss");
    } else {
      const b = bounties()[d.i];
      if (b && b.id === d.id && !b.done) {
        b.done = true;
        bump("bounties");
        addScan(d.id, (b.lv + 1) * 15);
        addTokens(10);
        grant(b.lv, 8 + b.lv * 5, b.lv ? 2 : 1, "Bounty claimed");
      }
    }
    saveNow();
  }

  // ---- Research ----
  const labCost = (r) => Math.round(300 * Math.pow(2.6, lab(r.id)));
  const labMins = (r) => Math.round(3 * Math.pow(1.9, lab(r.id)));
  function checkLab() {
    const j = X().job;
    if (!j || Date.now() < j.end) return;
    X().lab[j.id] = lab(j.id) + 1;
    X().job = null;
    const r = RESEARCH.find((q) => q.id === j.id);
    const msg = `Research complete: ${r.name} ${lab(j.id)}.`;
    if (state.settings.notify) notify(msg); else toast(msg);
    saveNow();
    if (activeTab === "build" && sub.build === "lab") renderSide();
  }
  function labHtml() {
    const j = X().job;
    const cur = j && RESEARCH.find((r) => r.id === j.id);
    return `<p class="muted small">Research runs in real time, even while you're away, and survives every reset.</p>
      ${cur ? `<div class="card"><h3>Researching ${cur.name}</h3>${bar(1 - (j.end - Date.now()) / (j.len || 1))}<p class="small">${minsLeft(j.end)} left</p></div>` : ""}
      ${RESEARCH.map((r) => `<div class="card"><h3>${r.name} · ${lab(r.id)}/${r.max}</h3><p class="muted small">${r.info} per level.</p>
        ${lab(r.id) >= r.max ? `<p class="muted">Complete</p>` : `<button type="button" data-w="lab:${r.id}" ${j ? "disabled" : ""}>${fmt(labCost(r))} Code · ${labMins(r) < 90 ? labMins(r) + "m" : (labMins(r) / 60).toFixed(1) + "h"}</button>`}</div>`).join("")}`;
  }

  // ---- Forge ----
  const spare = () => { const used = new Set(owned().map((p) => p.chip)); return state.chips.filter((c) => !used.has(c.id)); };
  const rerollCost = (c) => 100 * (c.tier + 1) * (c.tier + 1);
  function makeChip(tier, k) {
    const boost = (k === "crit" || k === "charge" ? 1 : 1 + Math.min(30, bestDepth()) / 30) * (1 + lab("forge") * 0.1);
    return { id: uid(), stat: k, tier, val: Math.max(1, Math.round(CHIP_BASE[k] * CHIP_TIERS[tier][1] * boost * (0.9 + Math.random() * 0.3))) };
  }
  function forgeHtml() {
    const list = spare().sort((a, b) => chipScore(b) - chipScore(a));
    forgePick = forgePick.filter((id) => list.some((c) => c.id === id));
    const sel = forgePick.map((id) => list.find((c) => c.id === id));
    const can = sel.length === 3 && sel[0].tier < 3;
    return `<div class="card"><h3>Chip forge</h3><p class="muted small">Fuse three spare chips of the same tier into one of the next tier. It keeps the first chip's stat. Equipped chips are hidden.</p>
      <div class="row"><button type="button" class="primary" data-w="fuse" ${can ? "" : "disabled"}>Fuse ${sel.length}/3</button>
      <button type="button" data-w="reroll" ${sel.length === 1 ? "" : "disabled"}>Reroll${sel.length === 1 ? ` · ${rerollCost(sel[0])} Code` : ""}</button>
      <button type="button" data-w="fuseall">Fuse all</button></div></div>
      <div class="forge">${list.map((c) => `<button type="button" class="${forgePick.includes(c.id) ? "on" : ""}" data-w="fpick:${c.id}">${chipName(c)}</button>`).join("") || `<p class="muted small">No spare chips.</p>`}</div>`;
  }
  function fuseChips(three) {
    const c = makeChip(three[0].tier + 1, three[0].stat);
    state.chips = state.chips.filter((x) => !three.includes(x));
    state.chips.push(c);
    return c;
  }

  // ---- Care ----
  const mood = (p) => (p.mood && MOODS[p.mood.k] && p.mood.until > Date.now() ? p.mood.k : "");
  const moodMult = (p, k, v) => (mood(p) === k ? v : 1);
  const careCost = (k) => (CARE[k][2] ? Math.max(10, Math.round(codeRate() * CARE[k][2])) : 0);
  function careHtml(p) {
    const m = mood(p);
    const wait = (p.careAt || 0) > Date.now();
    return `<h4 class="side-title">Care</h4><p class="small">${m ? `<b class="good">${MOODS[m][0]} ${MOODS[m][1]}</b> · ${MOODS[m][2]} · ${minsLeft(p.mood.until)} left` : `<span class="muted">Feeling calm.</span>`}</p>
      <div class="row">${Object.entries(CARE).map(([k, [n, mk]]) => `<button type="button" data-w="care:${p.uid}:${k}" title="${MOODS[mk][2]}" ${wait ? "disabled" : ""}>${MOODS[mk][0]} ${n}${careCost(k) ? ` · ${fmt(careCost(k))} Code` : ""}</button>`).join("")}</div>
      <p class="muted small">${wait ? `Ready again in ${minsLeft(p.careAt)}. ` : ""}Feed: +25% power. Play: +40% Data. Drill: +60% Sync and trust. Each adds 15 trust.</p>`;
  }
  function care(p, k) {
    if (!p || !CARE[k] || (p.careAt || 0) > Date.now()) return;
    const cost = careCost(k);
    if (state.code < cost) return toast(`You need ${fmt(cost)} Code.`);
    state.code -= cost;
    p.mood = { k: CARE[k][1], until: Date.now() + 20 * 60000 * (1 + lab("care") * 0.5) };
    p.careAt = Date.now() + 10 * 60000;
    p.xp = (p.xp || 0) + 15;
    bump("care");
    sfx("heal");
    const s = sprites[livePartners().indexOf(p)];
    if (s) s.play("happy");
    toast(`${partnerName(p)} ${{ feed: "gobbles it up!", play: "had a great time!", drill: "is fired up!" }[k]}`);
    saveNow();
    render();
    openSheet(p.uid);
  }

  // ---- Decor ----
  const decorCost = (k) => (DECOR[k][2] ? Math.max(20, Math.round(Math.max(1, codeRate()) * 60 * DECOR[k][2])) : 0);
  const decorOk = (k) => DECOR[k][2] > 0 || X().unlocked[k];
  const decorItems = (list, edit) => (list || []).filter((d) => DECOR[d[0]]).map(([k, x, y], i) => (edit ? `<button type="button" class="deco" style="left:${x}%;top:${y}%" data-w="undeco:${i}" aria-label="Remove ${DECOR[k][1]}">${DECOR[k][0]}</button>` : `<span class="deco" style="left:${Number(x)}%;top:${Number(y)}%">${DECOR[k][0]}</span>`)).join("");
  function decorHtml() {
    return `<div class="card"><h3>Decorate your island · ${X().decor.length}/30</h3><p class="muted small">Pick an item, then tap the island to place it. Tap a placed item to remove it. Visitors see your design.</p>
      <div class="palette">${Object.entries(DECOR).map(([k, [ic, n]]) => `<button type="button" class="${decorPick === k ? "on" : ""}" data-w="dpick:${k}" ${decorOk(k) ? "" : "disabled"} title="${n}"><span>${ic}</span><small>${decorOk(k) ? (decorCost(k) ? fmt(decorCost(k)) : "Free") : "Event"}</small></button>`).join("")}</div>
      <p class="small">${DECOR[decorPick][1]} · costs Code</p>
      <div class="isle edit" id="dedit">${decorItems(X().decor, true)}</div></div>`;
  }
  function placeDecor(e) {
    const box = e.target.closest("#dedit");
    if (!box || e.target.closest("button")) return;
    if (X().decor.length >= 30) return toast("Your island is full.");
    const cost = decorCost(decorPick);
    if (!decorOk(decorPick)) return;
    if (state.code < cost) return toast(`You need ${fmt(cost)} Code.`);
    const r = box.getBoundingClientRect();
    state.code -= cost;
    X().decor.push([decorPick, Math.round(Math.max(5, Math.min(95, ((e.clientX - r.left) / r.width) * 100))), Math.round(Math.max(15, Math.min(92, ((e.clientY - r.top) / r.height) * 100)))]);
    sfx("buy");
    saveNow();
    render();
  }

  // ---- Stats ----
  function sample() {
    const h = X().hist;
    const now = Date.now();
    if (state.egg || (h.length && now - h[h.length - 1][0] < 60000)) return;
    const prev = h[h.length - 1];
    if (prev && state.run.best > prev[3]) { X().marks.push([now, state.run.best - prev[3]]); X().marks = X().marks.slice(-30); }
    h.push([now, dataRate(), teamPower(), state.run.best]);
    if (h.length > 120) X().hist = h.filter((_, i) => i % 2 === 0 || i > 60);
  }
  function chart(i, label, color) {
    const h = X().hist;
    if (h.length < 2) return `<div class="card"><h3>${label}</h3><p class="muted small">Collecting data. Check back in a couple of minutes.</p></div>`;
    const v = h.map((r) => (i === 3 ? r[i] : Math.log10(Math.max(1, r[i]))));
    const lo = Math.min(...v);
    const hi = Math.max(...v);
    const pts = v.map((y, k) => `${((k / (v.length - 1)) * 300).toFixed(1)},${(76 - ((y - lo) / (hi - lo || 1)) * 70).toFixed(1)}`).join(" ");
    const show = (n) => (i === 3 ? (n ? depthName(n - 1) : "Start") : fmt(n));
    return `<div class="card"><div class="row spread"><h3>${label}</h3><b>${show(h[h.length - 1][i])}</b></div>
      <svg class="chart" viewBox="0 0 300 80" preserveAspectRatio="none" role="img" aria-label="${label} over time"><polygon points="0,80 ${pts} 300,80" fill="${color}" opacity="0.15"/><polyline points="${pts}" fill="none" stroke="${color}" stroke-width="2" vector-effect="non-scaling-stroke"/></svg>
      <div class="row spread muted small"><span>${ago(h[0][0])}</span><span>now</span></div></div>`;
  }
  const dur = (s) => (!isFinite(s) ? "—" : s <= 0 ? "Ready" : s < 60 ? `${Math.ceil(s)}s` : s < 3600 ? `${Math.ceil(s / 60)}m` : s < 172800 ? `${(s / 3600).toFixed(1)}h` : `${Math.round(s / 86400)}d`);
  function statsHtml() {
    const rate = dataRate();
    const eta = (cost) => dur((cost - state.data) / (rate || 1e-9));
    const lead = livePartners()[0];
    const recent = X().marks.filter((m) => Date.now() - m[0] < 3600000);
    const per = recent.reduce((s, m) => s + m[1], 0);
    const span = X().hist.length ? Math.min(3600000, Date.now() - X().hist[0][0]) : 0;
    const left = LEVELS - (state.run.best % LEVELS);
    const rows = [["Next training", eta(trainCost())]];
    if (lead && nextTier(lead)) rows.push([`Data for ${partnerName(lead)}'s digivolution`, eta(evolveCost(lead))]);
    if (state.slots < 6) rows.push(["Next party slot", eta(slotCost())]);
    rows.push([state.run.best < 30 ? `Clear ${depthInfo(state.run.best).zone.name}` : "Next 5 Rift floors", per && span > 60000 ? "~" + dur(((span / 1000) / per) * left) : "Keep playing"]);
    const tot = [["Battles won", stat("wins")], ["Bosses", stat("bosses")], ["Recruited", stat("recruits")], ["Discovered", Object.keys(state.guide).length], ["Counters", stat("counters")], ["Ultimates", stat("ults")], ["Bounties", stat("bounties")], ["Duels won", stat("duels")]];
    return `<div class="card"><h3>Coming up</h3><ul class="checks near">${rows.map(([a, b]) => `<li><span>${a}</span><span>${b}</span></li>`).join("")}</ul></div>
      ${chart(1, "Data per second", "#5dffc2")}${chart(2, "Team power", "#ff8a8a")}${chart(3, "Progress", "#ffd27a")}
      <div class="tiles">${tot.map(([a, b]) => `<div><b>${fmt(b)}</b><small>${a}</small></div>`).join("")}</div>`;
  }

  // ---- Menus and guide ----
  function subnav(tab) {
    const dots = { today: calReady() || misReady(), story: tab === "events" && (alliesReady().length > 0 || questList().some(questReady)), away: state.trips.some((t) => Date.now() >= t.end) || !!(state.breed && Date.now() >= state.breed.end) };
    const shut = GROUPS[tab].filter(([k]) => !isOpen(k)).sort((a, b) => UNLOCKS[a[0]][0] - UNLOCKS[b[0]][0])[0];
    return `<div class="hubnav subnav">${GROUPS[tab].filter(([k]) => isOpen(k)).map(([k, n]) => `<button type="button" data-w="sub:${tab}:${k}" class="${sub[tab] === k ? "active" : ""}">${n}${dots[k] ? `<i class="pip"></i>` : ""}</button>`).join("")}</div>${shut ? `<p class="muted small">🔒 ${lockText(shut[0])}</p>` : ""}`;
  }
  const GUIDE = [
    ["Combat", [["Hold to attack", "Press and hold Attack, your partner, or the enemy."], ["Counters", "When ⚠ Counter appears in a boss fight, tap it. Waiting for NOW! hits harder."], ["Team ultimate", "The ✦ gauge under the level bar fills in about a minute."], ["Phase 2 bosses", "Zone bosses transform or change tactics at half health."]]],
    ["New in this update", [["Faster digivolution", "Fewer wins needed, and each new boss counts as 5 wins. Megas gain Mastery in the last two zones."], ["Arc II · Worlds Beyond", "Events → Worlds, after clearing Kernel Depths."], ["Minigames", "Events → Games."], ["Synergy and team builder", "Top of the Party tab."], ["Wishlist", "Open any Digimon in the Guide."], ["Merchant", "Appears at random. Tap the 💰 button."], ["Speedruns and recap card", "Records tab, and Online → Ranks → Speedrun."], ["Community goal and guild base", "Online → Events and Online → Guild."]]],
    ["Events", [["Today", "Login calendar, daily missions, and seasonal events."], ["Battles", "Bounties, Daily Rift, Weekly Raid, and Glitch Depths."], ["Stories", "Side stories and recruitable allies."], ["Away", "Nursery and expeditions."]]],
    ["Party and Build", [["Care, skills, nicknames", "Party → Care & skills on any Digimon."], ["Research, forge, decorating", "Build tab."]]],
    ["Online", [["Nemesis", "Online → Ranks."], ["Tournament and co-op raid", "Online → Events."], ["Live duels and borrowing", "Online → Friends."]]],
    ["Progress", [["Stats and estimates", "Records → Stats, or tap your Data."], ["Root Access", "Prestige tab."]]],
  ];
  function openGuide(fresh) {
    X().news = NEWS;
    saveNow();
    openModal(fresh ? "What's new" : "Feature guide", `${fresh ? `<p>A second campaign across three new worlds, faster digivolution, new music and scenery, battle effects, minigames, team synergies, a wandering merchant, and more.</p>` : ""}
      ${GUIDE.map(([g, items]) => `<h4 class="side-title">${g}</h4><ul class="guide4">${items.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ul>`).join("")}
      <button type="button" class="primary" data-act="close">Got it</button>`);
  }

  // ---- Online ----
  function nemesisHtml() {
    const n = hub.nem;
    if (!n || !n.foe) return "";
    const diff = n.foe.best - n.mine;
    return `<div class="card nemesis"><div class="row spread"><small>YOUR NEMESIS</small><span class="small">${Number(n.wins)} passed</span></div>
      <div class="mon-head">${n.foe.team[0] && validMon(n.foe.team[0]) ? portrait(n.foe.team[0].species) : ""}<p><b>${who(n.foe)}</b><br><span class="small">${scoreText("best", n.foe.best)} vs your ${scoreText("best", n.mine)} · ${n.passed ? "You passed them!" : diff > 0 ? `${diff} level${diff > 1 ? "s" : ""} ahead` : "Neck and neck"}</span></p></div>
      ${n.ready ? `<button type="button" class="primary" data-w="nem">Claim bounty</button>` : `<p class="muted small">${n.passed ? "Next bounty available tomorrow." : "Pass them on the Progress board for 3 Crests."}</p>`}</div>`;
  }
  function tourneyHtml() {
    const t = hub.tour;
    const co = `<div class="card"><h3>Co-op raid</h3><p class="muted small">Team up live with up to three tamers. Online friends get an invite, and AI fills empty seats. Guard before the boss slams. Five rewarded clears a day.</p><button type="button" class="primary" data-w="coop" ${state.egg ? "disabled" : ""}>Find a raid</button></div>`;
    if (!t) return co;
    const b = t.b;
    if (!b) return co + `<div class="card"><h3>Weekly tournament</h3><p class="muted small">Eight tamers, single elimination. One bracket per week.</p><button type="button" class="primary" data-w="tjoin" ${state.egg ? "disabled" : ""}>Enter</button></div>`;
    const me = hub.home.me.tag;
    const names = ["Quarterfinals", "Semifinals", "Final"];
    const rounds = b.rounds.slice(0, 3).map((r, i) => {
      const nx = (b.rounds[i + 1] || []).map((e) => e.tag);
      const side = (e) => `<span class="${nx.length ? (nx.includes(e.tag) ? "won" : "lost") : ""} ${e.tag === me ? "me" : ""}">${catalog.species[e.lead] ? portrait(e.lead) : ""}${who(e)}</span>`;
      return `<div class="tround"><small>${names[i]}</small>${Array.from({ length: r.length / 2 }, (_, k) => `<div class="tmatch">${side(r[k * 2])}${side(r[k * 2 + 1])}</div>`).join("")}</div>`;
    }).join("");
    const place = { 1: "Champion!", 2: "Runner-up", 4: "Semifinalist", 8: "Quarterfinalist" }[b.place];
    return co + `<div class="card"><h3>Weekly tournament</h3>${rounds}
      ${!b.done ? `<button type="button" class="primary" data-w="tfight" ${state.egg ? "disabled" : ""}>Fight ${esc(b.rounds[b.round][1].name)}</button>` : `<p><b>${place}</b> · Winner: ${who(b.rounds[3][0])}</p>${b.claimed ? `<p class="muted small">A new bracket opens next week.</p>` : `<button type="button" class="primary" data-w="tclaim">Claim prize</button>`}`}</div>`;
  }
  async function tourneyFight() {
    const b = hub.tour.b;
    const r = b.rounds[b.round][1];
    await hubSync();
    const t = await api("o/duel/start", { tourney: true });
    social.rivals = [{ ...r, team: t.team, ticket: t.id }];
    startDuel(0);
  }
  function openCoop(id) {
    if (coop) clearInterval(coop.timer);
    setDrawer(false);
    coop = { id, busy: false };
    openModal("Co-op raid", `<div id="coopbox"><p>Joining…</p></div>`);
    coop.timer = setInterval(() => coopSend(""), 1000);
    coopSend("");
  }
  function stopCoop() { if (coop) clearInterval(coop.timer); coop = null; }
  async function coopSend(act) {
    const C = coop;
    if (!C) return;
    if (!$("coopbox") || $("modal").classList.contains("hidden")) return stopCoop();
    if (C.busy) { if (act) C.queue = act; return; }
    C.busy = true;
    try {
      const v = await api("o/coop", { id: C.id, act });
      if (v.reward) {
        const r = v.reward;
        if (r.capped) toast("Daily co-op rewards are used up.");
        else if (r.won) grant(1, 20, 1, "Co-op raid cleared");
        else grant(0, Math.max(2, Math.round(r.share / 8)), 0, `Raid ${r.share}% down`);
      }
      if (coop !== C) return;
      if (act === "hit") sfx("hit"); else if (act === "special") sfx("special");
      paintCoop(v);
    } catch (e) { C.errs = (C.errs || 0) + 1; if (C.errs > 5 && coop === C) { stopCoop(); if ($("coopbox")) $("coopbox").textContent = e.message; } }
    C.busy = false;
    if (C.queue && coop === C) { const q = C.queue; C.queue = null; coopSend(q); }
  }
  function paintCoop(v) {
    const box = $("coopbox");
    const boss = RAID_BOSSES[v.boss % RAID_BOSSES.length];
    if (box.dataset.s !== v.state) {
      box.dataset.s = v.state;
      box.innerHTML = `<div class="coopboss">${portrait(boss)}<b>${catalog.species[boss].name}</b></div><span class="vbar boss"><i id="chp"></i></span><p id="cinfo" class="center"></p><div id="cteam" class="cteam"></div>
        <div class="row lacts">${v.state === "wait" ? `<button type="button" class="primary" data-w="cact:start">Start now</button>` : v.state === "on" ? `<button type="button" class="primary" data-w="cact:hit">Attack</button><button type="button" data-w="cact:special" id="csp">Special</button><button type="button" data-w="cact:guard" id="cgd">Guard</button>` : `<button type="button" class="primary" data-drawer="online">Back to Online</button>`}</div>`;
      if (v.state === "done") sfx(v.won ? "boss" : "lose");
    }
    $("chp").style.width = v.hp * 100 + "%";
    const warn = v.state === "on" && v.slam < 2.5;
    box.classList.toggle("warning", warn);
    $("cinfo").textContent = v.state === "wait" ? `Gathering tamers… ${v.left}s` : v.state === "done" ? (v.won ? "Victory! The boss is down." : "Time's up.") : warn ? "⚠ SLAM INCOMING! Guard!" : `${v.left}s${v.last && v.last.k === "special" ? ` · ${v.last.by} used Special!` : ""}`;
    $("cteam").innerHTML = v.m.map((m) => `<div class="${m.guard ? "guarding" : ""} ${m.hp <= 0 ? "ko" : ""}">${catalog.species[m.lead] ? portrait(m.lead) : ""}<span>${m.me ? "You" : who(m)}<span class="vbar"><i style="width:${m.hp}%"></i></span></span><b>${fmt(m.dmg)}</b></div>`).join("");
    const me = v.m.find((m) => m.me);
    if (v.state === "on" && me) {
      $("csp").disabled = me.charge < 100 || me.hp <= 0;
      $("csp").textContent = me.charge < 100 ? `Special ${me.charge}%` : "Special!";
      $("cgd").disabled = me.guardIn > 0 || me.hp <= 0;
      $("cgd").textContent = me.guardIn > 0 ? `Guard ${me.guardIn}s` : "Guard";
    }
    if (v.state === "done") stopCoop();
  }
  function onPing4(r) {
    if (r.coop && alerts.coop !== r.coop.id) {
      alerts.coop = r.coop.id;
      const msg = `${esc(r.coop.name)} started a co-op raid!`;
      if (state.settings.notify) notify(msg); else toast(msg);
      if (!coop && !live && !scene && $("modal").classList.contains("hidden")) openModal("Co-op raid", `<p>${msg}</p><button type="button" class="primary" data-w="coop:${esc(r.coop.id)}">Join</button>`);
    }
  }

  function tick4() {
    checkLab();
    sample();
    if (X().news < NEWS && !state.egg && !scene && !evolving && !daily && $("modal").classList.contains("hidden") && $("drawer").classList.contains("hidden")) openGuide(true);
    if (activeTab === "build" && sub.build === "lab" && X().job && !$("drawer").classList.contains("hidden") && Math.random() < 0.2) renderSide();
  }

  function extraAction4(cmd) {
    const [a, b, c] = cmd.split(":");
    const safe = (fn) => fn().catch((e) => toast(e.message));
    const go = (fn) => socialDo(async () => { await fn(); await hubLoad(); });
    const done = () => { saveNow(); renderSide(); };
    switch (a) {
      case "sub": sub[b] = c; renderSide(); $("side-body").scrollTop = 0; $("drawer").scrollTop = 0; return;
      case "toshop": sub.prestige = "shop"; return;
      case "guide": return openGuide(false);
      case "stats": sub.records = "stats"; closeModal(); return setDrawer(true, "records");
      case "ult": return useUlt();
      case "counter": return counter();
      case "cal": return claimCal();
      case "mis": return claimMis(Number(b));
      case "fest": { const f = fest(); if (f && f.s.tries < 3) startMode("fest", f.boss, 26); return; }
      case "fbuy": return festBuy(b);
      case "bounty": { const q = bounties()[Number(b)]; if (q && !q.done) startMode("bounty", q.id, 14 + q.lv * 6, { i: Number(b) }); return; }
      case "lab": {
        const r = RESEARCH.find((q) => q.id === b);
        if (!r || X().job || lab(b) >= r.max) return;
        if (state.code < labCost(r)) return toast(`You need ${fmt(labCost(r))} Code.`);
        state.code -= labCost(r);
        const len = labMins(r) * 60000;
        X().job = { id: b, end: Date.now() + len, len };
        sfx("buy");
        return done();
      }
      case "fpick": {
        const list = spare();
        const ch = list.find((q) => q.id === b);
        if (!ch) return;
        if (forgePick.includes(b)) forgePick = forgePick.filter((i) => i !== b);
        else { const first = list.find((q) => q.id === forgePick[0]); forgePick = first && first.tier === ch.tier ? [...forgePick, b].slice(0, 3) : [b]; }
        return renderSide();
      }
      case "fuse": { const three = forgePick.map((i) => spare().find((q) => q.id === i)).filter(Boolean); if (three.length === 3 && three[0].tier < 3) { const n = fuseChips(three); forgePick = [n.id]; sfx("rare"); toast(`Forged a ${CHIP_TIERS[n.tier][0]} chip!`); done(); } return; }
      case "fuseall": {
        let n = 0;
        for (let t = 0; t < 3; t += 1) { const l = spare().filter((q) => q.tier === t); for (let i = 0; i + 2 < l.length; i += 3) { fuseChips(l.slice(i, i + 3)); n += 1; } }
        forgePick = [];
        toast(n ? `Fused ${n} time${n > 1 ? "s" : ""}.` : "You need three spare chips of one tier.");
        return done();
      }
      case "reroll": {
        const ch = spare().find((q) => q.id === forgePick[0]);
        if (!ch) return;
        if (state.code < rerollCost(ch)) return toast(`You need ${rerollCost(ch)} Code.`);
        state.code -= rerollCost(ch);
        const n = makeChip(ch.tier, pick(Object.keys(CHIP_STATS).filter((k) => k !== ch.stat)));
        Object.assign(ch, { stat: n.stat, val: n.val });
        sfx("buy");
        return done();
      }
      case "care": return care(owned().find((p) => p.uid === b), c);
      case "dpick": decorPick = b; return renderSide();
      case "undeco": X().decor.splice(Number(b), 1); saveNow(); return render();
      case "nem": return go(async () => { await api("o/nemesis/claim", {}); grant(3, 20, 1, "Nemesis passed"); });
      case "tjoin": return go(async () => { await hubSync(); await api("o/tourney/join", {}); });
      case "tfight": return safe(tourneyFight);
      case "tclaim": return go(async () => { const { place } = await api("o/tourney/claim", {}); const k = { 1: 8, 2: 5, 4: 3, 8: 1 }[place] || 1; grant(k, k * 6, place <= 2 ? 2 : 1, "Tournament prize"); });
      case "coop": return safe(async () => { await hubSync(); openCoop((await api("o/coop/join", { room: b || "" })).id); });
      case "cact": return coopSend(b);
      default: return undefined;
    }
  }

  // ---- Fifth expansion ----
  const UNLOCKS = {
    events: [1, "Events"], online: [2, "Online"], games: [2, "Minigames"], care: [2, "Partner care"], away: [3, "Expeditions and Nursery"],
    lab: [3, "Research"], battle: [4, "Bounties and raids"], forge: [5, "Chip forge"], prestige: [5, "Prestige"], decor: [6, "Decorating"], auto: [5, "Automation"],
  };
  const FAMILIES = [
    ["dragon", "Dragons", "🐉", /dragon|dramon|dinosaur|saur|reptile|ceratops/, "power", [8, 16, 25], "power"],
    ["machine", "Machines", "⚙", /machine|cyborg|android|weapon|armor/, "guard", [8, 14, 20], "less damage taken"],
    ["sea", "Sea", "🌊", /aquatic|sea|marine|mollusk|crustacean|amphibian|fish|plesio/, "hp", [10, 20, 30], "HP"],
    ["sky", "Sky", "🪶", /bird|chick|wing/, "charge", [10, 20, 30], "Special charge"],
    ["holy", "Holy", "✚", /angel|holy|cherub|seraph|god|ophan|knight|fairy/, "hp", [10, 20, 30], "HP"],
    ["dark", "Dark", "☾", /demon|devil|undead|ghost|fallen|evil|dark|oni/, "crit", [4, 8, 12], "crit chance"],
    ["wild", "Wild", "🌿", /insect|larva|plant|vegeta|seed|bulb|flower/, "income", [15, 30, 50], "Data"],
    ["beast", "Beasts", "🐾", /beast|mammal|animal/, "power", [8, 16, 25], "power"],
    ["mystic", "Mystic", "✧", /./, "special", [10, 20, 35], "Special damage"],
  ];
  const famCache = {};
  let synCache = { key: "", list: [], fx: {} };
  let game5 = null;
  const GBASE = { hall: ["Great Hall", "+5% Data"], forge: ["War Forge", "+4% power"], vault: ["Treasury", "+8% Code"], library: ["Library", "+10% scan"], beacon: ["Beacon", "+5% Special charge"] };

  function initExtras5() {
    const o = obj(state.x5);
    const nums = (v) => Object.fromEntries(Object.entries(obj(v)).map(([k, n]) => [k, Number(n) || 0]));
    state.x5 = {
      wish: (Array.isArray(o.wish) ? o.wish : []).filter((id) => catalog.species[id]).slice(0, 20),
      seen: nums(o.seen), arc: Math.max(0, Math.min(15, Number(o.arc) || 0)),
      games: obj(o.games), merch: obj(o.merch), speed: obj(o.speed), best: nums(o.best), comm: obj(o.comm), perks: nums(o.perks),
      boost: Number(o.boost) || 0, told: Array.isArray(o.told) ? o.told.slice(-20) : [],
    };
    if (!Array.isArray(state.x5.merch.stock)) state.x5.merch.stock = [];
    if (state.settings.fx === undefined) state.settings.fx = true;
    owned().forEach((p) => { p.mastery = Math.max(0, Math.min(150, Number(p.mastery) || 0)); });
  }
  const Y = () => state.x5 || { wish: [], seen: {}, arc: 0, games: {}, merch: { stock: [] }, speed: {}, best: {}, comm: {}, perks: {} };

  // ---- Gradual unlocks ----
  const veteran = () => state.settings.allOpen || state.generation > 1 || state.world > 1 || (state.root && state.root.n > 0);
  const isOpen = (k) => !UNLOCKS[k] || veteran() || Math.max(Number(state.bestDepth) || 0, state.run.best) >= UNLOCKS[k][0];
  const lockText = (k) => `${UNLOCKS[k][1]} unlocks after clearing ${depthName(UNLOCKS[k][0] - 1)}.`;
  function checkUnlocks() {
    const d = bestDepth();
    Object.entries(UNLOCKS).forEach(([k, [at, name]]) => {
      if (d < at || Y().seen[k]) return;
      Y().seen[k] = 1;
      if (!veteran() && d === at && !state.egg) { sfx("rare"); toast(`New! ${name} unlocked.`); floatGain(`Unlocked: ${name}`, "call"); }
    });
  }
  function lockUi() {
    document.querySelectorAll("[data-drawer], #side-tabs [data-tab]").forEach((b) => {
      const k = b.dataset.drawer || b.dataset.tab;
      if (k === "events" || k === "online" || k === "prestige") b.classList.toggle("locked5", !isOpen(k));
    });
  }

  // ---- Effects and music ----
  function fx(kind) {
    if (!window.DigiFx || !fight || !$("modal").classList.contains("hidden")) return;
    const team = livePartners();
    const i = kind === "hit" || kind === "crit" ? Math.floor(Math.random() * team.length) : 0;
    const p = team[i] || team[0];
    if (!p) return;
    const from = i ? document.querySelector(`.ally-${i - 1} .sprite-box`) : document.querySelector(".partner-card.lead .sprite-box");
    DigiFx.shoot(from, $("foe-sprite"), statusOf(p.species), kind);
  }
  const arcZone = () => (daily && daily.arc !== undefined ? DigiStory.ARC.zones[Math.floor(daily.arc / 5)] : null);
  function syncWorld() {
    const z = arcZone();
    const id = z ? z.id : state.zoneId;
    const music = fight && !fight.dead && fight.boss && (fight.final || fight.raid || fight.mode || fight.duel || fight.delve === "boss") ? "boss" : id;
    if (syncWorld.z !== id && window.DigiField) { syncWorld.z = id; DigiField.setZone(id); }
    if (syncWorld.m !== music && window.DigiAudio) { syncWorld.m = music; DigiAudio.setTrack(music); }
  }

  // ---- Synergy ----
  function familyOf(id) {
    if (famCache[id]) return famCache[id];
    const s = catalog.species[id] || {};
    const t = String(s.type || "").toLowerCase();
    return (famCache[id] = (/dramon/.test(id) && !/machine|cyborg/.test(t) ? FAMILIES[0] : FAMILIES.find((f) => f[3].test(t))) || FAMILIES[FAMILIES.length - 1]);
  }
  function synergies(team) {
    const n = {};
    team.forEach((p) => { const f = familyOf(p.species); (n[f[0]] = n[f[0]] || { f, n: 0 }).n += 1; });
    return Object.values(n).map(({ f, n: c }) => ({ f, n: c, v: c >= 4 ? f[5][2] : c >= 2 ? f[5][c - 2] : 0 }));
  }
  function syn(k) {
    const team = state.partners;
    let key = "";
    for (const p of team) if (p) key += p.species + ",";
    if (synCache.key !== key) {
      const list = synergies(team.filter((p) => p && allowed(p)));
      const out = {};
      list.forEach((s) => { out[s.f[4]] = (out[s.f[4]] || 0) + s.v; });
      synCache = { key, list, fx: out };
    }
    return synCache.fx[k] || 0;
  }
  const synText = (s) => `${s.f[4] === "guard" ? "" : "+"}${s.v}% ${s.f[6]}`;
  function synHtml() {
    syn("power");
    const list = synCache.list.slice().sort((a, b) => b.n - a.n);
    if (!list.length) return "";
    return `<div class="card"><h3>Team synergy</h3><div class="syns">${list.map((s) => `<span class="${s.v ? "on" : ""}">${s.f[2]} ${s.f[1]} ${s.n}/${s.n < 2 ? 2 : s.n < 3 ? 3 : 4}${s.v ? ` · ${synText(s)}` : ""}</span>`).join("")}</div>
      <p class="muted small">Field 2, 3, or 4 Digimon of one family for a bonus.</p>
      <button type="button" class="primary" data-v="smart">Build best team vs ${hasEncountered(bossAt(state.run.best)) ? catalog.species[bossAt(state.run.best)].name : "next boss"}</button></div>`;
  }
  function smartTeam() {
    if (state.egg || evolving) return;
    if (daily) return toast("Finish this fight first.");
    const def = catalog.species[bossAt(state.run.best)].attribute;
    const pool = owned().filter((p) => !onTrip(p) && allowed(p));
    const val = (p) => partnerPower(p) * advantage(p.attribute, def);
    const cands = pool.sort((a, b) => val(b) - val(a)).slice(0, 24);
    const score = (team) => {
      const f = {};
      synergies(team).forEach((s) => { f[s.f[4]] = (f[s.f[4]] || 0) + s.v; });
      const roles = (r) => Math.min(r === "buffer" ? 2 : 1, team.filter((p) => roleOf(p) === r).length);
      return team.reduce((s, p) => s + val(p), 0) * (1 + (f.power || 0) / 100 + (f.crit || 0) / 120 + (f.charge || 0) / 300 + (f.special || 0) / 300 + ((f.hp || 0) + (f.guard || 0)) / 300) * (1 + roles("buffer") * 0.15 + roles("healer") * 0.1 + roles("tank") * 0.08);
    };
    let team = [];
    while (team.length < partyCap() && team.length < cands.length) {
      let best = null;
      let top = -1;
      cands.forEach((p) => { if (!team.includes(p)) { const v = score([...team, p]); if (v > top) { top = v; best = p; } } });
      team.push(best);
    }
    for (let pass = 0; pass < 2; pass += 1) for (let i = 0; i < team.length; i += 1) for (const p of cands) {
      if (team.includes(p)) continue;
      const alt = team.slice(); alt[i] = p;
      if (score(alt) > score(team) * 1.001) team = alt;
    }
    if (!team.length) return;
    const before = score(livePartners().filter(allowed));
    const gain = Math.round((score(team) / Math.max(1e-9, before) - 1) * 100);
    team.sort((a, b) => val(b) - val(a));
    const all = owned();
    team.forEach((p) => { p.zoneId = state.zoneId; });
    state.bank = all.filter((p) => !team.includes(p));
    state.partners = team;
    vitals = {};
    sfx("buy");
    toast(gain > 0 ? `Team rebuilt: about ${gain}% stronger against the next boss.` : "Your team was already the best fit.");
    saveNow();
    render();
  }

  // ---- Second campaign ----
  const arcOpen = () => !!state.trophies.kernel;
  const arcReady = () => state.run.best >= 30;
  const arcFoe = (i) => { const z = DigiStory.ARC.zones[Math.floor(i / 5)]; return i % 5 === 4 ? z.boss : z.minis[i % 5]; };
  const arcPar = (i) => parPower(28 + i * 0.8);
  function arcScene(i, pre) { return DigiStory.ARC.scenes.find((s) => s.at === i && s.pre === !!pre); }
  function arcPlay(sc, then) {
    if (sc && storyOn() && !state.story[sc.id]) { setDrawer(false); closeModal(); playScene(sc, then); } else then();
  }
  function arcHtml() {
    if (!arcOpen()) return `<div class="card"><h3>🔒 Arc II · Worlds Beyond</h3><p class="muted small">Clear Kernel Depths to open a road to other Digital Worlds.</p></div>`;
    const at = Y().arc;
    return `<div class="card arc"><h3>Arc II · Worlds Beyond</h3><p class="muted small">Three new worlds. Progress is permanent, and each world cleared gives +25% power and +50% Data forever.</p>
      ${arcReady() ? "" : `<p class="small bad">Reach the Rift in this run to continue.</p>`}</div>
      ${DigiStory.ARC.zones.map((z, zi) => `<div class="card arczone ${z.id}"><h3>${z.name}</h3>${[0, 1, 2, 3, 4].map((l) => {
        const i = zi * 5 + l;
        const id = arcFoe(i);
        const known = i <= at;
        return `<div class="arcrow ${i < at ? "done" : ""}">${known ? portrait(id) : `<span class="unknown-mon">?</span>`}<span><b>${known ? catalog.species[id].name : "???"}</b><br><small class="muted">${l === 4 ? "World boss" : `Stage ${zi + 1}-${l + 1}`}${i === at ? ` · needs ~${fmt(arcPar(i))}` : ""}</small></span>
          ${i < at ? "✓" : i === at ? `<button type="button" class="primary" data-v="arc" ${arcReady() && !state.egg ? "" : "disabled"}>Go</button>` : "🔒"}</div>`;
      }).join("")}</div>`).join("")}
      ${at >= 15 ? `<p class="good">Arc II complete. Every world is at peace.</p>` : `<p class="muted small">Your power: ${fmt(teamPower())}</p>`}`;
  }
  function startArc() {
    const i = Y().arc;
    if (i >= 15 || !arcReady() || state.egg) return;
    const go = () => {
      const z = DigiStory.ARC.zones[Math.floor(i / 5)];
      const fin = i % 5 === 4;
      startMode("arc", arcFoe(i), 0, { arc: i, wave: 0, waves: shuffle(z.foes.filter((f) => catalog.species[f])).slice(0, 2), fin, rule: { name: z.name }, power: arcPar(i) });
    };
    const missed = DigiStory.ARC.scenes.filter((s) => !s.pre && s.at <= i && !state.story[s.id]).pop();
    arcPlay(missed, () => arcPlay(arcScene(i, true), go));
  }
  function arcFight() {
    const boss = daily.wave >= 2;
    const id = boss ? daily.id : daily.waves[daily.wave];
    const par = daily.power;
    return { id, boss, daily: true, mode: "arc", wave5: !boss, mech: boss ? MECHS[daily.arc % 3] : null, hp: par * (boss ? (daily.fin ? 30 : 24) : 6), limit: boss ? bossTime() + (daily.fin ? 5 : 0) : FOE_TIME + 5, gained: addScan(id, scanGain(id)), par };
  }
  function arcWon(f) {
    if (f.wave5) { daily.wave += 1; return; }
    const i = daily.arc;
    daily = null;
    vitals = {};
    Y().arc = Math.max(Y().arc, i + 1);
    const fin = i % 5 === 4;
    addScan(f.id, fin ? 100 : 25);
    livePartners().forEach((p) => { p.aptitude = Math.min(100, p.aptitude + (fin ? 5 : 2)); });
    if (fin) { if (window.DigiAudio) DigiAudio.fanfare(); rollChip(6); }
    grant(fin ? 10 : 2, fin ? 60 : 15, fin ? 2 : 1, fin ? `${DigiStory.ARC.zones[Math.floor(i / 5)].name} saved` : "Stage cleared");
    setTimeout(() => arcPlay(arcScene(i + 1), () => { if (fin) render(); }), 1200);
  }

  // ---- Minigames ----
  const GAMES = { fish: ["🎣", "Data Fishing", "Stop the hook inside the moving zone."], race: ["🏁", "Digi Dash", "Tap in rhythm to sprint. Mash too wildly and you stumble."], match: ["🃏", "Memory Match", "Find all six pairs in as few moves as you can."] };
  const gamesLeft = () => { const g = Y().games; if (g.day !== dayNo()) { g.day = dayNo(); g.n = 0; } return Math.max(0, 5 - g.n); };
  function gamesHtml() {
    const g = Y().games;
    return `<p class="muted small">${gamesLeft()} rewarded plays left today. You can keep playing for fun after that.</p>
      ${Object.entries(GAMES).map(([k, [ic, n, d]]) => `<div class="card"><h3>${ic} ${n}</h3><p class="muted small">${d}${g[k] ? ` Best: ${g[k]} pts.` : ""}</p><button type="button" class="primary" data-v="game:${k}" ${state.egg ? "disabled" : ""}>Play</button></div>`).join("")}`;
  }
  function stopGame() { if (game5) { cancelAnimationFrame(game5.raf); clearTimeout(game5.to); } game5 = null; }
  function endGame(score) {
    const G = game5;
    if (!G) return;
    stopGame();
    score = Math.max(0, Math.min(100, Math.round(score)));
    const g = Y().games;
    const paid = gamesLeft() > 0 && score > 0;
    g[G.k] = Math.max(g[G.k] || 0, score);
    bump("games");
    let prize = score > 0 ? "No rewarded plays left today." : "No points this time.";
    if (paid) {
      g.n += 1;
      const data = Math.max(50, dataRate() * 60 * (score / 10));
      const code = Math.max(10, codeRate() * 60 * (score / 20));
      state.data += data; state.code += code;
      prize = `+${fmt(data)} Data · +${fmt(code)} Code`;
      if (score >= 80) prize += `<br>${chipName(rollChip(0))}`;
      growTrust(10);
    }
    sfx(score >= 50 ? "boss" : "win");
    saveNow();
    openModal(GAMES[G.k][1], `<div class="gscore"><b>${score}</b><span>points</span></div><p class="center">${prize}</p><div class="row lacts"><button type="button" class="primary" data-v="game:${G.k}">Play again</button><button type="button" data-act="close">Done</button></div>`);
  }
  function gameLoop(fn) {
    const G = game5;
    let last = performance.now();
    const step = (now) => {
      if (game5 !== G) return;
      if (!$("g5") || $("modal").classList.contains("hidden")) return stopGame();
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      fn(dt);
      if (game5 === G) G.raf = requestAnimationFrame(step);
    };
    G.raf = requestAnimationFrame(step);
  }
  function startGame(k) {
    if (!GAMES[k] || state.egg) return;
    stopGame();
    setDrawer(false);
    const lead = livePartners()[0].species;
    const G = (game5 = { k, score: 0, t: 0 });
    if (k === "fish") {
      Object.assign(G, { x: 0, dir: 1, n: 0, zone: 0.5, w: 0.26 });
      openModal(GAMES[k][1], `<div id="g5"><p id="g5i" class="center">Cast 1 of 5</p><div class="pond"><i id="g5z"></i><b id="g5h">🎣</b></div><p id="g5m" class="center">&nbsp;</p><div class="row lacts"><button type="button" class="primary big5" data-v="g5">Reel in!</button></div></div>`);
      const place = () => { G.zone = 0.15 + Math.random() * 0.7; $("g5z").style.left = (G.zone - G.w / 2) * 100 + "%"; $("g5z").style.width = G.w * 100 + "%"; };
      place();
      G.act = () => {
        const d = Math.abs(G.x - G.zone);
        const pts = d < G.w * 0.18 ? 20 : d < G.w / 2 ? 14 : 0;
        G.score += pts; G.n += 1;
        sfx(pts ? "splash" : "click");
        $("g5m").textContent = pts === 20 ? "Perfect catch! +20" : pts ? "Caught one! +14" : "It got away...";
        if (G.n >= 5) { G.act = null; G.to = setTimeout(() => endGame(G.score), 700); return; }
        G.w -= 0.03; place();
        $("g5i").textContent = `Cast ${G.n + 1} of 5 · ${G.score} pts`;
      };
      gameLoop((dt) => { G.x += G.dir * dt * (0.8 + G.n * 0.22); if (G.x > 1) { G.x = 1; G.dir = -1; } if (G.x < 0) { G.x = 0; G.dir = 1; } $("g5h").style.left = G.x * 100 + "%"; });
    } else if (k === "race") {
      const rivals = shuffle(catalog.byStage.rookie).slice(0, 2).map((s) => s.id);
      Object.assign(G, { pos: [0, 0, 0], stam: 1, trip: 0, sp: [0.118 + Math.random() * 0.015, 0.1 + Math.random() * 0.02] });
      openModal(GAMES[k][1], `<div id="g5"><p id="g5i" class="center">Go!</p>${[lead, ...rivals].map((m, i) => `<div class="lane"><span id="g5r${i}">${portrait(m)}</span>🏁</div>`).join("")}
        <p class="small">Stamina</p><span class="vbar"><i id="g5s"></i></span><div class="row lacts"><button type="button" class="primary big5" data-v="g5">Run!</button></div></div>`);
      G.act = () => {
        if (G.trip > 0) return;
        if (G.stam < 0.12) { G.trip = 0.8; $("g5i").textContent = "Stumbled!"; sfx("ko"); return; }
        G.stam -= 0.1; G.pos[0] += 0.026;
      };
      gameLoop((dt) => {
        G.t += dt;
        G.stam = Math.min(1, G.stam + dt * 0.5);
        if (G.trip > 0 && (G.trip -= dt) <= 0) $("g5i").textContent = "Go!";
        G.pos[0] += dt * 0.01;
        G.pos[1] += dt * G.sp[0] * (0.8 + Math.random() * 0.4);
        G.pos[2] += dt * G.sp[1] * (0.8 + Math.random() * 0.4);
        G.pos.forEach((p, i) => { $("g5r" + i).style.left = Math.min(1, p) * 85 + "%"; });
        $("g5s").style.width = G.stam * 100 + "%";
        if (G.pos[0] >= 1 || G.t > 20) { const place = G.pos.filter((p, i) => i && p > G.pos[0]).length; endGame(G.pos[0] >= 1 ? [100, 70, 45][place] : G.pos[0] * 40); }
      });
    } else {
      const ids = shuffle(catalog.byStage.rookie).slice(0, 6).map((s) => s.id);
      Object.assign(G, { cards: shuffle([...ids, ...ids]), up: [], got: new Set(), moves: 0, lock: false });
      openModal(GAMES[k][1], `<div id="g5"><p id="g5i" class="center">Moves: 0</p><div class="memo">${G.cards.map((m, i) => `<button type="button" data-v="g5:${i}" id="g5c${i}" aria-label="Card ${i + 1}"><span>?</span>${portrait(m)}</button>`).join("")}</div></div>`);
      G.act = (i) => {
        if (G.lock || G.got.has(i) || G.up.includes(i)) return;
        G.up.push(i); $("g5c" + i).classList.add("up");
        if (G.up.length < 2) return;
        G.moves += 1; $("g5i").textContent = `Moves: ${G.moves}`;
        const [a, b] = G.up;
        if (G.cards[a] === G.cards[b]) {
          G.got.add(a); G.got.add(b); G.up = []; sfx("win");
          [a, b].forEach((j) => $("g5c" + j).classList.add("got"));
          if (G.got.size === 12) G.to = setTimeout(() => endGame(Math.max(30, 100 - (G.moves - 8) * 7)), 600);
        } else { G.lock = true; G.to = setTimeout(() => { if (!$("g5")) return; [a, b].forEach((j) => $("g5c" + j).classList.remove("up")); G.up = []; G.lock = false; }, 700); }
      };
    }
  }

  // ---- Merchant ----
    function merchTick(now) {
    const m = Y().merch;
    if (state.egg || !isOpen("games")) return;
    if (!m.next) m.next = now + 4 * 60000;
    if (m.until && now > m.until) { m.until = 0; m.stock = []; m.next = now + (12 + Math.random() * 10) * 60000; }
    if (!m.until && now >= m.next) {
      const stage = foeStage(state.run.best);
      const wished = Y().wish.filter((id) => tierRank(catalog.species[id].stage) <= tierRank(stage) + 1);
      const target = wished.length && Math.random() < 0.6 ? pick(wished) : pick(catalog.byStage[stage]).id;
      const c1 = makeChip(2, pick(Object.keys(CHIP_STATS)));
      const c2 = makeChip(Math.random() < 0.3 ? 3 : 2, pick(Object.keys(CHIP_STATS)));
      m.stock = shuffle([
        { k: "chip", chip: c1, cur: "code", p: 6 }, { k: "chip", chip: c2, cur: "data", p: c2.tier === 3 ? 25 : 12 },
        { k: "scan", id: target, cur: "code", p: 5 }, { k: "boost", cur: "code", p: 4 }, { k: "trust", cur: "data", p: 8 }, { k: "crest", cur: "code", p: 20 }, { k: "warp", cur: "code", p: 8 },
      ]).slice(0, 4);
      if (wished.includes(target) && !m.stock.some((s) => s.k === "scan")) m.stock[0] = { k: "scan", id: target, cur: "code", p: 5 };
      m.stock.forEach((s) => { s.cost = Math.ceil(Math.max(s.cur === "code" ? 50 : 500, (s.cur === "code" ? codeRate() : dataRate()) * 60 * s.p)); });
      m.until = now + 5 * 60000;
      sfx("rare");
      const msg = "A wandering merchant has arrived!";
      if (state.settings.notify) notify(msg); else toast(msg);
    }
    const b = $("merch-btn");
    if (b) b.classList.toggle("hidden", !m.until);
  }
  const merchName = (s) => ({ chip: () => chipName(s.chip), scan: () => `+50% ${catalog.species[s.id] ? catalog.species[s.id].name : "?"} scan`, boost: () => "Power Tonic · +30% power for 15 min", trust: () => "Treats · +60 trust for your team", crest: () => "2 Legacy Crests", warp: () => "Time Capsule · 30 min of Data" }[s.k] || (() => "?"))();
  function openMerch() {
    const m = Y().merch;
    if (!m.until) return toast("The merchant has moved on.");
    openModal("Wandering merchant", `<div class="mon-head">${portrait("gatomon")}<p>“Rare goods, fair prices! Mostly fair.”<br><span class="muted small">Leaving in ${minsLeft(m.until)}</span></p></div>
      ${m.stock.map((s, i) => `<div class="card row spread"><span>${s.k === "scan" && catalog.species[s.id] ? `<span class="inl">${portrait(s.id)}</span>` : ""}${merchName(s)}</span><button type="button" data-v="buy:${i}" ${s.sold ? "disabled" : ""}>${s.sold ? "Sold" : `${fmt(s.cost)} ${s.cur === "code" ? "Code" : "Data"}`}</button></div>`).join("")}`);
  }
  function buyMerch(i) {
    const s = Y().merch.stock[i];
    if (!s || s.sold || !Y().merch.until) return;
    const cur = s.cur === "code" ? "code" : "data";
    if (state[cur] < s.cost) return toast(`Not enough ${cur === "code" ? "Code" : "Data"}.`);
    state[cur] -= s.cost;
    s.sold = true;
    if (s.k === "chip" && CHIP_STATS[s.chip.stat]) state.chips.push({ ...s.chip, id: uid() });
    if (s.k === "scan") addScan(s.id, 50);
    if (s.k === "boost") Y().boost = Math.max(Date.now(), Y().boost) + 15 * 60000;
    if (s.k === "trust") livePartners().forEach((p) => { p.xp = (p.xp || 0) + 60; });
    if (s.k === "crest") state.crests += 2;
    if (s.k === "warp") state.data += dataRate() * 1800;
    sfx("buy");
    saveNow();
    render();
    openMerch();
  }

  // ---- Wishlist ----
  const wished = (id) => Y().wish.includes(id);
  function toggleWish(id) {
    const w = Y().wish;
    if (wished(id)) Y().wish = w.filter((x) => x !== id);
    else if (w.length >= 20) return toast("Your wishlist holds 20 Digimon.");
    else if (catalog.species[id]) { w.push(id); toast(`${catalog.species[id].name} added to your wishlist.`); }
    saveNow();
    renderSide();
  }
  function wishSeen(id) {
    if (!wished(id)) return;
    wishSeen.at = wishSeen.at || {};
    if (Date.now() - (wishSeen.at[id] || 0) < 300000) return;
    wishSeen.at[id] = Date.now();
    const msg = `★ ${catalog.species[id].name} from your wishlist appeared!`;
    if (state.settings.notify) notify(msg); else toast(msg);
  }
  function wishHtml() {
    const w = Y().wish;
    return `<div class="card"><h3>★ Wishlist ${w.length}/20</h3>${w.length ? `<div class="monlinks">${w.map((id) => `<button type="button" class="monlink" data-y="info:${id}">${portrait(id)}<span>${catalog.species[id].name} ${Math.floor(state.scans[id] || 0)}%</span></button>`).join("")}</div>` : `<p class="muted small">Open any Digimon and tap ★ Wish. You'll be alerted when it appears in battle or on the market, and it shows up more often.</p>`}</div>`;
  }

  // ---- Speedrun ----
  const clock = (s) => { s = Math.floor(s); const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const x = String(s % 60).padStart(2, "0"); return h ? `${h}:${String(m).padStart(2, "0")}:${x}` : `${m}:${x}`; };
  function speedStart() {
    if (state.run.best > 0 && !proto("head")) return;
    const cat = state.generation > 1 || state.world > 1 || state.root.n || state.crests > 0 || Object.keys(state.perks).length ? "ng" : "fresh";
    const run = (Y().speed = { cat, t0: Date.now(), splits: [], id: "" });
    if (profile()) api("o/speed/start", { cat }).then((r) => { run.id = r.id; }).catch(() => {});
  }
  function speedSplit(zi) {
    const r = Y().speed;
    if (!r.t0 || r.done) return;
    const secs = (Date.now() - r.t0) / 1000;
    r.splits[zi] = Math.round(secs);
    if (zi < 5) return;
    r.done = Math.round(secs);
    const prev = Y().best[r.cat];
    if (!prev || r.done < prev) Y().best[r.cat] = r.done;
    setTimeout(() => toast(`Campaign cleared in ${clock(r.done)}${!prev || r.done < prev ? " · new best!" : ""}`), 3500);
    speedSend();
  }
  function speedSend() {
    const r = Y().speed;
    if (!r.id || !r.done || r.sent || !profile() || speedSend.busy) return;
    speedSend.busy = true;
    // Verified progress can lag behind, so a refused result is retried later.
    hubSync().then(() => api("o/speed/finish", { id: r.id, secs: r.done })).then(() => { r.sent = true; }).catch(() => {}).finally(() => { speedSend.busy = false; });
  }
  function speedHtml() {
    const r = Y().speed;
    const b = Y().best;
    return `<div class="card"><h3>⏱ Speedrun</h3>${r.t0 ? `<p>${r.done ? "Finished" : "Current run"}: <b>${clock(r.done || (Date.now() - r.t0) / 1000)}</b> <span class="muted small">${r.cat === "ng" ? "New Game+" : "Fresh start"}</span></p>
      <ul class="checks near">${(r.splits || []).map((s, i) => (s ? `<li><span>${ZONES[i].name}</span><span>${clock(s)}</span></li>` : "")).join("")}</ul>` : `<p class="muted small">The clock starts with your next new run.</p>`}
      <p class="small">Best fresh: ${b.fresh ? clock(b.fresh) : "—"} · Best NG+: ${b.ng ? clock(b.ng) : "—"}</p></div>`;
  }

  // ---- Online ----
  const perkG = (k) => (profile() ? Y().perks[k] || 0 : 0);
  async function commSync() {
    const c = Y().comm;
    const d = new Date();
    if (!c.k || c.s !== d.getUTCFullYear() * 12 + d.getUTCMonth()) { const g = await api("o/community"); Object.assign(c, { k: g.k, s: g.s, base: stat(g.k) }); return; }
    const n = Math.floor(stat(c.k) - c.base);
    if (n <= 0) return;
    await api("o/community/add", { k: c.k, n });
    c.base += n;
  }
  function commHtml() {
    const g = hub.comm;
    if (!g) return "";
    return `<div class="card comm"><div class="row spread"><h3>🌍 Community goal</h3><span class="small">${daysLeft(g.ends)} left</span></div><p class="small">${esc(g.name)}</p>${bar(g.total / g.goal)}
      <p class="small">${fmt(g.total)} / ${fmt(g.goal)} · rewards every 25%</p><p class="muted small">Your share: ${fmt(g.mine)}${g.mine < g.need ? ` (contribute ${fmt(g.need)} to qualify)` : ""}</p>
      ${g.top.length ? `<p class="muted small">Top: ${g.top.map((t) => `${esc(t.name)} ${fmt(t.pts)}`).join(" · ")}</p>` : ""}
      ${g.claim ? `<button type="button" class="primary" data-v="comm">Claim ${g.claim} reward${g.claim > 1 ? "s" : ""}</button>` : ""}</div>`;
  }
  function speedBoard() {
    const s = hub.speed;
    if (!s) return `<p class="muted">Loading…</p>`;
    const cat = hub.cat || "fresh";
    const d = s[cat];
    const rows = (l) => rankRows(l.map((r) => ({ ...r, score: r.secs })), "speed");
    return `<div class="hubnav sub">${[["fresh", "Fresh start"], ["ng", "New Game+"]].map(([k, n]) => `<button type="button" data-v="cat:${k}" class="${cat === k ? "active" : ""}">${n}</button>`).join("")}</div>
      <p class="muted small">Fastest clears of all six zones. Runs are timed automatically when you start while signed in.</p>
      ${d.top.length ? rows(d.top) : `<p class="muted small">No one has finished yet. Be the first!</p>`}${d.me && d.me.rank > 10 ? rows([d.me]) : ""}`;
  }
  const giveCost = () => Math.max(100, Math.ceil(dataRate() * 300));
  function gbaseHtml() {
    const g = hub.gbase;
    if (!g) return "";
    return `<h4 class="side-title">Guild base</h4><p class="muted small">Donate ${fmt(giveCost())} Data to build shared upgrades for every member. Up to 10 donations a day.</p>
      ${Object.entries(GBASE).map(([k, [n, d]]) => { const b = g.b[k]; return `<div class="card"><div class="row spread"><b>${n} · Lv ${b.lv}/${b.max}</b><span class="good small">${d} each</span></div>${b.need ? `${bar(b.into / b.need)}<div class="row spread"><span class="muted small">${fmt(b.into)}/${fmt(b.need)}</span><button type="button" data-v="give:${k}">Donate</button></div>` : `<p class="good small">Complete</p>`}</div>`; }).join("")}
      ${g.donors.length ? `<p class="muted small">Top donors: ${g.donors.map((t) => `${esc(t.name)} ${fmt(t.pts)}`).join(" · ")}</p>` : ""}`;
  }
  function onPing5(r) {
    Y().perks = r.perks || {};
    (r.wish || []).forEach((h) => {
      if (Y().told.includes(h.id) || !catalog.species[h.species]) return;
      Y().told = [...Y().told, h.id].slice(-20);
      const msg = `★ ${catalog.species[h.species].name} is up for trade on the market!`;
      if (state.settings.notify) notify(msg); else toast(msg);
    });
  }

  // ---- Recap card ----
  const loadImg = (src) => new Promise((res) => { if (!src) return res(null); const i = new Image(); i.onload = () => res(i); i.onerror = () => res(null); i.src = src; });
  async function recap() {
    openModal("Recap card", `<p class="muted">Drawing your card…</p>`);
    const cv = document.createElement("canvas");
    cv.width = 1080; cv.height = 1350;
    const g = cv.getContext("2d");
    const bg = g.createLinearGradient(0, 0, 1080, 1350);
    bg.addColorStop(0, "#0b2a3a"); bg.addColorStop(0.5, "#141436"); bg.addColorStop(1, "#3a1450");
    g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350);
    g.strokeStyle = "rgba(93,255,194,0.08)"; g.lineWidth = 2;
    for (let i = 0; i < 1400; i += 60) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 1350); g.moveTo(0, i); g.lineTo(1080, i); g.stroke(); }
    g.strokeStyle = "#5dffc2"; g.lineWidth = 6; g.strokeRect(30, 30, 1020, 1290);
    const text = (t, x, y, size, color = "#fff", align = "center", weight = 800) => { g.font = `${weight} ${size}px Oxanium, Sora, sans-serif`; g.fillStyle = color; g.textAlign = align; g.fillText(t, x, y, 960); };
    const me = profile();
    text("DIGI RECLAIM", 540, 120, 44, "#5dffc2");
    text(me ? me.name : "Tamer", 540, 210, 84);
    text(titleName() || `Generation ${state.generation}`, 540, 265, 36, "#ffd27a", "center", 600);
    const team = (livePartners().length ? livePartners() : owned().slice(0, 6)).slice(0, 6);
    const imgs = await Promise.all(team.map((p) => loadImg(catalog.species[p.species].portrait)));
    const draw = (im, cx, cy, box) => { if (!im) return; const k = Math.min(box / im.width, box / im.height); g.drawImage(im, cx - (im.width * k) / 2, cy - (im.height * k) / 2, im.width * k, im.height * k); };
    const glow = g.createRadialGradient(540, 480, 20, 540, 480, 300); glow.addColorStop(0, "rgba(93,255,194,0.35)"); glow.addColorStop(1, "rgba(93,255,194,0)");
    g.fillStyle = glow; g.fillRect(200, 180, 680, 600);
    draw(imgs[0], 540, 470, 340);
    if (team[0]) text(partnerName(team[0]), 540, 690, 44);
    team.slice(1).forEach((p, i) => { const n = team.length - 1; draw(imgs[i + 1], 540 + (i - (n - 1) / 2) * 170, 800, 140); });
    const best = bestDepth();
    const sp = Y().best.fresh || Y().best.ng;
    const cells = [["BEST", best ? scoreText("best", best) : "—"], ["DISCOVERED", String(Object.keys(state.guide).length)], ["WINS", fmt(stat("wins"))], ["BOSSES", fmt(stat("bosses"))], ["POWER", fmt(teamPower())], sp ? ["FASTEST CLEAR", clock(sp)] : ["GENERATION", String(state.generation)]];
    cells.forEach(([k, v], i) => {
      const x = 90 + (i % 3) * 310; const y = 910 + Math.floor(i / 3) * 170;
      g.fillStyle = "rgba(255,255,255,0.08)"; g.fillRect(x, y, 280, 150);
      text(v, x + 140, y + 78, 54, "#ffd27a"); text(k, x + 140, y + 122, 24, "#b8c4d8", "center", 600);
    });
    text(location.host || "", 540, 1290, 24, "#8aa");
    const blob = await new Promise((r) => cv.toBlob(r, "image/png"));
    if (!blob) return openModal("Recap card", "<p>Couldn't create the image.</p>");
    if (recap.url) URL.revokeObjectURL(recap.url);
    recap.url = URL.createObjectURL(blob);
    recap.file = typeof File === "function" ? new File([blob], "digi-reclaim-recap.png", { type: "image/png" }) : null;
    const canShare = recap.file && navigator.canShare && navigator.canShare({ files: [recap.file] });
    openModal("Recap card", `<img class="recap" src="${recap.url}" alt="Recap card of your team and stats"><div class="row lacts">${canShare ? `<button type="button" class="primary" data-v="share">Share</button>` : ""}<a class="btnlink" href="${recap.url}" download="digi-reclaim-recap.png">Download</a></div>`);
  }

  // ---- Combined bonuses ----
  const arcWorlds = () => Math.floor(Y().arc / 5);
  const pow5 = () => (1 + syn("power") / 100) * (1 + arcWorlds() * 0.25) * (1 + perkG("forge") * 0.04) * (Y().boost > Date.now() ? 1.3 : 1);
  const inc5 = () => (1 + syn("income") / 100) * (1 + arcWorlds() * 0.5) * (1 + perkG("hall") * 0.05);

  function addMistake() {
    const now = Date.now();
    if (now < (state.mistakeAt || 0)) return;
    state.mistakeAt = now + 15000;
    livePartners().forEach((p) => { p.mistakes += 1; });
  }
  const slackWait = (p) => Math.max(0, Math.ceil(((Number(p.slackAt) || 0) - Date.now()) / 1000));
  const slackLabel = (p) => (slackWait(p) ? `Slack off again in ${slackWait(p)}s` : "Slack off · +1 care mistake, -3 Sync");
  function slackOff() {
    const p = livePartners()[0];
    if (!p || slackWait(p)) return;
    p.mistakes += 1;
    addSync(p, -3);
    p.slackAt = Date.now() + 20000;
    sfx("ko");
    saveNow();
    const top = $("modal-body").scrollTop;
    tryEvolve();
    $("modal-body").scrollTop = top;
    const b = $("slack-btn");
    if (b && b.scrollIntoView) b.scrollIntoView({ block: "nearest" });
  }

  function tick5(now) {
    checkUnlocks();
    lockUi();
    merchTick(now);
    if (profile() && !document.hidden && now - (tick5.c || 0) > 300000) { tick5.c = now; commSync().catch(() => {}); speedSend(); }
  }

  function extraAction5(cmd) {
    const [a, b] = cmd.split(":");
    const go = (fn) => socialDo(async () => { await fn(); await hubLoad(); });
    switch (a) {
      case "smart": return smartTeam();
      case "slack": return slackOff();
      case "arc": return startArc();
      case "game": return startGame(b);
      case "g5": if (game5 && game5.act) game5.act(Number(b)); return;
      case "merch": return openMerch();
      case "buy": return buyMerch(Number(b));
      case "wish": toggleWish(b); return openInfo(b);
      case "recap": return recap().catch(() => openModal("Recap card", "<p>Couldn't create the image.</p>"));
      case "share": return navigator.share({ files: [recap.file], title: "My Digi Reclaim team" }).catch(() => {});
      case "cat": hub.cat = b; return renderSide();
      case "comm": return go(async () => { const r = await api("o/community/claim", {}); grant(3 * r.n, 20 * r.n, r.n, "Community goal"); });
      case "give": {
        const cost = giveCost();
        if (state.data < cost) return toast(`You need ${fmt(cost)} Data.`);
        return go(async () => { state.data -= cost; try { const r = await api("o/gbase/give", { b }); sfx("buy"); toast(`Donated ${r.pts} points.`); saveNow(); } catch (e) { state.data += cost; throw e; } });
      }
      default: return undefined;
    }
  }

  function refreshDock() {
    const b = document.querySelector('.dock [data-drawer="events"]');
    const o = document.querySelector('.dock [data-drawer="online"]');
    if (o) o.classList.toggle("hint", alerts.n > 0 || !!alerts.invite);
    if (b) b.classList.toggle("hint", isOpen("events") && (!state.egg && ((isOpen("battle") && state.dailyDone !== today()) || calReady() || misReady() || alliesReady().length > 0)) || state.trips.some((t) => Date.now() >= t.end) || !!(state.breed && Date.now() >= state.breed.end));
  }

  function bind() {
    bindHold();
    $("hatch-btn").onclick = hatch;
    $("egg-visual").onclick = hatch;
    $("drawer-close").onclick = () => setDrawer(false);
    $("drawer-backdrop").onclick = () => setDrawer(false);
    $("settings-btn").onclick = () => {
      openModal("Settings", `
        <label><input type="checkbox" id="set-mute" ${state.settings.mute ? "checked" : ""}/> Mute</label><br>
        <label>Numbers <select id="set-num"><option value="short">Short</option><option value="scientific">Scientific</option></select></label><br>
        <label><input type="checkbox" id="set-prestige" ${state.settings.confirmPrestige ? "checked" : ""}/> Confirm prestige</label><br>
        <label><input type="checkbox" id="set-pause" ${state.settings.paused ? "checked" : ""}/> Pause</label><br>
        <label><input type="checkbox" id="set-retry" ${state.settings.autoRetry ? "checked" : ""}/> Auto-retry bosses</label><br>
        <label><input type="checkbox" id="set-special" ${state.settings.autoSpecial ? "checked" : ""}/> Auto Special</label><br>
        <label><input type="checkbox" id="set-scenes" ${state.settings.skipScenes ? "checked" : ""}/> Skip digivolution scenes</label>
<br>${prefsHtml()}
        <p><button type="button" class="primary" data-x="cloud">Cloud save</button></p>
        <p><button type="button" id="export-save">Export save</button> <button type="button" id="import-save">Import save</button></p>
        <textarea id="save-box" style="width:100%;height:80px"></textarea>
        <p class="muted small">Vaccine beats Virus, Virus beats Data, Data beats Vaccine.</p>
        <button type="button" class="danger" data-act="new-game">New game</button>
      `);
      $("set-num").value = state.settings.numbers;
      bindPrefs();
      $("set-retry").onchange = (e) => { state.settings.autoRetry = e.target.checked; saveNow(); };
      $("set-special").onchange = (e) => { state.settings.autoSpecial = e.target.checked; saveNow(); };
      $("set-mute").onchange = (e) => { state.settings.mute = e.target.checked; syncAudio(); saveNow(); };
      $("set-scenes").onchange = (e) => { state.settings.skipScenes = e.target.checked; saveNow(); };
      $("set-num").onchange = (e) => { state.settings.numbers = e.target.value; saveNow(); };
      $("set-prestige").onchange = (e) => { state.settings.confirmPrestige = e.target.checked; saveNow(); };
      $("set-pause").onchange = (e) => { state.settings.paused = e.target.checked; saveNow(); };
      $("export-save").onclick = () => { $("save-box").value = DigiSave.exportSave(state); };
      $("import-save").onclick = () => {
        try {
          applySave(DigiSave.importSave($("save-box").value));
        } catch (err) {
          openModal("Import failed", "<p>That save string could not be read.</p>");
        }
      };
    };
    $("modal-close").onclick = closeModal;
    document.body.addEventListener("input", onFilter);
    document.body.addEventListener("change", onCardInput);
    document.addEventListener("keydown", (e) => {
      if (!scene) return;
      if (e.key === "Escape") skipScene();
      else if (scene.choosing) return;
      else if (e.key === " " || e.key === "Enter") { e.preventDefault(); nextBeat(); }
    });
    document.body.addEventListener("click", (event) => {
      if (stopHold.until > Date.now() && event.target.closest('[data-act="click"], [data-partner], #foe')) { stopHold.until = 0; return; }
      placeDecor(event);
      const partnerHit = event.target.closest("[data-partner], #foe");
      if (partnerHit && !event.target.closest("button")) {
        clickPartner();
        return;
      }
      const chip = event.target.closest(".party-chip[data-drawer]");
      if (chip) return setDrawer(true, "party");
      const t = event.target.closest("button");
      if (!t || t.disabled) return;
      const d = t.dataset;
      const gate5 = d.drawer || d.tab;
      if ((gate5 === "events" || gate5 === "online" || gate5 === "prestige") && !isOpen(gate5)) return toast("🔒 " + lockText(gate5));
      if (d.v) extraAction5(d.v);
      if (tipShown && t.classList.contains("tip-target") && tipShown !== "attack") clearTip(true);
      if (d.act !== "click") sfx("click");
      if (d.x) extraAction(d.x);
      if (d.y) extraAction2(d.y);
      if (d.z) extraAction3(d.z);
      if (d.w) extraAction4(d.w);
      if (d.tab === "online" || d.drawer === "online") refreshSocial();
      if (d.equip) equipChip(d.uid, d.equip);
      if (d.inspect) inspect(d.inspect);
      if (d.zone) travel(d.zone);
      if (d.travel) travel(d.travel);
      if (d.drawer) { closeModal(); setDrawer(true, d.drawer); }
      if (d.tab) { activeTab = d.tab; renderSide(); }
      if (d.act === "click") clickPartner();
      if (d.act === "evolve") tryEvolve();
      if (d.evolveIndex) applyEvolve(Number(d.evolveIndex));
      if (d.act === "reset-path") pathReset();
      if (d.act === "confirm-reset") confirmReset();
      if (d.act === "train") train(false);
      if (d.act === "train-max") train(true);
      if (d.act === "push") pushOn();
      if (d.act === "prev-level") stepLevel(-1);
      if (d.act === "next-level") stepLevel(1);
      if (d.act === "close") closeModal();
      if (d.act === "scan") scanZone();
      if (d.convert) askConvert(d.convert);
      if (d.keep) convert(d.keep);
      if (d.feed) feed(d.feed);
      if (d.hunt) hunt(d.hunt);
      if (d.perk) buyPerk(d.perk);
      if (d.fuse) fuse(Number(d.fuse));
      if (d.act === "special") useSpecial();
      if (d.act === "front") toFront();
      if (d.act === "daily") openDaily();
      if (d.act === "daily-go") startDaily();
      if (d.act === "new-game") askNewGame();
      if (d.act === "new-game-go") newGame();
      if (d.act === "talk") talk();
      if (d.talk) resolveTalk(d.talk);
      if (d.act === "clean") clean(false);
      if (d.act === "clean-all") clean(true);
      if (d.build) buyBuilding(d.build, false);
      if (d.buildMax) buyBuilding(d.buildMax, true);
      if (d.lead) movePartner("lead", d.lead);
      if (d.store) movePartner("store", d.store);
      if (d.withdraw) movePartner("withdraw", d.withdraw);
      if (d.job) {
        const p = state.partners.find((x) => x.uid === d.uid);
        if (p) p.job = d.job;
        saveNow();
        render();
      }
      if (d.act === "buy-slot") buySlot();
      if (d.act === "burst" && state.energy >= 8) {
        state.energy -= 8;
        state.burstUntil = Date.now() + 15000;
        toast("Burst! 2.5x Data and 1.5x damage for 15 seconds.");
        renderResources();
      }
      if (d.act === "transfer") transfer();
      if (d.act === "world-reset") worldReset();
    });
  }

  async function boot() {
    try {
      catalog = await DigiCatalog.loadCatalog();
    } catch (err) {
      document.body.innerHTML = "<p style='padding:24px'>Digi Reclaim needs the packed animation folder at assets/animations, served over HTTP.</p>";
      return;
    }
    const saved = DigiSave.load();
    state = saved ? { ...defaultState(), scanV2: false, audioV1: false, ...saved } : defaultState();
    if (!state.zones) state = defaultState();
    normalizeState();
    if (!state.egg && (!state.partners || !state.partners.length)) {
      state.egg = true;
      state.started = false;
    }
    rememberOwned();
    window.addEventListener("resize", () => requestAnimationFrame(placeLeadPlate));
    window.addEventListener("digi-field-layout", () => placeLeadPlate());
    setInterval(() => {
      if (document.querySelector(".partner-card.lead canvas.digimon-sprite")) placeLeadPlate();
    }, 1000);
    bind();
    syncAudio();
    window.addEventListener("pagehide", () => saveNow());
    document.addEventListener("visibilitychange", () => { if (document.hidden) saveNow(); });
    setupInstall();
    if (!state.seenOpening) {
      state.seenOpening = true;
      openModal("Digi Reclaim", "<p>You arrive as a Tamer. File Island is drowning in Virus, and one Digi-Egg is left in the static. Hatch it and your partner will fight on its own. Tap to attack, train, and digivolve. Each zone has 5 levels, and each level ends in a boss.</p>");
    } else catchUp();
    render();
    setInterval(tick, 250);
  }

  boot();
})();
