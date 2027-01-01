(function () {
  const $ = (id) => document.getElementById(id);
  const fmt = (v) => DigiNumbers.format(v, state.settings.numbers);
  const STAGE_MULT = { baby: 1, baby2: 12, rookie: 180, champion: 3200, ultimate: 72000, mega: 2100000, ultra: 25000000, armor: 4800, hybrid: 90000, unknown: 40 };
  const STAGE_POWER = { baby: 10, baby2: 30, rookie: 100, champion: 300, ultimate: 1000, mega: 3000, ultra: 8000, armor: 400, hybrid: 1200, unknown: 50 };
  const LINE = ["baby", "baby2", "rookie", "champion", "ultimate", "mega", "ultra"];
  const NEXT_STAGE = { baby: "baby2", baby2: "rookie", rookie: "champion", champion: "ultimate", ultimate: "mega", mega: "ultra" };
  // What a partner needs to reach each stage. Wins count only in the current form.
  const GATES = {
    baby2: { cost: 80, sync: 15, wins: 0, bosses: 0 },
    rookie: { cost: 4000, sync: 25, wins: 3, bosses: 0 },
    champion: { cost: 150000, sync: 40, wins: 8, bosses: 1 },
    ultimate: { cost: 5000000, sync: 55, wins: 15, bosses: 2 },
    mega: { cost: 250000000, sync: 70, wins: 25, bosses: 3 },
    ultra: { cost: 10000000000, sync: 90, wins: 30, bosses: 5 },
  };
  const JOBS = ["striker", "guard", "scout", "farmer"];
  const JOB_INFO = { striker: "+15% Data, +15% power", guard: "+25% power, more Energy", scout: "Faster Sync, better scans", farmer: "More Code" };
  const ITEM_JOB = { sparkchip: "striker", dawncrest: "guard", calmribbon: "farmer", glowseed: "scout" };
  const PERSONALITY_JOB = { eager: "striker", bold: "guard", curious: "scout", sleepy: "farmer", gentle: "farmer", picky: "scout", steady: "guard", stubborn: "striker" };
  const BATTLE_COST = 3;

  const ZONES = [
    { id: "file", name: "File Island", short: "File", unlock: true, bias: "data", wild: ["baby2", "rookie"], boss: "devimon", power: 150, natives: ["botamon", "agumon", "gabumon", "patamon", "piyomon", "tailmon", "palmon", "tentomon", "gomamon"] },
    { id: "coast", name: "Folder Coast", short: "Coast", unlock: false, bias: "code", wild: ["champion"], boss: "dragomon", power: 450, natives: ["gomamon", "ikkakumon", "seadramon", "whamon", "scorpiomon"] },
    { id: "server", name: "Server Continent", short: "Server", unlock: false, bias: "energy", wild: ["champion", "ultimate"], boss: "machinedramon", power: 1600, natives: ["greymon", "garurumon", "angemon", "kabuterimon", "birdramon", "togemon", "andromon", "datamon"] },
    { id: "gear", name: "Gear Savannah", short: "Gear", unlock: false, bias: "code", wild: ["ultimate"], boss: "piedmon", power: 5000, natives: ["metalgreymon", "weregarurumon", "angewomon", "lillymon", "etemon", "okuwamon"] },
    { id: "dark", name: "Dark Area", short: "Dark", unlock: false, bias: "energy", wild: ["mega"], boss: "venommyotismon", power: 9000, natives: ["wargreymon", "metalgarurumon", "magnadramon", "myotismon", "ladydevimon", "skullgreymon"] },
    { id: "kernel", name: "Kernel Depths", short: "Kernel", unlock: false, bias: "data", wild: ["mega"], boss: "apocalymon", power: 16000, natives: ["rapidmon", "seraphimon", "gallantmon", "alphamon", "imperialdramondragonmode"] },
  ];

  const BUILDINGS = [
    { id: "farm", name: "Server Farm", cost: { data: 80 }, info: "Generates Code and boosts Code income by 10%." },
    { id: "chamber", name: "Digivolution Chamber", cost: { data: 150 }, max: 8, info: "Digivolution costs 5% less Data." },
    { id: "scanner", name: "Scanner", cost: { data: 60 }, max: 10, info: "Each scan adds 8% more." },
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
    ["wins", "mistakes", "age", "sync", "aptitude", "cam"].forEach((k) => { p[k] = Number(p[k]) || 0; });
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
    if (p.job === "striker") v *= 1.15;
    return v;
  }

  function globalMult() {
    return (1 + state.crests * 0.25) * (1 + state.kernel * 0.5) * (1 + bossesDown() * 0.25)
      * (1 + (built("digifarm") + built("node")) * 0.1) * (1 + state.stats.rift * 0.1)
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
    let v = (STAGE_POWER[tierOf(p)] || 10) * (1 + p.sync / 100) * (1 + p.aptitude / 100);
    if (p.job === "guard") v *= 1.25;
    if (p.job === "striker") v *= 1.15;
    return v;
  }

  function teamPower() {
    return livePartners().reduce((sum, p) => sum + partnerPower(p), 0) * (1 + built("arena") * 0.1) * (1 + state.kernel * 0.2);
  }

  function markGuide(id) {
    const key = catalog.resolve(id) || id;
    if (!catalog.species[key]) return;
    state.guide[key] = true;
    state.scans[key] = Math.max(state.scans[key] || 0, 100);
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
    if (!key) return;
    state.scans[key] = Math.min(150, (state.scans[key] || 0) + amount);
    if (state.scans[key] >= 20) state.guide[key] = true;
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
        const sprite = await DigimonAnimations.create(host, id, { loop: host.getAttribute("data-loop") || "idle", facing: "left" });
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
    const boss = (i) => [`Defeat ${catalog.species[ZONES[i].boss].name} in ${ZONES[i].name}`, state.zones[ZONES[i].id].rivalDown ? 1 : 0, 1];
    return [
      ["hatch", "Hatch the Digi-Egg", state.started ? 1 : 0, 1],
      ["combo", "Land a 5-click combo", state.goals.combo || st.peak >= 1 ? 1 : 0, 1],
      ["baby2", "Digivolve to In-Training", st.peak, 1],
      ["win3", "Win 3 battles", st.wins, 3],
      ["recruit", "Recruit a Digimon with Talk or Scan", st.recruits, 1],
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
        <button type="button" data-act="battle" ${state.egg ? "disabled" : ""}>Battle</button>
        <button type="button" data-act="scan">Scan</button>
        <button type="button" data-act="talk" ${state.egg ? "disabled" : ""}>Talk</button>
        <button type="button" data-act="clean" class="${z.virus > 55 ? "hint" : ""}">Clean</button>
        ${z.rivalDown && zone.id === "kernel"
          ? `<button type="button" data-act="rival" class="hint" ${state.egg ? "disabled" : ""}>Rift</button>`
          : `<button type="button" data-act="rival" class="${!z.rivalDown && teamPower() >= bossPower(zone) ? "hint" : ""}" ${z.rivalDown || state.egg ? "disabled" : ""}>${z.rivalDown ? "Cleared" : "Boss"}</button>`}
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
        <div class="sprite-box" data-sprite="${p.species}" data-personality="${p.personality}" data-loop="${state.zones[p.zoneId].virus > 60 ? "dirty" : "idle"}"></div>
        <div class="plate">
          <h3>${partnerName(p)}</h3>
          <p>${tierName(tierOf(p))} · ${p.attribute} · ${p.job}</p>
          <span class="sync"><b style="width:${Math.max(6, Math.min(100, p.sync))}%"></b></span>
        </div>
      </article>`).join("")}</div>`;
    const lead = livePartners()[0];
    const final = lead && !nextTier(lead);
    $("stage-actions").innerHTML = `
      <button type="button" class="primary" data-act="click">Gather</button>
      <button type="button" data-act="evolve" class="${canEvolve(lead) ? "hint" : ""}" ${lead ? "" : "disabled"}>${final ? "Max form" : "Digivolve"}</button>
      <button type="button" data-act="reset-path" ${lead && resetTarget(lead) ? "" : "disabled"}>Path Reset</button>
      <button type="button" data-act="buy-slot">Slot ${state.slots}/6</button>
      <button type="button" data-act="burst" title="Spend 8 Energy for 2.5x Data for 15s" ${state.energy >= 8 ? "" : "disabled"}>Burst</button>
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
    if (gate.bosses) checks.push({ label: `${gate.bosses} boss${gate.bosses > 1 ? "es" : ""} defeated`, have: bossesDown(), ok: bossesDown() >= gate.bosses });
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
      const need = 1 + Math.floor(rank / 2);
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
      <p class="muted">${tierName(tierOf(p))} · ${p.attribute} · Power ${fmt(partnerPower(p))}</p>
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
          <p class="muted small">Team power ${fmt(teamPower())} · Income bonus x${globalMult().toFixed(2)}</p>
          ${state.slots < 6 ? `<button type="button" data-act="buy-slot">Buy slot · ${fmt(slotCost())} Data</button>` : ""}
          <button type="button" data-act="clean-all">Clean all zones</button>
        </div>
`;
    } else if (activeTab === "guide") {
      const all = Object.keys(catalog.species);
      const found = all.filter((id) => state.guide[id]);
      const items = [...found, ...all.filter((id) => !state.guide[id]).slice(0, Math.max(0, 80 - found.length))];
      $("side-body").innerHTML = `<p class="muted">Discovered ${found.length} of ${all.length}. Every 10 discoveries add 5% Data income, up to 100%.</p>
        <div class="guide-grid">${items.map((id) => {
          const known = state.guide[id];
          const spec = catalog.species[id];
          const scan = state.scans[id] || 0;
          const shown = scan > 100 ? "100%+" : `${Math.floor(scan)}%`;
          return `<div class="guide-item ${known ? "" : "unknown"}">${known ? spec.name : "??????"}<br>${shown}</div>`;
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
        <button type="button" class="primary" data-act="transfer" ${ready ? "" : "disabled"}>${ready ? `Transfer for +${payout} Crests` : `Defeat 2 bosses (${bossesDown()}/2)`}</button>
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

  function floatGain(text) {
    const layer = $("float-layer");
    if (!layer) return;
    const node = document.createElement("div");
    node.className = "float-num";
    node.textContent = text;
    layer.appendChild(node);
    setTimeout(() => node.remove(), 800);
  }

  function clickPartner() {
    const now = Date.now();
    combo = now < comboUntil ? combo + 1 : 1;
    comboUntil = now + 900;
    const gain = dataRate() * 0.35 + state.clickPower * combo;
    state.data += gain;
    livePartners().forEach((p) => addSync(p, 0.1 * (1 + built("hatchery") * 0.15)));
    if (combo >= 5) state.goals.combo = true;
    const lead = sprites[0];
    if (lead) lead.play("petted");
    floatGain("+" + fmt(gain));
    const card = document.querySelector(".partner-card.lead");
    if (card) {
      card.classList.remove("struck");
      void card.offsetWidth;
      card.classList.add("struck");
    }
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
      ${tip ? `<p class="muted evo-note">Care mistakes come from lost battles and from staying where Virus is above 60.</p>` : ""}`);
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

  function zonePool(zone) {
    if (!zonePools[zone.id]) {
      const idx = ZONES.indexOf(zone);
      const pool = new Set(zone.natives.map((id) => catalog.resolve(id)).filter(Boolean));
      zone.wild.forEach((stage) => {
        catalog.byStage[stage].forEach((s, i) => { if (i % 6 === idx) pool.add(s.id); });
      });
      zonePools[zone.id] = [...pool];
    }
    return zonePools[zone.id];
  }

  // Wild encounters often turn up something on the lead's own evolution paths.
  function wildPick(zone) {
    const lead = livePartners()[0];
    if (lead && Math.random() < 0.35) {
      const near = catalog.branchesFor(lead.species).filter((id) => catalog.species[id].stage !== "mega" || ZONES.indexOf(zone) >= 4);
      if (near.length) return near[Math.floor(Math.random() * near.length)];
    }
    const pool = zonePool(zone);
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function scanZone() {
    if (state.energy < 1) {
      openModal("Scan", "<p>Scanning costs 1 Energy. Energy refills over time.</p>");
      return;
    }
    state.energy -= 1;
    const id = wildPick(currentZone());
    const scouts = livePartners().filter((p) => p.job === "scout").length;
    addScan(id, 25 + built("scanner") * 8 + scouts * 5);
    livePartners().forEach((p) => { if (p.job === "scout") addSync(p, 0.1); });
    addLicense(1);
    const spec = catalog.species[id];
    const scan = state.scans[id] || 0;
    const shown = scan > 100 ? `100% + ${Math.floor(scan - 100)} overscan` : `${Math.floor(scan)}%`;
    openModal("Scan", `<div class="mon-head">${portrait(id)}<p>${spec.name} scan is now ${shown}</p></div>
      <div class="row">${scan >= 100 && !state.egg ? `<button type="button" class="primary" data-convert="${id}">Digiconvert</button>` : ""}<button type="button" data-act="scan">Scan again (1 Energy)</button></div>`);
    saveNow();
    renderResources();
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
    openModal(joined ? "Recruited" : "Sent to DigiBank", `<div class="mon-head">${portrait(p.species)}<p>${joined
      ? `${name} joined your party (${livePartners().length}/${state.slots}).`
      : `${name} was recruited, but your party is full (${livePartners().length}/${state.slots}), so it's waiting in the DigiBank. Open Party to swap it in or buy another slot.`}</p></div>
      <button type="button" class="primary" data-drawer="party">Open Party</button>`);
    saveNow();
    render();
  }

  function convert(id) {
    if ((state.scans[id] || 0) < 100 || state.egg) return;
    const p = makePartner(id, { aptitude: state.scans[id] > 100 ? 4 : 0 });
    state.scans[id] -= 100;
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
    const zone = currentZone();
    const lead = livePartners()[0];
    const cap = Math.max(1, ...livePartners().map((p) => tierRank(tierOf(p))));
    const pool = zonePool(zone).filter((id) => tierRank(catalog.species[id].stage) <= cap);
    const fallback = catalog.byStage[LINE[Math.min(5, cap)]];
    const id = pool.length ? pool[Math.floor(Math.random() * pool.length)] : fallback[Math.floor(Math.random() * fallback.length)].id;
    const now = Date.now();
    const tired = now < (state.talkAt || 0);
    const chance = tired ? 0 : Math.min(0.6, 0.3 + state.alignment[kind] * 0.01);
    if (lead && Math.random() < chance) {
      state.talkAt = now + 60000;
      recruit(makePartner(id));
      return;
    }
    const gift = Math.max(3, codeRate() * 5);
    const paid = !tired && now >= (state.giftAt || 0);
    if (paid) { state.code += gift; state.giftAt = now + 10000; }
    openModal("Talk", tired
      ? `<p>Word of your last recruit is still spreading. Try again in ${Math.ceil((state.talkAt - now) / 1000)}s.</p>`
      : `<p>The Digimon refused to join${paid ? `, but left ${fmt(gift)} Code` : ""}.</p>`);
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

  function battle() {
    const lead = livePartners()[0];
    if (!lead || state.egg || evolving) return;
    if (state.energy < BATTLE_COST) {
      openModal("Battle", `<p>Battling costs ${BATTLE_COST} Energy. You have ${Math.floor(state.energy)}. Energy refills over time.</p>`);
      return;
    }
    state.energy -= BATTLE_COST;
    const zone = currentZone();
    const z = state.zones[zone.id];
    const foe = wildPick(zone);
    const mine = teamPower();
    const floor = [0, 120, 400, 1300, 3500, 6000][ZONES.indexOf(zone)];
    const theirs = Math.max(floor, mine * (0.45 + Math.random() * 0.75)) * (1 + z.virus / 400);
    const won = mine * (0.85 + Math.random() * 0.3) >= theirs;
    let text;
    if (won) {
      const data = Math.max(10, dataRate() * 15);
      const code = Math.max(2, codeRate() * 10);
      state.data += data;
      state.code += code;
      state.stats.wins += 1;
      if (state.weather.id === "virus-energy") state.energy = Math.min(99, state.energy + 1);
      z.virus = Math.max(0, z.virus - 2);
      livePartners().forEach((p) => { p.wins += 1; addSync(p, 1); });
      addScan(foe, 10);
      text = `Victory! +${fmt(data)} Data, +${fmt(code)} Code, +1 Sync.`;
    } else {
      state.stats.losses += 1;
      livePartners().forEach((p) => { p.mistakes += 1; });
      text = floor > mine ? "Defeat. This zone is too strong for your team. +1 care mistake." : "Defeat. +1 care mistake.";
    }
    state.guide[foe] = true;
    const gate = GATES[nextTier(lead)];
    openModal(won ? "Victory" : "Defeat", `<div class="mon-head">${portrait(foe)}<div><strong>Wild ${catalog.species[foe].name}</strong>
      <p class="muted small">Your power ${fmt(mine)} · Theirs ${fmt(theirs)}</p></div></div>
      <p>${text}</p>
      <p class="muted small">${partnerName(lead)}: ${lead.wins}${gate && gate.wins ? "/" + gate.wins : ""} ${lead.wins === 1 && !(gate && gate.wins) ? "win" : "wins"} · ${Math.floor(lead.sync)} Sync · ${Math.floor(state.energy)} Energy</p>
      <div class="row"><button type="button" class="primary" data-act="battle" ${state.energy >= BATTLE_COST ? "" : "disabled"}>Fight again (${BATTLE_COST} Energy)</button>
      ${canEvolve(lead) ? `<button type="button" data-act="evolve">Digivolve</button>` : ""}</div>`);
    if (sprites[0]) sprites[0].play(won ? "attack" : "hit");
    saveNow();
    renderResources();
    renderMap();
    renderSide();
  }

  function bossPower(zone) {
    return zone.power * (1 + (state.world - 1) * 0.25);
  }

  function riftPower() {
    return bossPower(ZONES[5]) * Math.pow(1.35, state.stats.rift + 1);
  }

  function riftFoe() {
    const megas = catalog.byStage.mega;
    return megas[(state.stats.rift * 37 + 11) % megas.length].id;
  }

  function rival() {
    const zone = currentZone();
    const z = state.zones[zone.id];
    if (state.egg) return;
    const rift = z.rivalDown && zone.id === "kernel";
    if (z.rivalDown && !rift) return;
    const foe = rift ? riftFoe() : zone.boss;
    const need = rift ? riftPower() : bossPower(zone);
    const mine = teamPower();
    const next = ZONES[ZONES.indexOf(zone) + 1];
    const reward = rift ? "+10% Data income for this run."
      : `${next ? `Opens ${next.name}. ` : "Opens the endless Rift. "}+25% Data income${state.slots < 6 ? ", +1 party slot" : ""}${state.trophies[zone.id] ? "" : ", +1 Legacy Crest"}.`;
    openModal(rift ? `Rift floor ${state.stats.rift + 1}` : `${zone.name} boss`, `<div class="evo-reveal">
      <div class="evo-reveal-art" data-portrait="${foe}" data-fit="center" aria-hidden="true"></div>
      <h3>${catalog.species[foe].name}</h3>
      <p>Boss power <strong>${fmt(need)}</strong> · Your team <strong class="${mine >= need ? "good" : "bad"}">${fmt(mine)}</strong></p>
      <p class="muted small">Reward: ${reward}</p>
      ${mine >= need ? `<button type="button" class="primary" data-act="fight-boss">Challenge</button>`
        : `<p class="muted small">Raise Sync, digivolve, add partners, assign the guard job, or build a Training Arena.</p>`}
    </div>`);
  }

  function fightBoss() {
    const zone = currentZone();
    const z = state.zones[zone.id];
    const mine = teamPower();
    if (z.rivalDown) {
      if (zone.id !== "kernel" || mine < riftPower()) return;
      markGuide(riftFoe());
      state.stats.rift += 1;
      state.stats.bestRift = Math.max(state.stats.bestRift, state.stats.rift);
      livePartners().forEach((p) => { p.aptitude = Math.min(100, p.aptitude + 3); p.wins += 1; });
      saveNow();
      render();
      rival();
      toast(`Rift floor ${state.stats.rift} cleared! +10% Data, +3 aptitude.`);
      return;
    }
    if (mine < bossPower(zone)) return;
    z.rivalDown = true;
    z.virus = 0;
    const first = !state.trophies[zone.id];
    state.trophies[zone.id] = true;
    if (first) state.crests += 1;
    const slot = state.slots < 6;
    if (slot) state.slots += 1;
    state.code += Math.max(25, codeRate() * 120);
    state.energy = Math.min(99, state.energy + 20);
    markGuide(zone.boss);
    addLicense(4);
    const next = ZONES[ZONES.indexOf(zone) + 1];
    if (next) {
      state.zones[next.id].unlocked = true;
      state.zones[next.id].virus = Math.max(state.zones[next.id].virus, 15);
    }
    openModal(next ? "Boss defeated" : "Digital World reclaimed!", `<div class="mon-head">${portrait(zone.boss)}<p>${catalog.species[zone.boss].name} has fallen. ${next ? `${next.name} is now open.` : "You freed every zone. The endless Rift is now open in Kernel Depths."}</p></div>
      <p class="muted">+25% Data income${slot ? " · +1 party slot" : ""}${first ? " · +1 Legacy Crest" : ""} · bonus Code and Energy</p>
      ${next ? `<button type="button" class="primary" data-travel="${next.id}">Travel to ${next.name}</button>` : `<button type="button" class="primary" data-act="rival">Enter the Rift</button>`}`);
    saveNow();
    render();
  }

  function travel(id) {
    const idx = ZONES.findIndex((z) => z.id === id);
    if (idx < 0) return;
    if (!state.zones[id].unlocked) {
      const prev = ZONES[idx - 1];
      toast(`${ZONES[idx].name} is sealed. Defeat the ${prev.name} boss to open it.`);
      return;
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
    return bossesDown() * 2 + state.stats.peak + Math.floor(state.stats.rift / 2);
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
      zoneId: "file", zones: base.zones, buildings: {}, weather: base.weather, rebootAt: base.rebootAt, burstUntil: 0,
      slots: Math.min(6, 1 + Math.floor(state.generation / 2)),
    });
    state.stats.peak = 0;
    state.stats.rift = 0;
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
    livePartners().forEach((p) => { addSync(p, syncRate(p) * elapsed * 0.5); p.age += elapsed; });
    const z = state.zones[state.zoneId];
    z.virus = Math.min(100, z.virus + elapsed * 0.01);
    if (elapsed < 60) return;
    openModal("Return report", `<p>You were away ${Math.round(elapsed / 60)} min.</p><p>Data +${fmt(dataGain)} · Code +${fmt(codeGain)}</p><p>Virus kept spreading while you were gone.</p>`);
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
    const boss = document.querySelector('#zone-detail [data-act="rival"]');
    if (boss && !z.rivalDown) boss.classList.toggle("hint", teamPower() >= bossPower(currentZone()));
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
      const z = state.zones[state.zoneId];
      z.virus = Math.min(100, z.virus + 0.12 * dt * (1 - built("firewall") * 0.1));
      livePartners().forEach((p) => {
        p.age += dt;
        addSync(p, syncRate(p) * dt);
        if (z.virus > 60) {
          p.neglect = (p.neglect || 0) + dt;
          if (p.neglect >= 60) { p.neglect = 0; p.mistakes += 1; }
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
          state = { ...defaultState(), ...DigiSave.importSave($("save-box").value) };
          normalizeState();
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
      const partnerHit = event.target.closest("[data-partner]");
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
      if (d.act === "battle") battle();
      if (d.act === "scan") scanZone();
      if (d.convert) convert(d.convert);
      if (d.act === "talk") talk();
      if (d.talk) resolveTalk(d.talk);
      if (d.act === "clean") clean(false);
      if (d.act === "clean-all") clean(true);
      if (d.act === "rival") rival();
      if (d.act === "fight-boss") fightBoss();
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
        toast("Burst! 2.5x Data for 15 seconds.");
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
    state = { ...defaultState(), ...(DigiSave.load() || {}) };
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
      openModal("Digi Reclaim", "<p>You arrive as a Tamer. File Island is drowning in Virus, and one Digi-Egg is left in the static. Hatch it, battle and digivolve, then defeat the bosses holding all six zones.</p>");
    } else catchUp();
    render();
    setInterval(tick, 250);
  }

  boot();
})();
