(function (o, r) {
  const c = r();
  if (typeof module === "object" && module.exports) module.exports = c;
  if (o) o.boschVoiceDisplayName = c;
})(typeof window !== "undefined" ? window : globalThis, function () {
  function o(e) {
    return String(e || "")
      .replace(/\0/g, "")
      .trim()
      .slice(0, 64);
  }
  function r(e) {
    return /^\d{17}$/.test(o(e));
  }
  function c(e) {
    const n = o(e);
    if (!n) return true;
    const t = n.toLowerCase();
    return t === "player" || t === "unknown" || n === "?" || r(n);
  }
  function s(e, n) {
    if (!e || !n) return "";
    const t = typeof e.get === "function" ? e.get(n) : e[n];
    if (t && typeof t === "object") return o(t.name || t.display_name || "");
    return o(t);
  }
  function i(e = {}) {
    const n = o(e.steam);
    const t = r(n) ? n : "";
    const a = o(e.hintedName);
    const u = Array.isArray(e.caches) ? e.caches : [];
    if (!c(a)) {
      return { label: a, steam: t, fallback: false };
    }
    for (const b of u) {
      const l = s(b, t);
      if (!c(l)) {
        return { label: l, steam: t, fallback: false };
      }
    }
    const m = t || (r(a) ? a : a) || "Player";
    return { label: m, steam: t || (r(a) ? a : ""), fallback: true };
  }
  function f(e, n) {
    const t = o(e);
    if (r(t)) return t;
    const a = o(n);
    return r(a) ? a : a;
  }
  return {
    cleanLabel: o,
    isSteamId: r,
    isPlaceholderVoiceName: c,
    resolveVoiceDisplayName: i,
    volumeKeyFor: f,
  };
});
