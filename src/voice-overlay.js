const pill = document.getElementById("voice-pill");
const icon = document.getElementById("voice-icon");
const label = document.getElementById("voice-label");
function renderVoiceState(e) {
  const t = !!e?.connected;
  const n = t && !!e?.speaking;
  const c = t && !!e?.muted;
  pill.className = "voice-pill";
  if (!t) {
    pill.classList.add("disconnected");
    icon.textContent = "●";
    label.textContent = "NOT CONNECTED";
    return;
  }
  if (n && !c) {
    pill.classList.add("speaking");
    icon.textContent = "●";
    label.textContent = "SPEAKING";
    return;
  }
  pill.classList.add("connected");
  icon.textContent = "●";
  label.textContent = "NOT TALKING";
}
window.voiceOverlay?.onState?.(renderVoiceState);
renderVoiceState({});
