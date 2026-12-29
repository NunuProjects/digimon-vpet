# Adding Digimon and alternate evolutions

The live roster stays in `data/digimon.json`. Alternate evolutions stay in `data/evolutions.json`. A recipe whose target species is missing is hidden from players. Adding a species and a recipe is enough. No game-code change is required.

Do not add a recipe target until that species exists in `data/digimon.json` and has an animation folder listed in `assets/animations/index.json`. If the animation id differs from the species id, set `"animation"` on the species entry to an existing animation id. Do not add art through this guide.

After editing, run:

```bash
node scripts/validate-recipes.mjs
```

Local proof can load test-only species with `?fixtures=1` on localhost. Those fixtures are not staged into production.

## Add a species

Copy an existing entry in `data/digimon.json` and change the fields. `id` must match the animation folder, or set `animation` to an existing folder id.

```json
{
  "id": "newform",
  "name": "New Form",
  "stage": "champion",
  "color": "#88aacc",
  "accent": "#ddeeff",
  "shape": "tall",
  "attribute": "Free",
  "power": 30,
  "sprite": "",
  "animation": "greymon",
  "evolves": [],
  "blurb": "Short description."
}
```

`stage` must be `baby`, `rookie`, `champion`, or `ultimate`.

If the new species has its own animation folder, add that folder to `assets/animations/index.json` under the species id, or set `"animation"` to an existing id. The game reads that field at runtime.

## Jogress

Two specific partners. One must be active and the other stored. Jogress blends both partners' care and battle history into one form. A permanent Jogress uses both partners up. A temporary Jogress returns both partners when the form ends.

```json
{
  "id": "jogress-newform",
  "type": "jogress",
  "name": "Jogress",
  "partners": ["agumon", "gabumon"],
  "to": "newform",
  "permanent": true,
  "hint": "Agumon and Gabumon combine."
}
```

## Fusion

Three or more stored partners of any species that meet the stage rule. Fusion does not need a named pair. The active partner stays. The result is stored, and its starting effort grows with the number and stage of the materials. A temporary Fusion returns the materials when the form ends.

```json
{
  "id": "fusion-newform",
  "type": "fusion",
  "name": "Fusion",
  "materials": 3,
  "minStage": "champion",
  "to": "newform",
  "permanent": true,
  "hint": "Three stored partners combine."
}
```

## Armor evolution

```json
{
  "id": "armor-newform",
  "type": "armor",
  "name": "Armor evolution",
  "from": ["agumon"],
  "item": "armor-digimental",
  "to": "newform",
  "permanent": true,
  "hint": "Use a Plate Crest."
}
```

## Mode Change

```json
{
  "id": "mode-newform",
  "type": "modeChange",
  "name": "Mode Change",
  "from": ["greymon"],
  "to": "newform",
  "permanent": false,
  "durationMs": 120000,
  "hint": "Temporary stance."
}
```

## Burst Mode

```json
{
  "id": "burst-newform",
  "type": "burstMode",
  "name": "Burst Mode",
  "from": ["metalgreymon"],
  "to": "newform",
  "permanent": false,
  "durationMs": 90000,
  "powerBonus": 6,
  "hint": "Short burst of power."
}
```

## X-Antibody

```json
{
  "id": "x-newform",
  "type": "xAntibody",
  "name": "X-Antibody",
  "from": ["garurumon"],
  "item": "x-antibody",
  "to": "newform",
  "permanent": true,
  "hint": "Use Cross Serum."
}
```

## Warp evolution

```json
{
  "id": "warp-newform",
  "type": "warp",
  "name": "Warp evolution",
  "from": ["agumon"],
  "to": "newform",
  "permanent": true,
  "minWins": 4,
  "hint": "Skip ahead after enough wins."
}
```

## Slide evolution

```json
{
  "id": "slide-newform",
  "type": "slide",
  "name": "Slide evolution",
  "from": ["greymon"],
  "to": "newform",
  "permanent": true,
  "hint": "Shift into a sibling form."
}
```

## Spirit evolution

```json
{
  "id": "spirit-newform",
  "type": "spirit",
  "name": "Spirit evolution",
  "from": ["patamon"],
  "item": "spirit-ember",
  "to": "newform",
  "permanent": false,
  "durationMs": 120000,
  "hint": "Temporary spirit form."
}
```

Set `"permanent": false` for a reversible form, and `"permanent": true` to replace the partner. Temporary forms can be released from the Evolve screen.

Recipe items live in the `items` object in `data/evolutions.json`. The current item ids are `armor-digimental`, `x-antibody`, and `spirit-ember`. Those items are sold in the shop from `data/expansion.json`, so a new item needs a shop entry if players should buy it.

Cloud save and online cards read species ids from `data/digimon.json`. Adding the species there is enough for the server to accept the new form.
