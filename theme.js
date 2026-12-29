(function () {
  "use strict";

  const KEY = "digimon-vpet-theme";
  const THEMES = [
    { id: "pipkin", name: "Pipkin", blurb: "Chunky keychain pet" },
    { id: "orbit", name: "Orbit", blurb: "Radar handheld" },
    { id: "slate", name: "Slate", blurb: "Card-slot device" },
    { id: "deck", name: "Deck", blurb: "Scanner deck" },
    { id: "cuff", name: "Cuff", blurb: "Wearable band" },
  ];

  function current() {
    const saved = localStorage.getItem(KEY);
    return THEMES.some((theme) => theme.id === saved) ? saved : "pipkin";
  }

  function apply(id) {
    const theme = THEMES.some((item) => item.id === id) ? id : "pipkin";
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(KEY, theme);
    const list = document.getElementById("theme-list");
    if (!list) return;
    list.querySelectorAll("button").forEach((button) => {
      button.classList.toggle("active", button.dataset.theme === theme);
      button.setAttribute("aria-pressed", button.dataset.theme === theme ? "true" : "false");
    });
  }

  function renderPicker() {
    const list = document.getElementById("theme-list");
    if (!list) return;
    list.innerHTML = "";
    THEMES.forEach((theme) => {
      const button = document.createElement("button");
      button.type = "button";
      button.dataset.theme = theme.id;
      button.className = "theme-card";
      button.innerHTML = `<span class="theme-preview theme-preview-${theme.id}" aria-hidden="true"></span><strong>${theme.name}</strong><small>${theme.blurb}</small>`;
      button.addEventListener("click", () => apply(theme.id));
      list.appendChild(button);
    });
    apply(current());
  }

  window.VPET_THEME = { apply, current, themes: THEMES };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", renderPicker);
  else renderPicker();
})();
