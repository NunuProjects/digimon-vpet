/*
 * Connects the animation player to the starter V-pet screen.
 * Gameplay code can skip this file and call DigimonAnimations directly.
 */
(function () {
  const host = document.getElementById("sprite");
  if (!host || !window.DigimonAnimations) return;

  const ACTIONS = { "feed-btn": "eat", "train-btn": "train", "clean-btn": "clean", "rest-btn": "sleep", "hatch-btn": "hatch" };
  let sprite = null;
  let pending = null;
  let loading = null;
  let wakeTimer = null;

  function readState() {
    try {
      return JSON.parse(localStorage.getItem("digimon-vpet-save-v1")) || {};
    } catch {
      return {};
    }
  }

  function mood() {
    const s = readState();
    if (s.hunger >= 8) return "hungry";
    if (s.mess >= 2) return "dirty";
    if (s.happiness <= 2) return "sad";
    return "idle";
  }

  async function sync() {
    const id = host.dataset.digimonId || host.dataset.id;
    if (!id) return;
    if (!(await DigimonAnimations.has(id))) return;
    if (sprite && sprite.species === id) {
      if (sprite.loopName !== "sleep") sprite.setLoop(mood());
      return;
    }
    if (loading === id) return;
    loading = id;
    try {
      if (sprite) {
        await sprite.setSpecies(id);
      } else {
        Object.assign(host.style, { width: "192px", height: "168px", background: "none", boxShadow: "none", borderRadius: "0", margin: "0 auto 4px" });
        sprite = await DigimonAnimations.create(host, id, { loop: mood() });
      }
      sprite.setLoop(mood());
      if (pending) {
        sprite.play(pending);
        pending = null;
      }
    } finally {
      loading = null;
    }
  }

  function act(name) {
    if (!sprite) {
      pending = name;
      return;
    }
    clearTimeout(wakeTimer);
    sprite.loopName = mood();
    if (name === "sleep") {
      sprite.play("sleep", { force: true });
      wakeTimer = setTimeout(() => {
        if (!sprite) return;
        sprite.loopName = mood();
        sprite.play("wake", { force: true });
      }, 1800);
      return;
    }
    sprite.play(name, { force: true });
  }

  for (const [btn, name] of Object.entries(ACTIONS)) {
    const el = document.getElementById(btn);
    if (el) el.addEventListener("click", () => setTimeout(() => act(name), 0));
  }
  const reset = document.getElementById("reset-btn");
  if (reset) reset.addEventListener("click", () => {
    if (sprite) sprite.destroy();
    sprite = null;
    delete host.dataset.id;
  });

  new MutationObserver(sync).observe(host, { attributes: true, attributeFilter: ["data-id", "data-digimon-id"] });
  setInterval(sync, 5000);
  sync();
})();
