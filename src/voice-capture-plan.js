(function (e, o) {
  const n = o();
  if (typeof module !== "undefined" && module.exports) module.exports = n;
  e.boschVoiceCapturePlan = n;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  function e(n, t) {
    if (!t) return n ? "opened-with-request" : "opened-normal";
    if (n) return "retry-without-noise-suppression";
    return "fail-microphone";
  }
  function o(n, t) {
    if (n && t !== true) return "continue-without-noise-suppression";
    return "continue";
  }
  return { planMicrophoneOpen: e, planMicrophoneSettings: o };
});
