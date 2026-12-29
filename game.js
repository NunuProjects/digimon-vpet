(function () {
  "use strict";

  const DATA = window.VPET_DATA;
  const SAVE_KEY_V1 = "digimon-vpet-save-v1";
  const SAVE_KEY = "digimon-vpet-save-v2";
  const MUTE_KEY = "digimon-vpet-muted";

  const TIME = {
    hungerDrop: 180 * 1000,
    happyDrop: 240 * 1000,
    energyDrop: 300 * 1000,
    messSpawn: 210 * 1000,
    sickTick: 150 * 1000,
    weightTick: 240 * 1000,
    callTimeout: 90 * 1000,
    neglectDeath: 12 * 60 * 1000,
    sickDeath: 10 * 60 * 1000,
    starveDeath: 8 * 60 * 1000,
    sleepDuration: 22 * 1000,
    sleepEnergy: 7 * 1000,
    actionCooldown: 1200,
    trainCooldown: 6000,
    battleCooldown: 8000,
    feedbackMs: 4200,
    offlineCap: 8 * 60 * 60 * 1000,
    liveTick: 1000,
    simStep: 5000,
  };

  const params = new URLSearchParams(window.location.search);
  const TIME_SCALE = clamp(Number(params.get("speed")) || 1, 1, 60);
  const DEBUG = params.get("debug") === "1";

  const els = {
    screen: document.getElementById("screen"),
    eggView: document.getElementById("egg-view"),
    petView: document.getElementById("pet-view"),
    trainView: document.getElementById("train-view"),
    battleView: document.getElementById("battle-view"),
    evolveView: document.getElementById("evolve-view"),
    deathView: document.getElementById("death-view"),
    hatchBtn: document.getElementById("hatch-btn"),
    feedBtn: document.getElementById("feed-btn"),
    trainBtn: document.getElementById("train-btn"),
    cleanBtn: document.getElementById("clean-btn"),
    restBtn: document.getElementById("rest-btn"),
    healBtn: document.getElementById("heal-btn"),
    battleBtn: document.getElementById("battle-btn"),
    soundBtn: document.getElementById("sound-btn"),
    resetBtn: document.getElementById("reset-btn"),
    sprite: document.getElementById("sprite"),
    petName: document.getElementById("pet-name"),
    petStage: document.getElementById("pet-stage"),
    petStatus: document.getElementById("pet-status"),
    petFeedback: document.getElementById("pet-feedback"),
    callBadge: document.getElementById("call-badge"),
    sleepBadge: document.getElementById("sleep-badge"),
    messRow: document.getElementById("mess-row"),
    meterHunger: document.getElementById("meter-hunger"),
    meterHappy: document.getElementById("meter-happy"),
    meterEnergy: document.getElementById("meter-energy"),
    meterHealth: document.getElementById("meter-health"),
    weight: document.getElementById("stat-weight"),
    strength: document.getElementById("stat-strength"),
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
    confirmModal: document.getElementById("confirm-modal"),
    confirmYesBtn: document.getElementById("confirm-yes-btn"),
    confirmNoBtn: document.getElementById("confirm-no-btn"),
    mainControls: document.getElementById("main-controls"),
  };

  let state = loadState();
  let muted = loadMuted();
  let mode = "idle";
  let trainSession = null;
  let battleSession = null;
  let animFrame = 0;
  let audioCtx = null;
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
      happiness: 3,
      energy: 4,
      health: 4,
      strength: 1,
      effort: 0,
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
    return next;
  }

  function idealMid(stageId) {
    const range = DATA.IDEAL_WEIGHT[stageId] || { min: 8, max: 16 };
    return Math.round((range.min + range.max) / 2);
  }

  function loadMuted() {
    const raw = localStorage.getItem(MUTE_KEY);
    if (raw === null) return true;
    return raw !== "0";
  }

  function saveMuted() {
    localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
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
    merged.happiness = clamp(Number(merged.happiness) || 0, 0, 4);
    merged.energy = clamp(Number(merged.energy) || 0, 0, 4);
    merged.health = clamp(Number(merged.health) || 0, 0, 4);
    merged.mess = clamp(Number(merged.mess) || 0, 0, 4);
    merged.weight = Math.max(1, Number(merged.weight) || 8);
    merged.strength = Math.max(0, Number(merged.strength) || 0);
    merged.effort = Math.max(0, Number(merged.effort) || 0);
    merged.careMistakes = Math.max(0, Number(merged.careMistakes) || 0);
    merged.battlesWon = Math.max(0, Number(merged.battlesWon) || 0);
    merged.battlesLost = Math.max(0, Number(merged.battlesLost) || 0);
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
  }

  function setFeedback(message, ms) {
    state.feedback = message;
    state.feedbackUntil = now() + (ms || TIME.feedbackMs);
  }

  function hearts(value) {
    const filled = clamp(Math.round(value), 0, 4);
    return "♥".repeat(filled) + "♡".repeat(4 - filled);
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
    if (state.sleeping) return `${name} is sleeping.`;
    if (state.sick && state.injured) return `${name} is sick and injured.`;
    if (state.sick) return `${name} is sick.`;
    if (state.injured) return `${name} is injured.`;
    if (state.calling === "hungry") return `${name} is hungry!`;
    if (state.calling === "dirty") return `${name} needs cleaning!`;
    if (state.calling === "sick") return `${name} needs medicine!`;
    if (state.calling === "tired") return `${name} is exhausted!`;
    if (state.calling === "lonely") return `${name} wants attention!`;
    if (state.hunger <= 1) return `${name} is getting hungry.`;
    if (state.mess > 0) return `${name} made a mess.`;
    if (state.energy <= 1) return `${name} looks tired.`;
    if (state.happiness <= 1) return `${name} looks bored.`;
    return `${name} is doing fine.`;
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
    if (state.sleeping) return "sleep";
    if (state.sick) return "sick";
    if (state.injured) return "injured";
    if (state.hunger <= 1) return "hungry";
    if (state.mess >= 2) return "dirty";
    if (state.energy <= 1) return "tired";
    if (state.happiness <= 1) return "sad";
    return "idle";
  }

  function destroySprite(key) {
    if (sprites[key]) {
      try { sprites[key].destroy(); } catch (err) { /* ignore */ }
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
    if (!window.DigimonAnimations) return null;
    if (!sprites[key] && el.digimonSprite) sprites[key] = el.digimonSprite;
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
        await withTimeout(sprites[key].setSpecies(species), 2500, null);
      } else {
        sprites[key] = await withTimeout(
          DigimonAnimations.create(el, species, { loop: (opts && opts.loop) || "idle", facing: (opts && opts.facing) || "left" }),
          2500,
          null
        );
      }
      if (sprites[key]) {
        el.classList.add("anim-ready");
        el.style.background = "none";
        if (opts && opts.facing) sprites[key].setFacing(opts.facing);
        if (opts && opts.loop) sprites[key].setLoop(opts.loop);
      } else {
        el.classList.remove("anim-ready");
        paintSprite(el, creature);
      }
      return sprites[key];
    } catch (err) {
      el.classList.remove("anim-ready");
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
    const sprite = await ensureSprite("pet", els.sprite, currentCreature().id, { loop: restingLoop() });
    if (!sprite) return;
    if (wasSleeping && !state.sleeping) playSprite(sprite, "wake");
    wasSleeping = state.sleeping;
    sprite.setLoop(restingLoop());
  }

  function showView(name) {
    const views = {
      egg: els.eggView,
      pet: els.petView,
      train: els.trainView,
      battle: els.battleView,
      evolve: els.evolveView,
      death: els.deathView,
    };
    Object.keys(views).forEach((key) => {
      views[key].classList.toggle("hidden", key !== name);
    });
  }

  function busy() {
    return mode === "train" || mode === "battle" || mode === "evolve";
  }

  function canAct() {
    if (!state.hatched || state.dead || busy()) return false;
    if (now() - lastActionAt < TIME.actionCooldown) return false;
    return true;
  }

  function markAction() {
    lastActionAt = now();
  }

  function clearCallIf(kind) {
    if (state.calling === kind) {
      state.calling = null;
      state.callAgeMs = 0;
    }
  }

  function maybeStartCall() {
    if (state.calling || state.sleeping || state.dead) return;
    if (state.sick || state.injured) state.calling = "sick";
    else if (state.hunger <= 1) state.calling = "hungry";
    else if (state.mess >= 2) state.calling = "dirty";
    else if (state.energy <= 1) state.calling = "tired";
    else if (state.happiness <= 1) state.calling = "lonely";
    if (state.calling) {
      state.callAgeMs = 0;
      beep(740, 0.08);
    }
  }

  function registerMistake(reason) {
    state.careMistakes += 1;
    state.happiness = clamp(state.happiness - 1, 0, 4);
    state.calling = null;
    state.callAgeMs = 0;
    setFeedback(`Care mistake: ${reason}.`);
    beep(180, 0.12);
  }

  function startSleep() {
    state.sleeping = true;
    state.sleepLeftMs = TIME.sleepDuration;
    state.calling = state.calling === "tired" ? null : state.calling;
    if (!state.calling) state.callAgeMs = 0;
  }

  function wakeUp() {
    state.sleeping = false;
    state.sleepLeftMs = 0;
    state.sleepEnergyAcc = 0;
  }

  function makeSick(reason) {
    if (state.sick) return;
    state.sick = true;
    state.health = clamp(state.health - 1, 0, 4);
    setFeedback(`${currentCreature().name} got sick (${reason}).`);
    beep(160, 0.16);
  }

  function checkDeath() {
    if (!state.hatched || state.dead) return;
    let cause = "";
    if (state.health <= 0) cause = "health ran out";
    else if (state.starveMs >= TIME.starveDeath) cause = "starvation";
    else if (state.sickMs >= TIME.sickDeath) cause = "untreated sickness";
    else if (state.neglectMs >= TIME.neglectDeath) cause = "prolonged neglect";
    if (!cause) return;
    state.dead = true;
    state.sleeping = false;
    state.calling = null;
    state.deathCause = cause;
    mode = "idle";
    beep(140, 0.3);
  }

  function pickEvolution(creature) {
    const rules = creature.evolves || [];
    const battles = state.battlesWon + state.battlesLost;
    const winRate = battles ? state.battlesWon / battles : 0;
    for (let i = 0; i < rules.length; i += 1) {
      const rule = rules[i];
      if (rule.maxCareMistakes != null && state.careMistakes > rule.maxCareMistakes) continue;
      if (rule.minCareMistakes != null && state.careMistakes < rule.minCareMistakes) continue;
      if (rule.minEffort != null && state.effort < rule.minEffort) continue;
      if (rule.minWins != null && state.battlesWon < rule.minWins) continue;
      if (rule.minBattles != null && battles < rule.minBattles) continue;
      if (rule.minWinRate != null && battles > 0 && winRate < rule.minWinRate) continue;
      if (rule.maxWeight != null && state.weight > rule.maxWeight) continue;
      if (rule.minWeight != null && state.weight < rule.minWeight) continue;
      if (rule.minAgeMs != null && state.stageAgeMs < rule.minAgeMs) continue;
      return rule.to;
    }
    return null;
  }

  function evolveIfReady(silent) {
    if (!state.hatched || state.dead || state.sleeping) return false;
    const stage = stageInfo(state.stage);
    if (!stage.durationMs || state.stageAgeMs < stage.durationMs) return false;
    const nextId = pickEvolution(currentCreature());
    if (!nextId || !DATA.CREATURES[nextId]) return false;
    const from = currentCreature();
    const next = creatureById(nextId);
    state.creatureId = next.id;
    state.stage = next.stage;
    state.stageAgeMs = 0;
    state.weight = clamp(state.weight + 3, 1, 80);
    state.happiness = clamp(state.happiness + 1, 0, 4);
    pendingEvolve = {
      fromId: pendingEvolve && pendingEvolve.fromId ? pendingEvolve.fromId : from.id,
      fromName: pendingEvolve && pendingEvolve.fromName ? pendingEvolve.fromName : from.name,
      toId: next.id,
      toName: next.name,
      stageLabel: stageInfo(next.stage).label,
    };
    if (!silent) {
      mode = "evolve";
      beep(520, 0.08);
      setTimeout(() => beep(660, 0.08), 90);
      setTimeout(() => beep(880, 0.14), 180);
    }
    return true;
  }

  function advance(dtMs, silent) {
    if (!state.hatched || state.dead || dtMs <= 0) return;
    const dt = dtMs * TIME_SCALE;
    state.ageMs += dt;

    if (state.sleeping) {
      state.sleepLeftMs -= dt;
      state.sleepEnergyAcc += dt;
      state.hungerAcc += dt * 0.45;
      while (state.sleepEnergyAcc >= TIME.sleepEnergy) {
        state.sleepEnergyAcc -= TIME.sleepEnergy;
        state.energy = clamp(state.energy + 1, 0, 4);
      }
      if (state.sleepLeftMs <= 0 || state.energy >= 4) wakeUp();
    } else {
      state.stageAgeMs += dt;
      state.hungerAcc += dt;
      state.happyAcc += dt;
      state.energyAcc += dt;
      state.messAcc += dt;
      state.weightAcc += dt;
      if (state.sick) {
        state.sickAcc += dt;
        state.sickMs += dt;
      } else {
        state.sickMs = 0;
      }
    }

    while (state.hungerAcc >= TIME.hungerDrop) {
      state.hungerAcc -= TIME.hungerDrop;
      state.hunger = clamp(state.hunger - 1, 0, 4);
    }
    while (state.happyAcc >= TIME.happyDrop) {
      state.happyAcc -= TIME.happyDrop;
      if (!state.sleeping) state.happiness = clamp(state.happiness - 1, 0, 4);
    }
    while (state.energyAcc >= TIME.energyDrop) {
      state.energyAcc -= TIME.energyDrop;
      if (!state.sleeping) state.energy = clamp(state.energy - 1, 0, 4);
    }
    while (state.messAcc >= TIME.messSpawn) {
      state.messAcc -= TIME.messSpawn;
      if (state.mess < 4) state.mess += 1;
    }
    while (state.weightAcc >= TIME.weightTick) {
      state.weightAcc -= TIME.weightTick;
      if (state.weight > 6) state.weight -= 1;
    }
    while (state.sickAcc >= TIME.sickTick) {
      state.sickAcc -= TIME.sickTick;
      state.health = clamp(state.health - 1, 0, 4);
    }

    if (state.hunger <= 0) state.starveMs += dt;
    else state.starveMs = 0;

    const neglected = state.hunger <= 0 || state.mess >= 3 || state.sick || state.health <= 1;
    if (neglected) state.neglectMs += dt;
    else state.neglectMs = Math.max(0, state.neglectMs - dt * 0.5);

    if (state.mess >= 3 && !state.sick && state.messAcc > TIME.messSpawn * 0.2) {
      makeSick("left in mess");
    }
    if (state.energy <= 0 && !state.sleeping) startSleep();

    if (state.calling) {
      state.callAgeMs += dt;
      if (state.callAgeMs >= TIME.callTimeout) {
        const reason = state.calling === "hungry" ? "ignored hunger"
          : state.calling === "dirty" ? "ignored mess"
          : state.calling === "sick" ? "ignored sickness"
          : state.calling === "tired" ? "ignored fatigue"
          : "ignored a call";
        registerMistake(reason);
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
    if (!state.hatched || state.dead) {
      state.lastTick = now();
      return;
    }
    const capped = Math.min(elapsed, TIME.offlineCap);
    state.lastCatchUpAppliedMs = capped;
    let remaining = capped;
    while (remaining > 0 && !state.dead) {
      const step = Math.min(TIME.simStep, remaining);
      advance(step, true);
      remaining -= step;
    }
    state.lastTick = now();
    if (elapsed > 15000) {
      const mins = Math.max(1, Math.round(capped / 60000));
      const capNote = elapsed > TIME.offlineCap ? " Catch-up was capped at 8 hours." : "";
      setFeedback(`Caught up ${mins} min while you were away.${capNote}`, 6000);
    }
    if (pendingEvolve && !state.dead) mode = "evolve";
  }

  function hatch() {
    const starter = DATA.STARTER_IDS[Math.floor(Math.random() * DATA.STARTER_IDS.length)];
    state = hatchedPet(starter);
    pendingEvolve = null;
    mode = "idle";
    setFeedback(`${currentCreature().name} hatched!`);
    beep(660, 0.1);
    deathAnimPlayed = false;
    saveState();
    render();
    playPet("hatch");
  }

  function feed() {
    if (!canAct()) return;
    if (state.sleeping) {
      setFeedback("Let them sleep.");
      playPet("refuse");
      render();
      return;
    }
    markAction();
    const name = currentCreature().name;
    if (state.hunger >= 4) {
      state.overfeedCount += 1;
      state.weight += 3;
      state.happiness = clamp(state.happiness - 1, 0, 4);
      setFeedback(`${name} is already full. Overfeeding added weight.`);
      if (state.overfeedCount >= 2) makeSick("overfeeding");
      beep(200, 0.1);
      playPet("refuse");
    } else {
      state.hunger = clamp(state.hunger + 1, 0, 4);
      state.weight += 2;
      state.mess = clamp(state.mess + 1, 0, 4);
      state.happiness = clamp(state.happiness + 1, 0, 4);
      state.overfeedCount = 0;
      clearCallIf("hungry");
      setFeedback(`${name} ate a meal.`);
      beep(420, 0.08);
      playPet("eat");
    }
    saveState();
    render();
  }

  function clean() {
    if (!canAct()) return;
    if (state.sleeping) {
      setFeedback("Let them sleep.");
      playPet("refuse");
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
      beep(500, 0.07);
      playPet("clean");
    }
    saveState();
    render();
  }

  function rest() {
    if (!canAct()) return;
    markAction();
    if (state.sleeping) {
      setFeedback("Already sleeping.");
      playPet("refuse");
    } else if (state.energy >= 4 && state.happiness >= 3) {
      setFeedback("Not tired yet.");
      playPet("refuse");
    } else {
      startSleep();
      state.happiness = clamp(state.happiness + 1, 0, 4);
      clearCallIf("tired");
      clearCallIf("lonely");
      setFeedback(`${currentCreature().name} went to sleep.`);
      beep(300, 0.12);
      playPet("sleep");
    }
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
    } else {
      state.sick = false;
      state.injured = false;
      state.sickMs = 0;
      state.sickAcc = 0;
      state.health = clamp(state.health + 2, 0, 4);
      clearCallIf("sick");
      setFeedback(`${currentCreature().name} took medicine.`);
      beep(540, 0.1);
      playPet("happy");
    }
    saveState();
    render();
  }

  function startTrain() {
    if (!canAct()) return;
    if (state.sleeping) {
      setFeedback("Let them sleep.");
      playPet("refuse");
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
    beep(480, 0.06);
    render();
    loopTrain();
  }

  function setupTrainRound() {
    const widths = [28, 20, 14];
    trainSession.zoneWidth = widths[trainSession.round - 1];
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
      beep(760, 0.07);
      playSprite(sprites.train, "happy", 1200);
    } else {
      beep(190, 0.09);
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
    const name = currentCreature().name;
    if (hits >= 2) {
      state.strength += hits === 3 ? 2 : 1;
      state.effort += 1;
      state.weight = Math.max(4, state.weight - 1);
      state.happiness = clamp(state.happiness + 1, 0, 4);
      clearCallIf("lonely");
      setFeedback(`${name} trained well (${hits}/3). Strength up.`);
      playPet("cheer");
    } else if (hits === 1) {
      state.effort += 1;
      setFeedback(`${name} barely kept up (1/3). Effort counted, no strength gain.`);
      playPet("train");
    } else {
      state.happiness = clamp(state.happiness - 1, 0, 4);
      setFeedback(`${name} missed the drill. No strength gain.`);
      playPet("sad");
    }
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

  function startBattle() {
    if (!canAct()) return;
    const stage = stageInfo(state.stage);
    if (!stage.canBattle) {
      setFeedback("Battles unlock at the Rookie stage.");
      render();
      return;
    }
    if (state.sleeping) {
      setFeedback("Let them sleep.");
      playPet("refuse");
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
    if (now() - (state.lastBattleAt || 0) < TIME.battleCooldown) {
      setFeedback("Rest a moment before the next battle.");
      render();
      return;
    }
    const pool = DATA.OPPONENTS[state.stage] || DATA.OPPONENTS.rookie;
    const foe = pool[Math.floor(Math.random() * pool.length)];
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
    };
    state.energy = clamp(state.energy - 1, 0, 4);
    markAction();
    els.battleLog.textContent = `${foe.name} wants to battle!`;
    beep(360, 0.08);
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
      let dmg = 4 + Math.floor(state.strength / 2) + Math.floor(Math.random() * 4) - weightPenalty();
      dmg = Math.max(2, dmg);
      const missed = kind === "burst" && Math.random() < 0.3;
      if (kind === "burst") {
        session.burstsLeft -= 1;
        if (missed) {
          dmg = 0;
          log = `${currentCreature().name} burst and missed!`;
        } else {
          dmg = Math.round(dmg * 1.7);
          log = `${currentCreature().name} burst for ${dmg}!`;
        }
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
        beep(620, 0.07);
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
      beep(240, 0.07);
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
    state.weight = Math.max(4, state.weight - 1);
    if (won) {
      state.battlesWon += 1;
      state.happiness = clamp(state.happiness + 1, 0, 4);
      setFeedback(`Won against ${battleSession.foe.name}!`);
      els.battleLog.textContent = "Victory! Returning soon...";
      beep(700, 0.12);
    } else {
      state.battlesLost += 1;
      state.injured = true;
      state.health = clamp(state.health - 1, 0, 4);
      state.happiness = clamp(state.happiness - 1, 0, 4);
      setFeedback(`Lost to ${battleSession.foe.name}. Your pet is injured.`);
      els.battleLog.textContent = "Defeat... Returning soon...";
      beep(150, 0.16);
    }
    checkDeath();
    saveState();
    setTimeout(() => {
      battleSession = null;
      battleBusy = false;
      mode = "idle";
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
    els.confirmModal.classList.add("hidden");
    saveState();
    render();
  }

  function closeEvolve() {
    pendingEvolve = null;
    mode = "idle";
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

  function beep(freq, dur) {
    if (muted) return;
    const ctx = ensureAudio();
    if (!ctx) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "square";
    osc.frequency.value = freq;
    gain.gain.value = 0.04;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.stop(ctx.currentTime + dur + 0.02);
  }

  function toggleSound() {
    muted = !muted;
    saveMuted();
    if (!muted) {
      ensureAudio();
      beep(520, 0.08);
    }
    render();
  }

  function applyDebugParams() {
    const stage = params.get("stage");
    if (stage && DATA.TEST_STAGE_FORMS[stage]) {
      state = hatchedPet(DATA.TEST_STAGE_FORMS[stage]);
      state.effort = Number(params.get("effort") || state.effort);
      state.careMistakes = Number(params.get("mistakes") || 0);
      state.battlesWon = Number(params.get("wins") || 0);
      state.battlesLost = Number(params.get("losses") || 0);
      setFeedback(`Test jump: ${currentCreature().name}.`);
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
    els.soundBtn.textContent = muted ? "Sound: Off" : "Sound: On";
    els.screen.classList.toggle("sleeping", Boolean(hatched && state.sleeping && !state.dead));

    if (state.dead) {
      showView("death");
      const awayNote = state.feedback && now() < state.feedbackUntil ? ` ${state.feedback}` : "";
      els.deathText.textContent = `${currentCreature().name} passed away from ${state.deathCause || "neglect"}.${awayNote}`;
    } else if (!hatched) {
      showView("egg");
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
    } else {
      showView("pet");
      const creature = currentCreature();
      paintSprite(els.sprite, creature);
      els.petName.textContent = creature.name;
      els.petStage.textContent = stageInfo(creature.stage).label;
      els.petStatus.textContent = conditionStatus();
      const showFeedback = state.feedback && now() < state.feedbackUntil;
      els.petFeedback.hidden = !showFeedback;
      els.petFeedback.textContent = showFeedback ? state.feedback : "";
      els.callBadge.classList.toggle("hidden", !state.calling);
      els.sleepBadge.classList.toggle("hidden", !state.sleeping);
      els.messRow.innerHTML = "";
      for (let i = 0; i < state.mess; i += 1) {
        const dot = document.createElement("span");
        dot.className = "mess-dot";
        els.messRow.appendChild(dot);
      }
      els.meterHunger.textContent = hearts(state.hunger);
      els.meterHappy.textContent = hearts(state.happiness);
      els.meterEnergy.textContent = hearts(state.energy);
      els.meterHealth.textContent = hearts(state.health);
      els.weight.textContent = weightLabel();
      els.strength.textContent = String(state.strength);
      els.effort.textContent = String(state.effort);
      els.mistakes.textContent = String(state.careMistakes);
      els.battles.textContent = `${state.battlesWon}-${state.battlesLost}`;
      els.age.textContent = formatAge(state.ageMs);
      const range = DATA.IDEAL_WEIGHT[state.stage];
      const bits = [];
      if (state.sick) bits.push("Sick");
      if (state.injured) bits.push("Injured");
      if (range) bits.push(`Ideal weight ${range.min}-${range.max}g`);
      if (stageInfo(state.stage).canBattle) bits.push("Battles unlocked");
      else bits.push("Battles at Rookie");
      els.condition.textContent = bits.join(" · ");
    }

    const live = hatched && !state.dead && mode === "idle";
    els.feedBtn.disabled = !live;
    els.trainBtn.disabled = !live;
    els.cleanBtn.disabled = !live;
    els.restBtn.disabled = !live;
    els.healBtn.disabled = !live;
    els.battleBtn.disabled = !live || !stageInfo(state.stage).canBattle;
    els.mainControls.classList.toggle("hidden", mode === "train" || mode === "battle" || mode === "evolve");
    syncAnims();
  }

  function liveTick() {
    if (document.hidden) return;
    if (mode === "train" || mode === "battle" || mode === "evolve") {
      render();
      return;
    }
    if (state.hatched && !state.dead) {
      advance(TIME.liveTick, false);
      saveState();
    } else {
      state.lastTick = now();
    }
    render();
  }

  els.hatchBtn.addEventListener("click", hatch);
  els.feedBtn.addEventListener("click", feed);
  els.trainBtn.addEventListener("click", startTrain);
  els.cleanBtn.addEventListener("click", clean);
  els.restBtn.addEventListener("click", rest);
  els.healBtn.addEventListener("click", heal);
  els.battleBtn.addEventListener("click", startBattle);
  els.soundBtn.addEventListener("click", toggleSound);
  els.resetBtn.addEventListener("click", requestNewEgg);
  els.trainStopBtn.addEventListener("click", stopTrainMarker);
  els.battleAttackBtn.addEventListener("click", () => playerMove("attack"));
  els.battleGuardBtn.addEventListener("click", () => playerMove("guard"));
  els.battleBurstBtn.addEventListener("click", () => playerMove("burst"));
  els.evolveOkBtn.addEventListener("click", closeEvolve);
  els.deathEggBtn.addEventListener("click", resetPet);
  els.confirmYesBtn.addEventListener("click", resetPet);
  els.confirmNoBtn.addEventListener("click", () => els.confirmModal.classList.add("hidden"));

  document.addEventListener("keydown", (event) => {
    if (event.code === "Space" && mode === "train") {
      event.preventDefault();
      stopTrainMarker();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) {
      catchUp();
      saveState();
      render();
    }
  });

  applyDebugParams();
  catchUp();
  saveState();
  render();
  setInterval(liveTick, TIME.liveTick);

  if (DEBUG) {
    window.__vpet = {
      getState: () => state,
      advance: (ms) => {
        advance(ms, false);
        saveState();
        render();
      },
      forceEvolve: () => {
        state.stageAgeMs = Math.max(stageInfo(state.stage).durationMs, 20 * 60 * 1000);
        evolveIfReady(false);
        saveState();
        render();
      },
    };
  }
})();
