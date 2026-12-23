(function (u, i) {
  const r = i();
  if (typeof module === "object" && module.exports) module.exports = r;
  if (u) u.boschVoiceStatePolicy = r;
})(typeof window !== "undefined" ? window : globalThis, function () {
  const u = [
    /Voice app update required/i,
    /Install the required update/i,
    /Invalid or revoked token/i,
    /MFA required/i,
    /Insufficient role/i,
  ];
  function i(e) {
    return String((e && e.message) || e || "");
  }
  function r(e) {
    if (e && e.status === 426) return true;
    const t = i(e);
    return u.some((n) => n.test(t));
  }
  function s(e, t = {}) {
    const n = Number(t.baseMs || 1e3);
    const o = Number(t.maxMs || 3e4);
    const c = Number(t.factor || 1.6);
    return Math.min(
      o,
      Math.round(n * Math.pow(c, Math.min(Math.max(0, Number(e || 0)), 8))),
    );
  }
  function a({
    desiredConnected: e,
    manualDisconnect: t,
    sessionReady: n,
    permanentError: o,
  } = {}) {
    return e === true && t !== true && n === true && o !== true;
  }
  return { isPermanentError: r, retryDelayMs: s, shouldReconnect: a };
});
