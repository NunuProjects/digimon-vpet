const SAVE_KEY = "digimon-vpet-save-v1";

const BABIES = [
  { id: "botamon", name: "Botamon", color: "#2b2b2b" },
  { id: "punimon", name: "Punimon", color: "#f08aa8" },
  { id: "poyomon", name: "Poyomon", color: "#f4f0ea" },
  { id: "yuramon", name: "Yuramon", color: "#7dce6a" },
  { id: "nyokimon", name: "Nyokimon", color: "#f3d36a" },
  { id: "pabumon", name: "Pabumon", color: "#f0a0c8" },
  { id: "pichimon", name: "Pichimon", color: "#7ec8ff" },
  { id: "yukimibotamon", name: "YukimiBotamon", color: "#eef4ff" },
];

const els = {
  eggView: document.getElementById("egg-view"),
  petView: document.getElementById("pet-view"),
  hatchBtn: document.getElementById("hatch-btn"),
  feedBtn: document.getElementById("feed-btn"),
  trainBtn: document.getElementById("train-btn"),
  cleanBtn: document.getElementById("clean-btn"),
  restBtn: document.getElementById("rest-btn"),
  resetBtn: document.getElementById("reset-btn"),
  sprite: document.getElementById("sprite"),
  petName: document.getElementById("pet-name"),
  petStage: document.getElementById("pet-stage"),
  petStatus: document.getElementById("pet-status"),
  hunger: document.getElementById("stat-hunger"),
  strength: document.getElementById("stat-strength"),
  happy: document.getElementById("stat-happy"),
  care: document.getElementById("stat-care"),
  weight: document.getElementById("stat-weight"),
  age: document.getElementById("stat-age"),
};

let state = loadState();
let tickTimer = null;

function freshEgg() {
  return {
    hatched: false,
    baby: null,
    hunger: 2,
    strength: 0,
    happiness: 4,
    care: 0,
    weight: 5,
    ageHours: 0,
    mess: 0,
    lastTick: Date.now(),
    status: "A Digi-Egg is waiting.",
  };
}

function loadState() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return freshEgg();
    return { ...freshEgg(), ...JSON.parse(raw) };
  } catch {
    return freshEgg();
  }
}

function saveState() {
  localStorage.setItem(SAVE_KEY, JSON.stringify(state));
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function applyTime() {
  const now = Date.now();
  const elapsed = Math.max(0, now - (state.lastTick || now));
  const hours = elapsed / 3600000;
  if (state.hatched && hours > 0) {
    state.ageHours += hours;
    state.hunger = clamp(state.hunger + hours * 1.5, 0, 10);
    state.happiness = clamp(state.happiness - hours * 0.8, 0, 10);
    if (state.hunger >= 8) state.status = `${state.baby.name} is hungry.`;
    else if (state.mess > 0) state.status = `${state.baby.name} needs cleaning.`;
    else if (state.happiness <= 2) state.status = `${state.baby.name} looks lonely.`;
    else state.status = `${state.baby.name} is doing fine.`;
  }
  state.lastTick = now;
}

function hatch() {
  const baby = BABIES[Math.floor(Math.random() * BABIES.length)];
  state = {
    ...freshEgg(),
    hatched: true,
    baby,
    status: `${baby.name} hatched!`,
  };
  saveState();
  render();
}

function care(action) {
  if (!state.hatched) return;
  applyTime();
  if (action === "feed") {
    state.hunger = clamp(state.hunger - 3, 0, 10);
    state.weight += 1;
    state.mess += 1;
    state.status = `${state.baby.name} ate a meal.`;
  } else if (action === "train") {
    state.strength += 1;
    state.hunger = clamp(state.hunger + 1, 0, 10);
    state.happiness = clamp(state.happiness - 0.5, 0, 10);
    state.status = `${state.baby.name} trained hard.`;
  } else if (action === "clean") {
    state.mess = 0;
    state.care += 1;
    state.status = `${state.baby.name} is clean again.`;
  } else if (action === "rest") {
    state.happiness = clamp(state.happiness + 2, 0, 10);
    state.hunger = clamp(state.hunger + 0.5, 0, 10);
    state.status = `${state.baby.name} took a nap.`;
  }
  saveState();
  render();
}

function resetPet() {
  state = freshEgg();
  saveState();
  render();
}

function render() {
  applyTime();
  const hatched = Boolean(state.hatched && state.baby);
  els.eggView.classList.toggle("hidden", hatched);
  els.petView.classList.toggle("hidden", !hatched);
  els.feedBtn.disabled = !hatched;
  els.trainBtn.disabled = !hatched;
  els.cleanBtn.disabled = !hatched;
  els.restBtn.disabled = !hatched;

  if (!hatched) return;

  els.sprite.dataset.id = state.baby.id;
  els.petName.textContent = state.baby.name;
  els.petStage.textContent = "Baby I";
  els.petStatus.textContent = state.status;
  els.hunger.textContent = state.hunger.toFixed(1);
  els.strength.textContent = String(state.strength);
  els.happy.textContent = state.happiness.toFixed(1);
  els.care.textContent = String(state.care);
  els.weight.textContent = `${state.weight}g`;
  els.age.textContent = `${state.ageHours.toFixed(1)}h`;
}

els.hatchBtn.addEventListener("click", hatch);
els.feedBtn.addEventListener("click", () => care("feed"));
els.trainBtn.addEventListener("click", () => care("train"));
els.cleanBtn.addEventListener("click", () => care("clean"));
els.restBtn.addEventListener("click", () => care("rest"));
els.resetBtn.addEventListener("click", resetPet);

render();
tickTimer = setInterval(() => {
  applyTime();
  saveState();
  render();
}, 15000);
