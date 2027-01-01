(function () {
  const $ = (id) => document.getElementById(id);
  const fmt = (v) => DigiNumbers.format(v, state.settings.numbers);
  const STAGE_MULT = { baby: 1, baby2: 12, rookie: 180, champion: 3200, ultimate: 72000, mega: 2100000, ultra: 25000000, armor: 4800, hybrid: 90000, unknown: 40 };
  const STAGE_POWER = { baby: 10, baby2: 30, rookie: 100, champion: 300, ultimate: 1000, mega: 3000, ultra: 8000, armor: 400, hybrid: 1200, unknown: 50 };
  const LINE = ["baby", "baby2", "rookie", "champion", "ultimate", "mega", "ultra"];
  const NEXT_STAGE = { baby: "baby2", baby2: "rookie", rookie: "champion", champion: "ultimate", ultimate: "mega", mega: "ultra" };
  // What a partner needs to reach each stage. Wins count only in the current form.
  const GATES = {
    baby2: { cost: 80, sync: 15, wins: 0, levels: 0 },
    rookie: { cost: 4000, sync: 25, wins: 10, levels: 2 },
    champion: { cost: 100000, sync: 40, wins: 30, levels: 6 },
    ultimate: { cost: 3000000, sync: 55, wins: 60, levels: 11 },
    mega: { cost: 120000000, sync: 70, wins: 100, levels: 16 },
    ultra: { cost: 6000000000, sync: 90, wins: 150, levels: 25 },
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

  const ZONES = [
    { id: "file", name: "File Island", short: "File", unlock: true, bias: "data", wild: ["baby2", "rookie"], boss: "devimon", par: [6, 160], foes: ["baby", "baby2", "rookie"], minibosses: ["kuwagamon", "shellmon", "meramon", "ogremon"], natives: ["botamon", "agumon", "gabumon", "patamon", "piyomon", "tailmon", "palmon", "tentomon", "gomamon"] },
    { id: "coast", name: "Folder Coast", short: "Coast", unlock: false, bias: "code", wild: ["champion"], boss: "dragomon", par: [300, 1500], foes: ["rookie", "champion"], minibosses: ["coelamon", "seadramon", "gesomon", "ebidramon"], natives: ["gomamon", "ikkakumon", "seadramon", "whamon", "scorpiomon"] },
    { id: "server", name: "Server Continent", short: "Server", unlock: false, bias: "energy", wild: ["champion", "ultimate"], boss: "machinedramon", par: [3000, 15000], foes: ["champion", "ultimate"], minibosses: ["kokatorimon", "tankmon", "datamon", "megadramon"], natives: ["greymon", "garurumon", "angemon", "kabuterimon", "birdramon", "togemon", "andromon", "datamon"] },
    { id: "gear", name: "Gear Savannah", short: "Gear", unlock: false, bias: "code", wild: ["ultimate"], boss: "piedmon", par: [30000, 160000], foes: ["ultimate", "mega"], minibosses: ["triceramon", "mammothmon", "skullgreymon", "puppetmon"], natives: ["metalgreymon", "weregarurumon", "angewomon", "lillymon", "etemon", "okuwamon"] },
    { id: "dark", name: "Dark Area", short: "Dark", unlock: false, bias: "energy", wild: ["mega"], boss: "venommyotismon", par: [240000, 700000], foes: ["ultimate", "mega"], minibosses: ["phantomon", "myotismon", "ladydevimon", "marinedevimon"], natives: ["wargreymon", "metalgarurumon", "magnadramon", "myotismon", "ladydevimon", "skullgreymon"] },
    { id: "kernel", name: "Kernel Depths", short: "Kernel", unlock: false, bias: "data", wild: ["mega"], boss: "apocalymon", par: [1000000, 4000000], foes: ["mega"], minibosses: ["barbamon", "lilithmon", "creepymon", "millenniummon"], natives: ["rapidmon", "seraphimon", "gallantmon", "alphamon", "imperialdramondragonmode"] },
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
      settings: { mute: true, numbers: "short", confirmPrestige: true, paused: false },
      goals: {},
      stats: { wins: 0, losses: 0, recruits: 0, peak: 0, rift: 0, bestRift: 0 },
      trophies: {},
      claimed: {},
      scanV2: true,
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
    ["goals", "trophies", "claimed", "guide", "scans", "buildings"].forEach((k) => { state[k] = state[k] || {}; });
    state.partners = (state.partners || []).filter(Boolean).map(normalizePartner);
    state.bank = (state.bank || []).filter(Boolean).map(normalizePartner);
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
    if (p.job === "striker") v *= 1.15;
    return v;
  }

  function globalMult() {
    return (1 + state.crests * 0.25) * (1 + state.kernel * 0.5) * (1 + bossesDown() * 0.25)
      * (1 + (built("digifarm") + built("node")) * 0.1) * (1 + state.stats.rift * 0.1) * (1 + Math.min(30, state.run.best) * 0.04)
      * (1 + Math.min(1, Math.floor(Object.keys(state.guide).length / 10) * 0.05));
  }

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
    return rate;
  }

  function energyRate() {
    return 0.3 + livePartners().filter((p) => p.job === "guard").length * 0.08;
  }

  function syncRate(p) {
    return 0.06 * (1 + built("hatchery") * 0.15) * (p.job === "scout" ? 1.5 : 1);
  }

  function addSync(p, n) {
    p.sync = Math.max(0, Math.min(100, p.sync + n));
  }

  function partnerPower(p) {
    let v = (STAGE_POWER[tierOf(p)] || 10) * (1 + p.sync / 100) * (1 + p.aptitude / 100) * (1 + (p.talent || 0) / 100);
    if (p.job === "guard") v *= 1.25;
    if (p.job === "striker") v *= 1.15;
    return v;
  }

  function teamPower() {
    return livePartners().reduce((sum, p) => sum + partnerPower(p), 0) * Math.pow(TRAIN_GAIN, state.run.train) * (1 + built("arena") * 0.1) * (1 + state.kernel * 0.2);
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
    $("modal").classList.remove("hidden");
    document.body.classList.add("modal-open");
    mountModalSprites();
  }

  function closeModal() {
    clearModalSprites();
    $("modal").classList.add("hidden");
    document.body.classList.remove("modal-open");
  }

  async function mountSprites() {
    const token = ++mountToken;
    sprites.forEach((s) => s.destroy && s.destroy());
    sprites = [];
    const hosts = [...document.querySelectorAll("#partner-stage [data-sprite]"), ...document.querySelectorAll("#party-rail [data-sprite]")];
    const mounted = await Promise.all(hosts.map(async (host) => {
      const id = host.getAttribute("data-sprite");
      if (!id || !window.DigimonAnimations) return null;
      try {
        const sprite = await DigimonAnimations.create(host, id, { loop: host.getAttribute("data-loop") || "idle", facing: host.closest("#partner-stage") ? "right" : "left" });
        if (token !== mountToken) { sprite.destroy(); return null; }
        const personality = host.getAttribute("data-personality");
        if (personality && sprite.setPersonality) sprite.setPersonality(personality);
        return sprite;
      } catch (err) {
        host.textContent = id;
        return null;
      }
    }));
    if (token !== mountToken) { mounted.forEach((s) => s && s.destroy()); return; }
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
    $("resources").innerHTML = [
      ["data", "Data", state.data, dataRate()],
      ["code", "Code", state.code, codeRate()],
      ["energy", "Energy", state.energy, energyRate()],
    ].map(([cls, label, value, rate]) => (
      `<button type="button" class="res ${cls}" data-inspect="${cls}"><span>${label}</span><strong>${fmt(value)}</strong><em>${fmt(rate)}/s</em></button>`
    )).join("");
    const seen = Object.keys(state.guide).length;
    const total = Object.keys(catalog.species).length;
    const fileNatives = ZONES[0].natives.filter((id) => catalog.species[catalog.resolve(id) || id]);
    const fileSeen = fileNatives.filter((id) => state.guide[catalog.resolve(id) || id]).length;
    $("guide-count").textContent = `Field Guide ${seen} / ${total} · File Island ${fileSeen}/${fileNatives.length || 0}`;
    $("weather-line").textContent = state.weather.text || "";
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
    $("zone-map").innerHTML = ZONES.map((zone, index) => {
      const z = state.zones[zone.id];
      return `<button type="button" class="zone ${state.zoneId === zone.id ? "active" : ""} ${z.unlocked ? "" : "locked"} ${z.rivalDown ? "cleared" : ""}" data-zone="${zone.id}" title="${zone.name}${z.unlocked ? "" : " (sealed)"}">
        <i class="zone-index">${index + 1}</i>
        <span class="zone-copy">
          <strong><span class="zone-full">${zone.name}</span><span class="zone-short">${zone.short}</span></strong>
          <span class="muted">${z.unlocked ? zone.bias + " field" : "Sealed"}</span>
          <span class="virus"><i style="width:${Math.min(100, z.virus)}%"></i></span>
        </span>
      </button>`;
    }).join("");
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
      window.DigiField.setZone(zone.id);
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
      document.body.classList.toggle("has-party", partners.length > 1);
      $("party-rail").innerHTML = partners.slice(1).map((p) => `
        <div class="party-chip" data-drawer="party" title="Open party">
          <div class="sprite-box" data-sprite="${p.species}" data-personality="${p.personality}" data-loop="idle"></div>
          <strong>${partnerName(p)}</strong><span>${tierName(tierOf(p))}</span>
        </div>`).join("");
    }
    const dockParty = document.querySelector('.dock [data-drawer="party"]');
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
          <span class="sync"><b style="width:${Math.max(6, Math.min(100, p.sync))}%"></b></span>
        </div>
      </article>`).join("")}</div>`;
    const lead = livePartners()[0];
    const final = lead && !nextTier(lead);
    $("stage-actions").innerHTML = `
      <button type="button" class="primary" data-act="click">Attack</button>
      <button type="button" data-act="evolve" class="${canEvolve(lead) ? "hint" : ""}" ${lead ? "" : "disabled"}>${final ? "Max form" : "Digivolve"}</button>
      <button type="button" data-act="reset-path" ${lead && resetTarget(lead) ? "" : "disabled"}>Path Reset</button>
      <button type="button" data-act="buy-slot">Slot ${state.slots}/6</button>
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
    if (gate.wins) checks.push({ label: `${gate.wins} wins in this form`, have: p.wins, ok: p.wins >= gate.wins });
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
      return { label: `${need} care mistake${need > 1 ? "s" : ""} (${p.mistakes}/${need})`, ok: p.mistakes >= need, tip: true };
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
    const head = `<div class="mon-head">${portrait(p.species)}<div>
      <h3>${partnerName(p)} ${!banked && i === 0 ? `<span class="tag">Lead</span>` : ""}</h3>
      <p class="muted">${tierName(tierOf(p))} · ${p.attribute} · Power ${fmt(partnerPower(p))}${p.talent ? ` · <span class="good">+${p.talent}% scan bonus</span>` : ""}</p>
      <p class="muted">Sync ${Math.floor(p.sync)} · Wins ${p.wins}${gate && gate.wins ? "/" + gate.wins : ""} · Mistakes ${p.mistakes}</p>
    </div></div>`;
    if (banked) {
      const full = livePartners().length >= state.slots;
      return `<div class="card">${head}<div class="row"><button type="button" data-withdraw="${p.uid}" ${state.egg ? "disabled" : ""}>${full ? "Swap with lead" : "Add to party"}</button></div></div>`;
    }
    return `<div class="card">${head}
      <div class="row jobs">${JOBS.map((job) => `<button type="button" class="${p.job === job ? "active" : ""}" data-job="${job}" data-uid="${p.uid}" title="${JOB_INFO[job]}">${job}</button>`).join("")}</div>
      <p class="muted small">${JOB_INFO[p.job]}</p>
      <div class="row">
        ${i > 0 ? `<button type="button" data-lead="${p.uid}">Make lead</button>` : ""}
        ${livePartners().length > 1 ? `<button type="button" data-store="${p.uid}">Send to DigiBank</button>` : ""}
      </div></div>`;
  }

  function renderSide() {
    document.querySelectorAll("#side-tabs button").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === activeTab));
    if (activeTab === "party") {
      const goals = goalList().filter((g) => !g.done).slice(0, 3);
      $("side-body").innerHTML = `
        <h4 class="side-title">Party ${livePartners().length}/${state.slots}</h4>
        ${livePartners().map((p, i) => partnerCard(p, i, false)).join("") || `<p class="muted">Hatch your egg first.</p>`}
        <h4 class="side-title">DigiBank · ${state.bank.length}</h4>
        ${state.bank.map((p, i) => partnerCard(p, i, true)).join("") || `<p class="muted">Recruits wait here when your party is full.</p>`}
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
      const found = all.filter((id) => state.guide[id]).sort((a, b) => (state.scans[b] || 0) - (state.scans[a] || 0));
      const items = [...found, ...all.filter((id) => !state.guide[id]).slice(0, Math.max(0, 80 - found.length))];
      $("side-body").innerHTML = `<p class="muted small">Discovered ${found.length} of ${all.length}. Every 10 discoveries add 5% Data income, up to 100%.</p>
        <p class="muted small">Each encounter adds scan data: Baby 5%, Rookie 4%, Champion 3%, Ultimate 2%, Mega 1%. Convert from 100%. Waiting up to 200% gives up to +50% power and income.</p>
        <div class="guide-grid">${items.map((id) => {
          if (!state.guide[id]) return `<div class="guide-item unknown">??????<br>0%</div>`;
          const spec = catalog.species[id];
          const scan = Math.floor(state.scans[id] || 0);
          return `<div class="guide-item ${scan >= 100 ? "ready" : ""}">${portrait(id)}<strong>${spec.name}</strong>
            <span class="scan-bar"><i style="width:${Math.min(100, scan)}%"></i><b style="width:${Math.max(0, scan - 100)}%"></b></span>
            <span>${scan}% scan</span>
            ${scan >= 100 ? `<button type="button" data-convert="${id}" ${state.egg ? "disabled" : ""}>Convert${convertBonus(scan) ? ` +${convertBonus(scan)}%` : ""}</button>` : ""}</div>`;
        }).join("")}</div>`;
    } else if (activeTab === "build") {
      $("side-body").innerHTML = BUILDINGS.map((b) => {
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
      $("side-body").innerHTML = `<div class="card">
        <h3>Generation ${state.generation}</h3>
        <p>Legacy Crests ${state.crests} <span class="muted">(+25% Data each)</span></p>
        <p class="muted small">Resets Data, Code, buildings, and zones. Your Digimon are reborn at the start of their lines with bonus aptitude and wait in the DigiBank. Discoveries stay.</p>
        <button type="button" class="primary" data-act="transfer" ${ready ? "" : "disabled"}>${ready ? `Transfer for +${payout} Crests` : `Clear 2 zones (${bossesDown()}/2)`}</button>
      </div>
      <div class="card">
        <h3>World ${state.world}</h3>
        <p>Kernel ${state.kernel} <span class="muted">(+50% Data, +20% power each)</span></p>
        <p class="muted small">Trades your Crests and generations for Kernel. Requires generation 3 and the Kernel Depths boss defeated in this run.</p>
        <button type="button" data-act="world-reset" ${canWorldReset() ? "" : "disabled"}>${canWorldReset() ? `World Reset for +${state.generation} Kernel` : "World Reset locked"}</button>
      </div>`;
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
    let top = 0;
    let found = false;
    try {
      const pixels = canvas.getContext("2d").getImageData(0, 0, canvas.width, canvas.height).data;
      for (let y = 0; y < canvas.height && !found; y += 1) {
        for (let x = 0; x < canvas.width; x += 1) {
          if (pixels[(y * canvas.width + x) * 4 + 3] > 28) {
            top = y;
            found = true;
            break;
          }
        }
      }
    } catch (err) {
      return;
    }
    if (!found) {
      placeLeadPlate.tries = (placeLeadPlate.tries || 0) + 1;
      if (placeLeadPlate.tries < 24) requestAnimationFrame(placeLeadPlate);
      return;
    }
    placeLeadPlate.tries = 0;
    const canvasBox = canvas.getBoundingClientRect();
    const cardBox = card.getBoundingClientRect();
    const visualTop = canvasBox.top + (top / canvas.height) * canvasBox.height;
    plate.style.top = Math.round(visualTop - cardBox.top - plate.offsetHeight - 22) + "px";
    plate.style.bottom = "auto";
  }

  function inspect(kind) {
    const lines = livePartners().map((p) => `${partnerName(p)}: ${tierName(tierOf(p))}, Sync ${Math.round(p.sync)}, ${p.job}`);
    openModal(kind.toUpperCase() + " inspector", `<p>Current rate ${fmt(kind === "data" ? dataRate() : kind === "code" ? codeRate() : energyRate())}/s</p><p>${lines.join("<br>") || "No partners yet."}</p><p>Total bonus x${globalMult().toFixed(2)} · Weather ${state.weather.text}</p>`);
  }

  function hatch() {
    const id = catalog.starterEgg();
    state.egg = false;
    state.started = true;
    const partner = makePartner(id);
    state.partners = [partner];
    markGuide(id);
    addLicense(2);
    saveNow();
    render();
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
    combo = now < comboUntil ? combo + 1 : 1;
    comboUntil = now + 900;
    state.data += dataRate() * 0.2 + state.clickPower * Math.min(combo, 20);
    livePartners().forEach((p) => addSync(p, 0.05 * (1 + built("hatchery") * 0.15)));
    if (combo >= 5) state.goals.combo = true;
    if (sprites[0] && !evolving) sprites[0].play("attack");
    if (!evolving) hitFoe(teamPower() * 0.25 * damageMult(), false);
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
      openModal("Final form", `<p>${partnerName(lead)} has reached the end of its line. Some Megas can go further into a Mega+ form. Use Path Reset to explore another branch, or raise another partner.</p>`);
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
      ${hidden ? `<p class="muted evo-note">Digimon you have never met stay hidden until you digivolve into them or find them in the wild.</p>` : ""}
      ${tip ? `<p class="muted evo-note">Care mistakes come from lost fights and from staying where Virus is above 60.</p>` : ""}`);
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
    closeModal();
    lead.path = [...(lead.path || []), { species: lead.species, stage: lead.stage }];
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
    if (sprites[0]) await Promise.race([sprites[0].play("evolve_out"), new Promise((done) => setTimeout(done, 3000))]);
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
    p.path = (p.path || []).slice(0, -1);
    p.ultra = !!(p.ultra && p.path.length && catalog.species[p.path[p.path.length - 1].species].stage === "mega");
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
      ${near.length ? `<ul class="checks near">${near.map((id) => `<li><span>${catalog.species[id].name}</span><span>${Math.floor(state.scans[id])}%</span></li>`).join("")}</ul>` : ""}
      <p><button type="button" data-drawer="guide">Open Guide</button></p>`);
  }

  function recruit(p) {
    const name = partnerName(p);
    const joined = livePartners().length < state.slots;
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
      const got = addScan(id, scanRate(id) * 3);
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

  function foeAt(depth) {
    const info = depthInfo(depth);
    const stages = info.rift ? ["mega"] : info.zone.foes;
    const stage = stages[Math.min(stages.length - 1, Math.floor((info.level / LEVELS) * stages.length))];
    const lead = livePartners()[0];
    if (lead && Math.random() < 0.15) {
      const near = catalog.branchesFor(lead.species).filter((id) => catalog.species[id].stage === stage);
      if (near.length) return near[Math.floor(Math.random() * near.length)];
    }
    const key = info.zi + stage;
    if (!zonePools[key]) {
      const all = catalog.byStage[stage];
      const natives = info.zone.natives.map((id) => catalog.resolve(id)).filter((id) => id && catalog.species[id].stage === stage);
      const extra = all.filter((s, i) => i % 6 === info.zi).map((s) => s.id);
      zonePools[key] = [...new Set([...natives, ...extra])];
    }
    // Each level has a small fixed group, so repeat encounters build up scan data.
    const pool = zonePools[key];
    const size = Math.min(4, pool.length);
    return pool[((info.level * 3) + Math.floor(Math.random() * size)) % pool.length];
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

  function trainCost(n = state.run.train) {
    return 15 * Math.pow(10, (n / TRAIN_PER_LEVEL) * 0.27);
  }

  function train(max) {
    let bought = 0;
    while (state.run.train < trainCap() && state.data >= trainCost()) {
      state.data -= trainCost();
      state.run.train += 1;
      bought += 1;
      if (!max || bought >= 50) break;
    }
    if (!bought) {
      toast(state.run.train >= trainCap() ? "Training is capped for now. Clear the next level to raise the cap." : `Training costs ${fmt(trainCost())} Data.`);
      return;
    }
    if (sprites[0]) sprites[0].play("buff");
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

  function spawnFoe() {
    clearFoe();
    if (state.egg || !livePartners().length) return;
    const run = state.run;
    const boss = run.kills >= KILLS && !run.farm && run.depth === run.best;
    const info = depthInfo(run.depth);
    const final = boss && !info.rift && info.level === LEVELS - 1;
    const hp = parPower(run.depth) * (boss ? BOSS_TIME * (final ? 1.25 : 1) : FOE_SECONDS * (0.85 + run.kills % KILLS * 0.075));
    // An abandoned encounter comes back without paying scan data twice.
    const slotKey = run.depth + (boss ? "b" : "f");
    run.pending = run.pending || {};
    const held = run.pending[slotKey];
    const foeId = held && catalog.species[held] ? held : boss ? bossAt(run.depth) : foeAt(run.depth);
    const gained = held ? 0 : addScan(foeId, scanRate(foeId));
    run.pending[slotKey] = foeId;
    if (!held) DigiSave.save(state);
    fight = { id: foeId, slotKey, gained, boss, final, hp, max: hp, time: 0, limit: boss ? BOSS_TIME : FOE_TIME, swing: 0.6, dead: 0 };
    const host = $("foe-sprite");
    const token = foeToken;
    $("foe").classList.toggle("boss", boss);
    $("foe").classList.remove("down");
    $("foe-name").textContent = (boss ? "Boss · " : "") + catalog.species[fight.id].name;
    if (window.DigimonAnimations) {
      DigimonAnimations.create(host, fight.id, { loop: "battle_idle", facing: "left" }).then((s) => {
        if (token !== foeToken) s.destroy();
        else foeSprite = s;
      }).catch(() => {});
    }
    refreshCombatUi();
  }

  function hitFoe(amount, big) {
    if (!fight || fight.dead) return;
    fight.hp = Math.max(0, fight.hp - amount);
    floatGain(fmt(amount), big ? "hit big" : "hit");
    const el = $("foe");
    el.classList.remove("struck");
    void el.offsetWidth;
    el.classList.add("struck");
    if (fight.hp <= 0) winFight();
  }

  function winFight() {
    const run = state.run;
    const f = fight;
    f.dead = 0.9;
    delete run.pending[f.slotKey];
    $("foe").classList.add("down");
    if (foeSprite) foeSprite.play("ko");
    const rate = Math.max(1, dataRate());
    const behind = Math.max(0.2, 1 - (run.best - run.depth) * 0.15);
    const data = rate * (f.boss ? 60 : 3 * behind);
    const code = Math.max(0.5, codeRate()) * (f.boss ? 60 : 3 * behind);
    state.data += data;
    state.code += code;
    state.stats.wins += 1;
    if (state.weather.id === "virus-energy") state.energy = Math.min(99, state.energy + 1);
    const z = state.zones[state.zoneId];
    z.virus = Math.max(0, z.virus - (f.boss ? 10 : 0.3));
    livePartners().forEach((p) => { p.wins += 1; addSync(p, f.boss ? 3 : 0.15); });
    floatGain("+" + fmt(data), "loot");
    if (!f.boss) {
      if (run.depth === run.best && run.kills < KILLS) run.kills += 1;
      return;
    }
    markGuide(f.id);
    const info = depthInfo(run.depth);
    run.best += 1;
    run.kills = 0;
    run.farm = false;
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
      toast(`Level ${depthName(run.best - 1)} cleared! +${fmt(data)} Data. On to ${depthName(run.depth)}.`);
    }
    saveNow();
  }

  function loseFight() {
    const run = state.run;
    const f = fight;
    state.stats.losses += 1;
    delete run.pending[f.slotKey];
    const now = Date.now();
    if (now >= (state.mistakeAt || 0)) {
      state.mistakeAt = now + 30000;
      livePartners().forEach((p) => { p.mistakes += 1; });
    }
    if (sprites[0]) sprites[0].play("defeat");
    if (f.boss) {
      run.farm = true;
      toast(`${catalog.species[f.id].name} held out. Your team will farm this level. Train up, then challenge again.`);
    } else {
      const info = depthInfo(run.depth);
      run.farm = true;
      if (run.depth > 0) {
        run.depth -= 1;
        const back = depthInfo(run.depth);
        if (back.zi !== info.zi) {
          state.zoneId = back.zone.id;
          livePartners().forEach((p) => { p.zoneId = back.zone.id; });
          renderMap();
        }
        toast(`Too strong! Falling back to farm ${depthName(run.depth)}.`);
      } else {
        toast("That one got away. Train to hit harder.");
      }
    }
    spawnFoe();
  }

  function combatTick(dt) {
    if (state.egg || evolving) return;
    if (!fight) { spawnFoe(); return; }
    if (fight.dead) {
      fight.dead -= dt;
      if (fight.dead <= 0) spawnFoe();
      return;
    }
    // Hold the boss clock while a menu covers the fight.
    const covered = !$("modal").classList.contains("hidden");
    if (covered && fight.boss) return;
    fight.time += dt;
    fight.swing += dt;
    if (fight.swing >= 1) {
      fight.swing -= 1;
      const crit = Math.random() < 0.1 + 0.1 * Math.min(3, livePartners().filter((p) => p.job === "scout").length);
      const dmg = teamPower() * damageMult() * (0.9 + Math.random() * 0.2) * (crit ? 1.8 : 0.91);
      if (sprites[0] && !covered) sprites[0].play(crit ? "special" : "attack");
      if (foeSprite && !covered && Math.random() < 0.35) foeSprite.play("attack");
      hitFoe(dmg, crit);
    }
    if (fight && !fight.dead && fight.time >= fight.limit) loseFight();
    refreshCombatUi();
  }

  function pushOn() {
    const run = state.run;
    if (state.egg) return;
    if (fight && fight.boss && !fight.dead) {
      run.farm = true;
      toast("Retreated to farm this level.");
      spawnFoe();
      return;
    }
    if (run.depth < run.best) {
      run.depth = run.best;
      run.farm = false;
      const info = depthInfo(run.depth);
      state.zoneId = info.zone.id;
      livePartners().forEach((p) => { p.zoneId = info.zone.id; });
      renderMap();
      spawnFoe();
      return;
    }
    if (run.kills < KILLS) {
      run.farm = false;
      toast(`Defeat ${KILLS - run.kills} more to face ${catalog.species[bossAt(run.depth)].name}.`);
      refreshCombatUi();
      return;
    }
    if (run.farm) {
      run.farm = false;
      spawnFoe();
    }
  }

  function stepLevel(dir) {
    const run = state.run;
    const info = depthInfo(run.depth);
    const next = Math.max(info.zi * LEVELS, Math.min(maxDepthIn(info.zi), run.depth + dir));
    if (next === run.depth) return;
    run.depth = next;
    run.farm = next < run.best;
    spawnFoe();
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
    const info = depthInfo(run.depth);
    const front = run.depth === run.best;
    setText($("track-level"), info.rift ? depthName(run.depth) : `Level ${depthName(run.depth)}`);
    const pips = [...$("track-pips").children];
    pips.forEach((pip, i) => {
      pip.classList.toggle("done", !front || i < run.kills);
      pip.classList.toggle("now", front && i === run.kills && !(i === KILLS && run.farm));
    });
    const power = teamPower();
    const need = parPower(run.best) * (depthInfo(run.best).level === LEVELS - 1 && !depthInfo(run.best).rift ? 1.25 : 1);
    setText($("track-info"), `${run.farm || !front ? "Farming · " : ""}Power ${fmt(power)} · Boss needs ~${fmt(need)}`);
    $("track-prev").disabled = run.depth <= info.zi * LEVELS;
    $("track-next").disabled = run.depth >= maxDepthIn(info.zi);
    $("foe-fill").style.width = (fight.hp / fight.max) * 100 + "%";
    setText($("foe-scan"), `Scan ${Math.floor(state.scans[fight.id] || 0)}%${fight.gained ? ` (+${fight.gained}%)` : ""}`);
    $("foe-scan").classList.toggle("good", (state.scans[fight.id] || 0) >= 100);
    const cb = $("convert-btn");
    if (cb) {
      const ready = readyScans().length;
      setText(cb, ready ? `Convert ${ready}` : "Convert");
      cb.classList.toggle("hint", ready > 0);
    }
    setText($("foe-hp"), `${fmt(Math.ceil(fight.hp))} HP`);
    const left = Math.max(0, Math.ceil(fight.limit - fight.time));
    setText($("foe-time"), fight.boss || fight.time > 5 ? `${left}s` : "");
    $("foe-clock").style.width = (1 - Math.min(1, fight.time / fight.limit)) * 100 + "%";

    const capped = run.train >= trainCap();
    const tb = $("train-btn");
    if (tb) {
      setText(tb, capped ? "Train max" : `Train ${fmt(trainCost())}`);
      tb.classList.toggle("dim", capped || state.data < trainCost());
    }
    const pb = $("push-btn");
    if (pb) {
      const fighting = fight.boss && !fight.dead;
      const label = fighting ? "Retreat" : !front ? "Push on" : run.kills >= KILLS && run.farm ? "Boss!" : `Boss ${run.kills}/${KILLS}`;
      setText(pb, label);
      pb.classList.toggle("hint", !fighting && (!front || (run.farm && run.kills >= KILLS)) && power >= need);
    }
  }

  function clearZone(zone) {
    const z = state.zones[zone.id];
    z.rivalDown = true;
    z.virus = 0;
    const first = !state.trophies[zone.id];
    state.trophies[zone.id] = true;
    if (first) state.crests += 1;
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
      <p class="muted">+25% Data income${slot ? " · +1 party slot" : ""}${first ? " · +1 Legacy Crest" : ""} · bonus Code and Energy</p>
      ${next ? `<button type="button" class="primary" data-travel="${next.id}">Travel to ${next.name}</button>` : `<button type="button" class="primary" data-act="close">Enter the Rift</button>`}`);
    saveNow();
    render();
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
      if (i < 0) return;
      const [p] = state.bank.splice(i, 1);
      p.zoneId = state.zoneId;
      if (livePartners().length < state.slots) state.partners.push(p);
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
    return Math.floor(Math.min(30, state.run.best) / 2) + state.stats.peak + Math.floor(state.stats.rift / 2);
  }

  function canWorldReset() {
    return state.generation >= 3 && state.zones.kernel.rivalDown;
  }

  function resetRun() {
    const owned = [...livePartners(), ...state.bank];
    owned.forEach((p) => {
      for (let n = 0; n < 10 && stepBack(p); n += 1) state.guide[p.species] = true;
      if (LINE.indexOf(p.stage) > 0) {
        // No earlier form on record, so this partner is reborn as a new baby.
        const spec = catalog.species[catalog.starterEgg()];
        Object.assign(p, { species: spec.id, stage: spec.stage, attribute: spec.attribute, ultra: false, path: [] });
        state.guide[spec.id] = true;
      }
      p.aptitude = Math.min(100, p.aptitude + 5);
      p.sync = Math.max(8, p.sync * 0.3);
      p.zoneId = "file";
      freshForm(p);
    });
    const base = defaultState();
    Object.assign(state, {
      data: 0, code: 0, energy: 12, egg: true, started: false, partners: [], bank: owned,
      zoneId: "file", zones: base.zones, buildings: {}, weather: base.weather, rebootAt: base.rebootAt, burstUntil: 0, run: base.run,
      slots: Math.min(6, 1 + Math.floor(state.generation / 2)),
    });
    state.stats.peak = 0;
    state.stats.rift = 0;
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
      state.generation += 1;
      resetRun();
    };
    if (state.settings.confirmPrestige) {
      openModal("Generation Transfer", `<p>Reset this generation for +${payout} Legacy Crests?</p><button type="button" class="primary" id="confirm-transfer">Confirm</button>`);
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
      resetRun();
    };
  }

  function catchUp() {
    const elapsed = Math.min(8 * 3600, Math.max(0, (Date.now() - (state.lastSeen || Date.now())) / 1000));
    if (elapsed < 5 || !state.started) return;
    const dataGain = dataRate() * elapsed * 0.5;
    const codeGain = codeRate() * elapsed * 0.5;
    state.data += dataGain;
    state.code += codeGain;
    state.energy = Math.min(99, state.energy + energyRate() * elapsed);
    const away = Math.floor(elapsed / 30);
    livePartners().forEach((p) => { addSync(p, syncRate(p) * elapsed * 0.5); p.age += elapsed; p.wins += away; });
    state.stats.wins += away;
    const z = state.zones[state.zoneId];
    z.virus = Math.min(100, z.virus + elapsed * 0.01);
    if (elapsed < 60) return;
    openModal("Return report", `<p>You were away ${Math.round(elapsed / 60)} min.</p><p>Data +${fmt(dataGain)} · Code +${fmt(codeGain)}</p><p>Your team won ${away} practice battles. Virus kept spreading while you were gone.</p>`);
  }

  function refreshLive() {
    const z = state.zones[state.zoneId];
    const line = $("virus-line");
    if (line) line.textContent = `Virus ${Math.round(z.virus)} · ${z.virus >= 70 ? "critical" : Math.max(0, Math.round((70 - z.virus) / 0.12)) + "s to critical"}`;
    const fill = $("virus-fill");
    if (fill) fill.style.width = Math.min(100, z.virus) + "%";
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
    if (bar && lead) bar.style.width = Math.max(6, Math.min(100, lead.sync)) + "%";
  }

  function tick() {
    const now = Date.now();
    const dt = Math.min(1, (now - lastTick) / 1000);
    lastTick = now;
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
        if (z.virus > 60) {
          p.neglect = (p.neglect || 0) + dt;
          if (p.neglect >= 30) { p.neglect = 0; p.mistakes += 1; }
        }
      });
      if (now >= state.rebootAt) {
        z.virus = Math.min(100, z.virus + 20);
        state.rebootAt = now + 8 * 60 * 1000;
        state.goals.reboot = true;
        toast(`Reboot! Virus surged in ${currentZone().name}.`);
      }
    }
    renderResources();
    if (now - (tick.last || 0) >= 1000) {
      tick.last = now;
      checkGoals();
      renderGoals();
      refreshLive();
    }
    if (now - (state.lastSeen || 0) >= 4000) saveNow();
  }

  function bind() {
    $("hatch-btn").onclick = hatch;
    $("egg-visual").onclick = hatch;
    $("drawer-close").onclick = () => setDrawer(false);
    $("drawer-backdrop").onclick = () => setDrawer(false);
    $("settings-btn").onclick = () => {
      openModal("Settings", `
        <label><input type="checkbox" id="set-mute" ${state.settings.mute ? "checked" : ""}/> Mute</label><br>
        <label>Numbers <select id="set-num"><option value="short">Short</option><option value="scientific">Scientific</option></select></label><br>
        <label><input type="checkbox" id="set-prestige" ${state.settings.confirmPrestige ? "checked" : ""}/> Confirm prestige</label><br>
        <label><input type="checkbox" id="set-pause" ${state.settings.paused ? "checked" : ""}/> Pause</label>
        <p><button type="button" id="export-save">Export save</button> <button type="button" id="import-save">Import save</button></p>
        <textarea id="save-box" style="width:100%;height:80px"></textarea>
      `);
      $("set-num").value = state.settings.numbers;
      $("set-mute").onchange = (e) => { state.settings.mute = e.target.checked; saveNow(); };
      $("set-num").onchange = (e) => { state.settings.numbers = e.target.value; saveNow(); };
      $("set-prestige").onchange = (e) => { state.settings.confirmPrestige = e.target.checked; saveNow(); };
      $("set-pause").onchange = (e) => { state.settings.paused = e.target.checked; saveNow(); };
      $("export-save").onclick = () => { $("save-box").value = DigiSave.exportSave(state); };
      $("import-save").onclick = () => {
        try {
          state = { ...defaultState(), scanV2: false, ...DigiSave.importSave($("save-box").value) };
          normalizeState();
          clearFoe();
          rememberOwned();
          saveNow();
          closeModal();
          render();
        } catch (err) {
          openModal("Import failed", "<p>That save string could not be read.</p>");
        }
      };
    };
    $("modal-close").onclick = closeModal;
    document.body.addEventListener("click", (event) => {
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
      if (d.convert) convert(d.convert);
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
    state = saved ? { ...defaultState(), scanV2: false, ...saved } : defaultState();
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
    }, 280);
    bind();
    if (!state.seenOpening) {
      state.seenOpening = true;
      openModal("Digi Reclaim", "<p>You arrive as a Tamer. File Island is drowning in Virus, and one Digi-Egg is left in the static. Hatch it and your partner will fight on its own. Tap to attack, train, and digivolve. Each zone has 5 levels, and each level ends in a boss.</p>");
    } else catchUp();
    render();
    setInterval(tick, 250);
  }

  boot();
})();
