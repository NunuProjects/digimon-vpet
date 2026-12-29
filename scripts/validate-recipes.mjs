import { readFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const TYPES = new Set(["jogress", "fusion", "armor", "modeChange", "burstMode", "xAntibody", "warp", "slide", "spirit"]);
const fixtures = process.argv.includes("--fixtures");

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

const roster = readJson(join(root, "data/digimon.json")).digimon || [];
const species = new Map(roster.map((entry) => [entry.id, entry]));
const animations = readJson(join(root, "assets/animations/index.json")).species || {};
const pack = readJson(join(root, "data/evolutions.json"));
const recipes = [...(pack.recipes || [])];
const items = { ...(pack.items || {}) };

if (fixtures) {
  const fixture = readJson(join(root, "data/test-fixtures/evolutions.json"));
  (fixture.species || []).forEach((entry) => species.set(entry.id, entry));
  recipes.push(...(fixture.recipes || []));
}

const errors = [];
const warnings = [];
const seen = new Set();

for (const recipe of recipes) {
  const label = recipe.id || "(missing id)";
  if (!recipe.id) errors.push("A recipe is missing an id.");
  else if (seen.has(recipe.id)) errors.push(`Duplicate recipe id ${recipe.id}.`);
  else seen.add(recipe.id);
  if (!TYPES.has(recipe.type)) errors.push(`${label}: unknown type ${recipe.type}.`);
  if (!recipe.to) errors.push(`${label}: missing target species.`);
  if (recipe.type === "jogress" && (!Array.isArray(recipe.partners) || recipe.partners.length !== 2)) {
    errors.push(`${label}: Jogress needs exactly two partners.`);
  }
  if (recipe.type === "fusion" && !(Number(recipe.materials) >= 3)) {
    errors.push(`${label}: Fusion needs at least 3 materials.`);
  }
  if (["armor", "xAntibody", "spirit"].includes(recipe.type) && !recipe.item) {
    errors.push(`${label}: ${recipe.type} needs an item.`);
  }
  if (recipe.item && !items[recipe.item] && recipe.type !== "jogress") {
    const fixtureItem = fixtures && ["armor-digimental", "x-antibody", "spirit-ember"].includes(recipe.item);
    if (!fixtureItem && !items[recipe.item]) errors.push(`${label}: unknown item ${recipe.item}.`);
  }
  if (Array.isArray(recipe.from)) {
    recipe.from.forEach((id) => {
      if (!species.has(id)) errors.push(`${label}: unknown source species ${id}.`);
    });
  }
  if (Array.isArray(recipe.partners)) {
    recipe.partners.forEach((id) => {
      if (!species.has(id)) errors.push(`${label}: unknown partner ${id}.`);
    });
  }
  const target = species.get(recipe.to);
  if (!target) {
    warnings.push(`${label}: target ${recipe.to} is not in the roster, so players will not see this recipe.`);
  } else {
    const anim = target.animation || target.id;
    if (!animations[anim]) errors.push(`${label}: target ${recipe.to} has no animation entry for ${anim}.`);
  }
  if (recipe.permanent === false && recipe.durationMs != null && !(recipe.durationMs > 0)) {
    errors.push(`${label}: temporary forms need a positive durationMs.`);
  }
  if (recipe.type === "slide" && target && Array.isArray(recipe.from)) {
    recipe.from.forEach((id) => {
      const source = species.get(id);
      if (source && source.stage !== target.stage) errors.push(`${label}: slide forms should share a stage with ${id}.`);
    });
  }
}

const expansion = readJson(join(root, "data/expansion.json"));
for (const quest of expansion.quests || []) {
  [...(quest.ladder || []), quest.boss].forEach((id) => {
    if (!species.has(id) && !roster.some((entry) => entry.id === id)) errors.push(`Quest ${quest.id}: unknown opponent ${id}.`);
  });
}

if (!existsSync(join(root, "data/expansion.json"))) errors.push("data/expansion.json is missing.");

warnings.forEach((line) => console.warn("warning:", line));
if (errors.length) {
  errors.forEach((line) => console.error("error:", line));
  process.exit(1);
}
console.log(`Recipes checked: ${recipes.length}. Hidden missing targets: ${warnings.length}.`);
