import { handleOnline, realMon } from "./online.js";

const MAX_BYTES = 512 * 1024;
const MAX_SAVES = 5000;
const MAX_NEW_PER_DAY = 5;
const CODE = /^[A-Z2-9]{4}(-[A-Z2-9]{4}){3}$/;

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
});

async function sha(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

async function ensureTables(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS saves (id TEXT PRIMARY KEY, rev INTEGER NOT NULL, at INTEGER NOT NULL, body TEXT NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS creators (ip TEXT NOT NULL, day INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (ip, day))"),
  ]);
}

async function readBody(request) {
  if (Number(request.headers.get("Content-Length") || 0) > MAX_BYTES) return null;
  const reader = request.body && request.body.getReader();
  if (!reader) return "";
  const chunks = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BYTES) { await reader.cancel(); return null; }
    chunks.push(value);
  }
  const all = new Uint8Array(size);
  let off = 0;
  for (const c of chunks) { all.set(c, off); off += c.byteLength; }
  return new TextDecoder().decode(all);
}

async function handleSave(request, env) {
  const db = env.SAVES;
  if (!db) return json({ error: "Cloud saves are not set up yet." }, 503);
  const code = request.headers.get("X-Save-Code") || "";
  if (!CODE.test(code)) return json({ error: "That code isn't valid." }, 400);
  await ensureTables(db);
  const id = await sha(code);

  if (request.method === "GET") {
    const row = await db.prepare("SELECT rev, at, body FROM saves WHERE id = ?").bind(id).first();
    if (!row) return json({ error: "No cloud save uses that code." }, 404);
    return json({ rev: row.rev, at: row.at, save: JSON.parse(row.body) });
  }
  if (request.method !== "PUT") return json({ error: "Method not allowed." }, 405);

  const text = await readBody(request);
  if (text === null) return json({ error: "This save is too large for the cloud." }, 413);
  let msg;
  try { msg = JSON.parse(text); } catch { return json({ error: "Bad request." }, 400); }
  const save = msg && msg.save;
  if (!save || typeof save !== "object" || Array.isArray(save) || !save.zones) return json({ error: "That isn't a save." }, 400);
  const body = JSON.stringify(save);
  const now = Date.now();
  const row = await db.prepare("SELECT rev, at FROM saves WHERE id = ?").bind(id).first();

  if (!row) {
    const { n } = await db.prepare("SELECT COUNT(*) AS n FROM saves").first();
    if (n >= MAX_SAVES) return json({ error: "Cloud storage is full." }, 507);
    const day = Math.floor(now / 86400000);
    const ip = await sha((request.headers.get("CF-Connecting-IP") || "local") + day);
    const hit = await db.prepare("INSERT INTO creators (ip, day, n) VALUES (?, ?, 1) ON CONFLICT(ip, day) DO UPDATE SET n = n + 1 RETURNING n").bind(ip, day).first();
    if (hit.n > MAX_NEW_PER_DAY) return json({ error: "Too many new cloud saves today. Try tomorrow." }, 429);
    await db.batch([
      db.prepare("DELETE FROM creators WHERE day < ?").bind(day),
      db.prepare("INSERT OR IGNORE INTO saves (id, rev, at, body) VALUES (?, 1, ?, ?)").bind(id, now, body),
    ]);
    return json({ rev: 1, at: now }, 201);
  }
  if (!msg.force && msg.rev !== row.rev) return json({ error: "A newer cloud save exists.", rev: row.rev }, 409);
  if (now - row.at < 3000) return json({ error: "Saved a moment ago. Try again in a few seconds." }, 429);
  const res = await db.prepare("UPDATE saves SET rev = rev + 1, at = ?, body = ? WHERE id = ? AND rev = ?").bind(now, body, id, row.rev).run();
  if (!res.meta.changes) return json({ error: "A newer cloud save exists." }, 409);
  return json({ rev: row.rev + 1, at: now });
}

// ---- Social: leaderboards, duels, trades ----
// Game state lives in the browser, so these checks bound abuse rather than prove honesty.
const NAME = /^[A-Za-z0-9 _-]{3,16}$/;
const SPECIES = /^[a-z0-9]{2,60}$/;
const STAGES = ["baby", "baby2", "rookie", "champion", "ultimate", "mega"];
const STAGE_CAP = [10, 30, 100, 300, 1000, 8000];
const ABC = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const week = (now) => Math.floor((now / 86400000 + 3) / 7);
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
const randCode = (n) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => ABC[b % 32]).join("");

async function socialTables(db) {
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS players (id TEXT PRIMARY KEY, tag TEXT UNIQUE NOT NULL, name TEXT NOT NULL, rift INTEGER NOT NULL DEFAULT 0, wk INTEGER NOT NULL DEFAULT 0, raid REAL NOT NULL DEFAULT 0, raid_at INTEGER NOT NULL DEFAULT 0, team TEXT NOT NULL DEFAULT '[]', power REAL NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)"),
    db.prepare("CREATE TABLE IF NOT EXISTS trades (code TEXT PRIMARY KEY, owner TEXT NOT NULL, mon TEXT NOT NULL, want TEXT NOT NULL DEFAULT '', taker TEXT, back TEXT, state TEXT NOT NULL, at INTEGER NOT NULL)"),
    db.prepare("CREATE INDEX IF NOT EXISTS trades_owner ON trades(owner, state)"),
    db.prepare("CREATE TABLE IF NOT EXISTS limits (k TEXT PRIMARY KEY, day INTEGER NOT NULL, n INTEGER NOT NULL)"),
  ]);
}

async function allow(db, key, max, now) {
  const day = Math.floor(now / 86400000);
  const row = await db.prepare("INSERT INTO limits (k, day, n) VALUES (?, ?, 1) ON CONFLICT(k) DO UPDATE SET n = CASE WHEN day = excluded.day THEN n + 1 ELSE 1 END, day = excluded.day RETURNING n").bind(key, day).first();
  return row.n <= max;
}

function cleanMon(m) {
  if (!m || !SPECIES.test(String(m.species)) || !STAGES.includes(m.stage)) return null;
  if (!realMon(m)) return null;
  return { species: m.species, stage: m.stage, talent: Math.round(num(m.talent, 0, 150)), aptitude: Math.round(num(m.aptitude, 0, 100)), sync: Math.round(num(m.sync, 0, 100)) };
}

async function readJson(request) {
  const text = await readBody(request);
  if (text === null || text.length > 20000) return null;
  try { const v = JSON.parse(text); return v && typeof v === "object" ? v : null; } catch { return null; }
}

async function handleSocial(request, env, route) {
  const db = env.SAVES;
  if (!db) return json({ error: "Online features are not set up yet." }, 503);
  const key = request.headers.get("X-Player-Key") || "";
  if (!/^[a-f0-9]{32}$/.test(key)) return json({ error: "Missing player key." }, 400);
  await socialTables(db);
  const id = await sha("player:" + key);
  const now = Date.now();
  const wk = week(now);
  const me = await db.prepare("SELECT * FROM players WHERE id = ?").bind(id).first();
  const post = request.method === "POST";
  const body = post ? await readJson(request) : {};
  if (!body) return json({ error: "Bad request." }, 400);

  if (route === "profile" && post) {
    const name = String(body.name || (me && me.name) || "").trim();
    if (!NAME.test(name)) return json({ error: "Names need 3 to 16 letters, numbers, spaces, - or _." }, 400);
    const team = (Array.isArray(body.team) ? body.team : []).slice(0, 6).map(cleanMon).filter(Boolean);
    // Power is recomputed from the team so a client can't post an arbitrary number.
    const power = team.reduce((s, m) => s + STAGE_CAP[STAGES.indexOf(m.stage)] * (1 + m.sync / 100) * (1 + m.aptitude / 100) * (1 + m.talent / 100), 0);
    if (!me) {
      const ip = await sha("ip:" + (request.headers.get("CF-Connecting-IP") || "local"));
      const { n } = await db.prepare("SELECT COUNT(*) AS n FROM players").first();
      if (n >= 20000) return json({ error: "The player list is full." }, 507);
      if (!(await allow(db, "join:" + ip, 10, now))) return json({ error: "Too many new profiles today." }, 429);
      const tag = randCode(6);
      await db.prepare("INSERT INTO players (id, tag, name, wk, team, power, at) VALUES (?, ?, ?, ?, ?, ?, ?)").bind(id, tag, name, wk, JSON.stringify(team), power, now).run();
      return json({ tag, name }, 201);
    }
    // Scores may only climb at a pace a real player could reach.
    const mins = Math.max(0, (now - me.at) / 60000);
    const rift = Math.max(me.rift, Math.min(Math.floor(num(body.rift, 0, 500)), me.rift + 10 + Math.floor(mins / 2)));
    let raid = me.wk === wk ? me.raid : 0;
    let raidAt = me.wk === wk ? me.raid_at : 0;
    const claim = num(body.raid, 0, 1);
    if (claim > raid && now - raidAt >= 4 * 60000) { raid = Math.min(claim, raid + 0.35); raidAt = now; }
    await db.prepare("UPDATE players SET name = ?, rift = ?, wk = ?, raid = ?, raid_at = ?, team = ?, power = ?, at = ? WHERE id = ?")
      .bind(name, rift, wk, raid, raidAt, JSON.stringify(team), power, now, id).run();
    return json({ tag: me.tag, name, rift, raid, wins: me.wins });
  }
  if (!me) return json({ error: "Create a profile first." }, 401);
  if (route.startsWith("o/")) return handleOnline({ db, me, route: route.slice(2), post, body, url: new URL(request.url), now, json, allow, cleanMon });

  if (route === "board") {
    const raid = await db.prepare("SELECT tag, name, raid AS score FROM players WHERE wk = ? AND raid > 0 ORDER BY raid DESC, raid_at ASC LIMIT 20").bind(wk).all();
    const rift = await db.prepare("SELECT tag, name, rift AS score FROM players WHERE rift > 0 ORDER BY rift DESC LIMIT 20").all();
    const duel = await db.prepare("SELECT tag, name, wins AS score FROM players WHERE wins > 0 ORDER BY wins DESC LIMIT 20").all();
    return json({ me: me.tag, raid: raid.results, rift: rift.results, duel: duel.results });
  }

  if (route === "rivals") {
    const tag = new URL(request.url).searchParams.get("tag");
    const rows = tag
      ? await db.prepare("SELECT tag, name, team, power, wins FROM players WHERE tag = ? AND id != ? AND power > 0").bind(tag.toUpperCase(), id).all()
      : await db.prepare("SELECT tag, name, team, power, wins FROM players WHERE id != ? AND power > 0 ORDER BY ABS(power - ?) LIMIT 5").bind(id, me.power).all();
    return json({ rivals: rows.results.map((r) => ({ ...r, team: JSON.parse(r.team) })) });
  }

  if (route === "duel" && post) {
    const foe = await db.prepare("SELECT id FROM players WHERE tag = ? AND id != ?").bind(String(body.tag), id).first();
    if (!foe) return json({ error: "That player wasn't found." }, 404);
    if (!body.won) return json({ counted: false });
    if (!(await allow(db, `duel:${id}:${foe.id}`, 1, now)) || !(await allow(db, "duel:" + id, 10, now))) return json({ counted: false });
    await db.prepare("UPDATE players SET wins = wins + 1 WHERE id = ?").bind(id).run();
    return json({ counted: true });
  }

  const view = (t) => ({ code: t.code, mon: JSON.parse(t.mon), want: t.want, back: t.back ? JSON.parse(t.back) : null, state: t.state, mine: t.owner === id });
  const find = (c) => db.prepare("SELECT * FROM trades WHERE code = ?").bind(String(c || "").toUpperCase().trim()).first();

  if (route === "trades") {
    const rows = await db.prepare("SELECT * FROM trades WHERE owner = ? AND state IN ('open','done') ORDER BY at DESC LIMIT 10").bind(id).all();
    return json({ trades: rows.results.map(view) });
  }
  if (route === "trade/new" && post) {
    const mon = cleanMon(body.mon);
    const want = body.want ? String(body.want) : "";
    if (!mon || (want && !SPECIES.test(want))) return json({ error: "That Digimon can't be traded." }, 400);
    const { n } = await db.prepare("SELECT COUNT(*) AS n FROM trades WHERE owner = ? AND state IN ('open','done')").bind(id).first();
    if (n >= 5) return json({ error: "You can have 5 trades open at once." }, 400);
    if (!(await allow(db, "trade:" + id, 20, now))) return json({ error: "Daily trade limit reached." }, 429);
    const code = randCode(8);
    await db.prepare("INSERT INTO trades (code, owner, mon, want, state, at) VALUES (?, ?, ?, ?, 'open', ?)").bind(code, id, JSON.stringify(mon), want, now).run();
    return json({ code }, 201);
  }
  if (route === "trade/view" && post) {
    if (!(await allow(db, "look:" + id, 200, now))) return json({ error: "Too many lookups today." }, 429);
    const t = await find(body.code);
    if (!t || t.state !== "open") return json({ error: "No open trade uses that code." }, 404);
    return json(view(t));
  }
  if (route === "trade/accept" && post) {
    const mon = cleanMon(body.mon);
    const t = await find(body.code);
    if (!mon) return json({ error: "That Digimon can't be traded." }, 400);
    if (!t || t.state !== "open") return json({ error: "That trade is no longer open." }, 404);
    if (t.owner === id) return json({ error: "You can't accept your own trade." }, 400);
    if (t.want && t.want !== mon.species) return json({ error: "This trade asks for a different Digimon." }, 400);
    if (!(await allow(db, "take:" + id, 20, now))) return json({ error: "Daily trade limit reached." }, 429);
    const res = await db.prepare("UPDATE trades SET state = 'done', taker = ?, back = ? WHERE code = ? AND state = 'open'").bind(id, JSON.stringify(mon), t.code).run();
    if (!res.meta.changes) return json({ error: "That trade is no longer open." }, 409);
    return json({ mon: JSON.parse(t.mon) });
  }
  if (route === "trade/close" && post) {
    const t = await find(body.code);
    if (!t || t.owner !== id || !["open", "done"].includes(t.state)) return json({ error: "That trade is already closed." }, 404);
    const res = await db.prepare("UPDATE trades SET state = 'closed' WHERE code = ? AND state = ?").bind(t.code, t.state).run();
    if (!res.meta.changes) return json({ error: "The trade just changed. Try again." }, 409);
    return json({ mon: JSON.parse(t.state === "done" ? t.back : t.mon), traded: t.state === "done" });
  }
  return json({ error: "Not found." }, 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/save") {
      try { return await handleSave(request, env); } catch (err) {
        console.error(JSON.stringify({ event: "save_failed", message: String(err && err.message) }));
        return json({ error: "Cloud save is unavailable right now." }, 500);
      }
    }
    if (url.pathname.startsWith("/api/social/")) {
      try { return await handleSocial(request, env, url.pathname.slice(12)); } catch (err) {
        console.error(JSON.stringify({ event: "social_failed", message: String(err && err.message) }));
        return json({ error: "Online features are unavailable right now." }, 500);
      }
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "Not found." }, 404);
    return env.ASSETS.fetch(request);
  },
};
