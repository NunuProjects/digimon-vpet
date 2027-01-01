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
      const listed = [...new Set(current.evolves.map(resolve).filter((next) => next && species[next]))];
      if (listed.length) return listed;
      const idx = STAGE_ORDER.indexOf(current.stage);
      const nextStage = STAGE_ORDER[idx + 1];
      if (!nextStage || nextStage === "armor" || nextStage === "hybrid" || nextStage === "unknown") {
        return (byStage.mega || []).slice(0, 3).map((s) => s.id);
      }
      const pool = byStage[nextStage] || [];
      const sameLetter = pool.filter((s) => s.id[0] === current.id[0]);
      const pickPool = (sameLetter.length ? sameLetter : pool).slice(0, 4);
      return pickPool.map((s) => s.id);
    }

    function previousFor(id, stage) {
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
      starterEgg,
      stageOrder: STAGE_ORDER,
      gameStage: GAME_STAGE,
    };
  }

  global.DigiCatalog = { loadCatalog, STAGE_ORDER, GAME_STAGE, PERSONALITIES };
})(window);
