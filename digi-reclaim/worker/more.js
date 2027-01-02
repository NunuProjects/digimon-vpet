// Weekly tournaments, live co-op raids, and nemeses.
import { hash, weekOf, seasonOf, seasonStart } from "./ai.js";

const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));
export const DECOR = ["tree", "pine", "flower", "lamp", "bench", "fountain", "path", "statue", "tent", "pond", "flag", "crystal", "snowman", "pumpkin", "blossom", "torch"];
export function cleanDecor(list) {
  return (Array.isArray(list) ? list : []).slice(0, 30).filter((d) => Array.isArray(d) && DECOR.includes(d[0])).map(([k, x, y]) => [k, Math.round(num(x, 5, 95)), Math.round(num(y, 15, 92))]);
}
export function botDecor(tag) {
  return Array.from({ length: 3 + Math.floor(hash(tag + "dn") * 6) }, (_, i) => [DECOR[Math.floor(hash(tag + "d" + i) * 12)], Math.round(15 + hash(tag + "x" + i) * 70), Math.round(25 + hash(tag + "y" + i) * 60)]);
}

export const MORE_TABLES = [
  "CREATE TABLE IF NOT EXISTS community (season INTEGER NOT NULL, owner TEXT NOT NULL, pts INTEGER NOT NULL, got INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (season, owner))",
  "CREATE TABLE IF NOT EXISTS speedrun (owner TEXT PRIMARY KEY, id TEXT NOT NULL, at INTEGER NOT NULL, cat TEXT NOT NULL, done INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS speedbest (owner TEXT NOT NULL, cat TEXT NOT NULL, secs INTEGER NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (owner, cat))",
  "CREATE TABLE IF NOT EXISTS gbase (guild TEXT NOT NULL, b TEXT NOT NULL, pts INTEGER NOT NULL, PRIMARY KEY (guild, b))",
  "CREATE TABLE IF NOT EXISTS gdonor (guild TEXT NOT NULL, owner TEXT NOT NULL, pts INTEGER NOT NULL, PRIMARY KEY (guild, owner))",
  "CREATE TABLE IF NOT EXISTS tourney (owner TEXT NOT NULL, wk INTEGER NOT NULL, body TEXT NOT NULL, PRIMARY KEY (owner, wk))",
  "CREATE TABLE IF NOT EXISTS coop (id TEXT PRIMARY KEY, state TEXT NOT NULL, body TEXT NOT NULL, rev INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS coopm (pid TEXT PRIMARY KEY, room TEXT NOT NULL, at INTEGER NOT NULL)",
  "CREATE TABLE IF NOT EXISTS nemesis (owner TEXT PRIMARY KEY, foe TEXT NOT NULL, ahead INTEGER NOT NULL, paid INTEGER NOT NULL DEFAULT 0, wins INTEGER NOT NULL DEFAULT 0)",
];

// ---- Tournament ----
const entrant = (r) => ({ tag: r.tag, name: r.name, ai: !!r.ai, power: r.power, lead: r.team[0].species });
function bracket(w, me, wk) {
  const gap = (r) => Math.abs(Math.log((r.power + 10) / (w.self.power + 10)));
  const pool = w.all.filter((r) => r.tag !== me.tag && r.team.length && r.power > 0).sort((a, b) => gap(a) - gap(b));
  const mix = (l) => l.sort((a, b) => hash(a.tag + wk + me.tag) - hash(b.tag + wk + me.tag));
  // Real players near your level get up to three seats.
  const humans = mix(pool.filter((r) => !r.ai && gap(r) < 1.5).slice(0, 8)).slice(0, 3);
  const bots = mix(pool.filter((r) => r.ai).slice(0, 12));
  const list = [w.self, ...humans, ...bots].slice(0, 8).map(entrant);
  return { round: 0, rounds: [list], out: false, done: false, claimed: false, place: 0 };
}
function advance(b, won, wk) {
  const cur = b.rounds[b.round];
  const next = [];
  for (let i = 0; i < cur.length; i += 2) {
    const [x, y] = [cur[i], cur[i + 1]];
    if (i === 0 && !b.out) next.push(won ? x : y);
    else next.push(hash(`${wk}${x.tag}${y.tag}`) < x.power / (x.power + y.power) ? x : y);
  }
  if (!b.out && !won) { b.out = true; b.place = [8, 4, 2][b.round]; }
  b.rounds.push(next);
  b.round += 1;
  if (b.round === 3) { b.done = true; if (!b.out) b.place = 1; }
  else if (b.out) advance(b, false, wk);
}
export async function tourneyFoe(db, me, now) {
  const row = await db.prepare("SELECT body FROM tourney WHERE owner = ? AND wk = ?").bind(me.id, weekOf(now)).first();
  if (!row) return null;
  const b = JSON.parse(row.body);
  return b.done ? null : { tag: b.rounds[b.round][1].tag, round: b.round };
}
export async function tourneyResult(db, me, round, won, now) {
  const wk = weekOf(now);
  const row = await db.prepare("SELECT body FROM tourney WHERE owner = ? AND wk = ?").bind(me.id, wk).first();
  if (!row) return;
  const b = JSON.parse(row.body);
  if (b.done || b.round !== round) return;
  advance(b, won, wk);
  await db.prepare("UPDATE tourney SET body = ? WHERE owner = ? AND wk = ? AND body = ?").bind(JSON.stringify(b), me.id, wk, row.body).run();
}

// ---- Co-op raid ----
const LOBBY = 15000;
const FIGHT = 60000;
const member = (r) => ({ tag: r.tag, name: r.name, ai: !!r.ai, lead: r.team[0].species, hp: 100, dmg: 0, charge: 20, hit: 0, gd: 0, guard: 0, down: 0, claimed: false });
const bossMax = (g) => 420 * g.m.length;
function coopHit(g, m, mult) {
  const d = 5 * mult * (0.85 + Math.random() * 0.3);
  m.dmg += d;
  g.hp = Math.max(0, g.hp - d);
}
function coopAct(g, m, act, now) {
  if (m.hp <= 0) return;
  if (act === "hit" && now - m.hit >= 600) { m.hit = now; m.charge = Math.min(100, m.charge + 7); coopHit(g, m, 1); }
  if (act === "special" && m.charge >= 100) { m.charge = 0; coopHit(g, m, 5); g.last = { by: m.name, k: "special" }; }
  if (act === "guard" && now - m.gd >= 6000) { m.gd = now; m.guard = now + 3000; }
}
function coopStart(g, w, now) {
  const fill = w.bots.filter((b) => b.team.length).sort((a, b) => hash(a.tag + now) - hash(b.tag + now));
  while (g.m.length < 4 && fill.length) { const b = fill.shift(); if (!g.m.some((m) => m.tag === b.tag)) g.m.push(member(b)); }
  g.start = g.clock = now;
  g.max = g.hp = bossMax(g);
  g.slam = now + 8000;
}
function coopStep(g, now) {
  const end = Math.min(now, g.start + FIGHT);
  while (g.clock + 500 <= end && g.hp > 0) {
    g.clock += 500;
    for (const m of g.m) {
      if (m.hp <= 0) { if (g.clock >= m.down) m.hp = 50; continue; }
      m.charge = Math.min(100, m.charge + 2);
      coopHit(g, m, 0.15);
      if (m.ai) {
        if (g.slam - g.clock < 1500 && Math.random() < 0.5) coopAct(g, m, "guard", g.clock);
        if (m.charge >= 100) coopAct(g, m, "special", g.clock);
        else if (Math.random() < 0.5) coopAct(g, m, "hit", g.clock);
      }
    }
    if (g.clock >= g.slam && g.hp > 0) {
      g.slam = g.clock + (g.hp < g.max / 2 ? 6000 : 8000);
      g.last = { k: "slam" };
      for (const m of g.m) {
        if (m.hp <= 0) continue;
        m.hp = Math.max(0, m.hp - (m.guard > g.clock ? 5 : 35));
        if (m.hp <= 0) m.down = g.clock + 6000;
      }
    }
  }
  if (g.hp <= 0 || now >= g.start + FIGHT) { g.over = true; g.won = g.hp <= 0; }
}
function coopView(id, state, g, tag, now) {
  return {
    id, state, won: !!g.won, hp: g.max ? g.hp / g.max : 1, boss: g.boss,
    left: Math.max(0, Math.ceil(((state === "wait" ? g.open + LOBBY : g.start + FIGHT) - now) / 1000)),
    slam: state === "on" ? Math.max(0, (g.slam - now) / 1000) : 0, last: g.last || null,
    m: g.m.map((m) => ({ name: m.name, ai: m.ai, lead: m.lead, hp: Math.ceil(m.hp), dmg: Math.round(m.dmg), charge: Math.floor(m.charge), guard: m.guard > now, guardIn: Math.max(0, Math.ceil((m.gd + 6000 - now) / 1000)), me: m.tag === tag })),
  };
}

export async function handleMore(c) {
  const { db, me, w, route, post, body, now, json, allow, find, idOf, friendTags, send } = c;
  const wk = weekOf(now);
  const day = Math.floor(now / 86400000);
  const err = (m, s = 400) => json({ error: m }, s);

  if (route === "tourney") {
    const row = await db.prepare("SELECT body FROM tourney WHERE owner = ? AND wk = ?").bind(me.id, wk).first();
    return json({ b: row ? JSON.parse(row.body) : null, ends: (wk * 7 + 4) * 86400000 });
  }
  if (route === "tourney/join" && post) {
    if (!w.self.team.length) return err("You need a team to enter.");
    const b = bracket(w, me, wk);
    if (b.rounds[0].length < 8) return err("Not enough entrants yet.");
    await db.batch([
      db.prepare("INSERT OR IGNORE INTO tourney (owner, wk, body) VALUES (?, ?, ?)").bind(me.id, wk, JSON.stringify(b)),
      db.prepare("DELETE FROM tourney WHERE wk < ?").bind(wk - 2),
    ]);
    return json({ ok: true });
  }
  if (route === "tourney/claim" && post) {
    const row = await db.prepare("SELECT body FROM tourney WHERE owner = ? AND wk = ?").bind(me.id, wk).first();
    const b = row && JSON.parse(row.body);
    if (!b || !b.done || b.claimed) return err("Nothing to claim.");
    b.claimed = true;
    const res = await db.prepare("UPDATE tourney SET body = ? WHERE owner = ? AND wk = ? AND body = ?").bind(JSON.stringify(b), me.id, wk, row.body).run();
    return res.meta.changes ? json({ place: b.place }) : err("Nothing to claim.");
  }

  if (route === "coop/join" && post) {
    if (!w.self.team.length) return err("You need a team to raid.");
    const cur = await db.prepare("SELECT c.id, c.state FROM coopm m JOIN coop c ON c.id = m.room WHERE m.pid = ? AND c.state != 'done' AND c.at > ?").bind(me.id, now - 120000).first();
    if (cur) return json({ id: cur.id });
    if (!(await allow(db, "coop:" + me.id, 20, now))) return err("Daily co-op limit reached.", 429);
    await db.batch([db.prepare("DELETE FROM coop WHERE at < ?").bind(now - 600000), db.prepare("DELETE FROM coopm WHERE at < ?").bind(now - 600000)]);
    const open = (await db.prepare("SELECT * FROM coop WHERE state = 'wait' AND at > ? ORDER BY at LIMIT 5").bind(now - LOBBY + 2000).all()).results;
    const wanted = body.room ? open.filter((r) => r.id === body.room) : open;
    for (const r of wanted) {
      const g = JSON.parse(r.body);
      if (g.m.length >= 4) continue;
      g.m.push(member(w.self));
      const res = await db.prepare("UPDATE coop SET body = ?, rev = rev + 1 WHERE id = ? AND rev = ?").bind(JSON.stringify(g), r.id, r.rev).run();
      if (res.meta.changes) { await db.prepare("INSERT OR REPLACE INTO coopm (pid, room, at) VALUES (?, ?, ?)").bind(me.id, r.id, now).run(); return json({ id: r.id }); }
    }
    const id = crypto.randomUUID().slice(0, 12);
    const g = { m: [member(w.self)], open: now, boss: Math.floor(Math.random() * 8) };
    await db.batch([
      db.prepare("INSERT INTO coop (id, state, body, at) VALUES (?, 'wait', ?, ?)").bind(id, JSON.stringify(g), now),
      db.prepare("INSERT OR REPLACE INTO coopm (pid, room, at) VALUES (?, ?, ?)").bind(me.id, id, now),
    ]);
    const pals = (await friendTags()).map(find).filter((f) => f && !f.ai && f.online).slice(0, 5);
    for (const f of pals) await db.prepare("INSERT OR REPLACE INTO taken (k, at) VALUES (?, ?)").bind(`ci:${f.tag}:${id}:${me.name}`, now).run();
    await db.prepare("DELETE FROM taken WHERE k >= 'ci:' AND k < 'ci;' AND at < ?").bind(now - 60000).run();
    return json({ id });
  }
  if (route === "coop" && post) {
    const seat = await db.prepare("SELECT room FROM coopm WHERE pid = ?").bind(me.id).first();
    if (!seat || seat.room !== body.id) return err("That raid has ended.", 404);
    for (let i = 0; i < 6; i += 1) {
      const row = await db.prepare("SELECT * FROM coop WHERE id = ?").bind(seat.room).first();
      if (!row) return err("That raid has ended.", 404);
      const g = JSON.parse(row.body);
      const m = g.m.find((x) => x.tag === me.tag);
      let state = row.state;
      let reward = null;
      if (state === "wait" && (now >= g.open + LOBBY || g.m.length >= 4 || body.act === "start")) { coopStart(g, w, now); state = "on"; }
      else if (state === "on") { coopStep(g, now); if (!g.over && body.act) coopAct(g, m, body.act, now); if (g.over) state = "done"; }
      if (state === "done" && !m.claimed) { m.claimed = true; reward = { won: g.won, share: Math.round((1 - g.hp / g.max) * 100) }; }
      if (state === row.state && state !== "on" && !reward) return json(coopView(row.id, state, g, me.tag, now));
      const res = await db.prepare("UPDATE coop SET state = ?, body = ?, rev = rev + 1 WHERE id = ? AND rev = ?").bind(state, JSON.stringify(g), row.id, row.rev).run();
      if (res.meta.changes) {
        if (reward && !(await allow(db, "coopr:" + me.id, 5, now))) reward = { capped: true };
        return json({ ...coopView(row.id, state, g, me.tag, now), reward });
      }
    }
    return err("Busy. Try again.", 409);
  }

  if (route === "nemesis" || (route === "nemesis/claim" && post)) {
    let n = await db.prepare("SELECT * FROM nemesis WHERE owner = ?").bind(me.id).first();
    let foe = n && find(n.foe);
    const assign = async (wins) => {
      const others = w.all.filter((r) => r.tag !== me.tag && (!n || r.tag !== n.foe));
      const above = others.filter((r) => r.best > w.self.best).sort((a, b) => a.best - b.best || a.ai - b.ai);
      foe = above[0] || others.sort((a, b) => b.best - a.best)[0];
      if (!foe) return;
      n = { foe: foe.tag, ahead: w.self.best > foe.best ? 1 : 0, paid: n ? n.paid : 0, wins };
      await db.prepare("INSERT OR REPLACE INTO nemesis (owner, foe, ahead, paid, wins) VALUES (?, ?, ?, ?, ?)").bind(me.id, n.foe, n.ahead, n.paid, wins).run();
    };
    if (!foe) await assign(n ? n.wins : 0);
    if (!foe) return json({ foe: null });
    const passed = !n.ahead && w.self.best > foe.best;
    if (post) {
      if (!passed) return err("Pass your nemesis first.");
      if (n.paid === day) return err("One nemesis bounty per day.", 429);
      const res = await db.prepare("UPDATE nemesis SET paid = ?, wins = wins + 1 WHERE owner = ? AND paid != ?").bind(day, me.id, day).run();
      if (!res.meta.changes) return err("Already claimed.");
      if (!foe.ai) await send(db, await idOf(foe.tag), me.name, "passed", {}, now);
      n.paid = day;
      await assign(n.wins + 1);
      return json({ ok: true });
    }
    // A nemesis you've fallen behind becomes a target again.
    if (n.ahead && w.self.best <= foe.best) await db.prepare("UPDATE nemesis SET ahead = 0 WHERE owner = ?").bind(me.id).run();
    return json({ foe: c.card(foe), mine: w.self.best, passed, ready: passed && n.paid !== day, wins: n.wins });
  }
  return handleExtra(c);
}

export async function coopInvite(db, tag, now) {
  const r = await db.prepare("SELECT k FROM taken WHERE k >= ? AND k < ? AND at > ? ORDER BY at DESC LIMIT 1").bind(`ci:${tag}:`, `ci:${tag};`, now - LOBBY).first();
  if (!r) return null;
  const [, , id, name] = r.k.split(":");
  return { id, name };
}

// ---- Community goals, speedruns, guild bases, wishlist ----
const GOALS = [["wins", "Win battles together", 1000000, 12], ["bosses", "Defeat bosses together", 60000, 0.7], ["recruits", "Recruit Digimon together", 30000, 0.35], ["specials", "Use Special moves together", 400000, 5]];
const GBASE = { hall: 5, forge: 5, vault: 5, library: 5, beacon: 5 };
const gCost = (lv) => 400 * (lv + 1) * (lv + 1);
const gLevel = (pts, max) => { let lv = 0; while (lv < max && pts >= gCost(lv)) { pts -= gCost(lv); lv += 1; } return { lv, into: pts, need: lv < max ? gCost(lv) : 0 }; };
const SPEED_MIN = 15 * 60;

async function community(db, now) {
  const s = seasonOf(now);
  const [k, name, goal, rate] = GOALS[s % GOALS.length];
  const start = seasonStart(s);
  const ends = seasonStart(s + 1);
  // The wider AI population carries most of the goal, leaving the rest to players.
  const frac = (now - start) / (ends - start);
  const row = await db.prepare("SELECT SUM(pts) AS n, COUNT(*) AS c FROM community WHERE season = ?").bind(s).first();
  return { s, k, name, goal, rate, ends, total: Math.floor(goal * 0.9 * frac + (row.n || 0)), players: row.c || 0 };
}
async function guildBase(db, t, w) {
  const rows = (await db.prepare("SELECT b, pts FROM gbase WHERE guild = ?").bind(t.guild).all()).results;
  const ai = w.bots.filter((b) => b.guild === t.guild);
  const aiPts = ai.reduce((s, b) => s + b.minutes, 0) * 1.5;
  return Object.fromEntries(Object.keys(GBASE).map((b, i) => {
    const r = rows.find((x) => x.b === b);
    const share = aiPts * (0.12 + hash(t.guild + b) * 0.16);
    return [b, { ...gLevel(Math.floor((r ? r.pts : 0) + share), GBASE[b]), max: GBASE[b] }];
  }));
}
export async function guildPerks(db, t, w) {
  if (!t.guild) return {};
  return Object.fromEntries(Object.entries(await guildBase(db, t, w)).map(([k, v]) => [k, v.lv]));
}
export async function wishHits(db, me, wish) {
  const list = (Array.isArray(wish) ? wish : []).filter((x) => typeof x === "string" && /^[a-z0-9]{2,60}$/.test(x)).slice(0, 20);
  if (!list.length) return [];
  const rows = (await db.prepare(`SELECT id, mon FROM market WHERE state = 'open' AND owner != ? AND json_extract(mon, '$.species') IN (${list.map(() => "?").join(",")}) LIMIT 5`).bind(me.id, ...list).all()).results;
  return rows.map((r) => ({ id: r.id, species: JSON.parse(r.mon).species }));
}

async function handleExtra(c) {
  const { db, me, t, w, route, post, body, now, json, allow } = c;
  const err = (m, s = 400) => json({ error: m }, s);
  if (route === "community" || route.startsWith("community/")) {
    const g = await community(db, now);
    let mine = await db.prepare("SELECT pts, got, at FROM community WHERE season = ? AND owner = ?").bind(g.s, me.id).first();
    if (!mine) { mine = { pts: 0, got: 0, at: now - 600000 }; await db.prepare("INSERT OR IGNORE INTO community (season, owner, pts, got, at) VALUES (?, ?, 0, 0, ?)").bind(g.s, me.id, mine.at).run(); }
    if (route === "community/add" && post && body.k === g.k) {
      const mins = Math.min(600, (now - mine.at) / 60000);
      const add = Math.floor(num(body.n, 0, Math.ceil(mins * g.rate * 3)));
      if (add > 0) {
        const res = await db.prepare("UPDATE community SET pts = pts + ?, at = ? WHERE season = ? AND owner = ? AND at = ?").bind(add, now, g.s, me.id, mine.at).run();
        if (res.meta.changes) { mine.pts += add; g.total += add; }
      }
      return json({ added: add });
    }
    const marks = Math.min(4, Math.floor((g.total / g.goal) * 4));
    const need = Math.ceil(g.rate * 10);
    if (route === "community/claim" && post) {
      if (marks <= mine.got || mine.pts < need) return err("Nothing to claim yet.");
      const res = await db.prepare("UPDATE community SET got = ? WHERE season = ? AND owner = ? AND got = ?").bind(marks, g.s, me.id, mine.got).run();
      return res.meta.changes ? json({ n: marks - mine.got }) : err("Already claimed.");
    }
    const top = (await db.prepare("SELECT p.name, c.pts FROM community c JOIN players p ON p.id = c.owner WHERE c.season = ? AND c.pts > 0 ORDER BY c.pts DESC LIMIT 5").bind(g.s).all()).results;
    return json({ ...g, total: Math.min(g.goal, g.total), mine: mine.pts, need, claim: mine.pts >= need ? Math.max(0, marks - mine.got) : 0, marks, top });
  }

  if (route === "speed/start" && post) {
    if (!(await allow(db, "speed:" + me.id, 20, now))) return err("Too many runs started today.", 429);
    const id = crypto.randomUUID();
    await db.prepare("INSERT OR REPLACE INTO speedrun (owner, id, at, cat, done) VALUES (?, ?, ?, ?, 0)").bind(me.id, id, now, body.cat === "ng" ? "ng" : "fresh").run();
    return json({ id });
  }
  if (route === "speed/finish" && post) {
    const r = await db.prepare("SELECT * FROM speedrun WHERE owner = ? AND id = ? AND done = 0").bind(me.id, String(body.id)).first();
    if (!r) return err("That run wasn't registered.");
    // The server's own clock is the authority on elapsed time.
    const real = Math.floor((now - r.at) / 1000);
    const floor = r.cat === "ng" ? 5 * 60 : SPEED_MIN;
    if (real < floor || t.best < 30) return err("That run couldn't be verified.", 403);
    const secs = Math.max(floor, Math.min(real, Math.max(Math.floor(num(body.secs, 0, 1e8)), Math.floor(real * 0.5))));
    await db.batch([
      db.prepare("UPDATE speedrun SET done = 1 WHERE owner = ?").bind(me.id),
      db.prepare("INSERT INTO speedbest (owner, cat, secs, at) VALUES (?, ?, ?, ?) ON CONFLICT(owner, cat) DO UPDATE SET secs = MIN(secs, excluded.secs)").bind(me.id, r.cat, secs, now),
    ]);
    return json({ secs });
  }
  if (route === "speed") {
    const out = {};
    for (const cat of ["fresh", "ng"]) {
      const rows = (await db.prepare("SELECT p.tag, p.name, s.secs FROM speedbest s JOIN players p ON p.id = s.owner WHERE s.cat = ? ORDER BY s.secs LIMIT 50").bind(cat).all()).results.map((r) => ({ ...r, ai: false }));
      w.bots.filter((b) => (cat === "ng" ? b.gen > 2 : b.best >= 30 || b.gen > 1)).forEach((b) => {
        const base = cat === "ng" ? 900 : 3300;
        rows.push({ tag: b.tag, name: b.name, ai: true, secs: Math.round(base * (0.8 + hash(b.tag + cat) * 1.4)) });
      });
      rows.sort((a, b) => a.secs - b.secs);
      const all = rows.map((r, i) => ({ ...r, rank: i + 1, me: r.tag === me.tag }));
      out[cat] = { top: all.slice(0, 10), me: all.find((r) => r.me) || null };
    }
    return json(out);
  }

  if (route === "gbase" || route === "gbase/give") {
    if (!t.guild) return err("Join a guild first.");
    if (route === "gbase/give" && post) {
      const b = String(body.b);
      if (!GBASE[b]) return err("Unknown building.");
      const cur = (await guildBase(db, t, w))[b];
      if (cur.lv >= cur.max) return err("That building is complete.");
      if (!(await allow(db, "give:" + me.id, 10, now))) return err("Ten donations a day at most.", 429);
      const pts = 100 + Math.min(100, t.best * 3);
      await db.batch([
        db.prepare("INSERT INTO gbase (guild, b, pts) VALUES (?, ?, ?) ON CONFLICT(guild, b) DO UPDATE SET pts = pts + excluded.pts").bind(t.guild, b, pts),
        db.prepare("INSERT INTO gdonor (guild, owner, pts) VALUES (?, ?, ?) ON CONFLICT(guild, owner) DO UPDATE SET pts = pts + excluded.pts").bind(t.guild, me.id, pts),
      ]);
      return json({ pts });
    }
    const donors = (await db.prepare("SELECT p.name, d.pts FROM gdonor d JOIN players p ON p.id = d.owner WHERE d.guild = ? ORDER BY d.pts DESC LIMIT 5").bind(t.guild).all()).results;
    return json({ b: await guildBase(db, t, w), donors });
  }
  return null;
}
