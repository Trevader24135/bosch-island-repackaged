class VoiceCaptionPCM extends AudioWorkletProcessor {
  constructor() {
    super();
    this.frame = new Int16Array(512);
    this.offset = 0;
    this.inFlight = 0;
    this.closed = false;
    this.port.onmessage = ({ data: t }) => {
      if (t === "received") this.inFlight = Math.max(0, this.inFlight - 1);
      if (t !== "finish" || this.closed) return;
      this.closed = true;
      if (this.offset) this.post(this.frame.slice(0, this.offset));
      this.port.postMessage("finished");
    };
  }
  post(t) {
    const s = t.buffer;
    this.port.postMessage({ pcm: s, start: this.start }, [s]);
    this.inFlight++;
  }
  process(t) {
    if (this.closed) return false;
    const s = t[0]?.[0];
    if (!s) return true;
    for (let i = 0; i < s.length; i++) {
      if (!this.offset) this.start = currentFrame + i;
      const e = Math.max(-1, Math.min(1, s[i]));
      this.frame[this.offset++] = Math.round(e * (e < 0 ? 32768 : 32767));
      if (this.offset !== this.frame.length) continue;
      if (this.inFlight < 5) {
        this.post(this.frame);
        this.frame = new Int16Array(512);
      }
      this.offset = 0;
    }
    return true;
  }
}
registerProcessor("voice-caption-pcm", VoiceCaptionPCM);
