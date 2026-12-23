const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("mapOverlay", {
  hide: () => ipcRenderer.invoke("hide-map-overlay"),
  moveBy: (e, o) => ipcRenderer.invoke("move-map-overlay-by", e, o),
  beginMove: () => ipcRenderer.invoke("begin-map-overlay-move"),
  moveToCursor: () => ipcRenderer.invoke("move-map-overlay-to-cursor"),
  endMove: () => ipcRenderer.invoke("end-map-overlay-move"),
  setResizable: (e) => ipcRenderer.invoke("set-map-overlay-resizable", e),
  resizeControlled: (e) =>
    ipcRenderer.invoke("resize-map-overlay-controlled", e),
  setLocked: (e) => ipcRenderer.invoke("set-map-overlay-locked", e),
  setPrefs: (e, o) =>
    ipcRenderer.invoke("set-map-overlay-prefs", {
      layerPrefs: e,
      grayscale: o,
    }),
  requestStartTracking: () => ipcRenderer.invoke("map-overlay-start-tracking"),
  onState: (e) => ipcRenderer.on("map-overlay-state", (o, a) => e(a)),
  onLockState: (e) => ipcRenderer.on("map-overlay-lock-state", (o, a) => e(a)),
  onResizeModeState: (e) =>
    ipcRenderer.on("map-overlay-resize-mode-state", (o, a) => e(a)),
});
