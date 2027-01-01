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

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === "/api/save") {
      try { return await handleSave(request, env); } catch (err) {
        console.error(JSON.stringify({ event: "save_failed", message: String(err && err.message) }));
        return json({ error: "Cloud save is unavailable right now." }, 500);
      }
    }
    if (url.pathname.startsWith("/api/")) return json({ error: "Not found." }, 404);
    return env.ASSETS.fetch(request);
  },
};
