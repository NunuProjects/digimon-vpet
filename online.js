(function () {
  "use strict";

  const TOKEN_KEY = "digimon-vpet-online-token";
  const RECOVERY_KEY = "digimon-vpet-online-recovery";
  const FRIEND_KEY = "digimon-vpet-online-friend";
  const NAME_KEY = "digimon-vpet-online-name";
  const REV_KEY = "digimon-vpet-online-revision";

  const state = {
    ready: false,
    online: false,
    base: "",
    token: localStorage.getItem(TOKEN_KEY) || "",
    friendCode: localStorage.getItem(FRIEND_KEY) || "",
    name: localStorage.getItem(NAME_KEY) || "Tamer",
    recoveryCode: localStorage.getItem(RECOVERY_KEY) || "",
    revision: Number(localStorage.getItem(REV_KEY) || 0),
    socket: null,
    battle: null,
    note: "",
  };

  function config() {
    return window.VPET_CONFIG || {};
  }

  function queryServer() {
    const local = location.hostname === "localhost" || location.hostname === "127.0.0.1";
    return local ? (new URLSearchParams(location.search).get("server") || "") : "";
  }

  function candidateBase() {
    const fromQuery = queryServer();
    if (fromQuery) return fromQuery.replace(/\/$/, "");
    const configured = String(config().serverUrl || "").replace(/\/$/, "");
    if (configured) return configured;
    return "";
  }

  async function probe(base) {
    const url = `${base}/api/health`;
    const response = await fetch(url, { method: "GET" });
    if (!response.ok) return false;
    const body = await response.json();
    return Boolean(body && body.ok);
  }

  async function detect() {
    const explicit = candidateBase();
    const bases = explicit ? [explicit] : [""];
    for (const base of bases) {
      try {
        if (await probe(base)) {
          state.base = base;
          state.online = true;
          state.ready = true;
          return true;
        }
      } catch (err) {
        /* offline or blocked */
      }
    }
    state.online = false;
    state.ready = true;
    return false;
  }

  async function api(path, options) {
    const opts = options || {};
    const headers = { "content-type": "application/json", ...(opts.headers || {}) };
    if (state.token) headers.authorization = `Bearer ${state.token}`;
    const response = await fetch(`${state.base}${path}`, { ...opts, headers });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(body.error || "Request failed");
    return body;
  }

  function remember(session) {
    state.token = session.token;
    state.friendCode = session.friendCode;
    state.name = session.name || state.name;
    localStorage.setItem(TOKEN_KEY, state.token);
    localStorage.setItem(FRIEND_KEY, state.friendCode);
    localStorage.setItem(NAME_KEY, state.name);
    if (session.recoveryCode) {
      state.recoveryCode = session.recoveryCode;
      localStorage.setItem(RECOVERY_KEY, session.recoveryCode);
    }
  }

  async function ensureAccount() {
    if (!state.online) throw new Error("The online server is not available.");
    if (state.token) {
      try {
        const me = await api("/api/me");
        state.friendCode = me.friendCode;
        state.name = me.name;
        localStorage.setItem(FRIEND_KEY, me.friendCode);
        return me;
      } catch (err) {
        state.token = "";
        localStorage.removeItem(TOKEN_KEY);
      }
    }
    const created = await api("/api/register", { method: "POST", body: JSON.stringify({ name: state.name }) });
    remember(created);
    return created;
  }

  async function recover(code) {
    const session = await api("/api/recover", { method: "POST", body: JSON.stringify({ recoveryCode: code }) });
    remember(session);
    return session;
  }

  function connect() {
    if (!state.online || !state.token) return;
    if (state.socket && (state.socket.readyState === 0 || state.socket.readyState === 1)) return;
    const root = state.base || location.origin;
    const wsUrl = root.replace(/^http/, "ws") + `/api/ws?token=${encodeURIComponent(state.token)}`;
    const socket = new WebSocket(wsUrl);
    state.socket = socket;
    socket.addEventListener("message", (event) => {
      let msg;
      try { msg = JSON.parse(event.data); } catch (err) { return; }
      window.dispatchEvent(new CustomEvent("vpet-online", { detail: msg }));
    });
  }

  function send(message) {
    if (!state.socket || state.socket.readyState !== 1) connect();
    const socket = state.socket;
    const payload = JSON.stringify(message);
    if (socket && socket.readyState === 1) socket.send(payload);
    else if (socket) socket.addEventListener("open", () => socket.send(payload), { once: true });
  }

  window.VPET_ONLINE = {
    state,
    detect,
    api,
    ensureAccount,
    rememberRevision(revision) {
      state.revision = Number(revision) || 0;
      localStorage.setItem(REV_KEY, String(state.revision));
    },
    recover,
    connect,
    send,
    isOnline: () => state.online,
  };
})();
