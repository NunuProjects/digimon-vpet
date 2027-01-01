import { cohortBots, botMarket, GUILDS, CHEERS, hash, weekOf } from "./ai.js";
import { VALID } from "./lines.js";

const STAGES = ["baby", "baby2", "rookie", "champion", "ultimate", "mega"];
const DAY = 86400000;
let valid = null;
export function realMon(m) {
  if (!valid) valid = STAGES.map((_, i) => new Set(VALID[i].split(",")));
  const i = STAGES.indexOf(m && m.stage);
  return i >= 0 && valid[i].has(m.species);
}

const CUPS = [
  { id: "slayer", name: "Slayer Cup", goal: "Win battles", per: 0.2 },
  { id: "boss", name: "Boss Rush Cup", goal: "Defeat bosses", per: 4 },
  { id: "recruit", name: "Recruiter Cup", goal: "Convert Digimon", per: 8 },
  { id: "duel", name: "Duelist Cup", goal: "Win duels", per: 10 },
];
const BOSS_HP = 20000;
const NAME = /^[A-Za-z0-9 _-]{3,16}$/;
const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Number(v) || 0));

export async function onlineTables(db) {
  await db.batch([
    "CREATE TABLE IF NOT EXISTS tamers (id TEXT PRIMARY KEY, born INTEGER NOT NULL, best INTEGER NOT NULL DEFAULT 0, depth INTEGER NOT NULL DEFAULT 0, found INTEGER NOT NULL DEFAULT 0, rating INTEGER NOT NULL DEFAULT 1000, wk INTEGER NOT NULL DEFAULT 0, cup INTEGER NOT NULL DEFAULT 0, dmg INTEGER NOT NULL DEFAULT 0, hit_at INTEGER NOT NULL DEFAULT 0, guild TEXT NOT NULL DEFAULT '', seen INTEGER NOT NULL DEFAULT 0, claimed INTEGER NOT NULL DEFAULT 0, last_wk INTEGER NOT NULL DEFAULT 0, last_rank INTEGER NOT NULL DEFAULT 0, sync_at INTEGER NOT NULL DEFAULT 0)",
    "CREATE TABLE IF NOT EXISTS friends (a TEXT NOT NULL, b TEXT NOT NULL, PRIMARY KEY (a, b))",
    "CREATE TABLE IF NOT EXISTS mail (n INTEGER PRIMARY KEY AUTOINCREMENT, dest TEXT NOT NULL, src TEXT NOT NULL, kind TEXT NOT NULL, body TEXT NOT NULL, at INTEGER NOT NULL)",
    "CREATE INDEX IF NOT EXISTS mail_dest ON mail(dest, n)",
    "CREATE TABLE IF NOT EXISTS guilds (id TEXT PRIMARY KEY, name TEXT UNIQUE NOT NULL, owner TEXT NOT NULL, at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS chat (n INTEGER PRIMARY KEY AUTOINCREMENT, guild TEXT NOT NULL, src TEXT NOT NULL, msg INTEGER NOT NULL, at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS market (id TEXT PRIMARY KEY, owner TEXT NOT NULL, mon TEXT NOT NULL, stage TEXT NOT NULL, state TEXT NOT NULL, back TEXT, at INTEGER NOT NULL)",
    "CREATE TABLE IF NOT EXISTS taken (k TEXT PRIMARY KEY, at INTEGER NOT NULL)",
  ].map((q) => db.prepare(q)));
}

async function tamer(db, id, now) {
  let t = await db.prepare("SELECT * FROM tamers WHERE id = ?").bind(id).first();
  if (!t) {
    await db.prepare("INSERT OR IGNORE INTO tamers (id, born, wk, seen, sync_at) VALUES (?, ?, ?, ?, ?)").bind(id, now, weekOf(now), now, now).run();
    t = await db.prepare("SELECT * FROM tamers WHERE id = ?").bind(id).first();
  }
  return t;
}

const pub = (r, wk, now) => ({
  tag: r.tag, ai: false, name: r.name, guild: r.guild || "", online: now - r.seen < 180000,
  depth: r.depth, best: Math.max(r.best, r.rift ? r.rift + 30 : 0), rift: r.rift, team: JSON.parse(r.team || "[]"), power: r.power,
  raid: r.pwk === wk ? r.raid : 0, cup: r.wk === wk ? r.cup : 0, week: r.wk === wk ? r.dmg : 0, rating: r.rating, found: r.found,
});
const SELECT = "SELECT p.id, p.tag, p.name, p.rift, p.wk AS pwk, p.raid, p.team, p.power, t.best, t.depth, t.found, t.rating, t.wk, t.cup, t.dmg, t.guild, t.seen, t.born FROM players p JOIN tamers t ON t.id = p.id";

async function world(db, me, t, now) {
  const wk = weekOf(now);
  const humans = (await db.prepare(SELECT + " ORDER BY t.seen DESC LIMIT 300").all()).results.map((r) => pub(r, wk, now));
  let self = humans.find((h) => h.tag === me.tag);
  if (!self) { self = pub(await db.prepare(SELECT + " WHERE p.id = ?").bind(me.id).first(), wk, now); humans.push(self); }
  const bots = cohortBots(me.tag, t.born, now);
  return { humans, bots, self, all: [...humans, ...bots] };
}

const BOARDS = { best: "best", raid: "raid", cup: "cup", rating: "rating", found: "found" };
function board(all, key, tag) {
  const rows = all.slice().sort((a, b) => b[key] - a[key] || (a.tag < b.tag ? -1 : 1));
  const at = rows.findIndex((r) => r.tag === tag);
  const view = (r, i) => ({ rank: i + 1, tag: r.tag, name: r.name, ai: r.ai, score: r[key], lead: r.team[0] ? r.team[0].species : "", me: r.tag === tag });
  return { total: rows.length, rank: at + 1, top: rows.slice(0, 10).map(view), near: at >= 10 ? rows.slice(Math.max(10, at - 2), at + 3).map((r) => view(r, rows.indexOf(r))) : [] };
}

function league(all, self) {
  // A 10-tamer bracket of the closest competitors this week.
  const others = all.filter((r) => r.tag !== self.tag).sort((a, b) => Math.abs(a.best - self.best) - Math.abs(b.best - self.best)).slice(0, 9);
  return [self, ...others].sort((a, b) => b.cup - a.cup).map((r, i) => ({ rank: i + 1, name: r.name, ai: r.ai, tag: r.tag, score: r.cup, me: r.tag === self.tag }));
}

async function send(db, dest, src, kind, body, now) {
  await db.prepare("INSERT INTO mail (dest, src, kind, body, at) VALUES (?, ?, ?, ?, ?)").bind(dest, src, kind, JSON.stringify(body), now).run();
}

export async function handleOnline(ctx) {
  const { db, me, route, post, body, url, now, json, allow, cleanMon } = ctx;
  await onlineTables(db);
  const wk = weekOf(now);
  const day = Math.floor(now / DAY);
  let t = await tamer(db, me.id, now);
  const clean = (m) => { const c = cleanMon(m); return c && realMon(c) ? c : null; };

  if (t.wk !== wk) {
    // Freeze last week's cup placing for the reward.
    const end = (t.wk * 7 + 4) * DAY - 1;
    const w = await world(db, me, t, end);
    const self = { ...w.self, cup: t.cup };
    const rank = t.cup > 0 ? league(w.all.filter((r) => r.tag !== me.tag), self).find((r) => r.me).rank : 0;
    await db.prepare("UPDATE tamers SET wk = ?, cup = 0, dmg = 0, last_wk = ?, last_rank = ? WHERE id = ? AND wk = ?").bind(wk, t.wk, rank, me.id, t.wk).run();
    t = await tamer(db, me.id, now);
  }

  if (route === "sync" && post) {
    const mins = Math.max(0, (now - t.sync_at) / 60000);
    const first = t.best === 0 && t.found === 0;
    const best = Math.max(t.best, Math.min(Math.floor(num(body.best, 0, 530)), first ? 80 : t.best + 5 + Math.floor(mins / 2)));
    const found = Math.max(t.found, Math.min(Math.floor(num(body.found, 0, 1400)), first ? 600 : t.found + 20 + Math.floor(mins * 2)));
    const cup = Math.max(t.cup, Math.min(Math.floor(num(body.cup, 0, 100000)), t.cup + 60 + Math.floor(mins * 15)));
    await db.prepare("UPDATE tamers SET best = ?, depth = ?, found = ?, cup = ?, seen = ?, sync_at = ? WHERE id = ?").bind(best, Math.min(best, Math.floor(num(body.depth, 0, 530))), found, cup, now, now, me.id).run();
    return json({ ok: true });
  }

  const w = await world(db, me, t, now);
  const find = (tag) => w.all.find((r) => r.tag === String(tag || "").toUpperCase());
  const idOf = async (tag) => (await db.prepare("SELECT id FROM players WHERE tag = ?").bind(tag).first() || {}).id;
  const friendTags = async () => (await db.prepare("SELECT b FROM friends WHERE a = ?").bind(me.id).all()).results.map((r) => r.b);
  const card = (r) => ({ tag: r.tag, name: r.name, ai: r.ai, online: r.online, best: r.best, rating: r.rating, power: r.power, team: r.team, guild: r.guild });

  if (route === "home") {
    const key = BOARDS[url.searchParams.get("board")] || "best";
    const tags = await friendTags();
    // AI friends occasionally send gifts.
    for (const tag of tags) {
      const f = find(tag);
      if (f && f.ai && f.today > 0 && hash(tag + day) < 0.5) {
        const res = await db.prepare("INSERT OR IGNORE INTO taken (k, at) VALUES (?, ?)").bind(`gift:${me.id}:${tag}:${day}`, now).run();
        if (res.meta.changes) await send(db, me.id, f.name, "gift", { ai: true }, now);
      }
    }
    const mail = (await db.prepare("SELECT n, src, kind, body, at FROM mail WHERE dest = ? ORDER BY n DESC LIMIT 20").bind(me.id).all()).results.map((m) => ({ ...m, body: JSON.parse(m.body) }));
    const cup = CUPS[wk % CUPS.length];
    const bossDmg = w.all.reduce((s, r) => s + r.week, 0);
    return json({
      me: { ...card(w.self), cup: w.self.cup },
      board: { key, ...board(w.all, key, me.tag) },
      ranks: Object.fromEntries(Object.keys(BOARDS).map((k) => [k, board(w.all, k, me.tag).rank])),
      cup: { ...cup, ends: (wk * 7 + 4) * DAY, rows: league(w.all, w.self) },
      reward: t.last_rank && t.claimed < t.last_wk ? t.last_rank : 0,
      boss: { hp: BOSS_HP, dmg: Math.min(BOSS_HP, bossDmg), mine: w.self.week, ready: now - t.hit_at > 600000, wk },
      friends: tags.map(find).filter(Boolean).map(card),
      people: w.all.filter((r) => r.tag !== me.tag && !tags.includes(r.tag)).sort((a, b) => (b.online - a.online) || Math.abs(a.best - w.self.best) - Math.abs(b.best - w.self.best)).slice(0, 8).map(card),
      online: w.all.filter((r) => r.online).length,
      mail,
      feed: w.bots.filter((b) => b.today > 0 || b.online).slice(0, 6).map((b) => ({ name: b.name, ai: true, best: b.best, gen: b.gen, lead: b.team[0].species })),
    });
  }

  if (route === "claim" && post) {
    const res = await db.prepare("UPDATE tamers SET claimed = last_wk WHERE id = ? AND claimed < last_wk AND last_rank > 0").bind(me.id).run();
    return res.meta.changes ? json({ rank: t.last_rank }) : json({ error: "Nothing to claim." }, 400);
  }

  if (route === "arena") {
    const rows = w.all.filter((r) => r.tag !== me.tag && r.team.length).sort((a, b) => Math.abs(Math.log((a.power + 10) / (w.self.power + 10))) - Math.abs(Math.log((b.power + 10) / (w.self.power + 10)))).slice(0, 12);
    rows.sort((a, b) => hash(a.tag + Math.floor(now / 600000)) - hash(b.tag + Math.floor(now / 600000)));
    return json({ rating: t.rating, rivals: rows.slice(0, 4).sort((a, b) => a.power - b.power).map(card) });
  }
  if (route === "lookup") {
    const r = find(url.searchParams.get("tag"));
    return r && r.tag !== me.tag ? json(card(r)) : json({ error: "No tamer has that tag." }, 404);
  }
  if (route === "ranked" && post) {
    const foe = find(body.tag);
    if (!foe || foe.tag === me.tag) return json({ error: "That tamer wasn't found." }, 404);
    if (!(await allow(db, `rk:${me.id}:${foe.tag}`, 2, now)) || !(await allow(db, "rk:" + me.id, 15, now))) return json({ delta: 0, rating: t.rating, capped: true });
    const expect = 1 / (1 + Math.pow(10, (foe.rating - t.rating) / 400));
    // A win far above your own team power isn't believable.
    const won = !!body.won && w.self.power * 4 >= foe.power;
    const delta = Math.round(32 * ((won ? 1 : 0) - expect));
    await db.prepare("UPDATE tamers SET rating = MAX(100, rating + ?) WHERE id = ?").bind(delta, me.id).run();
    if (won) await db.prepare("UPDATE players SET wins = wins + 1 WHERE id = ?").bind(me.id).run();
    if (!foe.ai) await send(db, await idOf(foe.tag), me.name, "duel", { won: !won }, now);
    return json({ delta, rating: Math.max(100, t.rating + delta) });
  }

  if (route === "strike" && post) {
    if (now - t.hit_at < 600000) return json({ error: "Your strike is recharging." }, 429);
    const dmg = Math.round(100 + Math.min(200, t.best * 5) + num(body.effort, 0, 1) * 100);
    await db.prepare("UPDATE tamers SET dmg = dmg + ?, hit_at = ? WHERE id = ?").bind(dmg, now, me.id).run();
    return json({ dmg });
  }

  if (route === "friend" && post) {
    const f = find(body.tag);
    if (!f || f.tag === me.tag) return json({ error: "No tamer has that tag." }, 404);
    if (body.remove) { await db.prepare("DELETE FROM friends WHERE a = ? AND b = ?").bind(me.id, f.tag).run(); return json({ ok: true }); }
    if ((await friendTags()).length >= 30) return json({ error: "Friend list is full." }, 400);
    const res = await db.prepare("INSERT OR IGNORE INTO friends (a, b) VALUES (?, ?)").bind(me.id, f.tag).run();
    if (res.meta.changes) {
      if (f.ai) await send(db, me.id, f.name, "cheer", { msg: 5, ai: true }, now);
      else await send(db, await idOf(f.tag), me.name, "follow", { tag: me.tag }, now);
    }
    return json({ ok: true });
  }
  if ((route === "gift" || route === "cheer") && post) {
    const f = find(body.tag);
    if (!f || f.tag === me.tag) return json({ error: "No tamer has that tag." }, 404);
    if (!(await allow(db, `${route}:${me.id}:${f.tag}`, 1, now)) || !(await allow(db, `${route}:${me.id}`, 20, now))) return json({ error: "Already sent today." }, 429);
    const msg = Math.floor(num(body.msg, 0, CHEERS.length - 1));
    if (f.ai) { if (route === "gift") await send(db, me.id, f.name, "cheer", { msg: 6, ai: true }, now); }
    else await send(db, await idOf(f.tag), me.name, route, { msg }, now);
    return json({ ok: true });
  }
  if (route === "mail" && post) {
    const rows = (await db.prepare("DELETE FROM mail WHERE dest = ? RETURNING kind").bind(me.id).all()).results;
    return json({ gifts: Math.min(10, rows.filter((r) => r.kind === "gift").length) });
  }

  // Guilds
  const custom = (await db.prepare("SELECT id, name, owner FROM guilds ORDER BY at DESC LIMIT 50").all()).results;
  const guildList = [...GUILDS, ...custom.map((g) => ({ id: g.id, name: g.name, motto: "Player guild" }))];
  const members = (g) => w.all.filter((r) => r.guild === g);
  if (route === "guild") {
    const list = guildList.map((g) => { const m = members(g.id); return { ...g, size: m.length, score: m.reduce((s, r) => s + r.cup, 0) }; }).sort((a, b) => b.score - a.score);
    if (!t.guild) return json({ list });
    const m = members(t.guild);
    const chat = (await db.prepare("SELECT src, msg, at FROM chat WHERE guild = ? ORDER BY n DESC LIMIT 12").bind(t.guild).all()).results;
    const hour = Math.floor(now / 3600000);
    m.filter((r) => r.ai).forEach((r) => { for (let h = 0; h < 6; h += 1) if (hash(r.tag + (hour - h)) < 0.12) chat.push({ src: r.name, ai: true, msg: Math.floor(hash(r.tag + "m" + (hour - h)) * CHEERS.length), at: (hour - h) * 3600000 }); });
    chat.sort((a, b) => b.at - a.at);
    const goal = 1500 + m.length * 900;
    return json({ list, mine: { ...list.find((g) => g.id === t.guild), goal, members: m.sort((a, b) => b.cup - a.cup).slice(0, 20).map((r) => ({ name: r.name, ai: r.ai, tag: r.tag, cup: r.cup, online: r.online })), chat: chat.slice(0, 12) } });
  }
  if (route === "guild/join" && post) {
    const g = body.id ? guildList.find((x) => x.id === body.id) : null;
    if (body.id && !g) return json({ error: "Guild not found." }, 404);
    if (g && members(g.id).length >= 30) return json({ error: "That guild is full." }, 400);
    await db.prepare("UPDATE tamers SET guild = ? WHERE id = ?").bind(g ? g.id : "", me.id).run();
    return json({ ok: true });
  }
  if (route === "guild/new" && post) {
    const name = String(body.name || "").trim();
    if (!NAME.test(name)) return json({ error: "Guild names need 3 to 16 letters or numbers." }, 400);
    if (guildList.some((g) => g.name.toLowerCase() === name.toLowerCase())) return json({ error: "That name is taken." }, 400);
    if (!(await allow(db, "guild:" + me.id, 1, now))) return json({ error: "One new guild per day." }, 429);
    const id = "u-" + me.tag + day;
    await db.batch([db.prepare("INSERT INTO guilds (id, name, owner, at) VALUES (?, ?, ?, ?)").bind(id, name, me.id, now), db.prepare("UPDATE tamers SET guild = ? WHERE id = ?").bind(id, me.id)]);
    return json({ ok: true });
  }
  if (route === "guild/say" && post) {
    if (!t.guild) return json({ error: "Join a guild first." }, 400);
    if (!(await allow(db, "say:" + me.id, 30, now))) return json({ error: "Chat limit reached for today." }, 429);
    await db.batch([
      db.prepare("INSERT INTO chat (guild, src, msg, at) VALUES (?, ?, ?, ?)").bind(t.guild, me.name, Math.floor(num(body.msg, 0, CHEERS.length - 1)), now),
      db.prepare("DELETE FROM chat WHERE at < ?").bind(now - 7 * DAY),
    ]);
    return json({ ok: true });
  }

  // Open market: swap any Digimon for one of the same stage.
  if (route === "market") {
    // AI tamers fill player listings left up for a while.
    const stale = (await db.prepare("SELECT * FROM market WHERE owner = ? AND state = 'open' AND at < ?").bind(me.id, now - 20 * 60000).all()).results;
    for (const s of stale) {
      const tier = STAGES.indexOf(s.stage);
      const pool = VALID[tier].split(",");
      const back = { species: pool[Math.floor(hash(s.id) * pool.length)], stage: s.stage, sync: 20, aptitude: tier * 2, talent: 10 };
      await db.prepare("UPDATE market SET state = 'done', back = ? WHERE id = ? AND state = 'open'").bind(JSON.stringify(back), s.id).run();
    }
    const offers = botMarket(w.bots, now);
    const taken = new Set();
    if (offers.length) {
      const keys = offers.map((o) => `mk:${me.id}:${o.id}`);
      (await db.prepare(`SELECT k FROM taken WHERE k IN (${keys.map(() => "?").join(",")})`).bind(...keys).all()).results.forEach((r) => taken.add(r.k.split(":").pop()));
    }
    const open = (await db.prepare("SELECT m.*, p.name FROM market m JOIN players p ON p.id = m.owner WHERE m.state = 'open' AND m.owner != ? ORDER BY m.at DESC LIMIT 12").bind(me.id).all()).results;
    const mine = (await db.prepare("SELECT * FROM market WHERE owner = ? AND state IN ('open','done')").bind(me.id).all()).results;
    return json({
      offers: [...open.map((o) => ({ id: o.id, by: o.name, ai: false, give: JSON.parse(o.mon), stage: o.stage })), ...offers.filter((o) => !taken.has(o.id))],
      mine: mine.map((o) => ({ id: o.id, give: JSON.parse(o.mon), back: o.back ? JSON.parse(o.back) : null, state: o.state })),
    });
  }
  if (route === "market/list" && post) {
    const mon = clean(body.mon);
    if (!mon) return json({ error: "That Digimon can't be traded." }, 400);
    const { n } = await db.prepare("SELECT COUNT(*) AS n FROM market WHERE owner = ? AND state IN ('open','done')").bind(me.id).first();
    if (n >= 3) return json({ error: "Three listings at most." }, 400);
    if (!(await allow(db, "list:" + me.id, 15, now))) return json({ error: "Daily market limit reached." }, 429);
    await db.prepare("INSERT INTO market (id, owner, mon, stage, state, at) VALUES (?, ?, ?, ?, 'open', ?)").bind(crypto.randomUUID().slice(0, 12), me.id, JSON.stringify(mon), mon.stage, now).run();
    return json({ ok: true });
  }
  if (route === "market/take" && post) {
    const mon = clean(body.mon);
    if (!mon) return json({ error: "That Digimon can't be traded." }, 400);
    if (!(await allow(db, "take:" + me.id, 20, now))) return json({ error: "Daily trade limit reached." }, 429);
    const offer = botMarket(w.bots, now).find((o) => o.id === body.id);
    if (offer) {
      if (mon.stage !== offer.stage) return json({ error: "Offer a Digimon of the same stage." }, 400);
      const res = await db.prepare("INSERT OR IGNORE INTO taken (k, at) VALUES (?, ?)").bind(`mk:${me.id}:${offer.id}`, now).run();
      return res.meta.changes ? json({ mon: offer.give }) : json({ error: "Already taken." }, 409);
    }
    const row = await db.prepare("SELECT * FROM market WHERE id = ? AND state = 'open' AND owner != ?").bind(String(body.id), me.id).first();
    if (!row) return json({ error: "That offer is gone." }, 404);
    if (row.stage !== mon.stage) return json({ error: "Offer a Digimon of the same stage." }, 400);
    const res = await db.prepare("UPDATE market SET state = 'done', back = ? WHERE id = ? AND state = 'open'").bind(JSON.stringify(mon), row.id).run();
    return res.meta.changes ? json({ mon: JSON.parse(row.mon) }) : json({ error: "That offer is gone." }, 409);
  }
  if (route === "market/close" && post) {
    const row = await db.prepare("SELECT * FROM market WHERE id = ? AND owner = ? AND state IN ('open','done')").bind(String(body.id), me.id).first();
    if (!row) return json({ error: "Already closed." }, 404);
    const res = await db.prepare("UPDATE market SET state = 'closed' WHERE id = ? AND state = ?").bind(row.id, row.state).run();
    return res.meta.changes ? json({ mon: JSON.parse(row.back || row.mon) }) : json({ error: "Try again." }, 409);
  }
  return json({ error: "Not found." }, 404);
}
