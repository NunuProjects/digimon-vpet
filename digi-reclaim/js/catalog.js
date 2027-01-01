(function (global) {
  const STAGE_ORDER = ["baby", "baby2", "rookie", "champion", "ultimate", "mega", "armor", "hybrid", "unknown"];
  const GAME_STAGE = {
    baby: "Fresh",
    baby2: "In-Training",
    rookie: "Rookie",
    champion: "Champion",
    ultimate: "Ultimate",
    mega: "Mega",
    armor: "Armor",
    hybrid: "Hybrid",
    unknown: "Unknown",
  };
  const ATTRS = ["Vaccine", "Virus", "Data", "Free"];
  // Final forms beyond Mega. Each target is reached only from the listed Megas.
  const FINAL_FORMS = {
    wargreymon: ["omnimon"],
    metalgarurumon: ["omnimon"],
    blackwargreymon: ["omnimonzwart"],
    metalgarurumonblack: ["omnimonzwart"],
    blitzgreymon: ["omnimonalters"],
    cresgarurumon: ["omnimonalters"],
    omnimon: ["omnimonmercifulmode"],
    gallantmon: ["gallantmoncrimsonmode"],
    imperialdramondragonmode: ["imperialdramonfightermode"],
    imperialdramondragonmodeblack: ["imperialdramonfightermodeblack"],
    imperialdramonfightermode: ["imperialdramonpaladinmode"],
    shinegreymon: ["shinegreymonburstmode", "shinegreymonruinmode"],
    miragegaogamon: ["miragegaogamonburstmode"],
    rosemon: ["rosemonburstmode"],
    ravemon: ["ravemonburstmode"],
    armamon: ["armamonburstmode"],
    beelzemon: ["beelzemonblastmode"],
    erlangmon: ["erlangmonblastmode"],
    nezhamon: ["nezhamoncrimsonmode"],
    fanglongmon: ["fanglongmonruinmode"],
    jupitermon: ["jupitermonwrathmode"],
    takutoumon: ["takutoumonwrathmode"],
    belphemonsleepmode: ["belphemonragemode"],
    shoutmonx7: ["shoutmonx7superiormode"],
    alphamon: ["alphamonouryuken"],
    ouryumon: ["alphamonouryuken"],
    jesmon: ["jesmongx"],
    gankoomon: ["jesmongx"],
    bancholeomon: ["chaosmon"],
    darkdramon: ["chaosmon"],
    chaosmon: ["ultimatechaosmon"],
    slayerdramon: ["examon"],
    breakdramon: ["examon"],
    apollomon: ["gracenovamon"],
    dianamon: ["gracenovamon"],
    siriusmon: ["proximamon"],
    arcturusmon: ["proximamon"],
    mastemon: ["ordinemon"],
    ophanimon: ["ordinemon"],
    ophanimonfalldownmode: ["ordinemon"],
    diaboromon: ["armageddemon"],
    machinedramon: ["millenniummon"],
    millenniummon: ["moonmillenniummon"],
    moonmillenniummon: ["zeedmillenniummon"],
    ancientgreymon: ["susanomon"],
    ancientgarurumon: ["susanomon"],
    dorugoramon: ["deathxmon"],
    venommyotismon: ["malomyotismon"],
    metaletemon: ["kingetemon"],
  };
  const MAIN_LINE = ["baby", "baby2", "rookie", "champion", "ultimate", "mega"];
  const PERSONALITIES = ["curious", "gentle", "eager", "bold", "picky", "sleepy", "steady", "stubborn"];

  function titleCase(id) {
    return String(id || "")
      .replace(/([a-z])([A-Z])/g, "$1 $2")
      .replace(/^\w/, (c) => c.toUpperCase());
  }

  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i += 1) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function pick(list, seed) {
    return list[seed % list.length];
  }

  async function loadJson(url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error("Could not load " + url);
    return res.json();
  }

  function readDigimonFile(raw) {
    const map = {};
    const list = Array.isArray(raw) ? raw : Array.isArray(raw && raw.digimon) ? raw.digimon : null;
    if (list) {
      list.forEach((entry) => {
        if (entry && entry.id) map[String(entry.id).toLowerCase()] = entry;
      });
      return map;
    }
    if (raw && typeof raw === "object") {
      Object.entries(raw).forEach(([key, entry]) => {
        if (entry && typeof entry === "object") map[String(entry.id || key).toLowerCase()] = entry;
      });
    }
    return map;
  }

  async function loadCatalog() {
    const index = await loadJson("assets/animations/index.json");
    let extra = {};
    try {
      extra = readDigimonFile(await loadJson("data/digimon.json"));
    } catch (err) {
      extra = {};
    }
    const aliases = index.aliases || {};
    const species = {};
    Object.entries(index.species || {}).forEach(([id, info]) => {
      const meta = extra[id] || {};
      const seed = hash(id);
      const stage = (info && info.stage) || meta.stage || "unknown";
      species[id] = {
        id,
        name: meta.name || titleCase(id),
        stage,
        gameStage: GAME_STAGE[stage] || stage,
        attribute: meta.attribute || pick(ATTRS, seed),
        personality: PERSONALITIES[seed % PERSONALITIES.length],
        evolves: Array.isArray(meta.evolves) ? meta.evolves.map((e) => (typeof e === "string" ? e : e.to)).filter(Boolean) : [],
        rules: Array.isArray(meta.evolves) ? meta.evolves.filter((e) => e && typeof e === "object") : [],
        portrait: info && info.sprite ? `assets/animations/${info.path || ""}${info.sprite}` : "",
        type: meta.type || "",
        role: global.DigiContent ? global.DigiContent.roleFor(meta.type, seed) : "attacker",
        line: meta.line || meta.family || id,
      };
    });

    const byStage = {};
    STAGE_ORDER.forEach((stage) => {
      byStage[stage] = Object.values(species).filter((s) => s.stage === stage);
    });

    function resolve(id) {
      const key = String(id || "").toLowerCase().replace(/[^a-z0-9]/g, "");
      return aliases[key] || (species[key] ? key : null);
    }

    function branchesFor(id) {
      const current = species[id];
      if (!current) return [];
      if (current.stage === "mega") return (FINAL_FORMS[id] || []).filter((next) => species[next]);
      const idx = MAIN_LINE.indexOf(current.stage);
      if (idx < 0) return [];
      const nextStage = MAIN_LINE[idx + 1];
      const listed = [...new Set(current.evolves.map(resolve).filter((next) => next && species[next] && species[next].stage === nextStage))];
      if (listed.length) return listed;
      const pool = byStage[nextStage] || [];
      const start = hash(id) % Math.max(1, pool.length);
      return [0, 1, 2].slice(0, pool.length).map((n) => pool[(start + n) % pool.length].id);
    }

    function ruleFor(id, next) {
      const current = species[id];
      if (!current) return {};
      const rules = current.rules.filter((rule) => resolve(rule.to) === next);
      return rules.find((rule) => !rule.needItem) || rules[0] || {};
    }

    function previousFor(id, stage) {
      if (species[id] && species[id].stage === "mega") {
        const source = Object.keys(FINAL_FORMS).find((from) => species[from] && FINAL_FORMS[from].includes(id));
        if (source && stage === "mega") return source;
      }
      const pool = byStage[stage] || [];
      const parent = pool.find((s) => s.evolves.some((next) => resolve(next) === id))
        || pool.find((s) => branchesFor(s.id).includes(id));
      return parent ? parent.id : null;
    }

    function starterEgg() {
      const babies = byStage.baby || [];
      if (!babies.length) return Object.keys(species)[0];
      return babies[Math.floor(Math.random() * babies.length)].id;
    }

    return {
      index,
      species,
      aliases,
      byStage,
      resolve,
      branchesFor,
      previousFor,
      ruleFor,
      starterEgg,
      stageOrder: STAGE_ORDER,
      gameStage: GAME_STAGE,
    };
  }

  global.DigiCatalog = { loadCatalog, STAGE_ORDER, GAME_STAGE, PERSONALITIES };
})(window);
