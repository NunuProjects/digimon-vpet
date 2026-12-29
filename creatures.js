/**
 * Creature roster and evolution tree.
 *
 * Edit this file to change names, evolution rules, stage timing, or battle
 * opponents. Game logic reads from window.VPET_DATA.
 *
 * Species ids match assets/animations/index.json so the player can load
 * the matching sheets. If a sheet fails, the game falls back to the CSS
 * placeholder using `color` and `shape`.
 *
 * Stages follow the animation set: baby, rookie, champion, ultimate.
 * Each starter has one usual line.
 *
 * Evolution rules are checked in order. The first matching rule wins.
 * Always end a list with a fallback rule that has only `to`, or `to` plus
 * `minAgeMs` if a neglected pet should wait longer before growing.
 *
 * Rule fields (all optional except `to`):
 *   maxCareMistakes, minCareMistakes
 *   minEffort          successful training sessions
 *   minWins            battle wins
 *   minWinRate         0-1, ignored until at least one battle
 *   minBattles         total battles fought
 *   maxWeight, minWeight
 *   minAgeMs           extra stage time before this rule can match
 */
(function (root) {
  const STAGES = {
    egg: { id: "egg", label: "Egg", order: 0, durationMs: 0, canBattle: false },
    baby: { id: "baby", label: "Baby", order: 1, durationMs: 90 * 1000, canBattle: false },
    rookie: { id: "rookie", label: "Rookie", order: 2, durationMs: 6 * 60 * 1000, canBattle: true },
    champion: { id: "champion", label: "Champion", order: 3, durationMs: 8 * 60 * 1000, canBattle: true },
    ultimate: { id: "ultimate", label: "Ultimate", order: 4, durationMs: 0, canBattle: true },
  };

  const IDEAL_WEIGHT = {
    baby: { min: 5, max: 14 },
    rookie: { min: 14, max: 28 },
    champion: { min: 20, max: 36 },
    ultimate: { min: 28, max: 48 },
  };

  function form(id, name, stage, color, accent, shape, evolves) {
    return { id, name, stage, color, accent, shape, sprite: "", evolves: evolves || [] };
  }

  const CREATURES = {
    botamon: form("botamon", "Botamon", "baby", "#2b2b2b", "#6b6b6b", "blob", [{ to: "agumon" }]),
    agumon: form("agumon", "Agumon", "rookie", "#f0a030", "#ffe0a0", "tall", [
      { to: "greymon", maxCareMistakes: 3 },
      { to: "greymon", minEffort: 2 },
      { to: "greymon", minWins: 1 },
      { to: "greymon", minAgeMs: 9 * 60 * 1000 },
    ]),
    greymon: form("greymon", "Greymon", "champion", "#d47820", "#ffd0a0", "crest", [
      { to: "metalgreymon", minWins: 2, minEffort: 2 },
      { to: "metalgreymon", minAgeMs: 12 * 60 * 1000 },
    ]),
    metalgreymon: form("metalgreymon", "MetalGreymon", "ultimate", "#c45c26", "#f0d0b0", "crown"),

    punimon: form("punimon", "Punimon", "baby", "#f08aa8", "#c45d7c", "round", [{ to: "gabumon" }]),
    gabumon: form("gabumon", "Gabumon", "rookie", "#f0d060", "#fff0b0", "tall", [
      { to: "garurumon", maxCareMistakes: 3 },
      { to: "garurumon", minEffort: 2 },
      { to: "garurumon", minWins: 1 },
      { to: "garurumon", minAgeMs: 9 * 60 * 1000 },
    ]),
    garurumon: form("garurumon", "Garurumon", "champion", "#d8c070", "#fff4d0", "crest", [
      { to: "weregarurumon", minWins: 2, minEffort: 2 },
      { to: "weregarurumon", minAgeMs: 12 * 60 * 1000 },
    ]),
    weregarurumon: form("weregarurumon", "WereGarurumon", "ultimate", "#c8b060", "#f8ecc0", "crown"),

    poyomon: form("poyomon", "Poyomon", "baby", "#f4f0ea", "#c8c0b4", "puff", [{ to: "patamon" }]),
    patamon: form("patamon", "Patamon", "rookie", "#f0c070", "#ffe8c0", "puff", [
      { to: "angemon", maxCareMistakes: 3 },
      { to: "angemon", minEffort: 2 },
      { to: "angemon", minWins: 1 },
      { to: "angemon", minAgeMs: 9 * 60 * 1000 },
    ]),
    angemon: form("angemon", "Angemon", "champion", "#f0e8d0", "#ffffff", "crest", [
      { to: "magnaangemon", minWins: 2, minEffort: 2 },
      { to: "magnaangemon", minAgeMs: 12 * 60 * 1000 },
    ]),
    magnaangemon: form("magnaangemon", "MagnaAngemon", "ultimate", "#e8d8a0", "#fff8e0", "crown"),

    yuramon: form("yuramon", "Yuramon", "baby", "#7dce6a", "#4a9a3c", "seed", [{ to: "palmon" }]),
    palmon: form("palmon", "Palmon", "rookie", "#6fbf4a", "#d8f0b0", "seed", [
      { to: "togemon", maxCareMistakes: 3 },
      { to: "togemon", minEffort: 2 },
      { to: "togemon", minWins: 1 },
      { to: "togemon", minAgeMs: 9 * 60 * 1000 },
    ]),
    togemon: form("togemon", "Togemon", "champion", "#3d8a38", "#c8e8a0", "bulk", [
      { to: "lillymon", minWins: 2, minEffort: 2 },
      { to: "lillymon", minAgeMs: 12 * 60 * 1000 },
    ]),
    lillymon: form("lillymon", "Lillymon", "ultimate", "#e070a0", "#ffd0e4", "crown"),

    nyokimon: form("nyokimon", "Nyokimon", "baby", "#f3d36a", "#c4a03a", "seed", [{ to: "piyomon" }]),
    piyomon: form("piyomon", "Piyomon", "rookie", "#f08ab0", "#ffd0e0", "round", [
      { to: "birdramon", maxCareMistakes: 3 },
      { to: "birdramon", minEffort: 2 },
      { to: "birdramon", minWins: 1 },
      { to: "birdramon", minAgeMs: 9 * 60 * 1000 },
    ]),
    birdramon: form("birdramon", "Birdramon", "champion", "#e06040", "#ffd0c0", "crest", [
      { to: "garudamon", minWins: 2, minEffort: 2 },
      { to: "garudamon", minAgeMs: 12 * 60 * 1000 },
    ]),
    garudamon: form("garudamon", "Garudamon", "ultimate", "#d05038", "#f0c0b0", "crown"),

    pabumon: form("pabumon", "Pabumon", "baby", "#f0a0c8", "#c46a96", "round", [{ to: "tentomon" }]),
    tentomon: form("tentomon", "Tentomon", "rookie", "#d05050", "#f0c0c0", "wide", [
      { to: "kabuterimon", maxCareMistakes: 3 },
      { to: "kabuterimon", minEffort: 2 },
      { to: "kabuterimon", minWins: 1 },
      { to: "kabuterimon", minAgeMs: 9 * 60 * 1000 },
    ]),
    kabuterimon: form("kabuterimon", "Kabuterimon", "champion", "#3a6ad0", "#c0d4f8", "bulk", [
      { to: "megakabuterimon", minWins: 2, minEffort: 2 },
      { to: "megakabuterimon", minAgeMs: 12 * 60 * 1000 },
    ]),
    megakabuterimon: form("megakabuterimon", "MegaKabuterimon", "ultimate", "#c04040", "#f0c0c0", "crown"),

    pichimon: form("pichimon", "Pichimon", "baby", "#7ec8ff", "#3d8ec4", "puff", [{ to: "gomamon" }]),
    gomamon: form("gomamon", "Gomamon", "rookie", "#f0f0f0", "#d0d8e0", "wide", [
      { to: "ikkakumon", maxCareMistakes: 3 },
      { to: "ikkakumon", minEffort: 2 },
      { to: "ikkakumon", minWins: 1 },
      { to: "ikkakumon", minAgeMs: 9 * 60 * 1000 },
    ]),
    ikkakumon: form("ikkakumon", "Ikkakumon", "champion", "#e8eef4", "#ffffff", "bulk", [
      { to: "zudomon", minWins: 2, minEffort: 2 },
      { to: "zudomon", minAgeMs: 12 * 60 * 1000 },
    ]),
    zudomon: form("zudomon", "Zudomon", "ultimate", "#d0d8e0", "#ffffff", "crown"),

    yukimibotamon: form("yukimibotamon", "YukimiBotamon", "baby", "#eef4ff", "#9bb4d8", "blob", [{ to: "tailmon" }]),
    tailmon: form("tailmon", "Tailmon", "rookie", "#f4f0ea", "#ffffff", "tall", [
      { to: "angewomon", maxCareMistakes: 3 },
      { to: "angewomon", minEffort: 2 },
      { to: "angewomon", minWins: 1 },
      { to: "angewomon", minAgeMs: 9 * 60 * 1000 },
    ]),
    angewomon: form("angewomon", "Angewomon", "champion", "#f0e8f4", "#ffffff", "crest", [
      { to: "magnadramon", minWins: 2, minEffort: 2 },
      { to: "magnadramon", minAgeMs: 12 * 60 * 1000 },
    ]),
    magnadramon: form("magnadramon", "Magnadramon", "ultimate", "#e8c0d8", "#fff0f8", "crown"),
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

  function opponent(id, strength, hp) {
    const creature = CREATURES[id];
    return {
      id: creature.id,
      name: creature.name,
      stage: creature.stage,
      color: creature.color,
      accent: creature.accent,
      shape: creature.shape,
      strength,
      hp,
    };
  }

  const OPPONENTS = {
    rookie: [opponent("gabumon", 3, 22), opponent("patamon", 4, 24), opponent("tentomon", 3, 23)],
    champion: [opponent("garurumon", 6, 30), opponent("angemon", 7, 32), opponent("kabuterimon", 6, 31)],
    ultimate: [opponent("weregarurumon", 12, 46), opponent("magnaangemon", 13, 48), opponent("zudomon", 12, 47)],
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

  // Old placeholder ids from the first gameplay expansion.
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
    CREATURES,
    STARTER_IDS,
    OPPONENTS,
    TEST_STAGE_FORMS,
    LEGACY_IDS,
    LEGACY_STAGES,
  };
})(window);
