(function () {
  "use strict";

  const VAULT_KEY = "digimon-vpet-vault-v1";
  const RAID_KEY = "digimon-vpet-raid-id";
  const TYPES = ["jogress", "fusion", "armor", "modeChange", "burstMode", "xAntibody", "warp", "slide", "spirit"];
  const STAGE_LABEL = { baby: "Baby", rookie: "Rookie", champion: "Champion", ultimate: "Ultimate" };
  const hubSprites = [];
  let farmTimer = 0;

  function data() { return window.VPET_DATA || {}; }
  function expansion() { return data().EXPANSION || { shop: [], quests: [], cups: [], farm: {}, rewards: {}, lineage: {}, raids: [], raid: {} }; }
  function stageLabel(stage) { return STAGE_LABEL[stage] || "Partner"; }
  function creatureName(id) { return ((data().CREATURES || {})[id] || {}).name || "Unknown"; }

  function freshVault() {
    return {
      version: 2,
      data: 0,
      pets: [],
      farm: { level: 0, effortToday: {}, day: "", ticks: 0, carryMs: 0, shade: false, forage: false, forageDay: "", forageGot: 0, restDay: "" },
      items: {},
      decor: [],
      quests: {},
      cups: {},
      trophies: [],
      claimedRaids: {},
      soloRaids: { day: "", count: 0 },
      onlineRaids: { day: "", count: 0 },
      lineage: { generation: 1, parentName: "", bonusPower: 0, bonusHeart: 0, trait: "", history: [] },
      pendingInherit: null,
    };
  }

  function loadVault() {
    try {
      const raw = localStorage.getItem(VAULT_KEY);
      if (raw) return normalizeVault(JSON.parse(raw));
    } catch (err) {
      console.warn("Vault could not be read", err);
    }
    return freshVault();
  }

  function normalizeVault(raw) {
    const next = { ...freshVault(), ...(raw || {}) };
    next.data = Math.max(0, Math.floor(Number(next.data) || 0));
    const seen = new Set();
    next.pets = Array.isArray(next.pets) ? next.pets.filter((pet) => {
      if (!pet || !pet.petUid || !pet.creatureId || seen.has(pet.petUid)) return false;
      seen.add(pet.petUid);
      return true;
    }) : [];
    next.farm = { ...freshVault().farm, ...(next.farm || {}) };
    next.farm.level = Math.max(0, Math.min(3, Number(next.farm.level) || 0));
    next.farm.effortToday = next.farm.effortToday && typeof next.farm.effortToday === "object" ? next.farm.effortToday : {};
    next.items = next.items && typeof next.items === "object" ? next.items : {};
    next.decor = Array.isArray(next.decor) ? next.decor : [];
    next.quests = next.quests && typeof next.quests === "object" ? next.quests : {};
    next.cups = next.cups && typeof next.cups === "object" ? next.cups : {};
    next.trophies = Array.isArray(next.trophies) ? next.trophies : [];
    next.claimedRaids = next.claimedRaids && typeof next.claimedRaids === "object" ? next.claimedRaids : {};
    next.soloRaids = next.soloRaids && typeof next.soloRaids === "object" ? next.soloRaids : { day: "", count: 0 };
    next.onlineRaids = next.onlineRaids && typeof next.onlineRaids === "object" ? next.onlineRaids : { day: "", count: 0 };
    next.lineage = { ...freshVault().lineage, ...(next.lineage || {}) };
    next.lineage.history = Array.isArray(next.lineage.history) ? next.lineage.history.slice(-12) : [];
    return next;
  }

  let vault = loadVault();
  function saveVault() { localStorage.setItem(VAULT_KEY, JSON.stringify(vault)); }
  function uid() { return `pet-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`; }
  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }
  function speciesReady(id) { return Boolean(data().CREATURES && data().CREATURES[id]); }
  function recipeVisible(recipe) { return Boolean(recipe && TYPES.includes(recipe.type) && recipe.to && speciesReady(recipe.to)); }
  function visibleRecipes() { return ((data().EVOLUTIONS && data().EVOLUTIONS.recipes) || []).filter(recipeVisible); }
  function itemCount(id) { return Math.max(0, Number(vault.items[id]) || 0); }
  function addItem(id, n) { vault.items[id] = itemCount(id) + (n || 1); saveVault(); }
  function takeItem(id) {
    if (itemCount(id) < 1) return false;
    vault.items[id] -= 1;
    saveVault();
    return true;
  }
  function addData(amount) {
    vault.data = Math.max(0, vault.data + Math.floor(Number(amount) || 0));
    saveVault();
  }
  function spendData(amount) {
    const cost = Math.max(0, Math.floor(Number(amount) || 0));
    if (vault.data < cost) return false;
    vault.data -= cost;
    saveVault();
    return true;
  }
  function ensurePetUid(pet) {
    if (pet && !pet.petUid) pet.petUid = uid();
    return pet;
  }
  function shelterPet(pet) {
    pet.stored = true;
    pet.storedAt = pet.storedAt || Date.now();
    pet.lastTick = Date.now();
    pet.calling = null;
    pet.sick = false;
    pet.injured = false;
    pet.dead = false;
    pet.sleeping = false;
    pet.hunger = Math.max(2, Number(pet.hunger) || 2);
    pet.health = Math.max(2, Number(pet.health) || 2);
    pet.happiness = Math.max(1, Number(pet.happiness) || 1);
    return pet;
  }
  function snapshotPet(pet) {
    const copy = JSON.parse(JSON.stringify(pet));
    ensurePetUid(copy);
    return shelterPet(copy);
  }
  function storageFull() { return vault.pets.length >= (expansion().storageSlots || 8); }
  function findStored(petUid) { return vault.pets.find((pet) => pet.petUid === petUid) || null; }
  function removeStored(petUid) {
    const index = vault.pets.findIndex((pet) => pet.petUid === petUid);
    if (index < 0) return null;
    return vault.pets.splice(index, 1)[0];
  }
  function farmCap() {
    return ((expansion().farm && expansion().farm.dailyEffortCap) || 12) + vault.farm.level * 4;
  }
  function tickFarm(elapsedMs) {
    const farm = expansion().farm || {};
    const tickMs = farm.tickMs || 60000;
    const day = todayKey();
    if (vault.farm.day !== day) {
      vault.farm.day = day;
      vault.farm.effortToday = {};
    }
    vault.farm.carryMs = (vault.farm.carryMs || 0) + Math.max(0, elapsedMs);
    const ticks = Math.floor(vault.farm.carryMs / tickMs);
    vault.farm.carryMs %= tickMs;
    vault.pets.forEach((pet) => shelterPet(pet));
    if (!ticks) {
      saveVault();
      return;
    }
    vault.farm.ticks += ticks;
    vault.pets.forEach((pet) => {
      if (!pet.hatched) return;
      const gained = Math.min(ticks * (farm.effortPerTick || 1), Math.max(0, farmCap() - (vault.farm.effortToday[pet.petUid] || 0)));
      if (gained > 0) {
        pet.effort = Math.max(0, Number(pet.effort) || 0) + gained;
        vault.farm.effortToday[pet.petUid] = (vault.farm.effortToday[pet.petUid] || 0) + gained;
      }
      if (farm.happinessEveryTicks && vault.farm.ticks % farm.happinessEveryTicks === 0) {
        pet.happiness = Math.min(4, (Number(pet.happiness) || 0) + 1);
      }
    });
    saveVault();
  }

  function chooseTrait(pet) {
    if ((pet.battlesWon || 0) >= 5) return "battlewise";
    if ((pet.stageTrain || 0) >= 4 || (pet.effort || 0) >= 12) return "drilled";
    if ((pet.happiness || 0) >= 3 && (pet.stageCareMistakes || 0) <= 2) return "kindhearted";
    return "steady";
  }
  function traitInfo(id) {
    return ((expansion().traits || []).find((entry) => entry.id === id)) || null;
  }

  function recordDeath(pet, creatureName) {
    const caps = expansion().lineage || {};
    const trait = chooseTrait(pet);
    const info = traitInfo(trait) || {};
    const power = Math.min(caps.powerBonusCap || 4, (vault.lineage.bonusPower || 0) + (info.power || 1));
    const heart = Math.min(caps.strengthHeartBonusCap || 1, Math.max(vault.lineage.bonusHeart || 0, (pet.battlesWon || 0) >= 3 ? 1 : 0));
    vault.pendingInherit = {
      generation: (vault.lineage.generation || 1) + 1,
      parentName: creatureName || "Partner",
      bonusPower: power,
      bonusHeart: heart,
      trait,
      happiness: info.happiness || 0,
      effort: info.effort || 0,
    };
    vault.lineage.history = (vault.lineage.history || []).concat([{
      name: creatureName || "Partner",
      generation: vault.lineage.generation || 1,
      trait: info.name || trait,
    }]).slice(-12);
    saveVault();
  }

  function applyInherit(pet) {
    const pending = vault.pendingInherit;
    ensurePetUid(pet);
    if (!pending) {
      pet.generation = pet.generation || vault.lineage.generation || 1;
      return pet;
    }
    pet.inheritPower = pending.bonusPower || 0;
    pet.generation = pending.generation || 2;
    pet.trait = pending.trait || "";
    if (pending.bonusHeart) pet.strengthHearts = Math.min(4, (pet.strengthHearts || 3) + pending.bonusHeart);
    if (pending.happiness) pet.happiness = Math.min(4, (pet.happiness || 3) + pending.happiness);
    if (pending.effort) pet.effort = (pet.effort || 0) + pending.effort;
    vault.lineage = {
      generation: pending.generation,
      parentName: pending.parentName,
      bonusPower: pending.bonusPower,
      bonusHeart: pending.bonusHeart,
      trait: pending.trait,
      history: vault.lineage.history || [],
    };
    vault.pendingInherit = null;
    saveVault();
    return pet;
  }

  function powerBonus(pet) {
    let bonus = Math.max(0, Number(pet && pet.inheritPower) || 0);
    if (pet && pet.formPower) bonus += Math.max(0, Number(pet.formPower) || 0);
    return bonus;
  }
  function stageOrder(stage) {
    return ({ baby: 1, rookie: 2, champion: 3, ultimate: 4 })[stage] || 0;
  }

  function recipeBlockReason(recipe, active, stored) {
    if (!recipeVisible(recipe)) return "That form is not available yet.";
    if (!active || !active.hatched || active.dead) return "Need a living partner.";
    if (active.formHold) return "Release the current temporary form first.";
    if (recipe.type === "jogress") {
      const need = recipe.partners || [];
      if (need.length !== 2 || !need.includes(active.creatureId)) return "Jogress needs one named partner active and the other in storage.";
      const other = need.find((id) => id !== active.creatureId);
      return stored.some((pet) => pet.creatureId === other) ? "" : "Store the other Jogress partner first.";
    }
    if (recipe.type === "fusion") {
      const need = Number(recipe.materials) || 3;
      const ready = stored.filter((pet) => stageOrder(pet.stage) >= stageOrder(recipe.minStage || "rookie"));
      return ready.length >= need ? "" : `Fusion needs ${need} stored partners.`;
    }
    if (recipe.from && !recipe.from.includes(active.formBase || active.creatureId)) return "This partner cannot use that recipe.";
    if (recipe.item && itemCount(recipe.item) < 1 && !(active.inventory || []).includes(recipe.item)) return "Missing the required item.";
    if (recipe.minWins != null && (active.battlesWon || 0) < recipe.minWins) return "Not enough battle wins.";
    return "";
  }

  window.VPET_EXPANSION = {
    vault: () => vault,
    reload() { vault = loadVault(); return vault; },
    replace(next) { vault = normalizeVault(next); saveVault(); return vault; },
    save: saveVault,
    addData, spendData, ensurePetUid, snapshotPet, storageFull, findStored, removeStored,
    tickFarm, recordDeath, applyInherit, powerBonus, visibleRecipes, recipeVisible, recipeBlockReason,
    itemCount, addItem, takeItem, farmCap, expansion, onBattleEnd, afterChallenge, renderHub, syncForms, traitInfo,
  };

  let pendingScreen = "";
  let pendingRecipe = "";
  let raidLocal = null;
  let onlineRaidState = null;
  let selectedBoss = "";
  let shopCategory = "Food";

  function game() { return window.VPET_GAME; }
  function note(text) { if (game()) game().feedback(text); }

  function onBattleEnd(won, session) {
    const challenge = session && session.challenge;
    pendingScreen = "";
    if (!challenge) return;
    if (challenge.kind === "quest") {
      const quest = (expansion().quests || []).find((entry) => entry.id === challenge.id);
      const progress = vault.quests[challenge.id] || { step: 0, cleared: false, clears: 0 };
      if (!won) {
        pendingScreen = "quests";
        saveVault();
        return;
      }
      progress.step = (progress.step || 0) + 1;
      const total = (quest.ladder || []).length + 1;
      if (progress.step >= total) {
        const first = !progress.cleared;
        progress.cleared = true;
        progress.clears = (progress.clears || 0) + 1;
        progress.step = 0;
        addData(first ? (quest.firstReward || 20) : (quest.repeatReward || 8));
        note(first ? `${quest.name} cleared.` : `${quest.name} cleared again.`);
      }
      vault.quests[challenge.id] = progress;
      pendingScreen = "quests";
    }
    if (challenge.kind === "cup") {
      const cup = (expansion().cups || []).find((entry) => entry.id === challenge.id);
      const progress = vault.cups[challenge.id] || { step: 0, active: true };
      if (!won) {
        progress.active = false;
        vault.cups[challenge.id] = progress;
        pendingScreen = "colosseum";
        saveVault();
        return;
      }
      progress.step = (progress.step || 0) + 1;
      if (progress.step >= (cup.rounds || []).length) {
        const first = !progress.won;
        progress.active = false;
        progress.won = true;
        progress.wins = (progress.wins || 0) + 1;
        addData(first ? (cup.firstPrize || 24) : (cup.repeatPrize || 10));
        if (cup.trophy && !vault.trophies.includes(cup.trophy)) vault.trophies.push(cup.trophy);
        note(`${cup.name} won.`);
      }
      vault.cups[challenge.id] = progress;
      pendingScreen = "colosseum";
    }
    saveVault();
  }
  function afterChallenge() {
    const screen = pendingScreen;
    pendingScreen = "";
    return screen;
  }

  function blendJogress(active, partner, recipe) {
    const next = JSON.parse(JSON.stringify(active));
    next.creatureId = recipe.to;
    next.stage = data().CREATURES[recipe.to].stage;
    next.hunger = Math.round(((active.hunger || 0) + (partner.hunger || 0)) / 2);
    next.happiness = Math.round(((active.happiness || 0) + (partner.happiness || 0)) / 2);
    next.health = Math.round(((active.health || 0) + (partner.health || 0)) / 2);
    next.effort = Math.max(active.effort || 0, partner.effort || 0);
    next.battlesWon = (active.battlesWon || 0) + (partner.battlesWon || 0);
    next.inheritPower = Math.max(active.inheritPower || 0, partner.inheritPower || 0) + 1;
    next.formId = "";
    next.formHold = null;
    return next;
  }

  function fusePower(materials) {
    return materials.reduce((sum, pet) => sum + stageOrder(pet.stage), 0);
  }

  function restoreHold(pet) {
    const hold = pet && pet.formHold;
    if (!hold) return pet;
    if (hold.kind === "jogress" && hold.base) {
      const restored = JSON.parse(JSON.stringify(hold.base));
      restored.formHold = null;
      restored.formId = "";
      if (hold.partner && !findStored(hold.partner.petUid)) vault.pets.push(snapshotPet(hold.partner));
      saveVault();
      return restored;
    }
    if (hold.kind === "fusion" && Array.isArray(hold.materials)) {
      hold.materials.forEach((material) => {
        if (!findStored(material.petUid)) vault.pets.push(snapshotPet(material));
      });
      if (hold.resultUid) removeStored(hold.resultUid);
      pet.formHold = null;
      pet.formId = "";
      saveVault();
      return pet;
    }
    pet.formId = "";
    pet.formUntil = 0;
    pet.formPower = 0;
    pet.formHold = null;
    return pet;
  }

  function syncForms() {
    const active = game() && game().getState();
    let changed = false;
    if (active && active.formUntil && Date.now() >= active.formUntil && (active.formId || active.formHold)) {
      const restored = restoreHold(active);
      game().replaceActive(restored);
      changed = true;
    }
    vault.pets.slice().forEach((pet) => {
      if (pet.formUntil && Date.now() >= pet.formUntil && (pet.formId || pet.formHold)) {
        const index = vault.pets.findIndex((entry) => entry.petUid === pet.petUid);
        if (pet.formHold && pet.formHold.kind === "fusion") restoreHold(pet);
        else if (index >= 0) vault.pets[index] = snapshotPet(restoreHold(pet));
        changed = true;
      }
    });
    if (changed) saveVault();
  }

  function playTransform(done) {
    const flash = document.getElementById("evolve-flash");
    if (!flash) {
      done();
      return;
    }
    flash.classList.remove("hidden");
    setTimeout(() => {
      flash.classList.add("hidden");
      done();
    }, 700);
  }

  function askConfirm(text, onYes) {
    const modal = document.getElementById("expand-confirm");
    const label = document.getElementById("expand-confirm-text");
    if (!modal || !label) {
      onYes();
      return;
    }
    label.textContent = text;
    modal.classList.remove("hidden");
    const yes = document.getElementById("expand-confirm-yes");
    const no = document.getElementById("expand-confirm-no");
    const close = () => modal.classList.add("hidden");
    yes.onclick = () => { close(); onYes(); };
    no.onclick = close;
  }

  function applyForm(recipe, permanent) {
    const active = game().getState();
    if (permanent) {
      active.creatureId = recipe.to;
      active.stage = data().CREATURES[recipe.to].stage;
      active.formId = "";
      active.formUntil = 0;
      active.formPower = 0;
      active.formBase = "";
      active.formHold = null;
    } else {
      active.formBase = active.formBase || active.creatureId;
      active.formId = recipe.to;
      active.formUntil = Date.now() + (recipe.durationMs || 120000);
      active.formPower = recipe.powerBonus || 0;
    }
    game().replaceActive(active);
  }

  function finishRecipe(recipe) {
    const active = game().getState();
    if (recipe.item) {
      if (!takeItem(recipe.item)) {
        const bag = active.inventory || [];
        const at = bag.indexOf(recipe.item);
        if (at < 0) return note("Missing the required item.");
        bag.splice(at, 1);
      }
    }
    playTransform(() => {
      if (recipe.type === "jogress") {
        const partnerId = (recipe.partners || []).find((id) => id !== active.creatureId);
        const partner = vault.pets.find((pet) => pet.creatureId === partnerId);
        if (!partner) return note("Store the other Jogress partner first.");
        const base = JSON.parse(JSON.stringify(active));
        const held = JSON.parse(JSON.stringify(partner));
        removeStored(partner.petUid);
        const fused = blendJogress(active, partner, recipe);
        if (recipe.permanent === false) {
          fused.creatureId = active.creatureId;
          fused.stage = active.stage;
          fused.formBase = active.creatureId;
          fused.formId = recipe.to;
          fused.formUntil = Date.now() + (recipe.durationMs || 120000);
          fused.formPower = 2;
          fused.formHold = { kind: "jogress", base, partner: held };
        }
        saveVault();
        game().replaceActive(fused);
        note(recipe.permanent === false ? "Jogress joined them for a while." : "Jogress complete. Both lives are now one partner.");
        return;
      }
      if (recipe.type === "fusion") {
        const need = Number(recipe.materials) || 3;
        const ready = vault.pets.filter((pet) => stageOrder(pet.stage) >= stageOrder(recipe.minStage || "rookie")).slice(0, need);
        const materials = ready.map((pet) => JSON.parse(JSON.stringify(pet)));
        ready.forEach((pet) => removeStored(pet.petUid));
        const born = snapshotPet({
          version: 2,
          hatched: true,
          dead: false,
          petUid: uid(),
          creatureId: recipe.to,
          stage: data().CREATURES[recipe.to].stage,
          hunger: 3,
          strengthHearts: 3,
          happiness: 3,
          discipline: 2,
          energy: 3,
          health: 3,
          effort: fusePower(materials),
          inheritPower: Math.min(4, materials.length),
          battlesWon: 0,
          battlesLost: 0,
          generation: active.generation || 1,
        });
        if (recipe.permanent === false) {
          born.formHold = { kind: "fusion", materials, resultUid: born.petUid };
          born.formUntil = Date.now() + (recipe.durationMs || 120000);
          born.formId = recipe.to;
        }
        vault.pets.push(born);
        saveVault();
        note(recipe.permanent === false ? "Fusion is waiting in storage for a while." : "Fusion complete. The new form is in storage, and your partner stayed.");
        game().save();
        renderHub("evolve");
        return;
      }
      applyForm(recipe, recipe.permanent !== false);
      note(`${recipe.name} succeeded.`);
      renderHub("evolve");
    });
  }

  function useRecipe(recipeId) {
    const recipe = visibleRecipes().find((entry) => entry.id === recipeId);
    const reason = recipeBlockReason(recipe, game().getState(), vault.pets);
    if (reason) return note(reason);
    if (recipe.type === "jogress" || recipe.type === "fusion") {
      const text = recipe.type === "jogress"
        ? (recipe.permanent === false ? "Join these two partners for a while? Both return when the form ends." : "Join these two partners? Both are used up.")
        : (recipe.permanent === false ? "Fuse the stored partners for a while? They return when the form ends." : "Fuse these stored partners? They are used up.");
      askConfirm(text, () => finishRecipe(recipe));
      return;
    }
    finishRecipe(recipe);
  }

  function revertForm() {
    const active = game().getState();
    if (!active.formId && !active.formHold) return note("No temporary form is active.");
    const restored = restoreHold(active);
    restored.formUntil = 0;
    restored.formPower = 0;
    game().replaceActive(restored);
    note("The partners are back.");
    renderHub("evolve");
  }

  function buy(itemId) {
    const item = (expansion().shop || []).find((entry) => entry.id === itemId);
    if (!item) return;
    const active = game().getState();
    const needsPartner = ["food", "training", "care"].includes(item.kind);
    if (needsPartner && (!active || !active.hatched || active.dead)) return note("Need an active partner for that item.");
    if (item.kind === "decor" && vault.decor.includes(item.id)) return note("That decoration is already placed.");
    if (item.effect === "farmCap" && vault.farm.level >= 3) return note("The pasture bell is already fully upgraded.");
    if (item.effect === "shade" && vault.farm.shade) return note("The shade tree is already planted.");
    if (item.effect === "forage" && vault.farm.forage) return note("The forage basket is already in use.");
    if (!spendData(item.price)) return note("Not enough Data.");
    if (item.effect === "hunger") active.hunger = Math.min(4, (active.hunger || 0) + 1);
    if (item.effect === "happiness") active.happiness = Math.min(4, (active.happiness || 0) + 1);
    if (item.effect === "energy") active.energy = Math.min(4, (active.energy || 0) + 1);
    if (item.effect === "health") active.health = Math.min(4, (active.health || 0) + 1);
    if (item.effect === "discipline") active.discipline = Math.min(4, (active.discipline || 0) + 1);
    if (item.effect === "effort") active.effort = (active.effort || 0) + 4;
    if (item.effect === "clean") active.mess = 0;
    if (item.effect === "sick") active.sick = false;
    if (item.effect === "farmCap") vault.farm.level = Math.min(3, vault.farm.level + 1);
    if (item.effect === "shade") vault.farm.shade = true;
    if (item.effect === "forage") vault.farm.forage = true;
    if (item.effect === "decor") vault.decor.push(item.id);
    if (item.effect === "recipeItem") addItem(item.itemId || item.id, 1);
    if (needsPartner) game().replaceActive(active);
    saveVault();
    paintDecor();
    note(`Bought ${item.name}.`);
    renderHub("shop");
  }

  function paintDecor() {
    const host = document.getElementById("habitat-decor");
    if (!host) return;
    host.innerHTML = vault.decor.map((id) => `<span class="decor decor-${id}"></span>`).join("");
  }

  function clearHubSprites() {
    while (hubSprites.length) {
      const sprite = hubSprites.pop();
      try { sprite.destroy(); } catch (err) { /* ignore */ }
    }
  }
  async function mountHubSprite(el, speciesId) {
    if (!el || !speciesId || !window.DigimonAnimations) return;
    try {
      const sprite = await window.DigimonAnimations.create(el, speciesId, { loop: "idle", facing: "left" });
      if (!el.isConnected) {
        sprite.destroy();
        return;
      }
      el.classList.add("anim-ready");
      el.style.background = "none";
      hubSprites.push(sprite);
      if (window.DigimonAnimations.layoutAll) window.DigimonAnimations.layoutAll();
    } catch (err) {
      el.classList.remove("anim-ready");
    }
  }

  function button(label, action, kind) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `${kind === "primary" ? "primary-btn" : "secondary-btn"} hub-btn`;
    btn.textContent = label;
    btn.addEventListener("click", action);
    return btn;
  }
  function dataBadge() {
    const badge = document.createElement("p");
    badge.className = "data-badge";
    badge.innerHTML = `<svg class="icon"><use href="#i-data"/></svg><span>${vault.data} Data</span>`;
    return badge;
  }
  function portrait(speciesId, className) {
    const sprite = document.createElement("div");
    sprite.className = `sprite ${className || "hub-sprite"}`;
    sprite.dataset.fit = "ground";
    mountHubSprite(sprite, speciesId);
    return sprite;
  }

  function questUnlocked(quest) {
    if (!quest.unlockAfter) return true;
    return Boolean(vault.quests[quest.unlockAfter] && vault.quests[quest.unlockAfter].cleared);
  }

  function renderHub(screen) {
    const title = document.getElementById("hub-title");
    const body = document.getElementById("hub-body");
    if (!title || !body) return;
    syncForms();
    clearHubSprites();
    if (farmTimer) {
      clearInterval(farmTimer);
      farmTimer = 0;
    }
    const active = game() ? game().getState() : null;
    const labels = { storage: "Storage", farm: "Farm", quests: "Quests", colosseum: "Colosseum", raid: "Raid", shop: "Shop", evolve: "Evolve" };
    title.textContent = labels[screen] || screen;
    const hub = document.getElementById("hub-view");
    if (hub) hub.scrollTop = 0;
    body.innerHTML = "";
    body.appendChild(dataBadge());
    paintDecor();

    if (screen === "storage" || screen === "farm") renderStorageFarm(body, screen, active);
    if (screen === "shop") renderShop(body);
    if (screen === "quests") renderQuests(body, active);
    if (screen === "colosseum") renderCups(body, active);
    if (screen === "evolve") renderEvolve(body, active);
    if (screen === "raid") renderRaid(body, active);
  }

  function renderStorageFarm(body, screen, active) {
    const intro = document.createElement("p");
    intro.className = "status";
    intro.textContent = screen === "farm"
      ? `Stored partners wander here, gain up to ${farmCap()} effort a day, and stay safe.`
      : `Keep up to ${expansion().storageSlots || 8} partners. Stored partners stay safe until you bring them back.`;
    body.appendChild(intro);
    if (screen === "farm") {
      const pasture = document.createElement("div");
      pasture.className = "farm-pasture";
      vault.pets.forEach((pet, index) => {
        const slot = document.createElement("div");
        slot.className = "farm-walker";
        slot.style.left = `${4 + index * 23}%`;
        slot.style.animationDelay = `${index * 0.4}s`;
        slot.appendChild(portrait(pet.creatureId, "farm-sprite"));
        const name = document.createElement("span");
        name.textContent = creatureName(pet.creatureId);
        slot.appendChild(name);
        pasture.appendChild(slot);
      });
      if (!vault.pets.length) {
        const empty = document.createElement("p");
        empty.className = "status";
        empty.textContent = "The farm is empty. Store a partner to let them wander here.";
        pasture.appendChild(empty);
      }
      body.appendChild(pasture);
      const actions = document.createElement("div");
      actions.className = "hub-actions";
      if (vault.farm.shade) {
        actions.appendChild(button("Rest under the tree", () => {
          if (vault.farm.restDay === todayKey()) return note("They already rested today.");
          vault.pets.forEach((pet) => { pet.happiness = Math.min(4, (pet.happiness || 0) + 1); });
          vault.farm.restDay = todayKey();
          saveVault();
          note("The stored partners rested.");
          renderHub("farm");
        }, "primary"));
      }
      if (vault.farm.forage) {
        actions.appendChild(button("Send them foraging", () => {
          const farm = expansion().farm || {};
          if (vault.farm.forageDay !== todayKey()) {
            vault.farm.forageDay = todayKey();
            vault.farm.forageGot = 0;
          }
          if ((vault.farm.forageGot || 0) >= (farm.forageDailyCap || 6)) return note("The farm has foraged enough today.");
          if (!vault.pets.length) return note("Store a partner first.");
          const gain = Math.min(farm.forageData || 3, (farm.forageDailyCap || 6) - (vault.farm.forageGot || 0));
          vault.farm.forageGot = (vault.farm.forageGot || 0) + gain;
          addData(gain);
          note(`The farm gathered ${gain} Data.`);
          renderHub("farm");
        }, "primary"));
      }
      if (vault.pets.length >= 2) {
        actions.appendChild(button("Let them play", () => {
          vault.pets.forEach((pet) => { pet.happiness = Math.min(4, (pet.happiness || 0) + 1); });
          saveVault();
          note("The stored partners played together.");
          renderHub("farm");
        }));
      }
      body.appendChild(actions);
      farmTimer = setInterval(() => {
        document.querySelectorAll(".farm-walker").forEach((node, index) => {
          const home = 4 + index * 22;
          node.style.left = `${home + Math.sin(Date.now() / 700 + index) * 3}%`;
        });
      }, 80);
    }
    if (active && active.hatched && !active.dead) {
      body.appendChild(button("Store active partner", () => {
        const problem = game().storeActive();
        if (problem) note(problem);
      }, "primary"));
    }
    vault.pets.forEach((pet) => {
      const row = document.createElement("div");
      row.className = "hub-card hub-pet";
      row.appendChild(portrait(pet.creatureId));
      const copy = document.createElement("div");
      copy.innerHTML = `<strong>${creatureName(pet.creatureId)}</strong><span>${stageLabel(pet.stage)} · effort ${Math.floor(pet.effort || 0)} · safe</span>`;
      row.appendChild(copy);
      row.appendChild(button("Make active", () => {
        const problem = game().activateStored(pet.petUid);
        if (problem) note(problem);
      }, "primary"));
      if (pet.formHold) {
        row.appendChild(button("Release temporary form", () => {
          restoreHold(pet);
          note("The partners are back.");
          renderHub(screen);
        }));
      }
      body.appendChild(row);
    });
  }

  function renderShop(body) {
    const cats = ["Food", "Training", "Care", "Farm", "Decorations"];
    const tabs = document.createElement("div");
    tabs.className = "shop-tabs";
    cats.forEach((cat) => {
      const tab = button(cat, () => { shopCategory = cat; renderHub("shop"); }, shopCategory === cat ? "primary" : "");
      tabs.appendChild(tab);
    });
    body.appendChild(tabs);
    (expansion().shop || []).forEach((item) => {
      if ((item.category || "Food") !== shopCategory) return;
      if (item.kind === "recipe") {
        const needed = visibleRecipes().some((recipe) => recipe.item === (item.itemId || item.id));
        if (!needed) return;
      }
      const row = document.createElement("div");
      row.className = "hub-card";
      row.innerHTML = `<strong>${item.name}</strong><span>${item.hint} · ${item.price} Data</span>`;
      const owned = (item.kind === "decor" && vault.decor.includes(item.id))
        || (item.effect === "shade" && vault.farm.shade)
        || (item.effect === "forage" && vault.farm.forage);
      const buyBtn = button(owned ? "Owned" : "Buy", () => buy(item.id), owned ? "" : "primary");
      buyBtn.disabled = owned || vault.data < item.price;
      row.appendChild(buyBtn);
      body.appendChild(row);
    });
  }

  function renderQuests(body, active) {
    (expansion().quests || []).forEach((quest) => {
      const progress = vault.quests[quest.id] || { step: 0, cleared: false, clears: 0 };
      const unlocked = questUnlocked(quest);
      const card = document.createElement("article");
      card.className = `quest-card theme-${quest.theme || "reed"}`;
      const banner = document.createElement("div");
      banner.className = "quest-banner";
      banner.innerHTML = `<strong>${quest.name}</strong><span>${unlocked ? quest.hint : "Clear the previous area first."}</span>`;
      card.appendChild(banner);
      const ladder = document.createElement("div");
      ladder.className = "quest-ladder";
      (quest.ladder || []).concat([quest.boss]).forEach((id, index) => {
        const step = document.createElement("div");
        step.className = "quest-step" + (progress.cleared || index < progress.step ? " done" : index === progress.step ? " current" : "");
        step.appendChild(portrait(id, "quest-sprite"));
        const label = document.createElement("span");
        label.textContent = index === quest.ladder.length ? `Boss · ${creatureName(id)}` : creatureName(id);
        step.appendChild(label);
        ladder.appendChild(step);
      });
      card.appendChild(ladder);
      const meta = document.createElement("p");
      meta.className = "status";
      meta.textContent = progress.cleared
        ? `Cleared ${progress.clears || 1} time${(progress.clears || 1) === 1 ? "" : "s"}. Repeat reward ${quest.repeatReward} Data.`
        : `First clear ${quest.firstReward} Data. Needs a ${stageLabel(quest.minStage)} partner.`;
      card.appendChild(meta);
      const nextId = progress.step < quest.ladder.length ? quest.ladder[progress.step] : quest.boss;
      const go = button(progress.cleared ? "Challenge again" : "Challenge", () => {
        if (!unlocked) return note("Clear the previous area first.");
        if (!active || !active.hatched || active.dead) return note("Need a living partner.");
        if (stageOrder(active.stage) < stageOrder(quest.minStage || "rookie")) return note(`Needs a ${stageLabel(quest.minStage)} partner.`);
        if (progress.cleared) {
          progress.step = 0;
          vault.quests[quest.id] = progress;
          saveVault();
        }
        game().startChallenge(nextId, { kind: "quest", id: quest.id });
      }, "primary");
      go.disabled = !unlocked;
      card.appendChild(go);
      body.appendChild(card);
    });
  }

  function renderCups(body, active) {
    const records = document.createElement("p");
    records.className = "status";
    records.textContent = vault.trophies.length ? `Trophies: ${vault.trophies.join(", ")}.` : "No trophies yet.";
    body.appendChild(records);
    (expansion().cups || []).forEach((cup) => {
      const progress = vault.cups[cup.id] || { step: 0, active: false, wins: 0, day: "", entries: 0 };
      const card = document.createElement("article");
      card.className = "hub-card cup-card";
      card.innerHTML = `<strong>${cup.name}</strong><span>${cup.hint} ${stageLabel(cup.stage)} only. Entry ${cup.entryFee} Data.</span>`;
      const bracket = document.createElement("div");
      bracket.className = "cup-bracket";
      (cup.rounds || []).forEach((id, index) => {
        const bout = document.createElement("div");
        bout.className = "cup-bout" + (progress.active && index === progress.step ? " current" : progress.wins && !progress.active ? " done" : "");
        bout.appendChild(portrait(id, "quest-sprite"));
        const label = document.createElement("span");
        label.textContent = `Round ${index + 1}`;
        bout.appendChild(label);
        bracket.appendChild(bout);
      });
      card.appendChild(bracket);
      const record = document.createElement("p");
      record.className = "status";
      record.textContent = `Wins ${progress.wins || 0}. First prize ${cup.firstPrize} Data, later wins ${cup.repeatPrize} Data.`;
      card.appendChild(record);
      if (progress.active) {
        card.appendChild(button("Next bout", () => game().startChallenge(cup.rounds[progress.step], { kind: "cup", id: cup.id }), "primary"));
      } else {
        const day = todayKey();
        const entries = progress.day === day ? (progress.entries || 0) : 0;
        const wrongStage = !active || active.stage !== cup.stage;
        const capped = entries >= (cup.dailyLimit || 2);
        const enter = button(capped ? "Come back tomorrow" : wrongStage ? `${stageLabel(cup.stage)} only` : "Enter", () => {
          if (!active || !active.hatched || active.dead) return note("Need a living partner.");
          if (active.stage !== cup.stage) return note(`This cup is for ${stageLabel(cup.stage)} partners.`);
          if (capped) return note("That cup is closed for today.");
          if (!spendData(cup.entryFee)) return note("Not enough Data.");
          vault.cups[cup.id] = { step: 0, active: true, won: progress.won, wins: progress.wins || 0, day, entries: entries + 1 };
          saveVault();
          game().startChallenge(cup.rounds[0], { kind: "cup", id: cup.id });
        }, "primary");
        enter.disabled = wrongStage || capped || vault.data < cup.entryFee;
        card.appendChild(enter);
      }
      body.appendChild(card);
    });
  }

  function renderEvolve(body, active) {
    const recipes = visibleRecipes();
    if (!recipes.length) {
      const empty = document.createElement("p");
      empty.className = "status";
      empty.textContent = "No alternate evolutions are available for the current roster.";
      body.appendChild(empty);
    }
    recipes.forEach((recipe) => {
      const reason = recipeBlockReason(recipe, active, vault.pets);
      const row = document.createElement("div");
      row.className = "hub-card evolve-card";
      row.appendChild(portrait(recipe.to, "hub-sprite"));
      const copy = document.createElement("div");
      const kind = recipe.type === "jogress" ? "Jogress joins two named partners." : recipe.type === "fusion" ? "Fusion combines stored partners." : recipe.hint;
      copy.innerHTML = `<strong>${recipe.name}</strong><span>${reason || kind}</span>`;
      row.appendChild(copy);
      const use = button(reason ? "Locked" : "Use", () => useRecipe(recipe.id), reason ? "" : "primary");
      use.disabled = Boolean(reason);
      row.appendChild(use);
      body.appendChild(row);
    });
    if (data().FIXTURES) {
      body.appendChild(button("Grant test items", () => {
        addItem("armor-digimental", 1);
        addItem("x-antibody", 1);
        addItem("spirit-ember", 1);
        note("Test items granted.");
        renderHub("evolve");
      }));
    }
    if (active && (active.formId || active.formHold)) body.appendChild(button("Release temporary form", revertForm, "primary"));
    const line = vault.lineage || {};
    const trait = traitInfo(line.trait);
    const lineage = document.createElement("div");
    lineage.className = "hub-card";
    const history = (line.history || []).map((entry) => `${entry.name}${entry.trait ? ` (${entry.trait})` : ""}`).join(" · ");
    lineage.innerHTML = `<strong>Generation ${line.generation || 1}</strong><span>${line.parentName ? `Inherited from ${line.parentName}. ` : ""}${trait ? `${trait.name}: ${trait.hint}` : "No inherited trait yet."}</span><span>${history || "No earlier lives recorded."}</span>`;
    body.appendChild(lineage);
  }

  function bossList() { return expansion().raids || []; }
  function currentBoss() {
    return bossList().find((boss) => boss.id === selectedBoss) || bossList()[0] || {};
  }

  function renderRaid(body, active) {
    if (onlineRaidState && onlineRaidState.status) {
      renderRaidBattle(body, onlineRaidState, true);
      return;
    }
    if (raidLocal && !raidLocal.over) {
      renderRaidBattle(body, raidLocal, false);
      return;
    }
    const intro = document.createElement("p");
    intro.className = "status";
    intro.textContent = "Pick a boss. A partner group shares the fight and earns more Data together.";
    body.appendChild(intro);
    bossList().forEach((boss) => {
      const card = document.createElement("article");
      card.className = "hub-card hub-pet";
      card.appendChild(portrait(boss.visualSpecies));
      const copy = document.createElement("div");
      copy.innerHTML = `<strong>${boss.name}</strong><span>${boss.hint} Needs a ${stageLabel(boss.minStage)} partner.</span>`;
      card.appendChild(copy);
      const pick = button(selectedBoss === boss.id ? "Selected" : "Choose", () => {
        selectedBoss = boss.id;
        renderHub("raid");
      }, selectedBoss === boss.id ? "primary" : "");
      card.appendChild(pick);
      body.appendChild(card);
    });
    const boss = currentBoss();
    const ready = active && active.hatched && !active.dead && stageOrder(active.stage) >= stageOrder(boss.minStage || "rookie");
    const solo = button("Solo raid", startSoloRaid, "primary");
    solo.disabled = !ready;
    body.appendChild(solo);
    const host = button("Host online raid", () => onlineRaid("raid_create"), "primary");
    host.disabled = !ready;
    body.appendChild(host);
    const joinRow = document.createElement("div");
    joinRow.className = "hub-card";
    const input = document.createElement("input");
    input.id = "raid-code";
    input.maxLength = 6;
    input.placeholder = "Raid code";
    joinRow.appendChild(input);
    joinRow.appendChild(button("Join online raid", () => {
      const id = (input.value || "").trim().toUpperCase();
      if (id) onlineRaid("raid_join", id);
    }, "primary"));
    const saved = localStorage.getItem(RAID_KEY);
    if (saved) joinRow.appendChild(button("Rejoin last raid", () => onlineRaid("raid_join", saved)));
    body.appendChild(joinRow);
  }

  function meter(label, value, max) {
    const wrap = document.createElement("div");
    wrap.className = "raid-meter";
    const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
    wrap.innerHTML = `<span>${label} ${value}/${max}</span><i style="--fill:${pct}%"></i>`;
    return wrap;
  }

  function renderRaidBattle(body, state, online) {
    const arena = document.createElement("div");
    arena.className = "raid-battle";
    const boss = document.createElement("div");
    boss.className = "sprite raid-sprite";
    boss.dataset.fit = "ground";
    arena.appendChild(boss);
    body.appendChild(arena);
    mountHubSprite(boss, state.visualSpecies || currentBoss().visualSpecies || "zudomon");
    const title = document.createElement("p");
    title.className = "status";
    title.textContent = online
      ? `${state.bossName || "Raid"} · ${state.phase || "Opening"} · Room ${state.raidId}`
      : `${state.bossName || currentBoss().name} · ${state.phase || "Opening"}`;
    body.appendChild(title);
    if (state.telegraph) {
      const warn = document.createElement("p");
      warn.className = "raid-telegraph";
      warn.textContent = state.telegraph;
      body.appendChild(warn);
    }
    body.appendChild(meter("Boss", state.bossHp != null ? state.bossHp : state.hp, state.bossMax != null ? state.bossMax : state.max));
    const mates = document.createElement("div");
    mates.className = "raid-party";
    (state.teammates || [{ creatureId: (game().getState() || {}).creatureId, name: "You", hp: state.playerHp, maxHp: state.playerMax || 84, connected: true, you: true }]).forEach((mate) => {
      const card = document.createElement("div");
      card.className = "raid-mate" + (mate.connected === false ? " away" : "");
      card.appendChild(portrait(mate.creatureId, "quest-sprite"));
      const label = document.createElement("span");
      label.textContent = `${mate.you ? "You" : mate.name} ${mate.hp}/${mate.maxHp}${mate.connected === false ? " · away" : ""}`;
      card.appendChild(label);
      mates.appendChild(card);
    });
    body.appendChild(mates);
    if (state.log) {
      const log = document.createElement("p");
      log.className = "status";
      log.textContent = state.log;
      body.appendChild(log);
    }
    if (online && state.status === "open") {
      body.appendChild(button("Attack", () => window.VPET_ONLINE.send({ type: "raid_move", raidId: state.raidId, action: "attack" }), "primary"));
      body.appendChild(button("Guard", () => window.VPET_ONLINE.send({ type: "raid_move", raidId: state.raidId, action: "guard" })));
      body.appendChild(button("Leave raid", () => window.VPET_ONLINE.send({ type: "raid_leave", raidId: state.raidId })));
    } else if (!online && !state.over) {
      body.appendChild(button("Attack", () => soloAct("attack"), "primary"));
      body.appendChild(button("Guard", () => soloAct("guard")));
    }
    if (online && state.status === "won") body.appendChild(button("Claim reward", () => window.VPET_ONLINE.send({ type: "raid_claim", raidId: state.raidId }), "primary"));
    if ((online && state.status !== "open") || (!online && state.over)) {
      body.appendChild(button("Back to bosses", () => {
        onlineRaidState = null;
        raidLocal = null;
        renderHub("raid");
      }));
    }
  }

  function phaseForLocal(boss, hp, max) {
    const ratio = hp / Math.max(1, max);
    let current = (boss.phases || [])[0] || { name: "Opening", telegraph: "" };
    (boss.phases || []).forEach((phase) => {
      if (ratio <= Number(phase.at)) current = phase;
    });
    return current;
  }

  function startSoloRaid() {
    const active = game().getState();
    const boss = currentBoss();
    if (!active || !active.hatched || active.dead) return note("Need a living partner.");
    if (stageOrder(active.stage) < stageOrder(boss.minStage || "rookie")) return note(`Needs a ${stageLabel(boss.minStage)} partner.`);
    raidLocal = {
      bossId: boss.id,
      bossName: boss.name,
      visualSpecies: boss.visualSpecies,
      hp: boss.soloHp || 120,
      max: boss.soloHp || 120,
      bossHp: boss.soloHp || 120,
      bossMax: boss.soloHp || 120,
      playerHp: boss.soloPlayerHp || 84,
      playerMax: boss.soloPlayerHp || 84,
      phase: "Opening",
      telegraph: "",
      turns: 0,
      over: false,
      log: `${boss.name} blocks the way.`,
    };
    onlineRaidState = null;
    renderHub("raid");
  }

  function soloAct(action) {
    if (!raidLocal || raidLocal.over) return;
    const active = game().getState();
    const boss = bossList().find((entry) => entry.id === raidLocal.bossId) || currentBoss();
    if (action === "attack") {
      const power = ((data().CREATURES[active.creatureId] || {}).power || 12) + powerBonus(active);
      const dmg = 6 + Math.floor(power / 6);
      raidLocal.hp = Math.max(0, raidLocal.hp - dmg);
      raidLocal.bossHp = raidLocal.hp;
      raidLocal.log = `You hit for ${dmg}.`;
    } else raidLocal.log = "You guarded.";
    raidLocal.turns += 1;
    if (raidLocal.hp <= 0) {
      raidLocal.over = true;
      const day = todayKey();
      if (vault.soloRaids.day !== day) vault.soloRaids = { day, count: 0 };
      const limit = (expansion().raid && expansion().raid.soloDailyLimit) || 3;
      if (vault.soloRaids.count < limit) {
        vault.soloRaids.count += 1;
        addData(boss.soloReward || 12);
        note("Solo raid cleared.");
      } else note("Today's solo raid rewards are already claimed.");
      saveVault();
    } else {
      const heavy = Boolean(raidLocal.telegraph);
      const hit = heavy ? (action === "guard" ? 2 : 10) : (action === "guard" ? 1 : 4);
      raidLocal.playerHp = Math.max(0, raidLocal.playerHp - hit);
      const phase = phaseForLocal(boss, raidLocal.hp, raidLocal.max);
      raidLocal.phase = phase.name;
      if (heavy) raidLocal.telegraph = "";
      else if (raidLocal.turns % 3 === 0) raidLocal.telegraph = phase.telegraph || "";
      if (raidLocal.playerHp <= 0) {
        raidLocal.over = true;
        note("You fell back.");
      }
    }
    renderHub("raid");
  }

  async function onlineRaid(type, raidId) {
    const net = window.VPET_ONLINE;
    if (!net) return note("Online code did not load.");
    if (!net.state.ready) await net.detect();
    if (!net.isOnline()) return note("Online play is offline. Solo raid still works.");
    const active = game().getState();
    if (!active || !active.hatched || active.dead) return note("Need a living partner.");
    try {
      await net.ensureAccount();
      net.connect();
      const creature = data().CREATURES[active.formId || active.creatureId] || {};
      net.send({
        type,
        raidId,
        bossId: currentBoss().id,
        card: { creatureId: creature.id || active.creatureId, name: creature.name, stage: creature.stage || active.stage, power: creature.power || 12 },
      });
    } catch (err) {
      note(err.message);
    }
  }

  window.addEventListener("vpet-online", (event) => {
    const msg = event.detail || {};
    if (msg.type === "raid_state") {
      onlineRaidState = msg;
      if (msg.raidId) localStorage.setItem(RAID_KEY, msg.raidId);
      const title = document.getElementById("hub-title");
      if (title && title.textContent === "Raid") renderHub("raid");
    }
    if (msg.type === "raid_reward") {
      const day = todayKey();
      if (vault.onlineRaids.day !== day) vault.onlineRaids = { day, count: 0 };
      const limit = (expansion().raid && expansion().raid.onlineDailyLimit) || 4;
      if (msg.already) note("Reward already claimed.");
      else if (!vault.claimedRaids[msg.raidId] && vault.onlineRaids.count < limit) {
        vault.claimedRaids[msg.raidId] = true;
        vault.onlineRaids.count += 1;
        addData(msg.data || 0);
        note(`Raid reward: ${msg.data} Data.`);
      } else if (vault.onlineRaids.count >= limit) note("Today's online raid rewards are already claimed.");
      saveVault();
    }
    if (msg.type === "raid_error") note(msg.error || "Raid failed.");
  });

  document.addEventListener("DOMContentLoaded", paintDecor);
})();
