// AI tamers. Each one is a pure function of its seed and the time since its
// cohort began, so they progress on a real clock without any stored ticks.
import { LINES } from "./lines.js";

const HOUR = 3600000;
const DAY = 24 * HOUR;
export const COHORT = 40;
export const seasonOf = (now) => { const d = new Date(now); return d.getUTCFullYear() * 12 + d.getUTCMonth(); };
export const seasonStart = (s) => Date.UTC(Math.floor(s / 12), s % 12, 1);
export const weekOf = (now) => Math.floor((now / DAY + 3) / 7);

const A = ["Pixel", "Nova", "Byte", "Echo", "Rusty", "Mochi", "Kairo", "Lumen", "Static", "Juno", "Orbit", "Sable", "Tofu", "Vex", "Wisp", "Zen", "Maple", "Comet", "Drift", "Ember", "Fable", "Glitch", "Hazel", "Indie", "Kiwi", "Miso", "Onyx", "Pebble", "Quill", "Rook", "Sora", "Taro", "Yuki", "Biscuit", "Clover", "Dusk"];
const B = ["Tamer", "Fox", "Byte", "Rider", "Sprout", "Knight", "Moth", "Dash", "Bloom", "Circuit", "Panda", "Wolf", "Spark", "Fern", "Golem", "Lynx", "Otter", "Crow", "Bean", "Storm"];
export const GUILDS = [
  { id: "g-dawn", name: "Dawnbreakers", motto: "Steady climbers. Everyone welcome." },
  { id: "g-null", name: "Null Pointers", motto: "We raid hard and trade fair." },
  { id: "g-moss", name: "Mossy Circuits", motto: "Casual tamers, serious snacks." },
  { id: "g-iron", name: "Iron Tide", motto: "Duelists first." },
  { id: "g-star", name: "Starfall", motto: "Chasing the deepest Rift." },
];
export const CHEERS = ["gg!", "Nice team!", "Good luck out there!", "Let's push the raid!", "That was close!", "Welcome!", "Thanks for the gift!", "Onward!"];

export function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

// Minutes of active play to reach each depth, measured from simulated runs.
const PACE = [[0, 0], [5, 10], [10, 18], [15, 32], [20, 62], [25, 70], [30, 110]];
export function depthAt(min) {
  for (let i = 1; i < PACE.length; i += 1) {
    const [d1, m1] = PACE[i];
    const [d0, m0] = PACE[i - 1];
    if (min < m1) return d0 + ((d1 - d0) * (min - m0)) / (m1 - m0);
  }
  return 30 + 9 * Math.log2(1 + (min - 110) / 60);
}
export function minutesFor(depth) {
  if (depth >= 30) return 110 + 60 * (Math.pow(2, (depth - 30) / 9) - 1);
  for (let i = 1; i < PACE.length; i += 1) if (depth <= PACE[i][0]) return PACE[i - 1][1] + ((PACE[i][1] - PACE[i - 1][1]) * (depth - PACE[i - 1][0])) / (PACE[i][0] - PACE[i - 1][0]);
  return 110;
}
export function tierAt(depth) {
  return depth < 1 ? 0 : depth < 4 ? 1 : depth < 8 ? 2 : depth < 13 ? 3 : depth < 18 ? 4 : 5;
}
const BASE = [10, 30, 100, 300, 1000, 3000];
export const monPower = (m, tier) => BASE[tier] * (1 + m.sync / 100) * (1 + m.aptitude / 100) * (1 + m.talent / 100);
const STAGES = ["baby", "baby2", "rookie", "champion", "ultimate", "mega"];

function persona(cohort, i) {
  const id = `${cohort}:${i}`;
  const r = (k) => hash(id + k);
  const kind = r("kind");
  // Most play casually; a few are dedicated.
  const perDay = kind < 0.5 ? 15 + r("m") * 25 : kind < 0.88 ? 40 + r("m") * 40 : 90 + r("m") * 60;
  return {
    id, i, r,
    name: A[Math.floor(r("a") * A.length)] + B[(i * 7 + Math.floor(r("b") * 3)) % B.length] + (r("n") < 0.5 ? Math.floor(r("nn") * 90 + 10) : ""),
    perDay,
    skill: 0.45 + r("s") * 0.6,
    start: i < 12 ? -Math.floor(2 + r("pre") * 14) * 60000 : Math.floor(r("start") * 6 * 24) * HOUR * (i < 28 ? 0.3 : 1),
    hour: r("h") * 24,
    sessions: 2 + Math.floor(r("ss") * 4),
    quits: r("q") < 0.2 ? (3 + r("qd") * 20) * DAY : Infinity,
    guild: GUILDS[i % GUILDS.length].id,
  };
}

// Active minutes played between two offsets from cohort start.
function played(p, from, to) {
  const a = Math.max(from, p.start);
  const b = Math.min(to, p.start + p.quits);
  if (b <= a) return 0;
  let total = 0;
  const len = p.perDay / p.sessions;
  // Everyone plays a longer first session right after joining.
  const first = 10 + p.r("first") * Math.min(40, p.perDay);
  const overlap = (s, e) => Math.max(0, Math.min(b, e) - Math.max(a, s)) / 60000;
  total += overlap(p.start, p.start + first * 60000);
  const d0 = Math.floor(a / DAY) - 1;
  const d1 = Math.floor(b / DAY);
  // Days past the third week use the daily average so this stays cheap.
  if (d1 > 21) total += overlap(p.start + 22 * DAY, Infinity) / 1440 * p.perDay * 0.85;
  for (let d = d0; d <= Math.min(d1, 21); d += 1) {
    if (p.r("off" + d) < 0.15) continue;
    for (let s = 0; s < p.sessions; s += 1) {
      const st = p.start + d * DAY + (s + 0.3 + p.r(`j${d}:${s}`) * 0.6) * (DAY / p.sessions);
      total += overlap(st, st + len * 60000);
    }
  }
  return total;
}

export function isOnline(p, t) {
  if (t - p.start > 22 * DAY) return t < p.start + p.quits && ((t / HOUR + p.hour) % 24) < p.perDay / 60;
  return played(p, t - 60000, t) > 0;
}

export function bot(cohort, born, i, now) {
  const p = persona(cohort, i);
  const t = Math.max(0, now - born);
  if (t < p.start) return null;
  const minutes = played(p, p.start, t);
  const eff = minutes * p.skill;
  // Campaign progress, then prestige cycles that each reach a little further.
  let depth = depthAt(eff);
  let gen = 1;
  let best = depth;
  const wall = 15 + Math.floor(p.r("wall") * 18);
  if (depth > wall) {
    const cycle = 150 + p.r("cyc") * 200;
    const over = eff - minutesFor(wall);
    gen = 2 + Math.floor(Math.max(0, over) / cycle);
    best = Math.min(400, wall + (gen - 1) * 1.5 + Math.sqrt(gen) * 3 * p.skill);
    const into = (Math.max(0, over) % cycle) / cycle;
    depth = Math.min(best, depthAt(into * cycle * (1.5 + gen * 0.3)));
  }
  depth = Math.floor(depth);
  best = Math.floor(best);
  const tier = tierAt(depth);
  const size = Math.min(6, 1 + Math.floor(depth / 5) + Math.floor(gen / 3));
  const team = [];
  for (let k = 0; k < size; k += 1) {
    const line = LINES[Math.floor(p.r(`l${gen}:${k}`) * LINES.length)];
    const tk = Math.max(0, tier - (k === 0 ? 0 : 1 + (k > 2 ? 1 : 0) - (p.r(`t${k}`) < 0.4 ? 1 : 0)));
    team.push({
      species: line[tk], stage: STAGES[tk],
      sync: Math.round(Math.min(100, 15 + depth * 4 + p.r("sy" + k) * 20)),
      aptitude: Math.round(Math.min(100, tk * 2 + gen * 5)),
      talent: Math.round(Math.min(120, Math.max(0, (minutes - 60) / 20) * p.r("ta" + k))),
    });
  }
  const power = team.reduce((s, m) => s + monPower(m, STAGES.indexOf(m.stage)), 0);
  const wk = weekOf(now);
  const weekStart = (wk * 7 - 3) * DAY - born;
  const weekMin = played(p, weekStart, t);
  const raid = Math.min(1, (weekMin / 60) * (0.08 + p.r("raid") * 0.3));
  const dayStart = Math.floor(now / DAY) * DAY - born;
  const dayMin = played(p, Math.max(0, dayStart), t);
  // Each season pulls ratings halfway back, and AI tamers climb again over the first weeks.
  const season = seasonOf(now);
  const climb = 0.5 + 0.5 * Math.min(1, (now - seasonStart(season)) / (14 * DAY));
  return {
    tag: "AI" + String(i).padStart(2, "0") + cohort.slice(0, 2).toUpperCase(),
    ai: true, name: p.name, guild: p.guild, online: isOnline(p, t),
    depth, best, rift: Math.max(0, best - 30), gen, team, power,
    raid, week: Math.round(weekMin * (8 + p.skill * 6)),
    cup: Math.round((weekMin / 1.5) * p.skill * (0.6 + p.r("cup" + wk) * 0.8)),
    rating: Math.round(1000 + ((p.skill - 0.75) * 500 + Math.min(300, minutes / 10) + (p.r("elo") - 0.5) * 120 + (p.r("s" + season) - 0.5) * 80) * climb),
    lastRating: Math.round(1000 + (p.skill - 0.75) * 500 + Math.min(300, minutes / 10) + (p.r("elo") - 0.5) * 120),
    minutes: Math.round(minutes),
    found: Math.min(1300, Math.round(10 + 28 * Math.sqrt(minutes) * p.skill)),
    today: Math.round(dayMin),
  };
}

export function cohortBots(cohort, born, now) {
  const out = [];
  for (let i = 0; i < COHORT; i += 1) { const b = bot(cohort, born, i, now); if (b) out.push(b); }
  // Pace the cohort so AI alone deals about 85% of the World Boss's health in a week.
  const scale = 0.12 * (COHORT / Math.max(12, out.length));
  for (const b of out) b.week = Math.round(b.week * scale);
  return out;
}

// Offers AI tamers post to the market, rotating every two hours.
export function botMarket(bots, now) {
  const slot = Math.floor(now / (2 * HOUR));
  return bots.slice().sort((a, b) => hash(a.tag + slot) - hash(b.tag + slot)).slice(0, 8).map((b) => {
    const tier = Math.max(0, Math.min(5, tierAt(b.best) - Math.floor(hash(b.tag + "d" + slot) * 2)));
    const give = LINES[Math.floor(hash(b.tag + "g" + slot) * LINES.length)][tier];
    const want = LINES[Math.floor(hash(b.tag + "w" + slot) * LINES.length)][tier];
    return { id: `${b.tag}-${slot}`, by: b.name, ai: true, give: { species: give, stage: STAGES[tier], sync: 20, aptitude: tier * 2, talent: Math.round(hash(b.tag + slot + "t") * 30) }, want: want === give ? "" : want, stage: STAGES[tier] };
  });
}
