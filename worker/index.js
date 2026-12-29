const SPECIES = new Set([
  "botamon", "agumon", "greymon", "metalgreymon",
  "punimon", "gabumon", "garurumon", "weregarurumon",
  "poyomon", "patamon", "angemon", "magnaangemon",
  "yuramon", "palmon", "togemon", "lillymon",
  "nyokimon", "piyomon", "birdramon", "garudamon",
  "pabumon", "tentomon", "kabuterimon", "megakabuterimon",
  "pichimon", "gomamon", "ikkakumon", "zudomon",
  "yukimibotamon", "tailmon", "angewomon", "magnadramon",
]);
const SPECIES_POWER = new Map();
let rosterReady = null;
let raidConfig = { maxPlayers: 4, bosses: {} };

async function refreshRoster(env) {
  if (!rosterReady) {
    rosterReady = (async () => {
      try {
        const rosterRes = await env.ASSETS.fetch(new Request("https://assets.local/data/digimon.json"));
        const roster = await rosterRes.json();
        (roster.digimon || []).forEach((entry) => {
          if (!entry || !entry.id) return;
          SPECIES.add(entry.id);
          SPECIES_POWER.set(entry.id, clampInt(entry.power, 1, 80, 12));
        });
      } catch (err) {
        rosterReady = null;
      }
      try {
        const raidRes = await env.ASSETS.fetch(new Request("https://assets.local/data/expansion.json"));
        const expansion = await raidRes.json();
        if (expansion) {
          const bosses = {};
          (expansion.raids || []).forEach((boss) => {
            if (boss && boss.id) bosses[boss.id] = boss;
          });
          raidConfig = {
            maxPlayers: clampInt(expansion.raid && expansion.raid.maxPlayers, 1, 4, 4),
            bosses,
          };
        }
      } catch (err) {
        /* keep defaults */
      }
    })();
  }
  await rosterReady;
}

const STAGES = new Set(["baby", "rookie", "champion", "ultimate"]);
const REACTIONS = new Set(["hi", "nice", "cheer", "thanks"]);
const GIFTS = new Set(["snack", "cheer", "clean"]);
const MOVES = new Set(["attack", "guard", "burst"]);
const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, token_hash TEXT NOT NULL UNIQUE, recovery_hash TEXT NOT NULL UNIQUE, friend_code TEXT NOT NULL UNIQUE, name TEXT NOT NULL, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS saves (player_id TEXT PRIMARY KEY, revision INTEGER NOT NULL, payload TEXT NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS scores (player_id TEXT PRIMARY KEY, wins INTEGER NOT NULL, raised INTEGER NOT NULL, streak INTEGER NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS friends (player_id TEXT NOT NULL, friend_id TEXT NOT NULL, PRIMARY KEY (player_id, friend_id))`,
  `CREATE TABLE IF NOT EXISTS trades (id TEXT PRIMARY KEY, from_id TEXT NOT NULL, to_id TEXT NOT NULL, from_offer TEXT NOT NULL, to_offer TEXT, from_confirm INTEGER NOT NULL DEFAULT 0, to_confirm INTEGER NOT NULL DEFAULT 0, status TEXT NOT NULL, updated_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS gifts (id TEXT PRIMARY KEY, from_id TEXT NOT NULL, to_id TEXT NOT NULL, kind TEXT NOT NULL, claimed INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS rates (rate_key TEXT PRIMARY KEY, window_start INTEGER NOT NULL, count INTEGER NOT NULL)`,
  `CREATE TABLE IF NOT EXISTS raid_claims (raid_id TEXT NOT NULL, player_id TEXT NOT NULL, claimed_at INTEGER NOT NULL, PRIMARY KEY (raid_id, player_id))`,
];

let schemaReady = null;

function json(data, status, headers) {
  return new Response(JSON.stringify(data), {
    status: status || 200,
    headers: { "content-type": "application/json; charset=utf-8", ...(headers || {}) },
  });
}

function allowedOrigins(env) {
  return String(env.ALLOWED_ORIGINS || "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function corsHeaders(request, env) {
  const origin = request.headers.get("Origin") || "";
  const self = new URL(request.url).origin;
  const ok = !origin || origin === self || allowedOrigins(env).includes(origin);
  if (!ok) return null;
  return {
    "access-control-allow-origin": origin || self,
    "access-control-allow-headers": "authorization, content-type",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "vary": "Origin",
  };
}

async function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function randomCode(length) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return [...bytes].map((b) => CODE_ALPHABET[b % CODE_ALPHABET.length]).join("");
}

function randomToken() {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function cleanName(value) {
  const name = String(value || "Tamer").replace(/[^A-Za-z0-9 _-]/g, "").trim().slice(0, 16);
  return name || "Tamer";
}

async function ensureSchema(env) {
  if (!schemaReady) {
    schemaReady = env.DB.batch(SCHEMA.map((sql) => env.DB.prepare(sql))).catch((err) => {
      schemaReady = null;
      throw err;
    });
  }
  await schemaReady;
}

async function rateLimit(env, key, limit, windowMs) {
  const now = Date.now();
  const row = await env.DB.prepare("SELECT window_start, count FROM rates WHERE rate_key = ?").bind(key).first();
  if (!row || now - row.window_start >= windowMs) {
    await env.DB.prepare("INSERT OR REPLACE INTO rates (rate_key, window_start, count) VALUES (?, ?, 1)").bind(key, now).run();
    return true;
  }
  if (row.count >= limit) return false;
  await env.DB.prepare("UPDATE rates SET count = count + 1 WHERE rate_key = ?").bind(key).run();
  return true;
}

async function playerFromRequest(request, env) {
  const header = request.headers.get("Authorization") || "";
  const url = new URL(request.url);
  const token = header.startsWith("Bearer ") ? header.slice(7) : url.searchParams.get("token") || "";
  if (!token || token.length > 80) return null;
  const hash = await sha256(token);
  return env.DB.prepare("SELECT id, friend_code, name FROM players WHERE token_hash = ?").bind(hash).first();
}

function clampInt(value, min, max, fallback) {
  const n = Math.round(Number(value));
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

function publicCard(raw) {
  if (!raw || typeof raw !== "object") return null;
  const creatureId = String(raw.creatureId || "");
  const stage = String(raw.stage || "");
  if (!SPECIES.has(creatureId) || !STAGES.has(stage)) return null;
  return {
    creatureId,
    name: String(raw.name || creatureId).slice(0, 24),
    stage,
    attribute: ["Vaccine", "Data", "Virus", "Free"].includes(raw.attribute) ? raw.attribute : "Free",
    power: clampInt(raw.power, 1, 80, 12),
    hp: clampInt(raw.hp, 10, 90, 28),
    personality: String(raw.personality || "curious").slice(0, 16),
  };
}

function validateSave(payload) {
  if (!payload || typeof payload !== "object") return "Save must be an object.";
  const text = JSON.stringify(payload);
  if (text.length > 180000) return "Save is too large.";
  const pet = payload.pet;
  if (!pet || typeof pet !== "object") return "Save is missing the pet.";
  if (pet.hatched && !SPECIES.has(pet.creatureId)) return "Unknown Digimon.";
  if (pet.hatched && !STAGES.has(pet.stage)) return "Unknown stage.";
  ["hunger", "strengthHearts", "happiness", "discipline", "energy", "health"].forEach((key) => {
    if (pet[key] != null) pet[key] = clampInt(pet[key], 0, 4, 0);
  });
  pet.battlesWon = clampInt(pet.battlesWon, 0, 100000, 0);
  pet.battlesLost = clampInt(pet.battlesLost, 0, 100000, 0);
  if (payload.vault) {
    const vault = payload.vault;
    if (typeof vault !== "object") return "Vault must be an object.";
    vault.data = clampInt(vault.data, 0, 1000000, 0);
    const pets = Array.isArray(vault.pets) ? vault.pets : [];
    if (pets.length > 8) return "Storage is too large.";
    const seen = new Set();
    for (const stored of pets) {
      if (!stored || !stored.petUid || !SPECIES.has(stored.creatureId) || !STAGES.has(stored.stage)) return "Stored partner is invalid.";
      if (seen.has(stored.petUid) || (pet.petUid && stored.petUid === pet.petUid)) return "A partner cannot be stored twice.";
      seen.add(stored.petUid);
    }
    vault.pets = pets;
  }
  return null;
}

function attributeBonus(a, b) {
  if (!a || !b || a === "Free" || b === "Free" || a === b) return 0;
  const beats = { Vaccine: "Virus", Virus: "Data", Data: "Vaccine" };
  if (beats[a] === b) return 0.1;
  if (beats[b] === a) return -0.1;
  return 0;
}

export class GameHub {
  constructor(ctx, env) {
    this.ctx = ctx;
    this.env = env;
    this.queue = [];
    this.rooms = new Map();
    this.raids = new Map();
    this.loaded = false;
  }

  async load() {
    if (this.loaded) return;
    this.queue = (await this.ctx.storage.get("queue")) || [];
    this.rooms = new Map((await this.ctx.storage.get("rooms")) || []);
    this.raids = new Map((await this.ctx.storage.get("raids")) || []);
    this.loaded = true;
  }

  async save() {
    await this.ctx.storage.put("queue", this.queue);
    await this.ctx.storage.put("rooms", [...this.rooms.entries()]);
    await this.ctx.storage.put("raids", [...this.raids.entries()]);
  }

  async fetch(request) {
    await this.load();
    await refreshRoster(this.env);
    const url = new URL(request.url);
    if (request.headers.get("Upgrade") === "websocket") {
      const pair = new WebSocketPair();
      const playerId = url.searchParams.get("player") || "";
      this.ctx.acceptWebSocket(pair[1]);
      pair[1].serializeAttachment({ playerId, roomId: null });
      return new Response(null, { status: 101, webSocket: pair[0] });
    }
    if (url.pathname === "/notify" && request.method === "POST") {
      const body = await request.json();
      this.broadcastPlayer(body.playerId, body.message);
      return json({ ok: true });
    }
    return json({ error: "Not found" }, 404);
  }

  socketsFor(playerId) {
    return this.ctx.getWebSockets().filter((ws) => {
      const info = ws.deserializeAttachment() || {};
      return info.playerId === playerId;
    });
  }

  broadcastPlayer(playerId, message) {
    const text = JSON.stringify(message);
    this.socketsFor(playerId).forEach((ws) => {
      try { ws.send(text); } catch (err) { /* closed */ }
    });
  }

  send(ws, message) {
    try { ws.send(JSON.stringify(message)); } catch (err) { /* closed */ }
  }

  async webSocketMessage(ws, raw) {
    await this.load();
    await refreshRoster(this.env);
    let msg;
    try { msg = JSON.parse(typeof raw === "string" ? raw : new TextDecoder().decode(raw)); } catch (err) { return; }
    const info = ws.deserializeAttachment() || {};
    if (!info.playerId || !msg || typeof msg.type !== "string") return;

    if (msg.type === "queue") {
      const card = publicCard(msg.card);
      if (!card) return this.send(ws, { type: "error", error: "That partner cannot battle online." });
      this.queue = this.queue.filter((entry) => entry.playerId !== info.playerId);
      this.queue.push({ playerId: info.playerId, card });
      this.send(ws, { type: "queued", waiting: this.queue.length });
      if (this.queue.length >= 4) this.startBattle(4);
      else if (this.queue.length >= 2) await this.ctx.storage.setAlarm(Date.now() + 2500);
      await this.save();
      return;
    }

    if (msg.type === "cancel") {
      this.queue = this.queue.filter((entry) => entry.playerId !== info.playerId);
      this.send(ws, { type: "cancelled" });
      await this.save();
      return;
    }

    if (msg.type === "move") {
      const room = this.rooms.get(info.roomId);
      if (!room || room.over) return;
      if (!MOVES.has(msg.move)) return;
      const fighter = room.fighters.find((f) => f.playerId === info.playerId);
      if (!fighter || fighter.hp <= 0 || fighter.move) return;
      fighter.move = msg.move;
      if (room.fighters.filter((f) => f.hp > 0).every((f) => f.move)) this.resolveRound(room);
      else this.broadcastRoom(room, { type: "waiting", roomId: room.id });
      await this.save();
      return;
    }

    if (msg.type === "react") {
      if (!REACTIONS.has(msg.reaction)) return;
      const room = info.roomId && this.rooms.get(info.roomId);
      const payload = { type: "reaction", from: info.playerId, reaction: msg.reaction };
      if (room) this.broadcastRoom(room, payload);
      else if (msg.to) this.broadcastPlayer(String(msg.to), payload);
      return;
    }

    if (msg.type === "raid_create" || msg.type === "raid_join" || msg.type === "raid_move" || msg.type === "raid_claim" || msg.type === "raid_leave") {
      await this.handleRaid(ws, info, msg);
      return;
    }

    if (msg.type === "visit") {
      const target = String(msg.to || "");
      if (!target || target === info.playerId) return;
      this.broadcastPlayer(target, { type: "visit", from: info.playerId, card: publicCard(msg.card) });
      this.send(ws, { type: "visit_sent" });
    }
  }

  async alarm() {
    await this.load();
    const live = this.queue.filter((entry) => this.socketsFor(entry.playerId).length);
    this.queue = live;
    if (this.queue.length >= 2) this.startBattle(Math.min(4, this.queue.length));
    await this.save();
  }

  async webSocketClose(ws) {
    await this.load();
    const info = ws.deserializeAttachment() || {};
    this.queue = this.queue.filter((entry) => entry.playerId !== info.playerId);
    const room = info.roomId && this.rooms.get(info.roomId);
    if (room && !room.over) {
      const fighter = room.fighters.find((f) => f.playerId === info.playerId);
      if (fighter) fighter.hp = 0;
      this.finishIfNeeded(room, "A partner left the battle.");
    }
    if (info.raidId && this.raids.has(info.raidId)) {
      const raid = this.raids.get(info.raidId);
      const member = raid.players.find((entry) => entry.playerId === info.playerId);
      if (member) member.connected = false;
      this.broadcastRaid(raid);
    }
    await this.save();
  }

  raidCard(raw) {
    const card = publicCard(raw) || {};
    const creatureId = card.creatureId || "agumon";
    return {
      creatureId,
      name: card.name || creatureId,
      stage: card.stage || "rookie",
      power: SPECIES_POWER.get(creatureId) || clampInt(card.power, 1, 80, 12),
    };
  }

  bossDef(id) {
    return raidConfig.bosses[id] || Object.values(raidConfig.bosses)[0] || {
      id: "reedback",
      name: "Reedback",
      visualSpecies: "zudomon",
      hp: 240,
      playerHp: 96,
      rewardData: 32,
      phases: [{ at: 1, name: "Opening", telegraph: "" }],
    };
  }

  phaseFor(raid) {
    const boss = this.bossDef(raid.bossId);
    const ratio = raid.bossHp / Math.max(1, raid.bossMax);
    const phases = boss.phases || [];
    let current = phases[0] || { name: "Opening", telegraph: "" };
    phases.forEach((phase) => {
      if (ratio <= Number(phase.at)) current = phase;
    });
    return current;
  }

  publicRaid(raid, playerId) {
    const you = raid.players.find((entry) => entry.playerId === playerId);
    const phase = this.phaseFor(raid);
    const boss = this.bossDef(raid.bossId);
    return {
      type: "raid_state",
      raidId: raid.id,
      bossId: raid.bossId,
      bossName: boss.name,
      visualSpecies: boss.visualSpecies,
      bossHp: raid.bossHp,
      bossMax: raid.bossMax,
      yourHp: you ? you.hp : 0,
      yourMax: you ? you.maxHp : 0,
      players: raid.players.length,
      disconnected: raid.players.filter((entry) => !entry.connected).length,
      status: raid.status,
      phase: phase.name,
      telegraph: raid.telegraph || "",
      log: raid.log || "",
      rewardData: raid.rewardData,
      teammates: raid.players.map((entry) => ({
        creatureId: entry.card.creatureId,
        name: entry.card.name || entry.card.creatureId,
        hp: entry.hp,
        maxHp: entry.maxHp,
        connected: entry.connected,
        you: entry.playerId === playerId,
      })),
    };
  }

  broadcastRaid(raid) {
    raid.players.forEach((member) => {
      this.socketsFor(member.playerId).forEach((socket) => this.send(socket, this.publicRaid(raid, member.playerId)));
    });
  }

  async handleRaid(ws, info, msg) {
    if (msg.type === "raid_create") {
      const id = randomCode(6);
      const boss = this.bossDef(msg.bossId);
      const hp = clampInt(boss.hp, 40, 2000, 240);
      const playerHp = clampInt(boss.playerHp, 20, 200, 96);
      const raid = {
        id,
        bossId: boss.id,
        bossHp: hp,
        bossMax: hp,
        rewardData: clampInt(boss.rewardData, 1, 200, 32),
        status: "open",
        telegraph: "",
        log: `${boss.name} is waiting.`,
        turns: 0,
        players: [{ playerId: info.playerId, hp: playerHp, maxHp: playerHp, connected: true, damage: 0, card: this.raidCard(msg.card) }],
      };
      this.raids.set(id, raid);
      ws.serializeAttachment({ ...info, raidId: id });
      await this.save();
      this.send(ws, this.publicRaid(raid, info.playerId));
      return;
    }
    const raid = this.raids.get(String(msg.raidId || info.raidId || ""));
    if (!raid) return this.send(ws, { type: "raid_error", error: "Raid not found." });
    let member = raid.players.find((entry) => entry.playerId === info.playerId);
    if (msg.type === "raid_join") {
      if (!member) {
        if (raid.players.length >= raidConfig.maxPlayers || raid.status !== "open") return this.send(ws, { type: "raid_error", error: "That raid is closed." });
        const playerHp = raid.players[0] ? raid.players[0].maxHp : 96;
        member = { playerId: info.playerId, hp: playerHp, maxHp: playerHp, connected: true, damage: 0, card: this.raidCard(msg.card) };
        raid.players.push(member);
      } else {
        member.connected = true;
      }
      ws.serializeAttachment({ ...info, raidId: raid.id });
      await this.save();
      this.broadcastRaid(raid);
      return;
    }
    if (!member) return this.send(ws, { type: "raid_error", error: "Join the raid first." });
    if (msg.type === "raid_leave") {
      member.connected = false;
      ws.serializeAttachment({ ...info, raidId: null });
      await this.save();
      this.broadcastRaid(raid);
      return;
    }
    if (msg.type === "raid_move") {
      if (raid.status !== "open" || member.hp <= 0) return;
      const action = msg.action === "guard" ? "guard" : "attack";
      const phase = this.phaseFor(raid);
      if (action === "attack") {
        const dmg = 6 + Math.floor((member.card.power || 12) / 6);
        raid.bossHp = Math.max(0, raid.bossHp - dmg);
        member.damage += dmg;
        raid.log = `${member.card.name || "A partner"} hit for ${dmg}.`;
      } else {
        raid.log = `${member.card.name || "A partner"} guarded.`;
      }
      raid.turns += 1;
      if (raid.bossHp <= 0) {
        raid.status = "won";
        raid.telegraph = "";
        const helpers = raid.players.filter((entry) => entry.damage > 0).length;
        raid.rewardData = clampInt((this.bossDef(raid.bossId).rewardData || 32) + Math.max(0, helpers - 1) * 8, 1, 200, 32);
        raid.log = `${this.bossDef(raid.bossId).name} fell.`;
      } else {
        const heavy = Boolean(raid.telegraph);
        const hit = heavy ? (action === "guard" ? 2 : 10) : (action === "guard" ? 1 : 3);
        member.hp = Math.max(0, member.hp - hit);
        if (heavy) raid.telegraph = "";
        else if (raid.turns % 3 === 0) raid.telegraph = this.phaseFor(raid).telegraph || phase.telegraph || "";
        if (raid.players.every((entry) => entry.hp <= 0)) raid.status = "lost";
      }
      await this.save();
      this.broadcastRaid(raid);
      return;
    }
    if (msg.type === "raid_claim") {
      if (raid.status !== "won" || member.damage <= 0) return this.send(ws, { type: "raid_error", error: "No reward to claim." });
      const existing = await this.env.DB.prepare("SELECT raid_id FROM raid_claims WHERE raid_id = ? AND player_id = ?").bind(raid.id, info.playerId).first();
      if (existing) {
        this.send(ws, { type: "raid_reward", raidId: raid.id, data: 0, already: true });
        return;
      }
      await this.env.DB.prepare("INSERT INTO raid_claims (raid_id, player_id, claimed_at) VALUES (?, ?, ?)").bind(raid.id, info.playerId, Date.now()).run();
      this.send(ws, { type: "raid_reward", raidId: raid.id, data: raid.rewardData || 32, already: false });
    }
  }

  startBattle(count) {
    const group = this.queue.splice(0, count);
    const id = randomToken().slice(0, 12);
    const room = {
      id,
      over: false,
      round: 1,
      fighters: group.map((entry) => ({
        playerId: entry.playerId,
        card: entry.card,
        hp: entry.card.hp,
        move: null,
      })),
    };
    this.rooms.set(id, room);
    group.forEach((entry) => {
      this.socketsFor(entry.playerId).forEach((live) => {
        const attached = live.deserializeAttachment() || {};
        live.serializeAttachment({ ...attached, roomId: id });
        this.send(live, { type: "battle_start", room: this.publicRoom(room) });
      });
    });
  }

  publicRoom(room) {
    return {
      id: room.id,
      round: room.round,
      over: room.over,
      fighters: room.fighters.map((f) => ({
        playerId: f.playerId,
        name: f.card.name,
        creatureId: f.card.creatureId,
        hp: f.hp,
        maxHp: f.card.hp,
      })),
    };
  }

  broadcastRoom(room, message) {
    room.fighters.forEach((f) => this.broadcastPlayer(f.playerId, message));
  }

  resolveRound(room) {
    const living = room.fighters.filter((f) => f.hp > 0);
    const log = [];
    living.forEach((fighter, index) => {
      const target = living[(index + 1) % living.length];
      if (!target || target === fighter) return;
      const move = fighter.move || "attack";
      if (move === "guard") {
        log.push(`${fighter.card.name} guards.`);
        return;
      }
      let hitRate = (fighter.card.power * 100) / (fighter.card.power + target.card.power);
      hitRate = Math.min(99, hitRate + attributeBonus(fighter.card.attribute, target.card.attribute) * 100);
      const missed = Math.random() * 100 > hitRate || (move === "burst" && Math.random() < 0.3);
      let dmg = 4 + Math.floor(fighter.card.power / 8) + Math.floor(Math.random() * 4);
      if (move === "burst") dmg = Math.round(dmg * 1.7);
      if (target.move === "guard") dmg = Math.max(1, Math.floor(dmg / 2));
      if (missed) {
        log.push(`${fighter.card.name} missed ${target.card.name}.`);
      } else {
        target.hp = Math.max(0, target.hp - dmg);
        log.push(`${fighter.card.name} hit ${target.card.name} for ${dmg}.`);
      }
    });
    room.fighters.forEach((f) => { f.move = null; });
    room.round += 1;
    this.broadcastRoom(room, { type: "round", log: log.join(" "), room: this.publicRoom(room) });
    this.finishIfNeeded(room, "");
  }

  finishIfNeeded(room, reason) {
    const alive = room.fighters.filter((f) => f.hp > 0);
    if (alive.length > 1 && room.round <= 12) return;
    room.over = true;
    const winner = alive.sort((a, b) => b.hp - a.hp)[0] || null;
    this.broadcastRoom(room, {
      type: "battle_end",
      reason: reason || (winner ? `${winner.card.name} wins.` : "No winner."),
      winnerId: winner ? winner.playerId : null,
      room: this.publicRoom(room),
    });
    room.fighters.forEach((f) => {
      this.socketsFor(f.playerId).forEach((ws) => {
        const info = ws.deserializeAttachment() || {};
        ws.serializeAttachment({ ...info, roomId: null });
      });
    });
    this.rooms.delete(room.id);
  }
}

async function readBody(request) {
  const text = await request.text();
  if (text.length > 200000) throw new Error("Body too large");
  return text ? JSON.parse(text) : {};
}

async function handleApi(request, env) {
  const cors = corsHeaders(request, env);
  if (!cors) return json({ error: "Origin not allowed" }, 403);
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });

  await ensureSchema(env);
  await refreshRoster(env);
  const url = new URL(request.url);
  const ip = request.headers.get("CF-Connecting-IP") || "local";

  if (url.pathname === "/api/health") return json({ ok: true, service: "digimon-vpet" }, 200, cors);

  if (url.pathname === "/api/register" && request.method === "POST") {
    if (!(await rateLimit(env, `reg:${ip}`, 8, 60 * 60 * 1000))) return json({ error: "Too many new accounts. Try later." }, 429, cors);
    const body = await readBody(request);
    const id = randomToken().slice(0, 16);
    const token = randomToken();
    const recovery = `${randomCode(4)}-${randomCode(4)}-${randomCode(4)}`;
    let friend = randomCode(6);
    for (let i = 0; i < 5; i += 1) {
      const taken = await env.DB.prepare("SELECT id FROM players WHERE friend_code = ?").bind(friend).first();
      if (!taken) break;
      friend = randomCode(6);
    }
    await env.DB.prepare("INSERT INTO players (id, token_hash, recovery_hash, friend_code, name, created_at) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(id, await sha256(token), await sha256(recovery), friend, cleanName(body.name), Date.now()).run();
    return json({ token, recoveryCode: recovery, friendCode: friend, playerId: id, name: cleanName(body.name) }, 200, cors);
  }

  if (url.pathname === "/api/recover" && request.method === "POST") {
    if (!(await rateLimit(env, `rec:${ip}`, 10, 60 * 60 * 1000))) return json({ error: "Too many recovery attempts." }, 429, cors);
    const body = await readBody(request);
    const code = String(body.recoveryCode || "").trim().toUpperCase();
    const row = await env.DB.prepare("SELECT id, friend_code, name FROM players WHERE recovery_hash = ?").bind(await sha256(code)).first();
    if (!row) return json({ error: "Recovery code not found." }, 404, cors);
    const token = randomToken();
    await env.DB.prepare("UPDATE players SET token_hash = ? WHERE id = ?").bind(await sha256(token), row.id).run();
    return json({ token, friendCode: row.friend_code, playerId: row.id, name: row.name }, 200, cors);
  }

  if (url.pathname === "/api/ws") {
    const player = await playerFromRequest(request, env);
    if (!player) return json({ error: "Sign in first." }, 401, cors);
    const hub = env.HUB.get(env.HUB.idFromName("lobby"));
    const next = new Request(`https://hub/socket?player=${encodeURIComponent(player.id)}`, request);
    return hub.fetch(next);
  }

  const player = await playerFromRequest(request, env);
  if (!player) return json({ error: "Sign in first." }, 401, cors);
  if (!(await rateLimit(env, `api:${player.id}`, 90, 60 * 1000))) return json({ error: "Slow down a little." }, 429, cors);

  if (url.pathname === "/api/me") {
    return json({ playerId: player.id, friendCode: player.friend_code, name: player.name }, 200, cors);
  }

  if (url.pathname === "/api/save" && request.method === "GET") {
    const row = await env.DB.prepare("SELECT revision, payload, updated_at FROM saves WHERE player_id = ?").bind(player.id).first();
    if (!row) return json({ save: null }, 200, cors);
    return json({ revision: row.revision, updatedAt: row.updated_at, save: JSON.parse(row.payload) }, 200, cors);
  }

  if (url.pathname === "/api/save" && request.method === "POST") {
    if (!(await rateLimit(env, `save:${player.id}`, 20, 60 * 1000))) return json({ error: "Cloud save is cooling down." }, 429, cors);
    const body = await readBody(request);
    const problem = validateSave(body.save);
    if (problem) return json({ error: problem }, 400, cors);
    const current = await env.DB.prepare("SELECT revision FROM saves WHERE player_id = ?").bind(player.id).first();
    if (current && Number(body.baseRevision) !== current.revision) {
      return json({ error: "Cloud save changed. Download it first.", revision: current.revision }, 409, cors);
    }
    const revision = (current ? current.revision : 0) + 1;
    await env.DB.prepare("INSERT OR REPLACE INTO saves (player_id, revision, payload, updated_at) VALUES (?, ?, ?, ?)")
      .bind(player.id, revision, JSON.stringify(body.save), Date.now()).run();
    return json({ revision }, 200, cors);
  }

  if (url.pathname === "/api/leaderboard" && request.method === "GET") {
    const rows = await env.DB.prepare(
      "SELECT players.name, players.friend_code, scores.wins, scores.raised, scores.streak FROM scores JOIN players ON players.id = scores.player_id ORDER BY scores.wins DESC, scores.raised DESC LIMIT 20"
    ).all();
    return json({ rows: rows.results || [] }, 200, cors);
  }

  if (url.pathname === "/api/leaderboard" && request.method === "POST") {
    if (!(await rateLimit(env, `board:${player.id}`, 6, 60 * 60 * 1000))) return json({ error: "Rankings update once in a while." }, 429, cors);
    const row = await env.DB.prepare("SELECT payload FROM saves WHERE player_id = ?").bind(player.id).first();
    if (!row) return json({ error: "Upload a cloud save before ranking." }, 400, cors);
    const save = JSON.parse(row.payload);
    const wins = clampInt(save.pet && save.pet.battlesWon, 0, 100000, 0);
    const raised = save.collection && save.collection.raised ? Object.keys(save.collection.raised).length : 0;
    const streak = clampInt(save.collection && save.collection.loginStreak, 0, 10000, 0);
    await env.DB.prepare("INSERT OR REPLACE INTO scores (player_id, wins, raised, streak, updated_at) VALUES (?, ?, ?, ?, ?)")
      .bind(player.id, wins, Math.min(raised, 32), streak, Date.now()).run();
    return json({ wins, raised: Math.min(raised, 32), streak }, 200, cors);
  }

  if (url.pathname === "/api/friend" && request.method === "POST") {
    const body = await readBody(request);
    const code = String(body.friendCode || "").trim().toUpperCase();
    const other = await env.DB.prepare("SELECT id, name, friend_code FROM players WHERE friend_code = ?").bind(code).first();
    if (!other) return json({ error: "Friend code not found." }, 404, cors);
    if (other.id === player.id) return json({ error: "That is your own code." }, 400, cors);
    await env.DB.prepare("INSERT OR IGNORE INTO friends (player_id, friend_id) VALUES (?, ?)").bind(player.id, other.id).run();
    await env.DB.prepare("INSERT OR IGNORE INTO friends (player_id, friend_id) VALUES (?, ?)").bind(other.id, player.id).run();
    return json({ name: other.name, friendCode: other.friend_code, playerId: other.id }, 200, cors);
  }

  if (url.pathname === "/api/friends") {
    const rows = await env.DB.prepare(
      "SELECT players.id, players.name, players.friend_code FROM friends JOIN players ON players.id = friends.friend_id WHERE friends.player_id = ?"
    ).bind(player.id).all();
    return json({ friends: rows.results || [] }, 200, cors);
  }

  if (url.pathname === "/api/visit" && request.method === "GET") {
    const code = String(url.searchParams.get("code") || "").trim().toUpperCase();
    const other = await env.DB.prepare("SELECT id, name, friend_code FROM players WHERE friend_code = ?").bind(code).first();
    if (!other) return json({ error: "Friend code not found." }, 404, cors);
    const row = await env.DB.prepare("SELECT payload FROM saves WHERE player_id = ?").bind(other.id).first();
    const save = row ? JSON.parse(row.payload) : null;
    const pet = save && save.pet && save.pet.hatched ? publicCard({
      creatureId: save.pet.creatureId,
      name: save.cardName || other.name,
      stage: save.pet.stage,
      attribute: save.attribute,
      power: save.power,
      hp: 30,
      personality: save.pet.personality,
    }) : null;
    return json({ name: other.name, friendCode: other.friend_code, playerId: other.id, pet }, 200, cors);
  }

  if (url.pathname === "/api/trade" && request.method === "POST") {
    if (!(await rateLimit(env, `trade:${player.id}`, 12, 60 * 60 * 1000))) return json({ error: "Trade limit reached for now." }, 429, cors);
    const body = await readBody(request);
    const mine = await env.DB.prepare("SELECT payload FROM saves WHERE player_id = ?").bind(player.id).first();
    if (!mine) return json({ error: "Upload a cloud save before trading." }, 400, cors);
    const offer = publicCard(body.offer);
    if (!offer) return json({ error: "Offer a hatched partner." }, 400, cors);

    if (body.tradeId) {
      const trade = await env.DB.prepare("SELECT * FROM trades WHERE id = ?").bind(String(body.tradeId)).first();
      if (!trade || trade.status !== "open") return json({ error: "Trade is no longer open." }, 400, cors);
      if (trade.to_id !== player.id && trade.from_id !== player.id) return json({ error: "Not your trade." }, 403, cors);
      if (trade.to_id === player.id) {
        await env.DB.prepare("UPDATE trades SET to_offer = ?, to_confirm = 1, updated_at = ? WHERE id = ?")
          .bind(JSON.stringify(offer), Date.now(), trade.id).run();
      } else {
        await env.DB.prepare("UPDATE trades SET from_confirm = 1, updated_at = ? WHERE id = ?").bind(Date.now(), trade.id).run();
      }
      const latest = await env.DB.prepare("SELECT * FROM trades WHERE id = ?").bind(trade.id).first();
      if (latest.from_confirm && latest.to_confirm && latest.to_offer) {
        const done = await finishTrade(env, latest);
        if (!done.ok) return json({ error: done.error }, 400, cors);
        return json({ status: "done", tradeId: latest.id }, 200, cors);
      }
      return json({ status: "waiting", tradeId: trade.id }, 200, cors);
    }

    const code = String(body.friendCode || "").trim().toUpperCase();
    const other = await env.DB.prepare("SELECT id FROM players WHERE friend_code = ?").bind(code).first();
    if (!other || other.id === player.id) return json({ error: "Friend code not found." }, 404, cors);
    const id = randomToken().slice(0, 12);
    await env.DB.prepare("INSERT INTO trades (id, from_id, to_id, from_offer, status, updated_at) VALUES (?, ?, ?, ?, 'open', ?)")
      .bind(id, player.id, other.id, JSON.stringify(offer), Date.now()).run();
    const hub = env.HUB.get(env.HUB.idFromName("lobby"));
    await hub.fetch("https://hub/notify", {
      method: "POST",
      body: JSON.stringify({ playerId: other.id, message: { type: "trade_offer", tradeId: id, from: player.friend_code } }),
    });
    return json({ status: "open", tradeId: id }, 200, cors);
  }

  if (url.pathname === "/api/trades") {
    const rows = await env.DB.prepare(
      "SELECT id, from_id, to_id, status, from_offer, to_offer FROM trades WHERE (from_id = ? OR to_id = ?) AND status = 'open' ORDER BY updated_at DESC LIMIT 10"
    ).bind(player.id, player.id).all();
    return json({ trades: rows.results || [] }, 200, cors);
  }

  if (url.pathname === "/api/gift" && request.method === "POST") {
    if (!(await rateLimit(env, `gift:${player.id}`, 20, 24 * 60 * 60 * 1000))) return json({ error: "Gift limit reached today." }, 429, cors);
    const body = await readBody(request);
    if (!GIFTS.has(body.kind)) return json({ error: "Unknown gift." }, 400, cors);
    const code = String(body.friendCode || "").trim().toUpperCase();
    const other = await env.DB.prepare("SELECT id FROM players WHERE friend_code = ?").bind(code).first();
    if (!other || other.id === player.id) return json({ error: "Friend code not found." }, 404, cors);
    const id = randomToken().slice(0, 12);
    await env.DB.prepare("INSERT INTO gifts (id, from_id, to_id, kind, created_at) VALUES (?, ?, ?, ?, ?)")
      .bind(id, player.id, other.id, body.kind, Date.now()).run();
    return json({ ok: true }, 200, cors);
  }

  if (url.pathname === "/api/gifts") {
    const rows = await env.DB.prepare(
      "SELECT gifts.id, gifts.kind, players.name FROM gifts JOIN players ON players.id = gifts.from_id WHERE gifts.to_id = ? AND gifts.claimed = 0 ORDER BY gifts.created_at DESC LIMIT 10"
    ).bind(player.id).all();
    return json({ gifts: rows.results || [] }, 200, cors);
  }

  if (url.pathname === "/api/gift/claim" && request.method === "POST") {
    const body = await readBody(request);
    const gift = await env.DB.prepare("SELECT id, kind FROM gifts WHERE id = ? AND to_id = ? AND claimed = 0").bind(String(body.id || ""), player.id).first();
    if (!gift) return json({ error: "Gift already claimed." }, 400, cors);
    await env.DB.prepare("UPDATE gifts SET claimed = 1 WHERE id = ?").bind(gift.id).run();
    return json({ kind: gift.kind }, 200, cors);
  }

  return json({ error: "Not found" }, 404, cors);
}

async function finishTrade(env, trade) {
  const a = await env.DB.prepare("SELECT revision, payload FROM saves WHERE player_id = ?").bind(trade.from_id).first();
  const b = await env.DB.prepare("SELECT revision, payload FROM saves WHERE player_id = ?").bind(trade.to_id).first();
  if (!a || !b) return { ok: false, error: "Both players need a cloud save." };
  const saveA = JSON.parse(a.payload);
  const saveB = JSON.parse(b.payload);
  const offerA = JSON.parse(trade.from_offer);
  const offerB = JSON.parse(trade.to_offer);
  if (!saveA.pet || !saveA.pet.hatched || saveA.pet.creatureId !== offerA.creatureId) return { ok: false, error: "The first offer no longer matches that save." };
  if (!saveB.pet || !saveB.pet.hatched || saveB.pet.creatureId !== offerB.creatureId) return { ok: false, error: "The second offer no longer matches that save." };
  const petA = saveA.pet;
  const petB = saveB.pet;
  saveA.pet = { ...petB, lastTick: Date.now() };
  saveB.pet = { ...petA, lastTick: Date.now() };
  await env.DB.batch([
    env.DB.prepare("UPDATE saves SET payload = ?, revision = ?, updated_at = ? WHERE player_id = ?").bind(JSON.stringify(saveA), a.revision + 1, Date.now(), trade.from_id),
    env.DB.prepare("UPDATE saves SET payload = ?, revision = ?, updated_at = ? WHERE player_id = ?").bind(JSON.stringify(saveB), b.revision + 1, Date.now(), trade.to_id),
    env.DB.prepare("UPDATE trades SET status = 'done', updated_at = ? WHERE id = ?").bind(Date.now(), trade.id),
  ]);
  const hub = env.HUB.get(env.HUB.idFromName("lobby"));
  for (const playerId of [trade.from_id, trade.to_id]) {
    await hub.fetch("https://hub/notify", {
      method: "POST",
      body: JSON.stringify({ playerId, message: { type: "trade_done", tradeId: trade.id } }),
    });
  }
  return { ok: true };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        return await handleApi(request, env);
      } catch (err) {
        const cors = corsHeaders(request, env) || {};
        return json({ error: "Server error" }, 500, cors);
      }
    }
    return env.ASSETS.fetch(request);
  },
};
