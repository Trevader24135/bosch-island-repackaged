(() => {
  function s(t, u) {
    const o = t.createGain();
    const a = t.createGain();
    const i = u.map((e) => {
      const c = t.createDelay(0.8);
      const n = t.createGain();
      c.delayTime.value = e;
      n.gain.value = 0;
      o.connect(c);
      c.connect(n);
      n.connect(a);
      return { seconds: e, delay: c, mix: n };
    });
    let r;
    return {
      input: o,
      output: a,
      select(e) {
        if (r === e) return;
        r = e;
        const c = t.currentTime;
        for (const n of i) {
          n.mix.gain.setTargetAtTime(n.seconds === e ? 1 : 0, c, 0.025);
        }
      },
      disconnect() {
        o.disconnect();
        for (const e of i) {
          e.delay.disconnect();
          e.mix.disconnect();
        }
        a.disconnect();
      },
    };
  }
  window.BoschVoiceZoneEcho = { create: s };
})();
