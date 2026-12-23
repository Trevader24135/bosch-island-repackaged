function relaunchWithoutTlsKeyLogging() {
  const e = !!process.env.SSLKEYLOGFILE;
  const t = process.argv.some((a) =>
    /^--ssl-key-log-file(?:=|$)/i.test(String(a || "")),
  );
  delete process.env.SSLKEYLOGFILE;
  if ((!e && !t) || process.env.BOSCH_TLS_KEYLOG_SANITIZED === "1") {
    process.env.BOSCH_TLS_KEYLOG_SANITIZED = "1";
    process.argv = process.argv.filter(
      (a) => !/^--ssl-key-log-file(?:=|$)/i.test(String(a || "")),
    );
    return;
  }
  const { spawn: n } = require("child_process");
  const r = { ...process.env, BOSCH_TLS_KEYLOG_SANITIZED: "1" };
  const o = process.argv
    .slice(1)
    .filter((a) => !/^--ssl-key-log-file(?:=|$)/i.test(String(a || "")));
  const s = n(process.execPath, o, { env: r, detached: true, stdio: "ignore" });
  s.unref();
  process.exit(0);
}
relaunchWithoutTlsKeyLogging();
const {
  app,
  BrowserWindow,
  ipcMain,
  Menu,
  shell,
  Tray,
  nativeImage,
  session,
  powerSaveBlocker,
  dialog,
  safeStorage,
  clipboard,
  screen,
  globalShortcut,
} = require("electron");
const path = require("path");
const fs = require("fs");
const os = require("os");
const crypto = require("crypto");
const http = require("http");
const https = require("https");
const { execFileSync, spawn } = require("child_process");
const { createClientLog } = require("./client-log");
const {
  classifyExecutable,
  expectedInstallDir,
  sameExecutable,
  selectOtherMainProcesses,
} = require("./install-guard");
let QRCode = null;
try {
  QRCode = require("qrcode");
} catch (e) {
  QRCode = require(
    path.join(
      process.resourcesPath || __dirname,
      "app.asar.unpacked",
      "node_modules",
      "qrcode",
    ),
  );
}
let HID = null;
try {
  HID = require("node-hid");
} catch (e) {
  try {
    HID = require(
      path.join(
        process.resourcesPath || __dirname,
        "app.asar.unpacked",
        "node_modules",
        "node-hid",
      ),
    );
  } catch (t) {
    console.warn("Controller HID hook unavailable:", e.message);
  }
}
let koffi = null;
try {
  koffi = require("koffi");
} catch (e) {
  try {
    koffi = require(
      path.join(
        process.resourcesPath || __dirname,
        "app.asar.unpacked",
        "node_modules",
        "koffi",
      ),
    );
  } catch (t) {
    console.warn("XInput hook unavailable:", e.message);
  }
}
const CONFIG_PATH = path.join(
  app.getPath("userData"),
  "isle-admin-config.json",
);
function loadStartupConfig() {
  try {
    if (!fs.existsSync(CONFIG_PATH)) return {};
    return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
  } catch {
    return {};
  }
}
if (loadStartupConfig().hardwareAccelerationDisabled === true) {
  app.disableHardwareAcceleration();
}
let uIOhook = null;
let UiohookKey = null;
let pttHookStarted = false;
let pttHookConfig = {
  enabled: false,
  pttKey: "Space",
  pttNativeKeycode: null,
  pttIsMouseBtn: false,
  pttIsGamepad: false,
  pttGamepadButton: -1,
  pttControllerBinding: null,
};
let pttActive = false;
let pttCaptureResolve = null;
let pttCaptureTimer = null;
let pttMouseCaptureStartedAt = 0;
let pttKeyCaptureResolve = null;
let pttKeyCaptureTimer = null;
let pttKeyCaptureStartedAt = 0;
let pttControllerCaptureResolve = null;
let pttControllerCaptureTimer = null;
let pttControllerCaptureStartedAt = 0;
let controllerScanTimer = null;
let xinputPollTimer = null;
let controllerMonitors = new Map();
let controllerPressed = new Map();
let xinputPressed = new Map();
let xinputPrevious = new Map();
let mapOverlayControllerBinding = null;
let mapOverlayControllerPressed = new Map();
let lastControllerEvent = null;
let XInputGetState = null;
let xinputLoadStatus = { available: false, dll: "", error: "" };
let lastControllerDiagnostic = {};
let lastControllerDiagnosticSentAt = 0;
let GetAsyncKeyState = null;
let pttPhysicalPollTimer = null;
let pttPhysicalRead = null;
const { leaseMs: PTT_SAFETY_TIMEOUT_MS } = require("./src/voice-ptt");
let pttSequence = 0;
let lastPttSampleAt = 0;
let lastPttSampleValue = null;
function samplePtt(e, t = false) {
  const n = Date.now();
  const r = e === true ? 65 : 1e3;
  const o =
    t &&
    e === true &&
    (!pttHookConfig.pttIsGamepad || n - lastPttSampleAt >= r);
  if (
    !o &&
    lastPttSampleValue === e &&
    n >= lastPttSampleAt &&
    n - lastPttSampleAt < r
  )
    return;
  lastPttSampleValue = e;
  lastPttSampleAt = n;
  pttActive = e === true;
  if (!mainWindow || mainWindow.isDestroyed()) return;
  mainWindow.webContents.send("global-ptt-state", {
    generation: pttHookConfig.generation,
    sequence: ++pttSequence,
    at: n,
    pressed: e,
    physicalPoll: t === true,
  });
}
try {
  ({ uIOhook, UiohookKey } = require("uiohook-napi"));
} catch (e) {
  console.warn("Global PTT hook unavailable:", e.message);
}
function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      const e = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
      if (e.tokenProtected && safeStorage.isEncryptionAvailable()) {
        e.token = safeStorage.decryptString(
          Buffer.from(e.tokenProtected, "base64"),
        );
      }
      delete e.tokenProtected;
      return e;
    }
  } catch {}
  return { centralUrl: "", serverUrl: "", token: "", selectedServerId: "" };
}
function saveConfig(e) {
  try {
    fs.mkdirSync(path.dirname(CONFIG_PATH), { recursive: true });
    const t = loadConfig();
    const n = { ...t, ...e };
    if (!n.deviceInstallId && t.deviceInstallId)
      n.deviceInstallId = t.deviceInstallId;
    if (!n.closeAction && t.closeAction) n.closeAction = t.closeAction;
    if (n.token) {
      if (!safeStorage.isEncryptionAvailable())
        throw new Error("Secure credential storage is unavailable");
      n.tokenProtected = safeStorage.encryptString(n.token).toString("base64");
      delete n.token;
    }
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(n, null, 2), {
      encoding: "utf8",
      mode: 384,
    });
  } catch (t) {
    console.error("Failed to save config:", t);
  }
}
function sha256Hex(e) {
  return crypto
    .createHash("sha256")
    .update(String(e || ""), "utf8")
    .digest("hex");
}
function readRegistryValue(e) {
  try {
    const t = execFileSync("reg.exe", e, {
      encoding: "utf8",
      timeout: 2500,
      windowsHide: true,
    });
    const n = String(t || "")
      .split(/\r?\n/)
      .find((r) => /\sREG_\w+\s/.test(r));
    return n
      ? n
          .trim()
          .split(/\s{2,}/)
          .pop() || ""
      : "";
  } catch {
    return "";
  }
}
function readVolumeSerial() {
  try {
    const e = execFileSync("cmd.exe", ["/c", "vol", "C:"], {
      encoding: "utf8",
      timeout: 2500,
      windowsHide: true,
    });
    const t = String(e || "").match(/Serial Number is\s+([A-Fa-f0-9-]+)/);
    return t ? t[1] : "";
  } catch {
    return "";
  }
}
function getOrCreateInstallId() {
  const e = loadConfig();
  if (/^[a-f0-9]{32,64}$/i.test(String(e.deviceInstallId || ""))) {
    return String(e.deviceInstallId);
  }
  const t = crypto.randomBytes(24).toString("hex");
  saveConfig({ ...e, deviceInstallId: t });
  return t;
}
function getDeviceFingerprint() {
  const e = [];
  const t = readRegistryValue([
    "query",
    "HKLM\\SOFTWARE\\Microsoft\\Cryptography",
    "/v",
    "MachineGuid",
  ]);
  const n = readRegistryValue([
    "query",
    "HKLM\\SOFTWARE\\Microsoft\\Windows NT\\CurrentVersion",
    "/v",
    "ProductId",
  ]);
  const r = readVolumeSerial();
  const o = getOrCreateInstallId();
  if (t) e.push(["machine_guid", t]);
  if (n) e.push(["windows_product", n]);
  if (r) e.push(["system_volume", r]);
  if (o) e.push(["install_id", o]);
  for (const [i, l] of Object.entries(os.networkInterfaces() || {})) {
    for (const u of l || []) {
      const c = String((u && u.mac) || "").toLowerCase();
      if (c && c !== "00:00:00:00:00:00" && !u.internal) {
        e.push([`mac_${i}`, c]);
      }
    }
  }
  e.push(["platform", `${process.platform}:${os.arch()}:${os.release()}`]);
  const s = e
    .map(([i, l]) => ({ name: i, hash: sha256Hex(`${i}:${l}`) }))
    .filter((i) => /^[a-f0-9]{64}$/.test(i.hash))
    .sort((i, l) => i.name.localeCompare(l.name));
  const a = sha256Hex(s.map((i) => `${i.name}:${i.hash}`).join("|"));
  return {
    version: 1,
    platform: process.platform,
    appVersion: app.getVersion(),
    primaryHash: a,
    confidence: Math.min(100, s.length * 15),
    signals: s,
  };
}
function forceQuitApp() {
  app.isQuiting = true;
  if (pttPhysicalPollTimer) clearInterval(pttPhysicalPollTimer);
  setVoicePowerSave(false);
  try {
    if (uIOhook && pttHookStarted) {
      uIOhook.stop();
      pttHookStarted = false;
    }
  } catch {}
  try {
    clearTimeout(pttControllerCaptureTimer);
    if (controllerScanTimer) clearInterval(controllerScanTimer);
    if (xinputPollTimer) clearInterval(xinputPollTimer);
    controllerScanTimer = null;
    xinputPollTimer = null;
    for (const e of Array.from(controllerMonitors.keys()))
      closeControllerMonitor(e);
  } catch {}
  stopPowerSaveBlocker(_powerSaveId);
  _powerSaveId = null;
  try {
    if (_tray) {
      _tray.destroy();
      _tray = null;
    }
  } catch {}
  destroyVoiceOverlay();
  try {
    if (mainWindow && !mainWindow.isDestroyed()) {
      mainWindow.removeAllListeners("close");
      mainWindow.removeAllListeners("minimize");
      mainWindow.destroy();
    }
  } catch {}
  setImmediate(() => process.exit(0));
}
function hasUpgradeQuitArg(e = process.argv) {
  return (e || []).some(
    (t) => String(t || "").toLowerCase() === "--bosch-upgrade-quit",
  );
}
function handleUpgradeQuitArg(e = process.argv) {
  if (!hasUpgradeQuitArg(e)) return false;
  logClient("updater", "upgrade quit requested", { source: "command-line" });
  forceQuitApp();
  return true;
}
function rememberCloseAction(e) {
  const t = loadConfig();
  t.closeAction = e;
  saveConfig(t);
}
function applyCloseAction(e) {
  if (e === "quit") {
    forceQuitApp();
    return;
  }
  mainWindow.hide();
  getOrCreateTray();
}
let _closePromptOpen = false;
async function confirmCloseAction(e) {
  if (app.isQuiting) return;
  e.preventDefault();
  const t = loadConfig().closeAction;
  if (t === "tray" || t === "quit") {
    applyCloseAction(t);
    return;
  }
  if (_closePromptOpen) return;
  _closePromptOpen = true;
  let n;
  try {
    n = await dialog.showMessageBox(mainWindow, {
      type: "question",
      buttons: ["Minimize to tray", "Close app", "Cancel"],
      defaultId: 0,
      cancelId: 2,
      title: "Close Bosch Island?",
      message: "What should happen when you close Bosch Island?",
      detail:
        "You can minimize it to the hidden icons tray or close the app completely.",
      checkboxLabel: "Remember my choice",
      checkboxChecked: false,
    });
  } finally {
    _closePromptOpen = false;
  }
  if (n.response === 2) return;
  const r = n.response === 1 ? "quit" : "tray";
  if (n.checkboxChecked) rememberCloseAction(r);
  applyCloseAction(r);
}
let mainWindow = null;
let voiceOverlayWindow = null;
let voiceOverlayTimer = null;
let voiceOverlayState = {
  enabled: false,
  connected: false,
  speaking: false,
  muted: false,
};
let voiceOverlayStatus = {
  visible: false,
  reason: "Overlay is starting",
  title: "",
  process: "",
};
let mapOverlayWindow = null;
let clientLog = null;
let mapOverlayState = {};
let mapOverlayResizeMode = false;
let mapOverlayClampingBounds = false;
let mapOverlayShortcut = null;
let mapOverlayLockShortcut = null;
let mapOverlayMoveSession = null;
let _powerSaveId = null;
let _voicePowerSaveId = null;
let _tray = null;
let GetForegroundWindow = null;
let GetWindowTextW = null;
let GetClientRect = null;
let ClientToScreen = null;
let IsIconic = null;
let GetWindowThreadProcessId = null;
let OpenProcess = null;
let QueryFullProcessImageNameW = null;
let CloseHandle = null;
let WIN_RECT = null;
let WIN_POINT = null;
let gameWindowApiInitialized = false;
function initGameWindowApi() {
  if (gameWindowApiInitialized) return !!GetForegroundWindow;
  gameWindowApiInitialized = true;
  if (process.platform !== "win32" || !koffi) return false;
  try {
    const e = koffi.load("user32.dll");
    WIN_RECT = koffi.struct("BOSCH_WIN_RECT", {
      left: "int32",
      top: "int32",
      right: "int32",
      bottom: "int32",
    });
    WIN_POINT = koffi.struct("BOSCH_WIN_POINT", { x: "int32", y: "int32" });
    GetForegroundWindow = e.func("void* GetForegroundWindow()");
    GetWindowTextW = e.func(
      "int GetWindowTextW(void* hWnd, void* lpString, int nMaxCount)",
    );
    GetClientRect = e.func(
      "int GetClientRect(void* hWnd, _Out_ BOSCH_WIN_RECT* lpRect)",
    );
    ClientToScreen = e.func(
      "int ClientToScreen(void* hWnd, _Inout_ BOSCH_WIN_POINT* lpPoint)",
    );
    IsIconic = e.func("int IsIconic(void* hWnd)");
    GetWindowThreadProcessId = e.func(
      "uint32 GetWindowThreadProcessId(void* hWnd, _Out_ uint32* lpdwProcessId)",
    );
    const t = koffi.load("kernel32.dll");
    OpenProcess = t.func(
      "void* OpenProcess(uint32 dwDesiredAccess, int bInheritHandle, uint32 dwProcessId)",
    );
    QueryFullProcessImageNameW = t.func(
      "int QueryFullProcessImageNameW(void* hProcess, uint32 dwFlags, void* lpExeName, _Inout_ uint32* lpdwSize)",
    );
    CloseHandle = t.func("int CloseHandle(void* hObject)");
    return true;
  } catch (e) {
    console.warn("Game window overlay unavailable:", e.message);
    GetForegroundWindow = null;
    return false;
  }
}
function foregroundWindowTitle(e) {
  const t = Buffer.alloc(512);
  const n = GetWindowTextW(e, t, 255);
  if (n <= 0) return "";
  return t.toString("utf16le", 0, n * 2).trim();
}
function queryForegroundProcess(e) {
  if (
    !e ||
    !GetWindowThreadProcessId ||
    !OpenProcess ||
    !QueryFullProcessImageNameW
  ) {
    return { process: "", accessDenied: false };
  }
  const t = Buffer.alloc(4);
  if (!GetWindowThreadProcessId(e, t))
    return { process: "", accessDenied: false };
  const n = OpenProcess(4096, 0, t.readUInt32LE(0));
  if (!n) return { process: "", accessDenied: true };
  try {
    const r = Buffer.alloc(2048);
    const o = Buffer.alloc(4);
    o.writeUInt32LE(1024, 0);
    if (!QueryFullProcessImageNameW(n, 0, r, o))
      return { process: "", accessDenied: false };
    const s = Math.min(o.readUInt32LE(0), 1024);
    const a = r.toString("utf16le", 0, s * 2).trim();
    return {
      process: path.win32.basename(a).toLowerCase(),
      accessDenied: false,
    };
  } finally {
    CloseHandle(n);
  }
}
function foregroundWindowProcess(e) {
  return queryForegroundProcess(e).process;
}
function updateFailureCategory(e) {
  const t = String((e && e.message) || "");
  if (/integrity|SHA-256/i.test(t)) return "hash";
  if (/Program Files|supported installation|will not be installed/i.test(t))
    return "install-location";
  if (/timeout/i.test(t)) return "timeout";
  if (/No installer/i.test(t)) return "installer-missing";
  return "download";
}
function logClient(e, t, n) {
  try {
    if (!clientLog && app.isReady()) {
      clientLog = createClientLog(path.join(app.getPath("userData"), "logs"));
    }
    if (clientLog) clientLog.write(e, t, n);
  } catch {
    console.warn("client log failed");
  }
}
function ensureClientLog() {
  if (!app.isReady()) return null;
  if (!clientLog) {
    clientLog = createClientLog(path.join(app.getPath("userData"), "logs"));
  }
  return clientLog;
}
function isProcessElevated() {
  try {
    const e = execFileSync("whoami", ["/groups"], {
      encoding: "utf8",
      windowsHide: true,
      timeout: 4e3,
    });
    return /High Mandatory Level/.test(e);
  } catch {
    return false;
  }
}
function privateUpdateOrigin() {
  if (!String(app.getVersion() || "").includes("-test")) return "";
  try {
    const e = JSON.parse(
      fs.readFileSync(path.join(__dirname, "update-channel.json"), "utf8"),
    );
    const t = new URL(String(e.origin || ""));
    if (!["http:", "https:"].includes(t.protocol)) return "";
    if (!["127.0.0.1", "localhost"].includes(t.hostname)) return "";
    return t.origin;
  } catch {
    return "";
  }
}
function theIsleWindowDetails(e) {
  if (!e)
    return {
      matches: false,
      reason: "No foreground window",
      title: "",
      process: "",
    };
  if (IsIconic(e))
    return {
      matches: false,
      reason: "The game is minimized",
      title: "",
      process: "",
    };
  const t = foregroundWindowTitle(e);
  const n = t.replace(/[^a-z0-9]/gi, "").toLowerCase();
  const r = foregroundWindowProcess(e);
  const o = n === "theisle" || n.startsWith("theisle");
  const s =
    r === "theisle.exe" ||
    r === "theisleclient-win64-shipping.exe" ||
    r.startsWith("theisleclient");
  return {
    matches: o || s,
    reason: o || s ? "" : "The Isle is not the foreground window",
    title: t,
    process: r,
  };
}
function setVoiceOverlayStatus(e) {
  const t = { ...voiceOverlayStatus, ...e };
  const n = Object.keys(t).some((r) => t[r] !== voiceOverlayStatus[r]);
  voiceOverlayStatus = t;
  if (n && mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("voice-overlay-status", voiceOverlayStatus);
  }
}
function gameClientBounds(e) {
  const t = {};
  const n = { x: 0, y: 0 };
  if (!GetClientRect(e, t) || !ClientToScreen(e, n)) return null;
  const r = {
    x: n.x + Math.max(0, Number(t.right || 0) - Number(t.left || 0)),
    y: n.y + Math.max(0, Number(t.bottom || 0) - Number(t.top || 0)),
  };
  const o = screen.screenToDipPoint(n);
  const s = screen.screenToDipPoint(r);
  const a = s.x - o.x;
  const i = s.y - o.y;
  if (a < 640 || i < 360) return null;
  return { x: o.x, y: o.y, width: a, height: i };
}
function refreshVoiceOverlay() {
  if (!voiceOverlayWindow || voiceOverlayWindow.isDestroyed()) return;
  if (!initGameWindowApi()) {
    setVoiceOverlayStatus({
      visible: false,
      reason: "Windows game detection is unavailable",
      title: "",
      process: "",
    });
    return;
  }
  if (!voiceOverlayState.enabled) {
    voiceOverlayWindow.hide();
    setVoiceOverlayStatus({
      visible: false,
      reason: "Overlay is disabled",
      title: "",
      process: "",
    });
    return;
  }
  const e = GetForegroundWindow();
  const t = theIsleWindowDetails(e);
  if (!t.matches) {
    voiceOverlayWindow.hide();
    setVoiceOverlayStatus({
      visible: false,
      reason: t.reason,
      title: t.title,
      process: t.process,
    });
    return;
  }
  const n = gameClientBounds(e);
  if (!n) {
    voiceOverlayWindow.hide();
    setVoiceOverlayStatus({
      visible: false,
      reason: "The game window is too small or unavailable",
      title: t.title,
      process: t.process,
    });
    return;
  }
  const r = Math.round(n.x);
  const o = Math.round(n.y);
  const s = { x: r, y: o, width: 170, height: 36 };
  const a = voiceOverlayWindow.getBounds();
  if (
    a.x !== s.x ||
    a.y !== s.y ||
    a.width !== s.width ||
    a.height !== s.height
  ) {
    voiceOverlayWindow.setBounds(s, false);
  }
  if (!voiceOverlayWindow.isVisible()) voiceOverlayWindow.showInactive();
  setVoiceOverlayStatus({
    visible: true,
    reason: "Visible over The Isle",
    title: t.title,
    process: t.process,
  });
}
const {
  CaptionService,
  createCaptionOverlay,
  launchCaptionWorker,
} = require("./caption-service");
const { pathToFileURL } = require("node:url");
const captionAppURL = pathToFileURL(
  path.join(__dirname, "src", "index.html"),
).href;
const subtitleOverlay = createCaptionOverlay({
  BrowserWindow,
  directory: __dirname,
  lastPageVisible: (e, t) => subtitleService.lastPageVisible(e, t),
  getGameBounds() {
    if (!initGameWindowApi()) return null;
    const e = GetForegroundWindow();
    if (!e || IsIconic(e)) return null;
    const t = foregroundWindowProcess(e);
    if (
      t !== "theisle.exe" &&
      !/^theisleclient(?:-win64-(?:shipping|test))?\.exe$/i.test(t)
    )
      return null;
    return gameClientBounds(e);
  },
});
const subtitleService = new CaptionService({
  spawnWorker: () =>
    launchCaptionWorker(path.join(process.resourcesPath, "captions-engine")),
  showRows: subtitleOverlay.setRows,
  onError(e) {
    if (mainWindow && !mainWindow.isDestroyed())
      mainWindow.webContents.send("captions:error", e);
  },
});
function isCaptionApp(e) {
  if (
    !mainWindow ||
    mainWindow.isDestroyed() ||
    e.sender !== mainWindow.webContents
  )
    return false;
  const t = e.senderFrame;
  return (
    !!t &&
    t === e.sender.mainFrame &&
    t.url.split(/[?#]/, 1)[0] === captionAppURL
  );
}
ipcMain.handle("captions:session", (e, t) =>
  isCaptionApp(e)
    ? subtitleService.setSession(t)
    : { ok: false, error: "Subtitles unavailable here." },
);
ipcMain.on("captions:speakers", (e, t, n) => {
  if (isCaptionApp(e)) subtitleService.setSpeakers(t, n);
});
ipcMain.on("captions:audio", (e, t, n) => {
  if (isCaptionApp(e)) subtitleService.audio(t, n);
});
function createVoiceOverlay() {
  voiceOverlayWindow = new BrowserWindow({
    width: 170,
    height: 36,
    frame: false,
    transparent: false,
    backgroundColor: "#0c1018",
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    closable: false,
    focusable: false,
    show: false,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, "voice-overlay-preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      backgroundThrottling: false,
    },
  });
  voiceOverlayWindow.setIgnoreMouseEvents(true, { forward: false });
  voiceOverlayWindow.setAlwaysOnTop(true, "screen-saver", 1);
  voiceOverlayWindow.setVisibleOnAllWorkspaces(true, {
    visibleOnFullScreen: true,
  });
  voiceOverlayWindow.loadFile(
    path.join(__dirname, "src", "voice-overlay.html"),
  );
  voiceOverlayWindow.webContents.on("did-finish-load", () => {
    voiceOverlayWindow.webContents.send(
      "voice-overlay-state",
      voiceOverlayState,
    );
    refreshVoiceOverlay();
  });
  voiceOverlayTimer = setInterval(refreshVoiceOverlay, 500);
}
function destroyVoiceOverlay() {
  if (voiceOverlayTimer) clearInterval(voiceOverlayTimer);
  voiceOverlayTimer = null;
  if (voiceOverlayWindow && !voiceOverlayWindow.isDestroyed())
    voiceOverlayWindow.destroy();
  voiceOverlayWindow = null;
}
function visibleWindowPosition(e = {}, t = 300, n = 300) {
  const r = Number(e.x);
  const o = Number(e.y);
  const s = screen.getAllDisplays();
  const a =
    Number.isFinite(r) &&
    Number.isFinite(o) &&
    s.some((l) => {
      const u = l.workArea || l.bounds;
      const c = Math.min(r + t, u.x + u.width) - Math.max(r, u.x);
      const f = Math.min(o + n, u.y + u.height) - Math.max(o, u.y);
      return c >= 80 && f >= 80;
    });
  if (a) return { x: Math.round(r), y: Math.round(o) };
  const i = screen.getPrimaryDisplay().workArea;
  return {
    x: Math.round(i.x + (i.width - t) / 2),
    y: Math.round(i.y + (i.height - n) / 2),
  };
}
function savedDesktopWindowPosition(e = {}, t = 300, n = 300) {
  const r = Number(e.x);
  const o = Number(e.y);
  if (Number.isFinite(r) && Number.isFinite(o)) {
    return { x: Math.round(r), y: Math.round(o) };
  }
  const s = screen.getPrimaryDisplay().workArea;
  return {
    x: Math.round(s.x + (s.width - t) / 2),
    y: Math.round(s.y + (s.height - n) / 2),
  };
}
function ensureWindowVisible(e) {
  if (!e || e.isDestroyed()) return;
  const t = e.getBounds();
  const n = visibleWindowPosition(t, t.width, t.height);
  if (n.x !== t.x || n.y !== t.y) {
    e.setPosition(n.x, n.y, false);
  }
}
function displayScaleForBounds(e) {
  try {
    const t = screen.getDisplayMatching(e || screen.getPrimaryDisplay().bounds);
    return Math.max(1, Number(t?.scaleFactor || 1));
  } catch {
    return 1;
  }
}
function mapOverlaySizeLimits(e = null) {
  void e;
  return { min: 300, max: 900 };
}
function applyMapOverlaySizeLimits(e) {
  if (!e || e.isDestroyed()) return mapOverlaySizeLimits();
  const t = mapOverlaySizeLimits(e.getBounds());
  e.setMinimumSize(t.min, t.min);
  e.setMaximumSize(t.max, t.max);
  return t;
}
function clampMapOverlayWindowBounds(e) {
  if (!e || e.isDestroyed() || mapOverlayClampingBounds) return;
  const t = e.getBounds();
  const n = mapOverlaySizeLimits(t);
  const r = Math.max(n.min, Math.min(n.max, Math.min(t.width, t.height)));
  if (t.width === r && t.height === r) return;
  mapOverlayClampingBounds = true;
  try {
    e.setBounds({ x: t.x, y: t.y, width: r, height: r }, false);
    saveConfig({ mapOverlayBounds: e.getBounds() });
  } finally {
    mapOverlayClampingBounds = false;
  }
}
function cursorDipPoint() {
  const e = screen.getCursorScreenPoint();
  try {
    return screen.screenToDipPoint(e);
  } catch {
    return e;
  }
}
function createMapOverlay() {
  if (mapOverlayWindow && !mapOverlayWindow.isDestroyed())
    return mapOverlayWindow;
  const e = loadConfig();
  const t = e.mapOverlayBounds || {};
  const n = Number(t.width || 300);
  const r = Number(t.height || 300);
  const o = [n, r].filter(Number.isFinite);
  const s = o.length ? Math.min(...o) : 300;
  let a = s;
  let i = s;
  let l = savedDesktopWindowPosition(t, a, i);
  const u = mapOverlaySizeLimits({ ...l, width: a, height: i });
  const c = Math.max(u.min, Math.min(u.max, s));
  a = c;
  i = c;
  l = savedDesktopWindowPosition(t, a, i);
  mapOverlayWindow = new BrowserWindow({
    width: a,
    height: i,
    x: l.x,
    y: l.y,
    minWidth: u.min,
    minHeight: u.min,
    maxWidth: u.max,
    maxHeight: u.max,
    frame: false,
    thickFrame: false,
    transparent: false,
    backgroundColor: "#0b315f",
    resizable: false,
    movable: false,
    minimizable: false,
    maximizable: false,
    focusable: true,
    show: false,
    skipTaskbar: true,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, "map-overlay-preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      backgroundThrottling: false,
    },
  });
  applyMapOverlaySizeLimits(mapOverlayWindow);
  clampMapOverlayWindowBounds(mapOverlayWindow);
  mapOverlayWindow.setAlwaysOnTop(true, "screen-saver", 1);
  mapOverlayWindow.setVisibleOnAllWorkspaces(true, {
    visibleOnFullScreen: true,
  });
  applyMapOverlayLockState(e.mapOverlayLocked === true);
  mapOverlayWindow.on("page-title-updated", (f) => {
    f.preventDefault();
  });
  mapOverlayWindow.setTitle("");
  mapOverlayWindow.loadFile(path.join(__dirname, "src", "map-overlay.html"));
  mapOverlayWindow.webContents.on("did-finish-load", () => {
    mapOverlayWindow.setTitle("");
    mapOverlayWindow.webContents.send("map-overlay-state", mapOverlayState);
    mapOverlayWindow.webContents.send(
      "map-overlay-lock-state",
      loadConfig().mapOverlayLocked === true,
    );
    mapOverlayWindow.webContents.send(
      "map-overlay-resize-mode-state",
      mapOverlayResizeMode === true,
    );
  });
  mapOverlayWindow.on("moved", () => {
    applyMapOverlaySizeLimits(mapOverlayWindow);
    saveConfig({ mapOverlayBounds: mapOverlayWindow.getBounds() });
  });
  mapOverlayWindow.on("resized", () => {
    applyMapOverlaySizeLimits(mapOverlayWindow);
    clampMapOverlayWindowBounds(mapOverlayWindow);
    saveConfig({ mapOverlayBounds: mapOverlayWindow.getBounds() });
  });
  mapOverlayWindow.on("hide", () => {
    if (mainWindow && !mainWindow.isDestroyed())
      mainWindow.webContents.send("map-overlay-visibility", false);
  });
  mapOverlayWindow.on("show", () => {
    if (mainWindow && !mainWindow.isDestroyed())
      mainWindow.webContents.send("map-overlay-visibility", true);
  });
  return mapOverlayWindow;
}
function applyMapOverlayLockState(e) {
  if (!mapOverlayWindow || mapOverlayWindow.isDestroyed()) return false;
  if (e === true) mapOverlayResizeMode = false;
  mapOverlayWindow.setResizable(false);
  mapOverlayWindow.setIgnoreMouseEvents(e === true, { forward: true });
  if (!mapOverlayWindow.webContents.isDestroyed()) {
    mapOverlayWindow.webContents.send("map-overlay-lock-state", e === true);
    mapOverlayWindow.webContents.send(
      "map-overlay-resize-mode-state",
      mapOverlayResizeMode === true,
    );
  }
  return e === true;
}
function setMapOverlayResizeMode(e) {
  if (!mapOverlayWindow || mapOverlayWindow.isDestroyed()) return false;
  const t = loadConfig().mapOverlayLocked === true;
  mapOverlayResizeMode = e === true && !t;
  mapOverlayWindow.setResizable(false);
  if (!mapOverlayWindow.webContents.isDestroyed()) {
    mapOverlayWindow.webContents.send(
      "map-overlay-resize-mode-state",
      mapOverlayResizeMode,
    );
  }
  return mapOverlayResizeMode;
}
function showMapOverlay(e = null) {
  if (e) mapOverlayState = e;
  const t = createMapOverlay();
  clampMapOverlayWindowBounds(t);
  applyMapOverlayLockState(loadConfig().mapOverlayLocked === true);
  if (t.webContents.isLoading()) {
    t.webContents.once("did-finish-load", () =>
      t.webContents.send("map-overlay-state", mapOverlayState),
    );
  } else {
    t.webContents.send("map-overlay-state", mapOverlayState);
  }
  t.showInactive();
  logClient("overlay", "show requested", {
    reason: "user-requested",
    visible: true,
  });
  return { ok: true, visible: true, reason: "user-requested" };
}
function hideMapOverlay() {
  mapOverlayMoveSession = null;
  if (mapOverlayWindow && !mapOverlayWindow.isDestroyed())
    mapOverlayWindow.hide();
  logClient("overlay", "hide requested", { reason: "hidden", visible: false });
  return true;
}
function mapOverlayAccelerator(e) {
  const t = String(e || "").trim();
  if (!t) return "CommandOrControl+Shift+M";
  return (
    t
      .split("+")
      .map((n) => {
        const r = String(n || "").trim();
        if (/^(ctrl|control)$/i.test(r)) return "CommandOrControl";
        if (/^esc$/i.test(r)) return "Escape";
        return r;
      })
      .filter(Boolean)
      .join("+") || "CommandOrControl+Shift+M"
  );
}
function mapOverlayLockAccelerator(e) {
  const t = String(e || "").trim();
  if (!t) return "CommandOrControl+Shift+L";
  return mapOverlayAccelerator(t) || "CommandOrControl+Shift+L";
}
function registerMapOverlayShortcut(e = null) {
  const t = mapOverlayAccelerator(e || loadConfig().mapOverlayShortcut);
  try {
    if (mapOverlayShortcut) globalShortcut.unregister(mapOverlayShortcut);
    const n = globalShortcut.register(t, () => {
      if (mainWindow && !mainWindow.isDestroyed()) {
        mainWindow.webContents.send("map-overlay-toggle-request");
      }
    });
    mapOverlayShortcut = n ? t : null;
    logClient("overlay", "hotkey registration", { ok: n, accelerator: t });
    return { ok: n, accelerator: t };
  } catch (n) {
    return { ok: false, accelerator: t, error: n.message };
  }
}
function setMapOverlayLocked(e) {
  const t = loadConfig();
  t.mapOverlayLocked = e === true;
  saveConfig(t);
  return applyMapOverlayLockState(t.mapOverlayLocked);
}
function toggleMapOverlayLock() {
  setMapOverlayLocked(loadConfig().mapOverlayLocked !== true);
}
function registerMapOverlayLockShortcut(e = null) {
  const t = mapOverlayLockAccelerator(e || loadConfig().mapOverlayLockShortcut);
  try {
    if (mapOverlayLockShortcut)
      globalShortcut.unregister(mapOverlayLockShortcut);
    const n = globalShortcut.register(t, toggleMapOverlayLock);
    mapOverlayLockShortcut = n ? t : null;
    return { ok: n, accelerator: t };
  } catch (n) {
    return { ok: false, accelerator: t, error: n.message };
  }
}
function sendMapOverlayToggleRequest() {
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("map-overlay-toggle-request");
  }
}
function setMapOverlayControllerBinding(e) {
  mapOverlayControllerBinding = e && typeof e === "object" ? e : null;
  mapOverlayControllerPressed.clear();
  if (mapOverlayControllerBinding) {
    ensureControllerMonitorTimer();
    ensureXInputPollTimer();
  } else {
    maybeStopControllerMonitorTimer();
    maybeStopXInputPollTimer();
  }
}
try {
  os.setPriority(process.pid, os.constants.priority.PRIORITY_HIGH);
} catch {}
function stopPowerSaveBlocker(e) {
  try {
    if (e !== null && powerSaveBlocker.isStarted(e)) {
      powerSaveBlocker.stop(e);
    }
  } catch {}
}
function startAppPowerSaveBlocker() {
  stopPowerSaveBlocker(_powerSaveId);
  _powerSaveId = powerSaveBlocker.start("prevent-display-sleep");
}
function setVoicePowerSave(e) {
  if (!e) {
    stopPowerSaveBlocker(_voicePowerSaveId);
    _voicePowerSaveId = null;
    return false;
  }
  if (
    _voicePowerSaveId !== null &&
    powerSaveBlocker.isStarted(_voicePowerSaveId)
  ) {
    return true;
  }
  _voicePowerSaveId = powerSaveBlocker.start("prevent-display-sleep");
  return true;
}
function getOrCreateTray() {
  if (_tray) return _tray;
  const e = path.join(__dirname, "assets", "icon.ico");
  const t = fs.existsSync(e)
    ? nativeImage.createFromPath(e)
    : nativeImage.createEmpty();
  _tray = new Tray(t);
  _tray.setToolTip("Bosch Island");
  _tray.setContextMenu(
    Menu.buildFromTemplate([
      {
        label: "Show",
        click: () => {
          if (mainWindow) {
            mainWindow.show();
            mainWindow.focus();
          }
        },
      },
      {
        label: "Quit",
        click: () => {
          forceQuitApp();
        },
      },
    ]),
  );
  _tray.on("click", () => {
    if (mainWindow) {
      mainWindow.show();
      mainWindow.focus();
    }
  });
  return _tray;
}
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: "#0f1117",
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
      autoplayPolicy: "no-user-gesture-required",
      backgroundThrottling: false,
    },
    icon: path.join(__dirname, "assets", "icon.ico"),
  });
  mainWindow.loadFile(path.join(__dirname, "src", "index.html"));
  mainWindow.webContents.on("did-start-navigation", (e, t, n, r) => {
    if (r && !n) subtitleService.close();
  });
  mainWindow.webContents.on("render-process-gone", () =>
    subtitleService.close(),
  );
  mainWindow.webContents.once("destroyed", () => subtitleService.close());
  mainWindow.webContents.on("did-finish-load", () => {
    mainWindow.webContents
      .executeJavaScript(
        `(function () {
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
    })();`,
      )
      .catch(() => {});
  });
  mainWindow.webContents.setWindowOpenHandler(({ url: e }) => {
    shell.openExternal(e);
    return { action: "deny" };
  });
  mainWindow.on("close", (e) => {
    confirmCloseAction(e);
  });
  Menu.setApplicationMenu(null);
}
function keyCodeToUiohook(e) {
  if (!UiohookKey || !e) return null;
  if (e === "Space") return UiohookKey.Space;
  if (e === "ShiftLeft") return UiohookKey.Shift;
  if (e === "ShiftRight") return UiohookKey.ShiftRight;
  if (e === "ControlLeft") return UiohookKey.Ctrl;
  if (e === "ControlRight") return UiohookKey.CtrlRight;
  if (e === "AltLeft") return UiohookKey.Alt;
  if (e === "AltRight") return UiohookKey.AltRight;
  if (e === "MetaLeft") return UiohookKey.Meta;
  if (e === "MetaRight") return UiohookKey.MetaRight;
  if (/^Key[A-Z]$/.test(e)) return UiohookKey[e.slice(3)];
  if (/^Digit[0-9]$/.test(e)) return UiohookKey[e.slice(5)];
  if (/^Numpad[0-9]$/.test(e)) return UiohookKey[e];
  return UiohookKey[e] ?? null;
}
function normalizeMouseButton(e) {
  if (e == null || e === "") return null;
  const t = Number(e);
  if (Number.isFinite(t)) return t;
  const n = typeof e === "string" ? e : "";
  const r = n.match(/\d+/);
  if (!r) return null;
  const o = Number(r[0]);
  return Number.isFinite(o) ? o : null;
}
function mouseButtonFromCode(e) {
  const t = Number(String(e || "").replace("Mouse", ""));
  return Number.isInteger(t) ? t : null;
}
function mouseButtonCandidates(e) {
  const t = normalizeMouseButton(pttHookConfig.pttMouseNativeButton);
  if (t != null) return [t];
  const n = mouseButtonFromCode(e);
  return [[1], [3], [2], [4, 8], [5, 9]][n] || [];
}
function pttMatchesKeyboard(e) {
  if (!pttHookConfig.enabled || pttHookConfig.pttIsMouseBtn) return false;
  const t = Number(pttHookConfig.pttNativeKeycode);
  if (Number.isInteger(t) && t > 0) return e.keycode === t;
  return e.keycode === keyCodeToUiohook(pttHookConfig.pttKey);
}
function pttMatchesMouse(e) {
  if (!pttHookConfig.enabled || !pttHookConfig.pttIsMouseBtn) return false;
  const t = normalizeMouseButton(e.button);
  if (t == null) return false;
  return mouseButtonCandidates(pttHookConfig.pttKey).includes(t);
}
function initAsyncKeyState() {
  if (GetAsyncKeyState) return true;
  if (process.platform !== "win32" || !koffi) return false;
  try {
    GetAsyncKeyState = koffi
      .load("user32.dll")
      .func("int16 GetAsyncKeyState(int32 vKey)");
    return true;
  } catch (e) {
    GetAsyncKeyState = null;
    return false;
  }
}
function pttVirtualKey() {
  if (pttHookConfig.pttIsMouseBtn) {
    const n = normalizeMouseButton(pttHookConfig.pttMouseNativeButton);
    const r = { 1: 1, 2: 2, 3: 4, 4: 5, 5: 6, 8: 5, 9: 6 };
    if (n != null && r[n]) return r[n];
    const o = { 0: 1, 1: 4, 2: 2, 3: 5, 4: 6 };
    return o[mouseButtonFromCode(pttHookConfig.pttKey)] || null;
  }
  const e = String(pttHookConfig.pttKey || "");
  const t = {
    Space: 32,
    Enter: 13,
    NumpadEnter: 13,
    Tab: 9,
    Escape: 27,
    Backspace: 8,
    ShiftLeft: 160,
    ShiftRight: 161,
    ControlLeft: 162,
    ControlRight: 163,
    AltLeft: 164,
    AltRight: 165,
    MetaLeft: 91,
    MetaRight: 92,
    ArrowLeft: 37,
    ArrowUp: 38,
    ArrowRight: 39,
    ArrowDown: 40,
    Delete: 46,
    Insert: 45,
    Home: 36,
    End: 35,
    PageUp: 33,
    PageDown: 34,
    CapsLock: 20,
    NumLock: 144,
    ScrollLock: 145,
    Pause: 19,
    PrintScreen: 44,
    Backquote: 192,
    Minus: 189,
    Equal: 187,
    BracketLeft: 219,
    BracketRight: 221,
    Backslash: 220,
    Semicolon: 186,
    Quote: 222,
    Comma: 188,
    Period: 190,
    Slash: 191,
    IntlBackslash: 226,
    NumpadAdd: 107,
    NumpadSubtract: 109,
    NumpadMultiply: 106,
    NumpadDivide: 111,
    NumpadDecimal: 110,
  };
  if (t[e]) return t[e];
  if (/^Key[A-Z]$/.test(e)) return e.charCodeAt(3);
  if (/^Digit[0-9]$/.test(e)) return e.charCodeAt(5);
  if (/^Numpad[0-9]$/.test(e)) return 96 + Number(e.slice(6));
  if (/^F([1-9]|1[0-9]|2[0-4])$/.test(e)) return 111 + Number(e.slice(1));
  return null;
}
function refreshPttPhysicalPoll() {
  pttPhysicalRead = null;
  if (pttPhysicalPollTimer) {
    clearInterval(pttPhysicalPollTimer);
    pttPhysicalPollTimer = null;
  }
  if (
    !pttHookConfig.enabled ||
    pttHookConfig.pttIsGamepad ||
    !initAsyncKeyState()
  )
    return;
  const e = pttVirtualKey();
  if (!e) return;
  const t = ["Enter", "NumpadEnter"].includes(pttHookConfig.pttKey);
  let n = false;
  let r = false;
  pttPhysicalRead = (o = null) => {
    if (o === false) {
      n = false;
      r = true;
      samplePtt(false);
      return;
    }
    if (o === true) r = false;
    if (o !== null) n = o;
    try {
      const s = (GetAsyncKeyState(e) & 32768) !== 0;
      if (!s) r = false;
      if (!s && o !== true) n = false;
      samplePtt(s && !r && (!t || n), o === null);
    } catch (s) {
      samplePtt(null);
    }
  };
  pttPhysicalRead();
  pttPhysicalPollTimer = setInterval(pttPhysicalRead, 65);
}
const XINPUT_BUTTONS = [
  { mask: 4096, label: "Controller: A / Cross" },
  { mask: 8192, label: "Controller: B / Circle" },
  { mask: 16384, label: "Controller: X / Square" },
  { mask: 32768, label: "Controller: Y / Triangle" },
  { mask: 256, label: "Controller: LB / L1" },
  { mask: 512, label: "Controller: RB / R1" },
  { mask: 32, label: "Controller: Back / Share" },
  { mask: 16, label: "Controller: Start / Options" },
  { mask: 64, label: "Controller: L3" },
  { mask: 128, label: "Controller: R3" },
  { mask: 1, label: "Controller: D-Pad Up" },
  { mask: 2, label: "Controller: D-Pad Down" },
  { mask: 4, label: "Controller: D-Pad Left" },
  { mask: 8, label: "Controller: D-Pad Right" },
];
const STANDARD_GAMEPAD_XINPUT_BINDINGS = [
  { xinputButtonMask: 4096, label: "Controller: A / Cross" },
  { xinputButtonMask: 8192, label: "Controller: B / Circle" },
  { xinputButtonMask: 16384, label: "Controller: X / Square" },
  { xinputButtonMask: 32768, label: "Controller: Y / Triangle" },
  { xinputButtonMask: 256, label: "Controller: LB / L1" },
  { xinputButtonMask: 512, label: "Controller: RB / R1" },
  { xinputTrigger: "left", label: "Controller: LT / L2" },
  { xinputTrigger: "right", label: "Controller: RT / R2" },
  { xinputButtonMask: 32, label: "Controller: Back / Share" },
  { xinputButtonMask: 16, label: "Controller: Start / Options" },
  { xinputButtonMask: 64, label: "Controller: L3" },
  { xinputButtonMask: 128, label: "Controller: R3" },
  { xinputButtonMask: 1, label: "Controller: D-Pad Up" },
  { xinputButtonMask: 2, label: "Controller: D-Pad Down" },
  { xinputButtonMask: 4, label: "Controller: D-Pad Left" },
  { xinputButtonMask: 8, label: "Controller: D-Pad Right" },
];
function initXInput() {
  if (XInputGetState) return true;
  if (process.platform !== "win32") return false;
  if (!koffi) {
    xinputLoadStatus = {
      available: false,
      dll: "",
      error: "koffi unavailable",
    };
    return false;
  }
  try {
    const e = koffi.struct("XINPUT_GAMEPAD", {
      wButtons: "uint16",
      bLeftTrigger: "uint8",
      bRightTrigger: "uint8",
      sThumbLX: "int16",
      sThumbLY: "int16",
      sThumbRX: "int16",
      sThumbRY: "int16",
    });
    const t = koffi.struct("XINPUT_STATE", {
      dwPacketNumber: "uint32",
      Gamepad: e,
    });
    for (const n of ["xinput1_4.dll", "xinput9_1_0.dll", "xinput1_3.dll"]) {
      try {
        XInputGetState = koffi
          .load(n)
          .func(
            "uint32 XInputGetState(uint32 dwUserIndex, _Out_ XINPUT_STATE* pState)",
          );
        xinputLoadStatus = { available: true, dll: n, error: "" };
        return true;
      } catch (r) {
        xinputLoadStatus = { available: false, dll: n, error: r.message };
      }
    }
  } catch (e) {
    lastControllerEvent = { type: "error", message: e.message, ts: Date.now() };
    xinputLoadStatus = { available: false, dll: "", error: e.message };
  }
  return false;
}
function getXInputState(e) {
  if (!initXInput()) return null;
  const t = {};
  try {
    const n = XInputGetState(e, t);
    if (n !== 0 || !t.Gamepad) return null;
    return t;
  } catch (n) {
    lastControllerEvent = { type: "error", message: n.message, ts: Date.now() };
    return null;
  }
}
function listXInputDevices() {
  if (!initXInput()) return [];
  const e = [];
  for (let t = 0; t < 4; t++) {
    if (getXInputState(t))
      e.push({
        key: `xinput:${t}`,
        label: `Xbox / XInput Controller ${t + 1}`,
      });
  }
  return e;
}
function controllerDiagnosticSnapshot(e = null) {
  return {
    ts: Date.now(),
    pttActive,
    pttEnabled: !!pttHookConfig.enabled,
    pttIsGamepad: !!pttHookConfig.pttIsGamepad,
    pttGamepadButton: pttHookConfig.pttGamepadButton,
    controllerBinding: pttHookConfig.pttControllerBinding || null,
    effectiveBinding: effectiveXInputBinding(),
    xinput: {
      available: !!initXInput(),
      dll: xinputLoadStatus.dll,
      error: xinputLoadStatus.error,
      polling: !!xinputPollTimer,
      pressed: Array.from(xinputPressed.values()).some(Boolean),
      slots: e || [],
    },
    hid: {
      available: !!HID,
      polling: !!controllerScanTimer,
      pressed: Array.from(controllerPressed.values()).some(
        (t) => t.pressed && Date.now() - t.at < PTT_SAFETY_TIMEOUT_MS,
      ),
      devices: controllerMonitors.size,
    },
    lastEvent: lastControllerEvent,
  };
}
function sendControllerDiagnostic(e, t = false) {
  lastControllerDiagnostic = e || controllerDiagnosticSnapshot();
  const n = Date.now();
  if (!t && n - lastControllerDiagnosticSentAt < 250) return;
  lastControllerDiagnosticSentAt = n;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send(
      "ptt-controller-diagnostic",
      lastControllerDiagnostic,
    );
  }
}
function xinputControlPressed(e, t) {
  if (!e || !t) return false;
  if (t.xinputTrigger === "left") return Number(e.bLeftTrigger || 0) > 80;
  if (t.xinputTrigger === "right") return Number(e.bRightTrigger || 0) > 80;
  const n = Number(t.xinputButtonMask || 0);
  return n > 0 && (Number(e.wButtons || 0) & n) !== 0;
}
function xinputBindingFromGamepadButton(e) {
  const t = Number(e);
  if (!Number.isInteger(t) || t < 0) return null;
  const n = STANDARD_GAMEPAD_XINPUT_BINDINGS[t];
  if (!n) return null;
  return {
    type: "xinput",
    deviceKey: "",
    xinputIndex: -1,
    xinputButtonMask: n.xinputButtonMask || 0,
    xinputTrigger: n.xinputTrigger || "",
    label: n.label,
  };
}
function effectiveXInputBinding() {
  const e = pttHookConfig.pttControllerBinding;
  if (e?.type === "xinput") return e;
  if (e) return null;
  return xinputBindingFromGamepadButton(pttHookConfig.pttGamepadButton);
}
function firstXInputPressed(e, t) {
  if (!e || !t) return null;
  const n = Number(t.wButtons || 0) & ~Number(e.wButtons || 0);
  const r = XINPUT_BUTTONS.find((o) => (n & o.mask) !== 0);
  if (r) return { xinputButtonMask: r.mask, label: r.label };
  if (Number(t.bLeftTrigger || 0) > 80 && Number(e.bLeftTrigger || 0) <= 30)
    return { xinputTrigger: "left", label: "Controller: LT / L2" };
  if (Number(t.bRightTrigger || 0) > 80 && Number(e.bRightTrigger || 0) <= 30)
    return { xinputTrigger: "right", label: "Controller: RT / R2" };
  return null;
}
function controllerDeviceKey(e) {
  return [
    e.vendorId || 0,
    e.productId || 0,
    e.usagePage || 0,
    e.usage || 0,
    e.interface || 0,
    e.product || "",
    e.path || "",
  ].join("|");
}
function controllerDeviceLabel(e) {
  const t =
    String(e.product || e.manufacturer || "Controller").trim() || "Controller";
  const n = Number(e.vendorId || 0)
    .toString(16)
    .padStart(4, "0");
  const r = Number(e.productId || 0)
    .toString(16)
    .padStart(4, "0");
  return `${t} (${n}:${r})`;
}
function isControllerHidDevice(e) {
  const t = Number(e.usagePage || 0);
  const n = Number(e.usage || 0);
  if (t === 1 && [4, 5, 8].includes(n)) return true;
  const r = `${e.product || ""} ${e.manufacturer || ""}`.toLowerCase();
  return /\b(gamepad|controller|joystick|dualsense|dualshock|xbox|playstation|wireless controller)\b/.test(
    r,
  );
}
function isXboxHidDevice(e) {
  const t = Number(e.vendorId || 0);
  const n = `${e.product || ""} ${e.manufacturer || ""}`.toLowerCase();
  return t === 1118 || /\bxbox\b/.test(n);
}
function listControllerHidDevices() {
  if (!HID) return [];
  try {
    return HID.devices().filter(
      (e) => isControllerHidDevice(e) && !isXboxHidDevice(e),
    );
  } catch (e) {
    lastControllerEvent = { type: "error", message: e.message, ts: Date.now() };
    return [];
  }
}
function bindingMatchesDevice(e, t) {
  if (!e) return false;
  if (e.deviceKey && e.deviceKey === controllerDeviceKey(t)) return true;
  return (
    Number(e.vendorId || 0) === Number(t.vendorId || 0) &&
    Number(e.productId || 0) === Number(t.productId || 0) &&
    String(e.product || "") === String(t.product || "")
  );
}
function controllerBitPressed(e, t) {
  if (!t || !e || t.byteIndex == null || t.bitMask == null) return false;
  const n = Number(t.byteIndex);
  const r = Number(t.bitMask);
  if (!Number.isInteger(n) || n < 0 || n >= e.length) return false;
  return (e[n] & r) !== 0;
}
function firstPressedBit(e, t) {
  if (!e || !t) return null;
  const n = Math.min(e.length, t.length);
  for (let r = 0; r < n; r++) {
    const o = t[r] & ~e[r];
    if (!o) continue;
    for (let s = 0; s < 8; s++) {
      const a = 1 << s;
      if ((o & a) !== 0) return { byteIndex: r, bitMask: a, bit: s };
    }
  }
  return null;
}
function updateControllerPttState() {
  if (!pttHookConfig.enabled || !pttHookConfig.pttIsGamepad) return;
  if (effectiveXInputBinding()) {
    samplePtt(
      xinputPressed.size
        ? Array.from(xinputPressed.values()).some(Boolean)
        : null,
      xinputPressed.size > 0,
    );
  } else {
    const e = Date.now();
    const t = Array.from(controllerPressed.values()).filter(
      (n) => e - n.at < PTT_SAFETY_TIMEOUT_MS,
    );
    if (!t.some((n) => n.pressed)) samplePtt(t.length ? false : null);
  }
}
function finishPttControllerCapture(e) {
  const t = pttControllerCaptureResolve;
  if (!t) return;
  clearTimeout(pttControllerCaptureTimer);
  pttControllerCaptureResolve = null;
  pttControllerCaptureTimer = null;
  t(e || { unavailable: true });
}
function pollXInputControllers() {
  if (!initXInput()) return;
  const e = [];
  for (let t = 0; t < 4; t++) {
    const n = getXInputState(t);
    const r = `xinput:${t}`;
    if (!n?.Gamepad) {
      xinputPressed.delete(r);
      xinputPrevious.delete(r);
      e.push({ index: t, connected: false });
      continue;
    }
    const o = xinputPrevious.get(r);
    const s = n.Gamepad;
    xinputPrevious.set(r, { ...s });
    e.push({
      index: t,
      connected: true,
      buttons: Number(s.wButtons || 0),
      leftTrigger: Number(s.bLeftTrigger || 0),
      rightTrigger: Number(s.bRightTrigger || 0),
    });
    if (
      pttControllerCaptureResolve &&
      Date.now() - pttControllerCaptureStartedAt > 250 &&
      o
    ) {
      const i = firstXInputPressed(o, s);
      if (i) {
        finishPttControllerCapture({
          key: i.xinputTrigger
            ? `XInput:${i.xinputTrigger}`
            : `XInput:${i.xinputButtonMask}`,
          label: i.label,
          type: "xinput",
          deviceKey: r,
          xinputIndex: t,
          xinputButtonMask: i.xinputButtonMask || 0,
          xinputTrigger: i.xinputTrigger || "",
        });
        return;
      }
    }
    const a = effectiveXInputBinding();
    if (pttHookConfig.pttIsGamepad && a) {
      const i = a.deviceKey
        ? a.deviceKey === r
        : a.xinputIndex == null ||
          a.xinputIndex === -1 ||
          Number(a.xinputIndex) === t;
      const l = i && xinputControlPressed(s, a);
      if (i) xinputPressed.set(r, l);
      else xinputPressed.delete(r);
      if (l)
        lastControllerEvent = {
          type: "down",
          label: a.label || "XInput Controller",
          ts: Date.now(),
        };
    }
    if (mapOverlayControllerBinding?.type === "xinput") {
      const i =
        !mapOverlayControllerBinding.deviceKey ||
        mapOverlayControllerBinding.deviceKey === r ||
        Number(mapOverlayControllerBinding.xinputIndex) === t;
      const l = i && xinputControlPressed(s, mapOverlayControllerBinding);
      const u = mapOverlayControllerPressed.get(r) === true;
      mapOverlayControllerPressed.set(r, !!l);
      if (l && !u) sendMapOverlayToggleRequest();
    }
  }
  if (effectiveXInputBinding()) updateControllerPttState();
  sendControllerDiagnostic(controllerDiagnosticSnapshot(e));
}
function ensureXInputPollTimer() {
  if (xinputPollTimer || !initXInput()) return;
  xinputPollTimer = setInterval(pollXInputControllers, 25);
  pollXInputControllers();
}
function maybeStopXInputPollTimer() {
  if (
    pttControllerCaptureResolve ||
    (pttHookConfig.enabled && pttHookConfig.pttIsGamepad) ||
    !!mapOverlayControllerBinding
  )
    return;
  if (xinputPollTimer) {
    clearInterval(xinputPollTimer);
    xinputPollTimer = null;
  }
  xinputPressed.clear();
  xinputPrevious.clear();
  mapOverlayControllerPressed.clear();
}
function handleControllerData(e, t, n) {
  const r = controllerMonitors.get(e);
  const o = Buffer.from(n);
  const s = r?.lastData;
  if (r) r.lastData = o;
  if (
    pttControllerCaptureResolve &&
    Date.now() - pttControllerCaptureStartedAt > 250 &&
    s
  ) {
    const a = firstPressedBit(s, o);
    if (a) {
      finishPttControllerCapture({
        key: `Controller:${Number(t.vendorId || 0).toString(16)}:${Number(t.productId || 0).toString(16)}:${a.byteIndex}:${a.bitMask}`,
        label: `${controllerDeviceLabel(t)} B${a.byteIndex}.${a.bit}`,
        deviceKey: e,
        vendorId: t.vendorId || 0,
        productId: t.productId || 0,
        product: t.product || "",
        usagePage: t.usagePage || 0,
        usage: t.usage || 0,
        byteIndex: a.byteIndex,
        bitMask: a.bitMask,
      });
      return;
    }
  }
  if (
    pttHookConfig.enabled &&
    pttHookConfig.pttIsGamepad &&
    !effectiveXInputBinding() &&
    (pttHookConfig.pttControllerBinding?.deviceKey
      ? pttHookConfig.pttControllerBinding.deviceKey === e
      : bindingMatchesDevice(pttHookConfig.pttControllerBinding, t))
  ) {
    const a = controllerBitPressed(o, pttHookConfig.pttControllerBinding);
    controllerPressed.set(e, { pressed: a, at: Date.now() });
    lastControllerEvent = {
      type: a ? "down" : "up",
      label:
        pttHookConfig.pttControllerBinding?.label || controllerDeviceLabel(t),
      ts: Date.now(),
    };
    if (a) samplePtt(true, true);
    else updateControllerPttState();
    sendControllerDiagnostic(controllerDiagnosticSnapshot(), true);
  }
  if (
    mapOverlayControllerBinding &&
    mapOverlayControllerBinding.type !== "xinput" &&
    bindingMatchesDevice(mapOverlayControllerBinding, t)
  ) {
    const a = controllerBitPressed(o, mapOverlayControllerBinding);
    const i = mapOverlayControllerPressed.get(e) === true;
    mapOverlayControllerPressed.set(e, !!a);
    if (a && !i) sendMapOverlayToggleRequest();
  }
}
function closeControllerMonitor(e) {
  const t = controllerMonitors.get(e);
  if (!t) return;
  try {
    t.hid.close();
  } catch {}
  controllerMonitors.delete(e);
  if (controllerPressed.delete(e) && !effectiveXInputBinding())
    updateControllerPttState();
}
function refreshControllerMonitors() {
  const e =
    pttControllerCaptureResolve ||
    (pttHookConfig.enabled && pttHookConfig.pttIsGamepad) ||
    !!mapOverlayControllerBinding;
  if (!e) {
    for (const o of Array.from(controllerMonitors.keys()))
      closeControllerMonitor(o);
    return { available: !!HID || initXInput(), devices: [] };
  }
  const t = HID ? listControllerHidDevices() : [];
  const n = new Set(t.map(controllerDeviceKey));
  for (const o of Array.from(controllerMonitors.keys())) {
    if (!n.has(o)) closeControllerMonitor(o);
  }
  for (const o of t) {
    const s = controllerDeviceKey(o);
    if (controllerMonitors.has(s) || !o.path) continue;
    try {
      const a = new HID.HID(o.path);
      const i = { hid: a, device: o, lastData: null };
      controllerMonitors.set(s, i);
      a.on("data", (l) => handleControllerData(s, o, l));
      a.on("error", (l) => {
        lastControllerEvent = {
          type: "error",
          label: controllerDeviceLabel(o),
          message: l.message,
          ts: Date.now(),
        };
        closeControllerMonitor(s);
      });
    } catch (a) {
      lastControllerEvent = {
        type: "error",
        label: controllerDeviceLabel(o),
        message: a.message,
        ts: Date.now(),
      };
    }
  }
  const r = t.map((o) => ({
    key: controllerDeviceKey(o),
    label: controllerDeviceLabel(o),
  }));
  return {
    available: !!HID || initXInput(),
    devices: [...listXInputDevices(), ...r],
  };
}
function ensureControllerMonitorTimer() {
  if (controllerScanTimer) return;
  controllerScanTimer = setInterval(refreshControllerMonitors, 2500);
  refreshControllerMonitors();
  ensureXInputPollTimer();
}
function maybeStopControllerMonitorTimer() {
  if (
    pttControllerCaptureResolve ||
    (pttHookConfig.enabled && pttHookConfig.pttIsGamepad) ||
    !!mapOverlayControllerBinding
  )
    return;
  if (controllerScanTimer) {
    clearInterval(controllerScanTimer);
    controllerScanTimer = null;
  }
  refreshControllerMonitors();
  maybeStopXInputPollTimer();
}
function captureNextPttControllerButton(e = 8e3) {
  if (!HID && !initXInput()) return Promise.resolve({ unavailable: true });
  ensureControllerMonitorTimer();
  ensureXInputPollTimer();
  return new Promise((t) => {
    clearTimeout(pttControllerCaptureTimer);
    pttControllerCaptureResolve = t;
    pttControllerCaptureStartedAt = Date.now();
    pttControllerCaptureTimer = setTimeout(() => {
      pttControllerCaptureResolve = null;
      pttControllerCaptureTimer = null;
      maybeStopControllerMonitorTimer();
      t({ timeout: true });
    }, e);
  }).finally(maybeStopControllerMonitorTimer);
}
function cancelPttControllerCapture() {
  const e = pttControllerCaptureResolve;
  clearTimeout(pttControllerCaptureTimer);
  pttControllerCaptureResolve = null;
  pttControllerCaptureTimer = null;
  if (e) e({ button: null, cancelled: true });
  maybeStopControllerMonitorTimer();
  maybeStopXInputPollTimer();
  return true;
}
function startPttHook() {
  if (!uIOhook || pttHookStarted) return;
  uIOhook.on("keydown", (e) => {
    if (pttKeyCaptureResolve) {
      if (Date.now() - pttKeyCaptureStartedAt < 250) return;
      finishPttKeyCapture(e.keycode);
      return;
    }
    if (pttMatchesKeyboard(e)) pttPhysicalRead?.(true);
  });
  uIOhook.on("keyup", (e) => {
    if (pttMatchesKeyboard(e)) pttPhysicalRead?.(false);
  });
  uIOhook.on("mousedown", (e) => {
    if (pttCaptureResolve) {
      if (Date.now() - pttMouseCaptureStartedAt < 250) return;
      finishPttMouseCapture(e.button);
      return;
    }
    if (pttMatchesMouse(e)) pttPhysicalRead?.(true);
  });
  uIOhook.on("mouseup", (e) => {
    if (pttMatchesMouse(e)) pttPhysicalRead?.(false);
  });
  uIOhook.start();
  pttHookStarted = true;
}
function finishPttKeyCapture(e) {
  const t = pttKeyCaptureResolve;
  if (!t) return;
  const n = Number(e);
  clearTimeout(pttKeyCaptureTimer);
  pttKeyCaptureResolve = null;
  pttKeyCaptureTimer = null;
  t({ keycode: Number.isInteger(n) ? n : null });
}
function cancelPttKeyCapture() {
  const e = pttKeyCaptureResolve;
  clearTimeout(pttKeyCaptureTimer);
  pttKeyCaptureResolve = null;
  pttKeyCaptureTimer = null;
  if (e) e({ keycode: null, cancelled: true });
  return true;
}
function captureNextPttKey(e = 5e3) {
  if (!uIOhook) return Promise.resolve({ keycode: null, unavailable: true });
  startPttHook();
  return new Promise((t) => {
    clearTimeout(pttKeyCaptureTimer);
    pttKeyCaptureResolve = t;
    pttKeyCaptureStartedAt = Date.now();
    pttKeyCaptureTimer = setTimeout(() => {
      pttKeyCaptureResolve = null;
      pttKeyCaptureTimer = null;
      t({ keycode: null, timeout: true });
    }, e);
  });
}
function finishPttMouseCapture(e) {
  const t = pttCaptureResolve;
  if (!t) return;
  const n = normalizeMouseButton(e);
  clearTimeout(pttCaptureTimer);
  pttCaptureResolve = null;
  pttCaptureTimer = null;
  t({ button: n });
}
function cancelPttMouseCapture() {
  const e = pttCaptureResolve;
  clearTimeout(pttCaptureTimer);
  pttCaptureResolve = null;
  pttCaptureTimer = null;
  if (e) e({ button: null, cancelled: true });
  return true;
}
function captureNextPttMouseButton(e = 5e3) {
  if (!uIOhook) return Promise.resolve({ button: null, unavailable: true });
  startPttHook();
  return new Promise((t) => {
    clearTimeout(pttCaptureTimer);
    pttCaptureResolve = t;
    pttMouseCaptureStartedAt = Date.now();
    pttCaptureTimer = setTimeout(() => {
      pttCaptureResolve = null;
      pttCaptureTimer = null;
      t({ button: null, timeout: true });
    }, e);
  });
}
let _pendingSteamAuth = null;
function parseSteamAuthCode(e) {
  try {
    const t = new URL(String(e || ""));
    const n = t.searchParams.get("code");
    if (
      (t.protocol === "isleadmin:" ||
        t.pathname.includes("/api/auth/steam/callback")) &&
      n
    )
      return n;
  } catch {}
  return "";
}
function handleSteamAuthCallback(e) {
  const t = parseSteamAuthCode(e);
  if (!t || !_pendingSteamAuth) return false;
  _pendingSteamAuth.finish(t);
  return true;
}
function steamAuthPollInfo(e) {
  try {
    const t = new URL(String(e || ""));
    const n = t.searchParams.get("openid.return_to");
    if (!n) return null;
    const r = new URL(n);
    const o = r.searchParams.get("state");
    if (!o) return null;
    return {
      url: `${r.origin}/api/auth/steam/poll?state=${encodeURIComponent(o)}`,
    };
  } catch {
    return null;
  }
}
function requestJson(e, t = 1e4) {
  return new Promise((n, r) => {
    let o;
    try {
      o = new URL(e);
    } catch (i) {
      r(i);
      return;
    }
    const s = o.protocol === "https:" ? require("https") : require("http");
    const a = s.request(e, (i) => {
      let l = "";
      i.on("data", (u) => {
        l += u.toString();
      });
      i.on("end", () => {
        if (i.statusCode < 200 || i.statusCode >= 300) {
          r(new Error(`HTTP ${i.statusCode}`));
          return;
        }
        try {
          n(JSON.parse(l));
        } catch {
          r(new Error("Invalid auth response"));
        }
      });
    });
    a.setTimeout(t, () => {
      a.destroy(new Error("Steam login poll timed out"));
    });
    a.on("error", r);
    a.end();
  });
}
function requestApiJson(e, t = {}) {
  return new Promise((n, r) => {
    let o;
    try {
      o = new URL(String(e || ""));
    } catch (c) {
      r(c);
      return;
    }
    if (!["https:", "http:"].includes(o.protocol)) {
      r(new Error("Unsupported API URL"));
      return;
    }
    const s = String(t.method || "GET").toUpperCase();
    const a = { ...(t.headers || {}) };
    const i = t.body == null ? null : Buffer.from(String(t.body));
    if (i && !a["Content-Length"]) a["Content-Length"] = String(i.length);
    const l = o.protocol === "https:" ? require("https") : require("http");
    const u = l.request(o, { method: s, headers: a }, (c) => {
      let f = 0;
      let m = "";
      c.on("data", (h) => {
        f += h.length;
        if (f > 1024 * 1024) {
          u.destroy(new Error("API response too large"));
          return;
        }
        m += h.toString();
      });
      c.on("end", () => {
        if (c.statusCode < 200 || c.statusCode >= 300) {
          try {
            const h = JSON.parse(m);
            const p = h && h.detail;
            r(
              new Error(
                typeof p === "string"
                  ? p
                  : (p && p.message) || `HTTP ${c.statusCode}`,
              ),
            );
          } catch {
            r(new Error(`HTTP ${c.statusCode}`));
          }
          return;
        }
        try {
          n(JSON.parse(m));
        } catch {
          r(new Error("Invalid API response"));
        }
      });
    });
    u.setTimeout(Number(t.timeoutMs || 15e3), () => {
      u.destroy(new Error("API request timed out"));
    });
    u.on("error", r);
    if (i) u.write(i);
    u.end();
  });
}
function startSteamAuthPoll(e, t) {
  const n = steamAuthPollInfo(e);
  if (!n) return null;
  let r = false;
  const o = setInterval(async () => {
    if (r) return;
    try {
      const s = await requestJson(n.url, 1e4);
      if (s?.complete && s.code) t(s.code);
    } catch {}
  }, 2e3);
  return () => {
    r = true;
    clearInterval(o);
  };
}
function openEmbeddedSteamAuth(e, t, n) {
  const r = new BrowserWindow({
    width: 900,
    height: 720,
    parent: mainWindow,
    modal: true,
    show: false,
    backgroundColor: "#0f1117",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: true,
    },
  });
  r.webContents.on("will-redirect", (o, s) => {
    if (t(s)) o.preventDefault();
  });
  r.webContents.on("will-navigate", (o, s) => {
    if (t(s)) o.preventDefault();
  });
  r.webContents.on("did-navigate", (o, s) => {
    t(s);
  });
  r.webContents.on("did-fail-load", (o, s, a, i) => {
    if (t(i || "")) return;
    n(new Error(`Steam login page failed to load: ${a || s}`));
  });
  r.once("ready-to-show", () => {
    if (!r.isDestroyed()) {
      r.show();
      r.focus();
    }
  });
  setTimeout(() => {
    if (!r.isDestroyed()) {
      r.show();
      r.focus();
    }
  }, 1500);
  r.on("closed", () => n(new Error("Steam login cancelled")));
  r.loadURL(e).catch(n);
  return r;
}
async function openSystemSteamAuth(e) {
  let t;
  try {
    t = new URL(String(e || ""));
  } catch {
    throw new Error("Invalid Steam login URL");
  }
  if (!["https:", "http:"].includes(t.protocol)) {
    throw new Error("Unsupported Steam login URL");
  }
  await shell.openExternal(t.toString());
}
ipcMain.handle("load-config", () => loadConfig());
ipcMain.handle("save-config", (e, t) => {
  saveConfig(t);
  return true;
});
ipcMain.handle("capture-ptt-mouse-button", (e, t) =>
  captureNextPttMouseButton(t),
);
ipcMain.handle("cancel-ptt-mouse-capture", () => cancelPttMouseCapture());
ipcMain.handle("capture-ptt-key", (e, t) => captureNextPttKey(t));
ipcMain.handle("cancel-ptt-key-capture", () => cancelPttKeyCapture());
ipcMain.handle("capture-ptt-controller-button", (e, t) =>
  captureNextPttControllerButton(t),
);
ipcMain.handle("cancel-ptt-controller-capture", () =>
  cancelPttControllerCapture(),
);
ipcMain.handle("get-ptt-controller-status", () => {
  const e = refreshControllerMonitors();
  const t = controllerDiagnosticSnapshot();
  return {
    available: e.available,
    monitoring: !!controllerScanTimer || !!xinputPollTimer,
    devices: e.devices || [],
    lastEvent: lastControllerEvent,
    diagnostic: t,
  };
});
ipcMain.handle("clear-config", () => {
  saveConfig({
    centralUrl: "",
    serverUrl: "",
    voiceApiUrl: "",
    token: "",
    identity: null,
    selectedServerId: "",
  });
  return true;
});
ipcMain.handle("request-json", async (e, t, n) => requestApiJson(t, n || {}));
ipcMain.handle("get-device-fingerprint", () => getDeviceFingerprint());
ipcMain.handle("copy-text", (e, t) => {
  const n = String(t || "").trim();
  if (!n) return false;
  clipboard.writeText(n);
  return true;
});
ipcMain.handle("get-close-action", () => {
  const e = loadConfig().closeAction;
  return e === "tray" || e === "quit" ? e : "ask";
});
ipcMain.handle("set-close-action", (e, t) => {
  const n = loadConfig();
  n.closeAction = t === "quit" ? "quit" : "tray";
  saveConfig(n);
  return true;
});
ipcMain.handle(
  "get-voice-overlay-enabled",
  () => loadConfig().voiceOverlayEnabled !== false,
);
ipcMain.handle("get-voice-overlay-status", () => voiceOverlayStatus);
ipcMain.handle("set-voice-overlay-enabled", (e, t) => {
  const n = loadConfig();
  n.voiceOverlayEnabled = t !== false;
  saveConfig(n);
  if (!n.voiceOverlayEnabled) {
    voiceOverlayState.enabled = false;
    if (voiceOverlayWindow && !voiceOverlayWindow.isDestroyed())
      voiceOverlayWindow.hide();
  }
  refreshVoiceOverlay();
  return n.voiceOverlayEnabled;
});
ipcMain.handle(
  "get-hardware-acceleration-disabled",
  () => loadConfig().hardwareAccelerationDisabled === true,
);
ipcMain.handle("set-hardware-acceleration-disabled", (e, t) => {
  const n = loadConfig();
  n.hardwareAccelerationDisabled = t === true;
  saveConfig(n);
  return n.hardwareAccelerationDisabled;
});
ipcMain.handle("show-map-overlay", (e, t) => showMapOverlay(t || {}));
ipcMain.handle("hide-map-overlay", () => hideMapOverlay());
ipcMain.handle(
  "get-map-overlay-locked",
  () => loadConfig().mapOverlayLocked === true,
);
ipcMain.handle("set-map-overlay-locked", (e, t) =>
  setMapOverlayLocked(t === true),
);
ipcMain.handle("set-map-overlay-resizable", (e, t) => {
  const n = BrowserWindow.fromWebContents(e.sender);
  if (!n || n.isDestroyed() || n !== mapOverlayWindow) return false;
  return setMapOverlayResizeMode(t === true);
});
ipcMain.handle("resize-map-overlay-controlled", (e, t) => {
  const n = BrowserWindow.fromWebContents(e.sender);
  if (!n || n.isDestroyed() || n !== mapOverlayWindow || !mapOverlayResizeMode)
    return false;
  const r = n.getBounds();
  const o = mapOverlaySizeLimits(r);
  const s = Math.max(
    o.min,
    Math.min(o.max, Math.min(r.width, r.height) + Number(t || 0)),
  );
  n.setBounds(
    { x: r.x, y: r.y, width: Math.round(s), height: Math.round(s) },
    false,
  );
  saveConfig({ mapOverlayBounds: n.getBounds() });
  return true;
});
ipcMain.handle("begin-map-overlay-move", (e) => {
  const t = BrowserWindow.fromWebContents(e.sender);
  if (!t || t.isDestroyed() || t !== mapOverlayWindow) return false;
  const n = cursorDipPoint();
  const [r, o] = t.getPosition();
  mapOverlayMoveSession = { x: r, y: o, cursorX: n.x, cursorY: n.y };
  return true;
});
ipcMain.handle("move-map-overlay-to-cursor", (e) => {
  const t = BrowserWindow.fromWebContents(e.sender);
  if (!t || t.isDestroyed() || t !== mapOverlayWindow || !mapOverlayMoveSession)
    return false;
  const n = cursorDipPoint();
  t.setPosition(
    Math.round(mapOverlayMoveSession.x + n.x - mapOverlayMoveSession.cursorX),
    Math.round(mapOverlayMoveSession.y + n.y - mapOverlayMoveSession.cursorY),
    false,
  );
  return true;
});
ipcMain.handle("end-map-overlay-move", (e) => {
  const t = BrowserWindow.fromWebContents(e.sender);
  if (!t || t.isDestroyed() || t !== mapOverlayWindow) return false;
  mapOverlayMoveSession = null;
  saveConfig({ mapOverlayBounds: t.getBounds() });
  return true;
});
ipcMain.handle("move-map-overlay-by", (e, t, n) => {
  const r = BrowserWindow.fromWebContents(e.sender);
  if (!r || r.isDestroyed() || r !== mapOverlayWindow) return false;
  const [o, s] = r.getPosition();
  r.setPosition(
    Math.round(o + Number(t || 0)),
    Math.round(s + Number(n || 0)),
    false,
  );
  saveConfig({ mapOverlayBounds: r.getBounds() });
  return true;
});
ipcMain.handle("set-map-overlay-state", (e, t) => {
  mapOverlayState = t || {};
  if (mapOverlayWindow && !mapOverlayWindow.isDestroyed()) {
    mapOverlayWindow.webContents.send("map-overlay-state", mapOverlayState);
  }
  return true;
});
ipcMain.handle("set-map-overlay-prefs", (e, t = {}) => {
  const n =
    t && typeof t.layerPrefs === "object" && t.layerPrefs !== null
      ? t.layerPrefs
      : {};
  mapOverlayState = {
    ...(mapOverlayState || {}),
    layerPrefs: n,
    grayscale: !!t.grayscale,
  };
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("map-overlay-prefs-changed", {
      layerPrefs: n,
      grayscale: !!t.grayscale,
    });
  }
  return true;
});
ipcMain.handle("map-overlay-start-tracking", (e) => {
  const t = BrowserWindow.fromWebContents(e.sender);
  if (!t || t.isDestroyed() || t !== mapOverlayWindow) return false;
  if (mainWindow && !mainWindow.isDestroyed()) {
    mainWindow.webContents.send("map-overlay-start-tracking-request");
    return true;
  }
  return false;
});
ipcMain.handle("set-map-overlay-shortcut", (e, t) => {
  const n = loadConfig();
  n.mapOverlayShortcut = mapOverlayAccelerator(t);
  saveConfig(n);
  return registerMapOverlayShortcut(n.mapOverlayShortcut);
});
ipcMain.handle("set-map-overlay-lock-shortcut", (e, t) => {
  const n = loadConfig();
  n.mapOverlayLockShortcut = mapOverlayLockAccelerator(t);
  saveConfig(n);
  return registerMapOverlayLockShortcut(n.mapOverlayLockShortcut);
});
ipcMain.handle("capture-map-overlay-controller-shortcut", async () => {
  const e = await captureNextPttControllerButton(8e3);
  if (!e || e.timeout || e.cancelled || e.unavailable) return e;
  const t = loadConfig();
  t.mapOverlayControllerBinding = e;
  saveConfig(t);
  setMapOverlayControllerBinding(e);
  return e;
});
ipcMain.handle("clear-map-overlay-controller-shortcut", () => {
  const e = loadConfig();
  delete e.mapOverlayControllerBinding;
  saveConfig(e);
  setMapOverlayControllerBinding(null);
  return true;
});
ipcMain.handle("get-app-info", () => ({
  version: app.getVersion(),
  name: app.getName(),
  testBuild: String(app.getVersion() || "").includes("-test"),
  updateOrigin: privateUpdateOrigin(),
  installKind: classifyExecutable(process.execPath, process.env.LOCALAPPDATA)
    .kind,
  elevated: isProcessElevated(),
}));
ipcMain.handle("client-log", (e, t, n, r) => {
  const o = new Set([
    "startup",
    "instance",
    "updater",
    "overlay",
    "voice",
    "privilege",
    "page",
  ]);
  const s = String(t || "");
  if (!o.has(s)) return false;
  logClient(s, n, r);
  return true;
});
const UPDATE_ORIGIN = privateUpdateOrigin() || "https://api.bosch-island.com";
const UPDATE_DOWNLOAD_PATH = "/api/app/download";
const UPDATE_MAX_BYTES = 512 * 1024 * 1024;
const UPDATE_TIMEOUT_MS = 5 * 60 * 1e3;
function secureApiUrl(e, t) {
  const n = new URL(String(e || UPDATE_ORIGIN));
  if (!["http:", "https:"].includes(n.protocol))
    throw new Error("Updates require a trusted Bosch Island API");
  return new URL(t, `${n.origin}/`);
}
function requestModuleForUrl(e) {
  return e.protocol === "http:" ? http : https;
}
ipcMain.handle("check-update", async (e, { serverUrl: t, token: n }) => {
  const r = app.getVersion();
  logClient("updater", "update check", { current: r, origin: UPDATE_ORIGIN });
  const o = secureApiUrl(
    t,
    `/api/app/update?current_version=${encodeURIComponent(r)}`,
  );
  return new Promise((s, a) => {
    const i = requestModuleForUrl(o).request(
      o,
      { headers: { Authorization: `Bearer ${n}` } },
      (l) => {
        let u = "";
        if (l.statusCode !== 200) {
          l.resume();
          a(new Error(`Update check failed: ${l.statusCode}`));
          return;
        }
        l.on("data", (c) => {
          u += c.toString();
        });
        l.on("end", () => {
          try {
            s(JSON.parse(u));
          } catch {
            a(new Error("Invalid update response"));
          }
        });
      },
    );
    i.on("error", a);
    i.end();
  });
});
let _pendingInstallerPath = null;
function updateInstallerPath(e) {
  const t = path.join(app.getPath("userData"), "updates");
  fs.mkdirSync(t, { recursive: true });
  const n = String(e || "")
    .replace(/[^0-9.]/g, "")
    .slice(0, 40);
  const r = n ? `Bosch-Island-Setup-${n}.exe` : "Bosch-Island-Setup.exe";
  return path.join(t, r);
}
function validateUpdateDownload(e, t) {
  const n = String(t || "").trim();
  const r = secureApiUrl(e, n || UPDATE_DOWNLOAD_PATH);
  const o = new URL(String(e || UPDATE_ORIGIN));
  const s = new Set([UPDATE_ORIGIN, o.origin]);
  if (
    !s.has(r.origin) ||
    r.pathname !== UPDATE_DOWNLOAD_PATH ||
    r.search ||
    r.hash
  ) {
    throw new Error("Untrusted update download URL");
  }
  return r;
}
ipcMain.handle(
  "download-update",
  async (e, { serverUrl: t, downloadUrl: n, sha256: r, version: o }) => {
    const s = String(r || "")
      .trim()
      .toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(s))
      throw new Error("Update manifest is missing a valid SHA-256");
    const a = validateUpdateDownload(t, n);
    const i = updateInstallerPath(o);
    const l = `${i}.${crypto.randomUUID()}.part`;
    _pendingInstallerPath = null;
    const u = await new Promise((c, f) => {
      let m = false;
      let h = null;
      const p = (d) => {
        if (m) return;
        m = true;
        logClient("updater", "download failed", {
          category: updateFailureCategory(d),
        });
        if (h) h.destroy();
        fs.rm(l, { force: true }, () => f(d));
      };
      const v = requestModuleForUrl(a).request(a, { method: "GET" }, (d) => {
        if (d.statusCode >= 300 && d.statusCode < 400) {
          d.resume();
          p(new Error("Update redirects are not allowed"));
          return;
        }
        if (d.statusCode !== 200) {
          d.resume();
          p(new Error(`Download failed: ${d.statusCode}`));
          return;
        }
        const g = parseInt(d.headers["content-length"] || "0", 10);
        if (!Number.isSafeInteger(g) || g <= 0 || g > UPDATE_MAX_BYTES) {
          d.destroy();
          p(new Error("Update size is missing or exceeds the allowed limit"));
          return;
        }
        let y = 0;
        const w = crypto.createHash("sha256");
        h = fs.createWriteStream(l, { flags: "wx" });
        h.on("error", p);
        d.on("data", (b) => {
          y += b.length;
          if (y > g || y > UPDATE_MAX_BYTES) {
            d.destroy();
            p(new Error("Update exceeded its declared size"));
            return;
          }
          w.update(b);
          if (!h.write(b)) d.pause();
          e.sender.send("update-download-progress", {
            pct: Math.min(100, Math.round((y / g) * 100)),
            received: y,
            total: g,
          });
        });
        h.on("drain", () => d.resume());
        d.on("error", p);
        d.on("end", () => {
          if (y !== g) {
            p(new Error("Update download was incomplete"));
            return;
          }
          const b = w.digest("hex");
          const x = crypto.timingSafeEqual(
            Buffer.from(b, "hex"),
            Buffer.from(s, "hex"),
          );
          if (!x) {
            p(new Error("Update integrity verification failed"));
            return;
          }
          h.end(() => {
            if (m) return;
            try {
              fs.rmSync(i, { force: true });
              fs.renameSync(l, i);
              m = true;
              c({ path: i, sha256: b });
            } catch (S) {
              p(S);
            }
          });
        });
      });
      v.setTimeout(UPDATE_TIMEOUT_MS, () =>
        v.destroy(new Error("Update download timed out")),
      );
      v.on("error", p);
      v.end();
    });
    _pendingInstallerPath = u.path;
    logClient("updater", "download verified", { category: "hash-ok" });
    return u;
  },
);
let openingUpdate = false;
ipcMain.handle("install-update", async () => {
  if (openingUpdate) return;
  if (!_pendingInstallerPath || !fs.existsSync(_pendingInstallerPath)) {
    logClient("updater", "install failed", { reason: "installer-missing" });
    throw new Error("Download the update again before installing.");
  }
  const e = classifyExecutable(process.execPath, process.env.LOCALAPPDATA);
  if (e.blocked) {
    logClient("updater", "install blocked", { kind: e.kind });
    throw new Error(e.message);
  }
  openingUpdate = true;
  try {
    await new Promise((t, n) => {
      const r = spawn(_pendingInstallerPath, ["--updated", "--force-run"], {
        cwd: path.dirname(_pendingInstallerPath),
        detached: true,
        stdio: "ignore",
      });
      r.once("error", n);
      r.once("spawn", () => {
        r.unref();
        t();
      });
    });
  } catch (t) {
    openingUpdate = false;
    logClient("updater", "installer launch failed", { reason: t.message });
    throw new Error("Windows could not open the installer. " + t.message);
  }
  logClient("updater", "Windows accepted the installer", {
    version: app.getVersion(),
  });
  app.isUpdating = true;
  app.isQuiting = true;
  setImmediate(() => app.quit());
});
ipcMain.handle("open-external", (e, t) => {
  const n = String(t || "").trim();
  let r;
  try {
    r = new URL(n);
  } catch {
    throw new Error("Invalid update URL");
  }
  if (!["https:", "http:"].includes(r.protocol)) {
    throw new Error("Unsupported update URL");
  }
  shell.openExternal(n);
  return true;
});
ipcMain.handle("set-voice-active", (e, t) => {
  return setVoicePowerSave(!!t);
});
ipcMain.handle("set-voice-overlay-state", (e, t) => {
  const n = {
    enabled: t?.enabled === true && loadConfig().voiceOverlayEnabled !== false,
    connected: !!t?.connected,
    speaking: !!t?.speaking,
    muted: !!t?.muted,
  };
  const r = Object.keys(n).some((o) => n[o] !== voiceOverlayState[o]);
  voiceOverlayState = n;
  if (!r) return true;
  if (voiceOverlayWindow && !voiceOverlayWindow.isDestroyed()) {
    voiceOverlayWindow.webContents.send(
      "voice-overlay-state",
      voiceOverlayState,
    );
  }
  refreshVoiceOverlay();
  return true;
});
ipcMain.handle("open-steam-auth", async (e, t) => {
  return new Promise((n, r) => {
    let o = false;
    let s = null;
    let a = null;
    const i = setTimeout(() => u(new Error("Steam login timed out")), 3e5);
    const l = (f) => {
      if (o) return;
      o = true;
      clearTimeout(i);
      if (a) a();
      _pendingSteamAuth = null;
      if (s && !s.isDestroyed()) s.close();
      n(f);
    };
    const u = (f) => {
      if (o) return;
      o = true;
      clearTimeout(i);
      if (a) a();
      _pendingSteamAuth = null;
      if (s && !s.isDestroyed()) s.close();
      r(f);
    };
    const c = (f) => {
      const m = parseSteamAuthCode(f);
      if (!m) return false;
      l(m);
      return true;
    };
    _pendingSteamAuth = { finish: l };
    a = startSteamAuthPoll(t, l);
    openSystemSteamAuth(t).catch(() => {
      if (!o) s = openEmbeddedSteamAuth(t, c, u);
    });
  });
});
ipcMain.handle("make-qr-data-url", async (e, t) => {
  const n = String(t || "").trim();
  if (!n || n.length > 2048) {
    throw new Error("QR value is invalid");
  }
  return QRCode.toDataURL(n, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 220,
    color: { dark: "#0f172a", light: "#ffffff" },
  });
});
ipcMain.handle("set-ptt-hook-config", (e, t) => {
  pttActive = false;
  lastPttSampleAt = 0;
  lastPttSampleValue = null;
  controllerPressed.clear();
  xinputPressed.clear();
  pttHookConfig = {
    enabled: !!t?.enabled,
    generation: t?.generation,
    pttKey: t?.pttKey || "Space",
    pttNativeKeycode: Number.isInteger(t?.pttNativeKeycode)
      ? t.pttNativeKeycode
      : null,
    pttIsMouseBtn: !!t?.pttIsMouseBtn,
    pttIsGamepad: !!t?.pttIsGamepad,
    pttGamepadButton: Number.isInteger(Number(t?.pttGamepadButton))
      ? Number(t.pttGamepadButton)
      : -1,
    pttMouseNativeButton: normalizeMouseButton(t?.pttMouseNativeButton),
    pttControllerBinding: t?.pttControllerBinding || null,
  };
  if (!pttHookConfig.enabled) {
    xinputPrevious.clear();
  }
  refreshPttPhysicalPoll();
  try {
    startPttHook();
  } catch (n) {}
  if (pttHookConfig.enabled && pttHookConfig.pttIsGamepad) {
    ensureControllerMonitorTimer();
  } else {
    maybeStopControllerMonitorTimer();
  }
  return {
    available:
      !!pttPhysicalRead &&
      (!["Enter", "NumpadEnter"].includes(pttHookConfig.pttKey) ||
        pttHookStarted),
    controllerAvailable: effectiveXInputBinding()
      ? initXInput()
      : !!HID && !isXboxHidDevice(pttHookConfig.pttControllerBinding || {}),
    started: pttHookStarted,
  };
});
app.commandLine.appendSwitch("disable-renderer-backgrounding");
app.commandLine.appendSwitch("disable-background-timer-throttling");
app.commandLine.appendSwitch("disable-backgrounding-occluded-windows");
app.commandLine.appendSwitch(
  "disable-features",
  "CalculateNativeWinOcclusion,AudioServiceOutOfProcess,AudioServiceLaunchOnStartup,IntensiveWakeUpThrottling,WebRtcAllowInputVolumeAdjustment",
);
app.commandLine.appendSwitch("audio-service-quit-timeout-ms", "0");
function listBoschProcessRows() {
  try {
    const e = execFileSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-Command",
        `Get-CimInstance Win32_Process -Filter "Name = 'Bosch Island.exe'" | Select-Object ProcessId,ParentProcessId,ExecutablePath,CommandLine | ConvertTo-Json -Compress`,
      ],
      { encoding: "utf8", windowsHide: true, timeout: 8e3 },
    );
    const t = JSON.parse(e || "[]");
    const n = Array.isArray(t) ? t : t ? [t] : [];
    return n
      .map((r) => ({
        pid: Number(r.ProcessId) || 0,
        parentPid: Number(r.ParentProcessId) || 0,
        path: String(r.ExecutablePath || ""),
        commandLine: String(r.CommandLine || ""),
      }))
      .filter((r) => r.pid);
  } catch {
    return [];
  }
}
function inspectBoschProcesses() {
  return selectOtherMainProcesses(listBoschProcessRows(), process.pid);
}
function fileVersion(e) {
  try {
    const t = execFileSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-Command",
        `(Get-Item -LiteralPath ${JSON.stringify(e)}).VersionInfo.ProductVersion`,
      ],
      { encoding: "utf8", windowsHide: true, timeout: 5e3 },
    );
    return String(t || "")
      .trim()
      .slice(0, 40);
  } catch {
    return "";
  }
}
function repairStaleShortcuts() {
  const e = classifyExecutable(process.execPath, process.env.LOCALAPPDATA);
  if (e.blocked) return;
  const t = path.join(app.getPath("userData"), "logs", "repair-shortcuts.ps1");
  fs.mkdirSync(path.dirname(t), { recursive: true });
  const n = [
    "$shell = New-Object -ComObject WScript.Shell",
    "$dirs = @(",
    "  [Environment]::GetFolderPath('Desktop'),",
    "  (Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs'),",
    "  (Join-Path $env:APPDATA 'Microsoft\\Windows\\Start Menu\\Programs\\Startup'),",
    "  (Join-Path $env:APPDATA 'Microsoft\\Internet Explorer\\Quick Launch\\User Pinned\\TaskBar')",
    ")",
    `$target = ${JSON.stringify(process.execPath)}`,
    "foreach ($dir in $dirs) {",
    "  if (-not (Test-Path -LiteralPath $dir)) { continue }",
    "  Get-ChildItem -LiteralPath $dir -Filter '*.lnk' -Recurse -ErrorAction SilentlyContinue | ForEach-Object {",
    "    try {",
    "      $lnk = $shell.CreateShortcut($_.FullName)",
    "      $old = [string]$lnk.TargetPath",
    "      if ($old -and $old -ne $target -and [IO.Path]::GetFileName($old) -eq 'Bosch Island.exe') {",
    "        $lnk.TargetPath = $target",
    "        $lnk.WorkingDirectory = [IO.Path]::GetDirectoryName($target)",
    "        $lnk.Save()",
    "        Write-Output ($_.FullName)",
    "      }",
    "    } catch {}",
    "  }",
    "}",
  ].join("\r\n");
  fs.writeFileSync(t, n);
  try {
    const r = execFileSync("powershell.exe", ["-NoProfile", "-File", t], {
      encoding: "utf8",
      windowsHide: true,
      timeout: 8e3,
    });
    const o = String(r || "")
      .split(/\r?\n/)
      .map((s) => s.trim())
      .filter(Boolean);
    logClient("updater", "shortcut repair", { updated: o.length });
  } catch {
    logClient("updater", "shortcut repair failed", { category: "shortcut" });
  }
}
const _gotSingleInstanceLock = app.requestSingleInstanceLock();
function otherMainDetail(e) {
  const t = e.filter(
    (r) => r.path && !sameExecutable(r.path, process.execPath),
  );
  const n = e.filter((r) => r.path && sameExecutable(r.path, process.execPath));
  if (t.length) {
    return {
      kind: "different-path",
      title: "Bosch Island is already running",
      message: "A different Bosch Island installation is still running.",
      detail: `Close that copy from the system tray, then start this one again.

Running copy:
${t[0].path}

This copy:
${process.execPath}

Administrator is not required.`,
    };
  }
  if (n.length) {
    return {
      kind: "same-path",
      title: "Another Bosch Island is running",
      message:
        "Another Bosch Island main process is open from this installation.",
      detail:
        "This is usually a normal copy and an Administrator copy running together. Leave Bosch Island as a normal user and close the extra tray icon. Do not run Bosch Island as Administrator.",
    };
  }
  return {
    kind: "unreadable",
    title: "Another Bosch Island is running",
    message: "Another Bosch Island main process is open.",
    detail:
      "Its path could not be read. Close the extra tray icon. Administrator is not required.",
  };
}
if (!_gotSingleInstanceLock) {
  app.whenReady().then(() => {
    const { children: e, mains: t } = inspectBoschProcesses();
    const n = t.length ? otherMainDetail(t) : null;
    logClient("instance", "existing instance detected", {
      electronChildren: e.length,
      otherMains: t.length,
      kind: n ? n.kind : "lock-held",
      otherVersion: t[0] && t[0].path ? fileVersion(t[0].path) : "",
    });
    if (n && n.kind !== "same-path") {
      dialog.showMessageBoxSync({
        type: "warning",
        title: n.title,
        message: n.message,
        detail: n.detail,
      });
    }
    app.quit();
  });
} else {
  app.on("second-instance", (e, t) => {
    if (handleUpgradeQuitArg(t)) return;
    for (const n of t || []) handleSteamAuthCallback(n);
    app.whenReady().then(() => {
      if (!mainWindow || mainWindow.isDestroyed()) {
        createWindow();
        return;
      }
      if (mainWindow.isMinimized()) {
        mainWindow.restore();
      }
      mainWindow.show();
      mainWindow.focus();
    });
  });
}
app.on("open-url", (e, t) => {
  e.preventDefault();
  handleSteamAuthCallback(t);
});
app.whenReady().then(() => {
  if (!_gotSingleInstanceLock) return;
  const e = ensureClientLog();
  logClient("instance", "lock acquired", { version: app.getVersion() });
  if (handleUpgradeQuitArg(process.argv)) return;
  try {
    app.setAsDefaultProtocolClient("isleadmin");
  } catch {}
  startAppPowerSaveBlocker();
  session.defaultSession.setPermissionRequestHandler((o, s, a) => {
    const i = [
      "media",
      "microphone",
      "speaker",
      "audioCapture",
      "camera",
    ].includes(s);
    a(i);
  });
  session.defaultSession.setPermissionCheckHandler((o, s) => {
    return [
      "media",
      "microphone",
      "speaker",
      "audioCapture",
      "camera",
    ].includes(s);
  });
  createWindow();
  if (String(app.getVersion() || "").includes("-test")) {
    mainWindow.setTitle(`Bosch Island PRIVATE TEST ${app.getVersion()}`);
  }
  createVoiceOverlay();
  const t = classifyExecutable(process.execPath, process.env.LOCALAPPDATA);
  const n = inspectBoschProcesses();
  logClient("startup", "started", {
    version: app.getVersion(),
    executable: process.execPath,
    expectedInstall: expectedInstallDir(process.env.LOCALAPPDATA),
    userData: app.getPath("userData"),
    logPath: e ? e.file : "",
    elevated: isProcessElevated(),
    installKind: t.kind,
    singleInstance: true,
    electronChildren: n.children.length,
    otherMains: n.mains.length,
  });
  const r = (o = 0) => {
    if (!_gotSingleInstanceLock) return;
    const s = inspectBoschProcesses();
    logClient("instance", "main process scan", {
      electronChildren: s.children.length,
      otherMains: s.mains.length,
      attempt: o,
    });
    if (!s.mains.length) return;
    if (o < 2) {
      setTimeout(() => r(o + 1), 1500);
      return;
    }
    const a = otherMainDetail(s.mains);
    logClient("instance", "another main process detected", { kind: a.kind });
    dialog
      .showMessageBox({
        type: "warning",
        title: a.title,
        message: a.message,
        detail: a.detail,
      })
      .catch(() => {});
  };
  setTimeout(() => r(0), 1200);
  repairStaleShortcuts();
  registerMapOverlayShortcut();
  registerMapOverlayLockShortcut();
  setMapOverlayControllerBinding(
    loadConfig().mapOverlayControllerBinding || null,
  );
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});
app.on("window-all-closed", () => {
  if (_tray) {
    _tray.destroy();
    _tray = null;
  }
  if (process.platform !== "darwin") app.quit();
});
app.on("before-quit", () => {
  subtitleService.close();
  subtitleOverlay.destroy();
  app.isQuiting = true;
  destroyVoiceOverlay();
  setVoicePowerSave(false);
  stopPowerSaveBlocker(_powerSaveId);
  if (uIOhook && pttHookStarted) {
    try {
      uIOhook.stop();
    } catch {}
  }
  try {
    if (mapOverlayShortcut) globalShortcut.unregister(mapOverlayShortcut);
    if (mapOverlayLockShortcut)
      globalShortcut.unregister(mapOverlayLockShortcut);
    globalShortcut.unregisterAll();
    if (controllerScanTimer) clearInterval(controllerScanTimer);
    if (xinputPollTimer) clearInterval(xinputPollTimer);
    controllerScanTimer = null;
    xinputPollTimer = null;
    for (const e of Array.from(controllerMonitors.keys()))
      closeControllerMonitor(e);
  } catch {}
});
