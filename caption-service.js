"use strict";
const { spawn } = require("node:child_process");
const path = require("node:path");
const { isProximityRoom } = require("./src/voice-ptt");
const MAX_PCM_BYTES = 16384;
const READING_TIME_MS = 8e3;
const MAX_READING_TIME_MS = 16e3;
const FINAL_RESULT_WAIT_MS = 1500;
const UUID =
  /^[\da-f]{8}-[\da-f]{4}-4[\da-f]{3}-[89ab][\da-f]{3}-[\da-f]{12}$/i;
const ENGINE_UNAVAILABLE =
  "Offline subtitles are unavailable. Turn subtitles off and on to retry.";
const maskedEnglishWords = new Set([
  "nigger",
  "niggers",
  "nigga",
  "niggas",
  "niggah",
  "niggahs",
  "niggaz",
  "raghead",
  "ragheads",
  "towelhead",
  "towelheads",
  "kike",
  "kikes",
  "wetback",
  "wetbacks",
  "beaner",
  "beaners",
  "gook",
  "gooks",
  "darkie",
  "darkies",
  "paki",
  "pakis",
  "spic",
  "spics",
  "spick",
  "spicks",
  "fag",
  "fags",
  "faggot",
  "faggots",
  "fagot",
  "fagots",
  "tranny",
  "trannies",
  "shemale",
  "shemales",
]);
function maskCaption(o) {
  return o.replace(/[\p{L}\p{M}\p{N}]+/gu, (e) =>
    maskedEnglishWords.has(e.normalize("NFKC").toLowerCase()) ? "****" : e,
  );
}
function cleanText(o, e) {
  return typeof o === "string"
    ? o
        .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, e)
    : "";
}
function updateCaption(o, e, s, i) {
  const t = o.cues.at(-1);
  if (!t || t.final) o.serial++;
  else o.cues.pop();
  o.cues.push({ seq: o.serial, text: e, final: s, updatedAt: i });
  o.cues = o.cues.filter((r) => i - r.updatedAt < READING_TIME_MS).slice(-4);
  o.text = e;
}
function displayRow(o, e, s = false) {
  const i = e.cues.map(({ seq: r, text: l, final: f }) => ({
    seq: r,
    text: l,
    final: f,
  }));
  const t = {
    label: e.label,
    text: e.text,
    turn: e.turn || o,
    cues: i,
    expiresAt: s ? e.until : 0,
  };
  if (s) {
    t.readingToken = o;
    t.revision = e.revision;
    t.tailBy = Math.min(e.latestUntil - READING_TIME_MS, e.until - 500);
  }
  return t;
}
function finishEarlierCue(o, e, s, i) {
  for (const t of [...o.speakers.values(), ...o.reading.values()]) {
    const r = t.pendingFinishes?.find((f) => f.id === e && i < f.deadline);
    if (!r) continue;
    t.pendingFinishes = t.pendingFinishes.filter((f) => f !== r);
    const l = { seq: r.seq, text: s, final: true, updatedAt: i };
    t.cues = [...t.cues.filter((f) => f.seq !== l.seq), l]
      .sort((f, n) => f.seq - n.seq)
      .slice(-4);
    t.text = t.cues.at(-1).text;
    t.until = Math.max(t.until, i + READING_TIME_MS);
    if (t.latestUntil) t.revision++;
    return true;
  }
  return false;
}
function launchCaptionWorker(o) {
  return spawn(path.join(o, "BoschCaptionWorker.exe"), [], {
    cwd: o,
    windowsHide: true,
    stdio: ["pipe", "pipe", "ignore"],
  });
}
class CaptionService {
  constructor({ spawnWorker: e, showRows: s, onError: i, now: t = Date.now }) {
    this.spawnWorker = e;
    this.showRows = s;
    this.onError = i;
    this.now = t;
    this.session = null;
    this.expiryTimer = null;
  }
  setSession(e) {
    if (e?.enabled !== true || !isProximityRoom(e.room)) {
      this.close();
      return Promise.resolve(
        e?.enabled === true
          ? {
              ok: false,
              error:
                "Subtitles are available in proximity voice on Servers 1, 2 and 3.",
            }
          : { ok: true },
      );
    }
    if (e.targetLanguage && e.targetLanguage !== "original") {
      this.close();
      return Promise.resolve({
        ok: false,
        error: "This build supports English subtitles only.",
      });
    }
    if (this.session?.room === e.room) return this.session.ready;
    if (this.session) this.close();
    let s;
    try {
      s = this.spawnWorker();
    } catch {
      return Promise.resolve({ ok: false, error: ENGINE_UNAVAILABLE });
    }
    const i = {
      child: s,
      room: e.room,
      speakers: new Map(),
      reading: new Map(),
      buffer: "",
      started: false,
    };
    i.ready = new Promise((t) => {
      i.resolve = t;
    });
    this.session = i;
    i.timeout = setTimeout(() => this.fail(i), 45e3);
    i.timeout.unref?.();
    s.stdin.on("error", () => this.fail(i));
    s.on("error", () => this.fail(i));
    s.on("exit", () => this.fail(i));
    s.stdout.setEncoding("utf8");
    s.stdout.on("data", (t) => this.read(i, t));
    return i.ready;
  }
  maybeReady(e) {
    if (e !== this.session || e.started) return;
    e.started = true;
    clearTimeout(e.timeout);
    e.resolve({ ok: true });
  }
  fail(e) {
    if (e !== this.session) return;
    const s = e.started;
    const i = ENGINE_UNAVAILABLE;
    this.close(i);
    if (s) this.onError(i);
  }
  close(e = "Subtitles stopped.") {
    clearTimeout(this.expiryTimer);
    this.expiryTimer = null;
    const s = this.session;
    this.session = null;
    if (s) {
      clearTimeout(s.timeout);
      s.resolve({ ok: false, error: e });
      s.speakers.clear();
      s.reading.clear();
      s.buffer = "";
      s.child.stdin.destroy();
      s.child.kill();
    }
    this.showRows([]);
  }
  read(e, s) {
    if (e !== this.session) return;
    e.buffer += s;
    if (e.buffer.length > 131072) return this.fail(e);
    let i;
    while ((i = e.buffer.indexOf("\n")) >= 0) {
      const t = e.buffer.slice(0, i);
      e.buffer = e.buffer.slice(i + 1);
      if (t.length > 8192) return this.fail(e);
      let r;
      try {
        r = JSON.parse(t);
      } catch {
        return this.fail(e);
      }
      if (r?.type === "ready" && !e.started) {
        this.maybeReady(e);
      } else if (r?.type === "error") {
        return this.fail(e);
      } else if (r?.type === "caption" && e.started) {
        const l = this.now();
        const f = e.speakers.get(r.id);
        const n = f || e.reading.get(r.id);
        const u = maskCaption(cleanText(r.text, 8192));
        if (!u) continue;
        if (!n) {
          if (
            r.flushed === true &&
            r.final === true &&
            finishEarlierCue(e, r.id, u, l)
          )
            this.refreshRows();
          continue;
        }
        if (!f && (r.final !== true || l >= n.finishBy)) continue;
        if (!f && r.flushed === true) n.finishBy = 0;
        if (!f && n.text === u && n.cues.at(-1)?.final) continue;
        updateCaption(n, u, r.final === true, l);
        n.until = l + READING_TIME_MS;
        if (!f) n.revision++;
        this.refreshRows();
      }
    }
    if (e.buffer.length > 8192) this.fail(e);
  }
  write(e, s) {
    const i = e.child.stdin;
    if (!i.writable || i.destroyed) {
      this.fail(e);
      return false;
    }
    if (i.writableLength > 131072) {
      if (s.op !== "audio") this.fail(e);
      return false;
    }
    try {
      i.write(JSON.stringify(s) + "\n");
    } catch {
      this.fail(e);
      return false;
    }
    return true;
  }
  stopRecognition(e, s, i) {
    for (const t of i.pendingFinishes || []) {
      if (!e.speakers.has(t.id) && !this.write(e, { op: "stop", id: t.id }))
        return false;
    }
    return this.write(e, { op: "stop", id: s });
  }
  setSpeakers(e, s = []) {
    const i = this.session;
    if (!i?.started) return;
    const t = new Map();
    const r = new Map();
    const l = new Set();
    if (
      Array.isArray(e) &&
      e.length <= 2 &&
      Array.isArray(s) &&
      s.length <= 2
    ) {
      for (const n of e) {
        if (!n || typeof n.token !== "string" || !UUID.test(n.token)) continue;
        t.set(n.token, cleanText(n.label, 48) || "Nearby player");
        if (
          typeof n.replaces === "string" &&
          UUID.test(n.replaces) &&
          n.token !== n.replaces
        ) {
          r.set(n.token, n.replaces);
        }
      }
      for (const n of s) {
        if (typeof n === "string" && UUID.test(n) && !t.has(n)) l.add(n);
      }
    }
    const f = this.now();
    for (const [n, u] of i.speakers) {
      if (t.has(n)) continue;
      i.speakers.delete(n);
      if (l.has(n)) {
        const h = u.until > f ? u.text : "";
        const c = f + FINAL_RESULT_WAIT_MS;
        i.reading.set(n, {
          label: u.label,
          turn: u.turn || n,
          text: h,
          finishBy: c,
          pendingFinishes: u.pendingFinishes,
          cues: h ? u.cues : [],
          serial: u.serial,
          until: h ? f + READING_TIME_MS : c,
          latestUntil: f + MAX_READING_TIME_MS,
          revision: 1,
          seenRevision: 0,
        });
        if (!this.write(i, { op: "finish", id: n })) return;
      } else if (!this.stopRecognition(i, n, u)) return;
    }
    for (const [n, u] of t) {
      let h = i.speakers.get(n);
      if (!h) {
        h = {
          text: "",
          cues: [],
          serial: 0,
          until: 0,
          bytes: 65536,
          creditedAt: this.now(),
        };
        const c = r.get(n),
          a = i.reading.get(c);
        if (a && a.until > f && a.label === u && !l.has(c) && !t.has(c)) {
          h.turn = a.turn;
          h.text = a.text;
          h.cues = a.cues.map((d) => ({ ...d, final: true }));
          h.serial = a.serial;
          h.until = a.until;
          h.pendingFinishes = (a.pendingFinishes || []).filter(
            (d) => d.deadline > f,
          );
          if (a.finishBy > f) {
            const d = a.cues.at(-1);
            const p = d && !d.final ? d.seq : ++h.serial;
            h.pendingFinishes.push({ id: c, seq: p, deadline: a.finishBy });
            h.pendingFinishes = h.pendingFinishes.slice(-4);
            if (!this.write(i, { op: "settle", id: c })) return;
          }
          i.reading.delete(c);
        }
        i.speakers.set(n, h);
        if (!this.write(i, { op: "start", id: n })) return;
      }
      h.label = u;
    }
    for (const [n, u] of i.reading) {
      if (l.has(n)) continue;
      i.reading.delete(n);
      if (!t.has(n) && !this.stopRecognition(i, n, u)) return;
    }
    this.refreshRows();
  }
  audio(e, s) {
    const i = this.session;
    const t = i?.speakers.get(e);
    if (
      !t ||
      !(s instanceof ArrayBuffer) ||
      !s.byteLength ||
      s.byteLength % 2 ||
      s.byteLength > MAX_PCM_BYTES
    )
      return;
    const r = this.now();
    t.bytes = Math.min(65536, t.bytes + Math.max(0, r - t.creditedAt) * 34);
    t.creditedAt = r;
    if (t.bytes < s.byteLength) return;
    t.bytes -= s.byteLength;
    this.write(i, {
      op: "audio",
      id: e,
      pcm: Buffer.from(s).toString("base64"),
    });
  }
  lastPageVisible(e, s) {
    const i = this.session?.reading.get(e);
    const t = this.now();
    if (!i?.text || i.revision !== s || i.seenRevision === s || i.until <= t)
      return;
    i.seenRevision = s;
    const r = Math.min(i.latestUntil, t + READING_TIME_MS);
    if (r <= i.until) return;
    i.until = r;
    this.refreshRows();
  }
  refreshRows() {
    clearTimeout(this.expiryTimer);
    this.expiryTimer = null;
    const e = this.now(),
      s = [];
    let i = Infinity;
    for (const [r, l] of this.session?.speakers || []) {
      if (l.until <= e) {
        l.text = "";
        l.cues = [];
        continue;
      }
      if (l.text) s.push(displayRow(r, l));
      i = Math.min(i, l.until);
    }
    const t = this.session?.reading;
    if (t) {
      for (const [r, l] of [...t].reverse()) {
        if (l.until <= e || s.length >= 2) {
          t.delete(r);
          continue;
        }
        if (l.text) s.push(displayRow(r, l, true));
        i = Math.min(i, l.until);
      }
    }
    this.showRows(s);
    if (Number.isFinite(i)) {
      this.expiryTimer = setTimeout(() => this.refreshRows(), i - e);
      this.expiryTimer.unref?.();
    }
  }
}
function captionBounds(o) {
  if (
    !o ||
    ![o.x, o.y, o.width, o.height].every(Number.isFinite) ||
    o.width < 160 ||
    o.height < 140
  )
    return null;
  const e = Math.min(680, Math.round(o.width * 0.86));
  const s = Math.min(104, Math.floor(o.height * 0.4));
  const i = Math.max(12, Math.min(92, Math.round(o.height * 0.075)));
  return {
    x: Math.round(o.x + (o.width - e) / 2),
    y: Math.round(o.y + o.height - i - s),
    width: e,
    height: s,
  };
}
function createCaptionOverlay({
  BrowserWindow: o,
  getGameBounds: e,
  directory: s,
  lastPageVisible: i,
}) {
  let t = null,
    r = false,
    l = [],
    f = null;
  function n() {
    if (!t || t.isDestroyed() || !r) return;
    const c = l.length ? captionBounds(e()) : null;
    if (!c) {
      if (t.isVisible()) t.hide();
      return;
    }
    const a = t.getBounds();
    if (Object.keys(c).some((d) => c[d] !== a[d])) t.setBounds(c, false);
    if (!t.isVisible()) {
      t.showInactive();
      t.webContents.send("caption-overlay:visible");
    }
  }
  function u(c) {
    l = c;
    if (!l.length) {
      clearInterval(f);
      f = null;
      if (t && !t.isDestroyed()) {
        t.hide();
        if (r) t.webContents.send("caption-overlay:rows", []);
      }
      return;
    }
    if (!t || t.isDestroyed()) {
      const a = new o({
        width: 680,
        height: 104,
        show: false,
        frame: false,
        transparent: true,
        backgroundColor: "#00000000",
        focusable: false,
        skipTaskbar: true,
        resizable: false,
        movable: false,
        hasShadow: false,
        alwaysOnTop: true,
        fullscreenable: false,
        webPreferences: {
          preload: path.join(s, "caption-overlay-preload.js"),
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          backgroundThrottling: false,
        },
      });
      t = a;
      r = false;
      a.setIgnoreMouseEvents(true);
      a.setAlwaysOnTop(true, "screen-saver");
      a.webContents.setWindowOpenHandler(() => ({ action: "deny" }));
      a.webContents.on("will-navigate", (d) => d.preventDefault());
      a.webContents.ipc.on("caption-overlay:last-page", (d, p, g) => {
        if (
          t !== a ||
          a.isDestroyed() ||
          !a.isVisible() ||
          !d.senderFrame ||
          d.senderFrame !== a.webContents.mainFrame ||
          typeof p !== "string" ||
          !UUID.test(p) ||
          !Number.isSafeInteger(g)
        )
          return;
        i?.(p, g);
      });
      a.on("closed", () => {
        if (t === a) {
          t = null;
          r = false;
        }
      });
      a.webContents.on("did-start-loading", () => {
        if (t === a) r = false;
      });
      a.webContents.on("did-finish-load", () => {
        if (t !== a || a.isDestroyed()) return;
        r = true;
        a.webContents.send("caption-overlay:rows", l);
        n();
      });
      a.loadFile(path.join(s, "src", "caption-overlay.html")).catch(() => {
        if (!a.isDestroyed()) a.destroy();
      });
    } else if (r) t.webContents.send("caption-overlay:rows", l);
    if (!f) {
      f = setInterval(n, 120);
      f.unref?.();
    }
    n();
  }
  function h() {
    u([]);
    if (t && !t.isDestroyed()) t.destroy();
    t = null;
    r = false;
  }
  return { setRows: u, destroy: h };
}
module.exports = {
  CaptionService,
  createCaptionOverlay,
  captionBounds,
  launchCaptionWorker,
};
