(function () {
  "use strict";

  const DATA = window.VPET_DATA;
  const SAVE_KEY_V1 = "digimon-vpet-save-v1";
  const SAVE_KEY = "digimon-vpet-save-v2";
  const MUTE_KEY = "digimon-vpet-muted";
  const SFX_KEY = "digimon-vpet-sfx";
  const MUSIC_KEY = "digimon-vpet-music";
  const COLLECTION_KEY = "digimon-vpet-collection-v1";

  const PACE_KEY = "digimon-vpet-pace";
  const TIME = {
    actionCooldown: 1200,
    trainCooldown: 6000,
    battleCooldown: 8000,
    feedbackMs: 4200,
    offlineFineMs: 2 * 60 * 60 * 1000,
    offlineCap: 72 * 60 * 60 * 1000,
    offlineCoarseStep: 60 * 1000,
    liveTick: 1000,
    simStep: 5000,
    sleepEnergy: 7 * 1000,
  };

  const LOCAL_HOST = location.hostname === "localhost" || location.hostname === "127.0.0.1";
  const params = new URLSearchParams(LOCAL_HOST ? window.location.search : "");
  const TIME_SCALE = clamp(Number(params.get("speed")) || 1, 1, 60);
  const DEBUG = LOCAL_HOST && params.get("debug") === "1";
  let paceId = loadPace();

  function loadPace() {
    const fromQuery = params.get("pace");
    if (fromQuery === "classic" || fromQuery === "fast") return fromQuery;
    const saved = localStorage.getItem(PACE_KEY);
    return saved === "classic" ? "classic" : "fast";
  }

  function pace() {
    return DATA.PACING[paceId] || DATA.PACING.fast;
  }

  function stageDuration(stageId) {
    const table = pace().stageMs || {};
    return table[stageId] || 0;
  }

  const els = {
    screen: document.getElementById("screen"),
    eggView: document.getElementById("egg-view"),
    petView: document.getElementById("pet-view"),
    trainView: document.getElementById("train-view"),
    battleView: document.getElementById("battle-view"),
    evolveView: document.getElementById("evolve-view"),
    deathView: document.getElementById("death-view"),
    hubView: document.getElementById("hub-view"),
    hatchBtn: document.getElementById("hatch-btn"),
    eggShell: document.getElementById("egg-shell"),
    eggName: document.getElementById("egg-name"),
    eggHint: document.getElementById("egg-hint"),
    statusView: document.getElementById("status-view"),
    menuView: document.getElementById("menu-view"),
    bagView: document.getElementById("bag-view"),
    bookView: document.getElementById("book-view"),
    storyView: document.getElementById("story-view"),
    storyChapter: document.getElementById("story-chapter"),
    storyArea: document.getElementById("story-area"),
    storySpeaker: document.getElementById("story-speaker"),
    storyCast: document.getElementById("story-cast"),
    storySprite: document.getElementById("story-sprite"),
    storyEmblem: document.getElementById("story-emblem"),
    storyText: document.getElementById("story-text"),
    storyPartner: document.getElementById("story-partner"),
    storyContinue: document.getElementById("story-continue"),
    storyChoices: document.getElementById("story-choices"),
    storyMore: document.getElementById("story-more"),
    storyHelp: document.getElementById("story-help"),
    installView: document.getElementById("install-view"),
    installStatus: document.getElementById("install-status"),
    installBtn: document.getElementById("install-btn"),
    bookSprite: document.getElementById("book-sprite"),
    bookDetail: document.getElementById("book-detail"),
    statusSprite: document.getElementById("status-sprite"),
    statusName: document.getElementById("status-name"),
    statusMeta: document.getElementById("status-meta"),
    bookProgress: document.getElementById("book-progress"),
    bookName: document.getElementById("book-name"),
    bookStage: document.getElementById("book-stage"),
    bookFlags: document.getElementById("book-flags"),
    bookBlurb: document.getElementById("book-blurb"),
    onlineView: document.getElementById("online-view"),
    onlineTitle: document.getElementById("online-title"),
    onlineStatus: document.getElementById("online-status"),
    onlineList: document.getElementById("online-list"),
    onlineForm: document.getElementById("online-form"),
    onlineInput: document.getElementById("online-input"),
    onlineSubmit: document.getElementById("online-submit"),
    onlineDetail: document.getElementById("online-detail"),
    visitSprite: document.getElementById("visit-sprite"),
    petQuirk: document.getElementById("pet-quirk"),
    quirkLine: document.getElementById("quirk-line"),
    menuTitle: document.getElementById("menu-title"),
    menuList: document.getElementById("menu-list"),
    menuHint: document.getElementById("menu-hint"),
    bagList: document.getElementById("bag-list"),
    bookGrid: document.getElementById("book-grid"),
    toast: document.getElementById("toast"),
    bottomNav: document.getElementById("bottom-nav"),
    hudHunger: document.getElementById("hud-hunger"),
    hudHappy: document.getElementById("hud-happy"),
    hudEnergy: document.getElementById("hud-energy"),
    hudHealth: document.getElementById("hud-health"),
    meterDiscipline: document.getElementById("meter-discipline"),
    feedView: document.getElementById("feed-view"),
    meatBtn: document.getElementById("meat-btn"),
    proteinBtn: document.getElementById("protein-btn"),
    feedCancelBtn: document.getElementById("feed-cancel-btn"),
    sprite: document.getElementById("sprite"),
    petName: document.getElementById("pet-name"),
    petStage: document.getElementById("pet-stage"),
    petStatus: document.getElementById("pet-status"),
    petFeedback: document.getElementById("pet-feedback"),
    callBadge: document.getElementById("call-badge"),
    sleepBadge: document.getElementById("sleep-badge"),
    messRow: document.getElementById("mess-row"),
    meterHunger: document.getElementById("meter-hunger"),
    meterStrength: document.getElementById("meter-strength"),
    meterHappy: document.getElementById("meter-happy"),
    meterEnergy: document.getElementById("meter-energy"),
    meterHealth: document.getElementById("meter-health"),
    weight: document.getElementById("stat-weight"),
    power: document.getElementById("stat-power"),
    effort: document.getElementById("stat-effort"),
    mistakes: document.getElementById("stat-mistakes"),
    battles: document.getElementById("stat-battles"),
    age: document.getElementById("stat-age"),
    condition: document.getElementById("condition-line"),
    trainSprite: document.getElementById("train-sprite"),
    trainRound: document.getElementById("train-round"),
    trainScore: document.getElementById("train-score"),
    trainStopBtn: document.getElementById("train-stop-btn"),
    timingZone: document.getElementById("timing-zone"),
    timingMarker: document.getElementById("timing-marker"),
    battlePlayerSprite: document.getElementById("battle-player-sprite"),
    battleEnemySprite: document.getElementById("battle-enemy-sprite"),
    battlePlayerName: document.getElementById("battle-player-name"),
    battleEnemyName: document.getElementById("battle-enemy-name"),
    battlePlayerHp: document.getElementById("battle-player-hp"),
    battleEnemyHp: document.getElementById("battle-enemy-hp"),
    battlePlayerHpText: document.getElementById("battle-player-hp-text"),
    battleEnemyHpText: document.getElementById("battle-enemy-hp-text"),
    battleLog: document.getElementById("battle-log"),
    battleAttackBtn: document.getElementById("battle-attack-btn"),
    battleGuardBtn: document.getElementById("battle-guard-btn"),
    battleBurstBtn: document.getElementById("battle-burst-btn"),
    evolveSprite: document.getElementById("evolve-sprite"),
    evolveText: document.getElementById("evolve-text"),
    evolveOkBtn: document.getElementById("evolve-ok-btn"),
    deathSprite: document.getElementById("death-sprite"),
    deathText: document.getElementById("death-text"),
    deathEggBtn: document.getElementById("death-egg-btn"),
    deathStorageBtn: document.getElementById("death-storage-btn"),
    confirmModal: document.getElementById("confirm-modal"),
    confirmYesBtn: document.getElementById("confirm-yes-btn"),
    confirmNoBtn: document.getElementById("confirm-no-btn"),
  };

  let collection = loadCollection();
  let state = loadState();
  let sfxOn = loadAudioFlag(SFX_KEY, false);
  let musicOn = loadAudioFlag(MUSIC_KEY, false);
  migrateLegacyMute();
  let mode = "idle";
  let trainSession = null;
  let battleSession = null;
  let animFrame = 0;
  let audioCtx = null;
  let quietSim = false;
  let lastActionAt = 0;
  let pendingEvolve = null;
  let battleBusy = false;
  let wasSleeping = false;
  let deathAnimPlayed = false;
  let evolveAnimToken = 0;
  const sprites = {
    pet: null,
    train: null,
    evolve: null,
    death: null,
    battlePlayer: null,
    battleEnemy: null,
    book: null,
    visit: null,
    story: null,
    status: null,
  };
  const spriteLoads = {};
  const BATTLE_ANIMS = ["battle_idle", "attack", "special", "guard", "dodge", "hit", "ko", "victory", "defeat"];

  function clamp(value, min, max) {
    return Math.max(min, Math.min(max, value));
  }

  function now() {
    return Date.now();
  }

  function creatureById(id) {
    const mapped = (DATA.LEGACY_IDS && DATA.LEGACY_IDS[id]) || id;
    return DATA.CREATURES[mapped] || DATA.CREATURES.botamon;
  }

  function currentCreature() {
    if (state.formId && DATA.CREATURES[state.formId] && (!state.formUntil || now() < state.formUntil)) {
      return creatureById(state.formId);
    }
    if (state.formId && state.formUntil && now() >= state.formUntil) {
      state.formId = "";
      state.formUntil = 0;
      state.formPower = 0;
    }
    return creatureById(state.creatureId);
  }

  function stageInfo(stageId) {
    return DATA.STAGES[stageId] || DATA.STAGES.egg;
  }

  function freshEgg() {
    return {
      version: 2,
      hatched: false,
      dead: false,
      creatureId: null,
      stage: "egg",
      hunger: 3,
      strengthHearts: 3,
      happiness: 3,
      energy: 4,
      health: 4,
      strength: 1,
      effort: 0,
      stageTrain: 0,
      stageCareMistakes: 0,
      stageOverfeeds: 0,
      sleepDisturbances: 0,
      stageBattlesWon: 0,
      stageBattlesLost: 0,
      recentBattles: [],
      lightsOn: true,
      frozen: false,
      medicineDoses: 0,
      ailmentCount: 0,
      discipline: 0,
      stuffed: false,
      inventory: [],
      petUid: "",
      generation: 1,
      inheritPower: 0,
      formId: "",
      formUntil: 0,
      formPower: 0,
      formBase: "",
      formHold: null,
      trait: "",
      stagePraise: 0,
      lastPraiseAt: 0,
      praiseWins: 0,
      scoldWins: 0,
      earnedItems: {},
      weight: 8,
      ageMs: 0,
      stageAgeMs: 0,
      mess: 0,
      careMistakes: 0,
      overfeedCount: 0,
      sick: false,
      injured: false,
      sleeping: false,
      sleepLeftMs: 0,
      calling: null,
      callAgeMs: 0,
      battlesWon: 0,
      battlesLost: 0,
      lastTick: now(),
      lastTrainAt: 0,
      lastBattleAt: 0,
      hungerAcc: 0,
      happyAcc: 0,
      strengthAcc: 0,
      energyAcc: 0,
      messAcc: 0,
      sickAcc: 0,
      weightAcc: 0,
      sleepEnergyAcc: 0,
      neglectMs: 0,
      sickMs: 0,
      starveMs: 0,
      feedback: "",
      feedbackUntil: 0,
      deathCause: "",
      migratedFromV1: false,
      lastCatchUpAppliedMs: 0,
      personality: "curious",
      careLog: {},
      eggId: "plain",
      disciplineAcc: 0,
    };
  }

  function hatchedPet(creatureId) {
    const creature = creatureById(creatureId);
    const next = freshEgg();
    next.hatched = true;
    next.creatureId = creature.id;
    next.stage = creature.stage;
    next.weight = creature.stage === "baby" ? 8 : idealMid(creature.stage);
    next.strength = Math.max(1, stageInfo(creature.stage).order);
    next.strengthHearts = 3;
    return next;
  }

  function idealMid(stageId) {
    const range = DATA.IDEAL_WEIGHT[stageId] || { min: 8, max: 16 };
    return Math.round((range.min + range.max) / 2);
  }

  function loadAudioFlag(key, fallback) {
    const raw = localStorage.getItem(key);
    if (raw === null) return fallback;
    return raw === "1";
  }

  function saveAudioFlags() {
    localStorage.setItem(SFX_KEY, sfxOn ? "1" : "0");
    localStorage.setItem(MUSIC_KEY, musicOn ? "1" : "0");
    localStorage.setItem(MUTE_KEY, sfxOn || musicOn ? "0" : "1");
  }

  function migrateLegacyMute() {
    if (localStorage.getItem(SFX_KEY) !== null || localStorage.getItem(MUSIC_KEY) !== null) return;
    const legacy = localStorage.getItem(MUTE_KEY);
    if (legacy === "0") sfxOn = true;
    saveAudioFlags();
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function yesterdayKey() {
    const d = new Date();
    d.setDate(d.getDate() - 1);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function freshCollection() {
    return {
      version: 1,
      raised: {},
      met: {},
      lastLoginDay: "",
      loginStreak: 0,
      lifetimeWins: 0,
      unlockedEggs: ["plain"],
      selectedEgg: "plain",
      careDay: "",
      careActions: 0,
      careBonusClaimed: false,
      dawncrestAwarded: false,
      loginBonusPending: false,
    };
  }

  function normalizeCollection(raw) {
    const next = { ...freshCollection(), ...(raw || {}) };
    next.raised = next.raised && typeof next.raised === "object" ? next.raised : {};
    next.met = next.met && typeof next.met === "object" ? next.met : {};
    next.loginStreak = Math.max(0, Number(next.loginStreak) || 0);
    next.lifetimeWins = Math.max(0, Number(next.lifetimeWins) || 0);
    next.unlockedEggs = Array.isArray(next.unlockedEggs) ? next.unlockedEggs.filter((id) => DATA.EGGS && DATA.EGGS[id]) : ["plain"];
    if (!next.unlockedEggs.includes("plain")) next.unlockedEggs.unshift("plain");
    if (!DATA.EGGS[next.selectedEgg] || !next.unlockedEggs.includes(next.selectedEgg)) next.selectedEgg = "plain";
    next.careActions = Math.max(0, Number(next.careActions) || 0);
    next.careBonusClaimed = Boolean(next.careBonusClaimed);
    next.dawncrestAwarded = Boolean(next.dawncrestAwarded);
    next.loginBonusPending = Boolean(next.loginBonusPending);
    if (window.VPET_STORY) next.story = window.VPET_STORY.progressOf(next);
    return next;
  }

  function loadCollection() {
    try {
      const raw = localStorage.getItem(COLLECTION_KEY);
      if (raw) return normalizeCollection(JSON.parse(raw));
    } catch (err) {
      console.warn("Collection could not be read", err);
    }
    return freshCollection();
  }

  function saveCollection() {
    localStorage.setItem(COLLECTION_KEY, JSON.stringify(collection));
  }

  function rosterIds() {
    return Object.keys(DATA.CREATURES);
  }

  function recordRaised(id) {
    if (!id || !DATA.CREATURES[id]) return;
    collection.raised[id] = true;
    if (DATA.STARTER_IDS.includes(id)) unlockEgg(id);
    saveCollection();
  }

  function recordMet(id) {
    if (!id || !DATA.CREATURES[id]) return;
    collection.met[id] = true;
    saveCollection();
  }

  function unlockEgg(id) {
    if (!DATA.EGGS[id]) return;
    if (!collection.unlockedEggs.includes(id)) collection.unlockedEggs.push(id);
  }

  function refreshEggUnlocks() {
    if (collection.loginStreak >= 3) unlockEgg("dawn");
    if (collection.lifetimeWins >= 5) unlockEgg("spark");
    DATA.STARTER_IDS.forEach((id) => {
      if (collection.raised[id]) unlockEgg(id);
    });
    if (!collection.unlockedEggs.includes(collection.selectedEgg)) collection.selectedEgg = "plain";
    saveCollection();
  }

  function discoveredCount() {
    return rosterIds().filter((id) => collection.raised[id] || collection.met[id]).length;
  }

  function migrateV1(old) {
    const next = freshEgg();
    if (!old || !old.hatched || !old.baby) {
      next.lastTick = old && old.lastTick ? old.lastTick : now();
      next.migratedFromV1 = true;
      return next;
    }
    const id = DATA.CREATURES[old.baby.id] ? old.baby.id : "botamon";
    const creature = creatureById(id);
    next.hatched = true;
    next.creatureId = creature.id;
    next.stage = "baby";
    next.hunger = clamp(Math.round(4 - (Number(old.hunger) || 0) * 0.4), 0, 4);
    next.happiness = clamp(Math.round((Number(old.happiness) || 4) * 0.4), 0, 4);
    next.energy = 3;
    next.health = 4;
    next.strength = Math.max(1, Number(old.strength) || 1);
    next.effort = 0;
    next.weight = Math.max(4, Number(old.weight) || 8);
    next.ageMs = Math.max(0, (Number(old.ageHours) || 0) * 3600000);
    next.stageAgeMs = 0;
    next.mess = clamp(Number(old.mess) || 0, 0, 4);
    next.lastTick = Number(old.lastTick) || now();
    next.migratedFromV1 = true;
    next.feedback = `${creature.name} save updated. Growth starts from Baby.`;
    next.feedbackUntil = now() + 8000;
    return next;
  }

  function normalizeState(raw) {
    const base = freshEgg();
    const merged = { ...base, ...raw, version: 2 };
    if (merged.creatureId && DATA.LEGACY_IDS && DATA.LEGACY_IDS[merged.creatureId]) {
      merged.creatureId = DATA.LEGACY_IDS[merged.creatureId];
    }
    if (merged.stage && DATA.LEGACY_STAGES && DATA.LEGACY_STAGES[merged.stage]) {
      merged.stage = DATA.LEGACY_STAGES[merged.stage];
    }
    if (merged.hatched && merged.creatureId && DATA.CREATURES[merged.creatureId]) {
      merged.stage = DATA.CREATURES[merged.creatureId].stage;
    } else if (merged.hatched) {
      merged.creatureId = "botamon";
      merged.stage = "baby";
    }
    merged.hunger = clamp(Number(merged.hunger) || 0, 0, 4);
    merged.strengthHearts = clamp(Number(merged.strengthHearts == null ? 3 : merged.strengthHearts) || 0, 0, 4);
    merged.happiness = clamp(Number(merged.happiness) || 0, 0, 4);
    merged.stageTrain = Math.max(0, Number(merged.stageTrain) || 0);
    merged.stageCareMistakes = Math.max(0, Number(merged.stageCareMistakes) || 0);
    merged.stageOverfeeds = Math.max(0, Number(merged.stageOverfeeds) || 0);
    merged.sleepDisturbances = Math.max(0, Number(merged.sleepDisturbances) || 0);
    merged.stageBattlesWon = Math.max(0, Number(merged.stageBattlesWon) || 0);
    merged.stageBattlesLost = Math.max(0, Number(merged.stageBattlesLost) || 0);
    merged.recentBattles = Array.isArray(merged.recentBattles) ? merged.recentBattles.slice(-15) : [];
    merged.lightsOn = merged.lightsOn !== false;
    merged.frozen = Boolean(merged.frozen);
    merged.medicineDoses = Math.max(0, Number(merged.medicineDoses) || 0);
    merged.ailmentCount = Math.max(0, Number(merged.ailmentCount) || 0);
    merged.discipline = clamp(Number(merged.discipline) || 0, 0, 4);
    merged.inventory = Array.isArray(merged.inventory) ? merged.inventory.filter((id) => DATA.ITEMS && DATA.ITEMS[id]) : [];
    merged.stagePraise = Math.max(0, Number(merged.stagePraise) || 0);
    merged.lastPraiseAt = Number(merged.lastPraiseAt) || 0;
    merged.praiseWins = Math.max(0, Number(merged.praiseWins) || 0);
    merged.scoldWins = Math.max(0, Number(merged.scoldWins) || 0);
    merged.earnedItems = merged.earnedItems && typeof merged.earnedItems === "object" ? merged.earnedItems : {};
    merged.stuffed = Boolean(merged.stuffed);
    merged.energy = clamp(Number(merged.energy) || 0, 0, 4);
    merged.health = clamp(Number(merged.health) || 0, 0, 4);
    merged.mess = clamp(Number(merged.mess) || 0, 0, 8);
    merged.weight = Math.max(1, Number(merged.weight) || 8);
    merged.strength = Math.max(0, Number(merged.strength) || 0);
    merged.effort = Math.max(0, Number(merged.effort) || 0);
    merged.careMistakes = Math.max(0, Number(merged.careMistakes) || 0);
    merged.battlesWon = Math.max(0, Number(merged.battlesWon) || 0);
    merged.battlesLost = Math.max(0, Number(merged.battlesLost) || 0);
    merged.personality = DATA.PERSONALITIES && DATA.PERSONALITIES[merged.personality] ? merged.personality : "curious";
    merged.careLog = merged.careLog && typeof merged.careLog === "object" ? merged.careLog : {};
    if (!raw || !raw.careLog) merged.careLog = { train: merged.stageTrain, woken: merged.sleepDisturbances };
    merged.eggId = DATA.EGGS && DATA.EGGS[merged.eggId] ? merged.eggId : "plain";
    merged.disciplineAcc = Math.max(0, Number(merged.disciplineAcc) || 0);
    merged.petUid = merged.petUid || "";
    merged.generation = Math.max(1, Number(merged.generation) || 1);
    merged.inheritPower = Math.max(0, Number(merged.inheritPower) || 0);
    merged.formId = merged.formId && DATA.CREATURES[merged.formId] ? merged.formId : "";
    merged.formUntil = Math.max(0, Number(merged.formUntil) || 0);
    merged.formPower = Math.max(0, Number(merged.formPower) || 0);
    merged.formBase = merged.formBase || "";
    merged.formHold = merged.formHold && typeof merged.formHold === "object" ? merged.formHold : null;
    merged.trait = merged.trait || "";
    if (window.VPET_EXPANSION) window.VPET_EXPANSION.ensurePetUid(merged);
    return merged;
  }

  function loadState() {
    try {
      const v2 = localStorage.getItem(SAVE_KEY);
      if (v2) return normalizeState(JSON.parse(v2));
      const v1 = localStorage.getItem(SAVE_KEY_V1);
      if (v1) return migrateV1(JSON.parse(v1));
    } catch (err) {
      console.warn("Save could not be read", err);
    }
    return freshEgg();
  }

  function saveState() {
    state.lastTick = now();
    localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    saveCollection();
    if (window.VPET_EXPANSION) window.VPET_EXPANSION.save();
  }

  function personalityInfo() {
    const id = (state && state.personality) || "curious";
    return (DATA.PERSONALITIES && DATA.PERSONALITIES[id]) || { id: "curious", name: "Curious", quirk: "Settles with ordinary care." };
  }

  function updatePersonality() {
    if (!state.hatched) return;
    const log = state.careLog || {};
    const mistakes = state.careMistakes || 0;
    const scores = {
      stubborn: mistakes / 3,
      picky: (state.overfeedCount || 0) / 2,
      sleepy: ((log.sleep || 0) + (log.woken || 0)) / 3,
      bold: ((state.battlesWon || 0) + (state.battlesLost || 0)) / 3,
      eager: (log.train || state.stageTrain || 0) / 3,
      steady: ((state.scoldWins || 0) + (state.discipline >= 3 ? 1 : 0)) / 2,
      gentle: mistakes <= 1 ? ((state.praiseWins || 0) + (log.clean || 0) * 0.5) / 3 : 0,
    };
    let next = "curious";
    let best = 1;
    Object.keys(scores).forEach((id) => {
      if (scores[id] >= best) {
        best = scores[id] + 0.001;
        next = id;
      }
    });
    state.personality = next;
  }

  function logCare(kind) {
    state.careLog = state.careLog || {};
    state.careLog[kind] = (state.careLog[kind] || 0) + 1;
    updatePersonality();
  }

  function addFeedback(message, ms) {
    const current = state.feedback && now() < state.feedbackUntil ? `${state.feedback} ` : "";
    setFeedback(`${current}${message}`, ms || 6000);
  }

  function noteCareAction() {
    const today = todayKey();
    if (collection.careDay !== today) {
      collection.careDay = today;
      collection.careActions = 0;
      collection.careBonusClaimed = false;
    }
    collection.careActions += 1;
    if (!collection.careBonusClaimed && collection.careActions >= 3 && state.hatched && !state.dead) {
      collection.careBonusClaimed = true;
      state.happiness = clamp(state.happiness + 1, 0, 4);
      state.energy = clamp(state.energy + 1, 0, 4);
      addFeedback("Daily care bonus: happiness and energy up.");
      sfx("bonus");
    }
    saveCollection();
  }

  function awardDawncrest() {
    if (collection.loginStreak < 3) return;
    unlockEgg("dawn");
    if (!state.hatched || state.dead) return;
    if (state.earnedItems && state.earnedItems.dawncrest) {
      collection.dawncrestAwarded = true;
      return;
    }
    maybeAwardItem("dawncrest", true);
    if (state.earnedItems && state.earnedItems.dawncrest) collection.dawncrestAwarded = true;
  }

  function applyDailyLogin() {
    const today = todayKey();
    if (collection.lastLoginDay === today) {
      refreshEggUnlocks();
      claimLoginBonus();
      awardDawncrest();
      return;
    }
    collection.loginStreak = collection.lastLoginDay === yesterdayKey() ? collection.loginStreak + 1 : 1;
    collection.lastLoginDay = today;
    collection.careDay = today;
    collection.careActions = 0;
    collection.careBonusClaimed = false;
    refreshEggUnlocks();
    collection.loginBonusPending = true;
    claimLoginBonus();
    awardDawncrest();
    saveCollection();
  }

  function claimLoginBonus() {
    if (!collection.loginBonusPending || !state.hatched || state.dead) return;
    collection.loginBonusPending = false;
    state.happiness = clamp(state.happiness + 1, 0, 4);
    state.energy = clamp(state.energy + 1, 0, 4);
    addFeedback(`Daily visit bonus. Streak ${collection.loginStreak}.`);
    sfx("bonus");
  }

  function selectedEgg() {
    return (DATA.EGGS && DATA.EGGS[collection.selectedEgg]) || DATA.EGGS.plain || { id: "plain", name: "Plain Egg", hint: "Hatches a random baby." };
  }

  function cycleEgg(delta) {
    const eggs = collection.unlockedEggs.filter((id) => DATA.EGGS[id]);
    if (!eggs.length) return;
    const index = Math.max(0, eggs.indexOf(collection.selectedEgg));
    collection.selectedEgg = eggs[(index + delta + eggs.length) % eggs.length];
    saveCollection();
    render();
  }

  function setFeedback(message, ms) {
    state.feedback = message;
    state.feedbackUntil = now() + (ms || TIME.feedbackMs);
  }

  function hearts(value) {
    const filled = clamp(Math.round(value), 0, 4);
    return `${filled}/4`;
  }

  function setFill(el, value) {
    if (!el) return;
    el.style.setProperty("--fill", `${clamp(Math.round(value), 0, 4) * 25}%`);
  }

  function showToast() {
    if (!els.toast) return;
    const show = Boolean(state.feedback && now() < state.feedbackUntil && !state.dead);
    els.toast.classList.toggle("hidden", !show);
    els.toast.textContent = show ? state.feedback : "";
  }

  function syncChrome() {
    const hatched = Boolean(state.hatched && !state.dead);
    const stored = window.VPET_EXPANSION && window.VPET_EXPANSION.vault().pets.length;
    const immersive = mode === "train" || mode === "battle" || mode === "evolve" || mode === "feed" || ((!state.hatched || state.dead) && !stored);
    els.screen.classList.toggle("immersive", immersive);
    if (els.bottomNav) {
      els.bottomNav.classList.toggle("hidden", (!hatched && !stored) || immersive);
      const current = uiScreen === "menu" || uiScreen === "options" || uiScreen === "bag" || uiScreen === "online" || uiScreen === "online-panel" || uiScreen === "install" ? "more" : uiScreen === "home" ? "home" : uiScreen;
      els.bottomNav.querySelectorAll("button").forEach((btn) => {
        btn.classList.toggle("active", btn.dataset.nav === current);
      });
    }
    showToast();
  }

  function goNav(section) {
    const stored = window.VPET_EXPANSION && window.VPET_EXPANSION.vault().pets.length;
    if ((!state.hatched || state.dead) && !stored) return;
    if ((!state.hatched || state.dead) && section !== "more" && section !== "home" && section !== "status") return;
    if (busy()) return;
    menuIndex = 0;
    if (section === "home") uiScreen = stored && (!state.hatched || state.dead) ? "storage" : "home";
    else if (section === "status") uiScreen = "status";
    else if (section === "story") {
      openStory();
      return;
    } else if (section === "book") {
      uiScreen = "book";
      const ids = rosterIds();
      const current = ids.indexOf(state.creatureId);
      bookIndex = current >= 0 ? current : 0;
    } else if (section === "more") uiScreen = "menu";
    render();
  }

  function runCare(action) {
    if (action === "feed") openFeed();
    else if (action === "train") startTrain();
    else if (action === "clean") clean();
    else if (action === "sleep") sleepNow();
    else if (action === "lights") toggleLights();
    else if (action === "heal") heal();
    else if (action === "scold") scold();
    else if (action === "praise") praise();
    else if (action === "battle") startBattle();
  }

  function formatAge(ms) {
    const totalMin = Math.floor(ms / 60000);
    if (totalMin < 60) return `${totalMin}m`;
    const hours = Math.floor(totalMin / 60);
    const mins = totalMin % 60;
    return `${hours}h ${mins}m`;
  }

  function weightLabel() {
    const range = DATA.IDEAL_WEIGHT[state.stage];
    if (!range) return `${state.weight}g`;
    if (state.weight > range.max) return `${state.weight}g heavy`;
    if (state.weight < range.min) return `${state.weight}g light`;
    return `${state.weight}g`;
  }

  function conditionStatus() {
    if (!state.hatched || state.dead) return "";
    const name = currentCreature().name;
    if (state.frozen) return `${name} is frozen.`;
    if (state.sleeping && state.lightsOn) return `${name} is asleep with the lights on.`;
    if (state.sleeping) return `${name} is sleeping.`;
    if (state.sick && state.injured) return `${name} is sick and injured.`;
    if (state.sick) return `${name} is sick.`;
    if (state.injured) return `${name} is injured.`;
    if (state.calling === "hungry") return `${name} is hungry!`;
    if (state.calling === "strength") return `${name} needs protein or training!`;
    if (state.calling === "lights") return `${name} wants the lights off!`;
    if (state.calling === "discipline") return `${name} is calling for no reason.`;
    if (state.hunger <= 1) return `${name} is getting hungry.`;
    if (state.strengthHearts <= 1) return `${name} looks weak.`;
    if (state.mess > 0) return `${name} made a mess.`;
    if (state.energy <= 1) return `${name} looks tired.`;
    if (state.happiness <= 1) return `${name} looks bored.`;
    return `${name} is doing fine.`;
  }

  function petHour() {
    if (pace().useRealClock) return new Date().getHours();
    const dayMs = pace().dayMs || 24 * 60 * 1000;
    return (Math.floor((state.ageMs / dayMs) * 24) + 9) % 24;
  }

  function isBedtime() {
    const hour = petHour();
    return hour >= 20 || hour < 8;
  }

  function currentPower() {
    const creature = currentCreature();
    const bold = state.personality === "bold" ? 2 : 0;
    const inherit = window.VPET_EXPANSION ? window.VPET_EXPANSION.powerBonus(state) : 0;
    return (creature.power || 8) + state.strengthHearts * 2 + Math.floor(state.effort / 2) + bold + inherit;
  }

  function winRate() {
    const recent = state.recentBattles || [];
    if (!recent.length) {
      const total = state.battlesWon + state.battlesLost;
      return total ? state.battlesWon / total : 0;
    }
    const wins = recent.filter(Boolean).length;
    return wins / recent.length;
  }

  function attributeBonus(playerAttr, enemyAttr) {
    if (!playerAttr || !enemyAttr || playerAttr === "Free" || enemyAttr === "Free") return 0;
    if (playerAttr === enemyAttr) return 0;
    const beats = { Vaccine: "Virus", Virus: "Data", Data: "Vaccine" };
    if (beats[playerAttr] === enemyAttr) return 0.1;
    if (beats[enemyAttr] === playerAttr) return -0.1;
    return 0;
  }

  function resetStageCounters() {
    state.stageTrain = 0;
    state.stageCareMistakes = 0;
    state.stageOverfeeds = 0;
    state.sleepDisturbances = 0;
    state.stageBattlesWon = 0;
    state.stageBattlesLost = 0;
    state.ailmentCount = 0;
  }

  function paintSprite(el, creature) {
    el.dataset.id = creature.id;
    el.dataset.stage = creature.stage;
    el.dataset.shape = creature.shape || "blob";
    if (el.classList.contains("anim-ready")) return;
    el.style.backgroundColor = creature.color || "#7ec8ff";
    if (creature.sprite) {
      el.style.backgroundImage = `url("${creature.sprite}")`;
      el.classList.add("has-sprite");
    } else {
      el.style.backgroundImage = "";
      el.classList.remove("has-sprite");
    }
  }

  function waitMs(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  function withTimeout(promise, ms, fallback) {
    return Promise.race([
      Promise.resolve(promise).catch(() => fallback),
      waitMs(ms).then(() => fallback),
    ]);
  }

  function restingLoop() {
    if (state.frozen) return "sleep";
    if (state.sleeping) return "sleep";
    if (state.sick) return "sick";
    if (state.injured) return "injured";
    if (state.hunger <= 1) return "hungry";
    if (state.strengthHearts <= 1) return "tired";
    if (state.mess >= 2) return "dirty";
    if (state.energy <= 1) return "tired";
    if (state.happiness <= 1) return "sad";
    return "idle";
  }

  function spriteUsable(sprite, el) {
    return Boolean(sprite && sprite.canvas && el && el.contains(sprite.canvas));
  }

  function destroySprite(key) {
    if (sprites[key]) {
      const el = sprites[key].container;
      try { sprites[key].destroy(); } catch (err) { /* ignore */ }
      if (el && el.digimonSprite === sprites[key]) el.digimonSprite = null;
      sprites[key] = null;
    }
  }

  function destroyAllSprites() {
    Object.keys(sprites).forEach(destroySprite);
  }

  async function ensureSprite(key, el, species, opts) {
    if (!el) return null;
    const creature = creatureById(species);
    paintSprite(el, creature);
    if (window.DigimonAnimations) el.classList.add("anim-pending");
    if (!window.DigimonAnimations) return null;
    if (sprites[key] && !spriteUsable(sprites[key], el)) sprites[key] = null;
    if (!sprites[key] && spriteUsable(el.digimonSprite, el)) sprites[key] = el.digimonSprite;
    if (sprites[key] && sprites[key].species === species) {
      el.classList.add("anim-ready");
      if (opts && opts.facing) sprites[key].setFacing(opts.facing);
      if (opts && opts.loop) sprites[key].setLoop(opts.loop);
      return sprites[key];
    }
    if (spriteLoads[key] === species) return sprites[key];
    spriteLoads[key] = species;
    try {
      if (sprites[key]) {
        await withTimeout(sprites[key].setSpecies(species), 6000, null);
      } else {
        sprites[key] = await withTimeout(
          DigimonAnimations.create(el, species, { loop: (opts && opts.loop) || "idle", facing: (opts && opts.facing) || "left" }),
          6000,
          null
        );
      }
      if (sprites[key]) {
        el.classList.remove("anim-pending");
        el.classList.add("anim-ready");
        el.style.background = "none";
        if (opts && opts.facing) sprites[key].setFacing(opts.facing);
        if (opts && opts.loop) sprites[key].setLoop(opts.loop);
      } else {
        el.classList.remove("anim-ready");
        el.classList.remove("anim-pending");
        paintSprite(el, creature);
      }
      return sprites[key];
    } catch (err) {
      el.classList.remove("anim-ready");
      el.classList.remove("anim-pending");
      paintSprite(el, creature);
      return null;
    } finally {
      if (spriteLoads[key] === species) spriteLoads[key] = null;
    }
  }

  async function playSprite(sprite, name, timeoutMs) {
    if (!sprite || !name) return false;
    try {
      return await withTimeout(sprite.play(name, { force: true }), timeoutMs || 2200, false);
    } catch (err) {
      return false;
    }
  }

  function waitForEvent(sprite, eventName, timeoutMs) {
    return new Promise((resolve) => {
      if (!sprite) {
        resolve(false);
        return;
      }
      let done = false;
      const finish = (ok) => {
        if (done) return;
        done = true;
        if (sprite.onEvent === handler) sprite.onEvent = previous;
        resolve(ok);
      };
      const previous = sprite.onEvent;
      const handler = (event, animation) => {
        if (previous) previous(event, animation);
        if (event === eventName) finish(true);
      };
      sprite.onEvent = handler;
      setTimeout(() => finish(false), timeoutMs || 900);
    });
  }

  async function playPet(name) {
    const sprite = await ensureSprite("pet", els.sprite, currentCreature().id, { loop: restingLoop() });
    await playSprite(sprite, name);
    if (sprite) sprite.setLoop(restingLoop());
  }

  async function playEvolveSequence() {
    if (!pendingEvolve || pendingEvolve.animStarted) return;
    pendingEvolve.animStarted = true;
    const token = ++evolveAnimToken;
    const sprite = await ensureSprite("evolve", els.evolveSprite, pendingEvolve.fromId, { loop: "idle" });
    if (token !== evolveAnimToken) return;
    if (sprite) {
      const swapWait = waitForEvent(sprite, "swap", 1400);
      playSprite(sprite, "evolve_out", 1600);
      await swapWait;
      if (token !== evolveAnimToken) return;
      await withTimeout(sprite.setSpecies(pendingEvolve.toId), 2000, null);
      await playSprite(sprite, "evolve_in", 1600);
    } else {
      paintSprite(els.evolveSprite, creatureById(pendingEvolve.toId));
    }
  }

  async function playDeathAnim() {
    if (deathAnimPlayed) return;
    deathAnimPlayed = true;
    const sprite = await ensureSprite("death", els.deathSprite, currentCreature().id, { loop: "idle" });
    await playSprite(sprite, "death", 2200);
  }

  async function syncAnims() {
    if (state.dead) {
      playDeathAnim();
      return;
    }
    if (!state.hatched) return;
    if (mode === "train") {
      const sprite = await ensureSprite("train", els.trainSprite, currentCreature().id, { loop: "idle" });
      if (sprite && trainSession && trainSession.round === 1 && !trainSession.animStarted) {
        trainSession.animStarted = true;
        playSprite(sprite, "train");
      }
      return;
    }
    if (mode === "battle" && battleSession) {
      await ensureSprite("battlePlayer", els.battlePlayerSprite, currentCreature().id, { loop: "battle_idle", facing: "right" });
      await ensureSprite("battleEnemy", els.battleEnemySprite, battleSession.foe.id, { loop: "battle_idle", facing: "left" });
      return;
    }
    if (mode === "evolve" && pendingEvolve) {
      playEvolveSequence();
      return;
    }
    if (uiScreen === "online-panel" && visitCard && visitCard.pet && onlinePanel === "Visit") {
      await ensureSprite("visit", els.visitSprite, visitCard.pet.creatureId, { loop: "greet" });
      return;
    }
    if (uiScreen === "status") {
      await ensureSprite("status", els.statusSprite, currentCreature().id, { loop: restingLoop() });
      return;
    }
    if (uiScreen === "book") {
      const id = rosterIds()[bookIndex];
      const known = Boolean(collection.raised[id] || collection.met[id]);
      if (!known) {
        destroySprite("book");
        els.bookSprite.classList.remove("anim-ready", "anim-pending");
        els.bookSprite.innerHTML = "";
        return;
      }
      await ensureSprite("book", els.bookSprite, id, { loop: "idle" });
      return;
    }
    const sprite = await ensureSprite("pet", els.sprite, currentCreature().id, { loop: restingLoop() });
    if (!sprite) return;
    if (wasSleeping && !state.sleeping) playSprite(sprite, "wake");
    wasSleeping = state.sleeping;
    sprite.setLoop(restingLoop());
  }

  let uiScreen = "home";
  let menuIndex = 0;
  let bookIndex = 0;
  let onlinePanel = "";
  let onlineLines = [];
  let onlineNote = "Checking the server.";
  let pendingTradeId = "";
  let visitCard = null;
  let storyBattle = null;
  let storySignature = "";
  let deferredInstall = null;

  const MENUS = {
    root: [
      { id: "bag", label: "Bag", icon: "i-book" },
      { id: "storage", label: "Storage", icon: "i-storage" },
      { id: "farm", label: "Farm", icon: "i-farm" },
      { id: "quests", label: "Quests", icon: "i-quest" },
      { id: "colosseum", label: "Colosseum", icon: "i-cup" },
      { id: "raid", label: "Raid", icon: "i-raid" },
      { id: "shop", label: "Shop", icon: "i-shop" },
      { id: "evolve", label: "Evolve", icon: "i-evolve" },
      { id: "online", label: "Online" },
      { id: "options", label: "Settings" },
    ],
    online: [
      { id: "account", label: "Account" },
      { id: "cloud", label: "Cloud Save" },
      { id: "obattle", label: "Online Battle" },
      { id: "trade", label: "Trade" },
      { id: "visit", label: "Visit" },
      { id: "ranks", label: "Rankings" },
      { id: "gifts", label: "Care Gifts" },
    ],
    care: [
      { id: "feed", label: "Feed" },
      { id: "train", label: "Train" },
      { id: "clean", label: "Clean" },
      { id: "sleep", label: "Sleep" },
      { id: "lights", label: "Lights" },
      { id: "heal", label: "Heal" },
      { id: "scold", label: "Scold" },
      { id: "praise", label: "Praise" },
    ],
    options: [
      { id: "freeze", label: "Freeze" },
      { id: "pace", label: "Pace" },
      { id: "music", label: "Music" },
      { id: "sfx", label: "Effects" },
      { id: "install", label: "Install" },
      { id: "export", label: "Export Save" },
      { id: "import", label: "Import Save" },
      { id: "reset", label: "New Egg" },
    ],
  };

  function currentMenu() {
    if (uiScreen === "care") return MENUS.care;
    if (uiScreen === "options") return MENUS.options;
    if (uiScreen === "online") return MENUS.online;
    return MENUS.root;
  }

  function moveMenu(delta) {
    if (!state.hatched) {
      cycleEgg(delta);
      return;
    }
    if (uiScreen === "book") {
      const ids = rosterIds();
      bookIndex = (bookIndex + delta + ids.length) % ids.length;
      render();
      return;
    }
    if (uiScreen === "story") {
      const count = els.storyChoices.childElementCount;
      if (count) menuIndex = (menuIndex + delta + count) % count;
      renderStory();
      return;
    }
    if (uiScreen === "online-panel" && onlineLines.length) {
      menuIndex = (menuIndex + delta + onlineLines.length) % onlineLines.length;
      render();
      return;
    }
    const items = currentMenu();
    menuIndex = (menuIndex + delta + items.length) % items.length;
    render();
  }

  function openMenu() {
    const stored = window.VPET_EXPANSION && window.VPET_EXPANSION.vault().pets.length;
    if ((!state.hatched || state.dead) && !stored) return;
    uiScreen = "menu";
    menuIndex = 0;
    render();
  }

  function closeMenu() {
    if (uiScreen === "options" || uiScreen === "bag" || ["storage", "farm", "quests", "colosseum", "raid", "shop", "evolve"].includes(uiScreen)) {
      uiScreen = "menu";
      menuIndex = 0;
    } else if (uiScreen === "online-panel") {
      uiScreen = "online";
      menuIndex = 0;
      onlinePanel = "";
    } else if (uiScreen === "online" || uiScreen === "install") {
      uiScreen = "menu";
      menuIndex = 0;
    } else {
      uiScreen = "home";
    }
    render();
  }

  function confirmMenu() {
    if (mode === "train") {
      stopTrainMarker();
      return;
    }
    if (!state.hatched && uiScreen !== "menu") {
      if (uiScreen === "storage" || uiScreen === "farm") return;
      hatch();
      return;
    }
    if (state.dead && uiScreen !== "menu") {
      if (uiScreen === "storage" || uiScreen === "farm") return;
      resetPet();
      return;
    }
    if (uiScreen === "home") {
      return;
    }
    if (uiScreen === "story") {
      advanceStory();
      return;
    }
    if (uiScreen === "install") {
      promptInstall();
      return;
    }
    if (uiScreen === "status" || uiScreen === "bag" || uiScreen === "book") return;
    if (["storage", "farm", "quests", "colosseum", "raid", "shop", "evolve"].includes(uiScreen)) return;
    if (uiScreen === "online-panel") {
      const line = onlineLines[menuIndex];
      if (line && line.action) line.action();
      return;
    }
    const item = currentMenu()[menuIndex];
    if (!item) return;
    if (uiScreen === "menu") {
      if (item.id === "status") uiScreen = "status";
      else if (item.id === "bag") uiScreen = "bag";
      else if (item.id === "story") openStory();
      else if (item.id === "book") {
        uiScreen = "book";
        const ids = rosterIds();
        const current = ids.indexOf(state.creatureId);
        bookIndex = current >= 0 ? current : 0;
      }
      else if (item.id === "battle") startBattle();
      else if (item.id === "care") { uiScreen = "care"; menuIndex = 0; }
      else if (item.id === "options") { uiScreen = "options"; menuIndex = 0; }
      else if (item.id === "online") { uiScreen = "online"; menuIndex = 0; openOnline(); }
      else if (["storage", "farm", "quests", "colosseum", "raid", "shop", "evolve"].includes(item.id)) {
        uiScreen = item.id;
        menuIndex = 0;
      }
      render();
      return;
    }
    if (uiScreen === "online") {
      openOnlinePanel(item.id);
      return;
    }
    if (item.id === "feed") openFeed();
    else if (item.id === "train") startTrain();
    else if (item.id === "clean") clean();
    else if (item.id === "sleep") sleepNow();
    else if (item.id === "lights") toggleLights();
    else if (item.id === "heal") heal();
    else if (item.id === "scold") scold();
    else if (item.id === "praise") praise();
    else if (item.id === "freeze") toggleFreeze();
    else if (item.id === "pace") togglePace();
    else if (item.id === "music") toggleMusic();
    else if (item.id === "sfx") toggleSfx();
    else if (item.id === "reset") requestNewEgg();
    else if (item.id === "install") openInstall();
    else if (item.id === "export") exportSave();
    else if (item.id === "import") importSave();
  }

  let menuSignature = "";

  function renderMenuList() {
    const items = currentMenu();
    const hero = document.querySelector(".more-hero");
    if (hero) hero.hidden = uiScreen !== "menu";
    els.menuTitle.textContent = uiScreen === "options" ? "Settings" : uiScreen === "online" ? "Online" : "More";
    const signature = [uiScreen, menuIndex, state.frozen, paceId, musicOn, sfxOn, state.lightsOn, items.map((item) => item.id).join(",")].join("|");
    if (signature === menuSignature && els.menuList.childElementCount === items.length) return;
    menuSignature = signature;
    els.menuList.innerHTML = "";
    items.forEach((item, index) => {
      const li = document.createElement("li");
      let label = item.label;
      if (item.id === "freeze") label = state.frozen ? "Thaw" : "Freeze";
      if (item.id === "pace") label = `Pace: ${pace().label}`;
      if (item.id === "music") label = musicOn ? "Music: On" : "Music: Off";
      if (item.id === "sfx") label = sfxOn ? "Effects: On" : "Effects: Off";
      if (item.id === "lights") label = state.lightsOn ? "Lights Off" : "Lights On";
      if (item.icon) {
        li.classList.add("menu-mode");
        li.innerHTML = `<svg class="icon"><use href="#${item.icon}"/></svg><span>${label}</span>`;
      } else li.textContent = label;
      if (index === menuIndex) li.classList.add("active");
      li.addEventListener("click", () => {
        menuIndex = index;
        confirmMenu();
      });
      els.menuList.appendChild(li);
    });
  }

  function renderEgg() {
    const egg = selectedEgg();
    els.eggName.textContent = egg.name;
    els.eggHint.textContent = egg.hint;
    els.eggShell.className = "egg";
    if (egg.id === "dawn") els.eggShell.classList.add("dawn");
    else if (egg.id === "spark") els.eggShell.classList.add("spark");
    else if (egg.starter) els.eggShell.classList.add("line");
  }

  function storyContext() {
    const creature = state.hatched ? currentCreature() : null;
    return {
      partnerName: creature ? creature.name : "your partner",
      stage: state.stage,
      stageLabel: stageInfo(state.stage).label,
      personality: state.personality || "curious",
      personalityName: personalityInfo().name,
      speciesId: creature ? creature.id : "",
      speciesName: creature ? creature.name : "",
      happiness: state.happiness,
      discipline: state.discipline,
      applyReward: applyStoryReward,
    };
  }

  function applyStoryReward(reward) {
    if (!reward || !state.hatched || state.dead) return;
    if (reward.happiness) state.happiness = clamp(state.happiness + reward.happiness, 0, 4);
    if (reward.energy) state.energy = clamp(state.energy + reward.energy, 0, 4);
    if (reward.item && DATA.ITEMS[reward.item] && !(state.inventory || []).includes(reward.item) && (state.inventory || []).length < 6) {
      state.inventory.push(reward.item);
    }
  }

  function openStory() {
    if (!window.VPET_STORY || !window.VPET_STORY.isReady()) {
      setFeedback("The story pages are still loading.");
      render();
      return;
    }
    const story = window.VPET_STORY.progressOf(collection);
    if (story.flags.restartNotice && window.VPET_STORY.nodes().restart_notice) {
      story.node = "restart_notice";
      story.line = 0;
      story.flags.restartNotice = false;
    }
    if (!story.node) story.node = window.VPET_STORY.startNode();
    if (story.node && window.VPET_STORY.isReady() && !window.VPET_STORY.nodes()[story.node]) {
      story.flags.restartNotice = true;
      story.node = "restart_notice";
      story.line = 0;
      story.ending = "";
    }
    const partnerKey = state.hatched && !state.dead ? `${state.creatureId}:${state.stage}` : "none";
    if (story.partnerKey && story.partnerKey !== partnerKey && story.seenBridge !== partnerKey) {
      story.flags.bridge = true;
      story.seenBridge = partnerKey;
      story.node = state.dead || !state.hatched ? "bridge_gone" : "bridge_changed";
    }
    story.partnerKey = partnerKey;
    uiScreen = "story";
    menuIndex = 0;
    saveState();
    render();
  }

  function storyEmblemSvg(who) {
    const marks = {
      voss: '<svg viewBox="0 0 96 96"><rect width="96" height="96" rx="18" fill="#2c3038"/><circle cx="48" cy="36" r="16" fill="#e0c2b0"/><path d="M24 78c4-16 14-24 24-24s20 8 24 24" fill="#c45a3a"/><rect x="30" y="30" width="36" height="4" fill="#1a1c20"/></svg>',
      ivo: '<svg viewBox="0 0 96 96"><rect width="96" height="96" rx="18" fill="#2a3344"/><circle cx="48" cy="36" r="16" fill="#d5dde8"/><path d="M24 78c4-16 14-24 24-24s20 8 24 24" fill="#8aa0b8"/><rect x="34" y="58" width="28" height="6" fill="#e8eef6"/></svg>',
      ward: '<svg viewBox="0 0 96 96"><rect width="96" height="96" rx="18" fill="#2a2834"/><circle cx="48" cy="36" r="16" fill="#e6d7b0"/><path d="M24 78c4-16 14-24 24-24s20 8 24 24" fill="#6a6248"/><circle cx="48" cy="62" r="5" fill="#d8c48a"/></svg>',
      ruth: '<svg viewBox="0 0 96 96"><rect width="96" height="96" rx="18" fill="#24302c"/><circle cx="48" cy="36" r="16" fill="#d5ddd4"/><path d="M24 78c4-16 14-24 24-24s20 8 24 24" fill="#6d8478"/><rect x="46" y="54" width="4" height="22" fill="#e8efe8"/></svg>',
      nico: '<svg viewBox="0 0 96 96"><rect width="96" height="96" rx="16" fill="#33261c"/><circle cx="48" cy="36" r="16" fill="#f0c090"/><path d="M24 78c4-16 14-24 24-24s20 8 24 24" fill="#a86a32"/><path d="M34 34h8M54 34h8" stroke="#3a2414" stroke-width="2"/></svg>',
      sera: '<svg viewBox="0 0 96 96"><rect width="96" height="96" rx="18" fill="#1e2830"/><circle cx="48" cy="36" r="16" fill="#c5d7e2"/><path d="M24 78c4-16 14-24 24-24s20 8 24 24" fill="#4d6d7c"/><rect x="40" y="56" width="16" height="4" fill="#9bb8c8"/></svg>',
      lenore: '<svg viewBox="0 0 96 96"><rect width="96" height="96" rx="18" fill="#243038"/><circle cx="48" cy="36" r="16" fill="#e4d2c4"/><path d="M24 78c4-16 14-24 24-24s20 8 24 24" fill="#7a9aaa"/><rect x="44" y="54" width="8" height="18" fill="#e8eef2"/><rect x="39" y="59" width="18" height="8" fill="#e8eef2"/></svg>',
    };
    return marks[who] || marks.voss;
  }

  function storyScene(node) {
    if (node && node.scene) return node.scene;
    const name = String((node && node.area) || "").toLowerCase();
    if (/ark|cup|measure floor/.test(name)) return "ark";
    if (/chapel|veil|watch/.test(name)) return "chapel";
    if (/yard|rail|locked/.test(name)) return "yard";
    if (/garden|hedge/.test(name)) return "garden";
    if (/ward|confusion|hospital/.test(name)) return "wards";
    if (/quarter|furnace|triage/.test(name)) return "hospital";
    if (/quarter|mess|room|bunk|sync/.test(name)) return "quarters";
    if (/gallery|chair|peniel|office/.test(name)) return "gallery";
    return "station";
  }

  function renderStory() {
    const api = window.VPET_STORY;
    if (!api || !api.isReady()) {
      els.storyText.textContent = "The story pages could not be opened.";
      return;
    }
    const story = api.progressOf(collection);
    const node = api.currentNode(story);
    const ctx = storyContext();
    if (!node) {
      els.storyChapter.textContent = "Story";
      els.storyText.textContent = "This page is missing. Back returns to the menu.";
      els.storyChoices.innerHTML = "";
      return;
    }
    const line = api.currentLine(node, story);
    const choices = api.visibleChoices(node, ctx, story);
    const signature = [story.node, story.line, menuIndex, state.creatureId, state.personality, choices.map((choice) => choice.label).join(",")].join("|");
    const chapterTitles = (api.meta() && api.meta().chapters) || [];
    const chapterNumber = node.chapter || story.chapter;
    els.storyChapter.textContent = node.chapterTitle || (chapterTitles[chapterNumber - 1] ? `Chapter ${chapterNumber}: ${chapterTitles[chapterNumber - 1]}` : `Chapter ${chapterNumber}`);
    els.storyArea.textContent = node.area || "";
    if (els.storyView) els.storyView.dataset.scene = storyScene(node);
    const speaker = api.fill(line.speaker || "", ctx);
    els.storySpeaker.hidden = !speaker;
    els.storySpeaker.textContent = speaker;
    if (story.node === "journal") {
      const recent = (story.journal || []).slice(-8);
      els.storyText.textContent = recent.length ? recent.join("\n\n") : "The journal is still blank.";
    } else {
      els.storyText.textContent = api.fill(line.text || "", ctx);
    }
    const aside = api.partnerLine(line, ctx);
    els.storyPartner.hidden = !aside;
    els.storyPartner.textContent = aside;
    const cast = api.castId(line, ctx);
    const human = api.isHumanCast && api.isHumanCast(line.cast);
    const castCreature = !human && cast ? creatureById(cast) : null;
    const sameSpecies = Boolean(castCreature && ctx.speciesId && cast === ctx.speciesId && line.cast && line.cast !== "partner");
    if (els.storyCast) {
      els.storyCast.hidden = !sameSpecies;
      els.storyCast.textContent = sameSpecies ? `${speaker || castCreature.name} is a ${castCreature.name}, the same species as ${ctx.partnerName}.` : "";
    }
    if (els.storyEmblem) {
      els.storyEmblem.hidden = !human;
      els.storyEmblem.dataset.who = human ? line.cast : "";
      els.storyEmblem.setAttribute("aria-label", human ? speaker || line.cast : "");
      els.storyEmblem.innerHTML = human ? storyEmblemSvg(line.cast) : "";
    }
    if (els.storySprite) {
      const showId = human ? "" : (cast || (state.hatched && !state.dead ? state.creatureId : ""));
      els.storySprite.hidden = !showId;
      if (showId) ensureSprite("story", els.storySprite, showId, { loop: "idle", facing: line.cast === "partner" || !line.cast ? "right" : "left" });
    }
    const canContinue = !choices.length;
    if (els.storyContinue) {
      els.storyContinue.classList.toggle("hidden", !canContinue);
      els.storyContinue.textContent = node.battle && api.atLastLine(node, story) ? "Start the fight" : "Continue";
    }
    els.storyHelp.textContent = node.battle && api.atLastLine(node, story)
      ? "A fight is waiting. Tap Continue, or press OK."
      : choices.length
        ? "Tap a choice to take it."
        : "Tap Continue to keep reading.";
    if (signature === storySignature && els.storyChoices.childElementCount === choices.length) {
      updateStoryChoiceCue();
      return;
    }
    storySignature = signature;
    els.storyChoices.innerHTML = "";
    choices.forEach((choice, index) => {
      const li = document.createElement("li");
      const locked = choice.require && !api.meets(choice.require, ctx, story);
      const label = api.fill(choice.label, ctx);
      li.textContent = locked ? `${label} (not yet)` : label;
      if (index === menuIndex) li.classList.add("active");
      li.addEventListener("click", () => {
        menuIndex = index;
        advanceStory();
      });
      els.storyChoices.appendChild(li);
    });
    updateStoryChoiceCue();
    const active = els.storyChoices.querySelector("li.active");
    if (active && active.scrollIntoView) active.scrollIntoView({ block: "nearest" });
  }

  function updateStoryChoiceCue() {
    if (!els.storyMore || !els.storyChoices) return;
    const list = els.storyChoices;
    const overflow = list.scrollHeight > list.clientHeight + 4;
    const atEnd = list.scrollTop + list.clientHeight >= list.scrollHeight - 4;
    els.storyMore.classList.toggle("hidden", !overflow || atEnd);
  }

  function goStory(nextId) {
    const api = window.VPET_STORY;
    const story = api.progressOf(collection);
    const node = api.currentNode(story);
    const ctx = storyContext();
    api.remember(story, node, ctx);
    api.applyEffects(node, ctx, story);
    let dest = nextId || (node && api.nextOf(node, ctx, story)) || story.node;
    if (dest === "journal" && node && node.hub) story.flags.journalReturn = story.node;
    if (dest === "journal_back") dest = story.flags.journalReturn || "c1_hub";
    if (dest === "leave_story") {
      story.node = story.node;
      uiScreen = "home";
      saveState();
      render();
      return;
    }
    story.node = dest;
    story.line = 0;
    const arrived = api.currentNode(story);
    if (arrived && arrived.chapter) story.chapter = Math.max(story.chapter, arrived.chapter);
    menuIndex = 0;
    storySignature = "";
    saveState();
    render();
  }

  function advanceStory() {
    const api = window.VPET_STORY;
    if (!api || !api.isReady()) return;
    const story = api.progressOf(collection);
    const node = api.currentNode(story);
    const ctx = storyContext();
    if (!node) return;
    if (node.needCare && state.hatched && !state.dead) {
      if (state.sleeping || state.hunger <= 1 || state.energy <= 0 || state.sick) {
        renderStory();
        els.storyHelp.textContent = `${currentCreature().name} needs care before the road continues.`;
        return;
      }
    }
    if (!api.atLastLine(node, story)) {
      api.remember(story, node, ctx);
      story.line = (story.line || 0) + 1;
      storySignature = "";
      saveState();
      render();
      return;
    }
    if (node.battle) {
      startStoryBattle(node);
      return;
    }
    const choices = api.visibleChoices(node, ctx, story);
    if (choices.length) {
      const choice = choices[menuIndex] || choices[0];
      if (choice.require && !api.meets(choice.require, ctx, story)) {
        els.storyHelp.textContent = choice.locked || "That path is not open yet.";
        return;
      }
      if (choice.set) Object.keys(choice.set).forEach((key) => { story.flags[key] = choice.set[key]; });
      if (choice.bond) story.bond = Math.max(0, Math.min(10, story.bond + choice.bond));
      goStory(choice.next);
      return;
    }
    goStory();
  }

  function startStoryBattle(node) {
    if (!state.hatched || state.dead) {
      els.storyHelp.textContent = "A partner has to be here for this fight.";
      return;
    }
    if (!stageInfo(state.stage).canBattle) {
      goStory(node.battle.underleveled || node.battle.lose);
      return;
    }
    if (state.sleeping || state.sick || state.injured || state.energy <= 0 || state.strengthHearts <= 0) {
      els.storyHelp.textContent = "Heal, rest, and feed strength before this fight.";
      return;
    }
    const foeCreature = creatureById(node.battle.foeId);
    const foe = {
      id: foeCreature.id,
      name: node.battle.name || foeCreature.name,
      stage: foeCreature.stage,
      attribute: foeCreature.attribute || "Free",
      power: node.battle.power || foeCreature.power || 16,
      strength: node.battle.strength || 3,
      hp: node.battle.hp || 22,
      color: foeCreature.color,
    };
    recordMet(foe.id);
    const stage = stageInfo(state.stage);
    const playerMax = 16 + stage.order * 4 + state.strength * 2 + Math.floor((collection.story.bond || 0) / 2);
    mode = "battle";
    storyBattle = { win: node.battle.win, lose: node.battle.lose };
    battleSession = {
      foe,
      playerMax,
      enemyMax: foe.hp,
      playerHp: playerMax,
      enemyHp: foe.hp,
      burstsLeft: 2,
      guarding: false,
      over: false,
    };
    state.energy = clamp(state.energy - 1, 0, 4);
    els.battleLog.textContent = `${foe.name} stands in the road.`;
    render();
    setBattleButtons(false);
    preloadBattle().then(() => {
      if (mode === "battle" && battleSession && !battleSession.over) setBattleButtons(true);
    });
  }

  function finishStoryBattle(won, done) {
    if (state.dead) {
      uiScreen = "home";
      return;
    }
    const story = window.VPET_STORY.progressOf(collection);
    if (won) story.bond = Math.min(10, story.bond + 1);
    story.node = won ? done.win : done.lose;
    storySignature = "";
    saveState();
  }

  function openInstall() {
    uiScreen = "install";
    render();
  }

  function renderInstall() {
    const standalone = window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone;
    if (standalone) els.installStatus.textContent = "This copy is already running from the home screen.";
    else if (deferredInstall) els.installStatus.textContent = "This browser can install the app. Tap Install to start.";
    else els.installStatus.textContent = "Use the steps below. The Install button appears when the browser offers it.";
  }

  function promptInstall() {
    if (!deferredInstall) {
      renderInstall();
      return;
    }
    deferredInstall.prompt();
    deferredInstall = null;
    renderInstall();
  }

  function renderBook() {
    const ids = rosterIds();
    const id = ids[bookIndex] || ids[0];
    const creature = creatureById(id);
    const raised = Boolean(collection.raised[id]);
    const met = Boolean(collection.met[id]);
    const known = raised || met;
    els.bookProgress.textContent = `${discoveredCount()} / ${ids.length} found`;
    els.bookSprite.classList.toggle("unknown", !known);
    if (els.bookDetail) els.bookDetail.classList.toggle("unknown-entry", !known);
    if (!known) {
      els.bookSprite.classList.remove("anim-ready");
      els.bookSprite.style.background = "";
      els.bookSprite.innerHTML = "";
      els.bookName.textContent = "???";
      els.bookStage.textContent = stageInfo(creature.stage).label;
      els.bookFlags.textContent = "Not raised or met yet.";
      els.bookBlurb.textContent = "Raise or battle this Digimon to fill the page.";
      renderBookGrid();
      return;
    }
    paintSprite(els.bookSprite, creature);
    els.bookName.textContent = creature.name;
    els.bookStage.textContent = stageInfo(creature.stage).label;
    const flags = [];
    if (raised) flags.push("Raised");
    if (met) flags.push("Met");
    els.bookFlags.textContent = flags.join(" · ");
    els.bookBlurb.textContent = creature.blurb || "A partner from this collection.";
    renderBookGrid();
  }

  let bookGridSignature = "";

  function renderBookGrid() {
    if (!els.bookGrid) return;
    const ids = rosterIds();
    const signature = [bookIndex, ids.map((id) => `${id}:${collection.raised[id] ? 1 : 0}${collection.met[id] ? 1 : 0}`).join(",")].join("|");
    if (signature === bookGridSignature && els.bookGrid.childElementCount === ids.length) return;
    bookGridSignature = signature;
    els.bookGrid.innerHTML = "";
    ids.forEach((id, index) => {
      const creature = creatureById(id);
      const known = Boolean(collection.raised[id] || collection.met[id]);
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "book-cell" + (known ? "" : " unknown") + (index === bookIndex ? " active" : "");
      btn.setAttribute("aria-label", known ? creature.name : "Unknown partner");
      const sprite = document.createElement("div");
      sprite.className = "sprite mini" + (known ? "" : " unknown");
      sprite.dataset.fit = "center";
      if (known) {
        paintSprite(sprite, creature);
        ensureSprite("book-" + id, sprite, id, { loop: "idle" });
      }
      const label = document.createElement("span");
      label.textContent = known ? creature.name : "???";
      if (!known) {
        const mark = document.createElement("span");
        mark.className = "unknown-mark";
        mark.textContent = "?";
        btn.appendChild(mark);
      } else {
        btn.appendChild(sprite);
      }
      btn.appendChild(label);
      btn.addEventListener("click", () => {
        bookIndex = index;
        renderBook();
      });
      els.bookGrid.appendChild(btn);
    });
  }

  function renderBag() {
    els.bagList.innerHTML = "";
    const bag = state.inventory || [];
    if (!bag.length) {
      const li = document.createElement("li");
      li.textContent = "No items yet.";
      els.bagList.appendChild(li);
      return;
    }
    bag.forEach((id) => {
      const item = DATA.ITEMS[id];
      const li = document.createElement("li");
      li.textContent = item ? `${item.name}: ${item.hint}` : id;
      els.bagList.appendChild(li);
    });
  }

  function showView(name) {
    const views = {
      egg: els.eggView,
      pet: els.petView,
      status: els.statusView,
      menu: els.menuView,
      bag: els.bagView,
      book: els.bookView,
      story: els.storyView,
      install: els.installView,
      online: els.onlineView,
      feed: els.feedView,
      train: els.trainView,
      battle: els.battleView,
      evolve: els.evolveView,
      death: els.deathView,
      hub: els.hubView,
    };
    Object.keys(views).forEach((key) => {
      views[key].classList.toggle("hidden", key !== name);
    });
    if (els.screen) els.screen.classList.toggle("story-mode", name === "story");
    requestAnimationFrame(() => {
      if (window.DigimonAnimations && DigimonAnimations.layoutAll) DigimonAnimations.layoutAll();
    });
  }

  function busy() {
    return mode === "train" || mode === "battle" || mode === "evolve" || mode === "feed";
  }

  function canAct() {
    if (!state.hatched || state.dead || state.frozen || busy()) return false;
    if (now() - lastActionAt < TIME.actionCooldown) return false;
    return true;
  }

  function markAction() {
    quietSim = false;
    lastActionAt = now();
  }

  function clearCallIf(kind) {
    if (state.calling === kind) {
      state.calling = null;
      state.callAgeMs = 0;
    }
  }

  function maybeStartCall() {
    if (state.calling || state.dead || state.frozen) return;
    if (state.sleeping && state.lightsOn) state.calling = "lights";
    else if (!state.sleeping && state.hunger <= 0) state.calling = "hungry";
    else if (!state.sleeping && state.strengthHearts <= 0) state.calling = "strength";
    else if (!state.sleeping && state.hunger >= 4 && state.happiness >= 3 && state.discipline < 4 && Math.random() < 0.002) {
      state.calling = "discipline";
    }
    if (state.calling) {
      state.callAgeMs = 0;
      sfx("call");
    }
  }

  function registerMistake(reason) {
    state.careMistakes += 1;
    state.stageCareMistakes += 1;
    updatePersonality();
    state.happiness = clamp(state.happiness - 1, 0, 4);
    state.calling = null;
    state.callAgeMs = 0;
    setFeedback(`Care mistake: ${reason}.`);
    sfx("mistake");
  }

  function startSleep() {
    state.sleeping = true;
    state.sleepLeftMs = (pace().sleepHours || 8) * ((pace().dayMs || 86400000) / 24);
    if (state.lightsOn) {
      state.calling = "lights";
      state.callAgeMs = 0;
    }
  }

  function wakeUp() {
    state.sleeping = false;
    state.sleepLeftMs = 0;
    state.sleepEnergyAcc = 0;
    state.lightsOn = true;
    if (state.calling === "lights") {
      state.calling = null;
      state.callAgeMs = 0;
    }
  }

  function disturbSleep() {
    if (!state.sleeping) return false;
    state.sleepDisturbances += 1;
    logCare("woken");
    wakeUp();
    setFeedback(`${currentCreature().name} was woken up.`);
    return true;
  }

  function makeSick(reason) {
    if (state.sick) return;
    state.sick = true;
    state.ailmentCount += 1;
    state.medicineDoses = Math.max(state.medicineDoses, 1);
    state.health = clamp(state.health - 1, 0, 4);
    setFeedback(`${currentCreature().name} got sick (${reason}).`);
    sfx("sick");
  }

  function makeInjured(reason) {
    if (state.injured) return;
    state.injured = true;
    state.ailmentCount += 1;
    state.medicineDoses = Math.max(state.medicineDoses, 1 + (Math.random() < 0.35 ? 1 : 0));
    state.health = clamp(state.health - 1, 0, 4);
    setFeedback(`${currentCreature().name} is injured (${reason}).`);
  }

  function checkDeath() {
    if (!state.hatched || state.dead) return;
    let cause = "";
    if (state.health <= 0) cause = "health ran out";
    else if (state.starveMs >= pace().emptyHeartDeath) cause = "empty hearts";
    else if (state.sickMs >= pace().untreatedDeath) cause = "untreated sickness or injury";
    else if (state.ailmentCount >= 15) cause = "too many illnesses";
    else if (state.stageCareMistakes >= 20) cause = "too many care mistakes";
    else if (state.neglectMs >= pace().neglectDeath) cause = "prolonged neglect";
    if (!cause) return;
    state.dead = true;
    state.sleeping = false;
    state.calling = null;
    state.deathCause = cause;
    if (window.VPET_EXPANSION) window.VPET_EXPANSION.recordDeath(state, currentCreature().name);
    mode = "idle";
    sfx("death");
  }

  function pickEvolution(creature) {
    const rules = creature.evolves || [];
    const battles = state.stageBattlesWon + state.stageBattlesLost;
    const rate = winRate();
    const ageScale = paceId === "classic" ? 5 : 1;
    for (let i = 0; i < rules.length; i += 1) {
      const rule = rules[i];
      if (rule.maxCareMistakes != null && state.stageCareMistakes > rule.maxCareMistakes) continue;
      if (rule.minCareMistakes != null && state.stageCareMistakes < rule.minCareMistakes) continue;
      if (rule.minTrain != null && state.stageTrain < rule.minTrain) continue;
      if (rule.maxTrain != null && state.stageTrain > rule.maxTrain) continue;
      if (rule.minEffort != null && state.effort < rule.minEffort) continue;
      if (rule.minWins != null && state.stageBattlesWon < rule.minWins) continue;
      if (rule.minBattles != null && battles < rule.minBattles) continue;
      if (rule.minWinRate != null && battles > 0 && rate < rule.minWinRate) continue;
      if (rule.maxWinRate != null && rate > rule.maxWinRate) continue;
      if (rule.minOverfeeds != null && state.stageOverfeeds < rule.minOverfeeds) continue;
      if (rule.maxSleepDisturbances != null && state.sleepDisturbances > rule.maxSleepDisturbances) continue;
      if (rule.maxWeight != null && state.weight > rule.maxWeight) continue;
      if (rule.minWeight != null && state.weight < rule.minWeight) continue;
      if (rule.minAgeMs != null && state.stageAgeMs < rule.minAgeMs * ageScale) continue;
      if (rule.minHappiness != null && state.happiness < rule.minHappiness) continue;
      if (rule.minDiscipline != null && state.discipline < rule.minDiscipline) continue;
      if (rule.needItem && !(state.inventory || []).includes(rule.needItem)) continue;
      return rule;
    }
    return null;
  }

  function evolveIfReady(silent) {
    if (!state.hatched || state.dead || state.frozen) return false;
    const duration = stageDuration(state.stage);
    if (!duration || state.stageAgeMs < duration) return false;
    const rule = pickEvolution(currentCreature());
    const nextId = rule && rule.to;
    if (!nextId || !DATA.CREATURES[nextId]) return false;
    if (rule.needItem) {
      state.inventory = (state.inventory || []).filter((id) => id !== rule.needItem);
    }
    const from = currentCreature();
    const next = creatureById(nextId);
    state.creatureId = next.id;
    state.stage = next.stage;
    recordRaised(next.id);
    state.stageAgeMs = 0;
    state.weight = clamp(state.weight + 3, 1, 80);
    state.happiness = clamp(state.happiness + 1, 0, 4);
    resetStageCounters();
    state.stagePraise = 0;
    pendingEvolve = {
      fromId: pendingEvolve && pendingEvolve.fromId ? pendingEvolve.fromId : from.id,
      fromName: pendingEvolve && pendingEvolve.fromName ? pendingEvolve.fromName : from.name,
      toId: next.id,
      toName: next.name,
      stageLabel: stageInfo(next.stage).label,
    };
    if (!silent) {
      mode = "evolve";
      sfx("evolve");
    }
    return true;
  }

  function advance(dtMs, silent) {
    quietSim = Boolean(silent);
    if (!state.hatched || state.dead || dtMs <= 0) return;
    if (state.frozen) return;
    const clock = pace();
    const dt = dtMs * TIME_SCALE;
    state.ageMs += dt;

    if (state.sleeping) {
      state.sleepLeftMs -= dt;
      state.sleepEnergyAcc += dt;
      state.hungerAcc += dt * 0.45;
      state.strengthAcc += dt * 0.45;
      const sleepNeed = state.personality === "sleepy" ? TIME.sleepEnergy * 0.65 : TIME.sleepEnergy;
      while (state.sleepEnergyAcc >= sleepNeed) {
        state.sleepEnergyAcc -= sleepNeed;
        state.energy = clamp(state.energy + 1, 0, 4);
      }
      if (state.sleepLeftMs <= 0 || !isBedtime()) wakeUp();
    } else {
      state.stageAgeMs += dt;
      state.hungerAcc += dt;
      state.strengthAcc += dt;
      state.happyAcc += dt;
      state.energyAcc += dt;
      state.messAcc += dt;
      state.weightAcc += dt;
      if (state.sick || state.injured) {
        state.sickAcc += dt;
        state.sickMs += dt;
      } else {
        state.sickMs = 0;
      }
    }

    while (state.hungerAcc >= clock.hungerDrop) {
      state.hungerAcc -= clock.hungerDrop;
      state.hunger = clamp(state.hunger - 1, 0, 4);
      state.stuffed = false;
    }
    while (state.strengthAcc >= clock.strengthDrop) {
      state.strengthAcc -= clock.strengthDrop;
      if (!state.sleeping) state.strengthHearts = clamp(state.strengthHearts - 1, 0, 4);
    }
    while (state.happyAcc >= clock.happyDrop) {
      state.happyAcc -= clock.happyDrop;
      if (!state.sleeping) state.happiness = clamp(state.happiness - 1, 0, 4);
      if (!state.sleeping && state.personality !== "steady") {
        state.disciplineAcc = (state.disciplineAcc || 0) + 1;
        if (state.disciplineAcc >= 2) {
          state.disciplineAcc = 0;
          state.discipline = clamp(state.discipline - 1, 0, 4);
        }
      }
    }
    while (state.energyAcc >= clock.energyDrop) {
      state.energyAcc -= clock.energyDrop;
      if (!state.sleeping) state.energy = clamp(state.energy - 1, 0, 4);
    }
    while (state.messAcc >= clock.messSpawn) {
      state.messAcc -= clock.messSpawn;
      if (state.mess < 8) state.mess += 1;
    }
    while (state.weightAcc >= clock.weightTick) {
      state.weightAcc -= clock.weightTick;
      if (state.weight > 6) state.weight -= 1;
    }
    while (state.sickAcc >= clock.sickTick) {
      state.sickAcc -= clock.sickTick;
      state.health = clamp(state.health - 1, 0, 4);
    }

    if (state.hunger <= 0 || state.strengthHearts <= 0) state.starveMs += dt;
    else state.starveMs = 0;

    const neglected = state.hunger <= 0 || state.strengthHearts <= 0 || state.sick || state.injured || state.health <= 1;
    if (neglected) state.neglectMs += dt;
    else state.neglectMs = Math.max(0, state.neglectMs - dt * 0.5);

    if (state.mess >= 8 && !state.sick) makeSick("too much mess");
    if (!state.sleeping && isBedtime() && state.stage !== "baby") startSleep();

    if (state.calling) {
      state.callAgeMs += dt;
      const timeout = state.calling === "lights" ? clock.lightsTimeout : clock.callTimeout;
      if (state.callAgeMs >= timeout) {
        if (state.calling === "discipline") {
          state.calling = null;
          state.callAgeMs = 0;
        } else {
          const reason = state.calling === "hungry" ? "ignored hunger"
            : state.calling === "strength" ? "ignored weakness"
            : state.calling === "lights" ? "left the lights on"
            : "ignored a call";
          registerMistake(reason);
        }
      }
    } else {
      maybeStartCall();
    }

    if (!silent) evolveIfReady(false);
    else {
      while (evolveIfReady(true)) {
        /* keep evolving through missed stages while away */
      }
    }

    checkDeath();
  }

  function catchUp() {
    const elapsed = Math.max(0, now() - (state.lastTick || now()));
    if (!state.hatched || state.dead || state.frozen) {
      state.lastTick = now();
      return;
    }
    const capped = Math.min(elapsed, TIME.offlineCap);
    state.lastCatchUpAppliedMs = capped;
    let remaining = capped;
    let simulated = 0;
    while (remaining > 0 && !state.dead) {
      const stepSize = simulated < TIME.offlineFineMs ? TIME.simStep : TIME.offlineCoarseStep;
      const step = Math.min(stepSize, remaining);
      advance(step, true);
      remaining -= step;
      simulated += step;
    }
    quietSim = false;
    state.lastTick = now();
    if (window.VPET_EXPANSION) window.VPET_EXPANSION.tickFarm(capped);
    if (elapsed > 15000) {
      const mins = Math.max(1, Math.round(capped / 60000));
      const capNote = elapsed > TIME.offlineCap ? " Catch-up was capped at 72 hours." : "";
      setFeedback(`Caught up ${mins} min while you were away.${capNote}`, 6000);
    }
    if (pendingEvolve && !state.dead) mode = "evolve";
  }

  window.VPET_GAME = {
    getState: () => state,
    setScreen(name) { uiScreen = name; render(); },
    save() { saveState(); render(); },
    feedback(text) { setFeedback(text); render(); },
    foeById,
    startChallenge(foeId, challenge) {
      const foe = foeById(foeId);
      if (!foe) {
        setFeedback("That opponent is missing.");
        render();
        return;
      }
      startBattle(foe, challenge);
    },
    replaceActive(next) {
      state = normalizeState(next);
      saveState();
      render();
    },
    storeActive() {
      if (!window.VPET_EXPANSION || !state.hatched || state.dead) return "No partner to store.";
      if (window.VPET_EXPANSION.storageFull()) return "Storage is full.";
      const vault = window.VPET_EXPANSION.vault();
      window.VPET_EXPANSION.ensurePetUid(state);
      if (vault.pets.some((pet) => pet.petUid === state.petUid)) return "That partner is already stored.";
      vault.pets.push(window.VPET_EXPANSION.snapshotPet(state));
      window.VPET_EXPANSION.save();
      state = freshEgg();
      uiScreen = "storage";
      saveState();
      render();
      return "";
    },
    activateStored(petUid) {
      if (!window.VPET_EXPANSION) return "Storage is unavailable.";
      const vault = window.VPET_EXPANSION.vault();
      const stored = window.VPET_EXPANSION.findStored(petUid);
      if (!stored) return "That partner is not in storage.";
      if (state.hatched && !state.dead) {
        if (window.VPET_EXPANSION.storageFull() && vault.pets.length >= (window.VPET_EXPANSION.expansion().storageSlots || 8)) {
          // swapping frees the stored slot first
        }
        if (vault.pets.length >= (window.VPET_EXPANSION.expansion().storageSlots || 8) && !vault.pets.some((pet) => pet.petUid === petUid)) {
          return "Storage is full.";
        }
      }
      window.VPET_EXPANSION.removeStored(petUid);
      if (state.hatched && !state.dead) vault.pets.push(window.VPET_EXPANSION.snapshotPet(state));
      window.VPET_EXPANSION.save();
      stored.stored = false;
      stored.lastTick = now();
      state = normalizeState(stored);
      uiScreen = "home";
      saveState();
      render();
      return "";
    },
  };

  function hatch() {
    const egg = selectedEgg();
    const starter = egg.starter && DATA.CREATURES[egg.starter]
      ? egg.starter
      : DATA.STARTER_IDS[Math.floor(Math.random() * DATA.STARTER_IDS.length)];
    state = hatchedPet(starter);
    if (window.VPET_EXPANSION) window.VPET_EXPANSION.applyInherit(state);
    state.eggId = egg.id || "plain";
    if (egg.happiness != null) state.happiness = clamp(egg.happiness, 0, 4);
    if (egg.discipline != null) state.discipline = clamp(egg.discipline, 0, 4);
    if (egg.strengthHearts != null) state.strengthHearts = clamp(egg.strengthHearts, 0, 4);
    pendingEvolve = null;
    mode = "idle";
    recordRaised(state.creatureId);
    updatePersonality();
    setFeedback(`${currentCreature().name} hatched from a ${egg.name}!`);
    claimLoginBonus();
    awardDawncrest();
    sfx("hatch");
    deathAnimPlayed = false;
    saveState();
    render();
    playPet("hatch");
  }

  function openFeed() {
    if (!canAct()) return;
    if (state.sleeping) {
      disturbSleep();
      playPet("wake");
      saveState();
      render();
      return;
    }
    mode = "feed";
    render();
  }

  function closeFeed() {
    mode = "idle";
    render();
  }

  function feedMeat() {
    if (mode !== "feed") return;
    markAction();
    const name = currentCreature().name;
    if (state.personality === "stubborn" && state.hunger > 0 && state.hunger < 4 && Math.random() < 0.25) {
      setFeedback(`${name} is feeling stubborn and refused meat.`);
      playPet("refuse");
      sfx("refuse");
    } else if (state.hunger >= 4) {
      if (!state.stuffed) {
        state.stuffed = true;
        state.stageOverfeeds += 1;
        state.overfeedCount += 1;
        state.weight += 1;
        setFeedback(`${name} refused more meat. That counts as an overfeed.`);
        if (state.stageOverfeeds >= 3) makeSick("overfeeding");
      } else {
        setFeedback(`${name} will not eat more until a hunger heart empties.`);
      }
      playPet("refuse");
    } else {
      state.hunger = clamp(state.hunger + 1, 0, 4);
      state.weight += 1;
      state.mess = clamp(state.mess + 1, 0, 8);
      state.happiness = clamp(state.happiness + 1, 0, 4);
      clearCallIf("hungry");
      setFeedback(`${name} ate meat.`);
      playPet("eat");
      sfx("feed");
      noteCareAction();
    }
    mode = "idle";
    uiScreen = "home";
    updatePersonality();
    saveState();
    render();
  }

  function feedProtein() {
    if (mode !== "feed") return;
    markAction();
    const name = currentCreature().name;
    if (state.personality === "picky" && state.strengthHearts > 0 && state.strengthHearts < 4 && Math.random() < 0.3) {
      setFeedback(`${name} is feeling picky and refused protein.`);
      playPet("refuse");
      sfx("refuse");
    } else if (state.strengthHearts >= 4) {
      setFeedback(`${name} refused protein.`);
      playPet("refuse");
    } else {
      state.strengthHearts = clamp(state.strengthHearts + 1, 0, 4);
      state.weight += 2;
      state.energy = clamp(state.energy + 1, 0, 4);
      clearCallIf("strength");
      setFeedback(`${name} took protein.`);
      playPet("eat");
      sfx("feed");
      noteCareAction();
    }
    mode = "idle";
    uiScreen = "home";
    updatePersonality();
    saveState();
    render();
  }

  function clean() {
    if (!canAct()) return;
    if (state.sleeping) {
      disturbSleep();
      playPet("wake");
      saveState();
      render();
      return;
    }
    markAction();
    if (state.mess <= 0) {
      setFeedback("Already clean.");
      playPet("refuse");
    } else {
      state.mess = 0;
      state.happiness = clamp(state.happiness + 1, 0, 4);
      clearCallIf("dirty");
      setFeedback(`${currentCreature().name} is clean again.`);
      sfx("clean");
      playPet("clean");
      logCare("clean");
      noteCareAction();
    }
    uiScreen = "home";
    saveState();
    render();
  }

  function toggleLights() {
    if (!state.hatched || state.dead || state.frozen || busy()) return;
    markAction();
    if (state.sleeping) {
      if (state.lightsOn) {
        state.lightsOn = false;
        clearCallIf("lights");
        setFeedback("Lights off.");
      } else {
        state.lightsOn = true;
        disturbSleep();
        playPet("wake");
      }
    } else {
      state.lightsOn = !state.lightsOn;
      setFeedback(state.lightsOn ? "Lights on." : "Lights off.");
    }
    uiScreen = "home";
    saveState();
    render();
  }

  function scold() {
    if (!canAct()) return;
    markAction();
    if (state.calling === "discipline") {
      state.discipline = clamp(state.discipline + 1, 0, 4);
      state.scoldWins += 1;
      clearCallIf("discipline");
      setFeedback(`${currentCreature().name} was scolded.`);
      maybeAwardItem("calmribbon", state.scoldWins >= 3);
      playPet("angry");
      noteCareAction();
    } else {
      setFeedback("No need to scold right now.");
      playPet("refuse");
    }
    uiScreen = "home";
    updatePersonality();
    saveState();
    render();
  }

  function maybeAwardItem(id, ready) {
    if (!ready || !DATA.ITEMS[id] || state.earnedItems[id]) return;
    if ((state.inventory || []).length >= 6) return;
    state.earnedItems[id] = true;
    state.inventory.push(id);
    addFeedback(`Found ${DATA.ITEMS[id].name}.`);
  }

  function praise() {
    if (!canAct()) return;
    if (state.sleeping) {
      setFeedback("Let them sleep.");
      playPet("refuse");
      render();
      return;
    }
    markAction();
    const baseCooldown = paceId === "classic" ? 3 * 60 * 1000 : 45 * 1000;
    const cooldown = state.personality === "gentle" ? Math.round(baseCooldown * 0.7) : baseCooldown;
    if (state.calling === "discipline") {
      setFeedback("That call needs a scold, not praise.");
      playPet("refuse");
    } else if (now() - (state.lastPraiseAt || 0) < cooldown) {
      setFeedback("Give the praise a moment to sink in.");
      playPet("refuse");
    } else if (state.stagePraise >= 4) {
      setFeedback("Too much praise this stage. Try care or training.");
      playPet("refuse");
    } else {
      state.lastPraiseAt = now();
      state.stagePraise += 1;
      state.praiseWins += 1;
      state.happiness = clamp(state.happiness + 1, 0, 4);
      if (state.happiness >= 3) state.discipline = clamp(state.discipline + 1, 0, 4);
      setFeedback(`${currentCreature().name} looks proud.`);
      maybeAwardItem("glowseed", state.praiseWins >= 3);
      playPet("petted");
      noteCareAction();
    }
    uiScreen = "home";
    updatePersonality();
    saveState();
    render();
  }

  function sleepNow() {
    if (!canAct()) return;
    markAction();
    if (state.sleeping) {
      setFeedback("Already sleeping.");
    } else {
      startSleep();
      logCare("sleep");
      setFeedback(`${currentCreature().name} went to sleep.`);
      playPet("sleep");
    }
    uiScreen = "home";
    saveState();
    render();
  }

  function toggleFreeze() {
    if (!state.hatched || state.dead || busy()) return;
    state.frozen = !state.frozen;
    setFeedback(state.frozen ? `${currentCreature().name} is frozen.` : `${currentCreature().name} thawed.`);
    uiScreen = "home";
    saveState();
    render();
  }

  function togglePace() {
    paceId = paceId === "classic" ? "fast" : "classic";
    localStorage.setItem(PACE_KEY, paceId);
    setFeedback(`Pace set to ${pace().label}.`);
    uiScreen = "home";
    saveState();
    render();
  }

  function heal() {
    if (!canAct()) return;
    if (state.sleeping) {
      setFeedback("Let them sleep.");
      playPet("refuse");
      render();
      return;
    }
    markAction();
    if (!state.sick && !state.injured) {
      setFeedback("No medicine needed.");
      playPet("refuse");
    } else if (Math.random() < 0.2) {
      setFeedback(`${currentCreature().name} refused the medicine.`);
      playPet("refuse");
    } else {
      state.medicineDoses = Math.max(0, (state.medicineDoses || 1) - 1);
      if (state.medicineDoses <= 0) {
        state.sick = false;
        state.injured = false;
        state.sickMs = 0;
        state.sickAcc = 0;
        setFeedback(`${currentCreature().name} recovered.`);
      } else {
        setFeedback(`${currentCreature().name} needs another dose.`);
      }
      state.health = clamp(state.health + 1, 0, 4);
      playPet("happy");
      noteCareAction();
    }
    uiScreen = "home";
    updatePersonality();
    saveState();
    render();
  }

  function startTrain() {
    if (!canAct()) return;
    if (state.sleeping) {
      disturbSleep();
      playPet("wake");
      saveState();
      render();
      return;
    }
    if (state.sick) {
      setFeedback("Too sick to train. Use Heal.");
      playPet("refuse");
      render();
      return;
    }
    if (state.energy <= 0) {
      setFeedback("Too tired to train. Rest first.");
      playPet("refuse");
      render();
      return;
    }
    if (state.hunger <= 0) {
      setFeedback("Too hungry to train. Feed first.");
      playPet("refuse");
      render();
      return;
    }
    if (now() - (state.lastTrainAt || 0) < TIME.trainCooldown) {
      setFeedback("Catch your breath before training again.");
      playPet("refuse");
      render();
      return;
    }
    markAction();
    mode = "train";
    trainSession = {
      round: 1,
      hits: 0,
      pos: 0,
      dir: 1,
      zoneStart: 36,
      zoneWidth: 28,
      speed: 0.85,
      locked: false,
    };
    setupTrainRound();
    sfx("menu");
    render();
    loopTrain();
  }

  function setupTrainRound() {
    const widths = [28, 20, 14];
    const bonus = state.personality === "eager" ? 6 : 0;
    trainSession.zoneWidth = widths[trainSession.round - 1] + bonus;
    trainSession.zoneStart = 12 + Math.random() * (76 - trainSession.zoneWidth);
    trainSession.speed = 0.75 + trainSession.round * 0.28;
    trainSession.pos = 0;
    trainSession.dir = 1;
    trainSession.locked = false;
    els.timingZone.style.left = `${trainSession.zoneStart}%`;
    els.timingZone.style.width = `${trainSession.zoneWidth}%`;
  }

  function loopTrain() {
    if (mode !== "train" || !trainSession) return;
    trainSession.pos += trainSession.dir * trainSession.speed;
    if (trainSession.pos >= 100) {
      trainSession.pos = 100;
      trainSession.dir = -1;
    } else if (trainSession.pos <= 0) {
      trainSession.pos = 0;
      trainSession.dir = 1;
    }
    els.timingMarker.style.left = `calc(${trainSession.pos}% - 4px)`;
    animFrame = requestAnimationFrame(loopTrain);
  }

  function stopTrainMarker() {
    if (mode !== "train" || !trainSession || trainSession.locked) return;
    trainSession.locked = true;
    const center = trainSession.pos;
    const hit = center >= trainSession.zoneStart && center <= trainSession.zoneStart + trainSession.zoneWidth;
    if (hit) {
      trainSession.hits += 1;
      sfx("train");
      playSprite(sprites.train, "happy", 1200);
    } else {
      sfx("refuse");
      playSprite(sprites.train, "sad", 1200);
    }
    els.trainScore.textContent = `Hits: ${trainSession.hits} / 3`;
    if (trainSession.round >= 3) {
      finishTrain();
      return;
    }
    trainSession.round += 1;
    els.trainRound.textContent = hit ? "Nice! Next round." : "Miss. Next round.";
    setTimeout(() => {
      if (mode !== "train" || !trainSession) return;
      setupTrainRound();
      els.trainRound.textContent = `Round ${trainSession.round}: stop in the green zone.`;
    }, 450);
  }

  function finishTrain() {
    cancelAnimationFrame(animFrame);
    const hits = trainSession.hits;
    trainSession = null;
    mode = "idle";
    state.lastTrainAt = now();
    state.energy = clamp(state.energy - 1, 0, 4);
    state.hunger = clamp(state.hunger - 1, 0, 4);
    state.stageTrain += 1;
    logCare("train");
    state.effort += 1;
    state.weight = Math.max(4, state.weight - 2);
    const name = currentCreature().name;
    if (hits >= 2) {
      state.strength += hits === 3 ? 2 : 1;
      state.strengthHearts = clamp(state.strengthHearts + 1, 0, 4);
      clearCallIf("strength");
      state.happiness = clamp(state.happiness + 1, 0, 4);
      clearCallIf("lonely");
      setFeedback(`${name} trained well (${hits}/3). Strength up.`);
      playPet("cheer");
      noteCareAction();
    } else if (hits === 1) {
      state.effort += 1;
      setFeedback(`${name} barely kept up (1/3). Effort counted, no strength gain.`);
      playPet("train");
    } else {
      state.happiness = clamp(state.happiness - 1, 0, 4);
      setFeedback(`${name} missed the drill. No strength gain.`);
      playPet("sad");
    }
    uiScreen = "home";
    updatePersonality();
    saveState();
    render();
  }

  function weightPenalty() {
    const range = DATA.IDEAL_WEIGHT[state.stage];
    if (!range) return 0;
    if (state.weight > range.max + 6) return 2;
    if (state.weight > range.max) return 1;
    if (state.weight < range.min) return 1;
    return 0;
  }

  function battlePool(stageId) {
    const base = DATA.OPPONENTS[stageId] || DATA.OPPONENTS.rookie;
    const template = base[0];
    const known = new Set(base.map((foe) => foe.id));
    const extra = Object.values(DATA.CREATURES)
      .filter((c) => c.stage === template.stage && !known.has(c.id))
      .map((c) => ({ ...c, strength: template.strength, hp: template.hp }));
    const pool = base.concat(extra).filter((foe) => foe.id !== state.creatureId);
    return pool.length ? pool : base;
  }

  function foeById(id) {
    const groups = DATA.OPPONENTS || {};
    for (const stageId of Object.keys(groups)) {
      const found = (groups[stageId] || []).find((entry) => entry.id === id);
      if (found) return found;
    }
    const creature = DATA.CREATURES[id];
    if (!creature) return null;
    return {
      id: creature.id,
      name: creature.name,
      stage: creature.stage,
      attribute: creature.attribute || "Free",
      power: creature.power || 16,
      strength: 4,
      hp: 28 + (stageInfo(creature.stage).order || 2) * 6,
      color: creature.color,
    };
  }

  function startBattle(forcedFoe, challenge) {
    if (!forcedFoe && !canAct()) return;
    if (forcedFoe && (!state.hatched || state.dead || mode !== "idle")) return;
    const stage = stageInfo(state.stage);
    if (!stage.canBattle) {
      setFeedback("Battles unlock at the Rookie stage.");
      render();
      return;
    }
    if (state.sleeping) {
      disturbSleep();
      playPet("wake");
      saveState();
      render();
      return;
    }
    if (state.sick || state.injured) {
      setFeedback("Heal before battling.");
      playPet("refuse");
      render();
      return;
    }
    if (state.energy <= 0) {
      setFeedback("Too tired to battle.");
      render();
      return;
    }
    if (state.strengthHearts <= 0) {
      setFeedback("Strength is empty. Train or give protein first.");
      render();
      return;
    }
    if (!forcedFoe && now() - (state.lastBattleAt || 0) < TIME.battleCooldown) {
      setFeedback("Rest a moment before the next battle.");
      render();
      return;
    }
    const pool = battlePool(state.stage);
    const foe = forcedFoe || pool[Math.floor(Math.random() * pool.length)];
    if (!foe) return;
    recordMet(foe.id);
    const playerMax = 16 + stage.order * 4 + state.strength * 2;
    mode = "battle";
    battleSession = {
      foe,
      playerMax,
      enemyMax: foe.hp,
      playerHp: playerMax,
      enemyHp: foe.hp,
      burstsLeft: 2,
      guarding: false,
      over: false,
      challenge: challenge || null,
    };
    state.energy = clamp(state.energy - 1, 0, 4);
    markAction();
    els.battleLog.textContent = `${foe.name} wants to battle!`;
    sfx("menu");
    render();
    setBattleButtons(false);
    preloadBattle().then(() => {
      if (mode === "battle" && battleSession && !battleSession.over) setBattleButtons(true);
    });
  }

  async function preloadBattle() {
    const player = await ensureSprite("battlePlayer", els.battlePlayerSprite, currentCreature().id, { loop: "battle_idle", facing: "right" });
    const enemy = battleSession ? await ensureSprite("battleEnemy", els.battleEnemySprite, battleSession.foe.id, { loop: "battle_idle", facing: "left" }) : null;
    await withTimeout(Promise.all([
      player && player.preload ? player.preload(BATTLE_ANIMS) : Promise.resolve(),
      enemy && enemy.preload ? enemy.preload(BATTLE_ANIMS) : Promise.resolve(),
    ]), 2500, null);
  }

  function setBattleButtons(enabled) {
    els.battleAttackBtn.disabled = !enabled;
    els.battleGuardBtn.disabled = !enabled;
    els.battleBurstBtn.disabled = !enabled || (battleSession && battleSession.burstsLeft <= 0);
  }

  async function playerMove(kind) {
    if (mode !== "battle" || !battleSession || battleSession.over || battleBusy) return;
    battleBusy = true;
    setBattleButtons(false);
    const session = battleSession;
    const player = sprites.battlePlayer;
    const enemy = sprites.battleEnemy;
    session.guarding = kind === "guard";
    let log = "";

    if (kind === "guard") {
      log = `${currentCreature().name} guards.`;
      await playSprite(player, "guard", 1200);
    } else {
      const playerPower = currentPower();
      const enemyPower = (session.foe.power || 16) + (session.foe.strength || 3);
      let hitRate = (playerPower * 100) / (playerPower + enemyPower);
      hitRate = Math.min(99, hitRate + attributeBonus(currentCreature().attribute, session.foe.attribute) * 100);
      const missedHit = Math.random() * 100 > hitRate;
      let dmg = 4 + Math.floor(playerPower / 8) + Math.floor(Math.random() * 4) - weightPenalty();
      dmg = Math.max(2, dmg);
      if (missedHit) dmg = 0;
      const missed = missedHit || (kind === "burst" && Math.random() < 0.3);
      if (missed) dmg = 0;
      if (kind === "burst") {
        session.burstsLeft -= 1;
        if (missed) {
          log = `${currentCreature().name} burst and missed!`;
        } else {
          dmg = Math.round(dmg * 1.7);
          log = `${currentCreature().name} burst for ${dmg}!`;
        }
      } else if (missed) {
        log = `${currentCreature().name} attacked and missed.`;
      } else {
        log = `${currentCreature().name} attacked for ${dmg}.`;
      }
      const hitWait = waitForEvent(player, "hit", 900);
      playSprite(player, kind === "burst" ? "special" : "attack", 1400);
      await hitWait;
      if (missed) {
        await playSprite(enemy, "dodge", 1000);
      } else {
        session.enemyHp = Math.max(0, session.enemyHp - dmg);
        playSprite(enemy, "hit", 1000);
        sfx("hit");
      }
      updateBattleHud();
    }

    if (session.enemyHp <= 0) {
      els.battleLog.textContent = `${log} You win!`;
      await playSprite(enemy, "ko", 1400);
      await playSprite(player, "victory", 1600);
      endBattle(true);
      battleBusy = false;
      return;
    }

    const enemyRoll = Math.random();
    let enemyDmg = 3 + Math.floor(session.foe.strength / 2) + Math.floor(Math.random() * 4);
    if (enemyRoll < 0.22) {
      log += ` ${session.foe.name} guarded.`;
      await playSprite(enemy, "guard", 1200);
    } else {
      const hitWait = waitForEvent(enemy, "hit", 900);
      playSprite(enemy, "attack", 1400);
      await hitWait;
      if (session.guarding) {
        enemyDmg = Math.max(1, Math.floor(enemyDmg / 2));
        playSprite(player, "guard", 1000);
      } else {
        playSprite(player, "hit", 1000);
      }
      session.playerHp = Math.max(0, session.playerHp - enemyDmg);
      log += ` ${session.foe.name} hit for ${enemyDmg}.`;
      sfx("hit");
    }

    els.battleLog.textContent = log;
    updateBattleHud();
    if (session.playerHp <= 0) {
      await playSprite(player, "ko", 1400);
      await playSprite(enemy, "victory", 1400);
      await playSprite(player, "defeat", 1400);
      endBattle(false);
      battleBusy = false;
      return;
    }
    if (player) player.setLoop("battle_idle");
    if (enemy) enemy.setLoop("battle_idle");
    battleBusy = false;
    setBattleButtons(true);
  }

  function updateBattleHud() {
    if (!battleSession) return;
    const p = battleSession.playerHp / battleSession.playerMax;
    const e = battleSession.enemyHp / battleSession.enemyMax;
    els.battlePlayerHp.style.width = `${Math.max(0, p * 100)}%`;
    els.battleEnemyHp.style.width = `${Math.max(0, e * 100)}%`;
    els.battlePlayerHpText.textContent = `${battleSession.playerHp}/${battleSession.playerMax}`;
    els.battleEnemyHpText.textContent = `${battleSession.enemyHp}/${battleSession.enemyMax}`;
  }

  function endBattle(won) {
    if (!battleSession) return;
    battleSession.over = true;
    setBattleButtons(false);
    state.lastBattleAt = now();
    state.weight = Math.max(4, state.weight - 4);
    state.recentBattles = (state.recentBattles || []).concat([won]).slice(-15);
    if (won) {
      state.battlesWon += 1;
      state.stageBattlesWon += 1;
      collection.lifetimeWins += 1;
      refreshEggUnlocks();
      state.happiness = clamp(state.happiness + 1, 0, 4);
      if (Math.random() < 0.2) makeInjured("battle strain");
      setFeedback(`Won against ${battleSession.foe.name}!`);
      maybeAwardItem("sparkchip", state.battlesWon >= 3);
      if (window.VPET_EXPANSION) {
        const rewards = window.VPET_EXPANSION.expansion().rewards || {};
        if (!battleSession.challenge) window.VPET_EXPANSION.addData(rewards.battleWin || 5);
        window.VPET_EXPANSION.onBattleEnd(true, battleSession);
      }
      els.battleLog.textContent = "Victory! Returning soon...";
      sfx("win");
    } else {
      state.battlesLost += 1;
      state.stageBattlesLost += 1;
      if (Math.random() < 0.45) makeInjured("lost battle");
      state.happiness = clamp(state.happiness - 1, 0, 4);
      if (window.VPET_EXPANSION) {
        const rewards = window.VPET_EXPANSION.expansion().rewards || {};
        if (!battleSession.challenge) window.VPET_EXPANSION.addData(rewards.battleLoss || 1);
        window.VPET_EXPANSION.onBattleEnd(false, battleSession);
      }
      setFeedback(`Lost to ${battleSession.foe.name}. Your pet is injured.`);
      els.battleLog.textContent = "Defeat... Returning soon...";
      sfx("lose");
    }
    updatePersonality();
    checkDeath();
    saveState();
    setTimeout(() => {
      battleSession = null;
      battleBusy = false;
      mode = "idle";
      if (storyBattle) {
        const done = storyBattle;
        storyBattle = null;
        uiScreen = "story";
        finishStoryBattle(won, done);
      } else if (window.VPET_EXPANSION && window.VPET_EXPANSION.afterChallenge) {
        uiScreen = window.VPET_EXPANSION.afterChallenge(won) || "home";
      } else {
        uiScreen = "home";
      }
      render();
    }, 700);
  }

  function requestNewEgg() {
    if (state.hatched && !state.dead) {
      els.confirmModal.classList.remove("hidden");
      return;
    }
    resetPet();
  }

  function resetPet() {
    cancelAnimationFrame(animFrame);
    trainSession = null;
    battleSession = null;
    pendingEvolve = null;
    mode = "idle";
    battleBusy = false;
    deathAnimPlayed = false;
    wasSleeping = false;
    destroyAllSprites();
    state = freshEgg();
    uiScreen = "home";
    menuIndex = 0;
    bookIndex = 0;
    els.confirmModal.classList.add("hidden");
    saveState();
    render();
  }

  function closeEvolve() {
    pendingEvolve = null;
    mode = "idle";
    uiScreen = "home";
    if (state.hatched && !state.dead) {
      setFeedback(`${currentCreature().name} is ready.`);
    }
    saveState();
    render();
  }

  function ensureAudio() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      audioCtx = new Ctx();
    }
    if (audioCtx.state === "suspended") audioCtx.resume();
    return audioCtx;
  }

  function beep(freq, dur, type) {
    if (!sfxOn || quietSim) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type || "square";
    osc.frequency.value = freq;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  function sfx(kind) {
    if (!sfxOn) return;
    if (kind === "hatch") {
      beep(520, 0.08);
      setTimeout(() => beep(700, 0.1), 80);
    } else if (kind === "feed") beep(540, 0.07);
    else if (kind === "refuse") beep(180, 0.09);
    else if (kind === "clean") beep(500, 0.07);
    else if (kind === "train") beep(760, 0.07);
    else if (kind === "hit") beep(620, 0.07);
    else if (kind === "win") beep(700, 0.12);
    else if (kind === "lose") beep(150, 0.16);
    else if (kind === "evolve") {
      beep(520, 0.08);
      setTimeout(() => beep(660, 0.08), 90);
      setTimeout(() => beep(880, 0.14), 180);
    } else if (kind === "death") beep(140, 0.3);
    else if (kind === "call") beep(740, 0.08);
    else if (kind === "mistake") beep(180, 0.12);
    else if (kind === "sick") beep(160, 0.16);
    else if (kind === "bonus") {
      beep(660, 0.08);
      setTimeout(() => beep(880, 0.1), 90);
    } else beep(480, 0.06);
  }

  const MUSIC_NOTES = [
    [392, 0.2], [440, 0.2], [494, 0.2], [440, 0.2],
    [392, 0.2], [330, 0.2], [349, 0.2], [392, 0.32],
    [330, 0.2], [349, 0.2], [392, 0.2], [349, 0.2],
    [330, 0.2], [294, 0.2], [330, 0.32], [0, 0.24],
  ];
  let musicTimer = 0;
  let musicStep = 0;

  function stopMusic() {
    if (musicTimer) {
      clearTimeout(musicTimer);
      musicTimer = 0;
    }
  }

  function playMusicStep() {
    if (!musicOn) {
      stopMusic();
      return;
    }
    const ctx = ensureAudio();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      musicTimer = setTimeout(playMusicStep, 400);
      return;
    }
    const note = MUSIC_NOTES[musicStep % MUSIC_NOTES.length];
    musicStep += 1;
    if (note[0] > 0) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "triangle";
      osc.frequency.value = note[0];
      gain.gain.value = 0.025;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + note[1]);
      osc.stop(ctx.currentTime + note[1] + 0.02);
    }
    musicTimer = setTimeout(playMusicStep, Math.round(note[1] * 1000));
  }

  function startMusic() {
    stopMusic();
    if (musicOn) playMusicStep();
  }

  function toggleMusic() {
    musicOn = !musicOn;
    saveAudioFlags();
    if (musicOn) startMusic();
    else stopMusic();
    render();
  }

  function toggleSfx() {
    sfxOn = !sfxOn;
    saveAudioFlags();
    if (sfxOn) {
      ensureAudio();
      sfx("menu");
    }
    render();
  }

  function cloudPayload() {
    const creature = state.hatched ? currentCreature() : null;
    return {
      pet: state,
      collection,
      vault: window.VPET_EXPANSION ? window.VPET_EXPANSION.vault() : null,
      cardName: creature ? creature.name : "",
      attribute: creature ? creature.attribute : "Free",
      power: state.hatched ? currentPower() : 0,
    };
  }

  function battleCard() {
    if (!state.hatched || state.dead) return null;
    const creature = currentCreature();
    const stage = stageInfo(state.stage);
    if (!stage.canBattle) return null;
    return {
      creatureId: creature.id,
      name: creature.name,
      stage: creature.stage,
      attribute: creature.attribute || "Free",
      power: currentPower(),
      hp: 16 + stage.order * 4 + state.strength * 2,
      personality: state.personality || "curious",
    };
  }

  function applyCloudSave(save) {
    if (!save || !save.pet) return;
    state = normalizeState(save.pet);
    if (save.collection) collection = normalizeCollection(save.collection);
    if (save.vault && window.VPET_EXPANSION) window.VPET_EXPANSION.replace(save.vault);
    pendingEvolve = null;
    mode = "idle";
    uiScreen = "home";
    saveState();
    render();
  }

  function applyGift(kind) {
    if (!state.hatched || state.dead) return;
    if (kind === "snack") state.hunger = clamp(state.hunger + 1, 0, 4);
    if (kind === "cheer") state.happiness = clamp(state.happiness + 1, 0, 4);
    if (kind === "clean") state.mess = 0;
    setFeedback(`A friend sent a ${kind}.`);
    saveState();
    render();
  }

  function exportSave() {
    const blob = new Blob([JSON.stringify({ version: 2, pet: state, collection, vault: window.VPET_EXPANSION ? window.VPET_EXPANSION.vault() : null, exportedAt: now() }, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "digimon-vpet-save.json";
    link.click();
    URL.revokeObjectURL(link.href);
    setFeedback("Save exported.");
    uiScreen = "home";
    render();
  }

  function importSave() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "application/json";
    input.addEventListener("change", async () => {
      const file = input.files && input.files[0];
      if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (!data || !data.pet) throw new Error("Not a V-pet save");
        applyCloudSave(data);
        setFeedback("Save imported.");
        render();
      } catch (err) {
        setFeedback("That file is not a V-pet save.");
        uiScreen = "home";
        render();
      }
    });
    input.click();
  }

  async function openOnline() {
    const net = window.VPET_ONLINE;
    if (!net) {
      onlineNote = "Online code did not load.";
      return;
    }
    if (!net.state.ready) await net.detect();
    if (!net.isOnline()) {
      onlineNote = "Server offline. Single-player still works.";
      uiScreen = "online-panel";
      onlinePanel = "offline";
      onlineLines = [];
      render();
      return;
    }
    try {
      await net.ensureAccount();
      net.connect();
      onlineNote = `Friend code ${net.state.friendCode}`;
    } catch (err) {
      onlineNote = err.message;
    }
    render();
  }

  function setOnlineLines(title, note, lines) {
    uiScreen = "online-panel";
    onlinePanel = title;
    onlineNote = note;
    onlineLines = lines || [];
    menuIndex = 0;
    render();
  }

  async function openOnlinePanel(id) {
    const net = window.VPET_ONLINE;
    if (!net || !net.isOnline()) {
      setOnlineLines("Offline", "Server offline. Single-player still works.", []);
      return;
    }
    try {
      await net.ensureAccount();
      net.connect();
      if (id === "account") {
        const recovery = net.state.recoveryCode ? ` Recovery: ${net.state.recoveryCode}` : "";
        setOnlineLines("Account", `Friend code ${net.state.friendCode}.${recovery}`, [
          { label: "Recover account", action: () => promptOnline("recover") },
        ]);
      } else if (id === "cloud") {
        setOnlineLines("Cloud Save", "Local save stays on this device.", [
          { label: "Upload save", action: uploadCloud },
          { label: "Download save", action: downloadCloud },
        ]);
      } else if (id === "obattle") {
        setOnlineLines("Online Battle", "Needs Rookie or later. The server resolves each round.", [
          { label: "Find a match", action: queueBattle },
          { label: "Attack", action: () => net.send({ type: "move", move: "attack" }) },
          { label: "Guard", action: () => net.send({ type: "move", move: "guard" }) },
          { label: "Burst", action: () => net.send({ type: "move", move: "burst" }) },
          { label: "Cheer", action: () => net.send({ type: "react", reaction: "cheer" }) },
        ]);
      } else if (id === "trade") {
        const open = await net.api("/api/trades");
        const lines = [{ label: "Offer to friend", action: () => promptOnline("trade") }];
        (open.trades || []).forEach((trade) => {
          lines.push({
            label: `Confirm ${trade.id.slice(0, 6)}`,
            action: () => confirmTrade(trade.id),
          });
        });
        setOnlineLines("Trade", "Both sides confirm. The swap is atomic.", lines);
      } else if (id === "visit") {
        setOnlineLines("Visit", "Enter a friend code to see their partner.", [
          { label: "Visit friend", action: () => promptOnline("visit") },
          { label: "Say hi", action: () => reactVisit("hi") },
          { label: "Nice", action: () => reactVisit("nice") },
        ]);
      } else if (id === "ranks") {
        const board = await net.api("/api/leaderboard");
        const lines = (board.rows || []).map((row) => ({ label: `${row.name} · ${row.wins} wins · ${row.raised} raised` }));
        lines.unshift({ label: "Submit my rank", action: submitRank });
        setOnlineLines("Rankings", "Scores come from the cloud save.", lines);
      } else if (id === "gifts") {
        const inbox = await net.api("/api/gifts");
        const lines = [
          { label: "Send snack", action: () => promptOnline("snack") },
          { label: "Send cheer", action: () => promptOnline("cheer") },
          { label: "Send clean", action: () => promptOnline("clean") },
        ];
        (inbox.gifts || []).forEach((gift) => {
          lines.push({ label: `Claim ${gift.kind} from ${gift.name}`, action: () => claimGift(gift.id) });
        });
        setOnlineLines("Care Gifts", "Preset gifts only. No free-text chat.", lines);
      }
    } catch (err) {
      setOnlineLines("Online", err.message, []);
    }
  }

  function promptOnline(kind) {
    onlinePanel = kind;
    els.onlineForm.classList.remove("hidden");
    els.onlineInput.value = "";
    els.onlineInput.placeholder = kind === "recover" ? "Recovery code" : "Friend code";
    els.onlineInput.focus();
  }

  async function submitOnlineForm() {
    const net = window.VPET_ONLINE;
    const value = (els.onlineInput.value || "").trim();
    els.onlineForm.classList.add("hidden");
    try {
      if (onlinePanel === "recover") {
        await net.recover(value);
        setOnlineLines("Account", `Recovered. Friend code ${net.state.friendCode}`, []);
      } else if (onlinePanel === "trade") {
        await uploadCloud(true);
        const result = await net.api("/api/trade", { method: "POST", body: JSON.stringify({ friendCode: value, offer: battleCard() || visitOffer() }) });
        pendingTradeId = result.tradeId;
        setOnlineLines("Trade", "Offer sent. Confirm after your friend accepts.", [
          { label: "Confirm trade", action: () => confirmTrade(result.tradeId) },
        ]);
      } else if (onlinePanel === "visit") {
        const seen = await net.api(`/api/visit?code=${encodeURIComponent(value)}`);
        visitCard = seen;
        if (seen.pet) recordMet(seen.pet.creatureId);
        net.send({ type: "visit", to: seen.playerId, card: battleCard() || visitOffer() });
        setOnlineLines("Visit", seen.pet ? `${seen.name} is with ${seen.pet.name}.` : `${seen.name} has no cloud partner yet.`, [
          { label: "Say hi", action: () => reactVisit("hi") },
        ]);
      } else if (GIFTS_LOCAL.has(onlinePanel)) {
        await net.api("/api/gift", { method: "POST", body: JSON.stringify({ friendCode: value, kind: onlinePanel }) });
        setOnlineLines("Care Gifts", "Gift sent.", []);
      }
    } catch (err) {
      setOnlineLines("Online", err.message, []);
    }
  }

  const GIFTS_LOCAL = new Set(["snack", "cheer", "clean"]);

  function visitOffer() {
    if (!state.hatched) return null;
    const creature = currentCreature();
    return {
      creatureId: creature.id,
      name: creature.name,
      stage: creature.stage,
      attribute: creature.attribute || "Free",
      power: Math.max(1, currentPower()),
      hp: 28,
      personality: state.personality || "curious",
    };
  }

  function reactVisit(reaction) {
    if (!visitCard) return;
    window.VPET_ONLINE.send({ type: "react", reaction, to: visitCard.playerId });
    onlineNote = "Reaction sent.";
    render();
  }

  async function uploadCloud(quiet) {
    const net = window.VPET_ONLINE;
    await net.ensureAccount();
    const saved = await net.api("/api/save", { method: "POST", body: JSON.stringify({ save: cloudPayload(), baseRevision: net.state.revision || 0 }) });
    net.rememberRevision(saved.revision);
    if (!quiet) setOnlineLines("Cloud Save", "Save uploaded.", [
      { label: "Upload save", action: uploadCloud },
      { label: "Download save", action: downloadCloud },
    ]);
  }

  async function downloadCloud() {
    const net = window.VPET_ONLINE;
    const body = await net.api("/api/save");
    if (!body.save) {
      setOnlineLines("Cloud Save", "No cloud save yet.", []);
      return;
    }
    net.rememberRevision(body.revision);
    applyCloudSave(body.save);
    setFeedback("Cloud save downloaded.");
  }

  async function confirmTrade(tradeId) {
    const net = window.VPET_ONLINE;
    await uploadCloud(true);
    const result = await net.api("/api/trade", {
      method: "POST",
      body: JSON.stringify({ tradeId, offer: battleCard() || visitOffer() }),
    });
    if (result.status === "done") {
      await downloadCloud();
      setOnlineLines("Trade", "Trade complete. Your partner changed.", []);
    } else {
      setOnlineLines("Trade", "Confirmed. Waiting for the other side.", []);
    }
  }

  async function submitRank() {
    await uploadCloud(true);
    const result = await window.VPET_ONLINE.api("/api/leaderboard", { method: "POST", body: "{}" });
    setOnlineLines("Rankings", `Submitted ${result.wins} wins.`, []);
  }

  async function claimGift(id) {
    const result = await window.VPET_ONLINE.api("/api/gift/claim", { method: "POST", body: JSON.stringify({ id }) });
    applyGift(result.kind);
    setOnlineLines("Care Gifts", `Claimed ${result.kind}.`, []);
  }

  function queueBattle() {
    const card = battleCard();
    if (!card) {
      onlineNote = "Online battles need a Rookie or later.";
      render();
      return;
    }
    window.VPET_ONLINE.connect();
    window.VPET_ONLINE.send({ type: "queue", card });
    onlineNote = "Looking for a match.";
    render();
  }

  function renderOnline() {
    els.onlineTitle.textContent = onlinePanel || "Online";
    els.onlineStatus.textContent = onlineNote;
    els.onlineDetail.textContent = "";
    els.onlineList.innerHTML = "";
    const lines = uiScreen === "online" ? MENUS.online.map((item) => ({ label: item.label, action: () => openOnlinePanel(item.id) })) : onlineLines;
    lines.forEach((line, index) => {
      const li = document.createElement("li");
      li.textContent = line.label;
      if (index === menuIndex) li.classList.add("active");
      li.addEventListener("click", () => {
        menuIndex = index;
        if (line.action) line.action();
        else if (uiScreen === "online") openOnlinePanel(MENUS.online[index].id);
      });
      els.onlineList.appendChild(li);
    });
    const showVisit = Boolean(visitCard && visitCard.pet && onlinePanel === "Visit");
    els.visitSprite.classList.toggle("hidden", !showVisit);
    if (showVisit) paintSprite(els.visitSprite, creatureById(visitCard.pet.creatureId));
  }

  function applyDebugParams() {
    const stage = params.get("stage");
    const species = params.get("species");
    if (DEBUG && species && DATA.CREATURES[species]) {
      state = hatchedPet(species);
      state.effort = Number(params.get("effort") || state.effort);
      state.careMistakes = Number(params.get("mistakes") || 0);
      state.battlesWon = Number(params.get("wins") || 0);
      state.battlesLost = Number(params.get("losses") || 0);
      recordRaised(state.creatureId);
      updatePersonality();
      setFeedback("");
    } else if (stage && DATA.TEST_STAGE_FORMS[stage]) {
      state = hatchedPet(DATA.TEST_STAGE_FORMS[stage]);
      state.effort = Number(params.get("effort") || state.effort);
      state.careMistakes = Number(params.get("mistakes") || 0);
      state.battlesWon = Number(params.get("wins") || 0);
      state.battlesLost = Number(params.get("losses") || 0);
      recordRaised(state.creatureId);
      updatePersonality();
      setFeedback("");
    }
    if (params.get("mistakes") && state.hatched) {
      state.careMistakes = Math.max(0, Number(params.get("mistakes")) || 0);
    }
    if (params.get("sick") === "1" && state.hatched) {
      state.sick = true;
      state.health = Math.min(state.health, 2);
    }
    if (params.get("mess") && state.hatched) {
      state.mess = clamp(Number(params.get("mess")) || 0, 0, 4);
    }
    if (params.get("hungry") === "1" && state.hatched) {
      state.hunger = 0;
    }
  }

  function render() {
    const hatched = Boolean(state.hatched && state.creatureId);
    els.screen.classList.toggle("sleeping", Boolean(hatched && state.sleeping && !state.dead));

    if (state.dead && (uiScreen === "storage" || uiScreen === "farm" || uiScreen === "menu")) {
      if (uiScreen === "menu") {
        showView("menu");
        renderMenuList();
      } else {
        showView("hub");
        if (window.VPET_EXPANSION) window.VPET_EXPANSION.renderHub(uiScreen);
      }
    } else if (state.dead) {
      showView("death");
      const awayNote = state.feedback && now() < state.feedbackUntil ? ` ${state.feedback}` : "";
      els.deathText.textContent = `${currentCreature().name} passed away from ${state.deathCause || "neglect"}.${awayNote}`;
      const stored = window.VPET_EXPANSION && window.VPET_EXPANSION.vault().pets.length;
      if (els.deathStorageBtn) els.deathStorageBtn.classList.toggle("hidden", !stored);
    } else if (!hatched && ["storage", "farm", "quests", "colosseum", "raid", "shop", "evolve"].includes(uiScreen)) {
      showView("hub");
      if (window.VPET_EXPANSION) window.VPET_EXPANSION.renderHub(uiScreen);
    } else if (!hatched && uiScreen === "menu") {
      showView("menu");
      renderMenuList();
    } else if (!hatched) {
      showView("egg");
      renderEgg();
    } else if (mode === "feed") {
      showView("feed");
    } else if (mode === "train") {
      showView("train");
      els.trainScore.textContent = `Hits: ${trainSession ? trainSession.hits : 0} / 3`;
      if (trainSession && trainSession.round === 1) {
        els.trainRound.textContent = "Round 1: stop in the green zone.";
      }
    } else if (mode === "battle" && battleSession) {
      showView("battle");
      paintSprite(els.battlePlayerSprite, currentCreature());
      paintSprite(els.battleEnemySprite, battleSession.foe);
      els.battlePlayerName.textContent = currentCreature().name;
      els.battleEnemyName.textContent = battleSession.foe.name;
      updateBattleHud();
    } else if (mode === "evolve" && pendingEvolve) {
      showView("evolve");
      paintSprite(els.evolveSprite, currentCreature());
      const evolveLine = `${pendingEvolve.fromName} evolved into ${pendingEvolve.toName} (${pendingEvolve.stageLabel})!`;
      const awayNote = state.feedback && now() < state.feedbackUntil ? ` ${state.feedback}` : "";
      els.evolveText.textContent = evolveLine + awayNote;
    } else if (uiScreen === "status") {
      showView("status");
      const sheetPet = currentCreature();
      paintSprite(els.statusSprite, sheetPet);
      if (els.statusName) els.statusName.textContent = sheetPet.name;
      if (els.statusMeta) els.statusMeta.textContent = `${stageInfo(sheetPet.stage).label} · ${personalityInfo().name}`;
      els.meterHunger.textContent = hearts(state.hunger);
      els.meterStrength.textContent = hearts(state.strengthHearts);
      els.meterHappy.textContent = hearts(state.happiness);
      els.meterDiscipline.textContent = hearts(state.discipline);
      els.meterEnergy.textContent = hearts(state.energy);
      els.meterHealth.textContent = hearts(state.health);
      setFill(document.querySelector('[data-meter="hunger"]'), state.hunger);
      setFill(document.querySelector('[data-meter="strength"]'), state.strengthHearts);
      setFill(document.querySelector('[data-meter="happy"]'), state.happiness);
      setFill(document.querySelector('[data-meter="discipline"]'), state.discipline);
      setFill(document.querySelector('[data-meter="energy"]'), state.energy);
      setFill(document.querySelector('[data-meter="health"]'), state.health);
      els.weight.textContent = weightLabel();
      els.power.textContent = String(currentPower());
      els.effort.textContent = `${Math.floor(state.effort / 4)} / ${state.stageTrain}`;
      els.mistakes.textContent = String(state.stageCareMistakes);
      els.battles.textContent = `${Math.round(winRate() * 100)}%`;
      els.age.textContent = formatAge(state.ageMs);
      const range = DATA.IDEAL_WEIGHT[state.stage];
      const bits = [];
      if (state.frozen) bits.push("Frozen");
      if (state.sick) bits.push("Sick");
      if (state.injured) bits.push("Injured");
      bits.push(currentCreature().attribute || "Free");
      bits.push(`Discipline ${state.discipline}/4`);
      bits.push(`Streak ${collection.loginStreak}`);
      if (range) bits.push(`Ideal ${range.min}-${range.max}g`);
      if (window.VPET_EXPANSION) {
        const vault = window.VPET_EXPANSION.vault();
        bits.push(`${vault.data} Data`);
        bits.push(`Gen ${state.generation || vault.lineage.generation || 1}`);
        if (vault.lineage.parentName) bits.push(`From ${vault.lineage.parentName}`);
        const trait = state.trait && window.VPET_EXPANSION.traitInfo ? window.VPET_EXPANSION.traitInfo(state.trait) : null;
        if (trait) bits.push(trait.name);
      }
      els.condition.textContent = bits.join(" · ");
      const quirk = personalityInfo();
      els.quirkLine.textContent = `${quirk.name}: ${quirk.quirk}`;
    } else if (uiScreen === "bag") {
      showView("bag");
      renderBag();
    } else if (uiScreen === "story") {
      showView("story");
      renderStory();
    } else if (uiScreen === "install") {
      showView("install");
      renderInstall();
    } else if (uiScreen === "book") {
      showView("book");
      renderBook();
    } else if (uiScreen === "online" || uiScreen === "online-panel") {
      showView("online");
      renderOnline();
    } else if (["storage", "farm", "quests", "colosseum", "raid", "shop", "evolve"].includes(uiScreen)) {
      const hubView = document.getElementById("hub-view");
      const body = document.getElementById("hub-body");
      const entering = !hubView || hubView.classList.contains("hidden") || !body || body.dataset.screen !== uiScreen;
      showView("hub");
      if (window.VPET_EXPANSION) {
        if (entering) window.VPET_EXPANSION.renderHub(uiScreen);
        else {
          const badge = body.querySelector(".data-badge span");
          if (badge) badge.textContent = `${window.VPET_EXPANSION.vault().data} Data`;
        }
      }
    } else if (uiScreen === "menu" || uiScreen === "care" || uiScreen === "options") {
      showView("menu");
      renderMenuList();
    } else {
      showView("pet");
      const creature = currentCreature();
      paintSprite(els.sprite, creature);
      els.petName.textContent = creature.name;
      els.petStage.textContent = stageInfo(creature.stage).label;
      els.petQuirk.textContent = personalityInfo().name;
      els.petStatus.textContent = conditionStatus();
      setFill(els.hudHunger, state.hunger);
      setFill(els.hudHappy, state.happiness);
      setFill(els.hudEnergy, state.energy);
      setFill(els.hudHealth, state.health);
      els.petFeedback.hidden = true;
      els.callBadge.classList.toggle("hidden", !state.calling);
      els.sleepBadge.classList.toggle("hidden", !state.sleeping || state.frozen);
      const dataBadge = document.getElementById("data-badge");
      if (dataBadge && window.VPET_EXPANSION) {
        dataBadge.classList.remove("hidden");
        dataBadge.querySelector("span").textContent = `${window.VPET_EXPANSION.vault().data} Data`;
      }
      if (els.menuHint) els.menuHint.textContent = state.frozen ? "Frozen. Settings can thaw." : "";
      els.messRow.innerHTML = "";
      for (let i = 0; i < state.mess; i += 1) {
        const dot = document.createElement("span");
        dot.className = "mess-dot";
        els.messRow.appendChild(dot);
      }
    }

    els.screen.classList.toggle("lights-off", Boolean(hatched && !state.lightsOn && !state.dead));
    els.screen.classList.toggle("frozen", Boolean(state.frozen && !state.dead));
    els.screen.classList.toggle("sleeping", Boolean(hatched && state.sleeping && !state.dead));
    syncChrome();
    syncAnims();
  }

  function liveTick() {
    if (document.hidden) return;
    if (mode === "train" || mode === "battle" || mode === "evolve" || mode === "feed") {
      render();
      return;
    }
    if (uiScreen !== "home" && uiScreen !== "status") {
      if (state.hatched && !state.dead) {
        advance(TIME.liveTick, false);
        saveState();
      }
      render();
      return;
    }
    if (state.hatched && !state.dead) {
      advance(TIME.liveTick, false);
      saveState();
    } else {
      state.lastTick = now();
    }
    if (window.VPET_EXPANSION) {
      window.VPET_EXPANSION.tickFarm(TIME.liveTick);
      if (window.VPET_EXPANSION.syncForms) window.VPET_EXPANSION.syncForms();
    }
    render();
  }

  els.hatchBtn.addEventListener("click", hatch);
  els.meatBtn.addEventListener("click", feedMeat);
  els.proteinBtn.addEventListener("click", feedProtein);
  els.feedCancelBtn.addEventListener("click", closeFeed);
  document.querySelectorAll("[data-care]").forEach((btn) => {
    btn.addEventListener("click", () => runCare(btn.dataset.care));
  });
  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => goNav(btn.dataset.nav));
  });
  document.querySelectorAll(".page-back").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (mode === "feed") closeFeed();
      else closeMenu();
    });
  });
  const eggPrev = document.getElementById("egg-prev");
  const eggNext = document.getElementById("egg-next");
  if (eggPrev) eggPrev.addEventListener("click", () => cycleEgg(-1));
  if (eggNext) eggNext.addEventListener("click", () => cycleEgg(1));
  els.trainStopBtn.addEventListener("click", stopTrainMarker);
  els.battleAttackBtn.addEventListener("click", () => playerMove("attack"));
  els.battleGuardBtn.addEventListener("click", () => playerMove("guard"));
  els.battleBurstBtn.addEventListener("click", () => playerMove("burst"));
  els.evolveOkBtn.addEventListener("click", closeEvolve);
  els.deathEggBtn.addEventListener("click", resetPet);
  if (els.deathStorageBtn) {
    els.deathStorageBtn.addEventListener("click", () => {
      uiScreen = "storage";
      render();
    });
  }
  if (els.installBtn) els.installBtn.addEventListener("click", promptInstall);
  if (els.storyContinue) els.storyContinue.addEventListener("click", () => {
    if (uiScreen === "story") advanceStory();
  });
  if (els.storyText) els.storyText.addEventListener("click", () => {
    if (uiScreen === "story" && els.storyContinue && !els.storyContinue.classList.contains("hidden")) advanceStory();
  });
  if (els.storyChoices) els.storyChoices.addEventListener("scroll", updateStoryChoiceCue);
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstall = event;
  });
  if ("serviceWorker" in navigator) {
    const registerWorker = () => navigator.serviceWorker.register("sw.js").catch((err) => console.warn(err));
    if (document.readyState === "complete") registerWorker();
    else window.addEventListener("load", registerWorker);
  }
  els.confirmYesBtn.addEventListener("click", resetPet);
  els.confirmNoBtn.addEventListener("click", () => els.confirmModal.classList.add("hidden"));
  if (els.onlineSubmit) els.onlineSubmit.addEventListener("click", submitOnlineForm);

  window.addEventListener("vpet-online", (event) => {
    const msg = event.detail || {};
    if (msg.type === "queued") onlineNote = `Waiting for a match (${msg.waiting}).`;
    else if (msg.type === "battle_start") {
      (msg.room.fighters || []).forEach((fighter) => recordMet(fighter.creatureId));
      onlineNote = "Battle started. Choose a move.";
      playMaybe("battle");
    } else if (msg.type === "round") onlineNote = msg.log || "Round resolved.";
    else if (msg.type === "battle_end") {
      onlineNote = msg.reason || "Battle over.";
      if (msg.winnerId && window.VPET_ONLINE && msg.winnerId !== undefined) {
        /* result is decided by the server */
      }
    } else if (msg.type === "reaction") onlineNote = `Friend reaction: ${msg.reaction}`;
    else if (msg.type === "trade_offer") onlineNote = `Trade offer ${msg.tradeId}. Open Trade to confirm.`;
    else if (msg.type === "trade_done") {
      onlineNote = "Trade complete. Downloading the new partner.";
      downloadCloud().catch((err) => { onlineNote = err.message; render(); });
    }
    else if (msg.type === "visit" && msg.card) onlineNote = "A friend is visiting.";
    else if (msg.type === "error") onlineNote = msg.error;
    if (uiScreen === "online" || uiScreen === "online-panel") render();
  });

  function playMaybe() {}

  document.addEventListener("keydown", (event) => {
    if (event.code === "Space" && mode === "train") {
      event.preventDefault();
      stopTrainMarker();
      return;
    }
    if (event.target && event.target.id === "online-input") return;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      moveMenu(-1);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      moveMenu(1);
    } else if (event.key === "Enter") {
      event.preventDefault();
      confirmMenu();
    } else if (event.key === "Escape" || event.key === "Backspace") {
      event.preventDefault();
      if (mode === "feed") closeFeed();
      else closeMenu();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopMusic();
      return;
    }
    if (!document.hidden) {
      catchUp();
      applyDailyLogin();
      if (musicOn && audioCtx) startMusic();
      saveState();
      render();
    }
  });

  if (state.hatched && state.creatureId) recordRaised(state.creatureId);
  collection.lifetimeWins = Math.max(collection.lifetimeWins, state.battlesWon || 0);
  refreshEggUnlocks();
  if (window.VPET_STORY) {
    window.VPET_STORY.load().then(() => {
      const open = new URLSearchParams(location.search).get("open");
      if (open === "story" && state.hatched && !state.dead) openStory();
    }).catch((err) => console.warn(err));
  }
  if (window.VPET_ONLINE) window.VPET_ONLINE.detect();
  applyDebugParams();
  catchUp();
  updatePersonality();
  applyDailyLogin();
  saveState();
  render();
  setInterval(liveTick, TIME.liveTick);

  function unlockAudioFromGesture() {
    if (musicOn) startMusic();
  }
  document.addEventListener("pointerdown", unlockAudioFromGesture, { once: true });
  document.addEventListener("keydown", unlockAudioFromGesture, { once: true });

  if (DEBUG) {
    window.__vpet = {
      getState: () => state,
      advance: (ms) => {
        advance(ms, false);
        saveState();
        render();
      },
      forceEvolve: () => {
        state.stageAgeMs = Math.max(stageDuration(state.stage), 20 * 60 * 1000);
        evolveIfReady(false);
        saveState();
        render();
      },
      setStageCareMistakes: (n) => {
        state.stageCareMistakes = Math.max(0, Number(n) || 0);
        saveState();
        render();
      },
      setStageTrain: (n) => {
        state.stageTrain = Math.max(0, Number(n) || 0);
        saveState();
        render();
      },
      giveItem: (id) => {
        if (DATA.ITEMS[id] && !state.inventory.includes(id)) state.inventory.push(id);
        saveState();
        render();
      },
      getCollection: () => collection,
      unlockEgg: (id) => {
        unlockEgg(id);
        saveCollection();
        render();
      },
      setStreak: (n) => {
        collection.loginStreak = Math.max(0, Number(n) || 0);
        collection.lastLoginDay = todayKey();
        refreshEggUnlocks();
        awardDawncrest();
        saveState();
        render();
      },
    };
  }
})();
