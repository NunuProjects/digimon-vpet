# Digimon animations

1238 species, each with the same 47 animations. `index.json` lists every species and its folder.

The original 32 species use pre-rendered sheets. Every other species has one sprite image and a rig in `index.json`, and `runtime.js` draws its frames in the browser from the shared motions in `motions.json`. Both kinds use the same calls below.

## Using them from gameplay

Include the player once:

```html
<script src="assets/animations/player.js"></script>
```

Then create a sprite inside any sized element:

```js
const sprite = await DigimonAnimations.create(document.getElementById("pet"), "agumon");

await sprite.play("eat");          // plays once, then returns to the resting loop
sprite.setLoop("hungry");          // resting loop: idle, hungry, sad, sick, tired, dirty, sleep, battle_idle
sprite.setFacing("right");
await sprite.setSpecies("greymon");
sprite.onEvent = (event, animation) => {
  if (event === "hit") applyDamage();
};
sprite.destroy();
```

You can also mark up an element and the player attaches itself:

```html
<div data-digimon="agumon" data-animation="idle" data-facing="left" style="width:192px;height:168px"></div>
```

Changing those attributes updates the sprite.

## Other calls

- `DigimonAnimations.has(id)` checks whether a species has animations.
- `DigimonAnimations.list()` returns every species ID.
- `DigimonAnimations.manifest(id)` returns frame counts, timing, priority, and event frames.
- `sprite.preload(["attack", "hit"])` loads sheets ahead of time.
- `sprite.play(name, { force: true })` interrupts a higher-priority animation.

Species IDs are lowercase names. Common alternate names such as `biyomon` and `gatomon` also work.

## Animation IDs

idle, idle_fidget, blink, walk, run, turn, jump, sit, sleep, wake,
eat, refuse, hungry, happy, sad, angry, sick, tired, dirty, clean, train, poop, petted, injured,
battle_idle, attack, special, charge, guard, dodge, hit, critical, buff, debuff, ko, victory, defeat,
hatch, evolve_out, evolve_in, death,
greet, cheer, surprise, trade, spawn, despawn

Event names: `hit`, `bite`, `land`, `mess`, `reveal`, `swap`, `give`.

Gameplay calls `window.DigimonAnimations` directly.
