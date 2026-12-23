(function (f, m) {
  const C = m();
  if (typeof module === "object" && module.exports) module.exports = C;
  if (f) f.boschVoiceReconnectPolicy = C;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const f = new Set(["connected", "reconnecting", "signallingreconnect"]);
  const m = new Set(["connecting"]);
  const C = new Set([...f, ...m]);
  const x = 1e4;
  const _ = [1e3, 2e3, 4e3, 8e3, 16e3];
  const V = new Set([
    "CLIENT_INITIATED",
    "application-disconnect",
    "logout",
    "shutdown",
    "app-shutdown",
    "server-switch",
    "not-in-game",
  ]);
  const j = new Set(["shard-assignment", "server-switch"]);
  const U = new Set([
    "PARTICIPANT_REMOVED",
    "SERVER_SHUTDOWN",
    "ROOM_DELETED",
    "ROOM_CLOSED",
    "JOIN_FAILURE",
  ]);
  function J(e) {
    return String(e || "unknown").trim();
  }
  function Y(e) {
    const n = String(e || "").toLowerCase();
    if (n === "connected") return "connected";
    if (n === "reconnecting" || n === "signallingreconnect")
      return "reconnecting";
    if (n === "connecting") return "connecting";
    return "disconnected";
  }
  function S(e) {
    return f.has(String(e || "").toLowerCase());
  }
  function E(e) {
    return m.has(String(e || "").toLowerCase());
  }
  function q(e) {
    return C.has(String(e || "").toLowerCase());
  }
  function A(e = {}) {
    if (e.connectInProgress === true && e.connectTimedOut !== true) return true;
    if (e.isEstablished === true || S(e.state)) return true;
    if (E(e.state) && e.connectTimedOut !== true) return true;
    return false;
  }
  function B(e = {}) {
    if (e.connectTimedOut === true) return false;
    if (S(e.state)) return true;
    if (e.connectInProgress === true) return true;
    return false;
  }
  function D(e, n = {}) {
    const l = Array.isArray(n.delays) && n.delays.length ? n.delays : _;
    const R = Math.max(0, Math.min(l.length - 1, Number(e) || 0));
    return l[R];
  }
  function k(e = {}) {
    const n = J(e.reasonName);
    if (e.manualDisconnect === true || e.intentional === true)
      return "intentional";
    if (e.logout === true || e.shutdown === true) return "intentional";
    if (e.pendingShard === true || e.serverSwitch === true)
      return "intentional-replace";
    if (j.has(n)) return "intentional-replace";
    if (V.has(n)) return "intentional";
    if (n === "DUPLICATE_IDENTITY") return "duplicate-identity";
    if (U.has(n)) return "terminal";
    return "terminal";
  }
  function T(e = {}) {
    if (e.isCurrentGeneration === false)
      return { action: "ignore-stale", replace: false };
    return { action: "retain-room", replace: false, startFallback: true };
  }
  function h(e = {}) {
    if (e.isCurrentGeneration === false)
      return { action: "ignore-stale", replace: false };
    return { action: "retain-room", replace: false, cancelFallback: true };
  }
  function L(e = {}) {
    if (e.isCurrentGeneration === false)
      return { action: "ignore-stale", replace: false };
    const n = k(e);
    if (n === "intentional")
      return { action: "teardown", replace: false, kind: n };
    if (n === "intentional-replace") {
      return e.desiredConnected === true
        ? { action: "replace-once", replace: true, kind: n }
        : { action: "teardown", replace: false, kind: n };
    }
    if (n === "duplicate-identity") {
      if (e.connectInProgress === true || e.replacementStarted === true) {
        return { action: "ignore-stale", replace: false, kind: n };
      }
      return e.desiredConnected === true
        ? { action: "replace-once", replace: true, kind: n }
        : { action: "teardown", replace: false, kind: n };
    }
    if (n === "terminal" && e.desiredConnected === true) {
      return { action: "replace-once", replace: true, kind: n };
    }
    return { action: "teardown", replace: false, kind: n };
  }
  function M(e = 1) {
    let n = Number(e) || 1;
    return {
      current() {
        return n;
      },
      isCurrent(l) {
        return Number(l) === n;
      },
      beginReplacement() {
        n += 1;
        return n;
      },
    };
  }
  function H() {
    const e = M();
    let n = null;
    let l = 1;
    let R = true;
    let N = false;
    let I = false;
    let O = false;
    let u = null;
    let s = false;
    let d = false;
    const g = [];
    const c = {
      tokenRequests: 0,
      roomsCreated: 0,
      fullJoins: 0,
      replacements: 0,
      connectTimeouts: 0,
      connectRejects: 0,
      timeoutRetries: 0,
      retryDelays: [],
      parallelConnectAttempts: 0,
    };
    function w() {
      return !!(n && S(n.state));
    }
    function b(t = "connect") {
      const r = e.current();
      const o = g.find((p) => !p.completed && p.generation === r);
      const i = !!(n && E(n.state) && e.isCurrent(n.generation) && d !== true);
      if (
        A({
          state: n && n.state,
          connectInProgress: !!(o || (s && i)),
          connectTimedOut: d,
          isEstablished: w(),
        }) ||
        o ||
        i
      ) {
        c.parallelConnectAttempts += 1;
        return {
          ignored: true,
          reason: w() ? "room-live" : "connect-in-progress",
          generation: r,
          room: n,
        };
      }
      c.tokenRequests += 1;
      s = true;
      d = false;
      const a = { generation: r, source: t, completed: false };
      g.push(a);
      return {
        generation: r,
        completeToken(p = "connected") {
          if (a.completed)
            return { ignored: true, reason: "already-completed" };
          a.completed = true;
          const F = g.indexOf(a);
          if (F >= 0) g.splice(F, 1);
          if (!e.isCurrent(r)) {
            s = g.some((Z) => !Z.completed);
            return { ignored: true, reason: "stale-token", generation: r };
          }
          if (w()) {
            s = false;
            return { ignored: true, reason: "room-live", room: n };
          }
          c.roomsCreated += 1;
          c.fullJoins += 1;
          n = { id: l, generation: r, state: p, disposed: false };
          l += 1;
          if (p === "connected") {
            s = false;
            d = false;
            c.timeoutRetries = 0;
          }
          return { room: n, generation: r };
        },
        beginConnectingRoom() {
          return this.completeToken("connecting");
        },
      };
    }
    function z(t = n) {
      if (!t || !e.isCurrent(t.generation) || t !== n) {
        return {
          ignored: true,
          reason: "stale-callback",
          action: "ignore-stale",
        };
      }
      t.state = "connected";
      s = false;
      d = false;
      c.timeoutRetries = 0;
      return { room: t, generation: e.current(), action: "connected" };
    }
    function P(t = "timeout") {
      const r = n;
      if (!r || !e.isCurrent(r.generation)) {
        return {
          ignored: true,
          reason: "stale-connect",
          action: "ignore-stale",
        };
      }
      if (t === "timeout") c.connectTimeouts += 1;
      else c.connectRejects += 1;
      r.state = "disconnected";
      r.disposed = true;
      d = true;
      s = false;
      e.beginReplacement();
      n = null;
      c.replacements += 1;
      const o = D(c.timeoutRetries);
      c.retryDelays.push(o);
      c.timeoutRetries += 1;
      return {
        action: "timeout-retry",
        kind: t,
        failedRoom: r,
        generation: e.current(),
        retryDelayMs: o,
        connect: R && !N ? b("connect-timeout") : null,
      };
    }
    function W() {
      return P("timeout");
    }
    function K() {
      return P("reject");
    }
    function Q(t, r, o) {
      const i = !!(t && e.isCurrent(t.generation) && t === n);
      if (r === "reconnecting") {
        const a = T({ isCurrentGeneration: i });
        if (a.action === "ignore-stale" || !i)
          return { ...a, action: "ignore-stale" };
        return G();
      }
      if (r === "reconnected" || r === "connected") {
        const a = h({ isCurrentGeneration: i });
        if (a.action === "ignore-stale" || !i)
          return { ...a, action: "ignore-stale" };
        return v();
      }
      if (r === "disconnected") {
        return y(o, { fromRoom: t });
      }
      return { action: "ignore-stale" };
    }
    function G() {
      const t = T({ isCurrentGeneration: !!(n && e.isCurrent(n.generation)) });
      if (t.action === "ignore-stale") return t;
      if (n) n.state = "reconnecting";
      if (t.startFallback) u = { generation: e.current(), pending: true };
      return { ...t, room: n, generation: e.current() };
    }
    function v() {
      const t = h({ isCurrentGeneration: !!(n && e.isCurrent(n.generation)) });
      if (t.cancelFallback) u = null;
      if (t.action === "retain-room" && n) n.state = "connected";
      s = false;
      d = false;
      return { ...t, room: n, generation: e.current(), fallbackPending: !!u };
    }
    function y(t, r = {}) {
      const o = r.fromRoom || n;
      const i = L({
        reasonName: t,
        isCurrentGeneration: !!(o && e.isCurrent(o.generation) && o === n),
        desiredConnected: R,
        manualDisconnect: N,
        pendingShard: I,
        serverSwitch: O,
        connectInProgress: s || g.some((a) => !a.completed),
        replacementStarted: r.replacementStarted === true,
      });
      if (i.action === "ignore-stale")
        return { ...i, room: o, generation: o && o.generation };
      if (o) {
        o.state = "disconnected";
        o.disposed = true;
      }
      u = null;
      s = false;
      if (i.replace) {
        e.beginReplacement();
        n = null;
        c.replacements += 1;
        I = false;
        O = false;
        return {
          ...i,
          connect: b("terminal-replace"),
          generation: e.current(),
        };
      }
      n = null;
      return { ...i, room: null, generation: e.current() };
    }
    function X() {
      if (!u || !u.pending) return { ignored: true, reason: "no-fallback" };
      if (!e.isCurrent(u.generation))
        return { ignored: true, reason: "stale-fallback" };
      if (n && n.state === "connected")
        return { ignored: true, reason: "already-reconnected" };
      u = null;
      return y("CONNECTION_TIMEOUT");
    }
    return {
      startConnect: b,
      succeedConnect: z,
      timeoutConnect: W,
      rejectConnect: K,
      onRoomEvent: Q,
      onReconnecting: G,
      onReconnected: v,
      onDisconnected: y,
      fireFallback: X,
      stats: c,
      getRoom() {
        return n;
      },
      getGeneration() {
        return e.current();
      },
      isFallbackPending() {
        return !!(u && u.pending);
      },
      isConnectInProgress() {
        return s === true;
      },
      setDesired(t) {
        R = t === true;
      },
      setManualDisconnect(t) {
        N = t === true;
      },
      setPendingShard(t) {
        I = t === true;
      },
      setServerSwitch(t) {
        O = t === true;
      },
      advanceGeneration() {
        return e.beginReplacement();
      },
    };
  }
  return {
    LIVE_ROOM_STATES: C,
    ESTABLISHED_ROOM_STATES: f,
    CONNECTING_ROOM_STATES: m,
    CONNECT_TIMEOUT_MS: x,
    CONNECT_RETRY_DELAYS_MS: _,
    classifyRoomState: Y,
    classifyDisconnect: k,
    decideReconnecting: T,
    decideReconnected: h,
    decideDisconnected: L,
    createGenerationGuard: M,
    createVoiceSessionController: H,
    isLiveRoomState: q,
    isEstablishedRoomState: S,
    isConnectingRoomState: E,
    shouldSuppressNewConnect: A,
    shouldSuppressRecovery: B,
    connectRetryDelayMs: D,
  };
});
