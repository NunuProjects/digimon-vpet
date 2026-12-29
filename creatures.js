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

  root.VPET_DATA_READY = Promise.all([
    loadJson("data/digimon.json"),
    loadJson("data/game-config.json"),
  ]).then(([roster, config]) => {
    const creatures = indexById(roster.digimon);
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
    };
    return root.VPET_DATA;
  }).catch((err) => {
    console.error(err);
    throw err;
  });
})(window);
