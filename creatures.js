/**
 * Creature roster and evolution tree.
 *
 * Edit this file to change names, colors, placeholder shapes, evolution rules,
 * stage timing, or battle opponents. Game logic reads from window.VPET_DATA.
 *
 * Each creature can later point at a sprite image:
 *   sprite: "sprites/example.png"
 * Leave sprite as "" to keep the CSS geometric placeholder.
 *
 * Evolution rules are checked in order. The first matching rule wins.
 * Always end a list with a fallback rule that has only `to`.
 *
 * Rule fields (all optional except `to`):
 *   maxCareMistakes, minCareMistakes
 *   minEffort          successful training sessions
 *   minWins            battle wins
 *   minWinRate         0-1, ignored until at least one battle
 *   minBattles         total battles fought
 *   maxWeight, minWeight
 */
(function (root) {
  const STAGES = {
    egg: { id: "egg", label: "Egg", order: 0, durationMs: 0, canBattle: false },
    baby1: { id: "baby1", label: "Baby I", order: 1, durationMs: 90 * 1000, canBattle: false },
    baby2: { id: "baby2", label: "Baby II", order: 2, durationMs: 3 * 60 * 1000, canBattle: false },
    child: { id: "child", label: "Child", order: 3, durationMs: 8 * 60 * 1000, canBattle: true },
    adult: { id: "adult", label: "Adult", order: 4, durationMs: 12 * 60 * 1000, canBattle: true },
    perfect: { id: "perfect", label: "Perfect", order: 5, durationMs: 15 * 60 * 1000, canBattle: true },
    ultimate: { id: "ultimate", label: "Ultimate", order: 6, durationMs: 0, canBattle: true },
  };

  const IDEAL_WEIGHT = {
    baby1: { min: 5, max: 14 },
    baby2: { min: 8, max: 18 },
    child: { min: 14, max: 28 },
    adult: { min: 20, max: 36 },
    perfect: { min: 24, max: 42 },
    ultimate: { min: 28, max: 48 },
  };

  const CREATURES = {
    // --- Existing Baby I starters (do not rename ids) ---
    botamon: {
      id: "botamon",
      name: "Botamon",
      stage: "baby1",
      color: "#2b2b2b",
      accent: "#6b6b6b",
      shape: "blob",
      sprite: "",
      evolves: [{ to: "baby2-a" }],
    },
    yukimibotamon: {
      id: "yukimibotamon",
      name: "YukimiBotamon",
      stage: "baby1",
      color: "#eef4ff",
      accent: "#9bb4d8",
      shape: "blob",
      sprite: "",
      evolves: [{ to: "baby2-a" }],
    },
    punimon: {
      id: "punimon",
      name: "Punimon",
      stage: "baby1",
      color: "#f08aa8",
      accent: "#c45d7c",
      shape: "round",
      sprite: "",
      evolves: [{ to: "baby2-b" }],
    },
    pabumon: {
      id: "pabumon",
      name: "Pabumon",
      stage: "baby1",
      color: "#f0a0c8",
      accent: "#c46a96",
      shape: "round",
      sprite: "",
      evolves: [{ to: "baby2-b" }],
    },
    poyomon: {
      id: "poyomon",
      name: "Poyomon",
      stage: "baby1",
      color: "#f4f0ea",
      accent: "#c8c0b4",
      shape: "puff",
      sprite: "",
      evolves: [{ to: "baby2-c" }],
    },
    pichimon: {
      id: "pichimon",
      name: "Pichimon",
      stage: "baby1",
      color: "#7ec8ff",
      accent: "#3d8ec4",
      shape: "puff",
      sprite: "",
      evolves: [{ to: "baby2-c" }],
    },
    yuramon: {
      id: "yuramon",
      name: "Yuramon",
      stage: "baby1",
      color: "#7dce6a",
      accent: "#4a9a3c",
      shape: "seed",
      sprite: "",
      evolves: [{ to: "baby2-d" }],
    },
    nyokimon: {
      id: "nyokimon",
      name: "Nyokimon",
      stage: "baby1",
      color: "#f3d36a",
      accent: "#c4a03a",
      shape: "seed",
      sprite: "",
      evolves: [{ to: "baby2-d" }],
    },

    // --- Baby II placeholders ---
    "baby2-a": {
      id: "baby2-a",
      name: "Baby II Form A",
      stage: "baby2",
      color: "#4a4a4a",
      accent: "#d0d0d0",
      shape: "blob",
      sprite: "",
      evolves: [
        { to: "child-a", maxCareMistakes: 1 },
        { to: "child-e" },
      ],
    },
    "baby2-b": {
      id: "baby2-b",
      name: "Baby II Form B",
      stage: "baby2",
      color: "#e87898",
      accent: "#ffd0de",
      shape: "round",
      sprite: "",
      evolves: [
        { to: "child-b", maxCareMistakes: 1 },
        { to: "child-f" },
      ],
    },
    "baby2-c": {
      id: "baby2-c",
      name: "Baby II Form C",
      stage: "baby2",
      color: "#6eb8f0",
      accent: "#e8f6ff",
      shape: "puff",
      sprite: "",
      evolves: [
        { to: "child-c", maxCareMistakes: 1 },
        { to: "child-g" },
      ],
    },
    "baby2-d": {
      id: "baby2-d",
      name: "Baby II Form D",
      stage: "baby2",
      color: "#8fd15a",
      accent: "#e8f8c8",
      shape: "seed",
      sprite: "",
      evolves: [
        { to: "child-d", maxCareMistakes: 1 },
        { to: "child-h" },
      ],
    },

    // --- Child placeholders ---
    "child-a": {
      id: "child-a",
      name: "Child Form A",
      stage: "child",
      color: "#3a3a3a",
      accent: "#f0b429",
      shape: "tall",
      sprite: "",
      evolves: [
        { to: "adult-a", minEffort: 3, maxCareMistakes: 3 },
        { to: "adult-e" },
      ],
    },
    "child-b": {
      id: "child-b",
      name: "Child Form B",
      stage: "child",
      color: "#e06088",
      accent: "#ffe0ea",
      shape: "tall",
      sprite: "",
      evolves: [
        { to: "adult-b", minEffort: 3, maxCareMistakes: 3 },
        { to: "adult-f" },
      ],
    },
    "child-c": {
      id: "child-c",
      name: "Child Form C",
      stage: "child",
      color: "#3d9ad4",
      accent: "#d8f0ff",
      shape: "tall",
      sprite: "",
      evolves: [
        { to: "adult-c", minEffort: 3, maxCareMistakes: 3 },
        { to: "adult-g" },
      ],
    },
    "child-d": {
      id: "child-d",
      name: "Child Form D",
      stage: "child",
      color: "#5aaa38",
      accent: "#e4f8c4",
      shape: "tall",
      sprite: "",
      evolves: [
        { to: "adult-d", minEffort: 3, maxCareMistakes: 3 },
        { to: "adult-h" },
      ],
    },
    "child-e": {
      id: "child-e",
      name: "Child Form E",
      stage: "child",
      color: "#6a5a4a",
      accent: "#c4b49a",
      shape: "wide",
      sprite: "",
      evolves: [
        { to: "adult-a", minEffort: 5, maxCareMistakes: 6 },
        { to: "adult-e" },
      ],
    },
    "child-f": {
      id: "child-f",
      name: "Child Form F",
      stage: "child",
      color: "#b86878",
      accent: "#f0d0d4",
      shape: "wide",
      sprite: "",
      evolves: [
        { to: "adult-b", minEffort: 5, maxCareMistakes: 6 },
        { to: "adult-f" },
      ],
    },
    "child-g": {
      id: "child-g",
      name: "Child Form G",
      stage: "child",
      color: "#4a7a98",
      accent: "#c8dce8",
      shape: "wide",
      sprite: "",
      evolves: [
        { to: "adult-c", minEffort: 5, maxCareMistakes: 6 },
        { to: "adult-g" },
      ],
    },
    "child-h": {
      id: "child-h",
      name: "Child Form H",
      stage: "child",
      color: "#6a8a40",
      accent: "#d8e8b0",
      shape: "wide",
      sprite: "",
      evolves: [
        { to: "adult-d", minEffort: 5, maxCareMistakes: 6 },
        { to: "adult-h" },
      ],
    },

    // --- Adult placeholders ---
    "adult-a": {
      id: "adult-a",
      name: "Adult Form A",
      stage: "adult",
      color: "#2a2a2a",
      accent: "#f0b429",
      shape: "crest",
      sprite: "",
      evolves: [
        { to: "perfect-a", minWins: 2, maxCareMistakes: 5, minBattles: 2 },
        { to: "perfect-b" },
      ],
    },
    "adult-b": {
      id: "adult-b",
      name: "Adult Form B",
      stage: "adult",
      color: "#d44870",
      accent: "#ffd0dc",
      shape: "crest",
      sprite: "",
      evolves: [
        { to: "perfect-a", minWins: 2, maxCareMistakes: 5, minBattles: 2 },
        { to: "perfect-b" },
      ],
    },
    "adult-c": {
      id: "adult-c",
      name: "Adult Form C",
      stage: "adult",
      color: "#2a7ab0",
      accent: "#c8ecff",
      shape: "crest",
      sprite: "",
      evolves: [
        { to: "perfect-a", minWins: 2, maxCareMistakes: 5, minBattles: 2 },
        { to: "perfect-b" },
      ],
    },
    "adult-d": {
      id: "adult-d",
      name: "Adult Form D",
      stage: "adult",
      color: "#3d8a28",
      accent: "#d8f8a8",
      shape: "crest",
      sprite: "",
      evolves: [
        { to: "perfect-a", minWins: 2, maxCareMistakes: 5, minBattles: 2 },
        { to: "perfect-b" },
      ],
    },
    "adult-e": {
      id: "adult-e",
      name: "Adult Form E",
      stage: "adult",
      color: "#5a4a3a",
      accent: "#d8c8a8",
      shape: "bulk",
      sprite: "",
      evolves: [
        { to: "perfect-a", minWins: 3, minEffort: 6, maxCareMistakes: 6 },
        { to: "perfect-b" },
      ],
    },
    "adult-f": {
      id: "adult-f",
      name: "Adult Form F",
      stage: "adult",
      color: "#8a4858",
      accent: "#e8c8d0",
      shape: "bulk",
      sprite: "",
      evolves: [
        { to: "perfect-a", minWins: 3, minEffort: 6, maxCareMistakes: 6 },
        { to: "perfect-b" },
      ],
    },
    "adult-g": {
      id: "adult-g",
      name: "Adult Form G",
      stage: "adult",
      color: "#3a5a70",
      accent: "#b8d0e0",
      shape: "bulk",
      sprite: "",
      evolves: [
        { to: "perfect-a", minWins: 3, minEffort: 6, maxCareMistakes: 6 },
        { to: "perfect-b" },
      ],
    },
    "adult-h": {
      id: "adult-h",
      name: "Adult Form H",
      stage: "adult",
      color: "#4a6830",
      accent: "#c8d8a0",
      shape: "bulk",
      sprite: "",
      evolves: [
        { to: "perfect-a", minWins: 3, minEffort: 6, maxCareMistakes: 6 },
        { to: "perfect-b" },
      ],
    },

    // --- Perfect / Ultimate placeholders ---
    "perfect-a": {
      id: "perfect-a",
      name: "Perfect Form A",
      stage: "perfect",
      color: "#c9a227",
      accent: "#fff1b0",
      shape: "diamond",
      sprite: "",
      evolves: [
        { to: "ultimate-a", minWins: 4, minEffort: 6, maxCareMistakes: 7, minWinRate: 0.5 },
        { to: "ultimate-b" },
      ],
    },
    "perfect-b": {
      id: "perfect-b",
      name: "Perfect Form B",
      stage: "perfect",
      color: "#7a6a90",
      accent: "#e0d4f0",
      shape: "diamond",
      sprite: "",
      evolves: [
        { to: "ultimate-a", minWins: 5, minEffort: 8, maxCareMistakes: 6, minWinRate: 0.6 },
        { to: "ultimate-b" },
      ],
    },
    "ultimate-a": {
      id: "ultimate-a",
      name: "Ultimate Form A",
      stage: "ultimate",
      color: "#f0d060",
      accent: "#fff8d0",
      shape: "crown",
      sprite: "",
      evolves: [],
    },
    "ultimate-b": {
      id: "ultimate-b",
      name: "Ultimate Form B",
      stage: "ultimate",
      color: "#8a80a8",
      accent: "#ece8f8",
      shape: "crown",
      sprite: "",
      evolves: [],
    },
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

  const OPPONENTS = {
    child: [
      { id: "opp-child-a", name: "Wild Child A", color: "#c45c26", accent: "#ffd2b0", shape: "tall", strength: 3, hp: 22 },
      { id: "opp-child-b", name: "Wild Child B", color: "#3d6b8a", accent: "#c5e4f5", shape: "wide", strength: 4, hp: 24 },
    ],
    adult: [
      { id: "opp-adult-a", name: "Wild Adult A", color: "#8a3d2a", accent: "#f0c2b0", shape: "crest", strength: 6, hp: 30 },
      { id: "opp-adult-b", name: "Wild Adult B", color: "#2a5a4a", accent: "#b8e0d0", shape: "bulk", strength: 7, hp: 32 },
    ],
    perfect: [
      { id: "opp-perfect-a", name: "Wild Perfect A", color: "#6a3d8a", accent: "#e0c8f0", shape: "diamond", strength: 9, hp: 38 },
      { id: "opp-perfect-b", name: "Wild Perfect B", color: "#8a6a2a", accent: "#f0e0b0", shape: "diamond", strength: 10, hp: 40 },
    ],
    ultimate: [
      { id: "opp-ultimate-a", name: "Wild Ultimate A", color: "#8a2a3d", accent: "#f0c0c8", shape: "crown", strength: 12, hp: 46 },
      { id: "opp-ultimate-b", name: "Wild Ultimate B", color: "#2a3d8a", accent: "#c0c8f0", shape: "crown", strength: 13, hp: 48 },
    ],
  };

  const TEST_STAGE_FORMS = {
    baby1: "botamon",
    baby2: "baby2-a",
    child: "child-a",
    adult: "adult-a",
    perfect: "perfect-a",
    ultimate: "ultimate-a",
  };

  root.VPET_DATA = {
    STAGES,
    IDEAL_WEIGHT,
    CREATURES,
    STARTER_IDS,
    OPPONENTS,
    TEST_STAGE_FORMS,
  };
})(window);
