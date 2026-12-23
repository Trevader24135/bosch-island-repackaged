"use strict";
const { contextBridge, ipcRenderer } = require("electron");
contextBridge.exposeInMainWorld("subtitleOverlay", {
  onRows(e) {
    ipcRenderer.on("caption-overlay:rows", (o, i) => e(i));
  },
  lastPageVisible(e, o) {
    ipcRenderer.send("caption-overlay:last-page", e, o);
  },
  onVisible(e) {
    ipcRenderer.on("caption-overlay:visible", () => e());
  },
});
