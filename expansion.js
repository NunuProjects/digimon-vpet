(function () {
  "use strict";

  const VAULT_KEY = "digimon-vpet-vault-v1";
  const RAID_KEY = "digimon-vpet-raid-id";
  const TYPES = ["jogress", "fusion", "armor", "modeChange", "burstMode", "xAntibody", "warp", "slide", "spirit"];
  const hubSprites = [];

  function data() {
    return window.VPET_DATA || {};
  }

  function expansion() {
    return data().EXPANSION || { shop: [], quests: [], cups: [], farm: {}, rewards: {}, lineage: {}, raid: {} };
  }

  function freshVault() {
    return {
      version: 1,
      data: 0,
      pets: [],
      farm: { level: 0, effortToday: {}, day: "", ticks: 0, carryMs: 0 },
      items: {},
      decor: [],
      quests: {},
      cups: {},
      claimedRaids: {},
      soloRaids: { day: "", count: 0 },
      lineage: { generation: 1, parentName: "", bonusPower: 0, bonusHeart: 0, history: [] },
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
    next.pets = Array.isArray(next.pets)
      ? next.pets.filter((pet) => {
        if (!pet || !pet.petUid || !pet.creatureId || seen.has(pet.petUid)) return false;
        seen.add(pet.petUid);
        return true;
      })
      : [];
    next.farm = next.farm && typeof next.farm === "object" ? next.farm : freshVault().farm;
    next.farm.level = Math.max(0, Math.min(3, Number(next.farm.level) || 0));
    next.farm.effortToday = next.farm.effortToday && typeof next.farm.effortToday === "object" ? next.farm.effortToday : {};
    next.farm.carryMs = Math.max(0, Number(next.farm.carryMs) || 0);
    next.farm.ticks = Math.max(0, Number(next.farm.ticks) || 0);
    next.items = next.items && typeof next.items === "object" ? next.items : {};
    next.decor = Array.isArray(next.decor) ? next.decor : [];
    next.quests = next.quests && typeof next.quests === "object" ? next.quests : {};
    next.cups = next.cups && typeof next.cups === "object" ? next.cups : {};
    next.claimedRaids = next.claimedRaids && typeof next.claimedRaids === "object" ? next.claimedRaids : {};
    next.soloRaids = next.soloRaids && typeof next.soloRaids === "object" ? next.soloRaids : { day: "", count: 0 };
    next.lineage = { ...freshVault().lineage, ...(next.lineage || {}) };
    next.lineage.generation = Math.max(1, Number(next.lineage.generation) || 1);
    next.lineage.bonusPower = Math.max(0, Math.min((expansion().lineage && expansion().lineage.powerBonusCap) || 4, Number(next.lineage.bonusPower) || 0));
    next.lineage.bonusHeart = Math.max(0, Math.min((expansion().lineage && expansion().lineage.strengthHeartBonusCap) || 1, Number(next.lineage.bonusHeart) || 0));
    next.lineage.history = Array.isArray(next.lineage.history) ? next.lineage.history.slice(-8) : [];
    return next;
  }

  let vault = loadVault();

  function saveVault() {
    localStorage.setItem(VAULT_KEY, JSON.stringify(vault));
  }

  function uid() {
    return `pet-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function todayKey() {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  }

  function speciesReady(id) {
    return Boolean(data().CREATURES && data().CREATURES[id]);
  }

  function recipeVisible(recipe) {
    if (!recipe || !TYPES.includes(recipe.type) || !recipe.to) return false;
    return speciesReady(recipe.to);
  }

  function visibleRecipes() {
    return ((data().EVOLUTIONS && data().EVOLUTIONS.recipes) || []).filter(recipeVisible);
  }

  function itemCount(id) {
    return Math.max(0, Number(vault.items[id]) || 0);
  }

  function addItem(id, n) {
    vault.items[id] = itemCount(id) + (n || 1);
    saveVault();
  }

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
    pet.storedAt = Date.now();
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

  function storageFull() {
    return vault.pets.length >= (expansion().storageSlots || 8);
  }

  function findStored(petUid) {
    return vault.pets.find((pet) => pet.petUid === petUid) || null;
  }

  function removeStored(petUid) {
    const index = vault.pets.findIndex((pet) => pet.petUid === petUid);
    if (index < 0) return null;
    return vault.pets.splice(index, 1)[0];
  }

  function farmCap() {
    const base = (expansion().farm && expansion().farm.dailyEffortCap) || 12;
    return base + vault.farm.level * 4;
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
    if (!vault.pets.length) {
      if (ticks) saveVault();
      return;
    }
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

  function recordDeath(pet, creatureName) {
    const caps = expansion().lineage || {};
    const power = Math.min(caps.powerBonusCap || 4, (vault.lineage.bonusPower || 0) + 1);
    const heart = Math.min(caps.strengthHeartBonusCap || 1, Math.max(vault.lineage.bonusHeart || 0, (pet.battlesWon || 0) >= 3 ? 1 : 0));
    vault.pendingInherit = {
      generation: (vault.lineage.generation || 1) + 1,
      parentName: creatureName || "Partner",
      bonusPower: power,
      bonusHeart: heart,
    };
    vault.lineage.history = (vault.lineage.history || []).concat([{ name: creatureName || "Partner", generation: vault.lineage.generation || 1 }]).slice(-8);
    saveVault();
  }

  function applyInherit(pet) {
    const pending = vault.pendingInherit;
    if (!pending) {
      ensurePetUid(pet);
      pet.generation = pet.generation || vault.lineage.generation || 1;
      return pet;
    }
    pet.inheritPower = pending.bonusPower || 0;
    pet.generation = pending.generation || 2;
    if (pending.bonusHeart) pet.strengthHearts = Math.min(4, (pet.strengthHearts || 3) + pending.bonusHeart);
    vault.lineage = {
      generation: pending.generation,
      parentName: pending.parentName,
      bonusPower: pending.bonusPower,
      bonusHeart: pending.bonusHeart,
      history: vault.lineage.history || [],
    };
    vault.pendingInherit = null;
    ensurePetUid(pet);
    saveVault();
    return pet;
  }

  function powerBonus(pet) {
    let bonus = Math.max(0, Number(pet && pet.inheritPower) || 0);
    if (pet && pet.formPower) bonus += Math.max(0, Number(pet.formPower) || 0);
    return bonus;
  }

  function stageOrder(stage) {
    const order = { baby: 1, rookie: 2, champion: 3, ultimate: 4 };
    return order[stage] || 0;
  }

  function recipeBlockReason(recipe, active, stored) {
    if (!recipeVisible(recipe)) return "That form is not available yet.";
    if (!active || !active.hatched || active.dead) return "Need a living partner.";
    if (recipe.type === "jogress") {
      const need = recipe.partners || [];
      if (need.length !== 2 || !need.includes(active.creatureId)) return "Jogress needs one named partner active and the other stored.";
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
    addData,
    spendData,
    ensurePetUid,
    snapshotPet,
    storageFull,
    findStored,
    removeStored,
    tickFarm,
    recordDeath,
    applyInherit,
    powerBonus,
    visibleRecipes,
    recipeVisible,
    recipeBlockReason,
    itemCount,
    addItem,
    takeItem,
    farmCap,
    expansion,
    onBattleEnd,
    afterChallenge,
    renderHub,
  };

  let pendingScreen = "";
  let raidLocal = null;
  let onlineRaidState = null;

  function game() {
    return window.VPET_GAME;
  }

  function note(text) {
    if (game()) game().feedback(text);
  }

  function onBattleEnd(won, session) {
    const challenge = session && session.challenge;
    pendingScreen = "";
    if (!challenge) return;
    if (challenge.kind === "quest") {
      const quest = (expansion().quests || []).find((entry) => entry.id === challenge.id);
      const progress = vault.quests[challenge.id] || { step: 0, cleared: false };
      if (!won) {
        pendingScreen = "quests";
        saveVault();
        return;
      }
      progress.step = (progress.step || 0) + 1;
      const total = (quest.ladder || []).length + 1;
      if (progress.step >= total) {
        progress.cleared = true;
        addData(quest.rewardData || 18);
        if (quest.rewardItem) addItem(quest.rewardItem, 1);
        note(`${quest.name} cleared.`);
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
        progress.active = false;
        progress.won = true;
        addData(cup.prizeData || 24);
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

  function applyForm(recipe, permanent) {
    const active = game().getState();
    if (permanent) {
      active.creatureId = recipe.to;
      active.stage = data().CREATURES[recipe.to].stage;
      active.formId = "";
      active.formUntil = 0;
      active.formPower = 0;
      active.formBase = "";
    } else {
      active.formBase = active.formBase || active.creatureId;
      active.formId = recipe.to;
      active.formUntil = Date.now() + (recipe.durationMs || 120000);
      active.formPower = recipe.powerBonus || 0;
    }
    game().replaceActive(active);
  }

  function useRecipe(recipeId) {
    const recipe = visibleRecipes().find((entry) => entry.id === recipeId);
    const active = game().getState();
    const stored = vault.pets;
    const reason = recipeBlockReason(recipe, active, stored);
    if (reason) return note(reason);
    if (recipe.item) {
      if (!takeItem(recipe.item)) {
        const bag = active.inventory || [];
        const at = bag.indexOf(recipe.item);
        if (at < 0) return note("Missing the required item.");
        bag.splice(at, 1);
      }
    }
    if (recipe.type === "jogress") {
      const partnerId = (recipe.partners || []).find((id) => id !== active.creatureId);
      const partner = stored.find((pet) => pet.creatureId === partnerId);
      if (!partner) return note("Store the other Jogress partner first.");
      removeStored(partner.petUid);
      saveVault();
      applyForm(recipe, recipe.permanent !== false);
      note("Jogress complete. The two partners are now one form.");
      return;
    }
    if (recipe.type === "fusion") {
      if (storageFull()) return note("Storage needs a free slot for the fused form.");
      const need = Number(recipe.materials) || 3;
      const ready = stored.filter((pet) => stageOrder(pet.stage) >= stageOrder(recipe.minStage || "rookie")).slice(0, need);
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
        effort: 0,
        battlesWon: 0,
        battlesLost: 0,
        generation: active.generation || 1,
      });
      vault.pets.push(born);
      saveVault();
      note("Fusion complete. The new form is waiting in storage. Your active partner stayed.");
      game().save();
      renderHub("evolve");
      return;
    }
    applyForm(recipe, recipe.permanent !== false);
    note(`${recipe.name} succeeded.`);
    renderHub("evolve");
  }

  function revertForm() {
    const active = game().getState();
    if (!active.formId) return note("No temporary form is active.");
    active.formId = "";
    active.formUntil = 0;
    active.formPower = 0;
    game().replaceActive(active);
    note("The temporary form ended.");
    renderHub("evolve");
  }

  function buy(itemId) {
    const item = (expansion().shop || []).find((entry) => entry.id === itemId);
    if (!item) return;
    const active = game().getState();
    if ((item.kind === "food" || item.kind === "training") && (!active || !active.hatched || active.dead)) {
      return note("Need an active partner for that item.");
    }
    if (item.kind === "decor" && vault.decor.includes(item.id)) return note("That decoration is already placed.");
    if (item.kind === "farm" && vault.farm.level >= 3) return note("The farm is already fully upgraded.");
    if (!spendData(item.price)) return note("Not enough Data.");
    if (item.effect === "hunger") active.hunger = Math.min(4, (active.hunger || 0) + 1);
    if (item.effect === "happiness") active.happiness = Math.min(4, (active.happiness || 0) + 1);
    if (item.effect === "effort") active.effort = (active.effort || 0) + 4;
    if (item.effect === "farmCap") vault.farm.level = Math.min(3, vault.farm.level + 1);
    if (item.effect === "decor") vault.decor.push(item.id);
    if (item.effect === "recipeItem") addItem(item.itemId || item.id, 1);
    if (item.kind === "food" || item.kind === "training") game().replaceActive(active);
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

  function button(label, action) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "secondary-btn hub-btn";
    btn.textContent = label;
    btn.addEventListener("click", action);
    return btn;
  }

  function card(title, detail) {
    const row = document.createElement("div");
    row.className = "hub-card";
    const strong = document.createElement("strong");
    strong.textContent = title;
    const span = document.createElement("span");
    span.textContent = detail;
    row.appendChild(strong);
    row.appendChild(span);
    return row;
  }

  function petCard(pet, actionLabel, action) {
    const creature = data().CREATURES[pet.creatureId] || { name: pet.creatureId, stage: pet.stage };
    const row = document.createElement("div");
    row.className = "hub-card hub-pet";
    const sprite = document.createElement("div");
    sprite.className = "sprite hub-sprite";
    sprite.dataset.fit = "ground";
    const copy = document.createElement("div");
    copy.innerHTML = `<strong>${creature.name}</strong><span>${pet.stage} · effort ${Math.floor(pet.effort || 0)} · safe</span>`;
    row.appendChild(sprite);
    row.appendChild(copy);
    row.appendChild(button(actionLabel, action));
    mountHubSprite(sprite, pet.creatureId);
    return row;
  }

  function renderHub(screen) {
    const title = document.getElementById("hub-title");
    const body = document.getElementById("hub-body");
    if (!title || !body) return;
    clearHubSprites();
    const active = game() ? game().getState() : null;
    const labels = { storage: "Storage", farm: "Farm", quests: "Quests", colosseum: "Colosseum", raid: "Raid", shop: "Shop", evolve: "Evolve" };
    title.textContent = labels[screen] || screen;
    body.innerHTML = "";
    const wallet = document.createElement("p");
    wallet.className = "progress-pill";
    wallet.textContent = `${vault.data} Data`;
    body.appendChild(wallet);
    paintDecor();

    if (screen === "storage" || screen === "farm") {
      const intro = document.createElement("p");
      intro.className = "status";
      intro.textContent = screen === "farm"
        ? `Stored partners rest here, gain up to ${farmCap()} effort a day, and never fall sick or die.`
        : `Keep up to ${expansion().storageSlots || 8} partners. Stored partners stay safe until you bring them back.`;
      body.appendChild(intro);
      if (screen === "farm") {
        const pasture = document.createElement("div");
        pasture.className = "farm-pasture";
        pasture.id = "farm-pasture";
        vault.pets.forEach((pet) => {
          const slot = document.createElement("div");
          slot.className = "farm-slot";
          const sprite = document.createElement("div");
          sprite.className = "sprite farm-sprite";
          sprite.dataset.fit = "ground";
          const name = document.createElement("span");
          name.textContent = (data().CREATURES[pet.creatureId] || {}).name || pet.creatureId;
          slot.appendChild(sprite);
          slot.appendChild(name);
          pasture.appendChild(slot);
          mountHubSprite(sprite, pet.creatureId);
        });
        if (!vault.pets.length) {
          const empty = document.createElement("p");
          empty.className = "status";
          empty.textContent = "The farm is empty. Store a partner to let them rest here.";
          pasture.appendChild(empty);
        }
        body.appendChild(pasture);
      }
      if (active && active.hatched && !active.dead) {
        body.appendChild(button("Store active partner", () => {
          const problem = game().storeActive();
          if (problem) note(problem);
        }));
      }
      vault.pets.forEach((pet) => {
        body.appendChild(petCard(pet, "Make active", () => {
          const problem = game().activateStored(pet.petUid);
          if (problem) note(problem);
        }));
      });
    }

    if (screen === "shop") {
      (expansion().shop || []).forEach((item) => {
        if (item.kind === "recipe") {
          const needed = visibleRecipes().some((recipe) => recipe.item === (item.itemId || item.id));
          if (!needed) return;
        }
        const row = card(item.name, `${item.hint} · ${item.price} Data`);
        row.appendChild(button("Buy", () => buy(item.id)));
        body.appendChild(row);
      });
    }

    if (screen === "quests") {
      (expansion().quests || []).forEach((quest) => {
        const progress = vault.quests[quest.id] || { step: 0, cleared: false };
        const nextId = progress.step < quest.ladder.length ? quest.ladder[progress.step] : quest.boss;
        const nextName = ((data().CREATURES[nextId] || {}).name) || nextId;
        const row = card(quest.name, progress.cleared ? "Cleared." : `${quest.hint} Next: ${nextName}.`);
        if (!progress.cleared) {
          row.appendChild(button("Challenge", () => {
            if (!active || !active.hatched || active.dead) return note("Need a living partner.");
            if (stageOrder(active.stage) < stageOrder(quest.minStage || "rookie")) return note(`Needs a ${quest.minStage} partner.`);
            game().startChallenge(nextId, { kind: "quest", id: quest.id });
          }));
        }
        body.appendChild(row);
      });
    }

    if (screen === "colosseum") {
      (expansion().cups || []).forEach((cup) => {
        const progress = vault.cups[cup.id] || { step: 0, active: false };
        const row = card(cup.name, progress.won ? `${cup.hint} Won.` : cup.hint);
        if (progress.active) {
          row.appendChild(button("Next bout", () => game().startChallenge(cup.rounds[progress.step], { kind: "cup", id: cup.id })));
        } else {
          row.appendChild(button(progress.won ? "Enter again" : "Enter", () => {
            if (!active || !active.hatched || active.dead) return note("Need a living partner.");
            if (active.stage !== cup.stage) return note(`This cup is for ${cup.stage} partners.`);
            if (!spendData(cup.entryFee)) return note("Not enough Data.");
            vault.cups[cup.id] = { step: 0, active: true, won: false };
            saveVault();
            game().startChallenge(cup.rounds[0], { kind: "cup", id: cup.id });
          }));
        }
        body.appendChild(row);
      });
    }

    if (screen === "evolve") {
      const recipes = visibleRecipes();
      if (!recipes.length) {
        const empty = document.createElement("p");
        empty.className = "status";
        empty.textContent = "No alternate evolutions are available for the current roster.";
        body.appendChild(empty);
      }
      recipes.forEach((recipe) => {
        const reason = recipeBlockReason(recipe, active, vault.pets);
        const row = card(recipe.name, reason || recipe.hint || recipe.type);
        const use = button(reason ? "Locked" : "Use", () => useRecipe(recipe.id));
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
      if (active && active.formId) body.appendChild(button("Release temporary form", revertForm));
      const line = vault.lineage || {};
      const lineage = document.createElement("p");
      lineage.className = "status";
      const history = (line.history || []).map((entry) => entry.name).join(", ");
      lineage.textContent = `Generation ${line.generation || 1}${line.parentName ? ` · inherited from ${line.parentName}` : ""}${history ? ` · line: ${history}` : ""}.`;
      body.appendChild(lineage);
    }

    if (screen === "raid") renderRaid(body);
  }

  function meter(label, value, max) {
    const wrap = document.createElement("div");
    wrap.className = "raid-meter";
    const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));
    wrap.innerHTML = `<span>${label} ${value}/${max}</span><i style="--fill:${pct}%"></i>`;
    return wrap;
  }

  function renderRaid(body) {
    const raid = expansion().raid || {};
    const intro = document.createElement("p");
    intro.className = "status";
    intro.textContent = `${raid.name}: ${raid.hint}`;
    body.appendChild(intro);

    const arena = document.createElement("div");
    arena.className = "raid-arena";
    const boss = document.createElement("div");
    boss.className = "sprite raid-sprite";
    boss.dataset.fit = "ground";
    arena.appendChild(boss);
    body.appendChild(arena);
    mountHubSprite(boss, raid.visualSpecies || "zudomon");

    if (raidLocal && !raidLocal.online) {
      body.appendChild(meter("Boss", raidLocal.hp, raidLocal.max));
      body.appendChild(meter("You", raidLocal.playerHp, ((expansion().raid && expansion().raid.soloPlayerHp) || 80)));
      if (!raidLocal.over) body.appendChild(button("Strike", soloStrike));
    }

    if (onlineRaidState) {
      const line = document.createElement("p");
      line.className = "status";
      const away = onlineRaidState.disconnected ? ` ${onlineRaidState.disconnected} disconnected.` : "";
      line.textContent = `Raid ${onlineRaidState.raidId}. Players ${onlineRaidState.players}.${away}`;
      body.appendChild(line);
      body.appendChild(meter("Boss", onlineRaidState.bossHp, onlineRaidState.bossMax));
      body.appendChild(meter("You", onlineRaidState.yourHp, (raid.playerHp || 96)));
      if (onlineRaidState.status === "open") {
        body.appendChild(button("Strike", () => window.VPET_ONLINE.send({ type: "raid_move", raidId: onlineRaidState.raidId })));
        body.appendChild(button("Leave raid", () => window.VPET_ONLINE.send({ type: "raid_leave", raidId: onlineRaidState.raidId })));
      }
      if (onlineRaidState.status === "won") {
        body.appendChild(button("Claim reward", () => window.VPET_ONLINE.send({ type: "raid_claim", raidId: onlineRaidState.raidId })));
      }
      if (onlineRaidState.status === "lost") {
        const lost = document.createElement("p");
        lost.className = "status";
        lost.textContent = "The raid party fell back.";
        body.appendChild(lost);
      }
    }

    body.appendChild(button("Solo raid", startSoloRaid));
    body.appendChild(button("Host online raid", () => onlineRaid("raid_create")));
    const joinRow = document.createElement("div");
    joinRow.className = "hub-card";
    const input = document.createElement("input");
    input.id = "raid-code";
    input.maxLength = 6;
    input.placeholder = "Raid code";
    input.autocomplete = "off";
    joinRow.appendChild(input);
    joinRow.appendChild(button("Join online raid", () => {
      const id = (input.value || "").trim().toUpperCase();
      if (id) onlineRaid("raid_join", id);
    }));
    const saved = localStorage.getItem(RAID_KEY);
    if (saved) joinRow.appendChild(button("Rejoin last raid", () => onlineRaid("raid_join", saved)));
    body.appendChild(joinRow);
  }

  function startSoloRaid() {
    const active = game().getState();
    if (!active || !active.hatched || active.dead) return note("Need a living partner.");
    const raid = expansion().raid || {};
    if (stageOrder(active.stage) < stageOrder(raid.minStage || "rookie")) return note(`Needs a ${raid.minStage} partner.`);
    raidLocal = { hp: raid.soloHp || 110, max: raid.soloHp || 110, playerHp: raid.soloPlayerHp || 80, over: false, online: false };
    onlineRaidState = null;
    renderHub("raid");
  }

  function soloStrike() {
    if (!raidLocal || raidLocal.over) return;
    const active = game().getState();
    const power = ((data().CREATURES[active.creatureId] || {}).power || 12) + (window.VPET_EXPANSION.powerBonus(active) || 0);
    const dmg = 6 + Math.floor(power / 6);
    raidLocal.hp = Math.max(0, raidLocal.hp - dmg);
    if (raidLocal.hp <= 0) {
      raidLocal.over = true;
      const day = todayKey();
      if (vault.soloRaids.day !== day) vault.soloRaids = { day, count: 0 };
      const limit = (expansion().raid && expansion().raid.soloDailyLimit) || 3;
      if (vault.soloRaids.count < limit) {
        vault.soloRaids.count += 1;
        addData((expansion().rewards && expansion().rewards.soloRaidClear) || 16);
        note("Solo raid cleared.");
      } else note("Today's solo raid rewards are already claimed.");
      saveVault();
    } else {
      raidLocal.playerHp = Math.max(0, raidLocal.playerHp - ((expansion().raid && expansion().raid.soloRetaliation) || 4));
      if (raidLocal.playerHp <= 0) {
        raidLocal.over = true;
        note("The raid party fell back.");
      }
    }
    renderHub("raid");
  }

  async function onlineRaid(type, raidId) {
    const net = window.VPET_ONLINE;
    if (!net) return note("Online code did not load.");
    if (!net.state.ready) await net.detect();
    if (!net.isOnline()) return note("Online server is offline. Solo raid still works.");
    const active = game().getState();
    if (!active || !active.hatched || active.dead) return note("Need a living partner.");
    try {
      await net.ensureAccount();
      net.connect();
      const creature = data().CREATURES[active.formId || active.creatureId] || data().CREATURES[active.creatureId] || {};
      net.send({
        type,
        raidId,
        card: {
          creatureId: creature.id || active.creatureId,
          stage: creature.stage || active.stage,
          power: creature.power || 12,
        },
      });
    } catch (err) {
      note(err.message);
    }
  }

  window.addEventListener("vpet-online", (event) => {
    const msg = event.detail || {};
    if (msg.type === "raid_state") {
      onlineRaidState = msg;
      raidLocal = { online: true };
      if (msg.raidId) localStorage.setItem(RAID_KEY, msg.raidId);
      const title = document.getElementById("hub-title");
      if (title && title.textContent === "Raid") renderHub("raid");
    }
    if (msg.type === "raid_reward") {
      if (msg.already) note("Reward already claimed.");
      else if (!vault.claimedRaids[msg.raidId]) {
        vault.claimedRaids[msg.raidId] = true;
        addData(msg.data || 0);
        note(`Raid reward: ${msg.data} Data.`);
      }
      saveVault();
    }
    if (msg.type === "raid_error") note(msg.error || "Raid failed.");
  });

  document.addEventListener("DOMContentLoaded", paintDecor);
})();
