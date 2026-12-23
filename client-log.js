const fs = require("fs");
const path = require("path");
const MAX_BYTES = 1024 * 1024;
const KEEP = 3;
const BLOCKED_KEY =
  /steam|token|name|player|fingerprint|secret|password|authorization|cookie|voice|transcript/i;
const STEAM_ID = /\b\d{17}\b/g;
const IPV4 =
  /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g;
function sanitize(t, e = 0) {
  if (e > 4) return null;
  if (t == null) return t;
  if (typeof t === "number" || typeof t === "boolean") return t;
  if (typeof t === "string")
    return t
      .replace(STEAM_ID, "[redacted]")
      .replace(IPV4, "[redacted-ip]")
      .slice(0, 300);
  if (Array.isArray(t)) return t.slice(0, 20).map((n) => sanitize(n, e + 1));
  if (typeof t === "object") {
    const n = {};
    for (const [i, s] of Object.entries(t)) {
      if (BLOCKED_KEY.test(i)) continue;
      n[i.slice(0, 60)] = sanitize(s, e + 1);
    }
    return n;
  }
  return String(t).slice(0, 300);
}
function createClientLog(t) {
  const e = t;
  const n = path.join(e, "client.log");
  function i() {
    try {
      const r = fs.statSync(n);
      if (r.size < MAX_BYTES) return;
    } catch {
      return;
    }
    const f = path.join(e, `client.${KEEP}.log`);
    fs.rmSync(f, { force: true });
    for (let r = KEEP - 1; r >= 1; r -= 1) {
      const c = path.join(e, `client.${r}.log`);
      const o = path.join(e, `client.${r + 1}.log`);
      if (fs.existsSync(c)) fs.renameSync(c, o);
    }
    fs.renameSync(n, path.join(e, "client.1.log"));
  }
  function s(f, r, c) {
    const o = {
      t: new Date().toISOString(),
      category: String(f || "app").slice(0, 40),
      message: String(r || "")
        .replace(STEAM_ID, "[redacted]")
        .replace(IPV4, "[redacted-ip]")
        .slice(0, 300),
    };
    const a = sanitize(c || {});
    if (a && typeof a === "object") Object.assign(o, a);
    fs.mkdirSync(e, { recursive: true });
    i();
    fs.appendFileSync(
      n,
      `${JSON.stringify(o)}
`,
    );
  }
  return { write: s, file: n, directory: e };
}
module.exports = { createClientLog, sanitize };
