const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("voiceOverlay", {
  onState: (e) => ipcRenderer.on("voice-overlay-state", (n, o) => e(o)),
});
