/**
 * Loads the Digimon roster and game config from JSON at runtime.
 *
 * Edit data/digimon.json to change a Digimon entry or its evolution rules.
 * Edit data/game-config.json to change stages, pacing, items, or opponents.
 * Game logic waits for window.VPET_DATA_READY, then reads window.VPET_DATA.
 */
(function (root) {
  function indexById(list) {
    const map = {};
    (list || []).forEach((entry) => {
      if (entry && entry.id) map[entry.id] = entry;
    });
    return map;
  }

  async function loadJson(path) {
    const response = await fetch(path);
    if (!response.ok) throw new Error("Could not load " + path);
    return response.json();
  }

  function localFixtures() {
    const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    return local && new URLSearchParams(location.search).get("fixtures") === "1";
  }

  root.VPET_DATA_READY = Promise.all([
    loadJson("data/digimon.json"),
    loadJson("data/game-config.json"),
    loadJson("data/expansion.json"),
    loadJson("data/evolutions.json"),
    localFixtures() ? loadJson("data/test-fixtures/evolutions.json") : Promise.resolve(null),
  ]).then(([roster, config, expansion, evolutions, fixtures]) => {
    const creatures = indexById(roster.digimon);
    if (fixtures && Array.isArray(fixtures.species)) {
      fixtures.species.forEach((entry) => {
        if (entry && entry.id) creatures[entry.id] = entry;
      });
    }
    const recipes = (evolutions.recipes || []).concat(fixtures && fixtures.recipes ? fixtures.recipes : []);
    if (!creatures.botamon) throw new Error("digimon.json is missing botamon");
    root.VPET_DATA = {
      STAGES: config.stages,
      IDEAL_WEIGHT: config.idealWeight,
      PACING: config.pacing,
      ITEMS: config.items || {},
      EGGS: config.eggs || {},
      PERSONALITIES: config.personalities || {},
      CREATURES: creatures,
      STARTER_IDS: config.starterIds || [],
      OPPONENTS: config.opponents || {},
      TEST_STAGE_FORMS: config.testStageForms || {},
      LEGACY_IDS: config.legacyIds || {},
      LEGACY_STAGES: config.legacyStages || {},
      EXPANSION: expansion || {},
      EVOLUTIONS: { recipes, items: (evolutions && evolutions.items) || {} },
      FIXTURES: Boolean(fixtures),
    };
    return root.VPET_DATA;
  }).catch((err) => {
    console.error(err);
    throw err;
  });
})(window);
