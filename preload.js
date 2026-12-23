const { contextBridge, ipcRenderer } = require("electron");
try {
  const e = document.createElement("script");
  e.text = `(function () {
    try {
      Object.defineProperty(document, 'visibilityState', { get: () => 'visible', configurable: true });
      Object.defineProperty(document, 'hidden', { get: () => false, configurable: true });
      const _docAEL = document.addEventListener.bind(document);
      document.addEventListener = function (type, listener, opts) {
        if (type === 'visibilitychange' || type === 'freeze') return;
        return _docAEL(type, listener, opts);
      };
      const _winAEL = window.addEventListener.bind(window);
      window.addEventListener = function (type, listener, opts) {
        if (type === 'freeze' || type === 'pagehide') return;
        return _winAEL(type, listener, opts);
      };
    } catch (_) {}
  })();`;
  (document.head || document.documentElement).prepend(e);
  e.remove();
} catch (e) {}
contextBridge.exposeInMainWorld("electronAPI", {
  setCaptionSession: (e) => ipcRenderer.invoke("captions:session", e),
  setCaptionSpeakers: (e, t) => ipcRenderer.send("captions:speakers", e, t),
  sendCaptionAudio: (e, t) => ipcRenderer.send("captions:audio", e, t),
  onCaptionError: (e) => {
    const t = (o, n) => e(n);
    ipcRenderer.on("captions:error", t);
    return () => ipcRenderer.removeListener("captions:error", t);
  },
  loadConfig: () => ipcRenderer.invoke("load-config"),
  saveConfig: (e) => ipcRenderer.invoke("save-config", e),
  clearConfig: () => ipcRenderer.invoke("clear-config"),
  getCloseAction: () => ipcRenderer.invoke("get-close-action"),
  setCloseAction: (e) => ipcRenderer.invoke("set-close-action", e),
  getVoiceOverlayEnabled: () => ipcRenderer.invoke("get-voice-overlay-enabled"),
  getVoiceOverlayStatus: () => ipcRenderer.invoke("get-voice-overlay-status"),
  setVoiceOverlayEnabled: (e) =>
    ipcRenderer.invoke("set-voice-overlay-enabled", e),
  getHardwareAccelerationDisabled: () =>
    ipcRenderer.invoke("get-hardware-acceleration-disabled"),
  setHardwareAccelerationDisabled: (e) =>
    ipcRenderer.invoke("set-hardware-acceleration-disabled", e),
  getAppInfo: () => ipcRenderer.invoke("get-app-info"),
  getDeviceFingerprint: () => ipcRenderer.invoke("get-device-fingerprint"),
  copyText: (e) => ipcRenderer.invoke("copy-text", e),
  openExternal: (e) => ipcRenderer.invoke("open-external", e),
  requestJson: (e, t) => ipcRenderer.invoke("request-json", e, t),
  openSteamAuth: (e) => ipcRenderer.invoke("open-steam-auth", e),
  makeQrDataUrl: (e) => ipcRenderer.invoke("make-qr-data-url", e),
  onOpenSettings: (e) => ipcRenderer.on("open-settings", e),
  capturePttKey: (e) => ipcRenderer.invoke("capture-ptt-key", e),
  cancelPttKeyCapture: () => ipcRenderer.invoke("cancel-ptt-key-capture"),
  capturePttMouseButton: (e) =>
    ipcRenderer.invoke("capture-ptt-mouse-button", e),
  cancelPttMouseCapture: () => ipcRenderer.invoke("cancel-ptt-mouse-capture"),
  capturePttControllerButton: (e) =>
    ipcRenderer.invoke("capture-ptt-controller-button", e),
  cancelPttControllerCapture: () =>
    ipcRenderer.invoke("cancel-ptt-controller-capture"),
  getPttControllerStatus: () => ipcRenderer.invoke("get-ptt-controller-status"),
  setPttHookConfig: (e) => ipcRenderer.invoke("set-ptt-hook-config", e),
  setVoiceActive: (e) => ipcRenderer.invoke("set-voice-active", e),
  setVoiceOverlayState: (e) => ipcRenderer.invoke("set-voice-overlay-state", e),
  showMapOverlay: (e) => ipcRenderer.invoke("show-map-overlay", e),
  hideMapOverlay: () => ipcRenderer.invoke("hide-map-overlay"),
  setMapOverlayState: (e) => ipcRenderer.invoke("set-map-overlay-state", e),
  getMapOverlayLocked: () => ipcRenderer.invoke("get-map-overlay-locked"),
  setMapOverlayLocked: (e) => ipcRenderer.invoke("set-map-overlay-locked", e),
  setMapOverlayShortcut: (e) =>
    ipcRenderer.invoke("set-map-overlay-shortcut", e),
  setMapOverlayLockShortcut: (e) =>
    ipcRenderer.invoke("set-map-overlay-lock-shortcut", e),
  captureMapOverlayControllerShortcut: () =>
    ipcRenderer.invoke("capture-map-overlay-controller-shortcut"),
  clearMapOverlayControllerShortcut: () =>
    ipcRenderer.invoke("clear-map-overlay-controller-shortcut"),
  onMapOverlayVisibility: (e) =>
    ipcRenderer.on("map-overlay-visibility", (t, o) => e(o)),
  onMapOverlayLockState: (e) =>
    ipcRenderer.on("map-overlay-lock-state", (t, o) => e(o)),
  onMapOverlayToggleRequest: (e) =>
    ipcRenderer.on("map-overlay-toggle-request", () => e()),
  onMapOverlayStartTrackingRequest: (e) =>
    ipcRenderer.on("map-overlay-start-tracking-request", () => e()),
  onMapOverlayPrefsChanged: (e) =>
    ipcRenderer.on("map-overlay-prefs-changed", (t, o) => e(o)),
  onVoiceOverlayState: (e) =>
    ipcRenderer.on("voice-overlay-state", (t, o) => e(o)),
  onVoiceOverlayStatus: (e) =>
    ipcRenderer.on("voice-overlay-status", (t, o) => e(o)),
  onGlobalPttState: (e) => ipcRenderer.on("global-ptt-state", (t, o) => e(o)),
  onPttControllerDiagnostic: (e) =>
    ipcRenderer.on("ptt-controller-diagnostic", (t, o) => e(o)),
  checkUpdate: (e) => ipcRenderer.invoke("check-update", e),
  downloadUpdate: (e) => ipcRenderer.invoke("download-update", e),
  installUpdate: () => ipcRenderer.invoke("install-update"),
  clientLog: (e, t, o) => ipcRenderer.invoke("client-log", e, t, o),
  onUpdateDownloadProgress: (e) =>
    ipcRenderer.on("update-download-progress", (t, o) => e(o)),
});
