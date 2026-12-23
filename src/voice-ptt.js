"use strict";
(function (F) {
  const g = 350;
  const P = 100;
  const R = 5;
  function C() {
    let e = false;
    let r = 0;
    let n = 0;
    let f = -1;
    let a = false;
    function h() {
      e = false;
      r = 0;
      f = -1;
      a = false;
      return ++n;
    }
    function o(t) {
      e = e && (r !== 0 || a);
      a = e;
      r = 0;
      return t;
    }
    function c(t, y = Date.now(), m = performance.now()) {
      if (
        !t ||
        t.generation !== n ||
        !Number.isSafeInteger(t.sequence) ||
        t.sequence <= f
      )
        return "ignored";
      f = t.sequence;
      if (typeof t.pressed !== "boolean") return o("read-unavailable");
      if (!Number.isFinite(t.at) || !Number.isFinite(y))
        return o("invalid-timestamp");
      if (t.at - y > R) return o("future-sample");
      const p = Math.max(0, y - t.at);
      if (p >= g) return o("stale-sample");
      if (!t.pressed) {
        e = e || p < P;
        r = 0;
        a = false;
        return "released";
      }
      if (!e) return "awaiting-release";
      if (a || (r && m >= r)) {
        if (t.physicalPoll !== true || p >= P) return "awaiting-physical-poll";
        a = false;
      }
      r = m + g - p;
      return "held";
    }
    return {
      reset: h,
      sample: c,
      remaining: (t = performance.now()) => Math.max(0, Math.min(g, r - t)),
    };
  }
  function j(e, r, n, f, a, h) {
    const o = h > 0;
    for (const c of new Set([e, ...(r?.getAudioTracks() || [])])) {
      if (c?.readyState === "live") c.enabled = o;
    }
    if (n.volume) n.volume.gain.value = o ? f : 0;
    if (n.deadline) {
      const c = n.deadline.gain;
      c.cancelScheduledValues(a);
      c.setValueAtTime(o ? 1 : 0, a);
      if (o) c.setValueAtTime(0, a + h / 1e3);
    }
  }
  const q = new Map([
    ["server-1", "isle_server-1_proximity"],
    ["server-2", "isle_server-2_proximity"],
    ["server-3", "isle_server-3_proximity"],
  ]);
  const N = new Set(q.values());
  function H(e) {
    return q.get(e) || "";
  }
  function L(e, r, n = () => performance.now(), f, a) {
    if (
      typeof e?.talk_session !== "string" ||
      !e.talk_session ||
      !Number.isSafeInteger(e.talk_server_ms)
    )
      return null;
    const h = e.talk_session;
    const o = e.talk_server_ms;
    const c = e.talk_hold_supported === true;
    const t = n();
    const y = Number.isFinite(f) && f <= t ? f : t;
    let m = 0;
    let p = 0;
    let w = 0;
    let I = -Infinity;
    const d = new Set();
    let x = null;
    let M = false;
    let T = false;
    let b = false;
    function U(i) {
      if (
        b ||
        !N.has(e.room) ||
        i?.room !== e.room ||
        !e.steam ||
        i.steam !== e.steam ||
        i.found !== true
      )
        return;
      const l = i.generated_at_ms;
      const u = n() - t;
      const v = o + u;
      if (
        !Number.isSafeInteger(l) ||
        l <= 0 ||
        l !== i.sequence ||
        l - 1 > o + (t - y) + u
      )
        return;
      m = Math.max(m, l - 1 - v);
    }
    function W(i, l) {
      const u = ++p;
      const v = n();
      const _ = new AbortController();
      if (!i && M) {
        for (const s of d) s.abort();
        d.clear();
      }
      M = i;
      T = l;
      if (l) {
        if (d.size === 2) {
          const s = d.values().next().value;
          s.abort();
          d.delete(s);
        }
        d.add(_);
        I = v;
      } else {
        for (const s of d) s.abort();
        d.clear();
        x?.abort();
        x = _;
      }
      const D = {
        session: h,
        seq: u,
        pressed: i,
        sent_at_ms: Math.floor(o + v - t + m),
      };
      if (c) D.held = l;
      let S;
      try {
        S = r(D, _.signal);
      } catch (s) {
        S = Promise.reject(s);
      }
      Promise.resolve(S)
        .then(() => {
          w = Math.max(w, u);
        })
        .catch((s) => {
          if (b || _.signal.aborted || u < w) return;
          if (s?.status === 410) b = true;
          if (
            s?.status === 401 ||
            s?.status === 403 ||
            (s?.status === 409 &&
              u === p &&
              s.message === "Voice session changed. Reconnect to voice.")
          ) {
            b = true;
            a?.(s);
          }
        })
        .finally(() => {
          if (l) d.delete(_);
          else if (x === _) x = null;
        });
    }
    function V(i, l = i) {
      if (b) return;
      const u = c ? l === true : i === true;
      const v = u && i === true;
      if (v !== M || u !== T || (u && n() - I >= 600)) W(v, u);
    }
    return {
      update: V,
      observeAuthenticatedTime: U,
      serverNow() {
        return o + n() - t + m;
      },
      close() {
        V(false);
        b = true;
      },
    };
  }
  function z(e) {
    let r = 0;
    for (const n of e) r += n * n;
    return e.length > 0 && r / e.length >= 324e-8;
  }
  const A = {
    leaseMs: g,
    createInputLease: C,
    gateMedia: j,
    proximityRoom: H,
    isProximityRoom: (e) => N.has(e),
    createTalkReporter: L,
    hasAudibleSignal: z,
  };
  if (typeof module === "object" && module.exports) module.exports = A;
  else F.boschVoicePtt = A;
})(globalThis);
