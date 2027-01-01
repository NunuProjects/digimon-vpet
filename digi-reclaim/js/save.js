(function (global) {
  const KEY = "digi-reclaim-save-v1";

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      console.warn("Save load failed", err);
      return null;
    }
  }

  function save(state) {
    const payload = { ...state, savedAt: Date.now() };
    localStorage.setItem(KEY, JSON.stringify(payload));
    return payload.savedAt;
  }

  function exportSave(state) {
    return btoa(unescape(encodeURIComponent(JSON.stringify(state))));
  }

  function importSave(text) {
    const json = decodeURIComponent(escape(atob(String(text || "").trim())));
    return JSON.parse(json);
  }

  global.DigiSave = { KEY, load, save, exportSave, importSave };
})(window);
