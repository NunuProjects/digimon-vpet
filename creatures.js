/**
 * Creature roster, evolution tree, attributes, and pacing.
 *
 * Edit this file to change names, evolution rules, stage timing, battle
 * opponents, or the fast/classic clocks. Game logic reads window.VPET_DATA.
 *
 * Species ids match assets/animations/index.json. If a sheet fails, the
 * game falls back to the CSS placeholder using `color` and `shape`.
 *
 * Stages follow the animation set: baby, rookie, champion, ultimate.
 * Each starter has a usual line. Poor care or weak training can cross
 * onto another existing species of the same stage. There are no leftover
 * fallback characters in the asset set, so every branch uses a real id.
 *
 * Evolution rules are checked in order. The first matching rule wins.
 * End each list with a fallback `{ to: "species-id" }`.
 *
 * Rule fields (all optional except `to`):
 *   maxCareMistakes, minCareMistakes     stage care mistakes
 *   minTrain, maxTrain                  stage training sessions
 *   minEffort                           successful training sessions
 *   minWins, minBattles, minWinRate, maxWinRate
 *   minOverfeeds, maxSleepDisturbances
 *   maxWeight, minWeight
 *   minAgeMs                            extra stage time before this rule can match
 */
(function (root) {
  const STAGES = {
    egg: { id: "egg", label: "Egg", order: 0, canBattle: false },
    baby: { id: "baby", label: "Baby", order: 1, canBattle: false },
    rookie: { id: "rookie", label: "Rookie", order: 2, canBattle: true },
    champion: { id: "champion", label: "Champion", order: 3, canBattle: true },
    ultimate: { id: "ultimate", label: "Ultimate", order: 4, canBattle: true },
  };

  const IDEAL_WEIGHT = {
    baby: { min: 5, max: 14 },
    rookie: { min: 14, max: 28 },
    champion: { min: 20, max: 36 },
    ultimate: { min: 28, max: 48 },
  };

  const PACING = {
    fast: {
      id: "fast",
      label: "Fast",
      hungerDrop: 180 * 1000,
      strengthDrop: 210 * 1000,
      happyDrop: 240 * 1000,
      energyDrop: 300 * 1000,
      messSpawn: 150 * 1000,
      sickTick: 150 * 1000,
      weightTick: 240 * 1000,
      callTimeout: 90 * 1000,
      lightsTimeout: 90 * 1000,
      untreatedDeath: 10 * 60 * 1000,
      emptyHeartDeath: 12 * 60 * 1000,
      neglectDeath: 14 * 60 * 1000,
      sleepHours: 8,
      useRealClock: false,
      dayMs: 24 * 60 * 1000,
      stageMs: { baby: 90 * 1000, rookie: 6 * 60 * 1000, champion: 8 * 60 * 1000 },
    },
    classic: {
      id: "classic",
      label: "Classic",
      hungerDrop: 8 * 60 * 1000,
      strengthDrop: 10 * 60 * 1000,
      happyDrop: 12 * 60 * 1000,
      energyDrop: 15 * 60 * 1000,
      messSpawn: 8 * 60 * 1000,
      sickTick: 6 * 60 * 1000,
      weightTick: 12 * 60 * 1000,
      callTimeout: 5 * 60 * 1000,
      lightsTimeout: 5 * 60 * 1000,
      untreatedDeath: 30 * 60 * 1000,
      emptyHeartDeath: 40 * 60 * 1000,
      neglectDeath: 45 * 60 * 1000,
      sleepHours: 8,
      useRealClock: true,
      dayMs: 24 * 60 * 60 * 1000,
      stageMs: { baby: 10 * 60 * 1000, rookie: 40 * 60 * 1000, champion: 50 * 60 * 1000 },
    },
  };

  function form(id, name, stage, color, accent, shape, attribute, power, evolves) {
    return {
      id,
      name,
      stage,
      color,
      accent,
      shape,
      attribute: attribute || "Free",
      power: power || 8,
      sprite: "",
      evolves: evolves || [],
    };
  }

  const CREATURES = {
    botamon: form("botamon", "Botamon", "baby", "#2b2b2b", "#6b6b6b", "blob", "Free", 6, [{ to: "agumon" }]),
    agumon: form("agumon", "Agumon", "rookie", "#f0a030", "#ffe0a0", "tall", "Vaccine", 18, [
      { to: "greymon", maxCareMistakes: 3, minTrain: 4 },
      { to: "garurumon", minCareMistakes: 4 },
      { to: "kabuterimon", maxTrain: 3 },
      { to: "greymon" },
    ]),
    greymon: form("greymon", "Greymon", "champion", "#d47820", "#ffd0a0", "crest", "Vaccine", 32, [
      { to: "metalgreymon", minBattles: 5, minWinRate: 0.6 },
      { to: "weregarurumon", minBattles: 5, maxWinRate: 0.59 },
      { to: "megakabuterimon", maxCareMistakes: 99, minAgeMs: 12 * 60 * 1000 },
    ]),
    metalgreymon: form("metalgreymon", "MetalGreymon", "ultimate", "#c45c26", "#f0d0b0", "crown", "Vaccine", 48),

    punimon: form("punimon", "Punimon", "baby", "#f08aa8", "#c45d7c", "round", "Free", 6, [{ to: "gabumon" }]),
    gabumon: form("gabumon", "Gabumon", "rookie", "#f0d060", "#fff0b0", "tall", "Data", 18, [
      { to: "garurumon", maxCareMistakes: 3, minTrain: 4 },
      { to: "greymon", minCareMistakes: 4 },
      { to: "angemon", maxTrain: 3 },
      { to: "garurumon" },
    ]),
    garurumon: form("garurumon", "Garurumon", "champion", "#d8c070", "#fff4d0", "crest", "Data", 32, [
      { to: "weregarurumon", minBattles: 5, minWinRate: 0.6 },
      { to: "metalgreymon", minBattles: 5, maxWinRate: 0.59 },
      { to: "magnaangemon", minAgeMs: 12 * 60 * 1000 },
    ]),
    weregarurumon: form("weregarurumon", "WereGarurumon", "ultimate", "#c8b060", "#f8ecc0", "crown", "Data", 48),

    poyomon: form("poyomon", "Poyomon", "baby", "#f4f0ea", "#c8c0b4", "puff", "Free", 6, [{ to: "patamon" }]),
    patamon: form("patamon", "Patamon", "rookie", "#f0c070", "#ffe8c0", "puff", "Vaccine", 16, [
      { to: "angemon", maxCareMistakes: 3, minTrain: 4 },
      { to: "birdramon", minCareMistakes: 4 },
      { to: "angewomon", maxTrain: 3 },
      { to: "angemon" },
    ]),
    angemon: form("angemon", "Angemon", "champion", "#f0e8d0", "#ffffff", "crest", "Vaccine", 30, [
      { to: "magnaangemon", minBattles: 5, minWinRate: 0.6 },
      { to: "garudamon", minBattles: 5, maxWinRate: 0.59 },
      { to: "magnadramon", minAgeMs: 12 * 60 * 1000 },
    ]),
    magnaangemon: form("magnaangemon", "MagnaAngemon", "ultimate", "#e8d8a0", "#fff8e0", "crown", "Vaccine", 46),

    yuramon: form("yuramon", "Yuramon", "baby", "#7dce6a", "#4a9a3c", "seed", "Free", 6, [{ to: "palmon" }]),
    palmon: form("palmon", "Palmon", "rookie", "#6fbf4a", "#d8f0b0", "seed", "Data", 16, [
      { to: "togemon", maxCareMistakes: 3, minTrain: 4 },
      { to: "kabuterimon", minCareMistakes: 4 },
      { to: "ikkakumon", maxTrain: 3 },
      { to: "togemon" },
    ]),
    togemon: form("togemon", "Togemon", "champion", "#3d8a38", "#c8e8a0", "bulk", "Data", 30, [
      { to: "lillymon", minBattles: 5, minWinRate: 0.6 },
      { to: "megakabuterimon", minBattles: 5, maxWinRate: 0.59 },
      { to: "zudomon", minAgeMs: 12 * 60 * 1000 },
    ]),
    lillymon: form("lillymon", "Lillymon", "ultimate", "#e070a0", "#ffd0e4", "crown", "Data", 46),

    nyokimon: form("nyokimon", "Nyokimon", "baby", "#f3d36a", "#c4a03a", "seed", "Free", 6, [{ to: "piyomon" }]),
    piyomon: form("piyomon", "Piyomon", "rookie", "#f08ab0", "#ffd0e0", "round", "Virus", 16, [
      { to: "birdramon", maxCareMistakes: 3, minTrain: 4 },
      { to: "angemon", minCareMistakes: 4 },
      { to: "togemon", maxTrain: 3 },
      { to: "birdramon" },
    ]),
    birdramon: form("birdramon", "Birdramon", "champion", "#e06040", "#ffd0c0", "crest", "Virus", 30, [
      { to: "garudamon", minBattles: 5, minWinRate: 0.6 },
      { to: "magnaangemon", minBattles: 5, maxWinRate: 0.59 },
      { to: "lillymon", minAgeMs: 12 * 60 * 1000 },
    ]),
    garudamon: form("garudamon", "Garudamon", "ultimate", "#d05038", "#f0c0b0", "crown", "Virus", 46),

    pabumon: form("pabumon", "Pabumon", "baby", "#f0a0c8", "#c46a96", "round", "Free", 6, [{ to: "tentomon" }]),
    tentomon: form("tentomon", "Tentomon", "rookie", "#d05050", "#f0c0c0", "wide", "Virus", 17, [
      { to: "kabuterimon", maxCareMistakes: 3, minTrain: 4 },
      { to: "togemon", minCareMistakes: 4 },
      { to: "greymon", maxTrain: 3 },
      { to: "kabuterimon" },
    ]),
    kabuterimon: form("kabuterimon", "Kabuterimon", "champion", "#3a6ad0", "#c0d4f8", "bulk", "Virus", 31, [
      { to: "megakabuterimon", minBattles: 5, minWinRate: 0.6 },
      { to: "lillymon", minBattles: 5, maxWinRate: 0.59 },
      { to: "metalgreymon", minAgeMs: 12 * 60 * 1000 },
    ]),
    megakabuterimon: form("megakabuterimon", "MegaKabuterimon", "ultimate", "#c04040", "#f0c0c0", "crown", "Virus", 47),

    pichimon: form("pichimon", "Pichimon", "baby", "#7ec8ff", "#3d8ec4", "puff", "Free", 6, [{ to: "gomamon" }]),
    gomamon: form("gomamon", "Gomamon", "rookie", "#f0f0f0", "#d0d8e0", "wide", "Data", 16, [
      { to: "ikkakumon", maxCareMistakes: 3, minTrain: 4 },
      { to: "garurumon", minCareMistakes: 4 },
      { to: "kabuterimon", maxTrain: 3 },
      { to: "ikkakumon" },
    ]),
    ikkakumon: form("ikkakumon", "Ikkakumon", "champion", "#e8eef4", "#ffffff", "bulk", "Data", 30, [
      { to: "zudomon", minBattles: 5, minWinRate: 0.6 },
      { to: "weregarurumon", minBattles: 5, maxWinRate: 0.59 },
      { to: "megakabuterimon", minAgeMs: 12 * 60 * 1000 },
    ]),
    zudomon: form("zudomon", "Zudomon", "ultimate", "#d0d8e0", "#ffffff", "crown", "Data", 46),

    yukimibotamon: form("yukimibotamon", "YukimiBotamon", "baby", "#eef4ff", "#9bb4d8", "blob", "Free", 6, [{ to: "tailmon" }]),
    tailmon: form("tailmon", "Tailmon", "rookie", "#f4f0ea", "#ffffff", "tall", "Vaccine", 17, [
      { to: "angewomon", maxCareMistakes: 3, minTrain: 4 },
      { to: "angemon", minCareMistakes: 4 },
      { to: "birdramon", maxTrain: 3 },
      { to: "angewomon" },
    ]),
    angewomon: form("angewomon", "Angewomon", "champion", "#f0e8f4", "#ffffff", "crest", "Vaccine", 31, [
      { to: "magnadramon", minBattles: 5, minWinRate: 0.6 },
      { to: "magnaangemon", minBattles: 5, maxWinRate: 0.59 },
      { to: "garudamon", minAgeMs: 12 * 60 * 1000 },
    ]),
    magnadramon: form("magnadramon", "Magnadramon", "ultimate", "#e8c0d8", "#fff0f8", "crown", "Vaccine", 47),
  };

  const STARTER_IDS = [
    "botamon",
    "punimon",
    "poyomon",
    "yuramon",
    "nyokimon",
    "pabumon",
    "pichimon",
    "yukimibotamon",
  ];

  function opponent(id) {
    const creature = CREATURES[id];
    return {
      id: creature.id,
      name: creature.name,
      stage: creature.stage,
      color: creature.color,
      accent: creature.accent,
      shape: creature.shape,
      attribute: creature.attribute,
      power: creature.power,
      strength: Math.max(3, Math.round(creature.power / 5)),
      hp: 16 + creature.power,
    };
  }

  const OPPONENTS = {
    rookie: [opponent("gabumon"), opponent("patamon"), opponent("tentomon")],
    champion: [opponent("garurumon"), opponent("angemon"), opponent("kabuterimon")],
    ultimate: [opponent("weregarurumon"), opponent("magnaangemon"), opponent("zudomon")],
  };

  const TEST_STAGE_FORMS = {
    baby: "botamon",
    baby1: "botamon",
    rookie: "agumon",
    child: "agumon",
    champion: "greymon",
    adult: "greymon",
    ultimate: "metalgreymon",
    perfect: "metalgreymon",
  };

  const LEGACY_IDS = {
    "baby2-a": "agumon",
    "baby2-b": "gabumon",
    "baby2-c": "patamon",
    "baby2-d": "palmon",
    "child-a": "agumon",
    "child-b": "gabumon",
    "child-c": "patamon",
    "child-d": "palmon",
    "child-e": "agumon",
    "child-f": "gabumon",
    "child-g": "patamon",
    "child-h": "palmon",
    "adult-a": "greymon",
    "adult-b": "garurumon",
    "adult-c": "angemon",
    "adult-d": "togemon",
    "adult-e": "greymon",
    "adult-f": "garurumon",
    "adult-g": "angemon",
    "adult-h": "togemon",
    "perfect-a": "metalgreymon",
    "perfect-b": "weregarurumon",
    "ultimate-a": "metalgreymon",
    "ultimate-b": "weregarurumon",
  };

  const LEGACY_STAGES = {
    baby1: "baby",
    baby2: "rookie",
    child: "rookie",
    adult: "champion",
    perfect: "ultimate",
  };

  root.VPET_DATA = {
    STAGES,
    IDEAL_WEIGHT,
    PACING,
    CREATURES,
    STARTER_IDS,
    OPPONENTS,
    TEST_STAGE_FORMS,
    LEGACY_IDS,
    LEGACY_STAGES,
  };
})(window);
