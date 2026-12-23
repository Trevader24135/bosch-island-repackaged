(function (g, R) {
  const A =
    typeof module === "object" && module.exports
      ? require("./voice-ptt")
      : g.boschVoicePtt;
  const k = R(A);
  if (typeof module === "object" && module.exports) module.exports = k;
  else g.BoschVoiceCaptions = k;
})(globalThis, function (g) {
  "use strict";
  const R = 16e3;
  function A({ pilot: n, enabled: s, selected: f, room: c, connected: u }) {
    return (
      n === true &&
      s === true &&
      u === true &&
      g.isProximityRoom(c) &&
      g.proximityRoom(f) === c
    );
  }
  function k({
    location: n,
    speaking: s,
    volume: f,
    subscribed: c,
    publicationMuted: u,
    track: i,
  }) {
    const t = n?.row;
    if (
      !t ||
      t.muted === true ||
      t.muted_self === true ||
      !Number.isFinite(n.gain) ||
      n.gain <= 0 ||
      !Number.isFinite(f) ||
      f <= 0 ||
      c !== true ||
      u ||
      i?.kind !== "audio" ||
      i.readyState !== "live" ||
      !i.enabled ||
      i.muted
    )
      return null;
    if (t.continuing)
      return t.continuing === true && t.speaking === false
        ? "continuing"
        : "quiet";
    return t.speaking === true || (t.speaking === void 0 && s === true)
      ? "speech"
      : "quiet";
  }
  function T(n, s) {
    return (
      !!n &&
      !!s &&
      n.track === s.track &&
      n.participant === s.participant &&
      n.publication === s.publication
    );
  }
  function N(n, s) {
    const f = (t) => t.gain + (s.has(t.id) ? 0.12 : 0);
    const c = (t, l) => f(l) - f(t) || t.id.localeCompare(l.id);
    const u = n.filter((t) => t.activity === "speech").sort(c);
    const i = n
      .filter((t) => {
        const l = s.get(t.id);
        return t.activity === "continuing" && l && !l.finishing && T(t, l);
      })
      .sort(c);
    return u.concat(i).slice(0, 2);
  }
  async function j() {
    const n = new AudioContext({
      sampleRate: 16e3,
      latencyHint: "interactive",
    });
    try {
      if (n.sampleRate !== 16e3)
        throw new Error("Unsupported subtitle sample rate.");
      await n.audioWorklet.addModule(
        new URL("voice-caption-pcm.js", document.baseURI).href,
      );
      await n.resume();
    } catch (s) {
      await n.close();
      throw s;
    }
    return {
      capture(s, f) {
        const c = n.createMediaStreamSource(new MediaStream([s]));
        const u = new AudioWorkletNode(n, "voice-caption-pcm", {
          channelCount: 1,
          channelCountMode: "explicit",
          numberOfInputs: 1,
          numberOfOutputs: 1,
          outputChannelCount: [1],
        });
        let i = null,
          t,
          l;
        u.port.onmessage = ({ data: a }) => {
          if (a === "finished") {
            t?.();
            return;
          }
          const d = () => {
            if (i === null || !Number.isSafeInteger(a.start)) return null;
            const w = Math.min(a.pcm.byteLength, (i - a.start) * 2);
            return w > 0 ? a.pcm.slice(0, w) : null;
          };
          try {
            f(a.pcm, d);
          } finally {
            u.port.postMessage("received");
          }
        };
        c.connect(u).connect(n.destination);
        const y = () => {
          clearTimeout(l);
          t = null;
          u.port.onmessage = null;
          u.port.close();
          c.disconnect();
          u.disconnect();
        };
        y.finish = (a) => {
          i = Math.floor(n.currentTime * n.sampleRate);
          c.disconnect();
          t = a;
          l = setTimeout(a, 180);
          u.port.postMessage("finish");
        };
        return y;
      },
      close: () => {
        void n.close().catch(() => {});
      },
    };
  }
  function q({
    api: n,
    open: s = j,
    token: f = () => crypto.randomUUID(),
    status: c = () => {},
    now: u = () => performance.now(),
  }) {
    const i = new Map();
    const t = new Map();
    let l = null,
      y = false;
    let a = 0;
    let d = null;
    let w = () => [];
    let U = () => false;
    let v = () => false;
    function I() {
      const o = Array.from(i.values(), (r) => {
        const p = { token: r.token, label: r.label };
        if (r.replaces) {
          p.replaces = r.replaces;
          delete r.replaces;
        }
        return p;
      });
      n.setCaptionSpeakers(
        o,
        Array.from(t.values(), (r) => r.token),
      );
    }
    function O(o) {
      const r = i.get(o);
      const p = t.delete(o);
      if (!r && !p) return;
      if (r) {
        i.delete(o);
        r.disconnect?.();
      }
      I();
    }
    function L() {
      if (!d) return;
      d = null;
      y = false;
      a++;
      for (const o of i.values()) o.disconnect?.();
      i.clear();
      t.clear();
      I();
      l?.close();
      l = null;
      void n.setCaptionSession({ enabled: false, room: "" }).catch(() => {});
      c("off");
    }
    function C(o) {
      if (!d) return;
      const r = d;
      L();
      d = r;
      c("error", o || "Subtitles unavailable. Turn them off and on to retry.");
    }
    function M() {
      if (!d || !l || !y) return;
      const o = u();
      const r = N(w(), i);
      let p = false;
      for (const e of t.values()) {
        if (o >= e.until || !v(e)) {
          t.delete(e.id);
          p = true;
        }
      }
      let S = 2 - r.length;
      for (const e of i.values()) {
        const m = r.find((x) => x.id === e.id);
        if (!e.finishing && T(m, e)) continue;
        const h = !m && U(e.id, e.track, e) !== "speech" && v(e);
        if (h && S && e.disconnect?.finish && !e.finished) {
          S--;
          if (!e.finishing) {
            e.finishing = true;
            e.disconnect.finish(() => {
              if (i.get(e.id) !== e) return;
              e.finished = true;
              M();
            });
          }
          continue;
        }
        i.delete(e.id);
        e.disconnect?.();
        p = true;
        if (h) {
          t.set(e.id, { ...e, disconnect: null, until: o + R });
        }
      }
      const b = [];
      for (const e of r) {
        if (i.has(e.id)) continue;
        const m = t.get(e.id);
        t.delete(e.id);
        const h = { ...e, token: f() };
        if (T(m, h) && v(m)) h.replaces = m.token;
        i.set(h.id, h);
        b.push(h);
        p = true;
      }
      while (t.size > 2) t.delete(t.keys().next().value);
      if (!p) return;
      I();
      for (const e of b) {
        try {
          e.disconnect = l.capture(e.track, (m, h) => {
            if (i.get(e.id) !== e) return;
            const x = U(e.id, e.track, e);
            if (!e.finishing && (x === "speech" || x === "continuing")) {
              n.sendCaptionAudio(e.token, m);
              return;
            }
            M();
            if (i.get(e.id) !== e || !e.finishing || !v(e)) return;
            const P = h?.();
            if (P?.byteLength) n.sendCaptionAudio(e.token, P);
          });
        } catch {
          C();
          return;
        }
      }
    }
    function E(o, r, p, S = () => false) {
      if (!g.isProximityRoom(o?.name)) o = null;
      if (d === o) {
        M();
        return;
      }
      L();
      if (!o) return;
      d = o;
      w = r;
      U = p;
      v = S;
      const b = ++a;
      c("loading");
      void (async () => {
        const [e] = await Promise.all([
          n.setCaptionSession({ enabled: true, room: o.name }),
          s().then((m) => {
            if (a === b) l = m;
            else m.close();
          }),
        ]);
        if (a !== b) return;
        if (!e?.ok) {
          C(e?.error);
          return;
        }
        y = true;
        c("ready");
        M();
      })().catch(() => {
        if (b === a) C();
      });
    }
    n.onCaptionError?.((o) => {
      if (d) C(o);
    });
    return { update: E, stop: L, forget: O };
  }
  return { inSession: A, activity: k, select: N, create: q };
});
