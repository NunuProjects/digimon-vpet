(function () {
  "use strict";

  const KEY = "digimon-vpet-theme";
  const THEMES = [
    { id: "pipkin", name: "Pipkin", blurb: "Keychain egg" },
    { id: "orbit", name: "Orbit", blurb: "Radar oval" },
    { id: "slate", name: "Slate", blurb: "Card device" },
    { id: "deck", name: "Deck", blurb: "Scanner" },
    { id: "cuff", name: "Cuff", blurb: "Wristband" },
  ];

  function current() {
    const saved = localStorage.getItem(KEY);
    return THEMES.some((theme) => theme.id === saved) ? saved : "pipkin";
  }

  function apply(id) {
    const theme = THEMES.some((item) => item.id === id) ? id : "pipkin";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(KEY, theme);
    const look = document.getElementById("look-btn");
    const chosen = THEMES.find((item) => item.id === theme);
    if (look && chosen) look.textContent = chosen.name;
    const list = document.getElementById("theme-list");
    if (!list) return;
    list.querySelectorAll("button").forEach((button) => {
      const on = button.dataset.theme === theme;
      button.classList.toggle("active", on);
      button.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }

  function setOpen(open) {
    const panel = document.getElementById("theme-panel");
    const look = document.getElementById("look-btn");
    if (!panel || !look) return;
    panel.classList.toggle("hidden", !open);
    look.setAttribute("aria-expanded", open ? "true" : "false");
  }

  function renderPicker() {
    const list = document.getElementById("theme-list");
    const look = document.getElementById("look-btn");
    if (!list) return;
    list.innerHTML = "";
    THEMES.forEach((theme) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.theme = theme.id;
      button.className = "theme-card";
      button.innerHTML = `<span class="theme-preview theme-preview-${theme.id}" aria-hidden="true"></span><span><strong>${theme.name}</strong><small>${theme.blurb}</small></span>`;
      button.addEventListener("click", () => {
        apply(theme.id);
        setOpen(false);
      });
      list.appendChild(button);
    });
    if (look) {
      look.addEventListener("click", () => {
        const panel = document.getElementById("theme-panel");
        setOpen(panel.classList.contains("hidden"));
      });
    }
    apply(current());
  }

  window.VPET_THEME = { apply, current, themes: THEMES, open: () => setOpen(true) };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", renderPicker);
  else renderPicker();
})();
