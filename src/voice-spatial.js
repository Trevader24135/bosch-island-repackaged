(() => {
  function m(e) {
    return Number.isInteger(e) && Math.abs(e) <= 180 && e % 45 === 0;
  }
  let d = -Infinity;
  function b(e, t) {
    if (!e || !t || !e.streamId || e.streamId !== t.streamId) return "";
    function r(o, u) {
      if (![e[o], t[o], e[u], t[u]].every(Number.isFinite)) return null;
      const s = e[u] - t[u];
      const c = e[o] - t[o];
      return s > 0 && c >= 0 ? c / s : null;
    }
    const n = r("jitterBufferDelay", "jitterBufferEmittedCount");
    const i = r("concealedSamples", "totalSamplesReceived");
    const l = r("removedSamplesForAcceleration", "totalSamplesReceived");
    const a = [];
    if (n !== null) a.push("receive buffer " + Math.round(n * 1e3) + " ms");
    if (i !== null && i <= 1)
      a.push("concealed audio " + (i * 100).toFixed(1) + "%");
    if (l !== null && l <= 1) {
      a.push("receive catch-up " + (l * 100).toFixed(1) + "%");
      const o = Date.now();
      const u =
        e.removedSamplesForAcceleration - t.removedSamplesForAcceleration;
      if (l >= 0.02 && u >= 480 && o - d >= 5e3) {
        d = o;
        globalThis.electronAPI?.clientLog?.("voice", "RECEIVE_BUFFER_CATCHUP", {
          removedSamples: u,
          catchupPercent: Math.round(l * 1e3) / 10,
          averageBufferMs: n === null ? null : Math.round(n * 1e3),
        });
      }
    }
    return a.join(" · ");
  }
  function S(e, t, r) {
    if (t - r < 1e3) return 750;
    for (const n of e.values()) {
      if (n.row.speaking === true && m(n.bearing) && n.bearingExpires > t)
        return 250;
    }
    return 750;
  }
  function M(e, t, r, n, i, l = false) {
    if (!t || e.speaking !== false || !Number.isFinite(t.lastSpeechAt))
      return null;
    if (t.row.continuing && r >= t.holdExpires) return null;
    let a = l && t.row.continuing ? t.holdExpires : 0;
    if (!l && e.hold_until_ms !== void 0) {
      const o = e.hold_until_ms;
      if (
        !Number.isSafeInteger(o) ||
        !Number.isSafeInteger(n) ||
        !Number.isFinite(i) ||
        o <= n ||
        o - n > 1600 ||
        o <= i
      )
        return null;
      a = r + o - Math.max(i, n);
    }
    if ((!a || !t.row.continuing) && r - t.lastSpeechAt >= 2500) return null;
    return {
      id: e.id,
      name: t.row.name,
      speaking: false,
      continuing: true,
      ...(a ? { localHoldExpires: a } : {}),
      gain: t.gain,
      pan: t.pan,
    };
  }
  function x(e, t, r) {
    const n = Number(e.sequence || e.generated_at_ms);
    if (!Number.isSafeInteger(n) || n <= 0 || n < t) return null;
    if (n > t) return { data: e, fresh: true };
    const i =
      e.found === false || !Array.isArray(e.neighbours) ? [] : e.neighbours;
    const l = new Map(
      i
        .filter(Boolean)
        .map((u) => [String(u.id || u.voice_id || u.steam || ""), u]),
    );
    let a = false;
    const o = Array.from(r, ([u, s]) => {
      const c = l.get(u);
      if (!c) return null;
      if (c.continuing === true && c.speaking !== false) return null;
      if (c.continuing === true && !s.row.continuing) {
        a = true;
        return { id: u, speaking: false, continuing: true };
      }
      return s.row;
    }).filter(Boolean);
    if (o.length === r.size && !a && e.muted !== true) return null;
    return {
      data: { neighbours: o, ...(e.muted === true ? { muted: true } : {}) },
      fresh: false,
    };
  }
  function E(e, t, r) {
    const n = e.createStereoPanner();
    n.connect(r);
    t.connect(n);
    let i = null;
    let l = n;
    let a = false;
    function o(c) {
      if (c === l) return;
      t.disconnect(l);
      t.connect(c);
      l = c;
    }
    function u(c, h) {
      const f = e.currentTime;
      if (m(h) && !a) {
        try {
          if (!i) {
            i = e.createPanner();
            i.panningModel = "HRTF";
            i.rolloffFactor = 0;
            i.connect(r);
          }
          const p = (h * Math.PI) / 180;
          i.positionX.setValueAtTime(Math.sin(p), f);
          i.positionY.setValueAtTime(0, f);
          i.positionZ.setValueAtTime(-Math.cos(p), f);
          o(i);
          return true;
        } catch {
          a = true;
        }
      }
      n.pan.setTargetAtTime(
        Number.isFinite(c) ? Math.max(-1, Math.min(1, c)) : 0,
        f,
        0.05,
      );
      o(n);
      return false;
    }
    function s() {
      t.disconnect(l);
      n.disconnect();
      if (i) i.disconnect();
    }
    return {
      update: u,
      disconnect: s,
      get directional() {
        return !!i && l === i;
      },
    };
  }
  function F(e, t) {
    const r = e.ctx.state === "running";
    const n = r ? e.baseEl : e.wetEl;
    const i = r ? e.wetEl : e.baseEl;
    if (n.volume !== 0) n.volume = 0;
    const l = r ? 1 : Math.max(0, Math.min(1, t));
    if (i.volume !== l) i.volume = l;
  }
  function y(e, t) {
    const r = e?.ctx?.state === "running" ? t : e?.baseEl || t;
    if (!r || r.paused || r.muted || !r.volume) return "";
    if (!e?.spatialStage || e.ctx.state !== "running") return "output";
    return e.spatialStage.directional ? "directional" : "stereo";
  }
  function A(e) {
    if (!e.size) return "3D voice · waiting for speech";
    if (e.has("directional"))
      return e.size > 1
        ? "3D voice · mixed with stereo"
        : "3D voice · directional";
    return e.has("stereo")
      ? "Stereo · no live direction"
      : "Stereo · audio output";
  }
  const g = Object.freeze({
    createStage: E,
    isBearing: m,
    holdRow: M,
    fallbackFrame: x,
    fallbackInterval: S,
    syncOutput: F,
    playbackMode: y,
    playbackLabel: A,
    playoutQuality: b,
  });
  if (typeof module === "object" && module.exports) module.exports = g;
  else globalThis.BoschVoiceSpatial = g;
})();
