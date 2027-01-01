(function () {
  const $ = (id) => document.getElementById(id);
  const fmt = (v) => DigiNumbers.format(v, state.settings.numbers);
  const STAGE_MULT = { baby: 1, baby2: 12, rookie: 180, champion: 3200, ultimate: 72000, mega: 2100000, armor: 4800, hybrid: 90000, unknown: 40 };
  const STAGE_COST = { baby2: 40, rookie: 400, champion: 6000, ultimate: 90000, mega: 1500000, ultra: 40000000 };
  const NEXT_STAGE = { baby: "baby2", baby2: "rookie", rookie: "champion", champion: "ultimate", ultimate: "mega", mega: "ultra" };
  const JOBS = ["striker", "guard", "scout", "farmer"];
  const PERSONALITY_JOB = { eager: "striker", bold: "guard", curious: "scout", sleepy: "farmer", gentle: "farmer", picky: "scout", steady: "guard", stubborn: "striker" };

  const ZONES = [
    { id: "file", name: "File Island", short: "File", unlock: true, bias: "data", natives: ["botamon", "agumon", "gabumon", "patamon", "piyomon", "tailmon", "palmon", "tentomon", "gomamon"] },
    { id: "coast", name: "Folder Coast", short: "Coast", unlock: false, bias: "code", natives: ["gomamon", "ikkakumon", "zudomon"] },
    { id: "server", name: "Server Continent", short: "Server", unlock: false, bias: "energy", natives: ["greymon", "garurumon", "angemon", "kabuterimon", "birdramon", "togemon"] },
    { id: "gear", name: "Gear Savannah", short: "Gear", unlock: false, bias: "code", natives: ["metalgreymon", "weregarurumon", "angewomon", "lillymon"] },
    { id: "dark", name: "Dark Area", short: "Dark", unlock: false, bias: "energy", natives: ["wargreymon", "metalgarurumon", "magnadramon"] },
    { id: "kernel", name: "Kernel Depths", short: "Kernel", unlock: false, bias: "data", natives: ["rapidmon", "rapidmonarmor", "omnimon"] },
  ];

  const BUILDINGS = [
    { id: "farm", name: "Server Farm", cost: { data: 80 }, rate: { code: 0.4 } },
    { id: "chamber", name: "Digivolution Chamber", cost: { data: 150 }, evolveDiscount: 0.15 },
    { id: "scanner", name: "Scanner", cost: { data: 60 }, scan: 8 },
    { id: "node", name: "Network Node", cost: { code: 40 }, unlocks: "coast" },
    { id: "firewall", name: "Firewall", cost: { code: 70 }, virusSlow: 0.35 },
    { id: "hatchery", name: "Hatchery", cost: { code: 90 } },
    { id: "bank", name: "DigiBank", cost: { code: 50 } },
    { id: "digifarm", name: "DigiFarm", cost: { data: 120 }, rate: { data: 0.6 } },
  ];

  let catalog = null;
  let sprites = [];
  let state = null;
  let lastTick = Date.now();
  let combo = 0;
  let comboUntil = 0;
  let activeTab = "party";
  let modalSprites = [];
  let modalToken = 0;
  let evolveOptions = [];
  let evolving = false;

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
      locked: false,
      ultra: false,
      scans: 0,
    };
  }

  function dataRate() {
    let rate = 0;
    livePartners().forEach((p) => {
      const stage = p.ultra ? "mega" : p.stage;
      let v = STAGE_MULT[stage] || 1;
      v *= 1 + p.sync / 200;
      v *= 1 + p.aptitude / 100;
      if (p.job === "striker") v *= 1.15;
      const zone = state.zones[p.zoneId];
      if (zone) v *= Math.max(0.25, 1 - zone.virus / 140);
      if (state.weather.id === "file-data" && p.zoneId === "file") v *= 1.25;
      rate += v;
    });
    rate *= 1 + state.crests * 0.25;
    rate *= 1 + (state.buildings.digifarm || 0) * 0.2;
    if (state.burstUntil && Date.now() < state.burstUntil) rate *= 2.5;
    return rate;
  }

  function codeRate() {
    let rate = 0.15 * (state.buildings.farm || 0);
    livePartners().forEach((p) => {
      if (p.job === "farmer" || p.job === "guard") rate += 0.2 + (STAGE_MULT[p.stage] || 1) / 400;
    });
    if (state.weather.id === "coast-code") rate *= 1.25;
    return rate;
  }

  function energyRate() {
    return 0.08 + livePartners().filter((p) => p.job === "guard").length * 0.05;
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
    sprites.forEach((s) => s.destroy && s.destroy());
    sprites = [];
    const hosts = [...document.querySelectorAll("[data-sprite]")];
    const mounted = await Promise.all(hosts.map(async (host) => {
      const id = host.getAttribute("data-sprite");
      if (!id || !window.DigimonAnimations) return null;
      try {
        const sprite = await DigimonAnimations.create(host, id, { loop: host.getAttribute("data-loop") || "idle", facing: "left" });
        const personality = host.getAttribute("data-personality");
        if (personality && sprite.setPersonality) sprite.setPersonality(personality);
        return sprite;
      } catch (err) {
        host.textContent = id;
        return null;
      }
    }));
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

  function currentGoalText() {
    if (!state.started) return [
      ["30 seconds", "Hatch the Digi-Egg", state.started],
      ["5 minutes", "Reach In-Training", false],
      ["30 minutes", "Clear the first Reboot", false],
    ];
    const lead = livePartners()[0];
    return [
      ["30 seconds", "Land a click combo", !!state.goals.combo],
      ["5 minutes", "Reach In-Training and scan a species to 100%", !!(lead && lead.stage !== "baby" && Object.values(state.scans).some((v) => v >= 100))],
      ["30 minutes", "Recruit, beat the rival, survive a Reboot", !!(state.goals.recruit && state.zones.file.rivalDown && state.goals.reboot)],
    ];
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
    const goals = currentGoalText();
    const next = goals.find((goal) => !goal[2]) || goals[goals.length - 1];
    const doneCount = goals.filter((goal) => goal[2]).length;
    $("goals").innerHTML = `<b>Objective</b><span>${next[1]}</span><b>${next[0]}</b><span class="muted">${doneCount}/3</span>`;
  }

  function renderMap() {
    $("zone-map").innerHTML = ZONES.map((zone, index) => {
      const z = state.zones[zone.id];
      return `<button type="button" class="zone ${state.zoneId === zone.id ? "active" : ""} ${z.unlocked ? "" : "locked"}" data-zone="${zone.id}">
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
        <p>Virus ${Math.round(z.virus)} · ${forecast}</p>
        <span class="virus-meter"><i style="width:${Math.min(100, z.virus)}%"></i></span>
      </div>
      <div class="row">
        <button type="button" data-act="scan" ${z.unlocked ? "" : "disabled"}>Scan</button>
        <button type="button" data-act="talk" ${z.unlocked ? "" : "disabled"}>Talk</button>
        <button type="button" data-act="clean" class="${z.virus > 55 ? "hint" : ""}" ${z.unlocked ? "" : "disabled"}>Clean</button>
        <button type="button" data-act="clean-all">Clean all</button>
        <button type="button" data-act="rival" ${z.unlocked && !z.rivalDown ? "" : "disabled"}>Rival</button>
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
        <div class="party-chip">
          <div class="sprite-box" data-sprite="${p.species}" data-personality="${p.personality}" data-loop="idle"></div>
          <strong>${partnerName(p)}</strong><span>${catalog.gameStage[p.stage] || p.stage}</span>
        </div>`).join("");
    }
    if (state.egg) {
      $("stage-actions").innerHTML = `<button type="button" class="primary" id="command-hatch">Hatch Egg</button>`;
      const hatchCmd = $("command-hatch");
      if (hatchCmd) hatchCmd.onclick = hatch;
      return;
    }
    $("partner-stage").innerHTML = `<div class="partner-row">${livePartners().map((p, i) => `
      <article class="partner-card ${i === 0 ? "lead" : ""}" data-partner="${p.uid}">
        <div class="sprite-box" data-sprite="${p.species}" data-personality="${p.personality}" data-loop="${state.zones[p.zoneId].virus > 60 ? "dirty" : "idle"}"></div>
        <div class="plate">
          <h3>${partnerName(p)}</h3>
          <p>${(catalog.gameStage[p.stage] || p.stage)} · ${p.attribute} · ${p.job}</p>
          <span class="sync"><b style="width:${Math.max(6, Math.min(100, p.sync))}%"></b></span>
        </div>
      </article>`).join("")}</div>`;
    const lead = livePartners()[0];
    const canEvolve = lead && NEXT_STAGE[lead.stage] && state.data >= evolveCost(lead);
    $("stage-actions").innerHTML = `
      <button type="button" class="primary" data-act="click">Gather</button>
      <button type="button" data-act="evolve" class="${canEvolve ? "hint" : ""}" ${lead ? "" : "disabled"}>Digivolve</button>
      <button type="button" data-act="reset-path" ${lead && lead.stage !== "baby" ? "" : "disabled"}>Path Reset</button>
      <button type="button" data-act="buy-slot">Slot ${state.slots}/6</button>
      <button type="button" data-act="burst" ${state.energy >= 8 ? "" : "disabled"}>Burst</button>
    `;
  }

  function evolveCost(partner) {
    const next = NEXT_STAGE[partner.stage];
    let cost = STAGE_COST[next] || 999999999;
    if (state.buildings.chamber) cost *= 1 - 0.15 * state.buildings.chamber;
    return cost;
  }

  function renderSide() {
    document.querySelectorAll("#side-tabs button").forEach((btn) => btn.classList.toggle("active", btn.dataset.tab === activeTab));
    if (activeTab === "party") {
      $("side-body").innerHTML = livePartners().map((p) => `
        <div class="card">
          <h3>${partnerName(p)}</h3>
          <p class="muted">${p.personality} · CAM ${Math.round(p.cam)}</p>
          <div class="row">
            ${JOBS.map((job) => `<button type="button" data-job="${job}" data-uid="${p.uid}">${job}</button>`).join("")}
            <button type="button" data-assign="${p.uid}">Assign zone</button>
          </div>
        </div>`).join("") + `<button type="button" data-act="assign-all">Assign all to current zone</button>
        <div class="card"><h3>DigiBank</h3><p>${state.bank.length} stored</p></div>`;
    } else if (activeTab === "guide") {
      const all = Object.keys(catalog.species);
      const found = all.filter((id) => state.guide[id]);
      const items = [...found, ...all.filter((id) => !state.guide[id]).slice(0, Math.max(0, 80 - found.length))];
      $("side-body").innerHTML = `<p class="muted">Discovered ${found.length} of ${all.length}. Scan and digivolve to find more.</p>
        <div class="guide-grid">${items.map((id) => {
          const known = state.guide[id];
          const spec = catalog.species[id];
          const scan = state.scans[id] || 0;
          const shown = scan > 100 ? "100%+" : `${Math.floor(scan)}%`;
          return `<div class="guide-item ${known ? "" : "unknown"}">${known ? spec.name : "??????"}<br>${shown}</div>`;
        }).join("")}</div>`;
    } else if (activeTab === "build") {
      $("side-body").innerHTML = BUILDINGS.map((b) => {
        const count = state.buildings[b.id] || 0;
        return `<div class="card"><h3>${b.name} · ${count}</h3>
          <button type="button" data-build="${b.id}">Build</button>
          <button type="button" data-build-max="${b.id}">Buy max</button></div>`;
      }).join("");
    } else {
      const payout = Math.max(1, Math.floor(Math.log10(Math.max(10, state.data + dataRate() * 60))));
      $("side-body").innerHTML = `<div class="card">
        <h3>Generation ${state.generation}</h3>
        <p>Legacy Crests ${state.crests}</p>
        <p>Transfer now for +${payout} Crests.</p>
        <button type="button" class="primary" data-act="transfer">Generation Transfer</button>
      </div>
      <div class="card">
        <h3>World ${state.world}</h3>
        <p>Kernel ${state.kernel}</p>
        <button type="button" data-act="world-reset" ${state.generation >= 3 ? "" : "disabled"}>World Reset</button>
      </div>`;
    }
  }

  function render() {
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
    const lines = livePartners().map((p) => `${partnerName(p)}: ${catalog.gameStage[p.stage] || p.stage}, Sync ${Math.round(p.sync)}, ${p.job}`);
    openModal(kind.toUpperCase() + " inspector", `<p>Current rate ${fmt(kind === "data" ? dataRate() : kind === "code" ? codeRate() : energyRate())}/s</p><p>${lines.join("<br>") || "No partners yet."}</p><p>Crests x${(1 + state.crests * 0.25).toFixed(2)} · Weather ${state.weather.text}</p>`);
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
    livePartners().forEach((p) => { p.sync = Math.min(100, p.sync + 0.4); });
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
    if (!lead) return;
    if (state.zones[lead.zoneId].spire && lead.stage !== "rookie") {
      openModal("Control Spire", "<p>Normal Digivolution is blocked in this zone.</p>");
      return;
    }
    const cost = evolveCost(lead);
    if (state.data < cost) {
      openModal("Digivolve", `<p>Need ${fmt(cost)} Data. You have ${fmt(state.data)}.</p>`);
      return;
    }
    if (evolving) return;
    const options = catalog.branchesFor(lead.species);
    if (!options.length) return;
    evolveOptions = options;
    const hidden = options.some((id) => !hasEncountered(id));
    openModal("Digivolve " + partnerName(lead), `<div class="evo-list">${options.map((id, i) => {
      if (!hasEncountered(id)) {
        return `<button type="button" class="choice evo-choice mystery" data-evolve-index="${i}" aria-label="Unknown Digimon, path ${i + 1}">
          <span class="evo-art" aria-hidden="true">?</span>
          <span class="evo-copy"><strong>???</strong><span class="muted">Path ${i + 1} · Never encountered</span></span>
        </button>`;
      }
      const spec = catalog.species[id];
      return `<button type="button" class="choice evo-choice" data-evolve-index="${i}">
        <span class="evo-art" data-portrait="${id}" data-fit="center" aria-hidden="true"></span>
        <span class="evo-copy"><strong>${spec.name}</strong><span class="muted">${spec.gameStage} · ${spec.attribute} · ${fmt(STAGE_MULT[spec.stage] || 1)} Data/s base</span></span>
      </button>`;
    }).join("")}</div>${hidden ? `<p class="muted evo-note">Digimon you have never met stay hidden until you digivolve into them or find them in the wild.</p>` : ""}<p class="muted">Cost ${fmt(cost)} Data</p>`);
  }

  async function applyEvolve(to) {
    const lead = livePartners()[0];
    if (!lead || !to || evolving) return;
    const cost = evolveCost(lead);
    if (state.data < cost) return;
    evolving = true;
    state.data -= cost;
    const spec = catalog.species[to];
    const discovered = !hasEncountered(to);
    const fromName = partnerName(lead);
    closeModal();
    if (sprites[0]) await Promise.race([sprites[0].play("evolve_out"), new Promise((done) => setTimeout(done, 3000))]);
    evolving = false;
    lead.path = [...(lead.path || []), { species: lead.species, stage: lead.stage }];
    lead.species = spec.id;
    lead.stage = spec.stage;
    lead.attribute = spec.attribute;
    lead.aptitude += 2;
    state.aptitudePeak = Math.max(state.aptitudePeak, lead.aptitude);
    markGuide(spec.id);
    addLicense(3);
    saveNow();
    render();
    if (sprites[0]) sprites[0].play("evolve_in");
    if (discovered) {
      openModal("New discovery!", `<div class="evo-reveal">
        <div class="evo-reveal-art" data-portrait="${spec.id}" data-fit="center" aria-hidden="true"></div>
        <p>${fromName} digivolved into</p>
        <h3>${spec.name}</h3>
        <p class="muted">${spec.gameStage} · ${spec.attribute} · ${fmt(STAGE_MULT[spec.stage] || 1)} Data/s base</p>
      </div>`);
    }
  }

  function pathReset() {
    const lead = livePartners()[0];
    if (!lead) return;
    const order = catalog.stageOrder;
    const idx = order.indexOf(lead.stage);
    if (idx <= 0) return;
    const path = lead.path || [];
    const prev = path.pop() || { species: catalog.previousFor(lead.species, order[idx - 1]), stage: order[idx - 1] };
    const spec = catalog.species[prev.species];
    if (spec) {
      lead.species = spec.id;
      lead.attribute = spec.attribute;
      state.guide[spec.id] = true;
    }
    lead.stage = prev.stage;
    lead.aptitude += 4;
    state.data += evolveCost(lead) * 0.25;
    addLicense(1);
    saveNow();
    render();
  }

  function scanZone() {
    const zone = ZONES.find((z) => z.id === state.zoneId);
    const pool = zone.natives.map((id) => catalog.resolve(id)).filter(Boolean);
    const fallback = Object.keys(catalog.species);
    const id = pool[Math.floor(Math.random() * pool.length)] || fallback[Math.floor(Math.random() * fallback.length)];
    addScan(id, 20 + (state.buildings.scanner || 0) * 8);
    livePartners().forEach((p) => { if (p.job === "scout") p.sync += 0.5; });
    addLicense(1);
    const spec = catalog.species[id];
    const scan = state.scans[id] || 0;
    const shown = scan > 100 ? `100% + ${Math.floor(scan - 100)} overscan` : `${Math.floor(scan)}%`;
    openModal("Scan", `<p>${spec ? spec.name : id} scan is now ${shown}</p>${scan >= 100 ? `<button type="button" class="primary" data-convert="${id}">Digiconvert</button>` : ""}`);
    saveNow();
    renderResources();
  }

  function convert(id) {
    if ((state.scans[id] || 0) < 100) return;
    if (livePartners().length >= state.slots) {
      state.bank.push(makePartner(id, { aptitude: state.scans[id] > 100 ? 4 : 0 }));
    } else {
      state.partners.push(makePartner(id, { aptitude: state.scans[id] > 100 ? 4 : 0 }));
    }
    state.scans[id] -= 100;
    state.prosperity += 1;
    markGuide(id);
    closeModal();
    saveNow();
    render();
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
    state.alignment[kind] += 1;
    const zone = ZONES.find((z) => z.id === state.zoneId);
    const id = catalog.resolve(zone.natives[Math.floor(Math.random() * zone.natives.length)]) || catalog.starterEgg();
    const chance = 0.45 + state.alignment[kind] * 0.05;
    if (Math.random() < chance) {
      if (livePartners().length < state.slots) state.partners.push(makePartner(id));
      else state.bank.push(makePartner(id));
      state.prosperity += 1;
      state.goals.recruit = true;
      markGuide(id);
      openModal("Recruited", `<p>${catalog.species[id].name} joined you.</p>`);
    } else {
      state.code += 8;
      openModal("Talk", "<p>The Digimon refused to join, but left some Code.</p>");
    }
    saveNow();
    render();
  }

  function clean(all) {
    const ids = all ? Object.keys(state.zones) : [state.zoneId];
    ids.forEach((id) => {
      const z = state.zones[id];
      if (!z.unlocked) return;
      const cost = 12 + z.virus * 0.2;
      if (state.code < cost) {
        if (!all) openModal("Clean", `<p>Need ${fmt(cost)} Code. You have ${fmt(state.code)}.</p>`);
        return;
      }
      state.code -= cost;
      z.virus = Math.max(0, z.virus - 22);
      z.cleaned += 1;
    });
    addLicense(1);
    saveNow();
    render();
  }

  function rival() {
    const z = state.zones[state.zoneId];
    const power = dataRate() + livePartners().reduce((s, p) => s + p.sync, 0);
    if (power < 20) {
      openModal("Rival", "<p>Your partners are not ready yet. Raise Sync and stage first.</p>");
      return;
    }
    z.rivalDown = true;
    state.code += 25;
    state.energy += 6;
    addLicense(4);
    openModal("Rival defeated", "<p>The File Island rival yields the path. Code and Energy gained.</p>");
    saveNow();
    render();
  }

  function buyBuilding(id, max) {
    const def = BUILDINGS.find((b) => b.id === id);
    if (!def) return;
    let bought = 0;
    do {
      const count = state.buildings[id] || 0;
      const scale = Math.pow(1.35, count);
      const dataCost = (def.cost.data || 0) * scale;
      const codeCost = (def.cost.code || 0) * scale;
      if (state.data < dataCost || state.code < codeCost) break;
      state.data -= dataCost;
      state.code -= codeCost;
      state.buildings[id] = count + 1;
      if (def.unlocks) state.zones[def.unlocks].unlocked = true;
      bought += 1;
    } while (max && bought < 25);
    saveNow();
    render();
  }

  function transfer() {
    const payout = Math.max(1, Math.floor(Math.log10(Math.max(10, state.data + dataRate() * 60))));
    const run = () => {
      const kept = state.generation >= 2 ? livePartners()[0] : null;
      state.crests += payout;
      state.generation += 1;
      state.data = 0;
      state.code = 0;
      state.energy = 12;
      state.egg = true;
      state.started = false;
      state.partners = kept ? [{ ...kept, stage: "baby", species: catalog.starterEgg(), sync: kept.sync * 0.5, path: [] }] : [];
      state.slots = Math.min(6, 1 + Math.floor(state.generation / 2));
      addLicense(8);
      closeModal();
      saveNow();
      render();
    };
    if (state.settings.confirmPrestige) {
      openModal("Generation Transfer", `<p>Reset this generation for +${payout} Legacy Crests?</p><button type="button" class="primary" id="confirm-transfer">Confirm</button>`);
      $("confirm-transfer").onclick = run;
    } else run();
  }

  function catchUp() {
    const elapsed = Math.min(8 * 3600, Math.max(0, (Date.now() - (state.lastSeen || Date.now())) / 1000));
    if (elapsed < 5 || !state.started) return;
    const dataGain = dataRate() * elapsed * 0.6;
    const codeGain = codeRate() * elapsed * 0.6;
    state.data += dataGain;
    state.code += codeGain;
    Object.values(state.zones).forEach((z) => {
      if (z.unlocked) z.virus = Math.min(100, z.virus + elapsed * 0.01);
    });
    openModal("Return report", `<p>You were away ${Math.round(elapsed)}s.</p><p>Data +${fmt(dataGain)} · Code +${fmt(codeGain)}</p><p>Virus kept spreading while you were gone.</p>`);
  }

  function tick() {
    if (!state || state.settings.paused) return;
    const now = Date.now();
    const dt = Math.min(1, (now - lastTick) / 1000);
    lastTick = now;
    if (state.started) {
      state.data += dataRate() * dt;
      state.code += codeRate() * dt;
      state.energy = Math.min(99, state.energy + energyRate() * dt);
      Object.entries(state.zones).forEach(([id, z]) => {
        if (!z.unlocked) return;
        const slow = 1 - Math.min(0.6, (state.buildings.firewall || 0) * 0.1);
        z.virus = Math.min(100, z.virus + 0.12 * dt * slow * (id === "file" ? 1 : 1.2));
        if (z.virus >= 85) {
          livePartners().forEach((p) => {
            if (p.zoneId === id && p.stage !== "baby") {
              const idx = catalog.stageOrder.indexOf(p.stage);
              if (idx > 0) p.stage = catalog.stageOrder[idx - 1];
              z.virus -= 8;
            }
          });
        }
      });
      if (now >= state.rebootAt) {
        state.zones.file.virus = Math.min(100, state.zones.file.virus + 25);
        state.rebootAt = now + 8 * 60 * 1000;
        state.goals.reboot = true;
        openModal("Reboot", "<p>File Island is rebooting. Virus surged. Clean quickly or output will crash.</p>");
      }
    }
    renderResources();
    const evo = document.querySelector('[data-act="evolve"]');
    if (evo) {
      const lead = livePartners()[0];
      evo.classList.toggle("hint", !!(lead && NEXT_STAGE[lead.stage] && state.data >= evolveCost(lead)));
    }
    if (Math.floor(now / 4000) !== Math.floor((now - dt * 1000) / 4000)) saveNow();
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
      const t = event.target.closest("button");
      if (!t) return;
      if (t.dataset.inspect) inspect(t.dataset.inspect);
      if (t.dataset.zone && state.zones[t.dataset.zone].unlocked) { state.zoneId = t.dataset.zone; render(); }
      if (t.dataset.drawer) setDrawer(true, t.dataset.drawer);
      if (t.dataset.tab) { activeTab = t.dataset.tab; renderSide(); }
      if (t.dataset.act === "click") clickPartner();
      if (t.dataset.act === "evolve") tryEvolve();
      if (t.dataset.evolveIndex) applyEvolve(evolveOptions[Number(t.dataset.evolveIndex)]);
      if (t.dataset.act === "reset-path") pathReset();
      if (t.dataset.act === "scan") scanZone();
      if (t.dataset.convert) convert(t.dataset.convert);
      if (t.dataset.act === "talk") talk();
      if (t.dataset.talk) resolveTalk(t.dataset.talk);
      if (t.dataset.act === "clean") clean(false);
      if (t.dataset.act === "clean-all") clean(true);
      if (t.dataset.act === "rival") rival();
      if (t.dataset.build) buyBuilding(t.dataset.build, false);
      if (t.dataset.buildMax) buyBuilding(t.dataset.buildMax, true);
      if (t.dataset.job) {
        const p = state.partners.find((x) => x.uid === t.dataset.uid);
        if (p) p.job = t.dataset.job;
        render();
      }
      if (t.dataset.assign || t.dataset.act === "assign-all") {
        const list = t.dataset.act === "assign-all" ? livePartners() : livePartners().filter((p) => p.uid === t.dataset.assign);
        list.forEach((p) => { p.zoneId = state.zoneId; });
        render();
      }
      if (t.dataset.act === "buy-slot" && state.slots < 6 && state.data >= 200 * state.slots) {
        state.data -= 200 * state.slots;
        state.slots += 1;
        render();
      }
      if (t.dataset.act === "burst" && state.energy >= 8) {
        state.energy -= 8;
        state.burstUntil = Date.now() + 15000;
        renderResources();
      }
      if (t.dataset.act === "transfer") transfer();
      if (t.dataset.act === "world-reset" && state.generation >= 3) {
        state.kernel += state.generation;
        state.world += 1;
        state.generation = 1;
        state.crests += 1;
        Object.values(state.zones).forEach((z) => { z.virus = 10; });
        saveNow();
        render();
      }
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
      openModal("Digi Reclaim", "<p>You arrive as a Tamer. File Island is drowning in Virus, and one Digi-Egg is left in the static. Hatch it, scan the island, and start reclaiming the Digital World.</p>");
    } else catchUp();
    render();
    setInterval(tick, 250);
  }

  boot();
})();
