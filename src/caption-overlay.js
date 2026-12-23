"use strict";
const container = document.getElementById("captions");
const cursors = new Map();
let rows = [];
let wake;
function fitWords(s, a, t, i, e) {
  let n = i + 1,
    o = t.length;
  while (n < o) {
    const l = Math.ceil((n + o) / 2);
    a.textContent = t.slice(i, l).join(" ");
    if (s.scrollHeight <= e) n = l;
    else o = l - 1;
  }
  a.textContent = t.slice(i, n).join(" ");
  return n;
}
function fitEnding(s, a, t, i, e) {
  let n = i,
    o = t.length - 1;
  while (n < o) {
    const l = Math.floor((n + o) / 2);
    a.textContent = t.slice(l).join(" ");
    if (s.scrollHeight <= e) o = l;
    else n = l + 1;
  }
  a.textContent = t.slice(n).join(" ");
  return n;
}
function draw() {
  clearTimeout(wake);
  container.replaceChildren();
  const s = Date.now();
  let a = Infinity;
  for (const t of rows) {
    const i = t.cues;
    if (!i?.length) continue;
    let e = cursors.get(t.turn);
    let n = e ? i.findIndex((d) => d.seq === e.seq) : -1;
    if (n < 0) {
      n = 0;
      e = { seq: i[0].seq, start: 0, since: s, finalSeen: 0 };
      cursors.set(t.turn, e);
    }
    const o = document.createElement("p");
    o.className = "caption";
    const l = document.createElement("bdi");
    l.className = "speaker";
    l.textContent = t.label + ":";
    const h = document.createElement("span");
    h.className = "speech";
    o.append(l, " ", h);
    container.append(o);
    const x = Math.floor(
      (container.clientHeight - (rows.length - 1) * 3) / rows.length,
    );
    const r = t.readingToken ? t.readingToken + "/" + t.revision : "";
    for (;;) {
      if (r && (s >= t.tailBy || e.ack === r)) {
        const f = i.at(-1);
        if (e.seq !== f.seq) e.start = 0;
        e.seq = f.seq;
        const g = f.text.split(/\s+/);
        e.start = fitEnding(o, h, g, Math.min(e.start, g.length - 1), x);
        n = i.length - 1;
      }
      const d = i[n];
      if (d.final && !e.finalSeen) e.finalSeen = s;
      const u = d.text.split(/\s+/);
      e.start = Math.min(e.start, u.length - 1);
      const m = fitWords(o, h, u, e.start, x);
      const p = m < u.length;
      if (!p && n === i.length - 1) {
        if (r && e.ack !== r) {
          e.ack = r;
          window.subtitleOverlay.lastPageVisible(t.readingToken, t.revision);
        }
        break;
      }
      const w = m - e.start;
      const M = Math.max(1100, Math.min(2800, w * 185));
      let c = e.since + M;
      if (!p && e.finalSeen) c = Math.max(c, e.finalSeen + 850);
      if (t.expiresAt > s) {
        const f = i
          .slice(n + 1)
          .reduce((b, q) => b + q.text.split(/\s+/).length, 0);
        const g =
          1 + Math.max(i.length - n - 1, Math.ceil((u.length - m + f) / w));
        const k = Math.max(150, ((t.tailBy || t.expiresAt) - e.since) / g);
        c = Math.min(c, e.since + k);
        if (r) c = Math.min(c, t.tailBy);
      }
      if (s < c) {
        a = Math.min(a, c);
        break;
      }
      if (p) e.start = m;
      else {
        n++;
        e.seq = i[n].seq;
        e.start = 0;
        e.finalSeen = 0;
      }
      e.since = s;
    }
    o.style.maxHeight = x + "px";
  }
  if (Number.isFinite(a)) wake = setTimeout(draw, Math.max(1, a - s));
}
window.subtitleOverlay.onRows((s) => {
  rows = s.slice(0, 2);
  for (const a of cursors.keys()) {
    if (!rows.some((t) => t.turn === a)) cursors.delete(a);
  }
  draw();
});
window.addEventListener("resize", draw);
window.subtitleOverlay.onVisible(() => {
  for (const s of cursors.values()) s.ack = "";
  draw();
});
