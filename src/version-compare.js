(function (o, u) {
  const t = u();
  if (typeof module !== "undefined" && module.exports) module.exports = t;
  o.boschVersion = t;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function o(t) {
    const n = String(t || "")
      .trim()
      .match(/^(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?$/);
    if (!n) return { major: 0, minor: 0, patch: 0, pre: null, preNum: 0 };
    const r = n[4] || null;
    const e = r ? r.match(/(\d+)\s*$/) : null;
    return {
      major: Number(n[1]),
      minor: Number(n[2]),
      patch: Number(n[3]),
      pre: r,
      preNum: e ? Number(e[1]) : 0,
    };
  }
  function u(t, n) {
    const r = o(t);
    const e = o(n);
    if (r.major !== e.major) return r.major > e.major;
    if (r.minor !== e.minor) return r.minor > e.minor;
    if (r.patch !== e.patch) return r.patch > e.patch;
    if (!r.pre && e.pre) return true;
    if (r.pre && !e.pre) return false;
    if (r.pre && e.pre) return r.preNum > e.preNum;
    return false;
  }
  return { parseVersion: o, isNewerVersion: u };
});
