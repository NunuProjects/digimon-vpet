// Seasons, territory wars, duel records, live duels, lending, islands, tamer cards, and fair-play checks.
import { MORE_TABLES, handleMore, cleanDecor, botDecor, tourneyFoe, tourneyResult, coopInvite, wishHits, guildPerks } from "./more.js";
import { GUILDS, hash, weekOf, seasonOf, seasonStart, depthAt, monPower } from "./ai.js";

const STAGES = ["baby", "baby2", "rookie", "champion", "ultimate", "mega"];
const DAY = 86400000;
const MIN = 60000;
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
const int = (v, lo, hi) => Math.floor(num(v, lo, hi));
const power = (m) => monPower(m, STAGES.indexOf(m.stage));
export const teamPower = (team) => team.reduce((s, m) => s + power(m), 0);

const TIERS = [[1600, 4], [1400, 3], [1200, 2], [1050, 1], [0, 0]];
const tierOf = (r) => TIERS.find(([min]) => r >= min)[1];
const SEASON_MIN = 5;
const BUILDINGS = ["farm", "chamber", "scanner", "node", "firewall", "hatchery", "bank", "digifarm", "arena"];
// Frames and titles 0-2 are free. 10-14 come from seasons.
const freeOr = (v, owned) => (v >= 0 && v <= 2) || owned.includes(v);

export const PLUS_TABLES = [
  "CREATE TABLE IF NOT EXISTS plus (id TEXT PRIMARY KEY, season INTEGER NOT NULL, games INTEGER NOT NULL DEFAULT 0, peak INTEGER NOT NULL DEFAULT 1000, owed INTEGER NOT NULL DEFAULT -1, owed_s INTEGER NOT NULL DEFAULT 0, owned TEXT NOT NULL DEFAULT '[]', card TEXT NOT NULL DEFAULT '{}', island TEXT NOT NULL DEFAULT '{}', likes INTEGER NOT NULL DEFAULT 0, ticket TEXT NOT NULL DEFAULT '', def_at INTEGER NOT NULL DEFAULT 0, push_at INTEGER NOT NULL DEFAULT 0, b_best REAL NOT NULL DEFAULT 0, b_found REAL NOT NULL DEFAULT 0, b_cup REAL NOT NULL DEFAULT 0, b_at INTEGER NOT NULL DEFAULT 0, flags INTEGER NOT NULL DEFAULT 0)",
  "CREATE TABLE IF NOT EXISTS duels (n INTEGER PRIMARY KEY AUTOINCREMENT, owner TEXT NOT NULL, foe TEXT NOT NULL, name TEXT NOT NULL, ai INTEGER NOT NULL, side TEXT NOT NULL, won INTEGER NOT NULL, delta INTEGER NOT NULL, replay TEXT NOT NULL, avenged INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS duels_owner ON duels(owner, n)",
  "CREATE TABLE IF NOT EXISTS war (wk INTEGER NOT NULL, sector INTEGER NOT NULL, guild TEXT NOT NULL, pts INTEGER NOT NULL, PRIMARY KEY (wk, sector, guild))",
  "CREATE TABLE IF NOT EXISTS live (id TEXT PRIMARY KEY, a TEXT NOT NULL, b TEXT NOT NULL, state TEXT NOT NULL, body TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)",
  "CREATE INDEX IF NOT EXISTS live_a ON live(a, at)",
  "CREATE INDEX IF NOT EXISTS live_b ON live(b, at)",
  ...MORE_TABLES,
];

// ---- Fair play ----
// Each score has a budget that refills with real time and is spent when the score rises.
const BUDGET = {
  best: { first: 40, perMin: 0.75, cap: 12 },
  found: { first: 400, perMin: 4, cap: 80 },
  cup: { first: 80, perMin: 20, cap: 300 },
};

export function checkSync(t, x, body, now, cupId) {
  const first = !x.b_at;
  const mins = first ? 0 : Math.max(0, (now - x.b_at) / MIN);
  const out = { flags: 0 };
  // Nobody outruns a player many times faster than the measured pace.
  const age = Math.max(0, (now - t.born) / MIN);
  const ceiling = 40 + Math.floor(depthAt(age * 6)) + 20;
  const spend = (k, have, ask) => {
    const b = BUDGET[k];
    let left = first ? b.first : Math.min(b.cap, x["b_" + k] + mins * b.perMin);
    if (!first && ask > have + left + b.cap * 3) out.flags += 1;
    const gain = Math.max(0, Math.min(ask - have, Math.floor(left)));
    left -= gain;
    if (first) left = Math.min(left, b.cap);
    out["b_" + k] = left;
    return have + gain;
  };
  out.best = spend("best", t.best, Math.min(ceiling, int(body.best, 0, 530)));
  out.found = spend("found", t.found, Math.min(int(body.found, 0, 1400), 200 + out.best * 40));
  // The Duelist Cup is scored by the server from verified wins.
  if (cupId === "duel") { out.cup = t.cup; out.b_cup = x.b_cup; } else out.cup = spend("cup", t.cup, int(body.cup, 0, 100000));
  return out;
}


// ---- Replay ----
function replay(mine, theirs, won, seed) {
  const frames = [];
  let a = 100;
  let b = 100;
  const steps = 14;
  const keep = 15 + Math.floor(hash(seed) * 50);
  for (let i = 1; i <= steps; i += 1) {
    const k = i / steps;
    const lose = Math.round(100 * (1 - k));
    const win = Math.round(100 - (100 - keep) * k);
    a = won ? win : lose;
    b = won ? lose : win;
    const side = i === steps ? (won ? 0 : 1) : hash(seed + i) < 0.5 ? 0 : 1;
    const team = side ? theirs : mine;
    frames.push([a, b, side, Math.floor(hash(seed + "m" + i) * team.length), hash(seed + "s" + i) < 0.25 ? 1 : 0]);
  }
  return { a: mine.map((m) => m.species), b: theirs.map((m) => m.species), frames };
}

function logDuel(db, owner, foe, side, won, delta, rp, now) {
  return db.prepare("INSERT INTO duels (owner, foe, name, ai, side, won, delta, replay, at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(owner, foe.tag, foe.name, foe.ai ? 1 : 0, side, won ? 1 : 0, delta, JSON.stringify(rp), now);
}

// ---- Live duels ----
const LIVE_LEN = 60000;
function liveSide(r) {
  const team = r.team.slice(0, 6);
  return { tag: r.tag, name: r.name, ai: !!r.ai, team: team.map((m) => m.species), pow: teamPower(team), hp: 100, charge: 30, guard: 0, hit: 0, sp: 0, gd: 0 };
}
function liveHit(g, from, to, mult) {
  // Power matters, but skill still decides close matches.
  const ratio = Math.max(0.6, Math.min(1.6, Math.sqrt((from.pow + 1) / (to.pow + 1))));
  let dmg = 4 * ratio * mult * (0.85 + Math.random() * 0.3);
  if (to.guard > g.clock) dmg *= 0.3;
  to.hp = Math.max(0, to.hp - dmg);
  g.last = { by: from.tag, dmg: Math.round(dmg * 10) / 10, big: mult > 2 };
}
function liveAct(g, from, to, act, now) {
  if (act === "hit" && now - from.hit >= 700) { from.hit = now; from.charge = Math.min(100, from.charge + 8); liveHit(g, from, to, 1); }
  if (act === "special" && from.charge >= 100) { from.charge = 0; liveHit(g, from, to, 4); }
  if (act === "guard" && now - from.gd >= 8000) { from.gd = now; from.guard = now + 3000; }
}
function liveStep(g, now) {
  const end = Math.min(now, g.start + LIVE_LEN);
  while (g.clock + 1000 <= end && g.a.hp > 0 && g.b.hp > 0) {
    g.clock += 1000;
    for (const [f, o] of [[g.a, g.b], [g.b, g.a]]) {
      f.charge = Math.min(100, f.charge + 5);
      liveHit(g, f, o, 0.35);
      if (f.ai) {
        if (o.charge >= 90 && Math.random() < 0.4) liveAct(g, f, o, "guard", g.clock);
        if (f.charge >= 100 && (o.guard <= g.clock || Math.random() < 0.3)) liveAct(g, f, o, "special", g.clock);
        else if (Math.random() < 0.75) liveAct(g, f, o, "hit", g.clock);
      }
    }
  }
  if (g.a.hp <= 0 || g.b.hp <= 0 || now >= g.start + LIVE_LEN) g.winner = g.a.hp >= g.b.hp ? g.a.tag : g.b.tag;
}
function liveView(row, g, tag, now = Date.now()) {
  const flip = g.b.tag === tag;
  const v = (s) => ({ tag: s.tag, name: s.name, ai: s.ai, team: s.team, hp: Math.ceil(s.hp), charge: Math.floor(s.charge), guard: s.guard > now, guardIn: Math.max(0, Math.ceil((s.gd + 8000 - now) / 1000)) });
  return { id: row.id, state: g.winner ? "done" : row.state, host: !flip, me: v(flip ? g.b : g.a), foe: v(flip ? g.a : g.b), left: g.start ? Math.max(0, Math.ceil((g.start + LIVE_LEN - now) / 1000)) : 60, last: g.last || null, won: g.winner ? g.winner === tag : null };
}

// ---- Territory ----
function warMap(w, rows, wk, now, names) {
  const frac = Math.max(0.05, (now - (wk * 7 - 3) * DAY) / (7 * DAY));
  return [0, 1, 2, 3, 4, 5].map((s) => {
    const pts = {};
    GUILDS.forEach((g, i) => {
      const size = Math.max(1, w.bots.filter((b) => b.guild === g.id).length);
      const focus = (i + wk) % 6 === s ? 2.2 : 0.4 + hash(`${g.id}${wk}${s}`) * 1.2;
      pts[g.id] = Math.round((100 + 900 * frac) * focus * Math.min(1.5, 0.7 + size * 0.1));
    });
    rows.filter((r) => r.sector === s).forEach((r) => { pts[r.guild] = (pts[r.guild] || 0) + r.pts; });
    const top = Object.entries(pts).sort((a, b) => b[1] - a[1]);
    return { s, owner: top[0][0], name: names[top[0][0]] || "Guild", top: top.slice(0, 3).map(([g, v]) => ({ g, name: names[g] || "Guild", pts: v })), pts };
  });
}

export async function loadPlus(db, me, t, now) {
  const season = seasonOf(now);
  let x = await db.prepare("SELECT * FROM plus WHERE id = ?").bind(me.id).first();
  if (!x) {
    await db.prepare("INSERT OR IGNORE INTO plus (id, season, peak, def_at) VALUES (?, ?, ?, ?)").bind(me.id, season, t.rating, now).run();
    x = await db.prepare("SELECT * FROM plus WHERE id = ?").bind(me.id).first();
  }
  if (x.season !== season) {
    const res = await db.prepare("UPDATE plus SET season = ?, games = 0, peak = ?, owed = ?, owed_s = ? WHERE id = ? AND season = ?")
      .bind(season, Math.round(1000 + (t.rating - 1000) / 2), x.games >= SEASON_MIN ? tierOf(Math.max(x.peak, t.rating)) : x.owed, x.games >= SEASON_MIN ? x.season : x.owed_s, me.id, x.season).run();
    if (res.meta.changes) {
      t.rating = Math.round(1000 + (t.rating - 1000) / 2);
      await db.prepare("UPDATE tamers SET rating = ? WHERE id = ?").bind(t.rating, me.id).run();
    }
    x = await db.prepare("SELECT * FROM plus WHERE id = ?").bind(me.id).first();
  }
  x.owned = JSON.parse(x.owned);
  x.card = JSON.parse(x.card);
  x.island = JSON.parse(x.island);
  return x;
}

export async function saveSync(db, me, t, x, body, now, cupId) {
  const r = checkSync(t, x, body, now, cupId);
  const isl = body.island || {};
  const island = {
    b: Object.fromEntries(BUILDINGS.map((k) => [k, int(isl.b && isl.b[k], 0, 99)]).filter(([, v]) => v)),
    show: (Array.isArray(isl.show) ? isl.show : []).slice(0, 4).filter((m) => typeof m === "string" && /^[a-z0-9]{2,60}$/.test(m)),
    gen: int(isl.gen, 1, 999),
    decor: cleanDecor(isl.decor),
  };
  await db.batch([
    db.prepare("UPDATE tamers SET best = ?, depth = ?, found = ?, cup = MAX(cup, ?), seen = ?, sync_at = ? WHERE id = ?").bind(r.best, Math.min(r.best, int(body.depth, 0, 530)), r.found, r.cup, now, now, me.id),
    db.prepare("UPDATE plus SET b_best = ?, b_found = ?, b_cup = ?, b_at = ?, flags = flags + ?, island = ? WHERE id = ?").bind(r.b_best, r.b_found, r.b_cup, now, r.flags, JSON.stringify(island), me.id),
  ]);
  return { ok: true, best: r.best, held: int(body.best, 0, 530) > r.best };
}

export function seasonInfo(x) {
  return { n: x.season - 2027 * 12 + 1, ends: seasonStart(x.season + 1), games: x.games, need: SEASON_MIN, peak: x.peak, owed: x.owed, owned: x.owned };
}

async function guildNames(db) {
  const names = Object.fromEntries(GUILDS.map((g) => [g.id, g.name]));
  (await db.prepare("SELECT id, name FROM guilds").all()).results.forEach((g) => { names[g.id] = g.name; });
  return names;
}

export async function territory(db, w, t, now) {
  const wk = weekOf(now);
  const rows = (await db.prepare("SELECT sector, guild, pts FROM war WHERE wk = ?").bind(wk).all()).results;
  const map = warMap(w, rows, wk, now, await guildNames(db));
  return { held: t.guild ? map.filter((m) => m.owner === t.guild).map((m) => m.s) : [], map: map.map(({ pts, ...m }) => ({ ...m, mine: pts[t.guild] || 0 })) };
}

function botIsland(r) {
  const n = Math.min(9, 1 + Math.floor(r.best / 3));
  const b = {};
  BUILDINGS.slice().sort((p, q) => hash(r.tag + p) - hash(r.tag + q)).slice(0, n).forEach((k) => { b[k] = 1 + Math.floor(hash(r.tag + k + "n") * (1 + r.best / 4)); });
  return { b, decor: botDecor(r.tag), show: r.team.slice(0, 4).map((m) => m.species), gen: r.gen, likes: Math.floor(r.minutes / 25 + hash(r.tag) * 6) };
}

async function once(db, k, now) {
  return (await db.prepare("INSERT OR IGNORE INTO taken (k, at) VALUES (?, ?)").bind(k, now).run()).meta.changes > 0;
}

// AI tamers challenge your defense and borrow your lead while you're away.
async function whileAway(c) {
  const { db, me, x, w, now, send } = c;
  const gap = now - x.def_at;
  if (gap < 60 * MIN || !w.self.team.length) return;
  const res = await db.prepare("UPDATE plus SET def_at = ? WHERE id = ? AND def_at = ?").bind(now, me.id, x.def_at).run();
  if (!res.meta.changes) return;
  const gapOf = (b) => Math.abs(Math.log((b.power + 10) / (w.self.power + 10)));
  const near = w.bots.slice().sort((a, b) => gapOf(a) - gapOf(b)).slice(0, 8).sort((a, b) => hash(a.tag + now) - hash(b.tag + now));
  const count = Math.min(near.length, 3, Math.floor(gap / (60 * MIN)));
  const ops = [];
  for (let i = 0; i < count; i += 1) {
    const foe = near[i];
    const won = Math.random() < w.self.power / (w.self.power + foe.power);
    const at = x.def_at + Math.floor((gap * (i + 0.5)) / count);
    ops.push(logDuel(db, me.id, foe, "def", won, 0, replay(w.self.team, foe.team, won, foe.tag + at), at));
  }
  if (ops.length) await db.batch(ops);
  const tags = await c.friendTags();
  const f = tags.map(c.find).find((r) => r && r.ai && hash(r.tag + Math.floor(now / DAY)) < 0.7);
  if (f && (await once(db, `lent:${me.id}:${Math.floor(now / DAY)}`, now))) await send(db, me.id, f.name, "lent", { ai: true, mon: w.self.team[0].species }, now);
}

export async function handlePlus(c) {
  const { db, me, t, x, w, route, post, body, url, now, json, allow, find, idOf, friendTags, send } = c;
  const day = Math.floor(now / DAY);
  const wk = weekOf(now);
  const err = (m, s = 400) => json({ error: m }, s);

  if (route === "season/claim" && post) {
    if (x.owed < 0) return err("Nothing to claim.");
    const owned = [...new Set([...x.owned, ...Array.from({ length: x.owed + 1 }, (_, i) => 10 + i)])];
    const res = await db.prepare("UPDATE plus SET owed = -1, owned = ? WHERE id = ? AND owed >= 0").bind(JSON.stringify(owned), me.id).run();
    return res.meta.changes ? json({ tier: x.owed }) : err("Nothing to claim.");
  }

  if (route === "war") return json({ ...(await territory(db, w, t, now)), ready: now - x.push_at >= 10 * MIN, guild: t.guild });
  if (route === "war/push" && post) {
    if (!t.guild) return err("Join a guild first.");
    if (now - x.push_at < 10 * MIN) return err("Your squad is regrouping.", 429);
    const s = int(body.s, 0, 5);
    const pts = Math.round(80 + Math.min(120, t.best * 4));
    const res = await db.prepare("UPDATE plus SET push_at = ? WHERE id = ? AND push_at = ?").bind(now, me.id, x.push_at).run();
    if (!res.meta.changes) return err("Your squad is regrouping.", 429);
    await db.batch([
      db.prepare("INSERT INTO war (wk, sector, guild, pts) VALUES (?, ?, ?, ?) ON CONFLICT(wk, sector, guild) DO UPDATE SET pts = pts + excluded.pts").bind(wk, s, t.guild, pts),
      db.prepare("DELETE FROM war WHERE wk < ?").bind(wk - 2),
    ]);
    return json({ pts });
  }

  // ---- Ranked duels with tickets ----
  if (route === "duel/start" && post) {
    const cup = body.tourney ? await tourneyFoe(db, me, now) : null;
    if (body.tourney && !cup) return err("You have no tournament match waiting.");
    const foe = find(cup ? cup.tag : body.tag);
    if (!foe || foe.tag === me.tag || !foe.team.length) return err("That tamer wasn't found.", 404);
    const mine = w.self.team;
    if (!mine.length) return err("Your team can't enter ranked duels.");
    if (x.ticket) {
      // Walking away from a started duel counts as a loss.
      const old = JSON.parse(x.ticket);
      const res = await db.prepare("UPDATE plus SET ticket = '' WHERE id = ? AND ticket = ?").bind(me.id, x.ticket).run();
      if (res.meta.changes && old.round !== undefined) {
        await tourneyResult(db, me, old.round, false, now);
        if (cup) return err("Your abandoned tournament match counted as a loss.", 409);
      }
      if (res.meta.changes && old.rated) {
        await db.prepare("UPDATE tamers SET rating = MAX(100, rating - 10) WHERE id = ?").bind(me.id).run();
        t.rating = Math.max(100, t.rating - 10);
      }
    }
    const rated = !cup && (await allow(db, `rk:${me.id}:${foe.tag}`, 2, now)) && (await allow(db, "rk:" + me.id, 15, now));
    const ticket = { id: crypto.randomUUID(), foe: foe.tag, at: now, rated, mine, theirs: foe.team, revenge: int(body.revenge, 0, 1e12), round: cup ? cup.round : undefined };
    await db.prepare("UPDATE plus SET ticket = ? WHERE id = ?").bind(JSON.stringify(ticket), me.id).run();
    return json({ id: ticket.id, rated, team: foe.team });
  }
  if (route === "ranked" && post) {
    const tk = x.ticket ? JSON.parse(x.ticket) : null;
    if (!tk || tk.id !== body.id) return err("This duel has expired. Refresh the page and try again.", 409);
    const res = await db.prepare("UPDATE plus SET ticket = '' WHERE id = ? AND ticket = ?").bind(me.id, x.ticket).run();
    if (!res.meta.changes) return err("This duel was already scored.", 409);
    const foe = find(tk.foe);
    if (!foe) return err("That tamer wasn't found.", 404);
    const mine = teamPower(tk.mine);
    const theirs = teamPower(tk.theirs);
    const secs = (now - tk.at) / 1000;
    // Fastest plausible clear: each foe has 20s of health, and bursts and taps can roughly quadruple damage.
    const fastest = Math.max(0.5, ((theirs * 20) / mine) / 8);
    let won = !!body.won;
    let rejected = false;
    if (won && (mine * 3 < theirs || secs < fastest || secs > 60 * 15)) { won = false; rejected = true; }
    if (rejected) await db.prepare("UPDATE plus SET flags = flags + 1 WHERE id = ?").bind(me.id).run();
    if (tk.round !== undefined) await tourneyResult(db, me, tk.round, won, now);
    const expect = 1 / (1 + Math.pow(10, (foe.rating - t.rating) / 400));
    const delta = tk.rated ? Math.round(32 * ((won ? 1 : 0) - expect)) : 0;
    const rating = Math.max(100, t.rating + delta);
    const ops = [logDuel(db, me.id, foe, "att", won, delta, replay(tk.mine, tk.theirs, won, tk.id), now)];
    if (tk.rated) {
      ops.push(db.prepare("UPDATE tamers SET rating = ?, cup = cup + ? WHERE id = ?").bind(rating, won && c.cupId === "duel" ? 10 : 0, me.id));
      ops.push(db.prepare("UPDATE plus SET games = games + 1, peak = MAX(peak, ?) WHERE id = ?").bind(rating, me.id));
      if (won) ops.push(db.prepare("UPDATE players SET wins = wins + 1 WHERE id = ?").bind(me.id));
    }
    if (tk.revenge && won) ops.push(db.prepare("UPDATE duels SET avenged = 1 WHERE n = ? AND owner = ? AND foe = ?").bind(tk.revenge, me.id, foe.tag));
    if (!foe.ai) {
      const fid = await idOf(foe.tag);
      ops.push(logDuel(db, fid, w.self, "def", !won, 0, replay(tk.theirs, tk.mine, !won, tk.id + "d"), now));
      await send(db, fid, me.name, "duel", { won: !won }, now);
    }
    ops.push(db.prepare("DELETE FROM duels WHERE owner = ? AND n NOT IN (SELECT n FROM duels WHERE owner = ? ORDER BY n DESC LIMIT 30)").bind(me.id, me.id));
    await db.batch(ops);
    return json({ delta, rating, won, rejected, capped: !tk.rated, tourney: tk.round !== undefined });
  }
  if (route === "history") {
    await whileAway(c);
    const rows = (await db.prepare("SELECT n, foe, name, ai, side, won, delta, avenged, at FROM duels WHERE owner = ? ORDER BY at DESC LIMIT 15").bind(me.id).all()).results;
    return json({ rows: rows.map((r) => ({ ...r, ai: !!r.ai, won: !!r.won, avenged: !!r.avenged })) });
  }
  if (route === "replay") {
    const r = await db.prepare("SELECT name, won, replay FROM duels WHERE n = ? AND owner = ?").bind(int(url.searchParams.get("n"), 0, 1e12), me.id).first();
    return r ? json({ name: r.name, won: !!r.won, ...JSON.parse(r.replay) }) : err("Replay not found.", 404);
  }

  // ---- Live duels ----
  if (route === "live/new" && post) {
    const foe = find(body.tag);
    if (!foe || foe.tag === me.tag) return err("That tamer wasn't found.", 404);
    if (!(await friendTags()).includes(foe.tag)) return err("Add them as a friend first.");
    if (!w.self.team.length || !foe.team.length) return err("Both tamers need a team.");
    if (!foe.ai && !foe.online) return err("That friend is offline.");
    if (!(await allow(db, "live:" + me.id, 40, now))) return err("Daily live duel limit reached.", 429);
    const g = { a: liveSide(w.self), b: liveSide(foe), start: foe.ai ? now : 0, clock: now };
    const row = { id: crypto.randomUUID().slice(0, 12), state: foe.ai ? "on" : "wait" };
    await db.batch([
      db.prepare("DELETE FROM live WHERE at < ? OR (a = ? AND state = 'wait')").bind(now - 10 * MIN, me.id),
      db.prepare("INSERT INTO live (id, a, b, state, body, at) VALUES (?, ?, ?, ?, ?, ?)").bind(row.id, me.id, foe.ai ? "" : await idOf(foe.tag), row.state, JSON.stringify(g), now),
    ]);
    return json(liveView(row, g, me.tag));
  }
  if (route === "live" && post) {
    for (let i = 0; i < 4; i += 1) {
      const row = await db.prepare("SELECT * FROM live WHERE id = ? AND (a = ? OR b = ?)").bind(String(body.id), me.id, me.id).first();
      if (!row) return err("That duel has ended.", 404);
      const g = JSON.parse(row.body);
      const host = row.a === me.id;
      let state = row.state;
      if (state === "wait") {
        if (now - row.at > 60000 || body.act === "quit") state = "off";
        else if (!host && body.act === "accept") { state = "on"; g.start = g.clock = now; }
      } else if (state === "on") {
        liveStep(g, now);
        if (!g.winner) {
          const [f, o] = host ? [g.a, g.b] : [g.b, g.a];
          if (body.act === "quit") { f.hp = 0; g.winner = o.tag; } else if (body.act) liveAct(g, f, o, body.act, now);
        }
        if (g.winner) state = "done";
      }
      if (state === row.state && (state !== "on")) return json(liveView(row, g, me.tag));
      const res = await db.prepare("UPDATE live SET state = ?, body = ?, rev = rev + 1 WHERE id = ? AND rev = ?").bind(state, JSON.stringify(g), row.id, row.rev).run();
      if (res.meta.changes) return json(liveView({ ...row, state }, g, me.tag));
    }
    return err("Busy. Try again.", 409);
  }

  // ---- Lending ----
  if (route === "borrow" && post) {
    const f = find(body.tag);
    if (!f || !(await friendTags()).includes(f.tag)) return err("You can only borrow from friends.");
    const mon = f.team.slice().sort((a, b) => power(b) - power(a))[0];
    if (!mon) return err("That friend has no Digimon to lend.");
    if (!(await allow(db, `borrow:${me.id}:${f.tag}`, 1, now))) return err("You already borrowed from them today.", 429);
    if (!(await allow(db, "borrow:" + me.id, 5, now))) return err("Five borrows a day at most.", 429);
    if (!f.ai) await send(db, await idOf(f.tag), me.name, "lent", { mon: mon.species }, now);
    return json({ mon, by: f.name });
  }

  // ---- Cards and islands ----
  if (route === "card" && post) {
    const frame = int(body.frame, 0, 99);
    const title = int(body.title, 0, 99);
    if (!freeOr(frame, x.owned) || !freeOr(title, x.owned)) return err("That reward is still locked.");
    const avatar = typeof body.avatar === "string" && /^[a-z0-9]{2,60}$/.test(body.avatar) ? body.avatar : "";
    await db.prepare("UPDATE plus SET card = ? WHERE id = ?").bind(JSON.stringify({ frame, title, motto: int(body.motto, 0, 7), color: int(body.color, 0, 5), avatar }), me.id).run();
    return json({ ok: true });
  }
  if (route === "visit") {
    const r = find(url.searchParams.get("tag") || me.tag);
    if (!r) return err("No tamer has that tag.", 404);
    let card;
    let island;
    let likes;
    let wins = 0;
    if (r.ai) {
      const tier = tierOf(r.lastRating);
      const vet = r.gen > 2;
      card = { frame: vet ? 10 + tier : Math.floor(hash(r.tag + "f") * 3), title: vet ? 10 + tier : Math.floor(hash(r.tag + "t") * 3), motto: Math.floor(hash(r.tag + "m") * 8), color: Math.floor(hash(r.tag + "c") * 6), avatar: r.team[0].species };
      island = botIsland(r);
      likes = island.likes;
      wins = Math.floor(r.minutes / 20);
    } else {
      const id = r.tag === me.tag ? me.id : await idOf(r.tag);
      const o = (await db.prepare("SELECT x.card, x.island, x.likes, p.wins FROM players p LEFT JOIN plus x ON x.id = p.id WHERE p.id = ?").bind(id).first()) || {};
      card = JSON.parse(o.card || "{}");
      island = JSON.parse(o.island || "{}");
      likes = o.likes || 0;
      wins = o.wins || 0;
    }
    const liked = !!(await db.prepare("SELECT k FROM taken WHERE k = ?").bind(`like:${me.id}:${r.tag}`).first());
    if (r.ai && liked) likes += 1;
    const names = await guildNames(db);
    return json({ ...c.card(r), card, island, likes, liked, wins, found: r.found, guildName: names[r.guild] || "", self: r.tag === me.tag, friend: (await friendTags()).includes(r.tag) });
  }
  if (route === "like" && post) {
    const r = find(body.tag);
    if (!r || r.tag === me.tag) return err("You can't like that island.");
    if (!(await allow(db, "like:" + me.id, 30, now))) return err("Daily like limit reached.", 429);
    if (!(await once(db, `like:${me.id}:${r.tag}`, now))) return err("Already liked.");
    if (!r.ai) {
      const id = await idOf(r.tag);
      await db.prepare("UPDATE plus SET likes = likes + 1 WHERE id = ?").bind(id).run();
      await send(db, id, me.name, "like", {}, now);
    }
    return json({ ok: true });
  }

  // ---- Notifications ----
  if (route === "ping") {
    await whileAway(c);
    await db.prepare("UPDATE tamers SET seen = ? WHERE id = ?").bind(now, me.id).run();
    const m = await db.prepare("SELECT MAX(n) AS n, COUNT(*) AS c, SUM(kind = 'gift') AS g FROM mail WHERE dest = ?").bind(me.id).first();
    const d = await db.prepare("SELECT MAX(n) AS n FROM duels WHERE owner = ? AND side = 'def'").bind(me.id).first();
    const inv = await db.prepare("SELECT id, body FROM live WHERE b = ? AND state = 'wait' AND at > ? ORDER BY at DESC LIMIT 1").bind(me.id, now - 60000).first();
    const rank = w.all.filter((r) => r.best > w.self.best).length + 1;
    const above = w.all.filter((r) => r.best > w.self.best).sort((a, b) => a.best - b.best)[0];
    return json({ mail: m.n || 0, count: m.c, gifts: m.g || 0, def: d.n || 0, rank, above: above ? above.name : "", coop: await coopInvite(db, me.tag, now), wish: await wishHits(db, me, (url.searchParams.get("wish") || "").split(",")), perks: await guildPerks(db, t, w), invite: inv ? { id: inv.id, name: JSON.parse(inv.body).a.name } : null, held: t.guild ? (await territory(db, w, t, now)).held : [] });
  }
  return handleMore(c);
}
