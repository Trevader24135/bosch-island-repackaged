"use strict";
const BOSCH_REDESIGN_ENABLED = true;
if (BOSCH_REDESIGN_ENABLED)
  document.documentElement.classList.add("preview-dashboard-redesign");
let _serverUrl = "";
let _voiceApiUrl = "";
let _centralUrl = "";
let _token = "";
let _identity = null;
let _voiceDisconnectFn = null;
let _voiceShouldReconnectOnSessionChange = null;
let _voiceReconnectAfterSessionChange = null;
let _voiceReapplyRemotePlayback = null;
let _voicePollProximityNow = null;
let _voiceOverlaySync = null;
let _voiceDiagnosticsSnapshot = null;
let _voiceOverlayEnabled = true;
let _voiceBitrateUpdateHandler = null;
let _currentServerId = "";
let _serverSwitching = false;
let _viewRole = null;
let _availableServers = [];
let _evtSource = null;
let _pendingLoginServer = null;
let _mfaPending = false;
let _allEvents = [];
let _appInfo = { version: "0.0.0", name: "Bosch Island Admin" };
let _availableUpdate = null;
let _updatePollTimer = null;
let _heartbeatTimer = null;
let _playersAutoRefreshTimer = null;
let _dashboardAutoRefreshTimer = null;
let _serverLoadAutoRefreshTimer = null;
let _killsAutoRefreshTimer = null;
let _adminLogAutoRefreshTimer = null;
let _bansAutoRefreshTimer = null;
let _analyticsAutoRefreshTimer = null;
let _mapTrackerAutoRefreshTimer = null;
let _scriptsAutoRefreshTimer = null;
let _scriptsHeartbeatTimer = null;
let _storageAutoRefreshTimer = null;
let _storageSnapshot = null;
let _storageServers = [];
let _storageUiBound = false;
let _mapTrackerRows = [];
let _mapTrackerTrails = [];
let _mapTrackerTracking = false;
let _mapTrackerLoading = false;
let _mapTrackerAccess = null;
let _mapTrackerAccessLoading = false;
let _mapOverlayVisible = false;
let _mapOverlayEnabled = false;
let _mapOverlayLocked = false;
let _mapTrackerLifeKey = "";
let _mapTrackerAwaitingRespawn = false;
let _mapTrackerRouteVersion = 0;
let _mapTrackerFollowMain = true;
let _mapTrackerLastGrowth = null;
let _notifications = [];
let _notificationsUnread = 0;
let _mapTrackerViewportState = { zoom: 1, panX: 0, panY: 0 };
let _mapTrackerCalibrationOffset = mapTrackerLoadCalibrationOffset();
const _latestMutationSelections = new Map();
let _playerCommandsScript = null;
let _inviteListenerScript = null;
let _pointsServiceScript = null;
let _weatherCycleScript = null;
let _interactionWatchScript = null;
let _speciesControlScript = null;
let _serverRestartScript = null;
const API_TIMEOUT_MS = 8e3;
const BG_FETCH_TIMEOUT_MS = 5e3;
const REFRESH_STALE_MS = 12e4;
const _inflightRefreshes = new Map();
let _apiFailureCount = 0;
let _eventStreamFailureCount = 0;
let _voiceParticipantsPushHandler = null;
let _voiceProximityStatusPushHandler = null;
let _activeTab = "";
let _adminViewHeartbeatTimer = null;
const LOGIN_SERVERS = [
  {
    id: "bosch-server-1",
    name: "Bosch Island - Server 1",
    api_url: "https://api.bosch-island.com/server-1",
    description: "Server 1",
  },
  {
    id: "bosch-server-2",
    name: "Bosch Island - Server 2",
    api_url: "https://api.bosch-island.com/server-2",
    description: "Server 2",
  },
  {
    id: "gory-dev",
    name: "Bosch Island - Server 3",
    api_url: "https://api.bosch-island.com",
    description: "Server 3",
  },
];
const CENTRAL_API_URL = "https://api.bosch-island.com";
let selectedLoginServerId = LOGIN_SERVERS[0]?.id || "";
const ROLE_ALIASES = { moderator: "trial_admin", trusted: "player" };
const ROLE_RANK = {
  player: 1,
  trial_admin: 2,
  admin: 3,
  lead_admin: 4,
  owner: 5,
};
const MAP_TRACKER_DATA = window.BOSCH_MAP_TRACKER_DATA || {};
const MAP_TRACKER_META = MAP_TRACKER_DATA.meta || {};
const MAP_TRACKER_OVERLAY_SOURCE = MAP_TRACKER_DATA.overlays || { layers: [] };
const GATEWAY_MAP_META = {
  name: MAP_TRACKER_META.name || "Gateway",
  asset: MAP_TRACKER_META.asset || "assets/evrima-map-gateway-v0.21.7.webp",
  width: Number(MAP_TRACKER_META.width || 750),
  height: Number(MAP_TRACKER_META.height || 750),
  source_width: Number(MAP_TRACKER_META.width || 750),
  source_height: Number(MAP_TRACKER_META.height || 750),
  offset_x: 0,
  offset_y: 0,
  affine: MAP_TRACKER_META.affine || {
    x: [
      Number(MAP_TRACKER_META.width || 750) /
        (Number(MAP_TRACKER_META.bounds?.maxX || 43e4) -
          Number(MAP_TRACKER_META.bounds?.minX || -43e4)),
      0,
      -Number(MAP_TRACKER_META.bounds?.minX || -43e4) *
        (Number(MAP_TRACKER_META.width || 750) /
          (Number(MAP_TRACKER_META.bounds?.maxX || 43e4) -
            Number(MAP_TRACKER_META.bounds?.minX || -43e4))),
    ],
    y: [
      0,
      Number(MAP_TRACKER_META.height || 750) /
        (Number(MAP_TRACKER_META.bounds?.maxY || 43e4) -
          Number(MAP_TRACKER_META.bounds?.minY || -43e4)),
      -Number(MAP_TRACKER_META.bounds?.minY || -43e4) *
        (Number(MAP_TRACKER_META.height || 750) /
          (Number(MAP_TRACKER_META.bounds?.maxY || 43e4) -
            Number(MAP_TRACKER_META.bounds?.minY || -43e4))),
    ],
  },
  source_transform: null,
};
const MAP_TRACKER_REFRESH_MS = 5e3;
const MAP_TRACKER_MAX_TRAIL_POINTS = 300;
const MAP_TRACKER_STALE_MS = 9e4;
const MAP_TRACKER_LAYER_STORAGE_KEY = "bosch.app.mapTracker.layers";
const MAP_TRACKER_GRAYSCALE_STORAGE_KEY = "bosch.app.mapTracker.grayscale";
const MAP_TRACKER_SIMPLE_BOUNDS = MAP_TRACKER_META.simpleBounds || {
  minX: -607,
  maxX: 509,
  minY: -505,
  maxY: 607,
};
const NAV_MIN_ROLE = {
  home: "player",
  dailyreward: "player",
  storage: "player",
  dashboard: "trial_admin",
  serverload: "admin",
  players: "trial_admin",
  maptracker: "player",
  environment: "admin",
  ai: "admin",
  scripts: "admin",
  bans: "admin",
  adminlog: "trial_admin",
  airdrops: "admin",
  voice: "player",
  admins: "lead_admin",
  analytics: "admin",
};
const MORPH_CREATURES = [
  { value: "boar", label: "Boar" },
  { value: "boar_baby", label: "Boar Baby" },
  { value: "chicken", label: "Chicken" },
  { value: "deer", label: "Deer" },
  { value: "deer_baby", label: "Deer Baby" },
  { value: "goat", label: "Goat" },
  { value: "goat_baby", label: "Goat Baby" },
  { value: "rabbit", label: "Rabbit" },
  { value: "bullfrog", label: "Bullfrog" },
  { value: "seaturtle", label: "Sea Turtle" },
  { value: "rex", label: "Tyrannosaurus" },
  { value: "trike", label: "Triceratops" },
  { value: "stego", label: "Stegosaurus" },
  { value: "diablo", label: "Diabloceratops" },
  { value: "cera", label: "Ceratosaurus" },
  { value: "pachy", label: "Pachycephalosaurus" },
  { value: "herrera", label: "Herrerasaurus" },
  { value: "allo", label: "Allosaurus" },
  { value: "carno", label: "Carnotaurus" },
  { value: "kentro", label: "Kentrosaurus" },
  { value: "maia", label: "Maiasaura" },
  { value: "suchus", label: "Deinosuchus" },
  { value: "dryo", label: "Dryosaurus" },
  { value: "hypsi", label: "Hypsilophodon" },
  { value: "dilo", label: "Dilophosaurus" },
  { value: "beipi", label: "Beipiaosaurus" },
  { value: "bary", label: "Baryonyx" },
  { value: "ovi", label: "Oviraptor" },
  { value: "pterodactylus", label: "Pterodactylus (test)" },
  { value: "galli", label: "Gallimimus" },
  { value: "ptera", label: "Pteranodon" },
  { value: "omni", label: "Omniraptor" },
  { value: "troodon", label: "Troodon" },
  { value: "psitta_plains", label: "Psittacosaurus Plains" },
  { value: "psitta_coastal", label: "Psittacosaurus Coastal" },
  { value: "psitta_highlands", label: "Psittacosaurus Highlands" },
  { value: "crab", label: "Crab" },
  { value: "raptor", label: "Raptor (Omniraptor)" },
  { value: "deino", label: "Deinonychus (unconfirmed)" },
  { value: "tenonto", label: "Tenontosaurus" },
  { value: "brachi", label: "Brachiosaurus (unconfirmed)" },
  { value: "spino", label: "Spinosaurus (unconfirmed)" },
  { value: "austro", label: "Austroraptor (unconfirmed)" },
];
const GAMEPLAY_MUTATION_CATALOG = [
  "Accelerated Prey Drive",
  "Advanced Gestation",
  "Barometric Sensitivity",
  "Cannibalistic",
  "Cellular Regeneration",
  "Congenital Hypoalgesia",
  "Efficient Digestion",
  "Enlarged Meniscus",
  "Epidermal Fibrosis",
  "Featherweight",
  "Hematophagy",
  "Hemomania",
  "Hydrodynamic",
  "Hydro-regenerative",
  "Hypervigilance",
  "Increased Inspiratory Capacity",
  "Infrasound Communication",
  "Nocturnal",
  "Osteosclerosis",
  "Photosynthetic Regeneration",
  "Photosynthetic Tissue",
  "Reabsorption",
  "Sequential Hermaphroditism",
  "Social Behavior",
  "Submerged Optical Retention",
  "Sustained Hydration",
  "Truculency",
  "Wader",
  "Xerocole Adaptation",
  "Tactile Endurance",
  "Traumatic Thrombosis",
  "Gastronomic Regeneration",
  "Hypermetabolic Inanition",
  "Augmented Tapetum",
  "Enhanced Digestion",
  "Heightened Ghrelin",
  "Multichambered Lungs",
  "Osteophagic",
  "Parthenogenesis",
  "Prolific Reproduction",
  "Reinforced Tendons",
  "Reniculate Kidneys",
];
function apiDetailMessage(e, t) {
  if (typeof e === "string" && e.trim()) return e;
  if (Array.isArray(e))
    return e.map((n) => n.msg || JSON.stringify(n)).join(", ") || t;
  if (e && typeof e.message === "string" && e.message.trim()) return e.message;
  return t;
}
function annotateApiError(e, t, n, a = {}) {
  if (!e || typeof e !== "object") e = new Error(String(e || "API error"));
  e.apiPath = t;
  e.durationMs = Date.now() - n;
  Object.assign(e, a);
  return e;
}
async function api(e, t, n, a = _serverUrl, r = {}) {
  const s = Date.now();
  if (!a || !_token) {
    throw annotateApiError(new Error("Session not ready"), t, s, {
      code: "SESSION_NOT_READY",
    });
  }
  if (_mfaPending) {
    throw annotateApiError(new Error("MFA pending"), t, s, {
      code: "MFA_PENDING",
    });
  }
  const c = `${String(a).replace(/\/$/, "")}/api${t}`;
  const f = new AbortController();
  const g = setTimeout(() => f.abort(), API_TIMEOUT_MS);
  const _ = {
    method: e,
    signal: f.signal,
    headers: {
      Authorization: `Bearer ${_token}`,
      "Content-Type": "application/json",
    },
  };
  if (n !== void 0) _.body = JSON.stringify(n);
  let w;
  try {
    w = await fetch(c, _);
  } catch (C) {
    if (C?.name === "AbortError")
      throw annotateApiError(new Error("API request timed out"), t, s, {
        timeout: true,
        code: "ABORT_ERR",
        errorName: C.name,
      });
    throw annotateApiError(C, t, s, {
      errorName: C?.name || "",
      errorCode: C?.code || "",
    });
  } finally {
    clearTimeout(g);
  }
  if (w.status === 401 || w.status === 403) {
    const C = await w.json().catch(() => ({}));
    const k = C.detail;
    const A = k && k.code;
    if (A === "mfa_required" || A === "mfa_setup_required") {
      enterMfaPending();
      showLoginError((k && k.message) || "Mobile 2FA required.");
      document.getElementById("login-screen").classList.remove("hidden");
      document.getElementById("app-screen").classList.add("hidden");
      if (A === "mfa_setup_required")
        beginMfaSetup().catch((R) =>
          showLoginError(R.message || "2FA setup failed"),
        );
      else showMfaPanel(false);
      throw annotateApiError(new Error("MFA required"), t, s, {
        status: w.status,
        code: A,
      });
    }
    if (k === "Insufficient role") {
      throw annotateApiError(new Error("Insufficient role"), t, s, {
        status: w.status,
        code: "INSUFFICIENT_ROLE",
      });
    }
    if (r?.logoutOnAuthFailure === false) {
      throw annotateApiError(
        new Error(apiDetailMessage(k, `HTTP ${w.status}`)),
        t,
        s,
        { status: w.status, code: k?.code || "" },
      );
    }
    const $ = logVoiceDisconnectOrigin("api-auth-failure", {
      reason: r?.authFailureReason || "auth-failure",
      source: r?.authFailureSource || `api:${e}:${t}`,
      apiPath: t,
      httpStatus: w.status,
    });
    await disconnectVoiceSession({
      reason: r?.authFailureReason || "auth-failure",
      source: r?.authFailureSource || `api:${e}:${t}`,
      apiPath: t,
      httpStatus: w.status,
      disconnectOperationId: $,
    });
    const E = captureSessionState();
    await window.electronAPI.clearConfig().catch(() => {});
    _identity = null;
    _voiceOverlaySync?.();
    _viewRole = null;
    _token = "";
    _serverUrl = "";
    _voiceApiUrl = "";
    logSessionStateChanged("api-auth-failure", E, { source: `api:${e}:${t}` });
    stopProtectedPolling();
    showLoginError("");
    showLogin();
    throw annotateApiError(new Error("Unauthorised"), t, s, {
      status: w.status,
      code: k?.code || "UNAUTHORISED",
    });
  }
  if (!w.ok) {
    const C = await w.json().catch(() => ({}));
    const k = C.detail;
    throw annotateApiError(
      new Error(apiDetailMessage(k, `HTTP ${w.status}`)),
      t,
      s,
      { status: w.status, code: k?.code || "" },
    );
  }
  setConnStatus(true);
  return w.json();
}
async function bgFetch(e, t, n) {
  if (!_serverUrl || !_token) return null;
  const a = `${_serverUrl}/api${t}`;
  const r = new AbortController();
  const s = setTimeout(() => r.abort(), BG_FETCH_TIMEOUT_MS);
  const c = {
    method: e,
    signal: r.signal,
    headers: {
      Authorization: `Bearer ${_token}`,
      "Content-Type": "application/json",
    },
  };
  if (n !== void 0) c.body = JSON.stringify(n);
  try {
    const f = await fetch(a, c);
    if (!f.ok) return null;
    return f.json();
  } catch {
    return null;
  } finally {
    clearTimeout(s);
  }
}
function renderNotifications() {
  const e = document.getElementById("notifications-badge");
  if (e) {
    e.textContent = String(_notificationsUnread || 0);
    e.classList.toggle("hidden", !_notificationsUnread);
  }
  const t = document.getElementById("notifications-list");
  if (!t) return;
  t.innerHTML = "";
  if (!_notifications.length) {
    t.innerHTML = '<div class="empty-msg">No notifications yet.</div>';
    return;
  }
  for (const n of _notifications) {
    const a = document.createElement("div");
    a.className = `notification-item ${n.unread ? "is-unread" : ""}`;
    const r = Number(n.created_ts || 0);
    const s = n.created_at
      ? new Date(n.created_at).toLocaleString()
      : r
        ? new Date(r * 1e3).toLocaleString()
        : "";
    a.innerHTML = `
      <div class="notification-title"></div>
      <div class="notification-message"></div>
      <div class="notification-meta">${s}</div>
      ${n.unread ? '<button type="button" class="btn-sm notification-read-btn">Mark read</button>' : ""}
    `;
    a.querySelector(".notification-title").textContent =
      n.title || "Notification";
    a.querySelector(".notification-message").textContent =
      n.message || n.body || "";
    if (n.unread) {
      a.querySelector(".notification-read-btn")?.addEventListener(
        "click",
        async () => {
          try {
            await api("POST", `/notifications/${n.id}/read`);
            n.unread = false;
            _notificationsUnread = Math.max(0, _notificationsUnread - 1);
            renderNotifications();
          } catch (c) {
            toast(`Could not mark notification read: ${c.message}`, "error");
          }
        },
        { once: true },
      );
    }
    t.appendChild(a);
  }
}
async function loadNotifications(e = {}) {
  if (!canUseProtectedApi()) return;
  try {
    const t = await api("GET", "/notifications", void 0, _serverUrl, {
      logoutOnAuthFailure: false,
    });
    _notifications = Array.isArray(t.notifications) ? t.notifications : [];
    _notificationsUnread = Number(t.unread || 0) || 0;
    renderNotifications();
  } catch (t) {
    if (!e.silent) toast(`Notifications failed: ${t.message}`, "error");
  }
}
async function openNotifications() {
  await loadNotifications({ silent: true });
  renderNotifications();
  document.getElementById("notifications-modal")?.classList.remove("hidden");
}
function closeNotifications() {
  document.getElementById("notifications-modal")?.classList.add("hidden");
}
function voiceApiBase() {
  return (_voiceApiUrl || _serverUrl || "").replace(/\/$/, "");
}
async function handleVoiceMfaResponse(e) {
  if (e.status !== 401 && e.status !== 403) return false;
  const t = await e
    .clone()
    .json()
    .catch(() => ({}));
  const n = t.detail;
  const a = n && typeof n === "object" ? n.code : "";
  if (a !== "mfa_required" && a !== "mfa_setup_required") return false;
  enterMfaPending();
  showLoginError(n.message || "Mobile 2FA required.");
  document.getElementById("login-screen").classList.remove("hidden");
  document.getElementById("app-screen").classList.add("hidden");
  if (a === "mfa_setup_required")
    beginMfaSetup().catch((r) =>
      showLoginError(r.message || "2FA setup failed"),
    );
  else showMfaPanel(false);
  return true;
}
async function voiceApi(e, t, n, a) {
  const r = voiceApiBase();
  if (!r || !_token || _mfaPending) throw new Error("Session not ready");
  const s = `${r}/api${t}`;
  const c = new AbortController();
  const f = setTimeout(() => c.abort(), API_TIMEOUT_MS);
  const g = {
    method: e,
    signal: a ? AbortSignal.any([c.signal, a]) : c.signal,
    headers: {
      Authorization: `Bearer ${_token}`,
      "Content-Type": "application/json",
    },
  };
  if (n !== void 0) g.body = JSON.stringify(n);
  try {
    const _ = await fetch(s, g);
    if (await handleVoiceMfaResponse(_))
      throw Object.assign(new Error("MFA required"), { status: _.status });
    if (!_.ok) {
      const w = await _.json().catch(() => ({}));
      const C = w.detail;
      const k = typeof C === "string" ? C : C?.message || `HTTP ${_.status}`;
      const A = new Error(k);
      A.status = _.status;
      throw A;
    }
    if (_.status === 204) return null;
    return _.json();
  } finally {
    clearTimeout(f);
  }
}
const VOICE_CLIENT_EVENTS = new Set([
  "connect_attempt",
  "connect_success",
  "connect_failure",
  "token_failure",
  "livekit_reconnecting",
  "livekit_reconnected",
  "livekit_disconnected",
  "app_disconnect",
  "shard_disconnect",
  "mic_publish_failure",
  "mic_publish_success",
  "mic_capture_failure",
]);
function voiceReportClientEvent(e) {
  try {
    if (!VOICE_CLIENT_EVENTS.has(e)) return;
    const t = voiceApiBase();
    if (!t || !_token || _mfaPending) return;
    const n = new AbortController();
    const a = setTimeout(() => n.abort(), 800);
    fetch(`${t}/api/voice/client-telemetry`, {
      method: "POST",
      signal: n.signal,
      keepalive: true,
      headers: {
        Authorization: `Bearer ${_token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ event: e }),
    })
      .catch(() => {})
      .finally(() => clearTimeout(a));
  } catch (t) {}
}
async function voiceBgFetch(e, t, n) {
  const a = voiceApiBase();
  if (!a || !_token || _mfaPending) return null;
  const r = `${a}/api${t}`;
  const s = new AbortController();
  const c = setTimeout(() => s.abort(), BG_FETCH_TIMEOUT_MS);
  const f = {
    method: e,
    signal: s.signal,
    headers: {
      Authorization: `Bearer ${_token}`,
      "Content-Type": "application/json",
    },
  };
  if (n !== void 0) f.body = JSON.stringify(n);
  try {
    const g = await fetch(r, f);
    if (await handleVoiceMfaResponse(g)) return null;
    if (!g.ok) return null;
    if (g.status === 204) return null;
    return await g.json();
  } catch (g) {
    return null;
  } finally {
    clearTimeout(c);
  }
}
async function disconnectVoiceSession(e = {}) {
  const t =
    e.disconnectOperationId ||
    logVoiceDisconnectOrigin("disconnect-session-direct", {
      ...e,
      reason: e.reason || "application-disconnect",
      source: e.source || "disconnectVoiceSession",
    });
  if (!e.disconnectOperationId) e.disconnectOperationId = t;
  else
    logVoiceDisconnectOrigin("disconnect-session-wrapper", {
      ...e,
      disconnectOperationId: t,
      source: e.source || "disconnectVoiceSession",
    });
  const n = _voiceDisconnectFn;
  if (!n) return;
  try {
    await n(e);
  } catch (a) {
    console.warn("voice disconnect failed:", a);
  }
}
async function guardedRefresh(
  e,
  t,
  { staleAfterMs: n = REFRESH_STALE_MS } = {},
) {
  const a = Date.now();
  const r = _inflightRefreshes.get(e);
  if (r && a - r < n) return false;
  _inflightRefreshes.set(e, a);
  try {
    await t();
    return true;
  } finally {
    _inflightRefreshes.delete(e);
  }
}
function toast(e, t = "success") {
  const n = document.getElementById("toast");
  n.textContent = e;
  n.className = `toast ${t}`;
  n.classList.remove("hidden");
  clearTimeout(n._t);
  n._t = setTimeout(() => n.classList.add("hidden"), 3500);
}
function adminConfirm(e, t) {
  return new Promise((n) => {
    const a = document.getElementById("prompt-modal");
    const r = document.getElementById("prompt-input");
    const s = document.getElementById("prompt-ok-btn");
    const c = document.getElementById("prompt-cancel-btn");
    document.getElementById("prompt-title").textContent = e;
    document.getElementById("prompt-message").textContent = t;
    r.style.display = "none";
    a.classList.remove("hidden");
    s.focus();
    const f = (C) => {
      a.classList.add("hidden");
      r.style.display = "";
      s.removeEventListener("click", g);
      c.removeEventListener("click", _);
      document.removeEventListener("keydown", w);
      n(C);
    };
    const g = () => f(true);
    const _ = () => f(false);
    const w = (C) => {
      if (C.key === "Enter") f(true);
      if (C.key === "Escape") f(false);
    };
    s.addEventListener("click", g);
    c.addEventListener("click", _);
    document.addEventListener("keydown", w);
  });
}
function adminPrompt(e, t, n = "") {
  return new Promise((a) => {
    const r = document.getElementById("prompt-modal");
    const s = document.getElementById("prompt-input");
    const c = document.getElementById("prompt-ok-btn");
    const f = document.getElementById("prompt-cancel-btn");
    document.getElementById("prompt-title").textContent = e;
    document.getElementById("prompt-message").textContent = t;
    s.value = n;
    r.classList.remove("hidden");
    s.focus();
    s.select();
    const g = (k) => {
      r.classList.add("hidden");
      c.removeEventListener("click", _);
      f.removeEventListener("click", w);
      s.removeEventListener("keydown", C);
      a(k);
    };
    const _ = () => g(s.value);
    const w = () => g(null);
    const C = (k) => {
      if (k.key === "Enter") g(s.value);
      if (k.key === "Escape") g(null);
    };
    c.addEventListener("click", _);
    f.addEventListener("click", w);
    s.addEventListener("keydown", C);
  });
}
function showLogin() {
  const e = captureSessionState();
  const t = logVoiceDisconnectOrigin("show-login", {
    reason: "show-login",
    source: "showLogin",
  });
  clientLog(
    "session",
    "SHOW_LOGIN_CALLED",
    voiceOriginSnapshot({
      reason: "show-login",
      source: "showLogin",
      disconnectOperationId: t,
      sessionBefore: e,
      stack: fullStack("SHOW_LOGIN_CALLED"),
    }),
  );
  _mapOverlayEnabled = false;
  window.electronAPI?.hideMapOverlay?.();
  clientLog("overlay", "hide requested", { reason: "login-screen" });
  disconnectVoiceSession({
    reason: "show-login",
    source: "show-login",
    disconnectOperationId: t,
  }).catch(() => {});
  document.title = "Bosch Island";
  document.getElementById("login-screen").classList.remove("hidden");
  document.getElementById("app-screen").classList.add("hidden");
  _notifications = [];
  _notificationsUnread = 0;
  renderNotifications();
  showSteamLoginPanel();
  if (_evtSource) {
    _evtSource.close();
    _evtSource = null;
  }
  clientLog(
    "session",
    "SHOW_LOGIN_CALLED_AFTER",
    voiceOriginSnapshot({
      reason: "show-login",
      source: "showLogin",
      disconnectOperationId: t,
      sessionBefore: e,
      sessionAfter: { hasSession: !!_token, hasAccount: !!_identity },
    }),
  );
}
function showLoginError(e) {
  const t = document.getElementById("login-error");
  if (!t) return;
  const n = e || "";
  t.textContent = n;
  t.classList.toggle("hidden", !n);
  const a = n.toLowerCase();
  const r =
    /opening steam|completing steam|verifying|loading|checking|mobile 2fa required/.test(
      a,
    );
  const s = n && !r;
  t.classList.toggle("is-progress", !!r);
  t.classList.toggle("is-error", !!s);
}
function stopProtectedPolling() {
  if (_evtSource) {
    _evtSource.close();
    _evtSource = null;
  }
  if (_playersAutoRefreshTimer) {
    clearInterval(_playersAutoRefreshTimer);
    _playersAutoRefreshTimer = null;
  }
  if (_dashboardAutoRefreshTimer) {
    clearInterval(_dashboardAutoRefreshTimer);
    _dashboardAutoRefreshTimer = null;
  }
  if (_serverLoadAutoRefreshTimer) {
    clearInterval(_serverLoadAutoRefreshTimer);
    _serverLoadAutoRefreshTimer = null;
  }
  if (_killsAutoRefreshTimer) {
    clearInterval(_killsAutoRefreshTimer);
    _killsAutoRefreshTimer = null;
  }
  if (_adminLogAutoRefreshTimer) {
    clearInterval(_adminLogAutoRefreshTimer);
    _adminLogAutoRefreshTimer = null;
  }
  if (_bansAutoRefreshTimer) {
    clearInterval(_bansAutoRefreshTimer);
    _bansAutoRefreshTimer = null;
  }
  if (_analyticsAutoRefreshTimer) {
    clearInterval(_analyticsAutoRefreshTimer);
    _analyticsAutoRefreshTimer = null;
  }
  stopMapTrackerAutoRefresh();
  if (_scriptsAutoRefreshTimer) {
    clearInterval(_scriptsAutoRefreshTimer);
    _scriptsAutoRefreshTimer = null;
  }
  if (_scriptsHeartbeatTimer) {
    clearInterval(_scriptsHeartbeatTimer);
    _scriptsHeartbeatTimer = null;
  }
  if (_storageAutoRefreshTimer) {
    clearInterval(_storageAutoRefreshTimer);
    _storageAutoRefreshTimer = null;
  }
  if (_globalScriptsPendingTimer) {
    clearInterval(_globalScriptsPendingTimer);
    _globalScriptsPendingTimer = null;
  }
}
function enterMfaPending() {
  _mfaPending = true;
  stopProtectedPolling();
}
function leaveMfaPending() {
  _mfaPending = false;
}
function canUseProtectedApi() {
  return (
    !_mfaPending &&
    !!_serverUrl &&
    !!_token &&
    !!_identity &&
    !document.getElementById("app-screen")?.classList.contains("hidden")
  );
}
function isValidSteamId(e) {
  return /^\d{17}$/.test(String(e || "").trim());
}
function hasServerRole(e) {
  return (
    canUseProtectedApi() &&
    canViewRole((_identity && _identity.role) || "player", e)
  );
}
function requireServerRole(e) {
  if (hasServerRole(e)) return true;
  toast("Insufficient role for this action", "error");
  return false;
}
function requireSteamId(e) {
  const t = String(e || "").trim();
  if (!isValidSteamId(t)) {
    toast("Invalid Steam ID", "error");
    return null;
  }
  return t;
}
function isNewerVersion(e, t) {
  return window.boschVersion.isNewerVersion(e, t);
}
function updateBaseUrl() {
  if (_appInfo?.testBuild && _appInfo.updateOrigin)
    return String(_appInfo.updateOrigin).replace(/\/$/, "");
  return (_centralUrl || CENTRAL_API_URL || _serverUrl || "").replace(
    /\/$/,
    "",
  );
}
function clientLog(e, t, n) {
  window.electronAPI?.clientLog?.(e, t, n);
}
function createVoiceOperationId(e = "voice-op") {
  try {
    if (crypto?.randomUUID) return `${e}-${crypto.randomUUID()}`;
  } catch (t) {}
  return `${e}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
function selectedServerDiagnosticLabel() {
  try {
    const e = String(
      _currentServerId || currentServer()?.id || selectedLoginServerId || "",
    ).toLowerCase();
    if (e.includes("server-1") || e.endsWith("-1")) return "server-1";
    if (e.includes("server-2") || e.endsWith("-2")) return "server-2";
    if (e.includes("gory-dev") || e.includes("server-3") || e.endsWith("-3"))
      return "server-3";
    return e ? "selected" : "unknown";
  } catch (e) {
    return "unknown";
  }
}
function voiceOriginSnapshot(e = {}) {
  let t = {};
  try {
    if (typeof _voiceDiagnosticsSnapshot === "function")
      t = _voiceDiagnosticsSnapshot() || {};
  } catch (n) {}
  return {
    timestamp: new Date().toISOString(),
    activeTab: String(_activeTab || "").slice(0, 64),
    selectedServer: selectedServerDiagnosticLabel(),
    desiredConnected: t.desiredConnected ?? null,
    sessionPresent: !!_token,
    accountPresent: !!_identity,
    roomState: String(t.roomState || t.connectionState || ""),
    connectionState: String(t.connectionState || t.roomState || ""),
    pageLifecycleState: document
      .getElementById("app-screen")
      ?.classList.contains("hidden")
      ? "login"
      : "app",
    documentVisibilityState: document.visibilityState || "",
    ...e,
  };
}
function fullStack(e) {
  try {
    return String(new Error(e || "diagnostic").stack || "");
  } catch (t) {
    return "";
  }
}
function logVoiceDisconnectOrigin(e, t = {}) {
  const n = t.disconnectOperationId || createVoiceOperationId("disconnect");
  clientLog(
    "voice",
    "VOICE_DISCONNECT_ORIGIN",
    voiceOriginSnapshot({
      operationId: n,
      disconnectOperationId: n,
      origin: String(e || "unknown").slice(0, 120),
      reason: String(t.reason || "application-disconnect").slice(0, 120),
      source: String(t.source || e || "unknown").slice(0, 120),
      apiPath: String(t.apiPath || "").slice(0, 180),
      httpStatus: t.httpStatus ?? null,
      timerId: t.timerId || "",
      pageLifecycleId: t.pageLifecycleId || "",
      stack: fullStack(`VOICE_DISCONNECT_ORIGIN:${e || "unknown"}`),
    }),
  );
  return n;
}
function logVoiceConnectOrigin(e, t = {}) {
  const n = t.connectOperationId || createVoiceOperationId("connect");
  clientLog(
    "voice",
    "VOICE_CONNECT_ORIGIN",
    voiceOriginSnapshot({
      operationId: n,
      connectOperationId: n,
      origin: String(e || "unknown").slice(0, 120),
      reason: String(t.reason || "connect-request").slice(0, 120),
      source: String(t.source || e || "unknown").slice(0, 120),
      reconnectTimerId: t.reconnectTimerId || "",
      timerId: t.timerId || "",
      timerCreatedAt: t.timerCreatedAt || "",
      timerDelayMs: t.timerDelayMs ?? null,
      timerReason: t.timerReason || "",
      timerOrigin: t.timerOrigin || "",
      timerClearedAt: t.timerClearedAt || "",
      timerFiredAt: t.timerFiredAt || "",
      timerAgeMs: t.timerAgeMs ?? null,
      stack: fullStack(`VOICE_CONNECT_ORIGIN:${e || "unknown"}`),
    }),
  );
  return n;
}
function captureSessionState() {
  const e = { hadSession: !!_token, hadAccount: !!_identity };
  Object.defineProperties(e, {
    sessionRef: { value: _token, enumerable: false },
    accountRef: { value: _identity, enumerable: false },
  });
  return e;
}
function logSessionStateChanged(e, t, n = {}) {
  const a = { hasSession: !!_token, hasAccount: !!_identity };
  const r =
    t &&
    (t.hadSession !== a.hasSession ||
      t.hadAccount !== a.hasAccount ||
      t.sessionRef !== _token ||
      t.accountRef !== _identity);
  if (!r) return;
  clientLog("session", "SESSION_STATE_CHANGED", {
    timestamp: new Date().toISOString(),
    reason: String(e || "unknown").slice(0, 120),
    source: String(n.source || e || "unknown").slice(0, 120),
    hadSession: t.hadSession,
    hasSession: a.hasSession,
    hadAccount: t.hadAccount,
    hasAccount: a.hasAccount,
    sessionReferenceChanged: t.sessionRef !== _token,
    accountReferenceChanged: t.accountRef !== _identity,
    activeTab: String(_activeTab || "").slice(0, 64),
    selectedServer: selectedServerDiagnosticLabel(),
  });
}
function pageLifecycleLog(e, t = {}) {
  clientLog("page", e, {
    activeTab: _activeTab || "",
    selectedServer: String(
      _currentServerId || selectedLoginServerId || "",
    ).slice(0, 40),
    ...t,
  });
}
function pageRefreshBegin(e, t = "poll") {
  const n = performance.now();
  pageLifecycleLog("PAGE_REFRESH_BEGIN", { page: e, reason: t });
  return (a = {}) => {
    pageLifecycleLog("PAGE_REFRESH_END", {
      page: e,
      reason: t,
      durationMs: Math.round(performance.now() - n),
      ...a,
    });
  };
}
function renderUpdateBanner(e) {
  const t = document.getElementById("update-banner");
  if (!t) return;
  _availableUpdate = e || null;
  if (!e) {
    t.classList.add("hidden");
    return;
  }
  document.getElementById("update-banner-title").textContent = e.mandatory
    ? "Required update available"
    : "Update available";
  document.getElementById("update-banner-text").textContent =
    `Version ${e.version} is available. You are on ${_appInfo.version}.`;
  t.classList.remove("hidden");
}
function openUpdateModal() {
  if (!_availableUpdate) return;
  const e = _availableUpdate;
  const t = document.getElementById("update-modal");
  t?.classList.remove(
    "update-state-downloading",
    "update-state-ready",
    "update-state-error",
  );
  document.getElementById("update-modal-title").textContent = e.mandatory
    ? `Required update ${e.version}`
    : `Update ${e.version}`;
  document.getElementById("update-modal-meta").textContent =
    `Current: ${_appInfo.version}${e.published_at ? ` · Published: ${e.published_at}` : ""}`;
  const n = Array.isArray(e.notes)
    ? e.notes.join("\n")
    : String(e.notes || "No release notes provided.");
  document.getElementById("update-modal-notes").textContent = n;
  const a = document.getElementById("update-modal-sha");
  a.textContent = "";
  a.classList.add("hidden");
  t?.classList.remove("hidden");
}
function closeUpdateModal() {
  document.getElementById("update-modal")?.classList.add("hidden");
}
async function checkForUpdates({ manual: e = false, prompt: t = false } = {}) {
  const n = updateBaseUrl();
  if (!n) {
    if (e) toast("No server selected for update checks", "error");
    return;
  }
  try {
    const a = encodeURIComponent(_appInfo.version || "0.0.0");
    const r =
      _token && !_appInfo?.testBuild
        ? { Authorization: `Bearer ${_token}` }
        : {};
    clientLog("updater", "update check", {
      current: _appInfo.version || "",
      testBuild: !!_appInfo?.testBuild,
    });
    const s = await fetch(`${n}/api/app/update?current_version=${a}`, {
      headers: r,
    });
    if (!s.ok) throw new Error(`HTTP ${s.status}`);
    const c = await s.json();
    if (c && c.download_url && c.download_url.startsWith("/")) {
      c.download_url = n + c.download_url;
    }
    const f =
      c &&
      c.available &&
      c.download_url &&
      isNewerVersion(c.version, _appInfo.version);
    renderUpdateBanner(f ? c : null);
    if (f && (e || t || c.mandatory)) openUpdateModal();
    else if (e) toast("No app update available");
  } catch (a) {
    if (e) toast(`Update check failed: ${a.message}`, "error");
  }
}
function roleNeedsMfa(e) {
  return canViewRole((e && e.role) || "player", "trial_admin");
}
function showSteamLoginPanel() {
  leaveMfaPending();
  document.getElementById("steam-login-panel")?.classList.remove("hidden");
  document.getElementById("mfa-panel")?.classList.add("hidden");
}
function showMfaPanel(e) {
  _mapOverlayEnabled = false;
  window.electronAPI?.hideMapOverlay?.();
  clientLog("overlay", "hide requested", { reason: "mfa-screen" });
  enterMfaPending();
  document.getElementById("steam-login-panel")?.classList.add("hidden");
  const t = document.getElementById("mfa-panel");
  const n = t && !t.classList.contains("hidden");
  const a = document.getElementById("mfa-setup-panel");
  const r = a && !a.classList.contains("hidden");
  t?.classList.remove("hidden");
  if (!n || !!e !== !!r) {
    document.getElementById("mfa-code").value = "";
  }
  a?.classList.toggle("hidden", !e);
  document.getElementById("mfa-title").textContent = e
    ? "Set up mobile 2FA"
    : "Verify your account";
  document.getElementById("mfa-instructions").textContent = e
    ? "Scan the QR code with Google Authenticator, Microsoft Authenticator, 1Password, Bitwarden, Authy, or another TOTP app, then enter the 6 digit code."
    : "Enter the six-digit code from your authenticator app. Two-factor authentication is required for elevated staff access.";
  setTimeout(() => document.getElementById("mfa-code")?.focus(), 50);
}
async function rawAuth(e, t) {
  const n = await fetch(`${_centralUrl || _serverUrl}/api${e}`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${_token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(t || {}),
  });
  if (!n.ok) {
    const a = await n.json().catch(() => ({}));
    const r = a.detail;
    throw new Error(
      typeof r === "string" ? r : (r && r.message) || `HTTP ${n.status}`,
    );
  }
  return n.json();
}
async function beginMfaSetup() {
  const e = await rawAuth("/auth/2fa/setup/start");
  if (e.enabled) {
    showMfaPanel(false);
    return;
  }
  document.getElementById("mfa-secret").textContent = e.secret || "";
  document.getElementById("mfa-otpauth").value = e.otpauth_url || "";
  const t = document.getElementById("mfa-qr");
  const n = document.getElementById("mfa-qr-error");
  t?.classList.add("hidden");
  n?.classList.add("hidden");
  try {
    if (!window.electronAPI?.makeQrDataUrl)
      throw new Error("QR generator unavailable");
    t.src = await window.electronAPI.makeQrDataUrl(e.otpauth_url || "");
    t.classList.remove("hidden");
  } catch (a) {
    n?.classList.remove("hidden");
  }
  showMfaPanel(true);
}
function serverNumberKey(e) {
  const t = [e?.id, e?.name, e?.description, e?.api_url]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  if (/\bserver[\s-]*1\b/.test(t) || /\/server-1\b/.test(t)) return "1";
  if (/\bserver[\s-]*3\b/.test(t) || /\bgory-dev\b/.test(t)) return "3";
  return "";
}
function resolveRequestedServer(e, t) {
  const n = Array.isArray(e) ? e : [];
  const a = String(t?.api_url || "").replace(/\/$/, "");
  const r = String(t?.id || "");
  const s = serverNumberKey(t);
  return (
    n.find((c) => r && String(c.id || "") === r) ||
    n.find((c) => a && String(c.api_url || "").replace(/\/$/, "") === a) ||
    n.find((c) => s && serverNumberKey(c) === s) ||
    t ||
    n[0] ||
    null
  );
}
async function finishAuthenticatedSession(e, t) {
  const n = captureSessionState();
  leaveMfaPending();
  _token = e.token;
  _identity = e.identity;
  logSessionStateChanged("finish-authenticated-session", n, {
    source: "finishAuthenticatedSession",
  });
  _availableServers = e.servers || [];
  const a = resolveRequestedServer(_availableServers, t);
  await window.electronAPI.saveConfig({
    centralUrl: _centralUrl,
    token: _token,
    identity: _identity,
    selectedServerId: a?.id || "",
  });
  if (a) await selectServer(a);
  else renderServerPicker();
  registerCurrentDevice().catch((r) =>
    toast(r.message || "Device registration failed", "error"),
  );
}
async function handleSteamSession(e, t) {
  const n = captureSessionState();
  _token = e.token;
  _identity = e.identity;
  logSessionStateChanged("steam-session", n, { source: "handleSteamSession" });
  _availableServers = e.servers || [];
  _serverUrl = _centralUrl;
  _pendingLoginServer = resolveRequestedServer(_availableServers, t);
  if (roleNeedsMfa(_identity) && !e.mfa_verified) {
    enterMfaPending();
    await window.electronAPI.saveConfig({
      centralUrl: _centralUrl,
      token: _token,
      identity: _identity,
      selectedServerId: _pendingLoginServer?.id || "",
    });
    if (e.mfa_setup_required || !_identity.mfa_enabled) await beginMfaSetup();
    else showMfaPanel(false);
    return;
  }
  await finishAuthenticatedSession(e, t);
}
async function submitMfa() {
  const e = document.getElementById("mfa-code").value.trim();
  if (!/^\d{6}$/.test(e)) {
    showLoginError("Enter the 6 digit code from your authenticator app.");
    return;
  }
  const t = !document
    .getElementById("mfa-setup-panel")
    .classList.contains("hidden");
  try {
    showLoginError(
      t ? "Verifying and enabling mobile 2FA…" : "Verifying mobile 2FA…",
    );
    const n = await rawAuth(
      t ? "/auth/2fa/setup/confirm" : "/auth/2fa/verify",
      { code: e },
    );
    showSteamLoginPanel();
    showLoginError("");
    await finishAuthenticatedSession(n, _pendingLoginServer);
  } catch (n) {
    showLoginError(n.message || "2FA verification failed");
  }
}
function canViewRole(e, t) {
  const n = ROLE_ALIASES[e] || e;
  const a = ROLE_ALIASES[t] || t;
  return (ROLE_RANK[n] || 0) >= (ROLE_RANK[a] || 99);
}
function roleLabel(e) {
  const t = ROLE_ALIASES[e] || e || "player";
  return (
    {
      owner: "Owner",
      lead_admin: "Lead Admin",
      admin: "Admin",
      trial_admin: "Trial Admin",
      player: "Player",
    }[t] || t
  );
}
function effectiveRole() {
  if (!_identity) return "player";
  return (
    _viewRole || ROLE_ALIASES[_identity.role] || _identity.role || "player"
  );
}
function setNavVisibility(e) {
  document.querySelectorAll(".nav-item").forEach((n) => {
    const a = NAV_MIN_ROLE[n.dataset.tab] || "player";
    n.style.display = canViewRole(e, a) ? "" : "none";
  });
  const t = document.querySelector(".nav-item.active");
  if (!t || t.style.display === "none") {
    const n = Array.from(document.querySelectorAll(".nav-item")).find(
      (a) => a.style.display !== "none",
    );
    if (n) switchTab(n.dataset.tab);
  }
}
function applyShellRole() {
  const e = effectiveRole();
  const t = ["owner", "lead_admin", "admin", "trial_admin"].includes(e);
  const n = t ? "Bosch Island Admin" : "Bosch Island";
  document.title = _appInfo?.testBuild
    ? `${n} PRIVATE TEST ${_appInfo.version}`
    : n;
  document
    .getElementById("app-screen")
    ?.classList.toggle("player-shell-view", !t);
  const a = document.getElementById("sidebar-app-version");
  if (a)
    a.textContent = _appInfo?.testBuild
      ? `PRIVATE TEST v${_appInfo.version || "0.0.0"}`
      : `v${_appInfo.version || "0.0.0"}`;
  const r = document.getElementById("nav-role-badge");
  r.textContent = roleLabel(e);
  r.className = `badge badge-${e}`;
  setNavVisibility(e);
  document.querySelectorAll(".voice-admin-only").forEach((c) => {
    c.classList.toggle("hidden", !canViewRole(e, "admin"));
  });
  const s = document.getElementById("voice-global-bitrate-section");
  if (s) s.classList.toggle("hidden", !canViewRole(e, "owner"));
  document.querySelectorAll(".storage-admin-only").forEach((c) => {
    c.classList.toggle("hidden", !canViewRole(e, "admin"));
  });
  document.querySelectorAll(".owner-only").forEach((c) => {
    c.classList.toggle("hidden", !canViewRole(e, "lead_admin"));
  });
  if (!canViewRole(e, "admin")) {
    const c = document.getElementById("voice-participants-body");
    if (c)
      c.innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:#666">Admin only</td></tr>';
  }
}
async function apiJson(e, t = {}, n = API_TIMEOUT_MS) {
  if (window.electronAPI?.requestJson) {
    return await window.electronAPI.requestJson(e, { ...t, timeoutMs: n });
  }
  const a = new AbortController();
  const r = setTimeout(() => a.abort(), n);
  try {
    const s = await fetch(e, { ...t, signal: a.signal });
    if (!s.ok) {
      const c = await s.json().catch(() => ({}));
      const f = c.detail;
      throw new Error(
        typeof f === "string" ? f : (f && f.message) || `HTTP ${s.status}`,
      );
    }
    return await s.json();
  } finally {
    clearTimeout(r);
  }
}
function isTimeoutError(e) {
  return (
    e?.name === "AbortError" ||
    String(e?.message || "")
      .toLowerCase()
      .includes("timed out")
  );
}
function delay(e) {
  return new Promise((t) => setTimeout(t, e));
}
async function startSteamAuth(e) {
  const t = [
    { timeoutMs: 12e3, delayMs: 0 },
    { timeoutMs: 18e3, delayMs: 750 },
    { timeoutMs: 3e4, delayMs: 1500 },
  ];
  let n = null;
  for (const a of t) {
    if (a.delayMs) await delay(a.delayMs);
    try {
      const r = await apiJson(`${e}/api/auth/steam/start`, {}, a.timeoutMs);
      if (!r?.url) throw new Error("Steam auth start returned no login URL");
      return r;
    } catch (r) {
      n = r;
      if (!isTimeoutError(r)) break;
    }
  }
  if (isTimeoutError(n)) {
    throw new Error(
      "Steam auth start timed out after 3 attempts. Check firewall, VPN, DNS, or try again.",
    );
  }
  throw new Error(
    `Steam auth start failed: ${n?.message || n || "unknown error"}`,
  );
}
async function registerCurrentDevice() {
  if (!_token || !_serverUrl || !window.electronAPI?.getDeviceFingerprint)
    return;
  const e = await window.electronAPI.getDeviceFingerprint().catch(() => null);
  if (!e) return;
  await api("POST", "/device/register", { device: e });
}
async function login(e = LOGIN_SERVERS[0]) {
  const t = CENTRAL_API_URL;
  if (!t) {
    showLoginError("Enter the central API URL.");
    return;
  }
  showLoginError(`Opening Steam login for ${e.name || "server"}…`);
  _centralUrl = t;
  try {
    const n = await startSteamAuth(t);
    const a = await window.electronAPI.openSteamAuth(n.url);
    showLoginError("Completing Steam login…");
    const r = await window.electronAPI.getDeviceFingerprint().catch(() => null);
    const s = await apiJson(
      `${t}/api/auth/steam/claim`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: a, device: r }),
      },
      15e3,
    );
    await handleSteamSession(s, e);
  } catch (n) {
    showLoginError(n.message || "Steam login failed");
    const a = captureSessionState();
    _serverUrl = "";
    _voiceApiUrl = "";
    _token = "";
    logSessionStateChanged("steam-login-failure", a, { source: "login" });
  }
}
function renderLoginServers() {
  const e = document.getElementById("login-server-list");
  if (!e) return;
  e.innerHTML = "";
  for (const t of LOGIN_SERVERS) {
    const n = document.createElement("button");
    const a = t.id === selectedLoginServerId;
    n.className = `server-card${a ? " selected" : ""}`;
    n.type = "button";
    n.setAttribute("aria-pressed", String(a));
    n.innerHTML = `<span>${escHtml(t.name)}</span><small>${escHtml(t.description || "Login with Steam")}</small>`;
    n.addEventListener("click", () => {
      selectedLoginServerId = t.id;
      showLoginError("");
      renderLoginServers();
    });
    e.appendChild(n);
  }
}
function loginToSelectedServer() {
  const e = LOGIN_SERVERS.find((t) => t.id === selectedLoginServerId);
  if (!e) {
    showLoginError("Choose a server before logging in.");
    return;
  }
  login(e);
}
function renderServerPicker() {
  const e = document.getElementById("server-picker");
  const t = document.getElementById("server-list");
  t.innerHTML = "";
  if (!_availableServers.length) {
    showLoginError("No servers are available for this Steam account.");
    e.classList.add("hidden");
    return;
  }
  for (const n of _availableServers) {
    const a = document.createElement("button");
    a.className = "server-card";
    a.type = "button";
    a.innerHTML = `<span>${escHtml(n.name || n.id)}</span><small>${escHtml(n.description || n.api_url || "")}</small>`;
    a.addEventListener("click", () => selectServer(n));
    t.appendChild(a);
  }
  showLoginError("");
  e.classList.remove("hidden");
}
function availableServerChoices() {
  const e = new Map();
  [...LOGIN_SERVERS, ...(_availableServers || [])].forEach((t) => {
    if (!t?.api_url) return;
    const n = String(t.api_url).replace(/\/$/, "");
    e.set(n, { ...(e.get(n) || {}), ...t });
  });
  return Array.from(e.values());
}
function currentServer() {
  return (
    availableServerChoices().find((e) => {
      const t = String(e.api_url || "").replace(/\/$/, "");
      return e.id === _currentServerId || t === _serverUrl;
    }) || null
  );
}
function renderServerSwitcher() {
  const e = document.getElementById("current-server-select");
  const t = document.getElementById("current-server-badge");
  if (!e || !t) return;
  const n = availableServerChoices();
  e.replaceChildren();
  n.forEach((c) => {
    const f = document.createElement("option");
    f.value = String(c.id || c.api_url);
    f.textContent = String(c.name || c.description || c.id || "Server");
    e.appendChild(f);
  });
  const a = currentServer();
  _currentServerId = String(a?.id || _currentServerId || "");
  e.value = String(a?.id || a?.api_url || "");
  e.disabled = _serverSwitching || n.length < 2;
  t.textContent = _serverSwitching ? "Switching" : "Connected";
  t.classList.toggle("switching", _serverSwitching);
  t.title = a
    ? `Connected to ${a.name || a.description || "server"}`
    : "Server unavailable";
  const r = document.getElementById("sidebar-current-server-name");
  const s = document.getElementById("sidebar-current-server-state");
  if (r) r.textContent = a?.name || a?.description || "Server unavailable";
  if (s) s.textContent = _serverSwitching ? "Switching" : "Online";
}
async function destinationServerSession(e) {
  try {
    const n = await apiJson(`${e}/api/me`, {
      headers: {
        Authorization: `Bearer ${_token}`,
        "Content-Type": "application/json",
      },
    });
    return { token: _token, identity: n, servers: n.servers || [] };
  } catch (n) {
    if (!_serverUrl || !_identity) throw n;
  }
  const t = await apiJson(`${_serverUrl}/api/auth/server-exchange`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${_token}`,
      "Content-Type": "application/json",
    },
  });
  return apiJson(`${e}/api/auth/server-exchange/claim`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ assertion: t.assertion }),
  });
}
async function selectServer(e) {
  if (_serverSwitching) return;
  const t = String(e.api_url || "").replace(/\/$/, "");
  const n = String(e.voice_api_url || "").replace(/\/$/, "");
  if (!t || !_token) {
    showLoginError("Server session is invalid. Login again.");
    showLogin();
    return;
  }
  const a = t === _serverUrl && !!_identity;
  _serverSwitching = true;
  renderServerSwitcher();
  try {
    const r = _serverUrl;
    const s = _token;
    const c = a
      ? { token: _token, identity: _identity, servers: _availableServers }
      : await destinationServerSession(t);
    const f = c.identity;
    if (!c.token || !f) throw new Error("Server session exchange failed");
    const g = document.getElementById("app-screen");
    const _ = !!_identity && !!_serverUrl && !g?.classList.contains("hidden");
    const w = _ && _voiceShouldReconnectOnSessionChange?.() === true;
    if (_) {
      const $ = logVoiceDisconnectOrigin("server-switch", {
        reason: "server-switch",
        source: "selectServer",
      });
      await disconnectVoiceSession({
        preserveIntent: w,
        reason: "server-switch",
        source: "server-switch",
        disconnectOperationId: $,
      });
      stopProtectedPolling();
      _inflightRefreshes.clear();
      _allEvents = [];
      _storageSnapshot = null;
      _apiFailureCount = 0;
      _eventStreamFailureCount = 0;
    }
    if (c.token !== s && r) {
      fetch(`${r}/api/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${s}` },
      }).catch(() => {});
    }
    const C = captureSessionState();
    _serverUrl = t;
    _voiceApiUrl = n;
    _token = c.token;
    _identity = f;
    logSessionStateChanged("server-switch", C, { source: "selectServer" });
    const k = c.servers || f.servers;
    _availableServers = Array.isArray(k) && k.length ? k : _availableServers;
    _currentServerId = String(e.id || "");
    _voiceOverlaySync?.();
    const A = (_availableServers || []).find(
      ($) => $.id === e.id || $.api_url === e.api_url,
    );
    _voiceApiUrl = String(
      (A && A.voice_api_url) || e.voice_api_url || _voiceApiUrl || "",
    ).replace(/\/$/, "");
    await window.electronAPI.saveConfig({
      centralUrl: _centralUrl,
      serverUrl: _serverUrl,
      voiceApiUrl: _voiceApiUrl,
      selectedServerId: e.id || "",
      token: _token,
      identity: _identity,
    });
    bootApp();
    renderServerSwitcher();
    if (w) {
      _voiceReconnectAfterSessionChange?.("server-switch");
    }
    if (_) toast(`Connected to ${currentServer()?.name || e.name || "server"}`);
  } catch (r) {
    const s = `Cannot connect to server: ${r.message}`;
    if (
      !_identity ||
      document.getElementById("app-screen")?.classList.contains("hidden")
    ) {
      const c = captureSessionState();
      _serverUrl = "";
      _voiceApiUrl = "";
      _token = "";
      _identity = null;
      logSessionStateChanged("server-switch-failure", c, {
        source: "selectServer",
      });
      _availableServers = [];
      _currentServerId = "";
      window.electronAPI.clearConfig().catch(() => {});
      showLogin();
      showLoginError(s);
    } else {
      toast(s, "error");
    }
  } finally {
    _serverSwitching = false;
    renderServerSwitcher();
  }
}
async function signOut() {
  const e = captureSessionState();
  const t = logVoiceDisconnectOrigin("sign-out", {
    reason: "sign-out",
    source: "signOut",
  });
  clientLog(
    "session",
    "SIGN_OUT_CALLED",
    voiceOriginSnapshot({
      reason: "sign-out",
      source: "signOut",
      disconnectOperationId: t,
      sessionBefore: e,
      stack: fullStack("SIGN_OUT_CALLED"),
    }),
  );
  if (_voiceDisconnectFn)
    await disconnectVoiceSession({
      reason: "sign-out",
      source: "sign-out",
      disconnectOperationId: t,
    });
  else voiceBgFetch("POST", "/voice/leave");
  if (_serverUrl && _token) {
    try {
      await fetch(`${_serverUrl.replace(/\/$/, "")}/api/auth/logout`, {
        method: "POST",
        headers: { Authorization: `Bearer ${_token}` },
      });
    } catch {}
  }
  await window.electronAPI.clearConfig();
  leaveMfaPending();
  _identity = null;
  _voiceOverlaySync?.();
  _viewRole = null;
  _token = "";
  _serverUrl = "";
  _voiceApiUrl = "";
  _currentServerId = "";
  _availableServers = [];
  _pendingLoginServer = null;
  _sanctuaryScript = null;
  logSessionStateChanged("sign-out", e, { source: "signOut" });
  clientLog(
    "session",
    "SIGN_OUT_CALLED_AFTER",
    voiceOriginSnapshot({
      reason: "sign-out",
      source: "signOut",
      disconnectOperationId: t,
      sessionBefore: e,
      sessionAfter: { hasSession: !!_token, hasAccount: !!_identity },
    }),
  );
  updateGlobalPendingReview();
  if (_globalScriptsPendingTimer) {
    clearInterval(_globalScriptsPendingTimer);
    _globalScriptsPendingTimer = null;
  }
  if (_updatePollTimer) {
    clearInterval(_updatePollTimer);
    _updatePollTimer = null;
  }
  if (_heartbeatTimer) {
    clearInterval(_heartbeatTimer);
    _heartbeatTimer = null;
  }
  if (_adminViewHeartbeatTimer) {
    clearInterval(_adminViewHeartbeatTimer);
    _adminViewHeartbeatTimer = null;
  }
  if (_changelogPollTimer) {
    clearInterval(_changelogPollTimer);
    _changelogPollTimer = null;
  }
  showLogin();
}
function isUnusableAccountLabel(e) {
  const t = String(e || "").trim();
  return !t || t === "?" || /^\d{17}$/.test(t);
}
function readPersonaCache() {
  try {
    const e = JSON.parse(
      localStorage.getItem("bosch_persona_cache_v1") || "{}",
    );
    return e && typeof e === "object" ? e : {};
  } catch (e) {
    return {};
  }
}
function cachedPersonaFor(e) {
  const t = String(readPersonaCache()[String(e || "").trim()] || "").trim();
  return isUnusableAccountLabel(t) ? "" : t;
}
function rememberPersona(e, t) {
  const n = String(e || "").trim();
  const a = String(t || "").trim();
  if (!/^\d{17}$/.test(n) || isUnusableAccountLabel(a)) return;
  try {
    const r = readPersonaCache();
    r[n] = a;
    const s = Object.entries(r).slice(-40);
    localStorage.setItem(
      "bosch_persona_cache_v1",
      JSON.stringify(Object.fromEntries(s)),
    );
  } catch (r) {}
}
function accountDisplayName(e) {
  const t = String(e?.steam || e?.steam_id || "").trim();
  const n = String(e?.display_name || "").trim();
  if (!isUnusableAccountLabel(n)) {
    rememberPersona(t, n);
    return n;
  }
  const a = String(e?.name || "").trim();
  if (!isUnusableAccountLabel(a)) {
    rememberPersona(t, a);
    return a;
  }
  return cachedPersonaFor(t) || "Player";
}
function applyAccountDisplay(e) {
  if (!_identity) return;
  if (e) {
    const a = String(e.display_name || "").trim();
    if (!isUnusableAccountLabel(a)) _identity.display_name = a;
  }
  const t = accountDisplayName(_identity);
  const n = document.getElementById("nav-name");
  if (n) n.textContent = t;
  setDashboardText("dashboard-hero-name", t.toUpperCase());
  setDashboardText("player-home-name", t);
}
function bootApp() {
  if (_mfaPending) return;
  document.getElementById("login-screen").classList.add("hidden");
  document.getElementById("app-screen").classList.remove("hidden");
  _viewRole = canViewRole(_identity.role, "lead_admin")
    ? _viewRole || _identity.role
    : null;
  const e = document.querySelector(".sidebar-title");
  if (e && !e.querySelector("span")) e.innerHTML = "<span>Bosch Island</span>";
  applyAccountDisplay(_identity);
  renderServerSwitcher();
  const t = document.getElementById("view-as-wrap");
  const n = document.getElementById("view-as-role");
  const a = canViewRole(_identity.role, "owner");
  t.classList.toggle("hidden", !a);
  if (a) {
    const s = n.querySelector('option[value="owner"]');
    if (s) s.style.display = canViewRole(_identity.role, "owner") ? "" : "none";
    n.value = _viewRole || _identity.role;
    _viewRole = n.value;
  }
  applyShellRole();
  const r = canViewRole(effectiveRole(), "trial_admin") ? "dashboard" : "home";
  switchTab(r);
  setConnStatus(true);
  if (canViewRole(_identity.role, "trial_admin")) startEventStream();
  if (canViewRole(_identity.role, "trial_admin")) {
    refreshDashboard();
    loadAnnouncements();
  }
  if (canViewRole(_identity.role, "admin")) {
    refreshGlobalPendingReview();
    if (_globalScriptsPendingTimer) clearInterval(_globalScriptsPendingTimer);
    _globalScriptsPendingTimer = setInterval(refreshGlobalPendingReview, 6e4);
  }
  checkForUpdates();
  loadNotifications({ silent: true });
  if (!_updatePollTimer) {
    _updatePollTimer = setInterval(() => checkForUpdates(), 5 * 60 * 1e3);
  }
  if (!_heartbeatTimer) {
    _heartbeatTimer = setInterval(async () => {
      if (!canUseProtectedApi()) return;
      try {
        const s = await api("GET", "/me", void 0, _serverUrl, {
          logoutOnAuthFailure: false,
        });
        applyAccountDisplay(s);
        markApiSuccess();
      } catch (s) {
        if (s?.status === 401 || s?.status === 403) {
          clientLog("voice", "BACKGROUND_API_AUTH_FAILURE", {
            stage: "session-heartbeat",
            category: "auth-failure",
            endpoint: "/me",
            status: s.status,
            poll: "session-heartbeat",
            source: "session-heartbeat",
            selectedServer: currentServer()?.id || currentServer()?.name || "",
            activeTab: _activeTab || "",
            sessionPresent: !!_token,
            accountPresent: !!_identity,
            desiredConnected: _voiceShouldReconnectOnSessionChange?.() === true,
            timestamp: new Date().toISOString(),
            message: String(s?.message || "").slice(0, 180),
          });
        }
        markApiFailure();
      }
    }, 2e4);
  }
  startChangelogPoll();
  loadChangelogBadge();
}
function markApiSuccess() {
  _apiFailureCount = 0;
  setConnStatus(true);
}
function markApiFailure() {
  _apiFailureCount += 1;
  if (_apiFailureCount >= 3) setConnStatus(false);
}
function setConnStatus(e) {
  const t = document.getElementById("conn-status");
  t.textContent = e ? "● Connected" : "● Disconnected";
  t.className = `conn-status ${e ? "conn-ok" : "conn-err"}`;
}
function sendAdminViewHeartbeat() {
  if (
    !canUseProtectedApi() ||
    !canViewRole(_identity?.role || "player", "trial_admin") ||
    !_activeTab
  )
    return;
  bgFetch("POST", "/admin/view-heartbeat", {
    view: _activeTab,
    ttl_seconds: 25,
  });
}
function startAdminViewHeartbeat() {
  if (_adminViewHeartbeatTimer) clearInterval(_adminViewHeartbeatTimer);
  sendAdminViewHeartbeat();
  _adminViewHeartbeatTimer = setInterval(sendAdminViewHeartbeat, 1e4);
}
function switchTab(e) {
  if (_mfaPending) return;
  const t = document.querySelector(`.nav-item[data-tab="${e}"]`);
  if (!t || t.style.display === "none") return;
  const n = _activeTab || "";
  if (n && n !== e) {
    pageLifecycleLog("PAGE_UNMOUNT", { page: n, nextPage: e });
  }
  _activeTab = e;
  document.querySelectorAll(".tab").forEach((r) => {
    r.classList.remove("active");
    r.classList.add("hidden");
  });
  document
    .querySelectorAll(".nav-item")
    .forEach((r) => r.classList.remove("active"));
  const a = document.getElementById(`tab-${e}`);
  a.classList.remove("hidden");
  a.classList.add("active");
  t.classList.add("active");
  pageLifecycleLog("PAGE_MOUNT", { page: e, previousPage: n });
  if (_playersAutoRefreshTimer) {
    clearInterval(_playersAutoRefreshTimer);
    _playersAutoRefreshTimer = null;
  }
  if (_killsAutoRefreshTimer) {
    clearInterval(_killsAutoRefreshTimer);
    _killsAutoRefreshTimer = null;
  }
  if (_adminLogAutoRefreshTimer) {
    clearInterval(_adminLogAutoRefreshTimer);
    _adminLogAutoRefreshTimer = null;
  }
  if (_bansAutoRefreshTimer) {
    clearInterval(_bansAutoRefreshTimer);
    _bansAutoRefreshTimer = null;
  }
  stopAnalyticsAutoRefresh();
  if (_scriptsAutoRefreshTimer) {
    clearInterval(_scriptsAutoRefreshTimer);
    _scriptsAutoRefreshTimer = null;
  }
  if (_scriptsHeartbeatTimer) {
    clearInterval(_scriptsHeartbeatTimer);
    _scriptsHeartbeatTimer = null;
  }
  if (_dashboardAutoRefreshTimer) {
    clearInterval(_dashboardAutoRefreshTimer);
    _dashboardAutoRefreshTimer = null;
  }
  if (_serverLoadAutoRefreshTimer) {
    clearInterval(_serverLoadAutoRefreshTimer);
    _serverLoadAutoRefreshTimer = null;
  }
  if (_storageAutoRefreshTimer) {
    clearInterval(_storageAutoRefreshTimer);
    _storageAutoRefreshTimer = null;
  }
  if (e !== "maptracker" && !_mapOverlayVisible) stopMapTrackerAutoRefresh();
  startAdminViewHeartbeat();
  if (e === "home") {
    loadHome();
  } else if (e === "storage") {
    loadStorage();
    _storageAutoRefreshTimer = setInterval(
      () => loadStorage({ silent: true }),
      3e4,
    );
  } else if (e === "dailyreward") {
    loadDailyReward();
  } else if (e === "dashboard") {
    loadAnnouncements();
    refreshDashboard();
    _dashboardAutoRefreshTimer = setInterval(refreshDashboard, 6e4);
  } else if (e === "serverload") {
    refreshServerLoad();
    _serverLoadAutoRefreshTimer = setInterval(
      () => refreshServerLoad({ silent: true }),
      5e3,
    );
  } else if (e === "players") {
    refreshPlayers();
    _playersAutoRefreshTimer = setInterval(
      () => refreshPlayers({ silent: true }),
      15e3,
    );
  } else if (e === "maptracker") {
    initMapTrackerTab();
  } else if (e === "kills") {
    refreshKills();
    _killsAutoRefreshTimer = setInterval(refreshKills, 15e3);
  } else if (e === "adminlog") {
    refreshPointsPayouts();
    _adminLogAutoRefreshTimer = setInterval(refreshPointsPayouts, 15e3);
  } else if (e === "bans") {
    refreshBans();
    _bansAutoRefreshTimer = setInterval(refreshBans, 3e4);
  } else if (e === "airdrops") {
    updateAirdropSummary();
    loadAirdrops();
  } else if (e === "ai") {
    loadAIStatus();
  } else if (e === "admins") {
    refreshAdmins();
  } else if (e === "analytics") {
    startAnalyticsAutoRefresh();
  } else if (e === "environment") {
    loadZones();
    loadSanctuaries();
  } else if (e === "scripts") {
    initScriptsVisualObserver();
    loadScripts();
    _scriptsAutoRefreshTimer = setInterval(() => {
      if (
        document
          .getElementById("script-settings-modal")
          ?.classList.contains("hidden")
      )
        loadScripts();
    }, 1e4);
    _scriptsHeartbeatTimer = setInterval(() => {
      updateSanctuaryScriptCardStatus();
      updateGameplayRulesStatus();
      renderServerRestartScript(_serverRestartScript || {});
      renderSpeciesGroupLimitsScript(_speciesGroupLimitsScript || {});
    }, 1e3);
  } else if (e === "voice") {
    voiceTabOpened();
  }
}
async function startEventStream() {
  if (!canUseProtectedApi() || !canViewRole(_identity.role, "trial_admin"))
    return;
  if (_evtSource) _evtSource.close();
  let e = "";
  try {
    const t = await api("POST", "/events/stream-token");
    e = t.stream_token || "";
  } catch {
    markApiFailure();
    setTimeout(startEventStream, 8e3);
    return;
  }
  if (!e) {
    setTimeout(startEventStream, 8e3);
    return;
  }
  _evtSource = new EventSource(
    `${_serverUrl}/api/events/stream?stream_token=${encodeURIComponent(e)}`,
  );
  _evtSource.addEventListener("message", (t) => {
    try {
      const n = JSON.parse(t.data);
      if (n.event === "ping") return;
      if (n.event === "voice_participants") {
        _voiceParticipantsPushHandler?.(n.participants);
        return;
      }
      if (n.event === "voice_proximity_status") {
        _voiceProximityStatusPushHandler?.(n);
        return;
      }
      if (n.event === "voice_config_updated") {
        _voiceBitrateUpdateHandler?.(Number(n.voice_bitrate_bps) || 0);
        return;
      }
      if (n.event === "stuck_request" && n.steam) {
        const a = _stuckRequests.find((r) => r.steam === n.steam);
        if (!a) {
          _stuckRequests.push({
            steam: n.steam,
            name: n.name || n.steam,
            ts: n.ts || Math.round(Date.now() / 1e3),
          });
          renderStuckBadge();
          renderStuckAlerts();
        }
      }
      if (n.event === "airdrop") {
        const a = n.data || {};
        if (
          document.getElementById("tab-airdrops")?.classList.contains("active")
        )
          loadAirdrops();
        toast(`Body drop launched. Corpses scattered across the map`, "info");
      }
      _allEvents.unshift(n);
      if (_allEvents.length > 500) _allEvents.length = 500;
      prependEventLine(document.getElementById("live-feed"), n, true);
      if (n.event === "kill") prependKillRow(n);
    } catch {}
  });
  _evtSource.onopen = () => {
    _eventStreamFailureCount = 0;
    markApiSuccess();
  };
  _evtSource.onerror = () => {
    _eventStreamFailureCount += 1;
    if (_eventStreamFailureCount >= 3) markApiFailure();
    setTimeout(startEventStream, 5e3);
  };
}
function evClass(e) {
  const t = {
    player_connect: "ev-connect",
    player_disconnect: "ev-disconnect",
    kill: "ev-kill",
    damage: "ev-exploit",
    speedhack_detected: "ev-exploit",
    flyhack_mode: "ev-exploit",
    movement_speed_suspicious: "ev-exploit",
    movement_jump_suspicious: "ev-exploit",
    movement_turn_suspicious: "ev-exploit",
    server_start: "ev-health-ok",
  };
  if (t[e]) return t[e];
  if (isExploitEventType(e)) return "ev-exploit";
  if (e && (e.startsWith("admin_") || e === "admin_log")) return "ev-admin";
  if (e && e.startsWith("health_check")) return "ev-health-ok";
  return "ev-default";
}
function describeAdminCommand(e, t, n, a) {
  const r = n ? ` on ${n}` : "";
  switch (t) {
    case "heal":
    case "api_heal":
      return `${e} healed${r}${a ? ` (${a}%)` : ""}`;
    case "kill":
    case "api_kill":
      return `${e} killed${r}`;
    case "kick":
    case "api_kick":
      return `${e} kicked${r}${a ? `: ${a}` : ""}`;
    case "ban":
    case "api_ban":
      return `${e} banned${r}${a ? `: ${a}` : ""}`;
    case "unban":
    case "api_unban":
      return `${e} unbanned${r}`;
    case "grow":
    case "api_grow": {
      const s = a ? `${(parseFloat(a) * 100).toFixed(0)}%` : null;
      return `${e} set growth${r}${s ? ` to ${s}` : ""}`;
    }
    case "mutset":
    case "api_mutation": {
      const [s, c] = (a || "").split(":");
      if (s && c) return `${e} set ${s} → ${c || "None"}${r}`;
      return `${e} set mutation${r}`;
    }
    case "api_mutation_preset_create":
      return `${e} saved mutation preset "${a || "?"}"${r}`;
    case "api_mutation_preset_delete":
      return `${e} deleted mutation preset ${a || "?"}${r}`;
    case "api_mutation_preset_apply":
      return `${e} applied mutation preset "${a || "?"}"${r}`;
    case "nutrition":
    case "api_nutrition":
      return `${e} set nutrition${r}${a ? ` (${a})` : ""}`;
    case "skin":
    case "api_skin":
      return `${e} updated skin${r}${a ? ` (${a})` : ""}`;
    case "announce":
    case "api_announce":
      return `Announcement: ${a || "?"}`;
    case "api_dm":
      return `${e} direct messaged${r}`;
    case "rcon_command":
      return `RCON: ${a || "?"}`;
    case "points_payout": {
      try {
        const s = JSON.parse(a || "{}");
        return `Points Service paid ${Number(s.points_awarded) || 0} points to ${Number(s.players_awarded) || 0}/${Number(s.players_seen) || 0} players`;
      } catch (s) {
        return `Points Service payout${a ? `: ${a}` : ""}`;
      }
    }
    case "api_add_admin":
      return `${e} added admin${r}${a ? ` as ${a}` : ""}`;
    case "api_remove_admin":
      return `${e} removed admin${r}`;
    case "api_gen_token":
      return `${e} generated token for${r}`;
    case "api_revoke_token":
      return `${e} revoked token for${r}`;
    default:
      return `${e} ran ${t}${r}`;
  }
}
function formatEventBody(e) {
  const t = e.event || "";
  const n = e.data || {};
  if (t === "player_connect") {
    const a = e.name && e.name !== "?" ? e.name : null;
    return a ? `${a} joined (${e.steam})` : `${e.steam} joined`;
  }
  if (t === "player_disconnect") {
    const a = e.name && e.name !== "?" ? e.name : null;
    return a ? `${a} left` : `${e.steam} left`;
  }
  if (t === "kill") {
    const a = normalizeKillRow({
      ...n,
      ts: e.ts,
      victim_steam: n.target_steam || e.steam,
      victim_name: n.target_name,
    });
    return `${a.killerLabel} killed ${a.victimLabel} (${a.victimPawn}) with ${a.ability}`;
  }
  if (t === "server_start")
    return `Server started${n.version ? ` (${n.version})` : ""}`;
  if (t === "admin_command") {
    const a =
      n.admin_steam === "api_admin"
        ? "Admin Panel"
        : formatIdentity(n.admin_name, n.admin_steam, "Admin");
    const r = formatIdentity(
      e.name || n.target_name,
      e.steam || n.target_steam,
      "",
    );
    return describeAdminCommand(a, n.command || "?", r, n.details || "");
  }
  if (t === "admin_log") {
    const a =
      n.admin_steam === "api_admin"
        ? "Admin Panel"
        : formatIdentity(n.admin_name, n.admin_steam, "Admin");
    const r = formatIdentity(n.target_name, n.target_steam, "");
    return describeAdminCommand(a, n.command || "?", r, n.details || "");
  }
  if (t === "health_check") {
    return n.status === "ok"
      ? "All checks passed"
      : `DEGRADED: ${JSON.stringify(n.hook_failures || [])}`;
  }
  if (isExploitEventType(t)) {
    const a = formatIdentity(e.name, e.steam, "Unknown player");
    const r = [];
    if (n.speed != null && n.speed_limit != null)
      r.push(`speed ${n.speed}/${n.speed_limit}`);
    if (n.distance != null) r.push(`distance ${n.distance}`);
    if (n.yaw_rate != null) r.push(`yaw ${n.yaw_rate}/s`);
    if (n.strikes != null) r.push(`${n.strikes} strikes`);
    return `${a} flagged for ${eventTypeLabel(t)}${r.length ? ` (${r.join(", ")})` : ""}`;
  }
  return JSON.stringify(n).slice(0, 100);
}
function cleanUnknown(e) {
  const t = String(e ?? "").trim();
  if (!t) return "";
  const n = t.toLowerCase();
  return n === "?" || n === "unknown" || n === "none" || n === "null" ? "" : t;
}
function shortSteam(e) {
  const t = cleanUnknown(e);
  return t && /^\d{10,}$/.test(t) ? t : "";
}
function formatIdentity(e, t, n = "Unknown player") {
  const a = cleanUnknown(e);
  const r = cleanUnknown(t);
  const s = shortSteam(t);
  if (a) return s ? `${a} (${s})` : a;
  if (r) return r;
  return n;
}
function formatKillAbility(e) {
  return cleanUnknown(e) || "Unknown cause";
}
function formatKillDino(e) {
  return formatDinoClass(e) || "Unknown dino";
}
function normalizeKillRow(e) {
  const t = cleanUnknown(e.killer_steam);
  const n = cleanUnknown(e.killer_name);
  const a = !t && !n;
  const r = parseKillMutations(e.victim_mutations || e.victim_mutations_json);
  const s = e.victim_growth ?? e.victim_growth_percent ?? e.growth;
  const c = s == null || s === "" ? null : Number(s);
  const f = Number.isFinite(c)
    ? Math.max(0, Math.min(100, Math.round(c <= 1 ? c * 100 : c)))
    : null;
  return {
    ts: e.ts || 0,
    natural: a,
    killerLabel: a ? "Environment" : formatIdentity(n, t),
    killerPawn: a ? "-" : formatKillDino(e.killer_pawn),
    victimLabel: formatIdentity(
      e.victim_name || e.target_name,
      e.victim_steam || e.target_steam,
    ),
    victimPawn: formatKillDino(e.victim_pawn || e.target_pawn),
    ability: formatKillAbility(e.ability),
    victimEntombmentCount: Math.max(
      0,
      parseInt(e.victim_entombment_count || e.victim_entombments || 0, 10) || 0,
    ),
    victimGrowthPct: f,
    victimMutations: r,
  };
}
function parseKillMutations(e) {
  let t = e;
  if (typeof t === "string") {
    try {
      t = JSON.parse(t);
    } catch (n) {
      t = [];
    }
  }
  if (t && typeof t === "object" && !Array.isArray(t)) {
    t = Object.entries(t).map(([n, a]) => ({ field: n, name: a }));
  }
  if (!Array.isArray(t)) return [];
  return t
    .map((n) => {
      if (typeof n === "string") return { name: n.trim() };
      return n && typeof n === "object"
        ? { ...n, name: String(n.name || "").trim() }
        : null;
    })
    .filter(
      (n) =>
        n &&
        n.name &&
        !["none", "null", "0", "false"].includes(n.name.toLowerCase()),
    )
    .slice(0, 16);
}
function killVictimMetaText(e) {
  const t = [];
  if (e.victimGrowthPct != null) t.push(`Growth: ${e.victimGrowthPct}%`);
  t.push(`Entombs: ${e.victimEntombmentCount}`);
  if (e.victimMutations.length)
    t.push(`Mutations: ${e.victimMutations.map((n) => n.name).join(", ")}`);
  return t.join(" | ");
}
function killMutationGroupLabel(e) {
  const t = {
    base: "Active",
    parent: "Inherited",
    elder: "Elder",
    death: "Death Snapshot",
  };
  return t[String(e || "").toLowerCase()] || "Mutations";
}
function ensureKillDeathDetailModal() {
  let e = document.getElementById("kill-death-detail-modal");
  if (e) return e;
  e = document.createElement("div");
  e.id = "kill-death-detail-modal";
  e.className = "modal-overlay hidden";
  e.innerHTML = `
    <div class="modal-box kill-detail-box">
      <div class="storage-detail-header">
        <div>
          <div class="storage-detail-title" id="kill-detail-title"></div>
          <div class="storage-detail-subtitle" id="kill-detail-subtitle"></div>
        </div>
        <button class="btn-sm" data-kill-detail-close="1">Close</button>
      </div>
      <div id="kill-detail-content"></div>
    </div>
  `;
  e.addEventListener("click", (t) => {
    if (t.target === e || t.target?.dataset?.killDetailClose)
      closeKillDeathDetail();
  });
  document.body.appendChild(e);
  return e;
}
function closeKillDeathDetail() {
  document.getElementById("kill-death-detail-modal")?.classList.add("hidden");
}
function showKillDeathDetail(e) {
  const t = ensureKillDeathDetailModal();
  const n = document.getElementById("kill-detail-title");
  const a = document.getElementById("kill-detail-subtitle");
  const r = document.getElementById("kill-detail-content");
  if (!n || !a || !r) return;
  n.textContent = e.victimLabel;
  a.textContent = `${e.victimPawn} - ${e.ts ? new Date(e.ts * 1e3).toLocaleString() : "Unknown time"}`;
  r.innerHTML = "";
  const s = document.createElement("div");
  s.className = "storage-detail-section";
  const c = document.createElement("div");
  c.className = "section-title";
  c.textContent = "Death Snapshot";
  const f = document.createElement("div");
  f.className = "storage-detail-grid";
  for (const [w, C] of [
    ["Growth", e.victimGrowthPct != null ? `${e.victimGrowthPct}%` : "Unknown"],
    ["Entomb Count", e.victimEntombmentCount],
    ["Cause", e.ability],
    ["Mutation Count", e.victimMutations.length],
  ]) {
    const k = document.createElement("div");
    k.className = "storage-detail-stat";
    const A = document.createElement("strong");
    A.textContent = C;
    const $ = document.createElement("span");
    $.textContent = w;
    k.append(A, $);
    f.appendChild(k);
  }
  s.append(c, f);
  r.appendChild(s);
  const g = document.createElement("div");
  g.className = "storage-detail-section";
  const _ = document.createElement("div");
  _.className = "section-title";
  _.textContent = "Victim Mutations On Death";
  g.appendChild(_);
  if (!e.victimMutations.length) {
    const w = document.createElement("div");
    w.className = "empty-msg";
    w.textContent = "No mutation snapshot was recorded for this death.";
    g.appendChild(w);
  } else {
    const w = document.createElement("div");
    w.className = "kill-mutation-list";
    for (const C of e.victimMutations) {
      const k = document.createElement("div");
      k.className = "kill-mutation-row";
      const A = document.createElement("strong");
      A.textContent = C.name;
      const $ = document.createElement("span");
      $.textContent = `${killMutationGroupLabel(C.group)} - ${C.label || C.field || "Slot"}`;
      k.append(A, $);
      w.appendChild(k);
    }
    g.appendChild(w);
  }
  r.appendChild(g);
  t.classList.remove("hidden");
}
function ensureEvidencePackModal() {
  let e = document.getElementById("evidence-pack-modal");
  if (e) return e;
  e = document.createElement("div");
  e.id = "evidence-pack-modal";
  e.className = "modal-overlay hidden";
  e.innerHTML = `
    <div class="modal-box kill-detail-box" style="max-width:980px">
      <div class="storage-detail-header">
        <div>
          <div class="storage-detail-title" id="evidence-pack-title"></div>
          <div class="storage-detail-subtitle" id="evidence-pack-subtitle"></div>
        </div>
        <div style="display:flex;gap:.4rem;flex-wrap:wrap;justify-content:flex-end">
          <button class="btn-sm" id="evidence-pack-copy-report-btn">Copy Admin Report</button>
          <button class="btn-sm" id="evidence-pack-copy-json-btn">Copy JSON</button>
          <button class="btn-sm" data-evidence-close="1">Close</button>
        </div>
      </div>
      <div id="evidence-pack-overview" class="storage-detail-section"></div>
      <div id="evidence-pack-findings" class="storage-detail-section"></div>
      <div id="evidence-pack-timeline" class="storage-detail-section"></div>
      <div id="evidence-pack-state" class="storage-detail-section"></div>
      <div id="evidence-pack-device" class="storage-detail-section"></div>
      <details class="storage-detail-section">
        <summary style="cursor:pointer;color:var(--text);font-weight:800;text-transform:uppercase;letter-spacing:.08em;font-size:.72rem">Technical JSON</summary>
        <pre id="evidence-pack-json" style="max-height:320px;overflow:auto;background:rgba(0,0,0,.22);border:1px solid var(--border);border-radius:8px;padding:.75rem;font-size:.72rem;white-space:pre-wrap;margin-top:.65rem"></pre>
      </details>
    </div>
  `;
  e.addEventListener("click", (t) => {
    if (t.target === e || t.target?.dataset?.evidenceClose)
      closeEvidencePackModal();
  });
  document.body.appendChild(e);
  return e;
}
function closeEvidencePackModal() {
  const e = document.getElementById("evidence-pack-modal");
  e?.classList.add("hidden");
}
function evidenceText(e, t = "Unknown") {
  const n = String(e ?? "").trim();
  return n || t;
}
function evidenceSectionTitle(e) {
  const t = document.createElement("div");
  t.className = "section-title";
  t.textContent = e;
  return t;
}
function evidenceStatCard(e, t, n = "") {
  const a = document.createElement("div");
  a.className = "storage-detail-stat";
  a.style.alignItems = "flex-start";
  if (n === "warn") a.style.borderColor = "rgba(245,158,11,.35)";
  if (n === "danger") a.style.borderColor = "rgba(239,68,68,.45)";
  const r = document.createElement("strong");
  r.textContent = evidenceText(t);
  const s = document.createElement("span");
  s.textContent = e;
  a.append(r, s);
  return a;
}
function evidenceRenderStats(e, t, n) {
  e.innerHTML = "";
  e.appendChild(evidenceSectionTitle(t));
  const a = document.createElement("div");
  a.className = "storage-detail-grid";
  for (const r of n) a.appendChild(evidenceStatCard(r.label, r.value, r.tone));
  e.appendChild(a);
}
function evidenceRenderFindings(e, t) {
  e.innerHTML = "";
  e.appendChild(evidenceSectionTitle("Quick Findings"));
  const n = document.createElement("div");
  n.style.cssText =
    "display:grid;gap:.35rem;color:var(--text);font-size:.82rem";
  for (const a of t || []) {
    const r = document.createElement("div");
    r.style.cssText =
      "background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);border-radius:8px;padding:.45rem .55rem";
    r.textContent = a;
    n.appendChild(r);
  }
  if (!n.children.length) {
    const a = document.createElement("div");
    a.className = "empty-msg";
    a.textContent = "No quick findings were generated for this evidence pack.";
    n.appendChild(a);
  }
  e.appendChild(n);
}
function evidenceRenderTimeline(e, t) {
  e.innerHTML = "";
  e.appendChild(evidenceSectionTitle("Timeline"));
  const n = document.createElement("div");
  n.style.cssText =
    "display:flex;flex-direction:column;gap:.4rem;max-height:300px;overflow:auto;padding-right:.25rem";
  for (const a of (t || []).slice(0, 40)) {
    const r = document.createElement("div");
    r.style.cssText =
      "display:grid;grid-template-columns:150px 110px minmax(0,1fr);gap:.55rem;align-items:start;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);border-radius:8px;padding:.5rem .6rem;font-size:.78rem";
    const s = document.createElement("div");
    s.style.color = "var(--text-dim)";
    s.textContent = evidenceText(a.time, "Unknown time");
    const c = document.createElement("div");
    c.style.cssText = "font-weight:800;color:var(--accent)";
    c.textContent = evidenceText(a.category, "Event");
    const f = document.createElement("div");
    const g = document.createElement("div");
    g.style.fontWeight = "800";
    g.textContent = evidenceText(a.title, "Evidence item");
    const _ = document.createElement("div");
    _.style.cssText = "color:var(--text-dim);margin-top:.15rem";
    _.textContent = evidenceText(a.detail, "");
    f.append(g, _);
    r.append(s, c, f);
    n.appendChild(r);
  }
  if (!n.children.length) {
    const a = document.createElement("div");
    a.className = "empty-msg";
    a.textContent = "No timeline items were captured in this window.";
    n.appendChild(a);
  }
  e.appendChild(n);
}
function evidenceRenderDevice(e, t) {
  const n = t?.active_device_bans || [];
  const a = t?.linked_steam_ids || [];
  evidenceRenderStats(e, "Device Summary", [
    { label: "Known Devices", value: t?.device_count || 0 },
    {
      label: "Active Device Bans",
      value: n.length,
      tone: n.length ? "danger" : "",
    },
    {
      label: "Linked Steam IDs",
      value: a.length,
      tone: a.length ? "warn" : "",
    },
  ]);
  const r = document.createElement("div");
  r.style.cssText =
    "margin-top:.5rem;color:var(--text-dim);font-size:.78rem;display:grid;gap:.25rem";
  const s = document.createElement("div");
  s.textContent = a.length
    ? `Linked accounts: ${a.join(", ")}`
    : "No linked Steam IDs found.";
  const c = document.createElement("div");
  const f = (t?.devices || []).map(
    (g) => `${g.fingerprint}${g.active_ban ? " banned" : ""}`,
  );
  c.textContent = f.length
    ? `Device fingerprints: ${f.join(", ")}`
    : "No device fingerprints recorded.";
  r.append(s, c);
  e.appendChild(r);
}
function evidenceSvgNode(e, t = {}) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", e);
  for (const [a, r] of Object.entries(t)) n.setAttribute(a, String(r));
  return n;
}
function evidenceTrailLabel(e) {
  const t = evidenceText(e?.name || e?.steam, "Unknown player");
  const n = formatDinoClass(e?.dino_class || "") || "Unknown dino";
  const a = Array.isArray(e?.points) ? e.points.length : 0;
  return `${t} · ${n} · ${a} point${a === 1 ? "" : "s"}`;
}
function evidencePointLabel(e) {
  if (!e || !e.ts) return "Unknown";
  return new Date(e.ts * 1e3).toLocaleTimeString();
}
function gatewayMapPoint(e, t = GATEWAY_MAP_META) {
  if (!e) return null;
  const n = Number(e.x);
  const a = Number(e.y);
  const r = Number(e.map_x);
  const s = Number(e.map_y);
  if (!Number.isFinite(n) || !Number.isFinite(a)) {
    if (Number.isFinite(r) && Number.isFinite(s))
      return { ...e, map_x: r, map_y: s };
    return null;
  }
  const c = Number(t.width ?? GATEWAY_MAP_META.width);
  const f = Number(t.height ?? GATEWAY_MAP_META.height);
  const g = Number(t.source_width ?? GATEWAY_MAP_META.source_width);
  const _ = Number(t.source_height ?? GATEWAY_MAP_META.source_height);
  const w = Number(t.offset_x ?? GATEWAY_MAP_META.offset_x) || 0;
  const C = Number(t.offset_y ?? GATEWAY_MAP_META.offset_y) || 0;
  const k = t.affine || GATEWAY_MAP_META.affine;
  const A = Array.isArray(k?.x) ? k.x.map(Number) : GATEWAY_MAP_META.affine.x;
  const $ = Array.isArray(k?.y) ? k.y.map(Number) : GATEWAY_MAP_META.affine.y;
  const E = A[0] * n + A[1] * a + A[2];
  const R = $[0] * n + $[1] * a + $[2];
  const U = t.source_transform || GATEWAY_MAP_META.source_transform;
  if (U) {
    const V = Number(U.a);
    const ee = Number(U.b);
    const Y = Number(U.tx);
    const Z = Number(U.ty);
    const z = V * E - ee * R + Y;
    const ne = ee * E + V * R + Z;
    return {
      ...e,
      map_x: Math.max(0, Math.min(c, z + w)),
      map_y: Math.max(0, Math.min(f, ne + C)),
    };
  }
  return {
    ...e,
    map_x: Math.max(0, Math.min(c, (E / g) * c + w)),
    map_y: Math.max(0, Math.min(f, (R / _) * f + C)),
  };
}
function mapTrackerLoadCalibrationOffset() {
  try {
    const e = JSON.parse(
      localStorage.getItem("mapTrackerCalibrationOffset") || "{}",
    );
    const t = Number(e.x);
    const n = Number(e.y);
    return { x: Number.isFinite(t) ? t : 0, y: Number.isFinite(n) ? n : 0 };
  } catch {
    return { x: 0, y: 0 };
  }
}
function mapTrackerSaveCalibrationOffset(e) {
  _mapTrackerCalibrationOffset = { x: Number(e?.x) || 0, y: Number(e?.y) || 0 };
  try {
    localStorage.setItem(
      "mapTrackerCalibrationOffset",
      JSON.stringify(_mapTrackerCalibrationOffset),
    );
  } catch {}
}
function mapTrackerMapMeta() {
  return {
    ...GATEWAY_MAP_META,
    offset_x:
      Number(GATEWAY_MAP_META.offset_x || 0) +
      Number(_mapTrackerCalibrationOffset.x || 0),
    offset_y:
      Number(GATEWAY_MAP_META.offset_y || 0) +
      Number(_mapTrackerCalibrationOffset.y || 0),
  };
}
function nearestTimelinePoint(e, t) {
  const n = (e || []).map((a) => gatewayMapPoint(a)).filter(Boolean);
  if (!n.length) return null;
  return n.reduce(
    (a, r) => {
      const s = Math.abs(Number(r.ts || 0) - t);
      return s < a.delta ? { point: r, delta: s } : a;
    },
    { point: n[0], delta: Infinity },
  ).point;
}
function applyMapTransform(e, t) {
  e.style.transform = `translate(${t.panX}px, ${t.panY}px) scale(${t.zoom})`;
}
function clampMapViewportToPane(e, t) {
  const n = Number(t.zoom || 1);
  const a = Math.min(0, e.clientWidth - e.clientWidth * n);
  const r = Math.min(0, e.clientHeight - e.clientHeight * n);
  t.panX = Math.max(a, Math.min(0, Number(t.panX || 0)));
  t.panY = Math.max(r, Math.min(0, Number(t.panY || 0)));
}
function mapPanePoint(e, t, n = GATEWAY_MAP_META) {
  const a = Number(n.width) || GATEWAY_MAP_META.width;
  const r = Number(n.height) || GATEWAY_MAP_META.height;
  return {
    x: Number(e.map_x || 0) * (t.clientWidth / a),
    y: Number(e.map_y || 0) * (t.clientHeight / r),
  };
}
function bindMapPanZoom(e, t, n, a = null, r = {}) {
  let s = null;
  const c = Number.isFinite(Number(r.minZoom)) ? Number(r.minZoom) : 0.55;
  const f = () => {
    if (!r.clampToViewport) return;
    clampMapViewportToPane(e, n);
  };
  const g = (_, w = e.clientWidth / 2, C = e.clientHeight / 2) => {
    const k = (w - n.panX) / n.zoom;
    const A = (C - n.panY) / n.zoom;
    n.zoom = Math.max(c, Math.min(8, _));
    n.panX = w - k * n.zoom;
    n.panY = C - A * n.zoom;
    f();
    applyMapTransform(t, n);
    a?.();
  };
  e.addEventListener(
    "wheel",
    (_) => {
      _.preventDefault();
      g(n.zoom * (_.deltaY < 0 ? 1.16 : 0.86), _.offsetX, _.offsetY);
    },
    { passive: false },
  );
  e.addEventListener("pointerdown", (_) => {
    s = { x: _.clientX, y: _.clientY, panX: n.panX, panY: n.panY };
    e.setPointerCapture?.(_.pointerId);
    e.classList.add("dragging");
  });
  e.addEventListener("pointermove", (_) => {
    if (!s) return;
    n.panX = s.panX + _.clientX - s.x;
    n.panY = s.panY + _.clientY - s.y;
    f();
    applyMapTransform(t, n);
    a?.();
  });
  e.addEventListener("pointerup", () => {
    s = null;
    e.classList.remove("dragging");
  });
  e.addEventListener("pointercancel", () => {
    s = null;
    e.classList.remove("dragging");
  });
  if (Number(n.zoom || 1) < c) n.zoom = c;
  f();
  applyMapTransform(t, n);
  return { setZoom: g };
}
function evidenceRenderMapHistory(e, t) {
  e.innerHTML = "";
  e.appendChild(evidenceSectionTitle("Map History"));
  const n = Array.isArray(t?.trails)
    ? t.trails.filter((ie) => Array.isArray(ie.points) && ie.points.length)
    : [];
  const a = { ...GATEWAY_MAP_META, ...(t?.map || {}) };
  const r = Number(a.width) || GATEWAY_MAP_META.width;
  const s = Number(a.height) || GATEWAY_MAP_META.height;
  if (!n.length) {
    const ie = document.createElement("div");
    ie.className = "empty-msg";
    ie.textContent =
      "No sampled position history was available for this evidence window yet.";
    e.appendChild(ie);
    return;
  }
  const c = document.createElement("div");
  c.className = "evidence-map-history";
  const f = document.createElement("div");
  f.className = "evidence-map-main";
  const g = document.createElement("div");
  g.className = "evidence-map-toolbar";
  const _ = document.createElement("button");
  _.className = "btn-sm";
  _.textContent = "Play";
  const w = document.createElement("button");
  w.className = "btn-sm";
  w.textContent = "Reset View";
  const C = document.createElement("button");
  C.className = "btn-sm";
  C.textContent = "+";
  const k = document.createElement("button");
  k.className = "btn-sm";
  k.textContent = "-";
  const A = document.createElement("input");
  A.type = "range";
  A.className = "evidence-map-range";
  const $ = document.createElement("span");
  $.className = "evidence-map-time";
  g.append(_, k, C, w, A, $);
  const E = document.createElement("div");
  E.className = "evidence-map-pane";
  const R = document.createElement("div");
  R.className = "evidence-map-world";
  const U = document.createElement("img");
  U.src = a.asset || GATEWAY_MAP_META.asset;
  U.alt = a.name || "Bosch Island map";
  const V = evidenceSvgNode("svg", {
    viewBox: `0 0 ${r} ${s}`,
    preserveAspectRatio: "xMidYMid meet",
  });
  V.classList.add("evidence-map-overlay");
  const ee = evidenceSvgNode("g");
  ee.classList.add("evidence-map-current");
  const Y = [
    "#f97316",
    "#38bdf8",
    "#a78bfa",
    "#22c55e",
    "#facc15",
    "#fb7185",
    "#2dd4bf",
  ];
  const Z = n.find((ie) => ie.is_subject) || n[0];
  let z = String(Z?.steam || "");
  const ne = new Map();
  n.forEach((ie, ye) => {
    const Ie = ie.is_subject ? "#f97316" : Y[(ye % (Y.length - 1)) + 1];
    const He = ie.points
      .map((Ct) => gatewayMapPoint(Ct, a))
      .filter(Boolean)
      .map(
        (Ct) => `${Number(Ct.map_x).toFixed(1)},${Number(Ct.map_y).toFixed(1)}`,
      );
    if (!He.length) return;
    const Ze = evidenceSvgNode("polyline", {
      points: He.join(" "),
      fill: "none",
      stroke: Ie,
      "stroke-width": ie.is_subject ? 8 : 5,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      opacity: ie.is_subject ? 0.95 : 0.72,
    });
    Ze.appendChild(evidenceSvgNode("title"));
    Ze.firstChild.textContent = evidenceTrailLabel(ie);
    Ze.classList.add("evidence-map-trail");
    Ze.addEventListener("click", () => st(ie));
    V.appendChild(Ze);
    for (const [Ct, Le] of [
      ["start", ie.start],
      ["end", ie.end],
    ]) {
      if (!Le) continue;
      const It = gatewayMapPoint(Le, a);
      if (!It) continue;
      const Je = evidenceSvgNode("circle", {
        cx: Number(It.map_x).toFixed(1),
        cy: Number(It.map_y).toFixed(1),
        r: Ct === "end" ? 14 : 10,
        fill: Ct === "end" ? Ie : "#0f172a",
        stroke: Ie,
        "stroke-width": 5,
      });
      Je.appendChild(evidenceSvgNode("title"));
      Je.firstChild.textContent = `${Ct === "end" ? "End" : "Start"} ${evidenceTrailLabel(ie)} at ${evidencePointLabel(Le)}`;
      Je.classList.add("evidence-map-trail-point");
      Je.addEventListener("click", () => st(ie));
      V.appendChild(Je);
    }
  });
  for (const ie of t?.markers || []) {
    const ye = gatewayMapPoint(ie?.point, a);
    if (!ye) continue;
    const Ie = evidenceSvgNode("circle", {
      cx: Number(ye.map_x).toFixed(1),
      cy: Number(ye.map_y).toFixed(1),
      r: 16,
      fill: "#ef4444",
      stroke: "#fee2e2",
      "stroke-width": 5,
      opacity: 0.9,
    });
    Ie.appendChild(evidenceSvgNode("title"));
    Ie.firstChild.textContent = `${ie.time || ""} ${ie.category || "Event"}: ${ie.title || ""}`;
    V.appendChild(Ie);
  }
  V.appendChild(ee);
  R.append(U, V);
  E.appendChild(R);
  f.append(g, E);
  const ue = document.createElement("div");
  ue.className = "evidence-map-side";
  const Me = document.createElement("div");
  Me.className = "evidence-map-meta";
  Me.textContent = `${a.name || "Bosch Island"} · ${t.window?.minutes || "?"} min · ${t.radius_m || 500}m nearby radius · ${t.nearby_count || 0} nearby player(s)`;
  ue.appendChild(Me);
  for (const ie of n.slice(0, 16)) {
    const ye = document.createElement("div");
    ye.className = ie.is_subject
      ? "evidence-map-player subject"
      : "evidence-map-player";
    const Ie = document.createElement("strong");
    Ie.textContent = evidenceTrailLabel(ie);
    const He = document.createElement("span");
    He.textContent = `${evidencePointLabel(ie.start)} -> ${evidencePointLabel(ie.end)}`;
    ye.append(Ie, He);
    ye.addEventListener("click", () => st(ie));
    ne.set(String(ie.steam || ""), ye);
    ue.appendChild(ye);
  }
  c.append(f, ue);
  e.appendChild(c);
  const Ce = [
    ...new Set(
      n.flatMap((ie) =>
        ie.points.map((ye) => Number(ye.ts || 0)).filter(Boolean),
      ),
    ),
  ].sort((ie, ye) => ie - ye);
  let Ee = Math.max(0, Ce.length - 1);
  let Xe = null;
  const Te = document.getElementById("evidence-pack-modal");
  const tt = { zoom: 1, panX: 0, panY: 0 };
  applyMapTransform(R, tt);
  const na = bindMapPanZoom(E, R, tt);
  const nn = () => {
    const ie =
      n.find((He) => String(He.steam || "") === z) ||
      n.find((He) => He.is_subject) ||
      n[0];
    const ye = nearestTimelinePoint(ie?.points || [], Ce[Ee] || 0);
    const Ie = ye ? mapPanePoint(ye, E, a) : null;
    tt.zoom = 1;
    tt.panX = Ie ? E.clientWidth / 2 - Ie.x * tt.zoom : 0;
    tt.panY = Ie ? E.clientHeight / 2 - Ie.y * tt.zoom : 0;
    applyMapTransform(R, tt);
  };
  const an = () => {
    if (Xe) clearInterval(Xe);
    Xe = null;
    _.textContent = "Play";
  };
  function st(ie, ye = true) {
    z = String(ie?.steam || "");
    for (const [Ie, He] of ne.entries())
      He.classList.toggle("selected", Ie === z);
    qt();
    if (ye) nn();
  }
  const qt = () => {
    const ie = Ce[Ee] || 0;
    A.max = String(Math.max(0, Ce.length - 1));
    A.value = String(Ee);
    $.textContent = ie ? new Date(ie * 1e3).toLocaleTimeString() : "No samples";
    ee.innerHTML = "";
    n.forEach((ye, Ie) => {
      const He = nearestTimelinePoint(ye.points, ie);
      if (!He) return;
      const Ze = String(ye.steam || "") === z;
      const Ct = ye.is_subject ? "#f97316" : Y[(Ie % (Y.length - 1)) + 1];
      const Le = evidenceSvgNode("circle", {
        cx: Number(He.map_x).toFixed(1),
        cy: Number(He.map_y).toFixed(1),
        r: Ze ? 25 : ye.is_subject ? 22 : 17,
        fill: Ct,
        stroke: "#fff7ed",
        "stroke-width": Ze ? 9 : ye.is_subject ? 7 : 4,
      });
      Le.classList.add("evidence-map-current-dot");
      Le.appendChild(evidenceSvgNode("title"));
      Le.firstChild.textContent = `${evidenceTrailLabel(ye)} at ${evidencePointLabel(He)}`;
      Le.addEventListener("click", () => st(ye));
      ee.appendChild(Le);
    });
  };
  A.min = "0";
  A.step = "1";
  A.addEventListener("input", () => {
    Ee = Number(A.value) || 0;
    qt();
  });
  _.addEventListener("click", () => {
    if (Xe) {
      an();
      return;
    }
    _.textContent = "Pause";
    Xe = setInterval(() => {
      Ee = Ee >= Ce.length - 1 ? 0 : Ee + 1;
      qt();
    }, 650);
  });
  w.addEventListener("click", nn);
  C.addEventListener("click", () => na.setZoom(tt.zoom * 1.25));
  k.addEventListener("click", () => na.setZoom(tt.zoom * 0.8));
  Te._evidenceMapCleanup = an;
  st(Z, false);
  qt();
  setTimeout(nn, 50);
}
function mapTrackerPickNumber(e, t) {
  for (const n of t) {
    const a = e?.[n];
    const r = Number(a);
    if (Number.isFinite(r)) return r;
  }
  return NaN;
}
function normalizeLivePositionRows(e) {
  const t = [];
  const n = new Set();
  const a = (r, s = "") => {
    if (!r) return;
    if (Array.isArray(r)) {
      r.forEach((w, C) => a(w, String(w?.steam || w?.Steam || C)));
      return;
    }
    if (typeof r !== "object") return;
    const c = r.location || r.loc || r.position || {};
    let f = mapTrackerPickNumber(r, [
      "x",
      "X",
      "loc_x",
      "locX",
      "world_x",
      "worldX",
    ]);
    let g = mapTrackerPickNumber(r, [
      "y",
      "Y",
      "loc_y",
      "locY",
      "world_y",
      "worldY",
    ]);
    let _ = mapTrackerPickNumber(r, [
      "z",
      "Z",
      "loc_z",
      "locZ",
      "world_z",
      "worldZ",
    ]);
    if (!Number.isFinite(f)) f = mapTrackerPickNumber(c, ["x", "X"]);
    if (!Number.isFinite(g)) g = mapTrackerPickNumber(c, ["y", "Y"]);
    if (!Number.isFinite(_)) _ = mapTrackerPickNumber(c, ["z", "Z"]);
    if (Number.isFinite(f) && Number.isFinite(g)) {
      const w = String(
        r.steam || r.Steam || r.steam_id || r.steamId || s || "",
      ).trim();
      const C = String(r.status || r.Status || "in_game").trim();
      const k = mapTrackerPickNumber(r, ["growth", "growth_percent", "Growth"]);
      const A = `${w}:${f}:${g}`;
      if (!w || n.has(A)) return;
      n.add(A);
      t.push({
        steam: w,
        name: cleanUnknown(r.name || r.player_name || r.Name) || w,
        dino_class: r.dino_class || r.dino || r.species || "",
        status: C,
        x: f,
        y: g,
        z: Number.isFinite(_) ? _ : 0,
        yaw: Number(r.yaw || r.Yaw || 0) || 0,
        ts: Number(r.ts || Date.now() / 1e3) || Date.now() / 1e3,
        growth: Number.isFinite(k) ? k : null,
      });
      return;
    }
    for (const w of [
      "positions",
      "players",
      "data",
      "items",
      "results",
      "live",
      "online",
    ]) {
      if (r[w] != null) a(r[w], w);
    }
    for (const [w, C] of Object.entries(r)) {
      if (C && typeof C === "object") a(C, w);
    }
  };
  a(e);
  return t;
}
function mapTrackerMatches(e, t) {
  if (!t) return true;
  const n =
    `${e.name || ""} ${e.steam || ""} ${e.dino_class || ""} ${e.status || ""}`.toLowerCase();
  return n.includes(t.toLowerCase());
}
function mapTrackerReadLayerPrefs() {
  try {
    return JSON.parse(
      localStorage.getItem(MAP_TRACKER_LAYER_STORAGE_KEY) || "{}",
    );
  } catch {
    return {};
  }
}
function mapTrackerWriteLayerPrefs(e) {
  try {
    localStorage.setItem(
      MAP_TRACKER_LAYER_STORAGE_KEY,
      JSON.stringify(e || {}),
    );
  } catch {}
}
function mapTrackerLayerEnabled(e) {
  const t = mapTrackerReadLayerPrefs();
  if (Object.prototype.hasOwnProperty.call(t, e.id)) return !!t[e.id];
  return e.id === "names";
}
function mapTrackerGrayscaleEnabled() {
  try {
    return localStorage.getItem(MAP_TRACKER_GRAYSCALE_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}
function mapTrackerSetGrayscale(e) {
  try {
    localStorage.setItem(MAP_TRACKER_GRAYSCALE_STORAGE_KEY, e ? "1" : "0");
  } catch {}
}
function mapTrackerSimplePoint(e, t) {
  const n = MAP_TRACKER_SIMPLE_BOUNDS;
  const a = Number(e);
  const r = Number(t);
  if (!Number.isFinite(a) || !Number.isFinite(r)) return null;
  const s = ((r - n.minY) / (n.maxY - n.minY)) * GATEWAY_MAP_META.width;
  const c = ((a - n.minX) / (n.maxX - n.minX)) * GATEWAY_MAP_META.height;
  return [Number(s.toFixed(2)), Number(c.toFixed(2))];
}
function mapTrackerSimpleEllipse(e, t, n, a = 0) {
  if (!Array.isArray(e) || e.length < 2) return [];
  const r = Number(t);
  const s = Number(n);
  if (!Number.isFinite(r) || !Number.isFinite(s) || r <= 0 || s <= 0) return [];
  const c = (Number(a || 0) * Math.PI) / 180;
  const f = [];
  for (let g = 0; g < 36; g += 1) {
    const _ = (2 * Math.PI * g) / 36;
    const w = r * Math.cos(_);
    const C = s * Math.sin(_);
    const k = Number(e[0]) + w * Math.cos(c) - C * Math.sin(c);
    const A = Number(e[1]) + w * Math.sin(c) + C * Math.cos(c);
    const $ = mapTrackerSimplePoint(k, A);
    if ($) f.push($);
  }
  return f;
}
function mapTrackerAppendPolygon(e, t, n) {
  if (n.length >= 3)
    e.push({ shape: "polygon", label: t, points: n.splice(0) });
  n.length = 0;
}
function mapTrackerVulnonaPath(e, t) {
  const n = [];
  const a = [];
  for (const r of Array.isArray(t) ? t : []) {
    const s = String(r || "").match(
      /^\s*(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(.*)$/,
    );
    if (!s) continue;
    const c = Number(s[1]);
    const f = Number(s[2]);
    const g = s[3] || "";
    const _ = g.match(
      /R=(-?\d+(?:\.\d+)?)(?:\/(-?\d+(?:\.\d+)?))?(?:\/(-?\d+(?:\.\d+)?))?/,
    );
    if (_) {
      mapTrackerAppendPolygon(n, e, a);
      const C = Number(_[1]);
      const k = _[2] ? Number(_[2]) : C;
      const A = _[3] ? Number(_[3]) : 0;
      const $ = mapTrackerSimpleEllipse([c, f], C, k, A);
      if ($.length >= 3) n.push({ shape: "polygon", label: e, points: $ });
      continue;
    }
    if (g.includes("M")) mapTrackerAppendPolygon(n, e, a);
    const w = mapTrackerSimplePoint(c, f);
    if (w) a.push(w);
  }
  mapTrackerAppendPolygon(n, e, a);
  return n;
}
function mapTrackerOverlayItems(e) {
  const t = [];
  for (const n of Array.isArray(e.items) ? e.items : []) {
    if (e.type === "labels") {
      if (Number.isFinite(Number(n.x)) && Number.isFinite(Number(n.y)))
        t.push({ ...n, x: Number(n.x), y: Number(n.y) });
      continue;
    }
    if (n.shape === "vulnona_path") {
      t.push(...mapTrackerVulnonaPath(n.label || "", n.simple_lines));
      continue;
    }
    if (Array.isArray(n.simple_points)) {
      const a = n.simple_points
        .map((r) => mapTrackerSimplePoint(r?.[0], r?.[1]))
        .filter(Boolean);
      if (a.length >= 3)
        t.push({ shape: "polygon", label: n.label || "", points: a });
      continue;
    }
    if (n.shape === "ellipse" && Array.isArray(n.simple_center)) {
      const a = mapTrackerSimpleEllipse(
        n.simple_center,
        n.rx,
        n.ry,
        n.rotation || 0,
      );
      if (a.length >= 3)
        t.push({ shape: "polygon", label: n.label || "", points: a });
      continue;
    }
    t.push(n);
  }
  return t;
}
function renderMapTrackerOverlayLayers(e) {
  for (const t of MAP_TRACKER_OVERLAY_SOURCE.layers || []) {
    if (!mapTrackerLayerEnabled(t)) continue;
    if (t.type === "labels") {
      for (const a of mapTrackerOverlayItems(t)) {
        const r = evidenceSvgNode("text", {
          x: a.x,
          y: a.y,
          class: "map-overlay-label",
          "text-anchor": "middle",
          "dominant-baseline": "middle",
        });
        r.textContent = String(a.label || "");
        e.appendChild(r);
      }
      continue;
    }
    const n = `map-overlay-zone map-overlay-zone--${String(t.id || "")
      .replace(/[^a-z0-9]+/gi, "-")
      .toLowerCase()}`;
    for (const a of mapTrackerOverlayItems(t)) {
      if (
        a.shape === "polygon" &&
        Array.isArray(a.points) &&
        a.points.length >= 3
      ) {
        e.appendChild(
          evidenceSvgNode("polygon", {
            points: a.points.map((r) => `${r[0]},${r[1]}`).join(" "),
            class: n,
          }),
        );
      } else if (a.shape === "circle") {
        e.appendChild(
          evidenceSvgNode("circle", { cx: a.x, cy: a.y, r: a.r, class: n }),
        );
      } else if (a.shape === "rect") {
        e.appendChild(
          evidenceSvgNode("rect", {
            x: a.x,
            y: a.y,
            width: a.width,
            height: a.height,
            class: n,
          }),
        );
      }
    }
  }
}
function bindMapTrackerStaticControls() {
  document
    .querySelectorAll(".map-layer-toggle[data-map-layer]")
    .forEach((t) => {
      const n = (MAP_TRACKER_OVERLAY_SOURCE.layers || []).find(
        (a) => a.id === t.dataset.mapLayer,
      );
      if (!n) return;
      t.classList.toggle("is-active", mapTrackerLayerEnabled(n));
      t.setAttribute(
        "aria-pressed",
        mapTrackerLayerEnabled(n) ? "true" : "false",
      );
      if (t.dataset.bound === "true") return;
      t.addEventListener("click", () => {
        const a = mapTrackerReadLayerPrefs();
        a[n.id] = !mapTrackerLayerEnabled(n);
        mapTrackerWriteLayerPrefs(a);
        renderMapTracker();
        syncMapOverlayState();
      });
      t.dataset.bound = "true";
    });
  const e = document.querySelector(
    '.map-layer-toggle[data-map-filter="grayscale"]',
  );
  if (e) {
    e.classList.toggle("is-active", mapTrackerGrayscaleEnabled());
    e.setAttribute(
      "aria-pressed",
      mapTrackerGrayscaleEnabled() ? "true" : "false",
    );
    if (e.dataset.bound !== "true") {
      e.addEventListener("click", () => {
        mapTrackerSetGrayscale(!mapTrackerGrayscaleEnabled());
        renderMapTracker();
        syncMapOverlayState();
      });
      e.dataset.bound = "true";
    }
  }
}
function mapTrackerOwned() {
  return !!(_mapTrackerAccess && _mapTrackerAccess.owned);
}
function mapTrackerCostLabel() {
  const e = Number(_mapTrackerAccess?.cost || 5e4);
  return Number.isFinite(e) ? e.toLocaleString() : "50,000";
}
function mapTrackerActiveLayerLabels() {
  const e = (MAP_TRACKER_OVERLAY_SOURCE.layers || [])
    .filter((t) => mapTrackerLayerEnabled(t))
    .map((t) => t.label || t.id)
    .filter(Boolean);
  if (mapTrackerGrayscaleEnabled()) e.push("B&W Map");
  return e;
}
function mapTrackerContextSection(e, t, n = "") {
  const a = document.createElement("section");
  a.className = "map-tracker-context-section";
  const r = document.createElement("span");
  r.className = "map-tracker-context-label";
  r.textContent = e;
  const s = document.createElement("div");
  s.className = "map-tracker-context-body";
  if (typeof t === "string") s.textContent = t;
  else if (t) s.appendChild(t);
  a.append(r, s);
  if (n) {
    const c = document.createElement("small");
    c.textContent = n;
    a.appendChild(c);
  }
  return a;
}
function createMapTrackerContextPanel({ locked: e = false } = {}) {
  const t = document.createElement("aside");
  t.className = "map-tracker-context-panel";
  const n = currentServer();
  if (e) {
    const _ = Number(_mapTrackerAccess?.points || 0);
    const w = Number(_mapTrackerAccess?.cost || 5e4);
    const C = Number.isFinite(_) && Number.isFinite(w) && _ >= w;
    const k = document.createElement("div");
    k.className = "map-tracker-context-intro";
    k.innerHTML = `
      <span class="map-tracker-unlock-kicker">Locked feature</span>
      <h2>Map Tracker</h2>
      <p>Unlock live map tracking across supported Bosch Island servers.</p>
    `;
    const A = document.createElement("div");
    A.className = "map-tracker-context-list";
    [
      "Live position tracking",
      "Route tracking",
      "Interactive map layers",
      "In-game overlay",
    ].forEach((E) => {
      const R = document.createElement("span");
      R.textContent = E;
      A.appendChild(R);
    });
    const $ = document.createElement("div");
    $.className = "map-tracker-context-unlock";
    $.innerHTML = `
      <strong>${mapTrackerCostLabel()} points</strong>
      <small>Your points: ${Number.isFinite(_) ? _.toLocaleString() : "Unknown"}</small>
      <button type="button" class="btn-primary" id="map-tracker-buy-btn" ${C ? "" : "disabled"}>Unlock Map Tracker</button>
      ${!C ? "<small>You do not have enough points to unlock this yet.</small>" : ""}
    `;
    t.append(k, mapTrackerContextSection("Benefits", A), $);
    $.querySelector("#map-tracker-buy-btn")?.addEventListener(
      "click",
      async () => {
        try {
          _mapTrackerAccess = await api("POST", "/map-tracker/buy");
          toast("Map Tracker unlocked.", "success");
          renderMapTracker();
        } catch (E) {
          toast(`Unlock failed: ${E.message}`, "error");
          await loadMapTrackerAccess({ silent: true });
          renderMapTracker();
        }
      },
    );
    return t;
  }
  const a = document.createElement("div");
  a.className = `map-tracker-context-state ${_mapTrackerTracking ? "is-live" : ""}`;
  a.textContent = _mapTrackerTracking ? "● Tracking" : "● Idle";
  t.appendChild(
    mapTrackerContextSection(
      "Tracker",
      a,
      n?.name || n?.description || "Bosch Island",
    ),
  );
  const r =
    _mapTrackerTracking ||
    (_mapTrackerTrails || []).some((_) => (_.points || []).length > 1);
  const s = r
    ? _mapTrackerTracking
      ? "Route tracking active"
      : "Route available in current session"
    : "No active route";
  t.appendChild(mapTrackerContextSection("Route", s));
  const c = document.createElement("div");
  c.className = "map-tracker-context-overlay";
  const f = document.createElement("span");
  f.className = `map-tracker-context-state ${_mapOverlayVisible ? "is-live" : ""}`;
  f.textContent = _mapOverlayVisible ? "● Active" : "● Ready";
  const g = document.createElement("button");
  g.type = "button";
  g.className = "btn-sm";
  g.textContent = _mapOverlayVisible ? "Hide Overlay" : "Show Overlay";
  g.addEventListener("click", () => {
    if (!requireServerRole("player")) return;
    toggleMapOverlay();
  });
  c.append(f, g);
  t.appendChild(mapTrackerContextSection("Overlay", c));
  t.appendChild(
    mapTrackerContextSection(
      "Map Access",
      mapTrackerOwned() ? "Unlocked" : "Locked",
    ),
  );
  return t;
}
async function loadMapTrackerAccess(e = {}) {
  if (_mapTrackerAccessLoading || !hasServerRole("player"))
    return _mapTrackerAccess;
  _mapTrackerAccessLoading = true;
  try {
    _mapTrackerAccess = await api("GET", "/map-tracker/access");
    if (!e.silent) renderMapTracker();
    return _mapTrackerAccess;
  } catch (t) {
    _mapTrackerAccess = {
      ok: false,
      owned: false,
      error: t.message || "Access check failed",
      cost: 5e4,
      points: 0,
    };
    if (!e.silent) toast(`Map access check failed: ${t.message}`, "error");
    return _mapTrackerAccess;
  } finally {
    _mapTrackerAccessLoading = false;
    mapTrackerSetButtonState();
  }
}
function renderMapTrackerUnlockCard(e) {
  const t = document.createElement("div");
  t.className =
    "evidence-map-history map-tracker-layout map-tracker-layout--locked";
  const n = document.createElement("div");
  n.className = "evidence-map-main map-tracker-locked-preview";
  const a = document.createElement("div");
  a.className = "evidence-map-pane map-tracker-pane map-tracker-pane--locked";
  const r = mapTrackerMapMeta();
  a.innerHTML = `<img src="${r.asset}" alt="${r.name}" />`;
  n.appendChild(a);
  t.append(n, createMapTrackerContextPanel({ locked: true }));
  e.appendChild(t);
}
function openMapTrackerGiftModal() {
  const e = document.getElementById("map-tracker-gift-modal");
  const t = document.getElementById("map-tracker-gift-steam");
  const n = document.getElementById("map-tracker-gift-modal-note");
  const a = document.getElementById("map-tracker-gift-points");
  const r = document.getElementById("map-tracker-gift-cost");
  const s = document.getElementById("map-tracker-gift-limit");
  const c = Number(_mapTrackerAccess?.points || 0);
  if (n) {
    n.textContent =
      "Gift lifetime Map Tracker access across supported Bosch Island servers. The recipient gets an in-app notification when it lands.";
  }
  if (a) a.textContent = Number.isFinite(c) ? c.toLocaleString() : "Unknown";
  if (r) r.textContent = mapTrackerCostLabel();
  if (s) s.textContent = "2 / 24h";
  if (t) t.value = "";
  e?.classList.remove("hidden");
  setTimeout(() => t?.focus(), 0);
}
function closeMapTrackerGiftModal() {
  document.getElementById("map-tracker-gift-modal")?.classList.add("hidden");
}
async function submitMapTrackerGift() {
  const e = document.getElementById("map-tracker-gift-steam");
  const t = String(e?.value || "").trim();
  if (!/^\d{17}$/.test(t)) {
    toast("Enter a valid recipient SteamID.", "error");
    return;
  }
  try {
    await api("POST", "/map-tracker/gift", { recipient_steam: t });
    closeMapTrackerGiftModal();
    toast("Map Tracker gift sent.", "success");
    await loadMapTrackerAccess({ silent: true });
    renderMapTracker();
  } catch (n) {
    toast(`Gift failed: ${n.message}`, "error");
  }
}
function mapTrackerSetButtonState() {
  const e = !!(_mapTrackerAccess && !mapTrackerOwned());
  const t = document.getElementById("tab-maptracker");
  t?.classList.toggle("maptracker-locked", e);
  const n = document.getElementById("map-tracker-start-btn");
  if (n) {
    n.textContent = e
      ? "Unlock Required"
      : _mapTrackerTracking
        ? "Stop Tracking"
        : "Start Tracking";
    n.disabled = _mapTrackerAccessLoading || e;
  }
  document
    .getElementById("map-tracker-overlay-btn")
    ?.classList.toggle("hidden", e);
  document
    .getElementById("map-tracker-clear-btn")
    ?.classList.toggle("hidden", e);
  document
    .getElementById("map-tracker-gift-header-btn")
    ?.classList.toggle("hidden", !mapTrackerOwned());
  document
    .getElementById("map-tracker-live-pill")
    ?.classList.toggle("map-tracker-pill--live", _mapTrackerTracking);
  document
    .getElementById("map-tracker-live-pill")
    ?.classList.toggle("map-tracker-pill--idle", !_mapTrackerTracking);
  const a = document.getElementById("map-tracker-live-label");
  if (a) a.textContent = _mapTrackerTracking ? "TRACKING" : "IDLE";
}
function mapTrackerTabVisible() {
  const e = document.getElementById("tab-maptracker");
  return !!e && !e.classList.contains("hidden");
}
function shouldIgnoreMapTrackerHotkey(e) {
  if (!mapTrackerTabVisible()) return true;
  if (e.ctrlKey || e.altKey || e.metaKey) return true;
  const t = e.target;
  const n = String(t?.tagName || "").toLowerCase();
  return (
    n === "input" ||
    n === "textarea" ||
    n === "select" ||
    !!t?.isContentEditable
  );
}
function toggleMapTrackerLayer(e) {
  const t = (MAP_TRACKER_OVERLAY_SOURCE?.layers || []).find((a) => a.id === e);
  if (!t) return false;
  const n = mapTrackerReadLayerPrefs();
  n[t.id] = !mapTrackerLayerEnabled(t);
  mapTrackerWriteLayerPrefs(n);
  renderMapTracker();
  syncMapOverlayState();
  return true;
}
function handleMapTrackerHotkey(e) {
  if (shouldIgnoreMapTrackerHotkey(e)) return;
  const t = String(e.key || "").toLowerCase();
  const n = {
    1: "names",
    2: "migration_zones",
    3: "mass_migrations",
    4: "patrol_zones",
    5: "sanctuaries",
  };
  if (n[t]) {
    e.preventDefault();
    toggleMapTrackerLayer(n[t]);
    return;
  }
  if (t === "b") {
    e.preventDefault();
    mapTrackerSetGrayscale(!mapTrackerGrayscaleEnabled());
    renderMapTracker();
    syncMapOverlayState();
  }
}
function mapTrackerAppendTrailRows(e) {
  const t = new Map(_mapTrackerTrails.map((a) => [String(a.steam || ""), a]));
  const n = Date.now() / 1e3;
  for (const a of e) {
    const r = String(a.steam || "");
    if (!r) continue;
    const s = { ...a, ts: Number(a.ts || n) || n };
    let c = t.get(r);
    if (!c) {
      c = {
        steam: r,
        name: a.name,
        dino_class: a.dino_class,
        route_version: _mapTrackerRouteVersion,
        points: [],
      };
      t.set(r, c);
    } else if (
      String(c.dino_class || "") !== String(a.dino_class || "") ||
      Number(c.route_version || 0) !== _mapTrackerRouteVersion
    ) {
      c.points = [];
    }
    const f = c.points[c.points.length - 1];
    if (
      !f ||
      Math.hypot(Number(s.x) - Number(f.x), Number(s.y) - Number(f.y)) >= 2.5 ||
      Math.abs(Number(s.ts) - Number(f.ts)) >= 30
    ) {
      c.points.push(s);
      if (c.points.length > MAP_TRACKER_MAX_TRAIL_POINTS)
        c.points = c.points.slice(-MAP_TRACKER_MAX_TRAIL_POINTS);
    }
    c.name = a.name;
    c.dino_class = a.dino_class;
    c.route_version = _mapTrackerRouteVersion;
  }
  _mapTrackerTrails = Array.from(t.values()).filter((a) => a.points.length);
}
function stopMapTrackerAutoRefresh() {
  if (_mapTrackerAutoRefreshTimer) {
    clearInterval(_mapTrackerAutoRefreshTimer);
    _mapTrackerAutoRefreshTimer = null;
  }
  _mapTrackerTracking = false;
  mapTrackerSetButtonState();
  syncMapOverlayState();
}
async function startMapTrackerAutoRefresh() {
  if (!hasServerRole("player")) return;
  if (!_mapTrackerAccess || !mapTrackerOwned()) {
    const e = await loadMapTrackerAccess({ silent: true });
    if (!e || !e.owned) {
      renderMapTracker();
      toast("Unlock Map Tracker before starting route tracking.", "error");
      return;
    }
  }
  _mapTrackerTracking = true;
  mapTrackerSetButtonState();
  loadMapTracker({ silent: true });
  if (!_mapTrackerAutoRefreshTimer) {
    _mapTrackerAutoRefreshTimer = setInterval(() => {
      const e = document
        .getElementById("tab-maptracker")
        ?.classList.contains("active");
      if (!e && !_mapOverlayVisible) {
        stopMapTrackerAutoRefresh();
        return;
      }
      loadMapTracker({ silent: true });
    }, MAP_TRACKER_REFRESH_MS);
  }
}
function initMapTrackerTab() {
  if (!hasServerRole("player")) return;
  bindMapTrackerStaticControls();
  mapTrackerSetButtonState();
  loadMapTrackerAccess({ silent: true })
    .then(() => renderMapTracker())
    .catch(() => {});
  renderMapTracker();
}
function mapTrackerStatePayload() {
  const e = {
    meta: GATEWAY_MAP_META,
    overlays: MAP_TRACKER_OVERLAY_SOURCE,
    rows: _mapTrackerRows,
    trails: _mapTrackerTrails,
    tracking: _mapTrackerTracking,
    routeVersion: _mapTrackerRouteVersion,
    grayscale: mapTrackerGrayscaleEnabled(),
    layerPrefs: mapTrackerReadLayerPrefs(),
  };
  try {
    return JSON.parse(JSON.stringify(e));
  } catch (t) {
    return {
      meta: GATEWAY_MAP_META,
      overlays: MAP_TRACKER_OVERLAY_SOURCE,
      rows: [],
      trails: [],
      tracking: false,
      routeVersion: _mapTrackerRouteVersion,
      grayscale: false,
      layerPrefs: {},
    };
  }
}
function syncMapOverlayState() {
  window.electronAPI?.setMapOverlayState?.(mapTrackerStatePayload());
}
function renderMapTracker() {
  const e = document.getElementById("map-tracker-root");
  const t = document.getElementById("map-tracker-status");
  if (!e) return;
  bindMapTrackerStaticControls();
  mapTrackerSetButtonState();
  const n = _mapTrackerRows;
  e.innerHTML = "";
  if (!_mapTrackerAccess) {
    e.innerHTML = '<div class="empty-msg">Checking Map Tracker access...</div>';
    return;
  }
  if (!mapTrackerOwned()) {
    renderMapTrackerUnlockCard(e);
    if (t) t.textContent = "Map Tracker is locked.";
    return;
  }
  const a = mapTrackerMapMeta();
  if (t) {
    const z = n.length ? Math.max(...n.map((ne) => Number(ne.ts || 0))) : 0;
    t.textContent = n.length
      ? `Tracking your route | updated ${z ? new Date(z * 1e3).toLocaleTimeString() : "now"}`
      : _mapTrackerTracking
        ? "Waiting for your live position."
        : "Tracking is stopped. Press Start Tracking to begin.";
  }
  const r = document.createElement("div");
  r.className = "evidence-map-history map-tracker-layout";
  const s = document.createElement("div");
  s.className = "evidence-map-main";
  const c = document.createElement("div");
  c.className = "evidence-map-toolbar";
  const f = document.createElement("button");
  f.className = "btn-sm";
  f.textContent = "-";
  const g = document.createElement("button");
  g.className = "btn-sm";
  g.textContent = "+";
  const _ = document.createElement("button");
  _.className = "btn-sm";
  _.textContent = "Center Me";
  const w = document.createElement("button");
  w.className = "btn-sm";
  w.textContent = "Reset View";
  const C = document.createElement("span");
  C.className = "evidence-map-time";
  C.textContent = "Wheel to zoom | drag to pan";
  c.append(_, w, C);
  const k = document.createElement("div");
  k.className = "evidence-map-pane map-tracker-pane";
  k.classList.toggle("is-grayscale", mapTrackerGrayscaleEnabled());
  const A = document.createElement("div");
  A.className = "evidence-map-world";
  const $ = document.createElement("img");
  $.src = a.asset;
  $.alt = a.name;
  const E = evidenceSvgNode("svg", {
    viewBox: `0 0 ${a.width} ${a.height}`,
    preserveAspectRatio: "xMidYMid meet",
  });
  E.classList.add("evidence-map-overlay");
  renderMapTrackerOverlayLayers(E);
  const R = new Map(
    (_mapTrackerTrails || []).map((z) => [String(z.steam || ""), z]),
  );
  const U = ["#38bdf8", "#a78bfa", "#22c55e", "#facc15", "#fb7185", "#2dd4bf"];
  n.forEach((z, ne) => {
    const ue = R.get(String(z.steam || ""));
    const Me = (ue?.points || [])
      .map((Ce) => gatewayMapPoint(Ce, a))
      .filter(Boolean);
    if (Me.length < 2) return;
    E.appendChild(
      evidenceSvgNode("polyline", {
        points: Me.map(
          (Ce) =>
            `${Number(Ce.map_x).toFixed(1)},${Number(Ce.map_y).toFixed(1)}`,
        ).join(" "),
        fill: "none",
        stroke: U[ne % U.length],
        "stroke-width": 5,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: 0.55,
        class: "map-tracker-trail",
      }),
    );
  });
  const V = (z) => {
    const ne = mapPanePoint(z, k, a);
    _mapTrackerViewportState.panX =
      k.clientWidth / 2 - ne.x * _mapTrackerViewportState.zoom;
    _mapTrackerViewportState.panY =
      k.clientHeight / 2 - ne.y * _mapTrackerViewportState.zoom;
    clampMapViewportToPane(k, _mapTrackerViewportState);
    applyMapTransform(A, _mapTrackerViewportState);
  };
  n.map((z) => gatewayMapPoint(z, a))
    .filter(Boolean)
    .forEach((z) => {
      const ne = formatDinoClass(z.dino_class || "") || "Your dinosaur";
      const ue = evidenceSvgNode("circle", {
        cx: Number(z.map_x).toFixed(1),
        cy: Number(z.map_y).toFixed(1),
        r: 4,
        fill: "#38bdf8",
        stroke: "#e0f2fe",
        "stroke-width": 1.2,
        "vector-effect": "non-scaling-stroke",
      });
      ue.classList.add("map-tracker-dot");
      ue.appendChild(evidenceSvgNode("title"));
      ue.firstChild.textContent = ne;
      ue.addEventListener("click", () => V(z));
      E.appendChild(ue);
    });
  A.append($, E);
  k.appendChild(A);
  s.append(c, k);
  r.append(s, createMapTrackerContextPanel());
  e.appendChild(r);
  const ee = bindMapPanZoom(
    k,
    A,
    _mapTrackerViewportState,
    () => {
      _mapTrackerFollowMain = false;
    },
    { minZoom: 1, clampToViewport: true },
  );
  const Y = () => {
    const z = n
      .map((Te) => gatewayMapPoint(Te, a))
      .filter(Boolean)
      .map((Te) => mapPanePoint(Te, k, a));
    if (!z.length) return;
    const ne = Math.min(...z.map((Te) => Te.x));
    const ue = Math.max(...z.map((Te) => Te.x));
    const Me = Math.min(...z.map((Te) => Te.y));
    const Ce = Math.max(...z.map((Te) => Te.y));
    const Ee = Math.max(120, ue - ne);
    const Xe = Math.max(120, Ce - Me);
    _mapTrackerViewportState.zoom = Math.max(
      1,
      Math.min(5, Math.min(k.clientWidth / Ee, k.clientHeight / Xe) * 0.72),
    );
    _mapTrackerViewportState.panX =
      k.clientWidth / 2 - ((ne + ue) / 2) * _mapTrackerViewportState.zoom;
    _mapTrackerViewportState.panY =
      k.clientHeight / 2 - ((Me + Ce) / 2) * _mapTrackerViewportState.zoom;
    clampMapViewportToPane(k, _mapTrackerViewportState);
    applyMapTransform(A, _mapTrackerViewportState);
  };
  g.addEventListener("click", () => {
    _mapTrackerFollowMain = false;
    ee.setZoom(_mapTrackerViewportState.zoom * 1.25);
  });
  f.addEventListener("click", () => {
    _mapTrackerFollowMain = false;
    ee.setZoom(_mapTrackerViewportState.zoom * 0.8);
  });
  _.addEventListener("click", () => {
    _mapTrackerFollowMain = true;
    Y();
  });
  w.addEventListener("click", () => {
    _mapTrackerFollowMain = false;
    _mapTrackerViewportState.zoom = 1;
    _mapTrackerViewportState.panX = 0;
    _mapTrackerViewportState.panY = 0;
    applyMapTransform(A, _mapTrackerViewportState);
  });
  const Z = n.map((z) => gatewayMapPoint(z, a)).filter(Boolean)[0];
  if (_mapTrackerTracking && _mapTrackerFollowMain && Z) {
    _mapTrackerViewportState.zoom = Math.max(
      _mapTrackerViewportState.zoom || 1,
      1.65,
    );
    V(Z);
  } else {
    applyMapTransform(A, _mapTrackerViewportState);
  }
  syncMapOverlayState();
}
async function loadMapTracker(e = {}) {
  if (_mapTrackerLoading || !hasServerRole("player")) return;
  _mapTrackerLoading = true;
  const t = pageRefreshBegin("maptracker", e?.silent ? "poll" : "manual");
  try {
    const n = await api("GET", "/map-tracker/my-position");
    const a = String(_identity?.steam || _identity?.steam_id || "").trim();
    const r =
      n && Object.keys(n).length
        ? {
            [a || "self"]: {
              ...n,
              steam: a || n.steam || "self",
              name: accountDisplayName(_identity),
            },
          }
        : {};
    const s = Date.now();
    const c = normalizeLivePositionRows(r).filter((g) => {
      const _ = s - Number(g.ts || 0) * 1e3;
      const w = String(g.status || "").toLowerCase();
      return (
        _ <= MAP_TRACKER_STALE_MS &&
        !["offline", "disconnected", "left", "unknown"].includes(w)
      );
    });
    const f = _mapTrackerRows.length > 0;
    _mapTrackerRows = c;
    if (_mapTrackerTracking && !c.length) {
      if (f || _mapTrackerTrails.length) {
        _mapTrackerAwaitingRespawn = true;
        _mapTrackerLifeKey = "";
        _mapTrackerLastGrowth = null;
        _mapTrackerRouteVersion += 1;
        _mapTrackerTrails = [];
      }
    } else if (_mapTrackerTracking && c.length) {
      const g = c[0];
      const _ = `${g.steam || ""}:${g.dino_class || ""}`;
      const w = Number(g.growth);
      const C =
        Number.isFinite(w) &&
        Number.isFinite(Number(_mapTrackerLastGrowth)) &&
        w + 0.08 < Number(_mapTrackerLastGrowth);
      if (
        _mapTrackerAwaitingRespawn ||
        C ||
        (_mapTrackerLifeKey && _ && _ !== _mapTrackerLifeKey)
      ) {
        _mapTrackerRouteVersion += 1;
        _mapTrackerTrails = [];
        _mapTrackerAwaitingRespawn = false;
        _mapTrackerFollowMain = true;
      }
      if (_) _mapTrackerLifeKey = _;
      _mapTrackerLastGrowth = Number.isFinite(w) ? w : _mapTrackerLastGrowth;
    }
    if (_mapTrackerTracking) mapTrackerAppendTrailRows(c);
    renderMapTracker();
    markApiSuccess();
    t({ rows: c.length });
  } catch (n) {
    if (
      String(n.message || "")
        .toLowerCase()
        .includes("unlock required")
    ) {
      _mapTrackerAccess = { ...(_mapTrackerAccess || {}), owned: false };
      stopMapTrackerAutoRefresh();
      renderMapTracker();
    } else if (!e.silent) {
      toast(`Map tracker failed: ${n.message}`, "error");
    }
    markApiFailure();
    t({ error: true });
  } finally {
    _mapTrackerLoading = false;
  }
}
function renderEvidencePackModal(e, t = "", n = "") {
  const a = ensureEvidencePackModal();
  const r = JSON.stringify(e, null, 2);
  const s = e.report || {};
  const c = s.overview || {};
  const f = e.current || {};
  const g = f.vitals || {};
  const _ = f.death_snapshot || {};
  const w = e.attached_admin_action || {};
  const C = n || e.subject_steam || w.subject_steam || c.steam || "";
  const k = t || c.player_name || C;
  const A = new Date(
    (e.generated_at || Date.now() / 1e3) * 1e3,
  ).toLocaleString();
  const $ = w.captured_at ? new Date(w.captured_at * 1e3).toLocaleString() : "";
  const E = w.command ? ACTION_LABELS[w.command] || w.command : "";
  const R = w.evidence_id
    ? `${C} · saved ${$ || A}${E ? ` · ${E}` : ""}`
    : `${C} · generated ${A}`;
  document.getElementById("evidence-pack-title").textContent =
    `Evidence Pack: ${k}`;
  document.getElementById("evidence-pack-subtitle").textContent = R;
  evidenceRenderStats(
    document.getElementById("evidence-pack-overview"),
    "Overview",
    [
      { label: "Player", value: c.player_name || k || C },
      { label: "Steam ID", value: c.steam || C },
      { label: "Role", value: c.role || e.player?.role || "player" },
      { label: "Species", value: c.species },
      { label: "Growth", value: c.growth },
      { label: "Status", value: c.status },
      { label: "Position", value: c.position },
      {
        label: "Window",
        value:
          c.window || `${e.window?.minutes || w.window_minutes || 10} minutes`,
      },
    ],
  );
  evidenceRenderFindings(
    document.getElementById("evidence-pack-findings"),
    s.findings || [],
  );
  evidenceRenderTimeline(
    document.getElementById("evidence-pack-timeline"),
    s.timeline || [],
  );
  evidenceRenderStats(
    document.getElementById("evidence-pack-state"),
    "Player State",
    [
      {
        label: "Live Health",
        value:
          g.health != null
            ? `${Math.round(Number(g.health) * 100)}%`
            : "Unknown",
      },
      {
        label: "Live Hunger",
        value:
          g.hunger != null
            ? `${Math.round(Number(g.hunger) * 100)}%`
            : "Unknown",
      },
      {
        label: "Live Thirst",
        value:
          g.thirst != null
            ? `${Math.round(Number(g.thirst) * 100)}%`
            : "Unknown",
      },
      {
        label: "Last Death Growth",
        value:
          _.growth != null
            ? `${Math.round(Number(_.growth) * 100)}%`
            : "Unknown",
      },
      { label: "Entomb Count", value: _.entombment_count ?? "Unknown" },
      {
        label: "Mutation Snapshot",
        value: Array.isArray(_.mutations)
          ? `${_.mutations.length} mutation(s)`
          : "Unknown",
      },
    ],
  );
  evidenceRenderDevice(
    document.getElementById("evidence-pack-device"),
    e.device || {},
  );
  document.getElementById("evidence-pack-json").textContent = r;
  document.getElementById("evidence-pack-copy-report-btn").onclick =
    async () => {
      try {
        await copyText(s.copy_text || w.report_text || r);
        toast("Admin report copied");
      } catch {
        toast("Copy failed", "error");
      }
    };
  document.getElementById("evidence-pack-copy-json-btn").onclick = async () => {
    try {
      await copyText(r);
      toast("Evidence JSON copied");
    } catch {
      toast("Copy failed", "error");
    }
  };
  a.classList.remove("hidden");
}
async function openEvidencePack(e, t, n = null) {
  if (!requireServerRole("admin")) return;
  e = requireSteamId(e);
  if (!e) return;
  if (n) {
    n.disabled = true;
    n.textContent = "…";
  }
  try {
    const a = await api("GET", `/evidence/player/${e}?minutes=10`);
    renderEvidencePackModal(a, t, e);
  } catch (a) {
    toast(`Evidence pack failed: ${a.message}`, "error");
  } finally {
    if (n) {
      n.disabled = false;
      n.textContent = "Evidence";
    }
  }
}
async function openAttachedEvidencePack(e, t = null) {
  if (!requireServerRole("admin")) return;
  const n = parseInt(e, 10);
  if (!Number.isFinite(n) || n <= 0) return;
  const a = t ? t.textContent : "Saved Evidence";
  if (t) {
    t.disabled = true;
    t.textContent = "…";
  }
  try {
    const r = await api("GET", `/evidence/admin-action/${n}`);
    const s = r.attached_admin_action || {};
    const c =
      r.report?.overview?.player_name || s.subject_steam || `Action ${n}`;
    renderEvidencePackModal(r, c, s.subject_steam || r.subject_steam || "");
  } catch (r) {
    toast(`Saved evidence failed: ${r.message}`, "error");
  } finally {
    if (t) {
      t.disabled = false;
      t.textContent = a;
    }
  }
}
function appendKillTextCell(e, t) {
  const n = document.createElement("td");
  n.textContent = t;
  e.appendChild(n);
}
function appendKillVictimCell(e, t) {
  const n = document.createElement("td");
  const a = document.createElement("div");
  const r = killVictimMetaText(t);
  a.textContent = t.victimLabel;
  n.appendChild(a);
  if (r) {
    const s = document.createElement("button");
    s.type = "button";
    s.className = "kill-victim-meta kill-victim-meta-btn";
    s.textContent = r;
    s.addEventListener("click", () => showKillDeathDetail(t));
    n.appendChild(s);
  }
  e.appendChild(n);
}
function parseJsonObject(e) {
  if (!e) return {};
  if (typeof e === "object") return e;
  try {
    const t = JSON.parse(e);
    return t && typeof t === "object" ? t : {};
  } catch (t) {
    return {};
  }
}
function exploitRowToEvent(e) {
  const t = parseJsonObject(e.data_json);
  return {
    ts: e.ts || t.detected_at || 0,
    event: e.event_type || t.kind || "exploit_flag",
    steam: e.steam || t.steam || "",
    name: e.name || t.name || "",
    data: { ...t, exploit_id: e.id },
  };
}
function isExploitEventType(e) {
  return [
    "damage",
    "speedhack_detected",
    "flyhack_mode",
    "flyhack_altitude",
    "ability_suspicious",
    "anticheat_auto_kick",
    "movement_speed_suspicious",
    "movement_jump_suspicious",
    "movement_turn_suspicious",
    "unauthorized_skin_change",
    "exploit_flag",
  ].includes(String(e || ""));
}
function eventTypeLabel(e) {
  const t = {
    player_connect: "Player Connected",
    player_disconnect: "Player Disconnected",
    kill: "Kill",
    damage: "Damage",
    health_check: "Health Check",
    server_start: "Server Started",
    admin_log: "Admin Action",
    admin_command: "Admin Command",
    speedhack_detected: "Speedhack",
    flyhack_mode: "Flyhack",
    flyhack_altitude: "Flyhack Altitude",
    ability_suspicious: "Suspicious Ability",
    movement_speed_suspicious: "Movement Speed",
    movement_jump_suspicious: "Movement Jump",
    movement_turn_suspicious: "Movement Turn",
    unauthorized_skin_change: "Unauthorized Skin Change",
  };
  return (
    t[e] ||
    String(e || "Event")
      .replace(/_/g, " ")
      .replace(/\b\w/g, (n) => n.toUpperCase())
  );
}
function eventActorLabel(e) {
  const t = e.data || {};
  if (e.event === "admin_log") {
    return t.admin_steam === "api_admin"
      ? "Admin Panel"
      : formatIdentity(t.admin_name, t.admin_steam, "Admin");
  }
  if (e.event === "admin_command")
    return t.admin_name || formatIdentity("", t.admin_steam, "Admin");
  if (e.event === "kill") {
    const n = normalizeKillRow({
      ...t,
      ts: e.ts,
      victim_steam: t.target_steam || e.steam,
      victim_name: t.target_name,
    });
    return n.killerLabel;
  }
  return formatIdentity(e.name, e.steam, "Server");
}
function eventChips(e) {
  const t = e.data || {};
  const n = [];
  const a = (r, s) => {
    const c = cleanUnknown(s);
    if (c) n.push(`${r}: ${c}`);
  };
  if (e.event === "admin_log" || e.event === "admin_command") {
    a("Command", t.command);
    a("Target", t.target_name || t.target_steam || e.steam);
    a("Details", t.details);
    a("Evidence", t.evidence_attached ? "Saved" : "");
  } else if (e.event === "kill") {
    const r = normalizeKillRow({
      ...t,
      ts: e.ts,
      victim_steam: t.target_steam || e.steam,
      victim_name: t.target_name,
    });
    a("Victim", r.victimLabel);
    a("Dino", r.victimPawn);
    a("Victim Details", killVictimMetaText(r));
    a("Cause", r.ability);
  } else if (e.event === "health_check") {
    a("Status", t.status || "unknown");
  } else if (isExploitEventType(e.event)) {
    a("Steam", e.steam);
    a("Name", e.name);
    a("Severity", t.severity);
    a("Dino", t.species);
    a(
      "Speed",
      t.speed != null && t.speed_limit != null
        ? `${t.speed}/${t.speed_limit}`
        : t.speed,
    );
    a("Distance", t.distance);
    a("Yaw/s", t.yaw_rate);
    a("Strikes", t.strikes);
    a("Mode", t.mode);
    a("Hook", t.hook);
    a("Dino", t.pawn_class);
    a("Previous Skin", t.before);
    a("Requested Skin", t.requested);
    a(
      "Kicked",
      t.auto_kicked === true ? "yes" : t.auto_kicked === false ? "no" : "",
    );
  } else {
    a("Steam", e.steam);
    a("Name", e.name);
  }
  return n;
}
function eventSummary(e) {
  return {
    time: e.ts ? new Date(e.ts * 1e3).toLocaleString() : "Unknown time",
    type: eventTypeLabel(e.event),
    actor: eventActorLabel(e),
    body: formatEventBody(e),
    chips: eventChips(e),
    className: evClass(e.event),
  };
}
function closeEventDetails() {
  document.getElementById("event-details-modal")?.classList.add("hidden");
}
function eventDetailValue(e) {
  if (e == null) return "";
  if (typeof e === "object") return JSON.stringify(e, null, 2);
  return String(e);
}
function eventDetailLabel(e) {
  return String(e || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (t) => t.toUpperCase());
}
function appendEventDetailField(e, t, n, a = false, r = "") {
  const s = eventDetailValue(n);
  if (!s) return;
  const c = document.createElement("div");
  c.className = `event-detail-field${a ? " event-detail-field-wide" : ""}`;
  const f = document.createElement("div");
  f.className = "event-detail-label";
  f.textContent = t;
  const g = document.createElement("div");
  g.className = `event-detail-value${r ? ` ${r}` : ""}`;
  g.textContent = s;
  c.append(f, g);
  e.appendChild(c);
}
function skinFingerprintDetails(e) {
  return String(e || "")
    .split("|")
    .filter(Boolean)
    .join("\n");
}
function openEventDetails(e) {
  if (!hasServerRole("trial_admin")) return;
  const t = document.getElementById("event-details-modal");
  const n = document.getElementById("event-details-title");
  const a = document.getElementById("event-details-content");
  if (!t || !n || !a) return;
  const r = eventSummary(e);
  const s = e.data || {};
  n.textContent = r.type;
  a.replaceChildren();
  const c = document.createElement("div");
  c.className = "event-details-grid";
  appendEventDetailField(c, "Player", e.name || r.actor);
  appendEventDetailField(c, "Steam ID", e.steam);
  appendEventDetailField(c, "Time", r.time);
  appendEventDetailField(c, "Event Type", e.event);
  appendEventDetailField(c, "Summary", r.body, true);
  a.appendChild(c);
  if (e.event === "unauthorized_skin_change") {
    const w = document.createElement("div");
    w.className = "event-skin-comparison";
    appendEventDetailField(
      w,
      "Previous Skin",
      skinFingerprintDetails(s.before),
      false,
      "event-skin-value",
    );
    appendEventDetailField(
      w,
      "Requested Skin",
      skinFingerprintDetails(s.requested),
      false,
      "event-skin-value",
    );
    a.appendChild(w);
  }
  const f = new Set(["before", "requested"]);
  const g = document.createElement("div");
  g.className = "event-details-grid";
  for (const [w, C] of Object.entries(s)) {
    if (f.has(w)) continue;
    appendEventDetailField(g, eventDetailLabel(w), C, typeof C === "object");
  }
  if (g.children.length) a.appendChild(g);
  const _ = document.getElementById("event-details-close-btn");
  if (_) _.onclick = closeEventDetails;
  t.onclick = (w) => {
    if (w.target === t) closeEventDetails();
  };
  t.classList.remove("hidden");
}
function prependEventLine(e, t, n = false) {
  const a = eventSummary(t);
  const r = document.createElement("div");
  r.className = `event-card event-card-clickable ${a.className}`;
  r.tabIndex = 0;
  r.setAttribute("role", "button");
  r.setAttribute("aria-label", `Open ${a.type} details`);
  r.addEventListener("click", (A) => {
    if (A.target.closest("button, a, input, select, textarea")) return;
    openEventDetails(t);
  });
  r.addEventListener("keydown", (A) => {
    if (A.key !== "Enter" && A.key !== " ") return;
    A.preventDefault();
    openEventDetails(t);
  });
  const s = document.createElement("div");
  s.className = "event-card-top";
  const c = document.createElement("div");
  const f = document.createElement("div");
  f.className = "event-card-title";
  f.textContent = a.type;
  const g = document.createElement("div");
  g.className = "event-card-actor";
  g.textContent = a.actor;
  c.append(f, g);
  const _ = document.createElement("div");
  _.className = "event-card-time";
  _.textContent = a.time;
  s.append(c, _);
  const w = document.createElement("div");
  w.className = "event-card-body";
  w.textContent = a.body;
  const C = document.createElement("div");
  C.className = "event-card-chips";
  for (const A of a.chips) {
    const $ = document.createElement("span");
    $.className = "event-chip";
    $.textContent = A;
    C.appendChild($);
  }
  r.append(s, w);
  if (a.chips.length) r.appendChild(C);
  const k =
    t.event === "admin_log" && t.data?.evidence_attached ? t.data.id : 0;
  if (k && hasServerRole("admin")) {
    const A = document.createElement("div");
    A.style.cssText = "display:flex;gap:.4rem;flex-wrap:wrap;margin-top:.6rem";
    const $ = document.createElement("button");
    $.className = "btn-action";
    $.textContent = "Open Saved Evidence";
    $.addEventListener("click", () => openAttachedEvidencePack(k, $));
    A.appendChild($);
    r.appendChild(A);
  }
  if (n) {
    e.prepend(r);
    while (e.children.length > 200) e.lastChild.remove();
  } else {
    e.appendChild(r);
  }
}
function formatLoadPercent(e) {
  if (e == null || e === "") return "Awaiting telemetry";
  const t = Number(e);
  return Number.isFinite(t) ? `${t.toFixed(1)}%` : "Awaiting telemetry";
}
function formatLoadBytes(e) {
  if (e == null || e === "") return "Awaiting telemetry";
  const t = Number(e);
  if (!Number.isFinite(t)) return "Awaiting telemetry";
  if (t >= 1024 * 1024 * 1024)
    return `${(t / 1024 / 1024 / 1024).toFixed(1)} GB`;
  if (t >= 1024 * 1024) return `${(t / 1024 / 1024).toFixed(1)} MB`;
  if (t >= 1024) return `${(t / 1024).toFixed(1)} KB`;
  return `${Math.round(t)} B`;
}
function formatLoadRate(e) {
  if (e == null || e === "") return "Awaiting telemetry";
  const t = Number(e);
  return Number.isFinite(t) ? `${formatLoadBytes(t)}/s` : "Awaiting telemetry";
}
function formatLoadDuration(e) {
  const t = Math.max(0, Math.floor(Number(e) || 0));
  const n = Math.floor(t / 86400);
  const a = Math.floor((t % 86400) / 3600);
  const r = Math.floor((t % 3600) / 60);
  if (n > 0) return `${n}d ${a}h`;
  if (a > 0) return `${a}h ${r}m`;
  return `${r}m`;
}
function setLoadDetails(e, t) {
  const n = document.getElementById(e);
  if (!n) return;
  if (e === "load-game-process" || e === "load-bot-process") {
    const a = t.find(([f]) => f === "Status")?.[1] || "Not running";
    const r = t.find(([f]) => f === "PID")?.[1] || "";
    const s = t.filter(([f]) => !["Status", "PID"].includes(f));
    const c = String(a).trim().toLowerCase() === "running";
    n.innerHTML = `
      <div class="load-process-status ${c ? "is-running" : "is-stopped"}">
        <strong>${escHtml(a.toUpperCase())}</strong>
        ${r ? `<small>PID ${escHtml(r)}</small>` : ""}
      </div>
      ${
        s.length
          ? `<div class="load-metric-grid">${s
              .map(
                ([f, g]) => `
        <div class="load-metric">
          <span>${escHtml(f)}</span>
          <strong>${escHtml(g)}</strong>
        </div>
      `,
              )
              .join("")}</div>`
          : ""
      }
    `;
    return;
  }
  if (e === "load-host-detail") {
    n.innerHTML = `<div class="load-resource-grid">${t
      .map(
        ([a, r]) => `
      <div class="load-resource-metric load-resource-${String(a)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")}">
        <span>${escHtml(a)}</span>
        <strong>${escHtml(r)}</strong>
      </div>
    `,
      )
      .join("")}</div>`;
    return;
  }
  if (e === "load-network-detail") {
    const a = t.find(([c]) => c === "Inbound")?.[1] || "Awaiting telemetry";
    const r = t.find(([c]) => c === "Outbound")?.[1] || "Awaiting telemetry";
    const s = t.filter(([c]) => !["Inbound", "Outbound"].includes(c));
    n.innerHTML = `
      <div class="load-network-rates">
        <div class="load-network-rate">
          <span>↓ Inbound</span>
          <strong>${escHtml(a)}</strong>
        </div>
        <div class="load-network-rate">
          <span>↑ Outbound</span>
          <strong>${escHtml(r)}</strong>
        </div>
      </div>
      <div class="load-network-meta">${s
        .map(
          ([c, f]) => `
        <div class="load-detail-row load-detail-row-${String(c)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}">
          <span>${escHtml(c)}</span>
          <strong>${escHtml(f)}</strong>
        </div>
      `,
        )
        .join("")}</div>
    `;
    return;
  }
  n.innerHTML = t
    .map(
      ([a, r]) => `
    <div class="load-detail-row load-detail-row-${String(a)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")}">
      <span>${escHtml(a)}</span>
      <strong>${escHtml(r)}</strong>
    </div>
  `,
    )
    .join("");
}
function processLoadRows(e) {
  if (!e || !e.running) {
    return [["Status", "Not running"]];
  }
  const t = [
    ["Status", "Running"],
    ["CPU", formatLoadPercent(e.cpu_percent)],
    ["RAM", formatLoadMb(e.memory_mb)],
    ["Threads", String(e.threads ?? "-")],
    ["Uptime", formatLoadDuration(e.uptime_seconds)],
    ["Disk Read", formatLoadRate(e.read_bps)],
    ["Disk Write", formatLoadRate(e.write_bps)],
  ];
  if (e.pid != null && e.pid !== "") t.splice(1, 0, ["PID", String(e.pid)]);
  return t;
}
function setLoadUtilBar(e, t) {
  const n = document.getElementById(e);
  if (!n) return;
  if (t == null || t === "") {
    n.style.width = "0%";
    n.parentElement?.classList.add("is-warming");
    return;
  }
  const a = Number(t);
  n.style.width = Number.isFinite(a)
    ? `${Math.max(0, Math.min(100, a))}%`
    : "0%";
  n.parentElement?.classList.toggle("is-warming", !Number.isFinite(a));
}
function formatLoadMb(e) {
  if (e == null || e === "") return "Awaiting telemetry";
  const t = Number(e);
  return Number.isFinite(t) ? `${t.toFixed(0)} MB` : "Awaiting telemetry";
}
function formatLoadGb(e) {
  if (e == null || e === "") return "Awaiting telemetry";
  const t = Number(e);
  return Number.isFinite(t) ? `${t.toFixed(1)} GB` : "Awaiting telemetry";
}
function hasLoadValue(e) {
  return e != null && e !== "" && Number.isFinite(Number(e));
}
async function refreshServerLoad(e = {}) {
  if (!hasServerRole("admin")) return;
  const t = e?.silent === true;
  const n = pageRefreshBegin("serverload", t ? "poll" : "manual");
  const a = document.getElementById("serverload-refresh-btn");
  if (a && !t) {
    a.disabled = true;
    a.textContent = "↻ …";
  }
  try {
    const r = await api("GET", "/server-load");
    const s = r.processes?.game || {};
    document.getElementById("load-cpu").textContent = formatLoadPercent(
      r.cpu?.system_percent,
    );
    document.getElementById("load-game-cpu").textContent = s.running
      ? formatLoadPercent(s.cpu_percent)
      : "Offline";
    document.getElementById("load-memory").textContent = formatLoadPercent(
      r.memory?.used_percent,
    );
    const c =
      hasLoadValue(r.network?.recv_bps) || hasLoadValue(r.network?.sent_bps);
    document.getElementById("load-network").textContent = c
      ? `${formatLoadRate(r.network?.recv_bps)} / ${formatLoadRate(r.network?.sent_bps)}`
      : "Awaiting telemetry";
    setLoadUtilBar("load-cpu-bar", r.cpu?.system_percent);
    setLoadUtilBar("load-game-cpu-bar", s.running ? s.cpu_percent : void 0);
    setLoadUtilBar("load-memory-bar", r.memory?.used_percent);
    setLoadDetails("load-game-process", processLoadRows(s));
    setLoadDetails("load-bot-process", processLoadRows(r.processes?.bot));
    setLoadDetails("load-host-detail", [
      [
        "CPU Cores",
        `${r.cpu?.physical_cores ?? "-"} physical / ${r.cpu?.logical_cores ?? "-"} logical`,
      ],
      ["RAM Used", formatLoadPercent(r.memory?.used_percent)],
      ["RAM Available", formatLoadMb(r.memory?.available_mb)],
      ["Disk Used", formatLoadPercent(r.disk?.used_percent)],
      ["Disk Free", formatLoadGb(r.disk?.free_gb)],
    ]);
    setLoadDetails("load-network-detail", [
      ["Inbound", formatLoadRate(r.network?.recv_bps)],
      ["Outbound", formatLoadRate(r.network?.sent_bps)],
      ["Total Received", formatLoadMb(r.network?.total_recv_mb)],
      ["Total Sent", formatLoadMb(r.network?.total_sent_mb)],
      [
        "Sample Status",
        r.sample_seconds ? `${r.sample_seconds}s sample window` : "Warming up",
      ],
    ]);
    const f = document.getElementById("serverload-updated");
    if (f)
      f.textContent = `Last updated ${new Date((r.ts || Date.now() / 1e3) * 1e3).toLocaleTimeString()}`;
    n();
  } catch (r) {
    if (!t) toast(r.message || "Failed to load server metrics", "error");
    n({ error: true });
  } finally {
    if (a && !t) {
      a.disabled = false;
      a.textContent = "↻ Refresh";
    }
  }
}
async function refreshDashboard() {
  if (!hasServerRole("trial_admin")) return;
  await guardedRefresh("dashboard", async () => {
    const e = pageRefreshBegin("dashboard", "poll");
    try {
      const t = currentServer();
      setDashboardText(
        "dashboard-hero-name",
        accountDisplayName(_identity).toUpperCase(),
      );
      setDashboardText(
        "dashboard-hero-server",
        t?.name || t?.description || "Server",
      );
      setDashboardText(
        "sidebar-current-server-name",
        t?.name || t?.description || "Bosch Island",
      );
      setDashboardText(
        "sidebar-current-server-state",
        _serverSwitching ? "Switching" : "Online",
      );
      let n = null;
      let a = null;
      let r = null;
      try {
        const k = await api("GET", "/players/online");
        n = Array.isArray(k)
          ? k.length
          : Number(k?.players?.length ?? k?.player_count);
        if (Number.isFinite(n)) {
          setDashboardText("stat-players", a ? `${n} / ${a}` : String(n));
          setDashboardText("command-players", a ? `${n} / ${a}` : String(n));
        }
      } catch {}
      try {
        r = await api("GET", "/server/public-status");
        a = Number(r?.max_players);
        if (Number.isFinite(a) && Number.isFinite(n)) {
          setDashboardText("stat-players", `${n} / ${a}`);
          setDashboardText("command-players", `${n} / ${a}`);
          setDashboardText(
            "dashboard-players-note",
            `${Math.round((n / Math.max(1, a)) * 100)}% capacity`,
          );
        } else {
          setDashboardText(
            "dashboard-players-note",
            r?.stale ? "Position data stale" : "-",
          );
        }
        setDashboardText(
          "dashboard-hero-map",
          playerHomeMapLabel(
            publicServerValue(
              r,
              "map",
              publicServerValue(r, "map_name", GATEWAY_MAP_META.name),
            ),
          ),
        );
        setDashboardText(
          "dashboard-hero-server",
          t?.name || t?.description || publicServerValue(r, "name", "Server"),
        );
      } catch {
        setDashboardText("dashboard-players-note", "-");
      }
      let s = null;
      try {
        s = await api("GET", "/server-status");
      } catch {}
      const c = await api("GET", "/ai-control").catch(() => null);
      const f = await api("GET", "/scripts/server-restart").catch(() => null);
      renderDashboardAIStatus(c, s);
      let g = null;
      try {
        const k = await api("GET", "/kills/count?hours=24");
        g = Number(k.count);
        if (k.disabled || !Number.isFinite(g)) g = null;
      } catch {}
      try {
        const k = dashboardEventKillCount(
          await api("GET", "/events/history?limit=250"),
          24,
        );
        g = Math.max(Number.isFinite(g) ? g : 0, k);
      } catch {}
      try {
        setDashboardText("stat-kills", Number.isFinite(g) ? String(g) : "-");
        setDashboardText("dashboard-kills-note", "Last 24 hours");
      } catch {}
      let _ = null;
      try {
        const k = await api("GET", "/exploits/recent?limit=50");
        const A = Date.now() / 1e3 - 86400;
        _ = (k || []).filter(($) => ($.ts || 0) > A).length;
        setDashboardText("stat-exploits", String(_));
        setDashboardText("dashboard-exploits-note", "Last 24 hours");
      } catch {}
      const w = document.getElementById("live-feed");
      if (w.children.length === 0) {
        try {
          const [k, A] = await Promise.all([
            api("GET", "/events/history?limit=50").catch(() => []),
            api("GET", "/exploits/recent?limit=20").catch(() => []),
          ]);
          [...(k || []), ...(A || []).map(exploitRowToEvent)]
            .sort(($, E) => (E.ts || 0) - ($.ts || 0))
            .slice(0, 50)
            .forEach(($) => prependEventLine(w, $, false));
        } catch {}
      }
      const C = await bgFetch("GET", "/server-load");
      updateCommandTelemetry(C);
      updateDashboardServerInfo({
        current: t,
        publicStatus: r,
        status: s,
        aiControl: c,
        load: C,
        playerCount: n,
        maxPlayers: a,
        serverRestart: f,
      });
      await loadDashboardChangelog();
      e();
    } catch (t) {
      e({ error: true });
      throw t;
    }
  });
}
function setDashboardText(e, t) {
  const n = document.getElementById(e);
  if (n) n.textContent = t == null || t === "" ? "-" : String(t);
}
function formatDashboardDuration(e) {
  const t = Number(e);
  if (!Number.isFinite(t) || t < 0) return "-";
  const n = Math.floor(t / 86400);
  const a = Math.floor((t % 86400) / 3600);
  const r = Math.floor((t % 3600) / 60);
  if (n > 0) return `${n}d ${a}h ${r}m`;
  if (a > 0) return `${a}h ${r}m`;
  return `${r}m`;
}
function updateCommandTelemetry(e) {
  setDashboardText("command-fps", "-");
  setDashboardText("command-gpu", "-");
  setDashboardText("command-lat", "-");
  setDashboardText(
    "command-cpu",
    e?.cpu ? formatLoadPercent(e.cpu.system_percent) : "-",
  );
  updateCommandTelemetryVisibility();
}
function updateCommandTelemetryVisibility() {
  const e = effectiveRole() === "player";
  document.querySelectorAll(".command-telemetry span").forEach((t) => {
    const n = t.querySelector("small")?.textContent?.trim().toLowerCase() || "";
    const a = t.querySelector("strong")?.textContent?.trim() || "-";
    const r = e && n !== "players";
    t.classList.toggle("is-empty", r || (n !== "players" && a === "-"));
  });
}
function dashboardEventIsKill(e) {
  const t = e && typeof e.data === "object" ? JSON.stringify(e.data) : "";
  const n = [e?.event, e?.event_type, e?.type, e?.title, e?.name, t]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
  return /\b(kill|killed|death|died|slain)\b/.test(n);
}
function dashboardEventKillCount(e, t = 24) {
  const n = Date.now() / 1e3 - Math.max(1, Number(t) || 24) * 3600;
  return normalizeEventRows(e).filter((a) => {
    const r = Number(a.ts || a.timestamp || a.created_at || 0);
    return r >= n && dashboardEventIsKill(a);
  }).length;
}
function renderDashboardAIStatus(e, t) {
  const n = document.getElementById("stat-ai");
  const a = document.getElementById("ai-live-count");
  if (!n) return;
  const r = e && typeof e.enabled === "boolean" ? e.enabled : null;
  if (r !== null) {
    n.textContent = r ? "On" : "Off";
    n.style.color = r ? "" : "var(--danger)";
    setDashboardText(
      "dashboard-ai-note",
      r ? "Enabled in Game.ini" : "Disabled in Game.ini",
    );
    if (a && t?.ai_count != null) a.textContent = `Live count: ${t.ai_count}`;
    return;
  }
  if (t && t.ai_count != null) {
    const s = t.ai_cap ?? 0;
    n.textContent =
      Number(t.ai_count) === 0
        ? "Inactive"
        : t.ai_count + (s > 0 ? ` / ${s}` : "");
    n.style.color = s > 0 && t.ai_count >= s ? "var(--danger)" : "";
    if (a) a.textContent = `Live count: ${t.ai_count}`;
    setDashboardText(
      "dashboard-ai-note",
      t.stale ? "Status stale" : "Live count",
    );
  } else {
    setDashboardText("stat-ai", t?.stale ? "Stale" : "-");
    setDashboardText("dashboard-ai-note", t?.stale ? "Status stale" : "-");
  }
}
function publicServerValue(e, t, n = "") {
  const a = e?.[t];
  if (a !== void 0 && a !== null && a !== "") return a;
  const r = e?.server?.[t];
  if (r !== void 0 && r !== null && r !== "") return r;
  return n;
}
function formatDashboardTimestamp(e) {
  const t = Number(e);
  if (!Number.isFinite(t) || t <= 0) return "-";
  return new Date(t * 1e3).toLocaleString(void 0, {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}
function restartStatusLabel(e, t) {
  const n = e?.status || {};
  const a = formatDashboardTimestamp(n.last_restart_at);
  if (a !== "-") return a;
  if (t?.uptime_seconds != null)
    return `Process up ${formatDashboardDuration(t.uptime_seconds)}`;
  return "-";
}
function updateDashboardServerInfo({
  current: e,
  publicStatus: t,
  status: n,
  aiControl: a,
  load: r,
  playerCount: s,
  maxPlayers: c,
  serverRestart: f,
}) {
  const g = r?.processes?.game || {};
  const _ = g.running !== false;
  setDashboardText("dashboard-server-status", _ ? "Online" : "Offline");
  setDashboardText(
    "dashboard-server-note",
    g.uptime_seconds != null
      ? `Uptime: ${formatDashboardDuration(g.uptime_seconds)}`
      : "-",
  );
  const w = publicServerValue(
    t,
    "game_version",
    publicServerValue(t, "version", "-"),
  );
  setDashboardText("dashboard-hero-version", w === "-" ? "Version" : w);
  const C = [
    [
      "Server Name",
      e?.name || e?.description || publicServerValue(t, "name", "-"),
    ],
    [
      "Map",
      playerHomeMapLabel(
        publicServerValue(
          t,
          "map",
          publicServerValue(t, "map_name", GATEWAY_MAP_META.name),
        ),
      ),
    ],
    ["Game Version", w],
    [
      "Players (Max)",
      Number.isFinite(s) && Number.isFinite(c) ? `${s} / ${c}` : "-",
    ],
    [
      "Uptime",
      g.uptime_seconds != null
        ? formatDashboardDuration(g.uptime_seconds)
        : "-",
    ],
    ["Last Restart", restartStatusLabel(f, g)],
    ["Environment", publicServerValue(t, "environment", "-")],
    [
      "AI Status",
      a && typeof a.enabled === "boolean"
        ? a.enabled
          ? "On"
          : "Off"
        : n?.ai_count != null
          ? Number(n.ai_count) === 0
            ? "Inactive"
            : `${n.ai_count}${n.ai_cap ? ` / ${n.ai_cap}` : ""}`
          : publicServerValue(t, "ai_spawn_enabled", n?.stale ? "Stale" : "-"),
    ],
    ["Growth Multiplier", publicServerValue(t, "growth_multiplier", "-")],
    ["Spawn Density", publicServerValue(t, "spawn_density", "-")],
  ];
  const k = document.getElementById("dashboard-server-info");
  if (k) {
    k.innerHTML = C.map(
      ([A, $]) =>
        `<div><span>${_escHtml(A)}</span><strong>${_escHtml($)}</strong></div>`,
    ).join("");
  }
}
async function loadDashboardChangelog() {
  const e = document.getElementById("dashboard-changelog-feed");
  if (!e) return;
  try {
    const t = await api("GET", "/changelog");
    _changelogLatest = t || [];
    e.innerHTML =
      (t || [])
        .slice(0, 5)
        .map((n) => {
          const a = String(n.category || "update").toLowerCase();
          const r = _CHANGELOG_TAG_LABELS[a] || a;
          return `
        <div class="dashboard-changelog-row">
          <time>${_escHtml(_fmtChangelogDate(n.ts || 0))}</time>
          <span></span>
          <em class="changelog-tag changelog-tag-${_escHtml(a)}">${_escHtml(r)}</em>
          <strong>${_escHtml(n.title || "")}</strong>
          <small>${_escHtml(n.body || "")}</small>
        </div>`;
        })
        .join("") || '<div class="empty-msg">No updates posted yet.</div>';
    updateChangelogBadge();
  } catch {}
}
let _onlinePlayersCache = [];
function normalizePlayersResponse(e) {
  if (Array.isArray(e)) return e;
  if (e && typeof e === "object") {
    if (e.error || e.detail)
      throw new Error(e.error || e.detail || "Player list unavailable");
    for (const t of ["players", "items", "rows", "data", "results"]) {
      if (Array.isArray(e[t])) return e[t];
    }
  }
  throw new Error("Player response did not include an online player list");
}
function formatPlayerStatus(e) {
  if (e === "in_game") return "In Game";
  if (e === "spectate") return "Spectate";
  if (e === "lobby") return "Lobby";
  return "Unknown";
}
function _buildPlayerRow(e) {
  const t = ROLE_ALIASES[e.role] || e.role || "player";
  const n = document.createElement("tr");
  n.dataset.steam = e.steam;
  n.dataset.name = e.name || "";
  const a = Number(e.alt_count || 0);
  const r =
    a > 0
      ? ` <span title="${a} other Steam ID${a === 1 ? "" : "s"} seen on this device" style="color:var(--warning,#f59e0b);font-size:.78rem;font-weight:700">(alts)</span>`
      : "";
  const s = e.dino_class ? formatDinoClass(e.dino_class) || e.dino_class : "—";
  n.innerHTML = `
    <td><code>${e.steam}</code></td>
    <td class="player-name-cell">${e.name ? escHtml(e.name) : "?"}${r}</td>
    <td class="player-dino-cell${e.dino_class ? "" : " is-empty"}">${escHtml(s)}</td>
    <td><span class="status-badge status-${e.status || "unknown"}">${formatPlayerStatus(e.status)}</span></td>
    <td><span class="badge badge-${t}">${roleLabel(t)}</span></td>
    <td class="player-actions-cell">
      <button class="btn-action action-heal" data-action="heal">Heal</button>
      <button class="btn-action action-fill" data-action="fill">Fill</button>
      <button class="btn-action action-detail" data-action="detail">Detail</button>
      <button class="btn-danger" data-action="kick">Kick</button>
    </td>`;
  return n;
}
function renderPlayersLoading() {
  const e = document.getElementById("players-tbody");
  const t = document.getElementById("players-empty");
  const n = document.getElementById("players-error");
  t?.classList.add("hidden");
  n?.classList.add("hidden");
  if (e)
    e.innerHTML =
      '<tr><td class="empty-msg" colspan="6">Loading players...</td></tr>';
}
function renderPlayersError(e) {
  const t = document.getElementById("players-tbody");
  const n = document.getElementById("players-empty");
  const a = document.getElementById("players-error");
  if (t) t.innerHTML = "";
  n?.classList.add("hidden");
  if (a) {
    a.classList.remove("hidden");
    const r = a.querySelector("span");
    if (r) r.textContent = e || "Online players could not be loaded.";
  }
}
function renderPlayers(e) {
  const t = document.getElementById("players-tbody");
  const n = document.getElementById("players-empty");
  const a = document.getElementById("players-error");
  a?.classList.add("hidden");
  e = Array.isArray(e) ? e : [];
  const r = (document.getElementById("players-search-input")?.value || "")
    .trim()
    .toLowerCase();
  const s = r
    ? e.filter(
        (g) =>
          String(g.steam || "")
            .toLowerCase()
            .includes(r) ||
          String(g.name || "")
            .toLowerCase()
            .includes(r) ||
          String(g.dino_class || "")
            .toLowerCase()
            .includes(r),
      )
    : e;
  const c = [...s].sort((g, _) => {
    const w = Number(_.alt_count || 0) - Number(g.alt_count || 0);
    if (w) return w;
    return String(g.name || g.steam || "").localeCompare(
      String(_.name || _.steam || ""),
    );
  });
  t.replaceChildren();
  if (c.length === 0) {
    n.textContent =
      e.length === 0
        ? "No players online. Connected players will appear here."
        : "No matching players.";
    n.classList.remove("hidden");
    return;
  }
  n.classList.add("hidden");
  const f = document.createDocumentFragment();
  for (const g of c) f.appendChild(_buildPlayerRow(g));
  t.appendChild(f);
}
function _handlePlayerTableClick(e) {
  const t = e.target.closest("button[data-action]");
  if (!t) return;
  const n = t.closest("tr[data-steam]");
  if (!n) return;
  const a = n.dataset.steam;
  const r = n.dataset.name || a;
  const s = t.dataset.action;
  if (s === "heal") promptHeal(a, t);
  if (s === "fill") playerAction("fill", a, t);
  if (s === "detail") showPlayerDetail(a, r);
  if (s === "kick") promptKick(a, r);
}
async function refreshPlayers(e = {}) {
  if (!hasServerRole("trial_admin")) return;
  if (_inflightRefreshes.has("players")) return;
  _inflightRefreshes.set("players", Date.now());
  const t = e?.silent === true;
  const n = pageRefreshBegin("players", t ? "poll" : "manual");
  const a = document.getElementById("players-refresh-btn");
  if (a && !t) {
    a.disabled = true;
    a.textContent = "↻ …";
  }
  if (!t) renderPlayersLoading();
  try {
    _onlinePlayersCache = normalizePlayersResponse(
      await api("GET", "/players/online"),
    );
    renderPlayers(_onlinePlayersCache);
    n({ rows: _onlinePlayersCache.length });
  } catch (r) {
    console.warn("refreshPlayers:", r);
    if (!t) {
      renderPlayersError(r.message);
      toast("Player list unavailable", "error");
    }
    n({ error: true });
  } finally {
    _inflightRefreshes.delete("players");
    if (a && !t) {
      a.disabled = false;
      a.textContent = "↻ Refresh";
    }
  }
}
async function playerAction(e, t, n, a = null) {
  const r = e === "kick" ? "trial_admin" : "admin";
  if (!requireServerRole(r)) return;
  t = requireSteamId(t);
  if (!t) return;
  const s = n ? n.textContent : e;
  if (n) {
    n.disabled = true;
    n.textContent = "…";
  }
  try {
    let c;
    if (e === "nutrition") c = { value: a !== null ? String(a) : "full" };
    else if (["heal", "hunger", "thirst", "stamina", "blood"].includes(e))
      c = { pct: a !== null ? parseInt(a, 10) : 100 };
    await api("POST", `/player/${t}/${e}`, c);
    toast(`${s} applied to ${t}`);
  } catch (c) {
    toast(c.message, "error");
  } finally {
    if (n) {
      n.disabled = false;
      n.textContent = s;
    }
  }
}
function parsePercentInput(e, t = 100) {
  const n = String(e ?? "").trim();
  if (n === "") return t;
  const a = parseInt(n, 10);
  if (Number.isNaN(a) || a < 0 || a > 100) return null;
  return a;
}
async function promptHeal(e, t) {
  const n = await adminPrompt(
    "Heal Player",
    "Fill vitals to % (1–100, blank = 100%):",
  );
  if (n === null) return;
  const a = parsePercentInput(n);
  if (a === null || a < 1) {
    toast("Enter a value between 1 and 100", "error");
    return;
  }
  await playerAction("heal", e, t, a);
}
async function promptStatPercent(e, t, n, a = null) {
  const r = await adminPrompt(`Set ${n}`, `${n} % (0–100, blank = 100%):`);
  if (r === null) return;
  const s = parsePercentInput(r);
  if (s === null) {
    toast("Enter a value between 0 and 100", "error");
    return;
  }
  await playerAction(t, e, a, s);
  window.dispatchEvent(
    new CustomEvent("player-vitals-mutated", { detail: { steam: e } }),
  );
}
async function promptNutrition(e, t) {
  const n = await adminPrompt(
    "Fill Nutrition",
    "Amount: full, clear, or 1–100 (blank = full):",
    "full",
  );
  if (n === null) return;
  const a = n.trim() || "full";
  await playerAction("nutrition", e, t, a);
}
async function promptKick(e, t) {
  if (!requireServerRole("trial_admin")) return;
  e = requireSteamId(e);
  if (!e) return;
  const n = await adminPrompt(
    "Kick Player",
    `Reason for kicking ${t}:`,
    "Kicked by admin",
  );
  if (n === null) return;
  try {
    const a = await api("POST", `/player/${e}/kick`, { reason: n });
    toast(`Kicked ${t}${a.evidence_id ? " with evidence saved" : ""}`);
    refreshPlayers();
  } catch (a) {
    toast(a.message, "error");
  }
}
async function promptDirectMessage(e, t, n = null) {
  if (!requireServerRole("admin")) return;
  e = requireSteamId(e);
  if (!e) return;
  const a = await adminPrompt(`DM ${t}`, "Message to send to this player:");
  if (a === null) return;
  const r = a.replace(/\s+/g, " ").trim();
  if (!r) {
    toast("Message is required", "error");
    return;
  }
  if (r.length > 500) {
    toast("Message must be 500 characters or less", "error");
    return;
  }
  const s = n ? n.textContent : "DM";
  if (n) {
    n.disabled = true;
    n.textContent = "…";
  }
  try {
    await api("POST", `/player/${e}/message`, { message: r });
    toast(`Message sent to ${t}`);
  } catch (c) {
    toast(c.message, "error");
  } finally {
    if (n) {
      n.disabled = false;
      n.textContent = s;
    }
  }
}
let _detailVitalsTimer = null;
let _detailVitalsSteam = null;
let _detailRefreshVitals = null;
function _stopVitalsPolling() {
  if (_detailVitalsTimer !== null) {
    clearInterval(_detailVitalsTimer);
    _detailVitalsTimer = null;
  }
  _detailVitalsSteam = null;
  _detailRefreshVitals = null;
}
window.addEventListener("player-vitals-mutated", (e) => {
  const t = String(e.detail?.steam || "");
  if (!_detailRefreshVitals || t !== _detailVitalsSteam) return;
  setTimeout(() => _detailRefreshVitals(true), 1200);
  setTimeout(() => _detailRefreshVitals(true), 3500);
});
async function showPlayerDetail(e, t) {
  if (!requireServerRole("trial_admin")) return;
  e = requireSteamId(e);
  if (!e) return;
  const n = _serverUrl;
  _latestMutationSelections.delete(String(e));
  _stopVitalsPolling();
  const a = document.getElementById("player-detail-panel");
  document.getElementById("detail-name").textContent = t || e;
  const r = document.getElementById("detail-steam");
  if (r) r.textContent = e;
  a.classList.remove("hidden");
  const s = document.getElementById("detail-content");
  s.innerHTML =
    '<div class="player-detail-loading">Loading player dossier...</div>';
  s.scrollTop = 0;
  try {
    let $ = function (p) {
        for (const v of _) {
          w[v].style.display = v === p ? "" : "none";
          const L = C.querySelector(`[data-tab="${v}"]`);
          if (!L) continue;
          L.style.borderBottom =
            v === p ? "2px solid var(--accent,#4f8)" : "2px solid transparent";
          L.style.color = v === p ? "var(--text)" : "var(--text-dim)";
        }
        if (p === "mutations" && !k) {
          k = true;
          $n();
        }
        if (p === "skin" && !A) {
          A = true;
          Promise.allSettled([
            api("GET", `/player/${e}/skin`, void 0, n),
            Aa(),
          ]).then(([v]) => {
            Ke = v.status === "fulfilled" ? v.value || {} : {};
            Ta();
            Wa(oa);
            Yt();
          });
        }
      },
      U = function (p, v) {
        const L = document.createElement("div");
        L.className = `player-action-group player-action-group-${String(p)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}`;
        L.style.cssText =
          "display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);border-radius:8px;padding:.35rem .45rem";
        const B = document.createElement("span");
        B.textContent = p;
        B.style.cssText =
          "font-size:.62rem;color:var(--text-dim);text-transform:uppercase;letter-spacing:.08em;margin-right:.1rem";
        L.append(B, ...v);
        return L;
      },
      st = function (p, v, L, B = {}) {
        const I = document.createElement("button");
        I.className = "btn-warning";
        I.textContent = p;
        I.title = v;
        I.addEventListener("click", async () => {
          if (B.confirm) {
            const M = await adminPrompt(
              `${p} ${t}`,
              `Type "${B.confirm}" to confirm:`,
            );
            if ((M || "").trim().toLowerCase() !== B.confirm) return;
          }
          I.disabled = true;
          I.textContent = "…";
          try {
            await api("POST", `/player/${e}/${L}`, B.body || {});
            toast(`${p} applied to ${t}`);
          } catch (M) {
            toast(M.message, "error");
          } finally {
            I.disabled = false;
            I.textContent = p;
          }
        });
        return I;
      },
      yt = function (p, v, L, B, I = false, M = null) {
        const G = document.createElement("div");
        G.className = `player-live-stat${I ? " player-live-stat-diet" : ""}`;
        G.style.cssText = `${M ? "cursor:pointer" : ""}`;
        if (M) {
          G.title = `Click to set ${L}`;
          G.addEventListener("click", M);
          G.addEventListener("mouseenter", () => {
            G.style.opacity = ".75";
          });
          G.addEventListener("mouseleave", () => {
            G.style.opacity = "1";
          });
        }
        const H = p != null ? Math.max(0, Math.min(100, p)) : 0;
        G.innerHTML = `
        <div class="player-live-stat-top">
          <span>${escHtml(L)}</span>
          <strong style="color:${v}">${escHtml(B)}</strong>
        </div>
        <div class="player-live-stat-bar">
          <i style="width:${H}%;background:${v}"></i>
        </div>`;
        return G;
      },
      ci = function (p) {
        const v = p && p.prime && typeof p.prime === "object" ? p.prime : null;
        if (!v) {
          Le.textContent = "Unavailable";
          Le.style.background = "rgba(255,255,255,.06)";
          Le.style.color = "var(--text-dim)";
          Je.style.width = "0%";
          Je.style.background = "var(--text-dim)";
          xt.innerHTML =
            '<div style="grid-column:1/-1;color:var(--text-dim);font-size:.75rem">Prime data unavailable for this pawn.</div>';
          rn.innerHTML = "";
          An.innerHTML = "";
          return;
        }
        const L = (ge, X) => {
          Le.textContent = ge;
          Le.style.background =
            X === "success"
              ? "rgba(79,255,136,.15)"
              : X === "warn"
                ? "rgba(245,158,11,.14)"
                : "rgba(255,255,255,.06)";
          Le.style.color =
            X === "success"
              ? "var(--success)"
              : X === "warn"
                ? "var(--warn)"
                : "var(--text-dim)";
        };
        const B =
          v.requirements && typeof v.requirements === "object"
            ? v.requirements
            : {};
        const I =
          v.conditions && typeof v.conditions === "object"
            ? v.conditions
            : null;
        const M =
          v.counters && typeof v.counters === "object" ? v.counters : {};
        const G = v.debug && typeof v.debug === "object" ? v.debug : null;
        const H =
          p && p.zone_detection && typeof p.zone_detection === "object"
            ? p.zone_detection
            : v.detected_zones && typeof v.detected_zones === "object"
              ? v.detected_zones
              : null;
        const fe = (ge, X, Re) => {
          const $e = M[ge];
          if (!$e) return `${X} ${Re ? "Complete" : "Not complete"}`;
          const Be = Math.max(0, Number($e.current) || 0);
          const ut = Math.max(1, Number($e.required) || 1);
          const pn =
            $e.observed === true || ($e.observed == null && Be > 0 && Be < ut);
          if (pn) return `${X} ${Be}/${ut}`;
          return `${X} ${Re ? "Complete" : "Not complete"}`;
        };
        const xe = (ge) => {
          const X = Number(ge);
          if (!Number.isFinite(X) || X < 0) return "not seen since reload";
          if (X < 60) return `${Math.round(X)}s ago`;
          return `${Math.round(X / 60)}m ago`;
        };
        const Se = (ge, X, Re, $e) => {
          const Be = H && H[X] && typeof H[X] === "object" ? H[X] : null;
          if (!Be) return fe(ge, Re, $e);
          const ut = Math.max(0, Number(Be.visited_count) || 0);
          const pn = Math.max(1, Number(Be.required) || 1);
          const la = Be.inside
            ? `, inside${Be.current_zone ? ` ${Be.current_zone}` : ""}`
            : "";
          const Qn = ut >= pn;
          if (!$e && Qn)
            return `Game No / Map tracker ${ut}/${pn} (not Prime)${la}`;
          return `Game ${$e ? "Yes" : "No"} / Map tracker ${ut}/${pn}${la}`;
        };
        const ce = I
          ? [
              {
                key: "sanctuary",
                label: "Visit Sanctuary",
                ok: I.sanctuary,
                value: Se("sanctuary", "sanctuary", "Sanctuary", I.sanctuary),
              },
              { key: "nested", label: "Nested / Born From Egg", ok: I.nested },
              {
                key: "perfect_diet",
                label: "Perfect Diet",
                ok: I.perfect_diet,
              },
              {
                key: "mass_migration",
                label: "Mass Migration Zone",
                ok: I.mass_migration,
                value: Se(
                  "mass_migration",
                  "mass_migration",
                  "Mass Migration",
                  I.mass_migration,
                ),
              },
              {
                key: "migration_zones",
                label: "Migration Zones",
                ok: I.migration_zones,
                value: Se(
                  "migration_zones",
                  "migration",
                  "Migration",
                  I.migration_zones,
                ),
              },
              {
                key: "patrol_zones",
                label: "Patrol Zones",
                ok: I.patrol_zones,
                value: Se("patrol_zones", "patrol", "Patrol", I.patrol_zones),
              },
              {
                key: "never_infertile",
                label: "Avoid Infertility",
                ok: I.never_infertile,
              },
              {
                key: "no_muscle_spasms",
                label: "Avoid Muscle Spasms",
                ok: I.no_muscle_spasms,
              },
              {
                key: "raised_offspring",
                label: "Raise Offspring",
                ok: I.raised_offspring,
              },
            ]
          : [];
        const qe = ce.length
          ? ce
          : [
              { label: "Elder", ok: v.is_elder },
              { label: "Prime Objectives", ok: B.nests },
              { label: "Growth Window", ok: B.growth },
              { label: "Vitals / Diet", ok: B.primary_stats },
              { label: "Mutation Unlock", ok: B.mutations },
              { label: "Prime Elder", ok: v.is_prime_elder },
            ];
        const oe = ({ label: ge, ok: X, value: Re }) => {
          const $e = document.createElement("div");
          $e.style.cssText = `display:flex;flex-direction:column;gap:.25rem;justify-content:center;min-height:46px;background:var(--bg-card);border:1px solid var(--border);border-radius:6px;padding:.4rem .5rem;font-size:.72rem;color:${X ? "var(--success)" : "var(--text-dim)"}`;
          const Be = document.createElement("span");
          Be.textContent = ge;
          Be.style.cssText = "line-height:1.2";
          const ut = document.createElement("strong");
          ut.textContent = Re || (X ? "Yes" : "No");
          ut.style.cssText = `line-height:1.2;color:${X ? "var(--success)" : "var(--text-dim)"}`;
          $e.append(Be, ut);
          xt.appendChild($e);
        };
        const Et = qe.filter((ge) => ge.ok).length;
        const Ue = ce.length ? 5 : qe.length;
        const we = ce.length ? Et >= Ue : v.is_prime_elder || v.eligible;
        if (we && (v.is_prime_elder || v.eligible)) {
          L(
            v.is_prime_elder ? "Active Prime" : "Active Prime Eligible",
            "success",
          );
        } else if (v.is_elder || v.is_prime_elder) {
          L("Prime Elder", "warn");
        } else {
          L("Not Prime", "dim");
        }
        if (v.is_prime_elder) {
          const ge = we ? "Active Prime" : "Prime Elder";
          Je.style.width = "100%";
          Je.style.background = "var(--success)";
          xt.innerHTML = `<div style="grid-column:1/-1;color:var(--success);font-size:.75rem;background:rgba(79,255,136,.08);border:1px solid rgba(79,255,136,.18);border-radius:6px;padding:.4rem .5rem">${ge} achieved. The cards below are historical game flags; missing flags do not necessarily block Prime once the threshold was met.</div>`;
          for (const $e of qe) oe($e);
          const X =
            p && p.ts
              ? `Live ${Math.max(0, Math.round(Date.now() / 1e3 - p.ts))}s ago`
              : "Live";
          rn.innerHTML = `<div style="display:flex;justify-content:space-between;gap:.5rem;color:var(--text-dim)"><span>Prime threshold met: ${Et}/${qe.length} visible achievements shown, ${Ue} needed</span><span>${X}</span></div>`;
          const Re = document.createElement("div");
          Re.style.cssText =
            "background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);border-radius:6px;padding:.28rem .45rem";
          Re.textContent = `Already ${ge}.`;
          rn.appendChild(Re);
          An.innerHTML = ce.length
            ? '<div style="grid-column:1/-1;color:var(--text-dim);text-transform:uppercase;letter-spacing:.06em">Historic Prime flags from the game</div>'
            : "";
          return;
        }
        const St =
          v.is_prime_elder || v.eligible
            ? 100
            : Math.min(100, Math.round((Et / Ue) * 100));
        Je.style.width = `${St}%`;
        Je.style.background =
          v.is_prime_elder || v.eligible ? "var(--success)" : "var(--warn)";
        xt.innerHTML = "";
        for (const ge of qe) oe(ge);
        const Jt = (ge, X) =>
          ge != null && X != null && X > 0 ? Math.round((ge / X) * 100) : null;
        const Na = p && p.growth != null ? Math.round(p.growth * 100) : null;
        const fi = Jt(p && p.health, p && p.health_max);
        const pr = Jt(p && p.hunger, p && p.hunger_max);
        const gi = Jt(p && p.thirst, p && p.thirst_max);
        const yi = Jt(p && p.blood, p && p.blood_max);
        const Hi =
          p && p.mutations && typeof p.mutations === "object"
            ? p.mutations
            : {};
        const Hr = Object.values(Hi).filter((ge) => ge && ge !== "None").length;
        const $t = [];
        if (v.is_prime_elder) {
          $t.push("Already prime elder.");
        } else if (v.eligible) {
          $t.push(
            "Eligible for Prime Elder now. Use the Prime Elder action in Powers when ready.",
          );
        } else if (ce.length) {
          const ge = ce.filter((Re) => !Re.ok).map((Re) => Re.label);
          const X = Math.max(0, 5 - Et);
          if (X > 0)
            $t.push(
              `Complete ${X} more Prime objective${X === 1 ? "" : "s"} before the growth window closes.`,
            );
          if (I && (!I.migration_zones || !I.patrol_zones)) {
            $t.push(
              H
                ? "Reviewed spline zones are counted separately here; game Prime flags are shown for comparison."
                : "Migration and Patrol are treated as one Prime objective bucket. The game may only expose completion, not partial per-zone progress.",
            );
          }
          if (Na != null)
            $t.push(
              `Current growth: ${Na}%. Prime checks usually matter before adult/elder transition.`,
            );
          if (ge.length)
            $t.push(
              `Still available: ${ge.slice(0, 5).join(", ")}${ge.length > 5 ? ", ..." : ""}.`,
            );
        } else {
          if (!v.is_elder) $t.push("Reach elder state first.");
          if (!B.nests)
            $t.push(
              "Complete enough Prime lifetime objectives. The game only exposes this as one combined objective flag.",
            );
          if (!B.growth)
            $t.push(
              `Stay within or reach the required growth window${Na != null ? ` (currently ${Na}%)` : ""}.`,
            );
          if (!B.primary_stats) {
            const ge = [
              fi != null ? `Health ${fi}%` : null,
              pr != null ? `Hunger ${pr}%` : null,
              gi != null ? `Thirst ${gi}%` : null,
              yi != null ? `Blood ${yi}%` : null,
            ]
              .filter(Boolean)
              .join(", ");
            $t.push(
              `Resolve vitals or diet-related requirements${ge ? ` (${ge})` : ""}.`,
            );
          }
          if (!B.mutations)
            $t.push(`Unlock or equip required mutation state (${Hr} active).`);
        }
        const it =
          p && p.ts
            ? `Live ${Math.max(0, Math.round(Date.now() / 1e3 - p.ts))}s ago`
            : "Live";
        const hi = ce.length
          ? `${Et}/${ce.length} visible achievements complete, ${Ue} needed for Prime Elder${v.eligible ? ", eligible now" : ""}`
          : `${Et}/${qe.length} requirements complete`;
        rn.innerHTML = `<div style="display:flex;justify-content:space-between;gap:.5rem;color:var(--text-dim)"><span>${hi}</span><span>${it}</span></div>`;
        for (const ge of $t) {
          const X = document.createElement("div");
          X.style.cssText =
            "background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.06);border-radius:6px;padding:.28rem .45rem";
          X.textContent = ge;
          rn.appendChild(X);
        }
        An.innerHTML = ce.length
          ? '<div style="grid-column:1/-1;color:var(--success);text-transform:uppercase;letter-spacing:.06em">Reading live per-objective Prime flags from the game</div>'
          : '<div style="grid-column:1/-1;color:var(--text-dim);text-transform:uppercase;letter-spacing:.06em">Per-objective Prime flags unavailable for this pawn</div>';
        if (G) {
          const ge = Number(G.last_migration_check_age);
          const X = Number(G.last_counter_event_age);
          const Re =
            G.last_counter_field === "patrol_zones"
              ? "Patrol"
              : G.last_counter_field === "migration_zones"
                ? "Migration"
                : null;
          const $e = Number(G.last_counter_value);
          const Be =
            Re && Number.isFinite($e) && $e >= 0
              ? `${Re} counter changed to ${$e} (${xe(X)})`
              : `No Prime zone counter has changed (${xe(X)})`;
          const ut =
            X >= 0
              ? "var(--success)"
              : ge >= 0
                ? "var(--warn)"
                : "var(--danger)";
          const pn = document.createElement("div");
          pn.style.cssText = `grid-column:1/-1;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:.4rem .5rem;color:${ut};font-size:.72rem;line-height:1.35`;
          pn.textContent = `Prime zone diagnostics: CheckMigration ${xe(ge)}. ${Be}.`;
          An.appendChild(pn);
        }
        if (H) {
          const ge = H.sanctuary || {};
          const X = H.mass_migration || {};
          const Re = H.migration || {};
          const $e = H.patrol || {};
          const Be = [];
          if (I) {
            if (!!I.sanctuary !== !!ge.complete)
              Be.push(
                `Sanctuary game=${I.sanctuary ? "complete" : "not complete"} reviewed=${ge.complete ? "complete" : "not complete"}`,
              );
            if (!!I.mass_migration !== !!X.complete)
              Be.push(
                `Mass migration game=${I.mass_migration ? "complete" : "not complete"} reviewed=${X.complete ? "complete" : "not complete"}`,
              );
            if (!!I.migration_zones !== !!Re.complete)
              Be.push(
                `Migration game=${I.migration_zones ? "complete" : "not complete"} reviewed=${Re.complete ? "complete" : "not complete"}`,
              );
            if (!!I.patrol_zones !== !!$e.complete)
              Be.push(
                `Patrol game=${I.patrol_zones ? "complete" : "not complete"} reviewed=${$e.complete ? "complete" : "not complete"}`,
              );
          }
          const ut =
            ge.inside && ge.current_zone
              ? `, inside ${ge.current_zone}`
              : ge.inside
                ? ", inside"
                : "";
          const pn =
            X.inside && X.current_zone
              ? `, inside ${X.current_zone}`
              : X.inside
                ? ", inside"
                : "";
          const la =
            Re.inside && Re.current_zone ? `, inside ${Re.current_zone}` : "";
          const Qn =
            $e.inside && $e.current_zone ? `, inside ${$e.current_zone}` : "";
          const vi = document.createElement("div");
          vi.style.cssText = `grid-column:1/-1;background:rgba(255,255,255,.025);border:1px solid rgba(255,255,255,.08);border-radius:6px;padding:.4rem .5rem;color:${Be.length ? "var(--warn)" : "var(--success)"};font-size:.72rem;line-height:1.35`;
          vi.textContent = `Reviewed zone detection only: Sanctuary ${Number(ge.visited_count) || 0}/${Number(ge.required) || 1}${ut}; Mass Migration ${Number(X.visited_count) || 0}/${Number(X.required) || 1}${pn}; Migration ${Number(Re.visited_count) || 0}/${Number(Re.required) || 2}${la}; Patrol ${Number($e.visited_count) || 0}/${Number($e.required) || 4}${Qn}.${Be.length ? ` Game mismatch: ${Be.join("; ")}.` : ""}`;
          An.appendChild(vi);
        }
      },
      Mi = function (p) {
        Ie.innerHTML = "";
        ye.textContent = p && p.dino_class ? formatDinoClass(p.dino_class) : "";
        if (!p) {
          Ie.innerHTML =
            '<div style="color:var(--text-dim);font-size:.8rem;grid-column:1/-1;padding:.5rem 0">Live stats unavailable. Player may not have a pawn yet.</div>';
          ci(null);
          return;
        }
        ci(p);
        const v = p.nutrient_max && p.nutrient_max > 0 ? p.nutrient_max : 1;
        const L = [
          {
            label: "Health",
            cur: p.health,
            max: p.health_max,
            diet: false,
            endpoint: null,
          },
          {
            label: "Hunger",
            cur: p.hunger,
            max: p.hunger_max,
            diet: false,
            endpoint: "hunger",
          },
          {
            label: "Thirst",
            cur: p.thirst,
            max: p.thirst_max,
            diet: false,
            endpoint: "thirst",
          },
          {
            label: "Stamina",
            cur: p.stamina,
            max: p.stamina_max,
            diet: false,
            endpoint: "stamina",
          },
          {
            label: "Blood",
            cur: p.blood,
            max: p.blood_max,
            diet: false,
            endpoint: "blood",
          },
          {
            label: "Growth",
            cur: p.growth != null ? Math.round(p.growth * 100) : null,
            max: 100,
            diet: false,
            endpoint: null,
          },
          { label: "Carbs", cur: p.carbs, max: v, diet: true, endpoint: null },
          {
            label: "Protein",
            cur: p.protein,
            max: v,
            diet: true,
            endpoint: null,
          },
          { label: "Lipids", cur: p.lipid, max: v, diet: true, endpoint: null },
        ];
        const B = p.carbs != null || p.protein != null || p.lipid != null;
        for (const I of L) {
          if (I.diet && !B) continue;
          const M =
            I.cur != null && I.max != null && I.max > 0
              ? Math.max(0, Math.min(100, Math.round((I.cur / I.max) * 100)))
              : null;
          const G =
            M == null
              ? "var(--text-dim)"
              : M > 60
                ? "var(--success)"
                : M > 25
                  ? "var(--warn)"
                  : "var(--danger)";
          const H =
            M != null ? M + "%" : I.cur != null ? Math.round(I.cur) : "-";
          const fe = I.endpoint
            ? async () => {
                await promptStatPercent(e, I.endpoint, I.label);
              }
            : null;
          const xe = yt(M, G, I.label, H, I.diet, fe);
          if (I.diet && I.label === "Carbs") {
            const Se = document.createElement("div");
            Se.style.cssText =
              "grid-column:1/-1;border-top:1px solid rgba(255,255,255,.06);margin:.1rem 0 .3rem";
            if (p.malnutrition) {
              Se.style.borderColor = "rgba(239,68,68,.25)";
              const ce = document.createElement("span");
              ce.style.cssText =
                "font-size:.65rem;color:var(--danger);text-transform:uppercase;letter-spacing:.06em;display:block;margin-bottom:.2rem";
              ce.textContent = "Malnutrition";
              Se.appendChild(ce);
            }
            Ie.appendChild(Se);
          }
          Ie.appendChild(xe);
        }
      },
      li = function (p) {
        const v = (p || "").match(/BP_(\w+)\./);
        return v ? v[1] : "";
      },
      ha = function (p) {
        return p.filter((v) => {
          if (Ri && Gr.has(v)) return false;
          if (dr && Vr.has(v)) return false;
          return true;
        });
      },
      ra = function (p, v) {
        const L = hn[p];
        if (!L) return;
        const B = v || "None";
        if (![...L.options].some((I) => I.value === B)) {
          const I = document.createElement("option");
          I.value = B;
          I.textContent = B;
          L.insertBefore(I, L.options[1] || null);
        }
        L.value = B;
        L.dataset.lastValue = B;
        L.style.borderColor =
          B !== "None" ? "var(--accent,#4f8)" : "var(--border)";
      },
      ba = function () {
        for (const { fields: p, badge: v } of Object.values(jt)) {
          const L = p.filter((B) => hn[B] && hn[B].value !== "None").length;
          v.textContent = `${L} / ${p.length}`;
          v.style.background =
            L > 0 ? "rgba(79,255,136,.15)" : "rgba(255,255,255,.06)";
          v.style.color = L > 0 ? "var(--success)" : "var(--text-dim)";
        }
      },
      Di = function () {
        const p = {};
        for (const v of va) {
          for (const L of v.fields) {
            p[L] = hn[L]?.value || "None";
          }
        }
        return p;
      },
      Qe = function () {
        if (Lt) return;
        _latestMutationSelections.set(String(e || ""), Di());
      },
      ht = function (p) {
        const v = new Set();
        for (const [I, M] of Object.entries(hn)) {
          if (I !== p) {
            const G = M.value;
            if (G && G !== "None" && G !== "__custom__") v.add(G);
          }
        }
        const L = hn[p];
        const B = L.value;
        Array.from(L.options).forEach((I) => {
          if (I.value === "None" || I.value === "__custom__" || I.value === B) {
            I.disabled = false;
            I.style.display = "";
          } else {
            I.disabled = v.has(I.value);
            I.style.display = v.has(I.value) ? "none" : "";
          }
        });
      },
      vn = function () {
        for (const p of Object.keys(hn)) ht(p);
      },
      di = function (p, v, L) {
        const B = L * v,
          I = B * (1 - Math.abs(((p / 60) % 2) - 1)),
          M = L - B;
        let G = 0,
          H = 0,
          fe = 0;
        if (p < 60) {
          G = B;
          H = I;
          fe = 0;
        } else if (p < 120) {
          G = I;
          H = B;
          fe = 0;
        } else if (p < 180) {
          G = 0;
          H = B;
          fe = I;
        } else if (p < 240) {
          G = 0;
          H = I;
          fe = B;
        } else if (p < 300) {
          G = I;
          H = 0;
          fe = B;
        } else {
          G = B;
          H = 0;
          fe = I;
        }
        return { r: G + M, g: H + M, b: fe + M };
      },
      Bn = function (p, v, L) {
        const B = Math.max(p, v, L),
          I = Math.min(p, v, L),
          M = B - I;
        const G = B,
          H = B === 0 ? 0 : M / B;
        let fe = 0;
        if (M !== 0) {
          if (B === p) fe = ((v - L) / M + (v < L ? 6 : 0)) * 60;
          else if (B === v) fe = ((L - p) / M + 2) * 60;
          else fe = ((p - v) / M + 4) * 60;
        }
        return { h: fe, s: H, v: G };
      },
      dt = function (p, v, L) {
        const { r: B, g: I, b: M } = di(p, v, L);
        const G = (H) =>
          Math.round(H * 255)
            .toString(16)
            .padStart(2, "0");
        return "#" + G(B) + G(I) + G(M);
      },
      mr = function () {
        const { r: p, g: v, b: L } = di(Oe.h, Oe.s, Oe.v);
        return { r: p * Ft, g: v * Ft, b: L * Ft, a: 1 };
      },
      cn = function (p) {
        if (oa === "all") {
          Object.values(Vi).forEach((L) => {
            Ke[L] = { ...p };
          });
          return;
        }
        const v = Vi[oa];
        if (v) Ke[v] = { ...p };
      },
      zn = function (p = mr()) {
        clearTimeout(bn);
        bn = setTimeout(async () => {
          try {
            await api("POST", `/player/${e}/skin`, { field: oa, ...p }, n);
            cn(p);
          } catch (v) {
            toast(v.message, "error");
          }
        }, 50);
      },
      Pt = function (p) {
        return Number(p.toFixed(4)).toString();
      },
      Pn = function (p) {
        for (const v of ["r", "g", "b"]) Nt[v].value = Pt(Number(p[v]) || 0);
      },
      Pe = function () {
        const p = {};
        for (const v of ["r", "g", "b"]) {
          const L = Number(Nt[v].value);
          if (!Number.isFinite(L)) return null;
          p[v] = Math.max(-1e9, Math.min(1e9, L));
        }
        return { ...p, a: 1 };
      },
      Ca = function (p) {
        const v = ["r", "g", "b"].map((B) => Math.max(0, Math.min(1, p[B])));
        const L =
          "#" +
          v
            .map((B) =>
              Math.round(B * 255)
                .toString(16)
                .padStart(2, "0"),
            )
            .join("");
        pt.style.background = L;
        Hn.textContent = `${L} · R ${Pt(p.r)} G ${Pt(p.g)} B ${Pt(p.b)}`;
      },
      mi = function () {
        Hn.style.display = "none";
        vt.style.display = "";
        const { r: p, g: v, b: L } = di(Oe.h, Oe.s, Oe.v);
        const B = Ft;
        vt.value =
          "#" +
          [p * B, v * B, L * B]
            .map((I) =>
              Math.round(Math.min(1, I) * 255)
                .toString(16)
                .padStart(2, "0"),
            )
            .join("");
        vt.focus();
        vt.select();
      },
      qn = function () {
        vt.style.display = "none";
        Hn.style.display = "";
      },
      Ka = function () {
        const p = vt.value.trim();
        const v = p.match(/^#?([0-9a-fA-F]{6})$/);
        if (v) {
          const L = parseInt(v[1], 16);
          const B = ((L >> 16) & 255) / 255;
          const I = ((L >> 8) & 255) / 255;
          const M = (L & 255) / 255;
          Oe = Bn(B, I, M);
          Yt();
          zn();
        }
        qn();
      },
      Yt = function () {
        const p = dt(Oe.h, Oe.s, Oe.v);
        ui.style.background = `linear-gradient(to right,#fff,hsl(${Oe.h},100%,50%))`;
        ln.style.left = Oe.s * 100 + "%";
        ln.style.bottom = Oe.v * 100 + "%";
        ln.style.background = p;
        ja.style.left = (Oe.h / 360) * 100 + "%";
        En.style.background = `linear-gradient(to right,#000,${p})`;
        zi.style.left = Ft * 100 + "%";
        const { r: v, g: L, b: B } = di(Oe.h, Oe.s, Oe.v);
        const I = Ft;
        const M =
          "#" +
          [v * I, L * I, B * I]
            .map((G) =>
              Math.round(Math.min(1, G) * 255)
                .toString(16)
                .padStart(2, "0"),
            )
            .join("");
        pt.style.background = M;
        Hn.textContent = `${M}  ☀ ${Math.round(Ft * 100)}%`;
        Pn({ r: v * I, g: L * I, b: B * I });
      },
      Wa = function (p) {
        oa = p;
        Sa.querySelectorAll("button").forEach((v) => {
          v.style.background =
            v.dataset.field === p ? "var(--accent,#4f8)" : "";
          v.style.color = v.dataset.field === p ? "#111" : "";
        });
        if (p !== "all") {
          const v = Vi[p];
          if (v && Ke[v]) {
            const L = Ke[v];
            const B = L.r ?? L.R ?? 1,
              I = L.g ?? L.G ?? 1,
              M = L.b ?? L.B ?? 1;
            const G = Math.max(0, Math.min(1, B));
            const H = Math.max(0, Math.min(1, I));
            const fe = Math.max(0, Math.min(1, M));
            const xe = Math.max(G, H, fe, 0.001);
            Ft = Math.min(1, xe);
            Oe = Bn(G / xe, H / xe, fe / xe);
            Yt();
            const Se = {
              r: Number(B),
              g: Number(I),
              b: Number(M),
              a: Number(L.a ?? L.A ?? 1),
            };
            Pn(Se);
            Ca(Se);
          }
        }
      },
      Xt = function (p, v) {
        p.addEventListener("mousedown", (L) => {
          L.preventDefault();
          v(L);
          const B = (M) => v(M);
          const I = () => {
            document.removeEventListener("mousemove", B);
            document.removeEventListener("mouseup", I);
          };
          document.addEventListener("mousemove", B);
          document.addEventListener("mouseup", I);
        });
      },
      Ta = function () {
        const p = Ke && Ke._patternIndex != null ? Ke._patternIndex : 0;
        Zt.value = String(Math.max(0, Math.min(20, p)));
        const v = Ke && Ke._skinVariation != null ? Ke._skinVariation : "";
        un.value = v === "" ? "" : String(v);
        const L = Ke && Ke._themeIndex != null ? Ke._themeIndex : "";
        ft.value = L === "" ? "" : String(L);
        const B = Ke && Ke._bIsFemale;
        const I = B ? "female" : "male";
        ca.querySelectorAll("button").forEach((M) => {
          const G = M.dataset.gender === I;
          M.style.background = G ? "var(--accent,#4f8)" : "";
          M.style.color = G ? "#111" : "";
        });
      },
      at = function (p, v, L) {
        const B = document.createElement("div");
        B.className = `player-powers-section player-powers-section-${String(p)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")}`;
        B.style.cssText =
          "background:rgba(255,255,255,.025);border:1px solid var(--border);border-radius:10px;padding:.75rem;display:flex;flex-direction:column;gap:.55rem";
        const I = document.createElement("div");
        I.className = "section-title";
        I.style.cssText = "font-size:.72rem;letter-spacing:.08em;margin:0";
        I.textContent = p;
        const M = document.createElement("div");
        M.style.cssText =
          "color:var(--text-dim);font-size:.72rem;line-height:1.35;margin-top:-.25rem";
        M.textContent = v;
        const G = document.createElement("div");
        G.style.cssText = "display:flex;flex-wrap:wrap;gap:.4rem";
        for (const {
          text: H,
          cls: fe,
          endpoint: xe,
          body: Se,
          confirm: ce,
          toast: qe,
          disabled: oe,
          disabledTitle: Et,
        } of L) {
          const Ue = document.createElement("button");
          Ue.className = fe || "btn-action";
          Ue.style.cssText = "font-size:.75rem;padding:.3rem .65rem";
          Ue.textContent = H;
          if (oe) {
            Ue.disabled = true;
            Ue.title = Et || "Pending to be removed";
            Ue.style.opacity = ".55";
            G.appendChild(Ue);
            continue;
          }
          Ue.addEventListener("click", async () => {
            if (ce) {
              const we = await adminPrompt(
                `${H} ${t}`,
                `Type "${ce}" to confirm:`,
              );
              if ((we || "").trim().toLowerCase() !== ce) return;
            }
            Ue.disabled = true;
            Ue.textContent = "…";
            try {
              await api("POST", `/player/${e}/${xe}`, Se || null);
              toast(qe || `${H} applied to ${t}`);
            } catch (we) {
              toast(we.message, "error");
            } finally {
              Ue.disabled = false;
              Ue.textContent = H;
            }
          });
          G.appendChild(Ue);
        }
        B.append(I, M, G);
        Dn.appendChild(B);
      };
    const c = await api("GET", `/players/${e}`).catch((p) => {
      toast(p.message, "error");
      return {};
    });
    const f = canViewRole(effectiveRole(), "admin")
      ? await api("GET", `/player/${e}/device-status`).catch(() => null)
      : null;
    let g = null;
    s.innerHTML = "";
    const _ = ["overview", "mutations", "skin", "powers"];
    const w = {};
    const C = document.createElement("div");
    C.className = "player-detail-tabs";
    C.style.cssText =
      "display:flex;border-bottom:1px solid var(--border);margin-bottom:.65rem;gap:.1rem";
    for (const p of _) {
      const v = document.createElement("div");
      v.className = `player-detail-pane player-detail-pane-${p}`;
      v.style.display = "none";
      w[p] = v;
      s.appendChild(v);
      const L = document.createElement("button");
      L.dataset.tab = p;
      L.textContent = p.charAt(0).toUpperCase() + p.slice(1);
      L.style.cssText =
        "background:none;border:none;border-bottom:2px solid transparent;color:var(--text-dim);padding:.3rem .85rem;cursor:pointer;font-size:.8rem;font-weight:500;letter-spacing:.02em";
      L.addEventListener("click", () => $(p));
      C.appendChild(L);
    }
    s.insertBefore(C, w.overview);
    let k = false;
    let A = false;
    const E = w.overview;
    if (c.ban) {
      const p = document.createElement("div");
      p.className = "player-detail-ban-notice";
      p.style.cssText =
        "display:flex;align-items:center;gap:.6rem;background:rgba(220,38,38,.1);border:1px solid var(--danger);border-radius:6px;padding:.5rem .75rem;margin-bottom:.75rem;color:var(--danger)";
      const v = document.createElement("span");
      v.style.flex = "1";
      v.textContent = `BANNED: ${c.ban.reason}`;
      const L = document.createElement("button");
      L.className = "btn-action";
      L.style.cssText = "font-size:.72rem;padding:.15rem .5rem";
      L.textContent = "Unban";
      L.addEventListener("click", async () => {
        L.disabled = true;
        L.textContent = "…";
        try {
          await api("POST", `/player/${e}/unban`);
          toast(`Unbanned ${e}`);
          showPlayerDetail(e, t);
        } catch (B) {
          toast(B.message, "error");
          L.disabled = false;
          L.textContent = "Unban";
        }
      });
      p.append(v, L);
      E.appendChild(p);
    }
    if (f && f.ok) {
      const p = document.createElement("div");
      p.className = "player-device-panel";
      p.style.cssText =
        "background:rgba(99,102,241,.08);border:1px solid var(--border);border-radius:6px;padding:.55rem .75rem;margin-bottom:.75rem;color:var(--text-dim);font-size:.8rem;line-height:1.45";
      const v = (f.active_device_bans || []).length;
      const L = (f.linked_steam_ids || []).slice(0, 6);
      const B =
        (f.devices || [])
          .map((H) => `${H.fingerprint} (${H.signal_count || 0} signals)`)
          .join(", ") || "none";
      const I = (H) =>
        `<button class="btn-action" data-copy-steam="${escHtml(H)}" style="font-size:.68rem;padding:.08rem .4rem;margin-left:.35rem">Copy</button>`;
      const M = f.current_steam_id || e;
      const G = L.length
        ? L.map((H) => `<span><code>${escHtml(H)}</code>${I(H)}</span>`).join(
            " ",
          )
        : "none";
      p.innerHTML = `
        <div style="color:var(--text);font-weight:600;margin-bottom:.25rem">Device status</div>
        <div>Current Steam ID: <code>${escHtml(M)}</code>${I(M)}</div>
        <div>Known devices: ${f.device_count || 0}${v ? ` · <span style="color:var(--danger)">active device ban</span>` : ""}</div>
        <div>Device fingerprints: ${escHtml(B)}</div>
        <div>Other Steam IDs on this device: ${G}</div>
        ${f.device_count ? "" : '<div style="margin-top:.25rem;color:var(--warning,#f59e0b)">Waiting for this player to open/sign in with the updated app.</div>'}
      `;
      p.addEventListener("click", async (H) => {
        const fe = H.target.closest("[data-copy-steam]");
        if (!fe) return;
        try {
          await copyText(fe.dataset.copySteam);
          toast("Steam ID copied");
        } catch {
          toast("Copy failed", "error");
        }
      });
      E.appendChild(p);
    }
    const R = document.createElement("div");
    R.className = "player-detail-action-groups";
    R.style.cssText =
      "display:flex;gap:.55rem .7rem;flex-wrap:wrap;align-items:flex-start;margin-bottom:.75rem";
    const V = document.createElement("button");
    V.className = "btn-action";
    V.textContent = "Heal";
    V.addEventListener("click", () => promptHeal(e, V));
    const ee = document.createElement("button");
    ee.className = "btn-action";
    ee.textContent = "Fill";
    ee.addEventListener("click", () => playerAction("fill", e, ee));
    const Y = document.createElement("button");
    Y.className = "btn-action";
    Y.textContent = "Set Growth";
    Y.addEventListener("click", () => promptGrow(e));
    const Z = document.createElement("button");
    Z.className = "btn-action";
    Z.textContent = "Blood";
    Z.addEventListener("click", () =>
      promptStatPercent(e, "blood", "Blood", Z),
    );
    const z = document.createElement("button");
    z.className = "btn-action";
    z.textContent = "Hunger";
    z.addEventListener("click", () =>
      promptStatPercent(e, "hunger", "Hunger", z),
    );
    const ne = document.createElement("button");
    ne.className = "btn-action";
    ne.textContent = "Thirst";
    ne.addEventListener("click", () =>
      promptStatPercent(e, "thirst", "Thirst", ne),
    );
    const ue = document.createElement("button");
    ue.className = "btn-action";
    ue.textContent = "Stamina";
    ue.addEventListener("click", () =>
      promptStatPercent(e, "stamina", "Stamina", ue),
    );
    const Me = document.createElement("button");
    Me.className = "btn-action";
    Me.textContent = "Kick";
    Me.addEventListener("click", () => promptKick(e, t));
    let Ce;
    if (c.ban) {
      const p = document.createElement("button");
      p.className = "btn-action";
      p.textContent = "Unban";
      p.addEventListener("click", async () => {
        p.disabled = true;
        p.textContent = "…";
        try {
          await api("POST", `/player/${e}/unban`);
          toast(`Unbanned ${e}`);
          showPlayerDetail(e, t);
        } catch (L) {
          toast(L.message, "error");
          p.disabled = false;
          p.textContent = "Unban";
        }
      });
      const v = document.createElement("button");
      v.className = "btn-action";
      v.textContent = "Device Unban";
      v.addEventListener("click", async () => {
        v.disabled = true;
        v.textContent = "…";
        try {
          const L = await api("POST", `/player/${e}/device-unban`);
          toast(`Device unban cleared ${L.device_unbans || 0} device ban(s)`);
          showPlayerDetail(e, t);
        } catch (L) {
          toast(L.message, "error");
          v.disabled = false;
          v.textContent = "Device Unban";
        }
      });
      Ce = [Me, p, v];
    } else {
      const p = document.createElement("button");
      p.className = "btn-danger";
      p.textContent = "Ban";
      p.addEventListener("click", () => promptBan(e, t));
      const v = document.createElement("button");
      v.className = "btn-danger";
      v.textContent = "Device Ban";
      v.addEventListener("click", () => promptDeviceBan(e, t));
      Ce = [Me, p, v];
    }
    const Ee = document.createElement("button");
    Ee.className = "btn-danger";
    Ee.textContent = "Kill";
    Ee.addEventListener("click", async () => {
      const p = await adminPrompt(`Kill ${t}`, 'Type "kill" to confirm:');
      if ((p || "").trim().toLowerCase() !== "kill") return;
      Ee.disabled = true;
      Ee.textContent = "…";
      try {
        await api("POST", `/player/${e}/kill`);
        toast(`Killed ${t}`);
      } catch (v) {
        toast(v.message, "error");
      } finally {
        Ee.disabled = false;
        Ee.textContent = "Kill";
      }
    });
    const Xe = document.createElement("button");
    Xe.className = "btn-action";
    Xe.textContent = "GoTo";
    Xe.title = "Teleport your dino to this player";
    Xe.addEventListener("click", async () => {
      Xe.disabled = true;
      Xe.textContent = "…";
      try {
        await api("POST", `/player/${e}/goto`);
        toast(`Going to ${t}…`);
      } catch (p) {
        toast(p.message, "error");
      } finally {
        Xe.disabled = false;
        Xe.textContent = "GoTo";
      }
    });
    const Te = document.createElement("button");
    Te.className = "btn-action";
    Te.textContent = "Bring";
    Te.title = "Teleport this player to your dino";
    Te.addEventListener("click", async () => {
      Te.disabled = true;
      Te.textContent = "…";
      try {
        await api("POST", `/player/${e}/bring`);
        toast(`Bringing ${t} to you…`);
      } catch (p) {
        toast(p.message, "error");
      } finally {
        Te.disabled = false;
        Te.textContent = "Bring";
      }
    });
    const tt = document.createElement("button");
    tt.className = "btn-action";
    tt.textContent = "DM";
    tt.title = "Send a direct message to this player";
    tt.addEventListener("click", () => promptDirectMessage(e, t, tt));
    const na = [];
    if (hasServerRole("admin")) {
      const p = document.createElement("button");
      p.className = "btn-action";
      p.textContent = "Evidence";
      p.title = "Build a dispute evidence pack for this player";
      p.addEventListener("click", () => openEvidencePack(e, t, p));
      na.push(p);
    }
    R.append(
      U("Core", [V, ee, Y]),
      U("Vitals", [Z, z, ne, ue]),
      U("Move", [Xe, Te, tt]),
      U("Moderation", [Ee, ...Ce]),
      ...(na.length ? [U("Evidence", na)] : []),
    );
    E.appendChild(R);
    const nn = document.createElement("div");
    nn.className = "player-action-group player-action-group-effects";
    nn.style.cssText =
      "display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;background:rgba(245,158,11,.035);border:1px solid rgba(245,158,11,.14);border-radius:8px;padding:.35rem .45rem;margin-bottom:.75rem";
    const an = document.createElement("span");
    an.textContent = "Effects";
    an.style.cssText =
      "font-size:.62rem;color:var(--text-dim);text-transform:uppercase;letter-spacing:.08em;margin-right:.1rem";
    nn.appendChild(an);
    nn.append(
      st("Stagger", "Knock the dino sideways", "stagger"),
      st("Food", "Trigger the food response", "food"),
      st("Venom", "Apply venom debuff", "venom"),
      st("Hallucinate", "Apply hallucination effect", "hallucinate"),
      st("Vomit", "Force vomit", "vomit"),
      st("Infect L1", "Apply zombie infection level 1", "infect", {
        body: { level: 1 },
        confirm: "infect",
      }),
      st("Infect L2", "Apply zombie infection level 2", "infect", {
        body: { level: 2 },
        confirm: "infect",
      }),
      st("Fracture", "Break the dino's legs", "fracture", {
        body: { part: "legs" },
      }),
      st("Smite", "Apply divine smite effect", "smite"),
    );
    E.appendChild(nn);
    const qt = document.createElement("div");
    qt.className = "player-live-stats-header";
    qt.style.cssText =
      "display:flex;align-items:baseline;justify-content:space-between;margin-bottom:.35rem";
    const ie = document.createElement("div");
    ie.className = "section-title";
    ie.style.margin = "0";
    ie.textContent = "Live Stats";
    const ye = document.createElement("div");
    ye.style.cssText = "font-size:.7rem;color:var(--text-dim)";
    if (g && g.dino_class) ye.textContent = formatDinoClass(g.dino_class);
    qt.append(ie, ye);
    E.appendChild(qt);
    const Ie = document.createElement("div");
    Ie.className = "player-live-stats-grid";
    Ie.dataset.vitalsGrid = "1";
    Ie.style.cssText =
      "display:grid;grid-template-columns:repeat(3,1fr);gap:.4rem;margin-bottom:.75rem";
    E.appendChild(Ie);
    const He = document.createElement("div");
    He.className = "player-prime-panel";
    He.style.cssText =
      "background:rgba(255,255,255,.025);border:1px solid var(--border);border-radius:8px;padding:.6rem;margin-bottom:.75rem;display:flex;flex-direction:column;gap:.45rem";
    const Ze = document.createElement("div");
    Ze.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:.5rem";
    const Ct = document.createElement("div");
    Ct.className = "section-title";
    Ct.style.cssText = "margin:0;font-size:.72rem;letter-spacing:.08em";
    Ct.textContent = "Prime Status";
    const Le = document.createElement("span");
    Le.style.cssText =
      "font-size:.68rem;font-weight:700;border-radius:999px;padding:.12rem .5rem;background:rgba(255,255,255,.06);color:var(--text-dim)";
    Ze.append(Ct, Le);
    const It = document.createElement("div");
    It.style.cssText =
      "height:6px;background:rgba(255,255,255,.08);border-radius:999px;overflow:hidden";
    const Je = document.createElement("div");
    Je.style.cssText =
      "height:100%;width:0%;background:var(--warn);transition:width .25s ease";
    It.appendChild(Je);
    const xt = document.createElement("div");
    xt.className = "player-prime-requirements";
    xt.style.cssText =
      "display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:.35rem";
    const rn = document.createElement("div");
    rn.className = "player-prime-needs";
    rn.style.cssText =
      "display:flex;flex-direction:column;gap:.25rem;color:var(--text-dim);font-size:.72rem;line-height:1.35";
    const An = document.createElement("div");
    An.className = "player-prime-guide";
    An.style.cssText =
      "display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:.25rem;color:var(--text-dim);font-size:.68rem;line-height:1.25";
    He.append(Ze, It, xt, rn, An);
    E.appendChild(He);
    Mi(null);
    let Ne = () => {};
    const ct = async (p = { force: false }) => {
      await guardedRefresh(`player-vitals:${e}`, async () => {
        try {
          const v = p.force ? "?refresh=1" : "";
          g = await api("GET", `/player/${e}/vitals${v}`);
          Mi(g);
          Ne(g);
        } catch {
          Mi(null);
        }
      });
    };
    _detailVitalsSteam = e;
    _detailRefreshVitals = (p) => ct({ force: p === true });
    const Tt = document.createElement("button");
    Tt.className = "btn";
    Tt.style.cssText = "margin:.35rem 0 .55rem";
    Tt.textContent = "Refresh Live Stats";
    Tt.addEventListener("click", async () => {
      Tt.disabled = true;
      const p = Tt.textContent;
      Tt.textContent = "Refreshing…";
      try {
        await ct({ force: true });
      } finally {
        Tt.disabled = false;
        Tt.textContent = p;
      }
    });
    E.appendChild(Tt);
    await ct({ force: true });
    _detailVitalsTimer = setInterval(() => {
      if (
        document
          .getElementById("player-detail-panel")
          ?.classList.contains("hidden")
      ) {
        _stopVitalsPolling();
        return;
      }
      ct({ force: false });
    }, 15e3);
    const Ot = document.createElement("div");
    Ot.className = "section-title";
    Ot.style.marginTop = ".65rem";
    Ot.textContent = "Recent Kills";
    E.appendChild(Ot);
    const me = c.kills || [];
    if (me.length) {
      for (const p of me) {
        const v = document.createElement("div");
        v.className = "event-line";
        const L = document.createElement("span");
        L.className = "ev-ts";
        L.textContent = new Date((p.ts || 0) * 1e3).toLocaleString();
        const B = document.createElement("span");
        const I = normalizeKillRow(p);
        const M = p.killer_steam === e;
        B.className = M ? "ev-kill" : I.natural ? "ev-body" : "ev-exploit";
        B.textContent = M
          ? `Killed ${I.victimLabel} (${I.victimPawn})`
          : I.natural
            ? `Died: ${I.ability}`
            : `Killed by ${I.killerLabel} (${I.killerPawn})`;
        v.append(L, B);
        E.appendChild(v);
      }
    } else {
      const p = document.createElement("div");
      p.style.cssText = "font-size:.8rem;color:var(--text-dim);padding:.3rem 0";
      p.textContent = "No kill history on record.";
      E.appendChild(p);
    }
    const Ut = c.exploits || [];
    const qa = document.createElement("div");
    qa.className = "section-title";
    qa.style.marginTop = ".65rem";
    if (Ut.length) qa.style.color = "var(--danger)";
    qa.textContent = Ut.length
      ? `Exploit Flags (${Ut.length})`
      : "Exploit Flags";
    E.appendChild(qa);
    if (Ut.length) {
      for (const p of Ut) {
        const v = document.createElement("div");
        v.className = "event-line";
        const L = document.createElement("span");
        L.className = "ev-ts";
        L.textContent = new Date((p.ts || 0) * 1e3).toLocaleString();
        const B = document.createElement("span");
        B.className = "ev-exploit";
        B.textContent = p.event_type;
        const I = document.createElement("span");
        I.className = "ev-body";
        I.textContent = (p.data_json || "").slice(0, 80);
        v.append(L, B, I);
        E.appendChild(v);
      }
    } else {
      const p = document.createElement("div");
      p.style.cssText = "font-size:.8rem;color:var(--text-dim);padding:.3rem 0";
      p.textContent = "No exploit flags.";
      E.appendChild(p);
    }
    const Pi =
      g && Array.isArray(g.mutation_catalog) && g.mutation_catalog.length
        ? g.mutation_catalog
        : GAMEPLAY_MUTATION_CATALOG;
    const Vr = new Set([
      "Accelerated Prey Drive",
      "Cannibalistic",
      "Hematophagy",
      "Hemomania",
      "Hypermetabolic Inanition",
      "Augmented Tapetum",
      "Osteophagic",
    ]);
    const Gr = new Set([
      "Barometric Sensitivity",
      "Hypervigilance",
      "Photosynthetic Regeneration",
      "Social Behavior",
      "Truculency",
      "Tactile Endurance",
      "Xerocole Adaptation",
    ]);
    const zr = new Set([
      "Tyrannosaurus",
      "Allosaurus",
      "Carnotaurus",
      "Ceratosaurus",
      "Dilophosaurus",
      "Herrerasaurus",
      "Pteranodon",
      "Suchomimus",
      "Megalosaurus",
      "Giganotosaurus",
      "Deinonychus",
      "Velociraptor",
    ]);
    const lr = new Set([
      "Triceratops",
      "Stegosaurus",
      "Brachiosaurus",
      "Dryosaurus",
      "Pachycephalosaurus",
      "Tenontosaurus",
      "Hypsilophodon",
      "Diabloceratops",
      "Maiasaura",
      "Iguanodon",
      "Camptosaurus",
    ]);
    const aa = li(g && g.dino_class);
    const Ri = zr.has(aa);
    const dr = lr.has(aa);
    const ur = new Set(
      [
        ...(g && Array.isArray(g.disabled_mutations)
          ? g.disabled_mutations
          : []),
        ...((_gameplayRules &&
          _gameplayRules.config &&
          _gameplayRules.config.disabled_mutations) ||
          []),
      ]
        .map((p) =>
          String(p || "")
            .trim()
            .toLowerCase(),
        )
        .filter(Boolean),
    );
    const lt = (p) => p.filter((v) => !ur.has(String(v || "").toLowerCase()));
    const Ua =
      g &&
      Array.isArray(g.available_mutations) &&
      g.available_mutations.length > 0
        ? lt(g.available_mutations)
        : lt(ha(Pi));
    const Nn = ["None", ...Ua];
    const va = [
      {
        label: "Active",
        fields: [
          "MutationSlot1",
          "MutationSlot2",
          "MutationSlot3",
          "MutationSlot4",
        ],
      },
      {
        label: "Parent",
        fields: [
          "ParentMutationSlot1",
          "ParentMutationSlot2",
          "ParentMutationSlot3",
          "ParentMutationSlot4",
        ],
      },
      {
        label: "Elder A",
        fields: [
          "ElderMutationSlot1A",
          "ElderMutationSlot2A",
          "ElderMutationSlot3A",
          "ElderMutationSlot4A",
        ],
      },
      {
        label: "Elder B",
        fields: [
          "ElderMutationSlot1B",
          "ElderMutationSlot2B",
          "ElderMutationSlot3B",
          "ElderMutationSlot4B",
        ],
      },
    ];
    const ia = document.createElement("div");
    ia.style.cssText =
      "display:flex;flex-direction:column;gap:.5rem;padding-top:.25rem";
    const yn = g && g.mutations ? g.mutations : {};
    const Lt = false;
    const nt = document.createElement("div");
    nt.style.cssText =
      "font-size:.78rem;line-height:1.4;color:var(--warning,#f59e0b);background:rgba(245,158,11,.08);border:1px solid rgba(245,158,11,.25);border-radius:8px;padding:.55rem .65rem";
    nt.textContent =
      "Admin mutation writes are enabled. This tab still refreshes from live vitals after changes.";
    ia.appendChild(nt);
    const hn = {};
    const jt = {};
    const At = document.createElement("div");
    At.className = "player-mutation-presets";
    At.style.cssText =
      "background:rgba(255,255,255,.025);border:1px solid var(--border);border-radius:8px;padding:.65rem;display:flex;flex-direction:column;gap:.5rem";
    const Bt = document.createElement("div");
    Bt.className = "player-detail-section-header";
    Bt.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;gap:.5rem";
    const Kt = document.createElement("div");
    Kt.className = "section-title";
    Kt.style.cssText = "margin:0;font-size:.72rem;letter-spacing:.08em";
    Kt.textContent = "MUTATION PRESETS";
    const Mt = document.createElement("div");
    Mt.className = "player-detail-inline-actions";
    Mt.style.cssText = "display:flex;align-items:center;gap:.4rem";
    const on = document.createElement("input");
    on.type = "search";
    on.placeholder = "Search presets";
    on.style.cssText = "width:150px;font-size:.75rem;padding:.25rem .45rem";
    const Wt = document.createElement("button");
    Wt.className = "btn-action";
    Wt.style.cssText = "font-size:.72rem;padding:.2rem .55rem";
    Wt.textContent = "+ Save Current";
    Mt.append(on, Wt);
    Bt.append(Kt, Mt);
    At.appendChild(Bt);
    const sn = document.createElement("div");
    sn.className = "player-preset-list";
    sn.style.cssText =
      "display:flex;flex-direction:column;gap:.3rem;max-height:160px;overflow-y:auto";
    At.appendChild(sn);
    ia.appendChild(At);
    let Ea = null;
    async function $n(p = false) {
      sn.innerHTML = "";
      let v = [];
      try {
        if (p || !Ea) Ea = await api("GET", "/mutation-presets");
        v = Ea;
      } catch (I) {
        const M = document.createElement("div");
        M.style.cssText =
          "font-size:.75rem;color:var(--danger,#f66);padding:.25rem 0";
        M.textContent = I.message || "Could not load mutation presets.";
        sn.appendChild(M);
        return;
      }
      if (!v.length) {
        const I = document.createElement("div");
        I.style.cssText =
          "font-size:.75rem;color:var(--text-dim);padding:.25rem 0";
        I.textContent = "No mutation presets saved yet.";
        sn.appendChild(I);
        return;
      }
      const L = on.value.trim().toLowerCase();
      const B = L
        ? v.filter((I) =>
            String(I.name || "")
              .toLowerCase()
              .includes(L),
          )
        : v;
      if (!B.length) {
        const I = document.createElement("div");
        I.style.cssText =
          "font-size:.75rem;color:var(--text-dim);padding:.25rem 0";
        I.textContent = "No matching presets.";
        sn.appendChild(I);
        return;
      }
      for (const I of B) {
        const M = document.createElement("div");
        M.className = "player-preset-row";
        M.style.cssText =
          "display:flex;align-items:center;gap:.4rem;padding:.3rem .4rem;background:var(--bg-card);border:1px solid var(--border);border-radius:5px";
        const G =
          I.mutations && typeof I.mutations === "object" ? I.mutations : {};
        const H = Object.values(G).filter((oe) => oe && oe !== "None").length;
        const fe = document.createElement("div");
        fe.style.cssText = "flex:1;min-width:0";
        const xe = document.createElement("div");
        xe.style.cssText =
          "font-size:.8rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
        xe.textContent = I.name || "Unnamed preset";
        const Se = document.createElement("div");
        Se.style.cssText = "font-size:.68rem;color:var(--text-dim)";
        Se.textContent = `${H} active mutation${H === 1 ? "" : "s"}`;
        fe.append(xe, Se);
        const ce = document.createElement("button");
        ce.className = "btn-action";
        ce.style.cssText =
          "font-size:.72rem;padding:.18rem .45rem;flex-shrink:0";
        ce.textContent = "Apply";
        ce.disabled = Lt;
        if (Lt) ce.title = "App mutation writes are temporarily disabled";
        ce.addEventListener("click", async () => {
          if (Lt) {
            toast("App mutation writes are temporarily disabled", "error");
            return;
          }
          ce.disabled = true;
          ce.textContent = "…";
          try {
            const oe = await api(
              "POST",
              `/player/${e}/apply-mutation-preset/${I.id}`,
            );
            const Et =
              oe.mutations && typeof oe.mutations === "object"
                ? oe.mutations
                : G;
            for (const [Ue, we] of Object.entries(Et)) ra(Ue, we);
            vn();
            ba();
            Qe();
            toast(`Applied "${I.name}". ${oe.applied || 0} slots written`);
          } catch (oe) {
            toast(oe.message, "error");
          } finally {
            ce.disabled = false;
            ce.textContent = "Apply";
          }
        });
        const qe = document.createElement("button");
        qe.className = "btn-danger";
        qe.style.cssText =
          "font-size:.72rem;padding:.18rem .45rem;flex-shrink:0";
        qe.textContent = "✕";
        qe.title = "Delete preset";
        qe.addEventListener("click", async () => {
          const oe = await adminPrompt(
            `Delete "${I.name}"`,
            'Type "delete" to confirm:',
          );
          if ((oe || "").trim().toLowerCase() !== "delete") return;
          try {
            await api("DELETE", `/mutation-presets/${I.id}`);
            toast(`Deleted "${I.name}"`);
            $n(true);
          } catch (Et) {
            toast(Et.message, "error");
          }
        });
        M.append(fe, ce, qe);
        sn.appendChild(M);
      }
    }
    Wt.addEventListener("click", async () => {
      const p = await adminPrompt("Save Mutation Preset", "Preset name:");
      if (!p || !p.trim()) return;
      Wt.disabled = true;
      try {
        await api("POST", "/mutation-presets", {
          name: p.trim(),
          mutations: Di(),
        });
        toast("Mutation preset saved");
        $n(true);
      } catch (v) {
        toast(v.message, "error");
      } finally {
        Wt.disabled = false;
      }
    });
    on.addEventListener("input", () => $n());
    for (const p of va) {
      const v = p.fields.filter((H) => {
        const fe = typeof yn === "object" && !Array.isArray(yn) ? yn[H] : null;
        return fe && fe !== "None";
      }).length;
      const L = document.createElement("div");
      L.className = "player-mutation-group";
      L.style.cssText =
        "background:var(--surface2,#1a1a2e);border:1px solid var(--border);border-radius:6px;overflow:hidden";
      const B = document.createElement("div");
      B.className = "player-mutation-group-header";
      B.style.cssText =
        "display:flex;align-items:center;justify-content:space-between;padding:.4rem .65rem;border-bottom:1px solid var(--border);background:rgba(255,255,255,.03)";
      const I = document.createElement("span");
      I.style.cssText =
        "font-size:.7rem;font-weight:600;text-transform:uppercase;letter-spacing:.08em;color:var(--text-dim)";
      I.textContent = p.label;
      const M = document.createElement("span");
      M.style.cssText = `font-size:.65rem;padding:.1rem .4rem;border-radius:10px;font-weight:600;${v > 0 ? "background:rgba(79,255,136,.15);color:var(--success)" : "background:rgba(255,255,255,.06);color:var(--text-dim)"}`;
      M.textContent = `${v} / ${p.fields.length}`;
      jt[p.label] = { fields: p.fields, badge: M };
      B.append(I, M);
      L.appendChild(B);
      const G = document.createElement("div");
      G.className = "player-mutation-slot-grid";
      G.style.cssText =
        "display:grid;grid-template-columns:1fr 1fr;gap:.5rem;padding:.5rem .65rem";
      for (const H of p.fields) {
        const fe = H.match(/\d+[AB]?$/)[0];
        const xe = document.createElement("div");
        xe.className = "player-mutation-slot";
        xe.style.cssText = "display:flex;flex-direction:column;gap:.2rem";
        const Se = document.createElement("div");
        Se.style.cssText =
          "font-size:.65rem;color:var(--text-dim);letter-spacing:.04em";
        Se.textContent = `Slot ${fe}`;
        const ce =
          typeof yn === "object" && !Array.isArray(yn)
            ? yn[H] || "None"
            : "None";
        const qe = ce !== "None";
        const oe = document.createElement("select");
        oe.style.cssText = `width:100%;background:var(--surface,#16161e);color:var(--text,#eee);border:1px solid ${qe ? "var(--accent,#4f8)" : "var(--border)"};border-radius:4px;padding:.3rem .5rem;font-size:.8rem;transition:border-color .15s`;
        oe.disabled = Lt;
        if (Lt) oe.title = "Read-only while app mutation writes are disabled";
        Nn.forEach((we) => {
          const St = document.createElement("option");
          St.value = we;
          St.textContent = we;
          if (we === ce) St.selected = true;
          oe.appendChild(St);
        });
        if (ce !== "None" && !Nn.includes(ce)) {
          const we = document.createElement("option");
          we.value = ce;
          we.textContent = ce;
          we.selected = true;
          oe.insertBefore(we, oe.options[1]);
        }
        const Et = document.createElement("option");
        Et.value = "__custom__";
        Et.textContent = "Custom…";
        oe.appendChild(Et);
        hn[H] = oe;
        async function Ue(we) {
          oe.disabled = true;
          try {
            await api("POST", `/player/${e}/mutation`, { field: H, name: we });
            toast(`${H} → ${we === "None" ? "cleared" : we}`);
            oe.style.borderColor =
              we !== "None" ? "var(--accent,#4f8)" : "var(--border)";
            if (!Nn.includes(we) && we !== "__custom__") {
              const Jt = document.createElement("option");
              Jt.value = we;
              Jt.textContent = we;
              Jt.selected = true;
              oe.insertBefore(Jt, oe.options[1]);
            } else {
              oe.value = we;
            }
            vn();
            Qe();
            const St = p.fields.filter(
              (Jt) => hn[Jt] && hn[Jt].value !== "None",
            ).length;
            M.textContent = `${St} / ${p.fields.length}`;
            M.style.background =
              St > 0 ? "rgba(79,255,136,.15)" : "rgba(255,255,255,.06)";
            M.style.color = St > 0 ? "var(--success)" : "var(--text-dim)";
          } catch (St) {
            toast(St.message, "error");
            oe.value = oe.dataset.lastValue || "None";
          } finally {
            oe.disabled = false;
          }
        }
        oe.addEventListener("change", async () => {
          if (Lt) {
            oe.value = oe.dataset.lastValue || "None";
            toast("App mutation writes are temporarily disabled", "error");
            return;
          }
          vn();
          let we = oe.value;
          if (we === "__custom__") {
            const St = await adminPrompt(
              `${H} Custom Mutation`,
              "Enter the exact mutation FName:",
            );
            if (!St) {
              oe.value = oe.dataset.lastValue || "None";
              vn();
              return;
            }
            we = St.trim();
            if (!we) {
              oe.value = oe.dataset.lastValue || "None";
              vn();
              return;
            }
          }
          oe.dataset.lastValue = we;
          await Ue(we);
        });
        oe.dataset.lastValue = ce;
        xe.append(Se, oe);
        G.appendChild(xe);
      }
      L.appendChild(G);
      ia.appendChild(L);
    }
    vn();
    Ne = (p) => {
      const v =
        p &&
        p.mutations &&
        typeof p.mutations === "object" &&
        !Array.isArray(p.mutations)
          ? p.mutations
          : {};
      for (const L of va) {
        for (const B of L.fields) {
          ra(B, v[B] || "None");
        }
      }
      vn();
      ba();
    };
    Ne(g);
    w.mutations.appendChild(ia);
    const Oi = w.skin;
    let bn = null;
    let oa = "body";
    let Ke = {};
    let Oe = { h: 0, s: 1, v: 1 };
    let Ft = 1;
    const Fi = [
      "body",
      "markings",
      "flank",
      "underbelly",
      "detail",
      "eyes",
      "breed",
      "mouth",
      "claws",
      "teeth",
      "all",
    ];
    const Vi = {
      body: "BodyColor",
      markings: "MarkingsColor",
      flank: "FlankColor",
      underbelly: "UnderbellyColor",
      detail: "Detail1Color",
      eyes: "EyesColor",
      breed: "MaleDisplayColor",
      mouth: "MouthColor",
      claws: "ClawsColor",
      teeth: "TeethColor",
    };
    const Sa = document.createElement("div");
    Sa.className = "player-skin-part-row";
    Sa.style.cssText =
      "display:flex;flex-wrap:wrap;gap:.3rem;margin-bottom:.6rem";
    for (const p of Fi) {
      const v = document.createElement("button");
      v.className = "btn-action";
      v.dataset.field = p;
      v.textContent = p.charAt(0).toUpperCase() + p.slice(1);
      v.style.fontSize = ".72rem";
      v.addEventListener("click", () => Wa(p));
      Sa.appendChild(v);
    }
    const Mn = document.createElement("div");
    Mn.className = "player-skin-sv-box";
    Mn.style.cssText =
      "position:relative;width:100%;height:140px;border-radius:4px;overflow:hidden;cursor:crosshair;touch-action:none";
    const ui = document.createElement("div");
    ui.style.cssText =
      "position:absolute;inset:0;background:linear-gradient(to right,#fff,hsl(0,100%,50%))";
    const Gi = document.createElement("div");
    Gi.style.cssText =
      "position:absolute;inset:0;background:linear-gradient(to top,#000,transparent)";
    const ln = document.createElement("div");
    ln.style.cssText =
      "position:absolute;width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 3px rgba(0,0,0,.6);transform:translate(-50%,50%);pointer-events:none;bottom:0;left:100%";
    Mn.append(ui, Gi, ln);
    const dn = document.createElement("div");
    dn.className = "player-skin-hue-bar";
    dn.style.cssText =
      "position:relative;height:14px;border-radius:7px;margin-top:.5rem;cursor:pointer;touch-action:none;background:linear-gradient(to right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)";
    const ja = document.createElement("div");
    ja.style.cssText =
      "position:absolute;width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 3px rgba(0,0,0,.6);top:0;transform:translateX(-50%);pointer-events:none;left:0";
    dn.appendChild(ja);
    const En = document.createElement("div");
    En.className = "player-skin-bright-bar";
    En.style.cssText =
      "position:relative;height:14px;border-radius:7px;margin-top:.5rem;cursor:pointer;touch-action:none;";
    const zi = document.createElement("div");
    zi.style.cssText =
      "position:absolute;width:14px;height:14px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 3px rgba(0,0,0,.6);top:0;transform:translateX(-50%);pointer-events:none;left:100%";
    En.appendChild(zi);
    const wa = document.createElement("div");
    wa.className = "player-skin-preview-row";
    wa.style.cssText =
      "display:flex;align-items:center;gap:.5rem;margin-top:.5rem";
    const pt = document.createElement("div");
    pt.style.cssText =
      "width:36px;height:36px;border-radius:4px;border:1px solid var(--border);flex-shrink:0;cursor:pointer;";
    pt.title = "Click to enter hex";
    const Hn = document.createElement("span");
    Hn.style.cssText =
      "font-size:.8rem;color:var(--text-dim);font-family:monospace;flex:1;cursor:pointer;";
    Hn.title = "Click to enter hex";
    const vt = document.createElement("input");
    vt.type = "text";
    vt.maxLength = 7;
    vt.placeholder = "#rrggbb";
    vt.style.cssText =
      "display:none;width:90px;font-size:.8rem;font-family:monospace;background:var(--bg2,#1e1e1e);color:var(--text,#eee);border:1px solid var(--accent,#4f8);border-radius:4px;padding:2px 6px;outline:none;flex:1";
    const _a = document.createElement("button");
    _a.className = "btn-sm";
    _a.textContent = "Reset Skin";
    wa.append(pt, Hn, vt, _a);
    const ka = document.createElement("div");
    ka.style.cssText =
      "font-size:.7rem;color:var(--text-dim);margin-top:.55rem";
    ka.textContent = "Direct RGB · negative values create glitch effects";
    const _e = document.createElement("div");
    _e.className = "player-skin-rgb-row";
    _e.style.cssText =
      "display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:.5rem;margin-top:.3rem";
    const Nt = {};
    for (const p of ["r", "g", "b"]) {
      const v = document.createElement("label");
      v.style.cssText =
        "display:flex;flex-direction:column;gap:.25rem;font-size:.7rem;color:var(--text-dim);text-transform:uppercase";
      const L = document.createElement("input");
      L.type = "number";
      L.step = "0.01";
      L.value = "1";
      L.style.cssText =
        "width:100%;background:var(--surface2,#1e1e1e);color:var(--text,#eee);border:1px solid var(--border);border-radius:4px;padding:.3rem .5rem;font-size:.8rem";
      v.append(p.toUpperCase(), L);
      Nt[p] = L;
      _e.appendChild(v);
    }
    for (const p of Object.values(Nt)) {
      p.addEventListener("input", () => {
        const v = Pe();
        if (!v) return;
        Ca(v);
        zn(v);
      });
    }
    pt.addEventListener("click", mi);
    Hn.addEventListener("click", mi);
    vt.addEventListener("keydown", (p) => {
      if (p.key === "Enter") Ka();
      if (p.key === "Escape") qn();
    });
    vt.addEventListener("blur", Ka);
    Xt(Mn, (p) => {
      const v = Mn.getBoundingClientRect();
      Oe.s = Math.max(0, Math.min(1, (p.clientX - v.left) / v.width));
      Oe.v = Math.max(0, Math.min(1, 1 - (p.clientY - v.top) / v.height));
      Yt();
      zn();
    });
    Xt(dn, (p) => {
      const v = dn.getBoundingClientRect();
      Oe.h = Math.max(0, Math.min(360, ((p.clientX - v.left) / v.width) * 360));
      Yt();
      zn();
    });
    Xt(En, (p) => {
      const v = En.getBoundingClientRect();
      Ft = Math.max(0.01, Math.min(1, (p.clientX - v.left) / v.width));
      Yt();
      zn();
    });
    _a.addEventListener("click", async () => {
      _a.disabled = true;
      try {
        await api(
          "POST",
          `/player/${e}/skin`,
          { field: "reset", r: 1, g: 1, b: 1 },
          n,
        );
        Ke =
          (await api("GET", `/player/${e}/skin`, void 0, n).catch(
            () => ({}),
          )) || {};
        Oe = { h: 0, s: 0, v: 1 };
        Ft = 1;
        Ta();
        Wa(oa);
        Yt();
        Pn({ r: 1, g: 1, b: 1, a: 1 });
        Ca({ r: 1, g: 1, b: 1, a: 1 });
        toast("Skin reset");
      } catch (p) {
        toast(p.message, "error");
      } finally {
        _a.disabled = false;
      }
    });
    const Sn = document.createElement("div");
    Sn.className = "player-skin-editor-main";
    Sn.append(Sa, Mn, dn, En, wa, ka, _e);
    Oi.appendChild(Sn);
    const sa = document.createElement("div");
    sa.className = "player-skin-meta-grid";
    sa.style.cssText =
      "display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:.5rem;margin-top:.75rem";
    const Ia = document.createElement("div");
    Ia.style.cssText = "display:flex;flex-direction:column;gap:.3rem";
    const xa = document.createElement("div");
    xa.style.cssText =
      "font-size:.72rem;color:var(--text-dim);text-transform:uppercase;letter-spacing:.05em";
    xa.textContent = "Pattern";
    const Zt = document.createElement("select");
    Zt.style.cssText =
      "background:var(--surface2,#1e1e1e);color:var(--text,#eee);border:1px solid var(--border);border-radius:4px;padding:.3rem .5rem;font-size:.8rem";
    for (let p = 0; p <= 20; p++) {
      const v = document.createElement("option");
      v.value = String(p);
      v.textContent =
        p === 0 ? "A (0)" : p === 1 ? "B (1)" : p === 2 ? "C (2)" : String(p);
      Zt.appendChild(v);
    }
    Zt.addEventListener("change", async () => {
      const p = parseInt(Zt.value, 10);
      try {
        await api(
          "POST",
          `/player/${e}/skin`,
          { field: "pattern", value: String(p) },
          n,
        );
        toast(`Pattern set to ${Zt.options[Zt.selectedIndex].text}`);
      } catch (v) {
        toast(v.message, "error");
      }
    });
    Ia.append(xa, Zt);
    const Fe = document.createElement("div");
    Fe.style.cssText = "display:flex;flex-direction:column;gap:.3rem";
    const W = document.createElement("div");
    W.style.cssText =
      "font-size:.72rem;color:var(--text-dim);text-transform:uppercase;letter-spacing:.05em";
    W.textContent = "Variation";
    const un = document.createElement("input");
    un.type = "number";
    un.step = "0.01";
    un.placeholder = "e.g. 0";
    un.style.cssText =
      "background:var(--surface2,#1e1e1e);color:var(--text,#eee);border:1px solid var(--border);border-radius:4px;padding:.3rem .5rem;font-size:.8rem";
    async function Un() {
      const p = String(un.value ?? "").trim();
      if (!p) return;
      const v = Number(p);
      if (!Number.isFinite(v)) {
        toast("Variation must be a number", "error");
        return;
      }
      try {
        await api(
          "POST",
          `/player/${e}/skin`,
          { field: "variation", value: String(v) },
          n,
        );
        toast(`Variation set to ${v}`);
      } catch (L) {
        toast(L.message, "error");
      }
    }
    un.addEventListener("keydown", (p) => {
      if (p.key === "Enter") Un();
    });
    un.addEventListener("blur", Un);
    Fe.append(W, un);
    const Rn = document.createElement("div");
    Rn.style.cssText = "display:flex;flex-direction:column;gap:.3rem";
    const jn = document.createElement("div");
    jn.style.cssText =
      "font-size:.72rem;color:var(--text-dim);text-transform:uppercase;letter-spacing:.05em";
    jn.textContent = "Theme";
    const ft = document.createElement("input");
    ft.type = "number";
    ft.step = "1";
    ft.min = "0";
    ft.placeholder = "e.g. 0";
    ft.style.cssText =
      "background:var(--surface2,#1e1e1e);color:var(--text,#eee);border:1px solid var(--border);border-radius:4px;padding:.3rem .5rem;font-size:.8rem";
    async function wn() {
      const p = String(ft.value ?? "").trim();
      if (!p) return;
      const v = Number(p);
      if (!Number.isFinite(v) || v < 0) {
        toast("Theme must be a non-negative number", "error");
        return;
      }
      try {
        await api(
          "POST",
          `/player/${e}/skin`,
          { field: "theme", value: String(Math.floor(v)) },
          n,
        );
        toast(`Theme set to ${Math.floor(v)}`);
      } catch (L) {
        toast(L.message, "error");
      }
    }
    ft.addEventListener("keydown", (p) => {
      if (p.key === "Enter") wn();
    });
    ft.addEventListener("blur", wn);
    Rn.append(jn, ft);
    const pi = document.createElement("div");
    pi.style.cssText = "display:flex;flex-direction:column;gap:.3rem";
    const Ya = document.createElement("div");
    Ya.style.cssText =
      "font-size:.72rem;color:var(--text-dim);text-transform:uppercase;letter-spacing:.05em";
    Ya.textContent = "Gender";
    const ca = document.createElement("div");
    ca.style.cssText = "display:flex;gap:.3rem";
    for (const p of ["male", "female"]) {
      const v = document.createElement("button");
      v.className = "btn-action";
      v.textContent = p.charAt(0).toUpperCase() + p.slice(1);
      v.dataset.gender = p;
      v.style.flex = "1";
      v.addEventListener("click", async () => {
        v.disabled = true;
        try {
          await api(
            "POST",
            `/player/${e}/skin`,
            { field: "gender", value: p },
            n,
          );
          toast(`Gender set to ${p}`);
          ca.querySelectorAll("button").forEach((L) => {
            const B = L.dataset.gender === p;
            L.style.background = B ? "var(--accent,#4f8)" : "";
            L.style.color = B ? "#111" : "";
          });
        } catch (L) {
          toast(L.message, "error");
        } finally {
          v.disabled = false;
        }
      });
      ca.appendChild(v);
    }
    pi.append(Ya, ca);
    Ta();
    sa.append(Ia, Fe, Rn, pi);
    const Kn = document.createElement("div");
    Kn.className = "player-skin-side-panel";
    Kn.appendChild(sa);
    Oi.appendChild(Kn);
    const Wn = document.createElement("div");
    Wn.className = "player-skin-presets";
    Wn.style.cssText =
      "margin-top:.75rem;border-top:1px solid var(--border);padding-top:.6rem";
    const Xa = document.createElement("div");
    Xa.className = "player-detail-section-header";
    Xa.style.cssText =
      "display:flex;align-items:center;justify-content:space-between;margin-bottom:.5rem";
    const La = document.createElement("div");
    La.className = "section-title";
    La.style.cssText = "margin:0;font-size:.7rem;letter-spacing:.06em";
    La.textContent = "SKIN PRESETS";
    const Yn = document.createElement("div");
    Yn.className = "player-detail-inline-actions";
    Yn.style.cssText = "display:flex;align-items:center;gap:.4rem";
    const Vt = document.createElement("input");
    Vt.type = "search";
    Vt.placeholder = "Search presets";
    Vt.style.cssText = "width:150px;font-size:.75rem;padding:.25rem .45rem";
    const Xn = document.createElement("button");
    Xn.className = "btn-action";
    Xn.style.cssText = "font-size:.72rem;padding:.2rem .55rem";
    Xn.textContent = "+ Save Current";
    let bt = null;
    let Zn = 0;
    let mn = false;
    Xn.addEventListener("click", async () => {
      if (mn) return;
      const p = await adminPrompt("Save Skin Preset", "Preset name:");
      if (!p || !p.trim()) return;
      const v = g && g.dino_class ? formatDinoClass(g.dino_class) : "";
      const L = await adminPrompt(
        "Species lock (leave blank for any species):",
        "Species:",
        v,
      );
      if (L === null) return;
      const B = Object.assign({}, Ke || {}, {
        _patternIndex: parseInt(Zt.value) || 0,
        _skinVariation: Number.isFinite(Number(un.value))
          ? Number(un.value)
          : void 0,
        _themeIndex: Number.isFinite(Number(ft.value))
          ? Math.floor(Number(ft.value))
          : void 0,
        _bIsFemale: (Ke && Ke._bIsFemale) || false,
      });
      mn = true;
      Xn.disabled = true;
      try {
        const I = await api("POST", "/skin-presets", {
          name: p.trim(),
          species: (L || "").trim(),
          skin_data: B,
        });
        const M = (I && I.preset && I.preset.name) || p.trim();
        if (bt && I && I.preset) {
          const G = String(I.preset.id || I.id || "");
          bt = bt.filter((H) => String(H.id || H.preset_id || "") !== G);
          bt.push(I.preset);
        } else {
          bt = null;
        }
        toast(`Preset saved: ${M}`);
        Aa(true);
      } catch (I) {
        toast(I.message || "Website skin save failed", "error");
      } finally {
        window.setTimeout(() => {
          mn = false;
          Xn.disabled = false;
        }, 1500);
      }
    });
    Yn.append(Vt, Xn);
    Xa.append(La, Yn);
    Wn.appendChild(Xa);
    const We = document.createElement("div");
    We.className = "player-preset-list";
    We.style.cssText =
      "display:flex;flex-direction:column;gap:.3rem;max-height:200px;overflow-y:auto";
    Wn.appendChild(We);
    const Jn = g && g.dino_class ? formatDinoClass(g.dino_class) : "";
    async function Aa(p = false) {
      const v = ++Zn;
      let L = [];
      try {
        if (p || !bt) bt = await api("GET", "/skin-presets");
        L = bt;
      } catch (M) {
        if (v !== Zn) return;
        We.innerHTML = "";
        const G = document.createElement("div");
        G.style.cssText = "font-size:.75rem;color:var(--red);padding:.3rem 0";
        G.textContent = M.message || "Website skin catalogue is unavailable.";
        We.appendChild(G);
        return;
      }
      if (v !== Zn) return;
      We.innerHTML = "";
      L = Array.from(
        new Map(
          L.map((M) => [
            String(M.name || "")
              .trim()
              .toLowerCase(),
            M,
          ]),
        ).values(),
      );
      if (!L.length) {
        const M = document.createElement("div");
        M.style.cssText =
          "font-size:.75rem;color:var(--text-dim);padding:.3rem 0";
        M.textContent = "No presets saved yet.";
        We.appendChild(M);
        return;
      }
      const B = Vt.value.trim().toLowerCase();
      const I = B
        ? L.filter((M) =>
            String(M.name || "")
              .toLowerCase()
              .includes(B),
          )
        : L;
      if (!I.length) {
        const M = document.createElement("div");
        M.style.cssText =
          "font-size:.75rem;color:var(--text-dim);padding:.3rem 0";
        M.textContent = "No matching presets.";
        We.appendChild(M);
        return;
      }
      for (const M of I) {
        const G = document.createElement("div");
        G.className = "player-preset-row";
        G.style.cssText =
          "display:flex;align-items:center;gap:.4rem;padding:.25rem .4rem;background:var(--bg-card);border:1px solid var(--border);border-radius:5px";
        const H = document.createElement("div");
        H.style.cssText = "flex:1;min-width:0";
        const fe = document.createElement("div");
        fe.style.cssText =
          "font-size:.8rem;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
        fe.textContent = M.name;
        const xe = document.createElement("div");
        xe.style.cssText = "font-size:.68rem;color:var(--text-dim)";
        xe.textContent = M.species ? `🦕 ${M.species}` : "Any species";
        H.append(fe, xe);
        const Se = document.createElement("button");
        Se.className = "btn-action";
        Se.style.cssText =
          "font-size:.72rem;padding:.18rem .45rem;flex-shrink:0";
        Se.textContent = "Apply";
        if (M.species && Jn && M.species.toLowerCase() !== Jn.toLowerCase()) {
          Se.title = `Preset is for ${M.species}, player is ${Jn}`;
          Se.style.opacity = "0.5";
        }
        Se.addEventListener("click", async () => {
          Se.disabled = true;
          Se.textContent = "…";
          try {
            const qe = await api(
              "POST",
              `/player/${e}/apply-preset/${M.id}`,
              void 0,
              n,
            );
            toast(`Applied "${M.name}". ${qe.applied} fields written`);
            const oe = await api("GET", `/player/${e}/skin`, void 0, n);
            Ke = oe || {};
            Ta();
            Wa(oa);
            Yt();
          } catch (qe) {
            toast(qe.message, "error");
          } finally {
            Se.disabled = false;
            Se.textContent = "Apply";
          }
        });
        const ce = document.createElement("button");
        ce.className = "btn-danger";
        ce.style.cssText =
          "font-size:.72rem;padding:.18rem .45rem;flex-shrink:0";
        ce.textContent = "✕";
        ce.title = "Delete preset";
        ce.addEventListener("click", async () => {
          const qe = await adminPrompt(
            `Delete "${M.name}"`,
            'Type "delete" to confirm:',
          );
          if ((qe || "").trim().toLowerCase() !== "delete") return;
          try {
            await api("DELETE", `/skin-presets/${M.id}`);
            toast(`Deleted "${M.name}"`);
            Aa(true);
          } catch (oe) {
            toast(oe.message, "error");
          }
        });
        G.append(H, Se, ce);
        We.appendChild(G);
      }
    }
    Vt.addEventListener("input", Aa);
    Kn.appendChild(Wn);
    const Dn = w.powers;
    Dn.classList.add("player-powers-grid");
    Dn.style.cssText =
      "display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:.75rem;padding:.35rem 0";
    at("CONTROL", "Movement and moderation tools for live intervention.", [
      { text: "God Mode", endpoint: "god", toastMsg: "God mode toggled" },
      { text: "Freeze", endpoint: "freeze", toastMsg: `${t} frozen` },
      { text: "Unfreeze", endpoint: "unfreeze", toastMsg: `${t} unfrozen` },
    ]);
    at(
      "STATUS EFFECTS",
      "Apply disruptive effects for testing or moderation.",
      [
        { text: "Stagger", endpoint: "stagger" },
        { text: "Food", endpoint: "food" },
        { text: "Venom", cls: "btn-danger", endpoint: "venom" },
        { text: "Vomit", endpoint: "vomit" },
        { text: "Hallucinate", endpoint: "hallucinate" },
        {
          text: "Infect L1",
          cls: "btn-danger",
          endpoint: "infect",
          body: { level: 1 },
          confirm: "infect",
        },
        {
          text: "Infect L2",
          cls: "btn-danger",
          endpoint: "infect",
          body: { level: 2 },
          confirm: "infect",
        },
      ],
    );
    at("INJURIES", "Target specific fracture states.", [
      {
        text: "Body",
        cls: "btn-danger",
        endpoint: "fracture",
        body: { part: "body" },
      },
      {
        text: "Head",
        cls: "btn-danger",
        endpoint: "fracture",
        body: { part: "head" },
      },
      {
        text: "Legs",
        cls: "btn-danger",
        endpoint: "fracture",
        body: { part: "legs" },
      },
    ]);
    at("VISIBILITY", "Control player name visibility for tests or events.", [
      { text: "Hide Name", endpoint: "namehide" },
      { text: "Show Name", endpoint: "nameshow" },
    ]);
    at("PROGRESSION", "Force one-off progression states.", [
      {
        text: "Prime Elder",
        endpoint: "prime",
        disabled: true,
        disabledTitle: "Pending to be removed",
      },
      {
        text: "Check Prime Zones",
        endpoint: "primecheck",
        toastMsg: `Prime zone check queued for ${t}`,
      },
      {
        text: "Smite",
        cls: "btn-danger",
        endpoint: "smite",
        confirm: "smite",
        toastMsg: `Smited ${t}`,
      },
    ]);
    if (canViewRole(effectiveRole(), "admin"))
      (() => {
        const p = document.createElement("div");
        p.className = "player-powers-section player-powers-section-morph";
        p.style.cssText =
          "background:rgba(255,255,255,.025);border:1px solid var(--border);border-radius:10px;padding:.75rem;display:flex;flex-direction:column;gap:.55rem";
        const v = document.createElement("div");
        v.className = "section-title";
        v.style.cssText = "font-size:.72rem;letter-spacing:.08em;margin:0";
        v.textContent = "MORPH";
        const L = document.createElement("div");
        L.style.cssText =
          "color:var(--text-dim);font-size:.72rem;line-height:1.35;margin-top:-.25rem";
        L.textContent =
          "Playable dinosaurs replace the current character as a throwaway. Wildlife remain temporary morphs and can be reset.";
        const B = document.createElement("div");
        B.style.cssText =
          "display:flex;flex-wrap:wrap;gap:.4rem;align-items:center";
        const I = document.createElement("select");
        I.style.cssText =
          "background:var(--bg-card);border:1px solid var(--border);color:var(--text);border-radius:6px;padding:.28rem .45rem;font-size:.8rem";
        for (const { value: H, label: fe } of MORPH_CREATURES) {
          const xe = document.createElement("option");
          xe.value = H;
          xe.textContent = fe;
          I.appendChild(xe);
        }
        const M = document.createElement("button");
        M.className = "btn-action";
        M.style.cssText = "font-size:.75rem;padding:.3rem .65rem";
        M.textContent = "Apply";
        M.addEventListener("click", async () => {
          const H = I.options[I.selectedIndex].textContent;
          M.disabled = true;
          try {
            await api("POST", `/player/${e}/morph`, { creature: I.value });
            toast(`${t} morph requested: ${H}`);
          } catch (fe) {
            toast(fe.message, "error");
          } finally {
            M.disabled = false;
          }
        });
        const G = document.createElement("button");
        G.className = "btn-warning";
        G.style.cssText = "font-size:.75rem;padding:.3rem .65rem";
        G.textContent = "Reset";
        G.addEventListener("click", async () => {
          G.disabled = true;
          try {
            await api("POST", `/player/${e}/morph`, { creature: "reset" });
            toast(`${t} morph reset`);
          } catch (H) {
            toast(H.message, "error");
          } finally {
            G.disabled = false;
          }
        });
        B.append(I, M, G);
        p.append(v, L, B);
        Dn.appendChild(p);
      })();
    (() => {
      const p = document.createElement("div");
      p.className = "player-powers-section player-powers-section-buffs";
      p.style.cssText =
        "background:rgba(255,255,255,.025);border:1px solid var(--border);border-radius:10px;padding:.75rem;display:flex;flex-direction:column;gap:.55rem";
      const v = document.createElement("div");
      v.className = "section-title";
      v.style.cssText = "font-size:.72rem;letter-spacing:.08em;margin:0";
      v.textContent = "BUFFS";
      const L = document.createElement("div");
      L.style.cssText =
        "color:var(--text-dim);font-size:.72rem;line-height:1.35;margin-top:-.25rem";
      L.textContent = "Apply attack or defence multipliers with quick presets.";
      const B = document.createElement("div");
      B.style.cssText =
        "display:flex;flex-wrap:wrap;gap:.35rem;align-items:center";
      const I = document.createElement("input");
      I.type = "number";
      I.min = "0.1";
      I.max = "100";
      I.step = "0.1";
      I.value = "2";
      I.style.cssText =
        "width:4.5rem;background:var(--bg-card);border:1px solid var(--border);color:var(--text);border-radius:6px;padding:.28rem .45rem;font-size:.8rem";
      for (const M of [2, 5, 10]) {
        const G = document.createElement("button");
        G.className = "btn-action";
        G.style.cssText = "font-size:.75rem;padding:.3rem .55rem";
        G.textContent = `${M}×`;
        G.addEventListener("click", () => {
          I.value = String(M);
        });
        B.appendChild(G);
      }
      for (const { label: M, kind: G } of [
        { label: "Attack", kind: "atk" },
        { label: "Defence", kind: "def" },
      ]) {
        const H = document.createElement("button");
        H.className = "btn-action";
        H.style.cssText = "font-size:.75rem;padding:.3rem .65rem";
        H.textContent = M;
        H.addEventListener("click", async () => {
          const fe = Math.max(0.1, Math.min(100, parseFloat(I.value) || 2));
          H.disabled = true;
          try {
            await api("POST", `/player/${e}/buff`, { kind: G, amount: fe });
            toast(`${M} ${fe}× applied to ${t}`);
          } catch (xe) {
            toast(xe.message, "error");
          } finally {
            H.disabled = false;
          }
        });
        B.appendChild(H);
      }
      B.appendChild(I);
      p.append(v, L, B);
      Dn.appendChild(p);
    })();
    $("overview");
  } catch (c) {
    s.innerHTML = "";
    const f = document.createElement("div");
    f.className = "error-msg";
    f.textContent = c.message;
    s.appendChild(f);
  }
}
function closeDetail() {
  if (_detailVitalsSteam)
    _latestMutationSelections.delete(String(_detailVitalsSteam));
  _stopVitalsPolling();
  document.getElementById("player-detail-panel").classList.add("hidden");
}
async function promptGrow(e) {
  if (!requireServerRole("admin")) return;
  e = requireSteamId(e);
  if (!e) return;
  const t = await adminPrompt(
    "Set Growth",
    "Growth % (0 = hatchling, 100 = adult):",
    "100",
  );
  if (t === null) return;
  const n = parseFloat(t.trim());
  if (isNaN(n) || n < 0 || n > 100) {
    toast("Enter a value between 0 and 100", "error");
    return;
  }
  const a = Math.round(n) / 100;
  try {
    await api("POST", `/player/${e}/grow`, { value: String(a) });
    toast("Growth set");
  } catch (r) {
    toast(r.message, "error");
  }
}
async function promptBan(e, t) {
  if (!requireServerRole("admin")) return;
  e = requireSteamId(e);
  if (!e) return;
  const n = await adminPrompt(
    "Ban Player",
    `Reason for banning ${t}:`,
    "Banned by admin",
  );
  if (n === null) return;
  try {
    const a = await api("POST", `/player/${e}/ban`, { reason: n });
    toast(`Banned ${t}${a.evidence_id ? " with evidence saved" : ""}`);
    refreshPlayers();
    closeDetail();
  } catch (a) {
    toast(a.message, "error");
  }
}
async function promptDeviceBan(e, t) {
  if (!requireServerRole("admin")) return;
  e = requireSteamId(e);
  if (!e) return;
  const n = await adminPrompt(
    "Device Ban Player",
    `Reason for device banning ${t}:`,
    "Banned device match",
  );
  if (n === null) return;
  try {
    const a = await api("POST", `/player/${e}/device-ban`, { reason: n });
    toast(
      `Device banned ${t} (${a.device_bans || 0} device match)${a.evidence_id ? " with evidence saved" : ""}`,
    );
    refreshPlayers();
    closeDetail();
  } catch (a) {
    toast(a.message, "error");
  }
}
function normalizeEventRows(e) {
  if (Array.isArray(e)) return e;
  if (e && typeof e === "object") {
    for (const t of ["rows", "events", "items", "results", "data"]) {
      if (Array.isArray(e[t])) return e[t];
    }
  }
  return [];
}
function prependKillRow(e) {
  const t = document.getElementById("kills-tbody");
  if (!t) return;
  const n = normalizeKillRow({
    ...(e.data || {}),
    ts: e.ts,
    victim_steam: (e.data || {}).target_steam || e.steam,
    victim_name: (e.data || {}).target_name,
  });
  const a = document.createElement("tr");
  appendKillTextCell(a, new Date((e.ts || 0) * 1e3).toLocaleString());
  appendKillTextCell(a, n.killerLabel);
  appendKillTextCell(a, n.killerPawn);
  appendKillVictimCell(a, n);
  appendKillTextCell(a, n.victimPawn);
  appendKillTextCell(a, n.ability);
  t.prepend(a);
  while (t.children.length > 50) t.lastChild.remove();
}
async function refreshKills() {
  const e = document.getElementById("kills-refresh-btn");
  if (e) {
    e.disabled = true;
    e.textContent = "↻ …";
  }
  try {
    const t = await api("GET", "/kills/recent?limit=50");
    const n = document.getElementById("kills-tbody");
    n.innerHTML = "";
    for (const a of t) {
      const r = normalizeKillRow(a);
      const s = document.createElement("tr");
      appendKillTextCell(s, new Date((a.ts || 0) * 1e3).toLocaleString());
      appendKillTextCell(s, r.killerLabel);
      appendKillTextCell(s, r.killerPawn);
      appendKillVictimCell(s, r);
      appendKillTextCell(s, r.victimPawn);
      appendKillTextCell(s, r.ability);
      n.appendChild(s);
    }
  } catch (t) {
    toast(t.message, "error");
  } finally {
    if (e) {
      e.disabled = false;
      e.textContent = "↻ Refresh";
    }
  }
}
function appendBanRegistryCell(e, t, n = "") {
  const a = document.createElement("td");
  if (n) a.className = n;
  a.textContent = t;
  e.appendChild(a);
  return a;
}
function formatBanRegistryDate(e, t = "Until removed") {
  if (!e) return t;
  const n = new Date(String(e).replace(" ", "T") + "Z");
  return Number.isNaN(n.getTime()) ? String(e) : n.toLocaleString();
}
async function fullUnbanFromRegistry(e, t) {
  if (!requireServerRole("admin")) return;
  const n = requireSteamId(e.steam);
  if (!n) return;
  const a = await adminPrompt(
    "Full Unban",
    `Enter ${n} to clear this player's central, local and device bans across all servers.`,
    "",
  );
  if (a === null) return;
  if (a.trim() !== n) {
    toast("SteamID confirmation did not match", "error");
    return;
  }
  t.disabled = true;
  try {
    const r = await api("POST", `/player/${n}/full-unban`);
    const s = Number(r.player_unbans || 0);
    const c = Number(r.device_unbans || 0);
    toast(`Full unban complete: ${s} player ban(s), ${c} device ban(s)`);
    await refreshBans();
  } catch (r) {
    toast(r.message, "error");
  } finally {
    t.disabled = false;
  }
}
function renderBans(e) {
  const t = document.getElementById("bans-tbody");
  const n = document.getElementById("bans-count");
  const a = Array.isArray(e?.items) ? e.items : [];
  const r = Number(e?.total || 0);
  const s = a.filter((k) => k.player_ban).length;
  const c = a.filter((k) => k.device_ban).length;
  const f = a.reduce(
    (k, A) =>
      k + (Array.isArray(A.linked_steam_ids) ? A.linked_steam_ids.length : 0),
    0,
  );
  if (n) n.textContent = String(r);
  const g = document.getElementById("bans-result-count");
  if (g) g.textContent = `${r} active ban${r === 1 ? "" : "s"}`;
  const _ = document.getElementById("bans-player-count");
  if (_) _.textContent = String(s);
  const w = document.getElementById("bans-device-count");
  if (w) w.textContent = String(c);
  const C = document.getElementById("bans-linked-count");
  if (C) C.textContent = String(f);
  t.innerHTML = "";
  if (!a.length) {
    const k = document.createElement("tr");
    const A = appendBanRegistryCell(k, "No matching active bans.");
    A.colSpan = 6;
    A.className = "empty-msg";
    t.appendChild(k);
    return;
  }
  for (const k of a) {
    const A = document.createElement("tr");
    const $ = document.createElement("td");
    const E = document.createElement("div");
    E.className = "ban-registry-player";
    const R = document.createElement("strong");
    R.textContent = k.name || k.steam;
    const U = document.createElement("span");
    U.textContent = k.steam;
    E.append(R, U);
    if (Array.isArray(k.linked_steam_ids) && k.linked_steam_ids.length) {
      const z = document.createElement("span");
      z.textContent = `${k.linked_steam_ids.length} linked account${k.linked_steam_ids.length === 1 ? "" : "s"}`;
      E.appendChild(z);
    }
    $.appendChild(E);
    A.appendChild($);
    const V = document.createElement("td");
    const ee = document.createElement("div");
    ee.className = "ban-registry-layers";
    if (k.player_ban) {
      const z = document.createElement("span");
      z.className = "ban-registry-layer";
      z.textContent = "PLAYER";
      ee.appendChild(z);
    }
    if (k.device_ban) {
      const z = document.createElement("span");
      z.className = "ban-registry-layer";
      z.textContent = `DEVICE ×${Number(k.device_count || 0)}`;
      ee.appendChild(z);
    }
    V.appendChild(ee);
    A.appendChild(V);
    appendBanRegistryCell(A, k.reason || "Banned", "ban-registry-reason");
    appendBanRegistryCell(A, formatBanRegistryDate(k.banned_at, "-"));
    appendBanRegistryCell(A, formatBanRegistryDate(k.expires_at));
    const Y = document.createElement("td");
    const Z = document.createElement("button");
    Z.className = "btn-danger";
    Z.textContent = "Full Unban";
    Z.addEventListener("click", () => fullUnbanFromRegistry(k, Z));
    Y.appendChild(Z);
    A.appendChild(Y);
    t.appendChild(A);
  }
}
async function refreshBans() {
  if (!hasServerRole("admin")) return;
  const e = document.getElementById("bans-refresh-btn");
  if (e) {
    e.disabled = true;
    e.textContent = "↻ …";
  }
  try {
    const t = document.getElementById("bans-search-input")?.value?.trim() || "";
    const n = await api(
      "GET",
      `/bans?limit=250&search=${encodeURIComponent(t)}`,
    );
    renderBans(n);
  } catch (t) {
    toast(t.message, "error");
  } finally {
    if (e) {
      e.disabled = false;
      e.textContent = "↻ Refresh";
    }
  }
}
let _bansSearchTimer = null;
function queueBansSearch() {
  clearTimeout(_bansSearchTimer);
  _bansSearchTimer = setTimeout(refreshBans, 300);
}
const ACTION_LABELS = {
  api_kill: "Killed",
  api_heal: "Healed",
  api_kick: "Kicked",
  api_ban: "Banned",
  api_unban: "Unbanned",
  api_device_ban: "Device Banned",
  api_device_unban: "Device Unbanned",
  api_full_unban: "Fully Unbanned",
  api_stagger: "Staggered",
  api_food: "Food Triggered",
  api_venom: "Venomed",
  api_hallucinate: "Hallucinated",
  api_vomit: "Vomited",
  api_infect: "Infected",
  api_fracture: "Fractured",
  api_smite: "Smited",
  api_god: "God Mode",
  api_freeze: "Frozen",
  api_unfreeze: "Unfrozen",
  api_goto: "Teleported To",
  api_bring: "Brought",
  api_grow: "Set Growth",
  api_nutrition: "Set Nutrition",
  api_namehide: "Hid Name",
  api_nameshow: "Showed Name",
  api_announce: "Announced",
  api_dm: "Direct Messaged",
  api_tod: "Set Time",
  api_weather: "Set Weather",
  api_clearsky: "Cleared Sky",
  api_clearcorpses: "Cleared Corpses",
  api_clearcorpsesaround: "Cleared Corpses Around",
  api_stuck_resolve: "Resolved Stuck",
  api_add_admin: "Added Admin",
  api_remove_admin: "Removed Admin",
  api_gen_token: "Generated Token",
  api_revoke_token: "Revoked Token",
  zone_teleport: "Zone TP",
  sanc_teleport: "Sanctuary TP",
  zone_migration: "Zone Migration Toggle",
  rcon_command: "RCON Command",
  api_preset_apply: "Applied Skin Preset",
  api_mutation: "Set Mutation",
  api_mutation_preset_create: "Saved Mutation Preset",
  api_mutation_preset_delete: "Deleted Mutation Preset",
  api_mutation_preset_apply: "Applied Mutation Preset",
  points_payout: "Points Payout",
};
function renderPointsPayouts(e) {
  const t = document.getElementById("points-payout-list");
  if (!t) return;
  const n = document.getElementById("points-payout-count");
  if (n) n.textContent = `${e.length} payout${e.length === 1 ? "" : "s"}`;
  t.innerHTML = "";
  if (!e.length) {
    t.innerHTML =
      '<div class="empty-msg">No points payout events logged yet.</div>';
    return;
  }
  for (const a of e) {
    const r = document.createElement("div");
    r.className = "event-card ev-admin";
    const s = document.createElement("div");
    s.className = "event-card-top";
    const c = document.createElement("div");
    const f = document.createElement("div");
    f.className = "event-card-title";
    f.textContent = "Points payout";
    const g = document.createElement("div");
    g.className = "event-card-actor";
    g.textContent = `${Number(a.players_awarded) || 0}/${Number(a.players_seen) || 0} players awarded`;
    c.append(f, g);
    const _ = document.createElement("div");
    _.className = "event-card-time";
    _.textContent = new Date((a.ts || 0) * 1e3).toLocaleString();
    s.append(c, _);
    const w = document.createElement("div");
    w.className = "event-card-body";
    w.textContent = `${Number(a.points_awarded) || 0} total points paid out.`;
    const C = document.createElement("div");
    C.className = "event-card-chips";
    const k = Array.isArray(a.details?.players) ? a.details.players : [];
    for (const A of k.slice(0, 12)) {
      const $ = document.createElement("span");
      $.className = "event-chip";
      $.textContent = `${A.steam}: ${A.dino || "Unknown"} +${Number(A.points) || 0}`;
      C.appendChild($);
    }
    r.append(s, w);
    if (C.children.length) r.appendChild(C);
    t.appendChild(r);
  }
}
async function refreshPointsPayouts() {
  const e = document.getElementById("adminlog-refresh-btn");
  if (e) {
    e.disabled = true;
    e.textContent = "↻ …";
  }
  try {
    const t = await api("GET", "/points/payouts?limit=100");
    renderPointsPayouts(normalizeEventRows(t));
  } catch (t) {
    toast(t.message, "error");
  } finally {
    if (e) {
      e.disabled = false;
      e.textContent = "↻ Refresh";
    }
  }
}
async function clearCorpses(e) {
  if (!requireServerRole("admin")) return;
  const t = e ? e.textContent : "Clear World";
  const n = e ? e.innerHTML : "";
  if (e) {
    e.disabled = true;
    e.setAttribute("aria-busy", "true");
    if (!e.querySelector("span")) e.textContent = "...";
  }
  try {
    await api("POST", "/server/clearcorpses");
    toast("World corpse cleanup triggered");
  } catch (a) {
    toast(a.message, "error");
  } finally {
    if (e) {
      e.disabled = false;
      e.removeAttribute("aria-busy");
      if (n) e.innerHTML = n;
      else e.textContent = t;
    }
  }
}
async function clearCorpsesAround(e) {
  if (!requireServerRole("admin")) return;
  const t = e ? e.textContent : "Clear Around";
  const n = e ? e.innerHTML : "";
  if (e) {
    e.disabled = true;
    e.setAttribute("aria-busy", "true");
    if (!e.querySelector("span")) e.textContent = "...";
  }
  try {
    await api("POST", "/server/clearcorpsesaround");
    toast("Nearby corpse cleanup triggered");
  } catch (a) {
    toast(a.message, "error");
  } finally {
    if (e) {
      e.disabled = false;
      e.removeAttribute("aria-busy");
      if (n) e.innerHTML = n;
      else e.textContent = t;
    }
  }
}
async function sendAnnouncement() {
  if (!requireServerRole("trial_admin")) return;
  const e =
    typeof arguments[0] === "string"
      ? arguments[0]
      : document.getElementById("announce-text")?.value;
  const t = e?.trim();
  if (!t) return false;
  try {
    await api("POST", "/server/announce", { message: t });
    if (document.getElementById("announce-text"))
      document.getElementById("announce-text").value = "";
    if (document.getElementById("announce-modal-input"))
      document.getElementById("announce-modal-input").value = "";
    toast("Announcement sent");
    return true;
  } catch (n) {
    toast(n.message, "error");
    return false;
  }
}
function handleDashboardAnnounce() {
  openAnnouncementModal();
}
function renderAnnouncementModalList() {
  const e = document.getElementById("announce-modal-list");
  if (!e) return;
  if (!_announcements.length) {
    e.innerHTML =
      '<div class="announce-modal-empty">No saved presets yet. You can still write a custom announcement below.</div>';
    return;
  }
  e.innerHTML = _announcements
    .map(
      (t) => `
    <button type="button" class="announce-modal-preset${t.id === _selectedAnnouncementId ? " selected" : ""}" data-id="${t.id}">
      <strong>${escHtml(t.title || "Preset")}</strong>
      <span>${escHtml(t.message || "")}</span>
    </button>
  `,
    )
    .join("");
  e.querySelectorAll(".announce-modal-preset").forEach((t) => {
    t.addEventListener("click", () => {
      const n = _announcements.find((s) => s.id === parseInt(t.dataset.id, 10));
      if (!n) return;
      _selectedAnnouncementId = n.id;
      const a = document.getElementById("announce-text");
      const r = document.getElementById("announce-modal-input");
      if (a) a.value = n.message || "";
      if (r) {
        r.value = n.message || "";
        r.focus();
        r.setSelectionRange(r.value.length, r.value.length);
      }
      renderAnnouncements();
      renderAnnouncementModalList();
    });
  });
}
function openAnnouncementModal() {
  if (!hasServerRole("trial_admin")) return;
  const e = document.getElementById("announce-modal");
  const t = document.getElementById("announce-modal-input");
  if (!e || !t) return;
  t.value = document.getElementById("announce-text")?.value || "";
  renderAnnouncementModalList();
  e.classList.remove("hidden");
  window.setTimeout(() => t.focus(), 40);
}
function closeAnnouncementModal() {
  document.getElementById("announce-modal")?.classList.add("hidden");
}
async function submitAnnouncementModal() {
  const e = document.getElementById("announce-modal-send-btn");
  const t = document.getElementById("announce-modal-input");
  if (!t) return;
  const n = e?.textContent || "Send Announcement";
  if (e) {
    e.disabled = true;
    e.textContent = "Sending...";
  }
  const a = await sendAnnouncement(t.value);
  if (e) {
    e.disabled = false;
    e.textContent = n;
  }
  if (a) closeAnnouncementModal();
}
function focusPlayersForAction(e = "player") {
  if (!hasServerRole("trial_admin")) return;
  switchTab("players");
  window.setTimeout(() => {
    const t = document.getElementById("players-search-input");
    if (!t) return;
    t.placeholder = `Search ${e} by name or Steam ID`;
    t.focus();
    t.select();
  }, 80);
}
async function handleDashboardSaveWorld(e) {
  if (!requireServerRole("admin")) return;
  e?.setAttribute("aria-busy", "true");
  try {
    toast("Save World is not currently wired to an app action", "error");
  } finally {
    e?.removeAttribute("aria-busy");
  }
}
async function handleCommandSearchSubmit() {
  const e = document.getElementById("command-search-input");
  const t = e?.value?.trim() || "";
  if (!t) return;
  if (!hasServerRole("trial_admin")) return;
  if (!_onlinePlayersCache.length) {
    try {
      _onlinePlayersCache = normalizePlayersResponse(
        await api("GET", "/players/online"),
      );
    } catch (n) {
      toast("Player list unavailable", "error");
      return;
    }
  }
  switchTab("players");
  window.setTimeout(() => {
    const n = document.getElementById("players-search-input");
    if (n) {
      n.value = t;
      renderPlayers(_onlinePlayersCache);
      n.focus();
    }
    const a = t.toLowerCase();
    const r = _onlinePlayersCache.filter(
      (s) =>
        String(s.steam || "")
          .toLowerCase()
          .includes(a) ||
        String(s.name || "")
          .toLowerCase()
          .includes(a),
    );
    if (r.length === 1) showPlayerDetail(r[0].steam, r[0].name || r[0].steam);
  }, 120);
}
async function launchAirdrop() {
  if (!requireServerRole("admin")) return;
  const e = document.getElementById("airdrop-count");
  const t = document.getElementById("airdrop-radius");
  const n = document.getElementById("airdrop-per-player");
  const a = document.getElementById("airdrop-launch-status");
  const r = document.getElementById("airdrop-launch-btn");
  const s = e ? parseInt(e.value, 10) || 10 : 10;
  const c = t ? (parseInt(t.value, 10) ?? 250) : 250;
  const f = n ? n.checked : false;
  r.disabled = true;
  r.textContent = "Dropping...";
  a?.classList.remove("hidden", "airdrop-status-ok", "airdrop-status-err");
  try {
    const g = await api("POST", "/airdrop", {
      count: s,
      radius: c,
      per_player: f,
    });
    a.textContent = f
      ? `Per-player drop launched — ${s} corpse(s) near each player.`
      : `Body drop launched. ${s} corpse(s) at ${c}m radius`;
    a.classList.add("airdrop-status-ok");
    a.classList.remove("hidden");
    await loadAirdrops();
  } catch (g) {
    a.textContent = `✗ ${g.message}`;
    a.classList.add("airdrop-status-err");
    a.classList.remove("hidden");
  } finally {
    r.disabled = false;
    r.textContent = "Drop Corpses";
  }
}
function updateAirdropSummary() {
  const e =
    parseInt(document.getElementById("airdrop-count")?.value || "10", 10) || 10;
  const t =
    parseInt(document.getElementById("airdrop-radius")?.value || "250", 10) ||
    0;
  const n = !!document.getElementById("airdrop-per-player")?.checked;
  const a = currentServer();
  const r = a?.name || a?.description || "";
  const s = document.getElementById("airdrop-summary-count");
  const c = document.getElementById("airdrop-summary-radius");
  const f = document.getElementById("airdrop-summary-mode");
  const g = document.getElementById("airdrop-summary-server");
  if (s) s.textContent = String(e);
  if (c) c.textContent = `${t} m`;
  if (f) f.textContent = n ? "Per Player" : "Map-wide";
  if (g) g.textContent = r || "Current server";
}
const AI_CLASSES = [
  { id: "Deer", label: "Deer" },
  { id: "Boar", label: "Boar" },
  { id: "Chicken", label: "Chicken" },
  { id: "Rabbit", label: "Rabbit" },
  { id: "Compsognathus", label: "Compsognathus" },
  { id: "Psittacosaurus", label: "Psittacosaurus" },
  { id: "Gallimimus", label: "Gallimimus" },
  { id: "Dryosaurus", label: "Dryosaurus" },
  { id: "Deinosuchus", label: "Deinosuchus" },
  { id: "Pterodactylus", label: "Pterodactylus" },
  { id: "SeaTurtle", label: "Sea Turtle" },
  { id: "Fish", label: "Fish" },
  { id: "Crab", label: "Crab" },
  { id: "Frog", label: "Frog" },
  { id: "BullFrog", label: "Bull Frog" },
];
function _buildAIClassGrid(e) {
  const t = document.getElementById("ai-classes-grid");
  if (!t) return;
  const n = new Set((e || []).map((a) => String(a).toLowerCase()));
  t.innerHTML = "";
  for (const a of AI_CLASSES) {
    const r = n.has(a.id.toLowerCase());
    const s = document.createElement("label");
    s.className = "ai-class-tile";
    s.classList.toggle("is-disabled", r);
    const c = document.createElement("input");
    c.type = "checkbox";
    c.id = `ai-class-${a.id}`;
    c.checked = r;
    c.addEventListener("change", () => {
      s.classList.toggle("is-disabled", c.checked);
      updateAIClassesSummary();
    });
    const f = document.createElement("span");
    f.className = "ai-class-marker";
    const g = document.createElement("span");
    g.textContent = a.label;
    const _ = document.createElement("small");
    _.textContent = "Disabled";
    s.append(c, f, g, _);
    t.appendChild(s);
  }
  updateAIClassesSummary();
}
function updateAIClassesSummary() {
  const e = AI_CLASSES.filter(
    (n) => document.getElementById(`ai-class-${n.id}`)?.checked,
  ).length;
  const t = document.getElementById("ai-classes-disabled-count");
  if (t) t.textContent = `${e} disabled`;
}
function updateAISummary(e = {}) {
  const t = !!e.enabled;
  const n = document.getElementById("ai-summary-status");
  const a = document.getElementById("ai-summary-status-note");
  const r = document.getElementById("ai-spawning-status");
  if (n) {
    n.textContent = t ? "Enabled" : "Disabled";
    n.classList.toggle("is-enabled", t);
    n.classList.toggle("is-disabled", !t);
  }
  if (a) a.textContent = t ? "Spawning active" : "Spawning inactive";
  if (r) {
    r.textContent = t ? "Enabled" : "Disabled";
    r.classList.toggle("is-enabled", t);
    r.classList.toggle("is-disabled", !t);
  }
  const s = e.ai_max_count ?? document.getElementById("ai-cap-input")?.value;
  const c = e.density ?? document.getElementById("ai-density-input")?.value;
  const f = document.getElementById("ai-summary-cap");
  const g = document.getElementById("ai-summary-density");
  if (f && s !== void 0 && s !== "") f.textContent = String(s);
  if (g && c !== void 0 && c !== "") g.textContent = String(c);
}
function updateAILiveSummary(e) {
  const t = e == null || e === "" ? "--" : String(e);
  const n = document.getElementById("ai-live-count");
  const a = document.getElementById("ai-summary-live");
  if (n) n.textContent = t;
  if (a) a.textContent = t;
}
async function loadAIStatus() {
  try {
    const e = await api("GET", "/ai-control");
    const t = document.getElementById("ai-toggle-btn");
    if (t) {
      t.textContent = e.enabled ? "Disable AI" : "Enable AI";
      t.dataset.aiEnabled = e.enabled ? "true" : "false";
      t.className = e.enabled ? "btn-primary" : "btn-danger";
    }
    const n = document.getElementById("ai-density-input");
    if (n) n.value = e.density ?? 0.001;
    const a = document.getElementById("ai-cap-input");
    if (a) a.value = e.ai_max_count ?? 100;
    updateAISummary(e);
    _buildAIClassGrid(e.disabled_classes ?? []);
    try {
      const r = await api("GET", "/server-status");
      if (r && r.ai_count != null) updateAILiveSummary(r.ai_count);
    } catch {}
  } catch (e) {
    toast(`AI status load failed: ${e.message}`, "error");
  }
}
async function applyAICap() {
  if (!requireServerRole("admin")) return;
  const e = document.getElementById("ai-cap-input");
  const t = document.getElementById("ai-cap-status");
  const n = document.getElementById("ai-cap-btn");
  const a = parseInt(e?.value ?? "100", 10);
  if (isNaN(a) || a < 0) {
    toast("Enter a valid cap (0 to disable)", "error");
    return;
  }
  n.disabled = true;
  try {
    await api("POST", "/ai-control", { ai_max_count: a });
    t.textContent = a === 0 ? "Cap disabled" : `Cap set to ${a}`;
    updateAISummary({ ai_max_count: a });
  } catch (r) {
    t.textContent = `✗ ${r.message}`;
  } finally {
    n.disabled = false;
  }
}
async function toggleAI() {
  if (!requireServerRole("admin")) return;
  const e = document.getElementById("ai-toggle-btn");
  const t = document.getElementById("ai-toggle-status");
  e.disabled = true;
  try {
    const n = e?.dataset?.aiEnabled === "true";
    const a = !n;
    const r = await api("POST", "/ai-control", { enabled: a });
    const s = r.results?.toggle_ai ?? "";
    const c = r.state?.enabled ?? s.toLowerCase().includes("now on");
    e.textContent = c ? "Disable AI" : "Enable AI";
    e.dataset.aiEnabled = c ? "true" : "false";
    e.className = c ? "btn-primary" : "btn-danger";
    updateAISummary({ enabled: c });
    t.textContent = s;
  } catch (n) {
    t.textContent = `✗ ${n.message}`;
  } finally {
    e.disabled = false;
  }
}
async function applyAIDensity() {
  if (!requireServerRole("admin")) return;
  const e = document.getElementById("ai-density-input");
  const t = document.getElementById("ai-density-status");
  const n = document.getElementById("ai-density-btn");
  const a = parseFloat(e?.value ?? "0.001");
  n.disabled = true;
  try {
    const r = await api("POST", "/ai-control", { density: a });
    t.textContent = r.results?.density ?? `Density set to ${a}`;
    updateAISummary({ density: a });
  } catch (r) {
    t.textContent = `✗ ${r.message}`;
  } finally {
    n.disabled = false;
  }
}
async function applyAIClasses() {
  if (!requireServerRole("admin")) return;
  const e = document.getElementById("ai-classes-status");
  const t = document.getElementById("ai-classes-btn");
  const n = AI_CLASSES.filter(
    (a) => document.getElementById(`ai-class-${a.id}`)?.checked,
  ).map((a) => a.id);
  t.disabled = true;
  try {
    const a = await api("POST", "/ai-control", { disabled_classes: n });
    e.textContent = n.length
      ? `Disabled: ${n.join(", ")}`
      : "All classes enabled";
    updateAIClassesSummary();
  } catch (a) {
    e.textContent = `✗ ${a.message}`;
  } finally {
    t.disabled = false;
  }
}
async function loadAirdrops() {
  try {
    const e = normalizeEventRows(await api("GET", "/airdrops"));
    const t = document.getElementById("airdrops-tbody");
    const n = document.getElementById("airdrops-empty");
    const a = document.getElementById("airdrops-history-count");
    if (!t) return;
    t.innerHTML = "";
    if (a) a.textContent = `${e.length} drop${e.length === 1 ? "" : "s"}`;
    if (!e.length) {
      n?.classList.remove("hidden");
      return;
    }
    n?.classList.add("hidden");
    for (const r of e) {
      const s = document.createElement("tr");
      const c = new Date(r.ts * 1e3).toLocaleString();
      const f = r.triggered_by || "-";
      s.innerHTML = `<td>${c}</td><td>${r.count ?? r.label ?? "-"}</td><td>${r.radius ?? "-"}</td><td>${f}</td>`;
      t.appendChild(s);
    }
  } catch (e) {
    console.warn("loadAirdrops:", e);
  }
}
let _adminsRows = [];
let _adminsLoaded = false;
function normalizeAdminsResponse(e) {
  if (Array.isArray(e)) return e;
  if (e && typeof e === "object") {
    if (e.error || e.detail) {
      throw new Error(e.error || e.detail || "Admin list unavailable");
    }
    for (const t of ["admins", "items", "rows", "data", "results"]) {
      if (Array.isArray(e[t])) return e[t];
    }
  }
  throw new Error("Admin response did not include a staff list");
}
function setAdminsSummary(e, t = true) {
  const n = t ? e : [];
  const a = n.reduce((s, c) => {
    const f = ROLE_ALIASES[c.role] || c.role || "unknown";
    s[f] = (s[f] || 0) + 1;
    return s;
  }, {});
  const r = (s, c) => {
    const f = document.getElementById(s);
    if (f) f.textContent = t ? String(c) : "--";
  };
  r("admins-summary-total", n.length);
  r("admins-summary-owner", a.owner || 0);
  r("admins-summary-lead-admin", a.lead_admin || 0);
  r("admins-summary-admin", a.admin || 0);
  r("admins-summary-trial-admin", a.trial_admin || 0);
}
function renderAdminsLoading() {
  const e = document.getElementById("admins-tbody");
  const t = document.getElementById("admins-error");
  if (t) t.classList.add("hidden");
  setAdminsSummary([], false);
  if (!e) return;
  e.innerHTML =
    '<tr><td class="empty-msg" colspan="4">Loading staff...</td></tr>';
}
function renderAdminsError(e) {
  const t = document.getElementById("admins-tbody");
  const n = document.getElementById("admins-error");
  setAdminsSummary([], false);
  if (t) t.innerHTML = "";
  if (n) {
    n.classList.remove("hidden");
    const a = n.querySelector("span");
    if (a) a.textContent = e || "Administrative accounts could not be loaded.";
  }
}
function adminMatchesSearch(e, t) {
  const n = String(t || "")
    .trim()
    .toLowerCase();
  if (!n) return true;
  const a = ROLE_ALIASES[e.role] || e.role;
  return [e.steam, e.name, roleLabel(a), a].some((r) =>
    String(r || "")
      .toLowerCase()
      .includes(n),
  );
}
function renderAdminsTable() {
  const e = document.getElementById("admins-tbody");
  const t = document.getElementById("admins-error");
  if (t) t.classList.add("hidden");
  if (!e) return;
  e.innerHTML = "";
  const n = document.getElementById("admins-search-input")?.value || "";
  const a = _adminsRows.filter((c) => adminMatchesSearch(c, n));
  setAdminsSummary(_adminsRows, _adminsLoaded);
  const r = effectiveRole();
  const s = canViewRole(r, "owner");
  if (!a.length) {
    const c = document.createElement("tr");
    const f = document.createElement("td");
    f.colSpan = 4;
    f.className = "empty-msg";
    f.textContent = _adminsRows.length
      ? "No staff members match that search."
      : "No staff members. No administrative accounts have been configured.";
    c.appendChild(f);
    e.appendChild(c);
    return;
  }
  for (const c of a) {
    const f = document.createElement("tr");
    f.dataset.steam = c.steam;
    const g = document.createElement("td");
    const _ = document.createElement("code");
    _.textContent = c.steam;
    g.appendChild(_);
    const w = document.createElement("td");
    w.className = "admin-name-cell";
    w.textContent = c.name;
    const C = document.createElement("td");
    C.className = "admin-role-cell";
    const k = ROLE_ALIASES[c.role] || c.role;
    const A = document.createElement("span");
    A.className = `badge badge-${k}`;
    A.textContent = roleLabel(k);
    C.appendChild(A);
    const $ = document.createElement("td");
    $.className = "admin-actions-cell";
    const E = c.steam === (_identity && _identity.steam);
    const R = c.permanent;
    const U = k === "owner";
    if (!E && !R && !(U && !s)) {
      const V = document.createElement("button");
      V.className = "btn-action";
      V.textContent = "Edit";
      V.addEventListener("click", () => openInlineEdit(f, c, s));
      $.appendChild(V);
    }
    if (!E && !R && !(U && !s)) {
      const V = document.createElement("button");
      V.className = "btn-danger";
      V.textContent = "Remove";
      V.addEventListener("click", () => removeAdmin(c.steam));
      $.appendChild(V);
    }
    f.append(g, w, C, $);
    e.appendChild(f);
  }
}
async function refreshAdmins() {
  const e = document.getElementById("admins-refresh-btn");
  if (e) {
    e.disabled = true;
    e.textContent = "↻ …";
  }
  renderAdminsLoading();
  try {
    const t = await api("GET", "/admins");
    _adminsRows = normalizeAdminsResponse(t);
    _adminsLoaded = true;
    renderAdminsTable();
  } catch (t) {
    console.warn("refreshAdmins:", t);
    _adminsLoaded = false;
    renderAdminsError(t.message);
    toast("Staff list unavailable", "error");
  } finally {
    if (e) {
      e.disabled = false;
      e.textContent = "↻ Refresh";
    }
  }
}
function openInlineEdit(e, t, n) {
  const a = e.querySelector(".admin-role-cell");
  const r = e.lastElementChild;
  const s = document.createElement("select");
  s.className = "compact-input";
  [
    { value: "trial_admin", label: "Trial Admin" },
    { value: "admin", label: "Admin" },
    { value: "lead_admin", label: "Lead Admin" },
    ...(n ? [{ value: "owner", label: "Owner" }] : []),
  ].forEach((g) => {
    const _ = document.createElement("option");
    _.value = g.value;
    _.textContent = g.label;
    if (g.value === (ROLE_ALIASES[t.role] || t.role)) _.selected = true;
    s.appendChild(_);
  });
  a.innerHTML = "";
  a.appendChild(s);
  r.innerHTML = "";
  r.style.cssText = "display:flex;gap:.4rem;align-items:center";
  const c = document.createElement("button");
  c.className = "btn-primary";
  c.textContent = "Save";
  c.addEventListener("click", async () => {
    try {
      await api("PATCH", `/admins/${t.steam}`, { role: s.value, name: t.name });
      toast(`Role updated to ${roleLabel(s.value)}`);
      refreshAdmins();
    } catch (g) {
      toast(g.message, "error");
    }
  });
  const f = document.createElement("button");
  f.className = "btn-sm";
  f.textContent = "Cancel";
  f.addEventListener("click", () => refreshAdmins());
  r.append(c, f);
}
async function addAdmin() {
  const e = document.getElementById("new-admin-steam").value.trim();
  const t = document.getElementById("new-admin-name").value.trim() || "?";
  const n = document.getElementById("new-admin-role").value;
  if (!e.match(/^\d{17}$/)) {
    toast("Steam ID must be 17 digits", "error");
    return;
  }
  try {
    await api("POST", `/admins/${e}`, { role: n, name: t });
    toast(`Added ${e} as ${n}`);
    document.getElementById("new-admin-steam").value = "";
    document.getElementById("new-admin-name").value = "";
    refreshAdmins();
  } catch (a) {
    toast(a.message, "error");
  }
}
async function removeAdmin(e) {
  e = requireSteamId(e);
  if (!e) return;
  const t = await adminPrompt(
    "Remove Admin",
    `Type "confirm" to remove ${e} and revoke their token:`,
    "",
  );
  if (t !== "confirm") {
    toast("Cancelled", "error");
    return;
  }
  try {
    await api("DELETE", `/admins/${e}`);
    toast(`Removed ${e}`);
    refreshAdmins();
  } catch (n) {
    toast(n.message, "error");
  }
}
let _announcements = [];
let _selectedAnnouncementId = null;
async function loadAnnouncements() {
  try {
    _announcements = await api("GET", "/announcements");
    renderAnnouncements();
  } catch (e) {
    console.warn("Failed to load announcements:", e.message);
  }
}
function selectAnnouncement(e) {
  const t = _announcements.find((a) => a.id === e);
  if (!t) return;
  _selectedAnnouncementId = e;
  const n = document.getElementById("announce-text");
  if (n) {
    n.value = t.message;
    n.focus();
    n.setSelectionRange(n.value.length, n.value.length);
  }
  renderAnnouncements();
}
async function deleteAnnouncement(e) {
  try {
    await api("DELETE", `/announcements/${e}`);
    _announcements = _announcements.filter((t) => t.id !== e);
    if (_selectedAnnouncementId === e) _selectedAnnouncementId = null;
    renderAnnouncements();
    toast("Preset removed");
  } catch (t) {
    toast(t.message, "error");
  }
}
function renderAnnouncements() {
  const e = document.getElementById("announce-dashboard-list");
  renderAnnouncementModalList();
  if (!e) return;
  if (_announcements.length === 0) {
    e.innerHTML =
      '<div class="announce-empty">No saved presets. Add one in Environment.</div>';
    return;
  }
  e.innerHTML = _announcements
    .map(
      (t) => `
    <div class="announce-row${t.id === _selectedAnnouncementId ? " selected" : ""}" data-id="${t.id}" role="button" tabindex="0">
      <span class="announce-title">${escHtml(t.title)}</span>
      <span class="announce-msg">${escHtml(t.message)}</span>
      <button class="btn-sm btn-danger announce-del-btn" data-id="${t.id}" title="Delete preset">&#10005;</button>
    </div>
  `,
    )
    .join("");
  e.querySelectorAll(".announce-row").forEach((t) => {
    const n = parseInt(t.dataset.id, 10);
    t.addEventListener("click", () => selectAnnouncement(n));
    t.addEventListener("keydown", (a) => {
      if (a.key === "Enter" || a.key === " ") {
        a.preventDefault();
        selectAnnouncement(n);
      }
    });
  });
  e.querySelectorAll(".announce-del-btn").forEach((t) => {
    t.addEventListener("click", (n) => {
      n.stopPropagation();
      deleteAnnouncement(parseInt(t.dataset.id, 10));
    });
  });
}
async function saveAnnouncement() {
  const e = document.getElementById("announce-title-input")?.value?.trim();
  const t = document.getElementById("announce-msg-input")?.value?.trim();
  if (!e || !t) {
    toast("Title and message required", "error");
    return;
  }
  try {
    const n = await api("POST", "/announcements", { title: e, message: t });
    _announcements.push({ id: n.id, title: e, message: t });
    _announcements.sort((a, r) => a.title.localeCompare(r.title));
    renderAnnouncements();
    document.getElementById("announce-title-input").value = "";
    document.getElementById("announce-msg-input").value = "";
    toast("Announcement saved");
  } catch (n) {
    toast(n.message, "error");
  }
}
function escHtml(e) {
  return String(e || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
async function copyText(e) {
  const t = String(e || "").trim();
  if (!t) return false;
  if (window.electronAPI?.copyText) {
    return await window.electronAPI.copyText(t);
  }
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(t);
    return true;
  }
  const n = document.createElement("textarea");
  n.value = t;
  n.style.position = "fixed";
  n.style.opacity = "0";
  document.body.appendChild(n);
  n.select();
  const a = document.execCommand("copy");
  n.remove();
  return a;
}
function storageNumber(e) {
  const t = Number(e || 0);
  return Number.isFinite(t) ? t.toLocaleString() : "0";
}
function storagePct(e) {
  const t = Number(e);
  if (!Number.isFinite(t)) return "-";
  return `${Math.max(0, Math.min(100, Math.round(t * 100)))}%`;
}
const _storageJobPollTimers = new Map();
function storageGender(e) {
  const t = String(e || "")
    .trim()
    .toLowerCase();
  if (["true", "female", "f", "1"].includes(t)) return "Female";
  if (["false", "male", "m", "0"].includes(t)) return "Male";
  return "-";
}
function storageStatus(e) {
  if (!e || !e.filled) return "Empty";
  return e.is_loaded ? "Active" : "Stored";
}
function storageActiveServerLabel(e) {
  if (!e?.is_loaded) return "";
  const t = String(e.loaded_server_name || "").trim();
  if (t) return t;
  const n = String(e.loaded_server_id || "").trim();
  if (!n) return "Unknown server";
  const a = [
    ...(_storageServers || []),
    { id: "server-1", name: "Bosch Island Server 1" },
    { id: "server-2", name: "Bosch Island Server 2" },
    { id: "server-3", name: "Bosch Island Server 3" },
  ].find((r) => String(r.id || "") === n);
  return a?.name || n;
}
function storageActiveServerSuffix(e) {
  const t = storageActiveServerLabel(e);
  return t ? `Active on ${t}` : "";
}
function storageActiveServerHtml(e) {
  const t = storageActiveServerLabel(e);
  if (!t) return "";
  return `<div class="storage-slot-active-server"><span>Active on</span><strong>${escHtml(t)}</strong></div>`;
}
function storageBadgeClass(e) {
  if (!e || !e.filled) return "storage-badge-empty";
  return e.is_loaded ? "storage-badge-active" : "storage-badge-stored";
}
function storageSlotNumberLabel(e) {
  const t = Number(e || 0);
  return Number.isFinite(t) && t > 0 ? `#${String(t).padStart(2, "0")}` : "#--";
}
function setStorageText(e, t) {
  const n = document.getElementById(e);
  if (n) n.textContent = t;
}
function handleStorageGridClick(e) {
  if (!e.target?.closest?.("#storage-slots-grid")) return;
  const t = e.target?.closest?.("[data-storage-view]");
  if (t) {
    e.preventDefault();
    e.stopPropagation();
    showStorageDetail(t.dataset.storageView);
    return;
  }
  const n = e.target?.closest?.("[data-storage-load]");
  if (!n) return;
  e.preventDefault();
  e.stopPropagation();
  loadStoredDino(parseInt(n.dataset.storageLoad, 10));
}
function bindStorageUi() {
  if (_storageUiBound) return;
  _storageUiBound = true;
  document
    .getElementById("storage-refresh-btn")
    ?.addEventListener("click", () => loadStorage());
  document
    .getElementById("storage-buy-slot-btn")
    ?.addEventListener("click", buyStorageSlot);
  document
    .getElementById("storage-admin-store-btn")
    ?.addEventListener("click", storeCurrentDinoForTarget);
  document.addEventListener("click", handleStorageGridClick, true);
}
async function loadStorageServers({ silent: e = false } = {}) {
  try {
    const t = await api("GET", "/storage/admin/servers");
    _storageServers = Array.isArray(t?.servers) ? t.servers : [];
    renderStorageServerSelect();
  } catch (t) {
    if (!e) toast(t.message || "Failed to load storage servers", "error");
    renderStorageServerSelect();
  }
}
function renderStorageServerSelect() {
  const e = document.getElementById("storage-admin-server-select");
  if (!e) return;
  const t = _storageServers.length
    ? _storageServers
    : [{ id: "server-3", name: "Bosch Island Server 3" }];
  const n = e.value || "server-3";
  e.innerHTML = t
    .map((a) => {
      const r = String(a.id || "");
      const s = String(a.name || r || "Storage Server");
      return `<option value="${escHtml(r)}">${escHtml(s)}</option>`;
    })
    .join("");
  e.value = t.some((a) => String(a.id || "") === n)
    ? n
    : String(t[0]?.id || "server-3");
}
async function loadStorage({ silent: e = false } = {}) {
  bindStorageUi();
  const t = pageRefreshBegin("storage", e ? "poll" : "manual");
  const n = document.getElementById("storage-refresh-btn");
  if (n && !e) {
    n.disabled = true;
    n.textContent = "Loading...";
  }
  try {
    const a = [api("GET", "/storage")];
    if (canViewRole(effectiveRole(), "admin")) {
      a.push(loadStorageServers({ silent: true }));
    }
    const [r] = await Promise.all(a);
    _storageSnapshot = r;
    renderStorage(r);
    t({ rows: Array.isArray(r?.slots) ? r.slots.length : 0 });
  } catch (a) {
    if (!e) toast(a.message || "Failed to load storage", "error");
    t({ error: true });
  } finally {
    if (n && !e) {
      n.disabled = false;
      n.textContent = "Refresh";
    }
  }
}
async function buyStorageSlot() {
  const e = Number(_storageSnapshot?.points || 0);
  const t = Number(_storageSnapshot?.slot_cost || 0);
  const n = await adminConfirm(
    "Purchase Storage Slot",
    `Spend ${storageNumber(t)} points on one storage slot?`,
  );
  if (!n) return;
  if (e < t) {
    toast("Not enough points to buy a storage slot", "error");
    return;
  }
  const a = document.getElementById("storage-buy-slot-btn");
  if (a) {
    a.disabled = true;
    a.textContent = "Buying...";
  }
  try {
    const r = await api("POST", "/storage/buy-slot");
    toast(`Storage slot ${r.slot_number} purchased`);
    await loadStorage({ silent: true });
  } catch (r) {
    toast(r.message || "Could not buy storage slot", "error");
  } finally {
    if (a) {
      a.disabled = false;
      a.textContent = "Purchase Slot";
    }
  }
}
async function storeCurrentDinoForTarget() {
  if (!canViewRole(effectiveRole(), "admin")) {
    toast("Admin only", "error");
    return;
  }
  const e = document.getElementById("storage-admin-steam-input");
  const t = document.getElementById("storage-admin-server-select");
  const n = !!document.getElementById("storage-admin-override-mutations")
    ?.checked;
  const a = String(e?.value || "").trim();
  const r = String(t?.value || "server-3").trim();
  const s = t?.selectedOptions?.[0]?.textContent || r;
  const c = document.getElementById("storage-admin-result");
  const f = String(_identity?.steam || "").trim();
  const g = f ? _latestMutationSelections.get(f) : null;
  if (!/^\d{17}$/.test(a)) {
    toast("Enter a valid 17 digit SteamID", "error");
    e?.focus();
    return;
  }
  const _ = await adminConfirm(
    "Store Current Dino",
    `Store your current live dino into ${a} on ${s}? Admin stores will use a free empty slot or create a new slot if needed, including duplicate species.`,
  );
  if (!_) return;
  const w = document.getElementById("storage-admin-store-btn");
  if (w) {
    w.disabled = true;
    w.textContent = "Storing...";
  }
  if (c) c.classList.add("hidden");
  try {
    const C = { target_steam: a, server_id: r };
    if (n && g) C.mutations = g;
    const k = await api("POST", "/storage/admin/store-current", C);
    renderStorageAdminResult(k);
    toast(
      k.job_id
        ? "Storage job queued"
        : `${formatDinoClass(k.dino_class) || "Dino"} stored in slot #${k.slot_number}`,
    );
    if (k.job_id) pollStorageAdminJob(k.job_id, k);
    await loadStorage({ silent: true });
  } catch (C) {
    toast(C.message || "Could not store dinosaur", "error");
  } finally {
    if (w) {
      w.disabled = false;
      w.textContent = "Store Current Dino";
    }
    const C = document.getElementById("storage-admin-override-mutations");
    if (C) C.checked = false;
    if (f) _latestMutationSelections.delete(f);
  }
}
function parseStorageJobResult(e) {
  if (!e?.result) return null;
  if (typeof e.result === "object") return e.result;
  try {
    return JSON.parse(e.result);
  } catch (t) {
    return null;
  }
}
async function pollStorageAdminJob(e, t = {}) {
  const n = String(e || "").trim();
  if (!n) return;
  if (_storageJobPollTimers.has(n)) clearTimeout(_storageJobPollTimers.get(n));
  const a = Date.now();
  const r = async () => {
    try {
      const s = await api("GET", `/storage/jobs/${encodeURIComponent(n)}`);
      const c = s?.job || {};
      const f = String(c.status || "").toLowerCase();
      if (f === "completed") {
        const g = parseStorageJobResult(c);
        _storageJobPollTimers.delete(n);
        renderStorageAdminResult(g || { ...t, status: "completed", job_id: n });
        toast(
          g
            ? `${formatDinoClass(g.dino_class) || "Dino"} stored in slot #${g.slot_number}`
            : "Storage job completed",
        );
        await loadStorage({ silent: true });
        return;
      }
      if (f === "failed") {
        _storageJobPollTimers.delete(n);
        renderStorageAdminJobFailure(c, t);
        toast(c.error_message || "Storage job failed", "error");
        await loadStorage({ silent: true });
        return;
      }
      renderStorageAdminResult({
        ...t,
        status: c.status || "queued",
        job_id: n,
      });
      if (Date.now() - a < 12e4) {
        _storageJobPollTimers.set(n, setTimeout(r, 2e3));
      }
    } catch (s) {
      if (Date.now() - a < 12e4) {
        _storageJobPollTimers.set(n, setTimeout(r, 3e3));
      }
    }
  };
  _storageJobPollTimers.set(n, setTimeout(r, 1200));
}
function renderStorageAdminJobFailure(e, t = {}) {
  const n = document.getElementById("storage-admin-result");
  if (!n) return;
  const a = e?.payload || {};
  n.innerHTML = `
    <strong>Storage job failed</strong>
    <span>${escHtml(t?.server_name || a.server_id || t?.server_id || "Storage server")} - ${escHtml(a.target_steam || t?.target_steam || "")}</span>
    <span>Job ${escHtml(e?.id || t?.job_id || "")} - ${escHtml(e?.error_message || "Failed")}</span>
  `;
  n.classList.remove("hidden");
}
function renderStorageAdminResult(e) {
  const t = document.getElementById("storage-admin-result");
  if (!t) return;
  if (e?.job_id) {
    t.innerHTML = `
      <strong>Storage job queued</strong>
      <span>${escHtml(e?.server_name || e?.server_id || "Storage server")} - ${escHtml(e?.target_steam || "")}</span>
      <span>Job ${escHtml(e.job_id)} - ${escHtml(e?.status || "queued")}</span>
    `;
    t.classList.remove("hidden");
    return;
  }
  const n = formatDinoClass(e?.dino_class) || "Stored Dinosaur";
  const a = `Slot #${storageNumber(e?.slot_number || 0)}${e?.created_slot ? " (new slot)" : ""}`;
  t.innerHTML = `
    <strong>${escHtml(n)} stored successfully</strong>
    <span>${escHtml(e?.server_name || e?.server_id || "Storage server")} - ${escHtml(e?.target_steam || "")} - ${escHtml(a)}</span>
    <span>Voucher ${escHtml(e?.voucher_code || "-")} - Growth ${storagePct(e?.growth)}</span>
  `;
  t.classList.remove("hidden");
}
function renderStorage(e) {
  const t = Array.isArray(e?.slots) ? e.slots : [];
  const n = Number(e?.slots_used || 0);
  const a = Number(e?.slots_total || 0);
  const r = Number(e?.slot_cost || 0);
  const s = Number(e?.points || 0);
  setStorageText("storage-slots-used", `${n}/${a}`);
  setStorageText("storage-dinos-stored", storageNumber(n));
  setStorageText("storage-prime-count", storageNumber(e?.prime_count || 0));
  setStorageText("storage-points", storageNumber(s));
  const c = document.getElementById("storage-buy-slot-btn");
  if (c) {
    c.disabled = s < r;
    c.title = `Each slot costs ${storageNumber(r)} points`;
  }
  renderStorageSlots(t);
}
function renderStorageSlots(e) {
  const t = document.getElementById("storage-slots-grid");
  const n = document.getElementById("storage-empty");
  if (!t || !n) return;
  if (!e.length) {
    t.replaceChildren();
    n.classList.remove("hidden");
    return;
  }
  n.classList.add("hidden");
  const a = document.activeElement;
  const r = a?.id
    ? `#${CSS.escape(a.id)}`
    : a?.dataset?.storageView
      ? `[data-storage-view="${CSS.escape(a.dataset.storageView)}"]`
      : "";
  t.innerHTML = e.map(storageSlotCardHtml).join("");
  if (r) t.querySelector(r)?.focus?.();
}
function storageSlotCardHtml(e) {
  const t = e.filled
    ? formatDinoClass(e.dino_class) || "Stored Dinosaur"
    : "Empty Slot";
  const n = e.prime?.is_prime;
  const a = storageStatus(e);
  const r = e.vitals || {};
  const s = e.id || e.slot_number;
  if (!e.filled) {
    return `
      <div class="storage-slot-card storage-slot-card-empty">
        <div class="storage-slot-top">
          <div class="storage-slot-number">${escHtml(storageSlotNumberLabel(e.slot_number))}</div>
          <span class="storage-badge storage-badge-empty">Available</span>
        </div>
        <div class="storage-slot-title">Empty Slot</div>
        <div class="storage-slot-empty-copy">Available for your next stored dinosaur.</div>
      </div>
    `;
  }
  return `
    <div class="storage-slot-card ${n ? "storage-slot-card-prime" : ""}">
      <div class="storage-slot-top">
        <div class="storage-slot-number">${escHtml(storageSlotNumberLabel(e.slot_number))}</div>
        <span class="storage-badge ${storageBadgeClass(e)}">${escHtml(a)}</span>
      </div>
      <div class="storage-slot-title">${escHtml(t)} ${n ? '<span class="storage-prime-label">Prime</span>' : ""}</div>
      <div class="storage-slot-growth">${escHtml(storagePct(r.growth))} Growth</div>
      ${storageActiveServerHtml(e)}
      <div class="storage-slot-meta">
        <span><em>Health</em><strong>${escHtml(storagePct(r.health))}</strong></span>
        <span><em>Stamina</em><strong>${escHtml(storagePct(r.stamina))}</strong></span>
      </div>
      <div class="storage-slot-actions">
        <button type="button" class="btn-sm storage-view-btn" data-storage-view="${escHtml(s)}">View Details</button>
        ${e.filled ? `<button type="button" class="btn-sm storage-load-btn" data-storage-load="${Number(e.id || e.slot_number) || 0}">Load Dino</button>` : ""}
      </div>
    </div>
  `;
}
function storageSlotByKey(e) {
  const t = Number(e);
  const n = Array.isArray(_storageSnapshot?.slots)
    ? _storageSnapshot.slots
    : [];
  return (
    n.find((a) => Number(a.id) === t || Number(a.slot_number) === t) || null
  );
}
function ensureStorageDetailModal() {
  let e = document.getElementById("storage-detail-modal");
  if (
    e &&
    e.querySelector("#storage-detail-title") &&
    e.querySelector("#storage-detail-content")
  )
    return e;
  e?.remove();
  e = document.createElement("div");
  e.id = "storage-detail-modal";
  e.className = "modal-overlay hidden";
  e.innerHTML = `
    <div class="modal-box storage-detail-box">
      <div class="storage-detail-header">
        <div>
          <div class="storage-detail-title" id="storage-detail-title"></div>
          <div class="storage-detail-subtitle" id="storage-detail-subtitle"></div>
        </div>
        <div class="storage-detail-actions">
          <button type="button" class="btn-sm" id="storage-detail-load-btn">Load Dino</button>
          <button type="button" class="btn-sm" data-storage-close="1">Close</button>
        </div>
      </div>
      <div id="storage-detail-content"></div>
    </div>
  `;
  e.addEventListener("click", (t) => {
    if (t.target === e || t.target?.dataset?.storageClose) closeStorageDetail();
  });
  document.body.appendChild(e);
  return e;
}
function closeStorageDetail() {
  document.getElementById("storage-detail-modal")?.classList.add("hidden");
}
function storageDetailFallbackHtml(e, t) {
  return `
    <div class="storage-detail-section">
      <div class="section-title">${escHtml(e)}</div>
      <div class="storage-detail-empty">This section could not be displayed: ${escHtml(t?.message || "Unknown error")}</div>
    </div>
  `;
}
function safeStorageDetailHtml(e, t) {
  try {
    return t();
  } catch (n) {
    console.error(`Storage detail ${e} failed:`, n);
    return storageDetailFallbackHtml(e, n);
  }
}
function showStorageDetail(e) {
  const t = storageSlotByKey(e);
  if (!t || !t.filled) {
    toast("Could not find that stored dinosaur", "error");
    return;
  }
  document.getElementById("storage-detail-modal")?.remove();
  const n = document.createElement("div");
  const a = formatDinoClass(t.dino_class) || "Stored Dinosaur";
  const r = [
    `Storage Slot ${storageSlotNumberLabel(t.slot_number)}`,
    storageActiveServerSuffix(t) || storageStatus(t),
  ].join(" · ");
  n.id = "storage-detail-modal";
  n.className = `modal-overlay ${t.prime?.is_prime ? "storage-detail-prime" : ""}`;
  n.innerHTML = `
    <div class="modal-box storage-detail-box">
      <div class="storage-detail-header">
        <div>
          <div class="storage-detail-title">${escHtml(a)}</div>
          <div class="storage-detail-subtitle">${escHtml(r)}</div>
        </div>
        <div class="storage-detail-actions">
          <button type="button" class="btn-sm" id="storage-detail-load-btn">Load Dino</button>
          <button type="button" class="btn-sm" data-storage-close="1">Close</button>
        </div>
      </div>
      <div id="storage-detail-content">
        ${safeStorageDetailHtml("Overview", () => storageVitalsHtml(t))}
        ${safeStorageDetailHtml("Color Scheme", () => storageColorsHtml(t))}
        ${safeStorageDetailHtml("Genetic Mutations", () => storageMutationsHtml(t))}
      </div>
    </div>
  `;
  n.addEventListener("click", (s) => {
    if (s.target === n || s.target?.dataset?.storageClose) closeStorageDetail();
  });
  n.querySelector("#storage-detail-load-btn")?.addEventListener("click", () =>
    loadStoredDino(t.id || t.slot_number),
  );
  document.body.appendChild(n);
}
async function loadStoredDino(e) {
  const t = Array.isArray(_storageSnapshot?.slots)
    ? _storageSnapshot.slots
    : [];
  const n = t.find(
    (s) => Number(s.id) === Number(e) || Number(s.slot_number) === Number(e),
  );
  if (!n || !n.filled) {
    toast("That storage slot is empty", "error");
    return;
  }
  const a = formatDinoClass(n.dino_class) || "stored dinosaur";
  const r = await adminConfirm(
    "Load Dinosaur",
    `Load ${a} from slot #${n.slot_number}? You must be spawned in-game. This uses the same !load-dino rules, including the 5-minute spawn window.`,
  );
  if (!r) return;
  try {
    const s = await api("POST", "/storage/load", {
      slot_id: n.id || n.slot_number,
    });
    toast(s.message || `${a} load queued`);
    closeStorageDetail();
    await loadStorage({ silent: true });
  } catch (s) {
    toast(s.message || "Could not load dinosaur", "error");
  }
}
function storageVitalsHtml(e) {
  const t = e.vitals || {};
  const n = e.prime || {};
  const a = [
    ["Gender", storageGender(e.skin?.gender)],
    ["Hunger", storagePct(t.hunger)],
    ["Thirst", storagePct(t.thirst)],
    ["Prime", n.is_prime ? "Yes" : "No"],
    ["Mutations", storageNumber(e.mutation_count || 0)],
  ];
  const r = [
    ["Growth", storagePct(t.growth)],
    ["Health", storagePct(t.health)],
    ["Stamina", storagePct(t.stamina)],
  ];
  return `
    <div class="storage-detail-section storage-detail-overview">
      <div class="section-title">Overview</div>
      <div class="storage-detail-primary">
        ${r
          .map(
            ([s, c]) => `
          <div>
            <strong>${escHtml(c)}</strong>
            <span>${escHtml(s)}</span>
            <em style="--value:${escHtml(c === "-" ? "0%" : c)}"></em>
          </div>
        `,
          )
          .join("")}
      </div>
      <div class="storage-detail-grid">
        ${a
          .map(
            ([s, c]) => `
          <div class="storage-detail-stat ${s === "Prime" && c === "Yes" ? "storage-detail-stat-prime" : ""}">
            <span>${escHtml(s)}</span>
            <strong>${escHtml(c)}</strong>
          </div>
        `,
          )
          .join("")}
      </div>
    </div>
  `;
}
function storageHex(e) {
  const t = String(e || "").trim();
  const n = t.startsWith("#") ? t : `#${t}`;
  return /^#[0-9a-f]{6}$/i.test(n) ? n : "#111827";
}
function storageColorsHtml(e) {
  const t = Array.isArray(e.skin?.colors) ? e.skin.colors : [];
  const n = t.length
    ? `<div class="storage-color-grid">
        ${t
          .map((a, r) => {
            const s =
              a && typeof a === "object"
                ? a
                : { label: `Color ${r + 1}`, hex: a };
            const c = storageHex(s.hex);
            const f = String(s.label || `Color ${r + 1}`);
            return `
            <div class="storage-color-card">
              <div class="storage-color-swatch" style="background:${c}"></div>
              <strong>${escHtml(f)}</strong>
              <span>${escHtml(s.hex || "-")}</span>
            </div>
          `;
          })
          .join("")}
      </div>`
    : '<div class="storage-detail-empty">No stored colour information.</div>';
  return `
    <div class="storage-detail-section">
      <div class="section-title">Color Scheme</div>
      ${n}
    </div>
  `;
}
function storageMutationsHtml(e) {
  const t = Array.isArray(e.mutations) ? e.mutations : [];
  const n = t.length
    ? t
        .map((a, r) => {
          const s =
            a && typeof a === "object"
              ? a
              : { label: `Mutation Slot ${r + 1}`, name: a };
          return `
        <div class="storage-mutation-row">
          <span>${escHtml(s.label || `Mutation Slot ${r + 1}`)}</span>
          <strong>${escHtml(s.name || "-")}</strong>
        </div>
      `;
        })
        .join("")
    : '<div class="storage-detail-empty">No stored mutations.</div>';
  return `
    <div class="storage-detail-section">
      <div class="section-title">Genetic Mutations</div>
      <div class="storage-mutation-list">${n}</div>
    </div>
  `;
}
let _zones = [];
async function loadZones() {
  try {
    _zones = await api("GET", "/zones");
    renderZones();
  } catch (e) {
    console.warn("Failed to load zones:", e.message);
  }
}
function renderZones() {
  const e = document.getElementById("zones-list");
  const t = document.getElementById("zones-count");
  if (t) t.textContent = `${_zones.length || 0} zones`;
  if (!e) return;
  if (_zones.length === 0) {
    e.innerHTML =
      '<div class="zones-empty">No zone data. Run !zonedump in-game first.</div>';
    return;
  }
  e.innerHTML = _zones
    .map(
      (n) => `
    <div class="zone-row" data-id="${n.id}">
      <span class="zone-idx">#${n.id}</span>
      <input class="zone-label-input" data-id="${n.id}" type="text" value="${escHtml(n.label)}" placeholder="Label zone…" />
      <span class="zone-coords">${n.loc_x},${n.loc_y}</span>
      <label class="zone-toggle-wrap">
        <input type="checkbox" class="zone-migr-cb" data-id="${n.id}" ${n.migr_active ? "checked" : ""} />
        <span class="zone-migr-label">${n.migr_active ? "Migr ON" : "Migr OFF"}</span>
      </label>
      <button class="sanc-tp-btn" data-id="${n.id}" title="Teleport to this zone">⬡ TP</button>
    </div>
  `,
    )
    .join("");
  e.querySelectorAll(".zone-migr-cb").forEach((n) => {
    n.addEventListener("change", async () => {
      const a = parseInt(n.dataset.id, 10);
      const r = n.checked;
      const s = n.closest(".zone-row").querySelector(".zone-migr-label");
      try {
        await api("POST", `/zones/${a}/migration`, { active: r });
        const c = _zones.find((f) => f.id === a);
        if (c) c.migr_active = r ? 1 : 0;
        if (s) s.textContent = r ? "Migr ON" : "Migr OFF";
      } catch (c) {
        toast(`Failed to toggle zone ${a}`, "error");
        n.checked = !r;
      }
    });
  });
  e.querySelectorAll(".zone-label-input").forEach((n) => {
    n.addEventListener("change", async () => {
      const a = parseInt(n.dataset.id, 10);
      try {
        await api("PATCH", `/zones/${a}/label`, { label: n.value.trim() });
        const r = _zones.find((s) => s.id === a);
        if (r) r.label = n.value.trim();
      } catch (r) {
        toast(`Failed to save label`, "error");
      }
    });
  });
  e.querySelectorAll(".sanc-tp-btn").forEach((n) => {
    n.addEventListener("click", async () => {
      const a = parseInt(n.dataset.id, 10);
      n.disabled = true;
      try {
        await api("POST", `/zones/${a}/teleport`);
        toast(`Teleporting to zone #${a}…`, "info");
      } catch (r) {
        toast(`Teleport failed: ${r.message}`, "error");
      } finally {
        setTimeout(() => {
          n.disabled = false;
        }, 2e3);
      }
    });
  });
}
let _sanctuaries = [];
async function loadSanctuaries() {
  try {
    _sanctuaries = await api("GET", "/sanctuaries");
    renderSanctuaries();
  } catch (e) {
    console.warn("Failed to load sanctuaries:", e.message);
  }
}
function renderSanctuaries() {
  const e = document.getElementById("sanc-list");
  const t = document.getElementById("sanc-count");
  if (t) t.textContent = `${_sanctuaries.length || 0} zones`;
  if (!e) return;
  if (_sanctuaries.length === 0) {
    e.innerHTML = '<div class="zones-empty">No sanctuary data.</div>';
    return;
  }
  e.innerHTML = _sanctuaries
    .map(
      (n) => `
    <div class="zone-row" data-id="${n.id}">
      <span class="zone-idx">#${n.id}</span>
      <input class="sanc-label-input" data-id="${n.id}" type="text" value="${escHtml(n.label)}" placeholder="Label sanctuary…" />
      <span class="zone-coords">center ${n.center_x},${n.center_y}</span>
      <span class="zone-migr-label">r=${n.radius}</span>
      <button class="sanc-tp-btn btn-small" data-id="${n.id}" title="Teleport yourself to this sanctuary">⬡ TP</button>
    </div>
  `,
    )
    .join("");
  e.querySelectorAll(".sanc-tp-btn").forEach((n) => {
    n.addEventListener("click", async () => {
      const a = parseInt(n.dataset.id, 10);
      n.disabled = true;
      try {
        await api("POST", `/sanctuaries/${a}/teleport`);
        toast(`Teleporting to Sanctuary #${a}…`, "info");
      } catch (r) {
        toast(`Teleport failed: ${r.message}`, "error");
      } finally {
        setTimeout(() => {
          n.disabled = false;
        }, 2e3);
      }
    });
  });
  e.querySelectorAll(".sanc-label-input").forEach((n) => {
    n.addEventListener("change", async () => {
      const a = parseInt(n.dataset.id, 10);
      try {
        await api("PATCH", `/sanctuaries/${a}/label`, {
          label: n.value.trim(),
        });
        const r = _sanctuaries.find((s) => s.id === a);
        if (r) r.label = n.value.trim();
      } catch (r) {
        toast("Failed to save label", "error");
      }
    });
  });
}
function formatDinoClass(e) {
  e = cleanUnknown(e);
  if (!e) return "";
  const t = e.split("/");
  for (let a = t.length - 1; a >= 0; a--) {
    const r = t[a];
    if (r && !r.startsWith("BP_") && !r.includes(".")) return r;
  }
  const n = (e.split("/").pop() || "").split(".")[0];
  return n.replace(/^BP_/, "").replace(/_C$/, "") || e;
}
let _sanctuaryScript = null;
let _gameplayRules = null;
let _speciesGroupLimitsScript = null;
let _speciesGroupLimitRows = [];
let _gameplayGroupLimits = [];
let _gameplayAllowedSpecies = [];
let _gameplayMutationCatalog = GAMEPLAY_MUTATION_CATALOG;
let _gameplayDisabledMutations = new Set();
const SANCTUARY_DEBUFF_OPTIONS = [
  { key: "blood", label: "Blood drain", type: "percent", defaultValue: 1 },
  { key: "hunger", label: "Hunger drain", type: "percent", defaultValue: 1 },
  { key: "thirst", label: "Thirst drain", type: "percent", defaultValue: 1 },
  { key: "stamina", label: "Stamina drain", type: "percent", defaultValue: 5 },
  { key: "carbs", label: "Carbs drain", type: "percent", defaultValue: 1 },
  { key: "protein", label: "Protein drain", type: "percent", defaultValue: 1 },
  { key: "lipids", label: "Lipids drain", type: "percent", defaultValue: 1 },
  { key: "venom", label: "Venom", type: "toggle" },
  { key: "vomit", label: "Vomit", type: "toggle" },
  { key: "body_fracture", label: "Body fracture", type: "toggle" },
  { key: "head_fracture", label: "Head fracture", type: "toggle" },
  { key: "leg_fracture", label: "Leg fracture", type: "toggle" },
];
let _sanctuaryStageDebuffs = { 1: {}, 2: {}, 3: {} };
let _globalScriptsPendingTimer = null;
function readSanctuaryInt(e, t) {
  const n = parseInt(document.getElementById(e)?.value || String(t), 10);
  return Number.isFinite(n) ? n : t;
}
function readSanctuaryChecked(e) {
  return !!document.getElementById(e)?.checked;
}
function sanctuaryDebuffField(e, t) {
  return `stage${e}_${t}${["blood", "hunger", "thirst", "stamina", "carbs", "protein", "lipids"].includes(t) ? "_percent" : ""}`;
}
function sanctuaryDebuffOption(e) {
  return SANCTUARY_DEBUFF_OPTIONS.find((t) => t.key === e);
}
function buildSanctuaryStageDebuffs(e) {
  _sanctuaryStageDebuffs = { 1: {}, 2: {}, 3: {} };
  for (let t = 1; t <= 3; t++) {
    for (const n of SANCTUARY_DEBUFF_OPTIONS) {
      const a = sanctuaryDebuffField(t, n.key);
      let r = e[a];
      if (t > 1 && n.key === "hunger" && r == null)
        r = e[`stage${t}_hunger_thirst_percent`];
      if (t > 1 && n.key === "thirst" && r == null)
        r = e[`stage${t}_hunger_thirst_percent`];
      if (n.type === "percent") {
        const s = Number(r ?? 0);
        if (s > 0)
          _sanctuaryStageDebuffs[t][n.key] = Math.max(0, Math.min(50, s));
      } else if (r === true) {
        _sanctuaryStageDebuffs[t][n.key] = true;
      }
    }
  }
}
function renderSanctuaryStageDebuffs() {
  for (let e = 1; e <= 3; e++) {
    const t = document.getElementById(`sanc-script-stage${e}-add`);
    const n = document.getElementById(`sanc-script-stage${e}-list`);
    const a = _sanctuaryStageDebuffs[e] || {};
    if (t) {
      t.innerHTML = "";
      for (const c of SANCTUARY_DEBUFF_OPTIONS) {
        if (a[c.key] == null) {
          const f = document.createElement("option");
          f.value = c.key;
          f.textContent = c.label;
          t.appendChild(f);
        }
      }
      t.disabled = t.options.length === 0;
    }
    const r = document.querySelector(`[data-sanc-add-stage="${e}"]`);
    if (r && t) r.disabled = t.disabled;
    if (!n) continue;
    n.innerHTML = "";
    const s = Object.keys(a);
    if (s.length === 0) {
      const c = document.createElement("div");
      c.className = "script-debuff-empty";
      c.textContent = "No debuffs added for this stage.";
      n.appendChild(c);
      continue;
    }
    for (const c of s) {
      const f = sanctuaryDebuffOption(c);
      if (!f) continue;
      const g = document.createElement("div");
      g.className = "script-debuff-row";
      const _ = document.createElement("div");
      _.className = "script-debuff-name";
      _.textContent = f.label;
      g.appendChild(_);
      if (f.type === "percent") {
        const C = document.createElement("input");
        C.type = "number";
        C.min = "0";
        C.max = "50";
        C.step = "1";
        C.value = Number(a[c] || f.defaultValue || 1);
        C.addEventListener("input", () => {
          const k = parseInt(C.value || "0", 10);
          _sanctuaryStageDebuffs[e][c] = Number.isFinite(k)
            ? Math.max(0, Math.min(50, k))
            : 0;
        });
        g.appendChild(C);
      } else {
        const C = document.createElement("div");
        C.className = "script-debuff-fixed";
        C.textContent = "Apply once";
        g.appendChild(C);
      }
      const w = document.createElement("button");
      w.className = "btn-sm";
      w.type = "button";
      w.textContent = "Remove";
      w.addEventListener("click", () => {
        delete _sanctuaryStageDebuffs[e][c];
        renderSanctuaryStageDebuffs();
      });
      g.appendChild(w);
      n.appendChild(g);
    }
  }
}
function addSanctuaryStageDebuff(e) {
  const t = document.getElementById(`sanc-script-stage${e}-add`);
  const n = sanctuaryDebuffOption(t?.value);
  if (!n) return;
  if (!_sanctuaryStageDebuffs[e]) _sanctuaryStageDebuffs[e] = {};
  _sanctuaryStageDebuffs[e][n.key] =
    n.type === "percent" ? n.defaultValue : true;
  renderSanctuaryStageDebuffs();
}
function updateGlobalPendingReview() {
  const e = _sanctuaryScript && _sanctuaryScript.pending;
  const t = canViewRole(effectiveRole(), "admin");
  const n = document.getElementById("nav-scripts-pending");
  if (n) n.classList.toggle("hidden", !e || !t);
}
function formatSanctuarySettingValue(e) {
  if (e === true) return "true";
  if (e === false) return "false";
  if (e == null) return "not set";
  if (typeof e === "object") return JSON.stringify(e);
  return String(e);
}
function renderSanctuaryPendingDiff(e, t) {
  if (!e) return;
  const n = Object.entries(t || {});
  e.innerHTML = "";
  if (n.length === 0) {
    e.textContent = "No effective changes.";
    return;
  }
  const a = document.createElement("div");
  a.className = "script-review-table";
  for (const r of ["Setting", "Before", "After"]) {
    const s = document.createElement("div");
    s.className = "script-review-head";
    s.textContent = r;
    a.appendChild(s);
  }
  for (const [r, s] of n) {
    const c = document.createElement("div");
    c.className = "script-review-key";
    c.textContent = r;
    const f = document.createElement("div");
    f.className = "script-review-before";
    f.textContent = formatSanctuarySettingValue(s.from);
    const g = document.createElement("div");
    g.className = "script-review-after";
    g.textContent = formatSanctuarySettingValue(s.to);
    a.appendChild(c);
    a.appendChild(f);
    a.appendChild(g);
  }
  e.appendChild(a);
}
function renderSanctuaryReviewColumn(e, t, n) {
  if (!e) return;
  e.innerHTML = "";
  const a = Array.from(n).sort();
  if (a.length === 0) {
    const r = document.createElement("div");
    r.className = "script-debuff-empty";
    r.textContent = "No effective changes.";
    e.appendChild(r);
    return;
  }
  for (const r of a) {
    const s = document.createElement("div");
    s.className = "script-review-side-row";
    s.classList.add("changed");
    const c = document.createElement("div");
    c.className = "script-review-side-key";
    c.textContent = r;
    const f = document.createElement("div");
    f.className = "script-review-side-value";
    f.textContent = formatSanctuarySettingValue(t[r]);
    s.appendChild(c);
    s.appendChild(f);
    e.appendChild(s);
  }
}
function openSanctuaryReview() {
  const e = _sanctuaryScript && _sanctuaryScript.pending;
  if (!e) return;
  const t = (_sanctuaryScript && _sanctuaryScript.config) || {};
  const n = e.config || {};
  const a = new Set(Object.keys(e.diff || {}));
  const r = document.getElementById("script-review-meta");
  if (r) {
    const w = Number(e.created) || 0;
    const C =
      w > 0
        ? `${Math.max(0, Math.round(Date.now() / 1e3 - w))}s ago`
        : "just now";
    const k = e.proposed_by && _identity && e.proposed_by === _identity.steam;
    const A = k && _identity && _identity.role === "owner";
    const $ = e.proposed_by_name || e.proposed_by || "?";
    r.textContent = `Proposed by ${$} ${C}. ${A ? "Owner self-review is allowed and will be logged." : k ? "A different admin must review this before it goes live." : "Review required before it goes live."}`;
  }
  renderSanctuaryReviewColumn(
    document.getElementById("script-review-before"),
    t,
    a,
  );
  renderSanctuaryReviewColumn(
    document.getElementById("script-review-after"),
    n,
    a,
  );
  const s = e.proposed_by && _identity && e.proposed_by === _identity.steam;
  const c = document.getElementById("sanc-script-approve-btn");
  const f = document.getElementById("sanc-script-reject-btn");
  const g = document.getElementById("sanc-script-cancel-review-btn");
  const _ = s && (!_identity || _identity.role !== "owner");
  if (c) c.disabled = !!_;
  if (f) f.disabled = !!_;
  if (g) {
    g.classList.toggle("hidden", !s);
    g.disabled = !s;
  }
  document.getElementById("script-review-modal")?.classList.remove("hidden");
}
function closeSanctuaryReview() {
  document.getElementById("script-review-modal")?.classList.add("hidden");
}
function renderSanctuaryScript(e) {
  _sanctuaryScript = e || {};
  const t = !document
    .getElementById("script-settings-modal")
    ?.classList.contains("hidden");
  if (!t) {
    const n = _sanctuaryScript.config || {};
    const a = document.getElementById("sanc-script-radius-buffer");
    const r = document.getElementById("sanc-script-growth-threshold");
    const s = document.getElementById("sanc-script-debuff-delay");
    const c = document.getElementById("sanc-script-cooldown-minutes");
    const f = document.getElementById("sanc-script-outside-grace");
    const g = document.getElementById("sanc-script-pressure-interval");
    const _ = document.getElementById("sanc-script-stage1-seconds");
    const w = document.getElementById("sanc-script-stage2-seconds");
    const C = document.getElementById("sanc-script-stage3-seconds");
    const k = document.getElementById("sanc-script-enforce-hypsi");
    const A = document.getElementById("sanc-script-enforce-troodon");
    const $ = document.getElementById("sanc-script-enforce-pteranodon");
    const E = document.getElementById("sanc-script-enforce-herrera");
    if (a) a.value = Number(n.radius_buffer ?? 1e4);
    if (r) r.value = Math.round(Number(n.growth_threshold ?? 0.5) * 100);
    if (s) s.value = Number(n.debuff_delay_seconds ?? 300);
    if (c) c.value = Math.round(Number(n.cooldown_seconds ?? 4500) / 60);
    if (f) f.value = Number(n.outside_grace_seconds ?? 120);
    if (g) g.value = Number(n.pressure_interval_seconds ?? 30);
    if (_) _.value = Number(n.stage1_seconds ?? 300);
    if (w) w.value = Number(n.stage2_seconds ?? 600);
    if (C) C.value = Number(n.stage3_seconds ?? 900);
    buildSanctuaryStageDebuffs(n);
    renderSanctuaryStageDebuffs();
    if (k) k.checked = n.enforce_hypsi !== false;
    if (A) A.checked = n.enforce_troodon !== false;
    if ($) $.checked = n.enforce_pteranodon !== false;
    if (E) E.checked = n.enforce_herrera !== false;
  }
  updateSanctuaryScriptCardStatus();
  updateGlobalPendingReview();
}
function updateSanctuaryScriptCardStatus() {
  const e = (_sanctuaryScript && _sanctuaryScript.config) || {};
  const t = (_sanctuaryScript && _sanctuaryScript.status) || {};
  const n = _sanctuaryScript && _sanctuaryScript.pending;
  const a = !!e.enabled;
  const r = document.getElementById("sanc-script-state");
  const s = document.getElementById("sanc-script-counter");
  const c = document.getElementById("sanc-script-start-btn");
  const f = document.getElementById("sanc-script-stop-btn");
  const g = document.getElementById("sanc-script-pending");
  const _ = document.getElementById("sanc-script-pending-meta");
  const w = document.getElementById("sanc-script-review-btn");
  if (c) c.disabled = a;
  if (f) f.disabled = !a;
  if (r) {
    r.textContent = a ? "Running" : "Stopped";
    r.classList.toggle("running", a);
    r.classList.toggle("stopped", !a);
  }
  if (!s) return;
  const C = Number(t.zones) || 0;
  const k = Number(t.active_players) || 0;
  const A = Number(t.cooldown_players) || 0;
  const $ = Number(t.stage1_players) || 0;
  const E = Number(t.stage2_players) || 0;
  const R = Number(t.stage3_players) || 0;
  const U = Number(t.updated) || 0;
  const V =
    U > 0 ? `${Math.max(0, Math.round(Date.now() / 1e3 - U))}s ago` : "pending";
  s.textContent = `${k} inside · ${A} cooldown · S1 ${$} · S2 ${E} · S3 ${R} · ${C} zones · heartbeat ${V}`;
  if (!g) return;
  g.classList.toggle("hidden", !n);
  if (!n) return;
  const ee = Number(n.created) || 0;
  const Y =
    ee > 0
      ? `${Math.max(0, Math.round(Date.now() / 1e3 - ee))}s ago`
      : "just now";
  if (_) {
    const Z = n.proposed_by && _identity && n.proposed_by === _identity.steam;
    const z = Z && _identity && _identity.role === "owner";
    const ne = n.proposed_by_name || n.proposed_by || "?";
    _.textContent = `Proposed by ${ne} ${Y}. ${z ? "Owner self-review is allowed and logged." : Z ? "A different admin must review this before it goes live." : "Review required before it goes live."}`;
  }
  if (w) w.disabled = false;
}
function renderGameplayGroupLimitRows() {
  const e = document.getElementById("gameplay-group-limits-list");
  if (!e) return;
  e.innerHTML = "";
  if (!_gameplayGroupLimits.length) {
    const t = document.createElement("div");
    t.className = "script-debuff-empty";
    t.textContent = "No dinosaur group limits configured.";
    e.appendChild(t);
    return;
  }
  for (const t of _gameplayGroupLimits) {
    const n = document.createElement("div");
    n.className = "script-debuff-row";
    const a = document.createElement("div");
    a.className = "script-debuff-name";
    a.textContent = t.species;
    const r = document.createElement("input");
    r.type = "number";
    r.min = "1";
    r.max = "100";
    r.value = Number(t.limit || 1);
    r.addEventListener("input", () => {
      const c = parseInt(r.value || "1", 10);
      t.limit = Number.isFinite(c) ? Math.max(1, Math.min(100, c)) : 1;
    });
    const s = document.createElement("button");
    s.className = "btn-sm";
    s.type = "button";
    s.textContent = "Remove";
    s.addEventListener("click", () => {
      _gameplayGroupLimits = _gameplayGroupLimits.filter(
        (c) => c.species !== t.species,
      );
      renderGameplaySpeciesSelect();
      renderGameplayGroupLimitRows();
    });
    n.appendChild(a);
    n.appendChild(r);
    n.appendChild(s);
    e.appendChild(n);
  }
}
function renderGameplaySpeciesSelect() {
  const e = document.getElementById("gameplay-group-species");
  if (!e) return;
  const t = new Set(
    _gameplayGroupLimits.map((r) => String(r.species || "").toLowerCase()),
  );
  const n = _gameplayAllowedSpecies.filter(
    (r) => !t.has(String(r).toLowerCase()),
  );
  e.innerHTML = "";
  for (const r of n) {
    const s = document.createElement("option");
    s.value = r;
    s.textContent = r;
    e.appendChild(s);
  }
  e.disabled = n.length === 0;
  const a = document.getElementById("gameplay-group-add-btn");
  if (a) a.disabled = n.length === 0;
}
function renderGameplayMutationRows() {
  const e = document.getElementById("gameplay-mutation-list");
  if (!e) return;
  e.innerHTML = "";
  const t = _gameplayMutationCatalog.length
    ? _gameplayMutationCatalog
    : GAMEPLAY_MUTATION_CATALOG;
  for (const n of t) {
    const a = document.createElement("label");
    a.className = "gameplay-mutation-row";
    const r = document.createElement("input");
    r.type = "checkbox";
    r.dataset.mutationName = n;
    r.checked = !_gameplayDisabledMutations.has(String(n).toLowerCase());
    r.addEventListener("change", () => {
      const c = String(n).toLowerCase();
      if (r.checked) _gameplayDisabledMutations.delete(c);
      else _gameplayDisabledMutations.add(c);
      updateGameplayRulesStatus();
    });
    const s = document.createElement("span");
    s.textContent = n;
    a.append(r, s);
    e.appendChild(a);
  }
}
function updateGameplayRulesStatus() {
  const e = (_gameplayRules && _gameplayRules.config) || {};
  const t = (_gameplayRules && _gameplayRules.status) || {};
  const n = document.getElementById("gameplay-rules-state");
  const a = document.getElementById("gameplay-rules-counter");
  const r = e.enabled !== false;
  if (n) {
    n.textContent = r ? "Running" : "Stopped";
    n.classList.toggle("running", r);
    n.classList.toggle("stopped", !r);
  }
  if (!a) return;
  const s = Number(t.updated) || 0;
  const c =
    s > 0 ? `${Math.max(0, Math.round(Date.now() / 1e3 - s))}s ago` : "pending";
  const f =
    _gameplayDisabledMutations instanceof Set
      ? _gameplayDisabledMutations.size
      : Array.isArray(e.disabled_mutations)
        ? e.disabled_mutations.length
        : 0;
  a.textContent = [
    `mutations ${e.mutations_enabled === false ? "off" : "on"}`,
    `${f} blocked`,
    `limits ${e.group_limits_enabled === false ? "off" : "on"}`,
    `mixed ${e.mixed_groups_enabled ? `on cap ${Number(e.mixed_group_limit) || 8}` : "off"}`,
    t.native_group_limit_hook ? "native hook active" : "native hook pending",
    e.mixed_groups_enabled
      ? t.mixed_group_hook
        ? "mixed hook active"
        : "mixed hook pending"
      : "",
    `${Number(t.configured_group_limits) || 0} limits`,
    `${Number(t.group_limit_hits) || 0} checks`,
    `heartbeat ${c}`,
  ]
    .filter(Boolean)
    .join(" · ");
}
function renderGameplayRules(e) {
  _gameplayRules = e || {};
  const t = !document
    .getElementById("gameplay-rules-modal")
    ?.classList.contains("hidden");
  if (!t) {
    const n = _gameplayRules.config || {};
    _gameplayAllowedSpecies = Array.isArray(_gameplayRules.allowed_species)
      ? _gameplayRules.allowed_species
      : [];
    _gameplayMutationCatalog =
      Array.isArray(_gameplayRules.mutation_catalog) &&
      _gameplayRules.mutation_catalog.length
        ? _gameplayRules.mutation_catalog
            .map((g) => String(g || "").trim())
            .filter(Boolean)
        : GAMEPLAY_MUTATION_CATALOG;
    _gameplayDisabledMutations = new Set(
      Array.isArray(n.disabled_mutations)
        ? n.disabled_mutations
            .map((g) =>
              String(g || "")
                .trim()
                .toLowerCase(),
            )
            .filter(Boolean)
        : [],
    );
    _gameplayGroupLimits = Array.isArray(n.group_limits)
      ? n.group_limits
          .map((g) => ({
            species: String(g.species || ""),
            limit: Number(g.limit || 1),
          }))
          .filter((g) => g.species)
      : [];
    const a = document.getElementById("gameplay-rules-enabled");
    const r = document.getElementById("gameplay-mutations-enabled");
    const s = document.getElementById("gameplay-group-limits-enabled");
    const c = document.getElementById("gameplay-mixed-groups-enabled");
    const f = document.getElementById("gameplay-mixed-group-limit");
    if (a) a.checked = n.enabled !== false;
    if (r) r.checked = n.mutations_enabled !== false;
    if (s) s.checked = n.group_limits_enabled !== false;
    if (c) c.checked = n.mixed_groups_enabled === true;
    if (f)
      f.value = String(
        Math.max(1, Math.min(100, Number(n.mixed_group_limit) || 8)),
      );
    renderGameplayMutationRows();
    renderGameplaySpeciesSelect();
    renderGameplayGroupLimitRows();
  }
  updateGameplayRulesStatus();
}
function renderPlayerCommandsScript(e) {
  _playerCommandsScript = e || {};
  const t = !!_playerCommandsScript.error;
  const n = _playerCommandsScript.installed !== false;
  const a = !!_playerCommandsScript.enabled;
  const r = document.getElementById("player-commands-state");
  const s = document.getElementById("player-commands-counter");
  const c = document.getElementById("player-commands-start-btn");
  const f = document.getElementById("player-commands-stop-btn");
  const g = document.getElementById("player-commands-restart-btn");
  if (r) {
    r.textContent = t
      ? "Pending API"
      : n
        ? a
          ? "Enabled"
          : "Disabled"
        : "Missing";
    r.classList.toggle("running", !t && n && a);
    r.classList.toggle("stopped", t || !n || !a);
  }
  if (s) {
    const _ = Number(_playerCommandsScript.updated) || 0;
    const w =
      _ > 0
        ? `${Math.max(0, Math.round(Date.now() / 1e3 - _))}s ago`
        : "pending";
    s.textContent = t
      ? "Backend restart required before this card can control the script"
      : n
        ? `${_playerCommandsScript.message || "Status pending"} · applies on next server restart · changed ${w}`
        : "Script files are missing";
  }
  if (c) c.disabled = t || !n || a;
  if (f) f.disabled = t || !n || !a;
  if (g) g.disabled = t || !n;
}
function renderInviteListenerScript(e) {
  _inviteListenerScript = e || {};
  const t = !!_inviteListenerScript.error;
  const n = _inviteListenerScript.installed !== false;
  const a = _inviteListenerScript.status || {};
  const r = !!_inviteListenerScript.enabled;
  const s = !!_inviteListenerScript.running;
  const c = document.getElementById("invite-listener-state");
  const f = document.getElementById("invite-listener-counter");
  const g = document.getElementById("invite-listener-start-btn");
  const _ = document.getElementById("invite-listener-stop-btn");
  const w = document.getElementById("invite-listener-restart-btn");
  if (c) {
    c.textContent = t
      ? "Pending API"
      : n
        ? s
          ? "Running"
          : r
            ? "Starting"
            : "Stopped"
        : "Missing";
    c.classList.toggle("running", !t && n && s);
    c.classList.toggle("stopped", t || !n || !s);
  }
  if (f) {
    const C = Number(a.last_seen_at) || 0;
    const k = Number(a.last_event_at) || 0;
    const A = a.queue_path ? "queue configured" : "queue pending";
    const $ =
      C > 0
        ? `log ${Math.max(0, Math.round(Date.now() / 1e3 - C))}s ago`
        : "log pending";
    const E =
      k > 0
        ? `event ${Math.max(0, Math.round(Date.now() / 1e3 - k))}s ago`
        : "event pending";
    f.textContent = t
      ? "Backend restart required before this card can control the listener"
      : n
        ? `${_inviteListenerScript.message || "Status pending"} · ${A} · ${$} · ${E} · pending ${Number(a.pending_invites) || 0}`
        : "Listener files are missing";
  }
  if (g) g.disabled = t || !n || s;
  if (_) _.disabled = t || !n || !r;
  if (w) w.disabled = t || !n;
}
function renderPointsServiceScript(e) {
  _pointsServiceScript = e || {};
  const t = !!_pointsServiceScript.error;
  const n = _pointsServiceScript.installed !== false;
  const a = _pointsServiceScript.status || {};
  const r = _pointsServiceScript.config || {};
  const s = !!_pointsServiceScript.enabled;
  const c = !!_pointsServiceScript.running;
  const f = document.getElementById("points-service-state");
  const g = document.getElementById("points-service-counter");
  const _ = document.getElementById("points-service-start-btn");
  const w = document.getElementById("points-service-stop-btn");
  const C = document.getElementById("points-service-restart-btn");
  const k = document.getElementById("points-service-interval");
  const A = document.getElementById("points-service-rewards-list");
  if (f) {
    f.textContent = t
      ? "Pending API"
      : n
        ? c
          ? "Running"
          : s
            ? "Starting"
            : "Stopped"
        : "Missing";
    f.classList.toggle("running", !t && n && c);
    f.classList.toggle("stopped", t || !n || !c);
  }
  if (g) {
    const $ = Number(a.last_award_at) || 0;
    const E =
      $ > 0
        ? `award ${Math.max(0, Math.round(Date.now() / 1e3 - $))}s ago`
        : "award pending";
    const R = Number(a.last_players_seen) || 0;
    const U = Number(a.last_players_awarded) || 0;
    const V = Number(a.last_points_awarded) || 0;
    g.textContent = t
      ? "Backend restart required before this card can control the service"
      : n
        ? `${_pointsServiceScript.message || "Status pending"} · ${E} · ${U}/${R} players · ${V} points`
        : "Points service files are missing";
  }
  if (k && document.activeElement !== k) {
    k.value = String(Number(r.interval_seconds) || 300);
  }
  if (A && !A.matches(":focus-within")) {
    const $ = r.rewards || {};
    const E = Array.isArray(_pointsServiceScript.allowed_species)
      ? _pointsServiceScript.allowed_species
      : [];
    const R = Array.from(
      new Set(
        [...E, ...Object.keys($)]
          .map((V) => String(V || "").trim())
          .filter(Boolean),
      ),
    ).sort((V, ee) => V.localeCompare(ee));
    const U = R.map((V) => [V, $[V] ?? 200]);
    A.innerHTML = "";
    if (!U.length) {
      const V = document.createElement("div");
      V.className = "script-debuff-empty";
      V.textContent = "No dino rewards configured.";
      A.appendChild(V);
    }
    for (const [V, ee] of U) {
      const Y = document.createElement("div");
      Y.className = "points-reward-row";
      const Z = document.createElement("div");
      Z.className = "points-reward-name";
      Z.textContent = V;
      const z = document.createElement("input");
      z.type = "number";
      z.min = "200";
      z.max = "300";
      z.step = "1";
      z.value = String(Number(ee) || 200);
      z.dataset.pointsDino = V;
      Y.append(Z, z);
      A.appendChild(Y);
    }
  }
  if (_) _.disabled = t || !n || c;
  if (w) w.disabled = t || !n || !s;
  if (C) C.disabled = t || !n;
}
function renderWeatherCycleScript(e) {
  _weatherCycleScript = e || {};
  const t = !!_weatherCycleScript.error;
  const n = _weatherCycleScript.installed !== false;
  const a = _weatherCycleScript.status || {};
  const r = _weatherCycleScript.config || {};
  const s = !!_weatherCycleScript.enabled;
  const c = !!_weatherCycleScript.running;
  const f = document.getElementById("weather-cycle-state");
  const g = document.getElementById("weather-cycle-counter");
  const _ = document.getElementById("weather-cycle-start-btn");
  const w = document.getElementById("weather-cycle-stop-btn");
  const C = document.getElementById("weather-cycle-restart-btn");
  const k = document.getElementById("weather-cycle-min-duration");
  const A = document.getElementById("weather-cycle-max-duration");
  const $ = document.getElementById("weather-cycle-reapply-seconds");
  const E = document.getElementById("weather-cycle-reapply-enabled");
  const R = document.getElementById("weather-cycle-weights-list");
  if (f) {
    f.textContent = t ? "API error" : c ? "Running" : s ? "Enabled" : "Stopped";
    f.classList.toggle("running", c);
    f.classList.toggle("stopped", !c);
  }
  if (g) {
    const U = a.current_preset || "none";
    const V =
      Number(a.next_change_at || 0) > 0
        ? new Date(a.next_change_at * 1e3).toLocaleString()
        : "not scheduled";
    g.textContent = t
      ? "Backend restart required before this card can control the service"
      : n
        ? `${_weatherCycleScript.message || "Status pending"} · current ${U} · next ${V}`
        : "Weather cycle files are missing";
  }
  if (k && document.activeElement !== k)
    k.value = r.min_duration_seconds ?? 1800;
  if (A && document.activeElement !== A)
    A.value = r.max_duration_seconds ?? 2700;
  if ($ && document.activeElement !== $) $.value = r.reapply_seconds ?? 1800;
  if (E && document.activeElement !== E)
    E.checked = r.reapply_enabled !== false;
  if (R && !R.matches(":focus-within")) {
    const U = r.weights || {};
    const V = Array.isArray(_weatherCycleScript.presets)
      ? _weatherCycleScript.presets
      : Object.keys(U);
    R.innerHTML = "";
    for (const ee of V.sort((Y, Z) => Y.localeCompare(Z))) {
      const Y = document.createElement("div");
      Y.className = "points-reward-row";
      const Z = document.createElement("div");
      Z.className = "points-reward-name";
      Z.textContent = ee;
      const z = document.createElement("input");
      z.type = "number";
      z.min = "0";
      z.max = "1000";
      z.step = "1";
      z.value = U[ee] ?? 0;
      z.dataset.weatherPreset = ee;
      Y.appendChild(Z);
      Y.appendChild(z);
      R.appendChild(Y);
    }
  }
  if (_) _.disabled = t || !n || c;
  if (w) w.disabled = t || !n || !c;
  if (C) C.disabled = t || !n;
}
function renderInteractionWatchScript(e) {
  _interactionWatchScript = e || {};
  const t = !!_interactionWatchScript.error;
  const n = _interactionWatchScript.installed !== false;
  const a = _interactionWatchScript.status || {};
  const r = !!_interactionWatchScript.enabled;
  const s = !!_interactionWatchScript.running;
  const c = document.getElementById("interaction-watch-state");
  const f = document.getElementById("interaction-watch-counter");
  const g = document.getElementById("interaction-watch-start-btn");
  const _ = document.getElementById("interaction-watch-stop-btn");
  const w = document.getElementById("interaction-watch-restart-btn");
  if (c) {
    c.textContent = t
      ? "Pending API"
      : n
        ? s
          ? "Running"
          : r
            ? "Starting"
            : "Stopped"
        : "Missing";
    c.classList.toggle("running", !t && n && s);
    c.classList.toggle("stopped", t || !n || !s);
  }
  if (f) {
    const C = Number(a.last_scan_at) || 0;
    const k =
      C > 0
        ? `scan ${Math.max(0, Math.round(Date.now() / 1e3 - C))}s ago`
        : "scan pending";
    const A = Number(a.last_players_seen) || 0;
    const $ = Number(a.last_groups_seen) || 0;
    const E = Number(a.active_sessions) || 0;
    const R = Number(a.last_warnings_sent) || 0;
    f.textContent = t
      ? "Backend restart required before this card can control the watcher"
      : n
        ? `${_interactionWatchScript.message || "Status pending"} · ${k} · ${A} players · ${$} groups · ${E} sessions · ${R} warnings`
        : "Interaction Watch files are missing";
  }
  if (g) g.disabled = t || !n || s;
  if (_) _.disabled = t || !n || !r;
  if (w) w.disabled = t || !n;
}
function renderSpeciesControlScript(e) {
  _speciesControlScript = e || {};
  const t = !!_speciesControlScript.error;
  const n = _speciesControlScript.installed !== false;
  const a = _speciesControlScript.status || {};
  const r = _speciesControlScript.config || {};
  const s = !!_speciesControlScript.enabled;
  const c = !!_speciesControlScript.running;
  const f = document.getElementById("species-control-state");
  const g = document.getElementById("species-control-counter");
  const _ = document.getElementById("species-control-start-btn");
  const w = document.getElementById("species-control-stop-btn");
  const C = document.getElementById("species-control-restart-btn");
  const k = document.getElementById("species-control-check-btn");
  const A = document.getElementById("species-control-settings-btn");
  if (f) {
    f.textContent = t
      ? "Pending API"
      : n
        ? c
          ? "Running"
          : s
            ? "Starting"
            : "Stopped"
        : "Missing";
    f.classList.toggle("running", !t && n && c);
    f.classList.toggle("stopped", t || !n || !c);
  }
  if (g) {
    const Y = a.last_counts || {};
    const Z = Array.isArray(a.disabled_species) ? a.disabled_species.length : 0;
    const z = Object.keys(r.limits || {}).length;
    const ne = Object.entries(Y)
      .filter(([, ue]) => Number(ue) > 0)
      .slice(0, 4)
      .map(([ue, Me]) => `${ue}:${Me}`)
      .join(" · ");
    g.textContent = t
      ? "Backend restart required before this card can control the service"
      : n
        ? `${_speciesControlScript.message || "Status pending"} · ${z} limits · ${Z} disabled${ne ? ` · ${ne}` : ""}`
        : "Species Control files are missing";
  }
  if (_) _.disabled = t || !n || c;
  if (w) w.disabled = t || !n || !s;
  if (C) C.disabled = t || !n;
  if (k) k.disabled = t || !n;
  if (A) A.disabled = t || !n;
  const $ = document.getElementById("species-control-interval");
  const E = document.getElementById("species-control-limits-json");
  const R = document.getElementById("species-control-baby-min");
  const U = document.getElementById("species-control-baby-max");
  const V = document.getElementById("species-control-baby-trigger");
  const ee = document.getElementById("species-control-cull-cooldown");
  if ($ && document.activeElement !== $)
    $.value = r.check_interval_seconds ?? 30;
  if (R && document.activeElement !== R) R.value = r.baby_growth_min ?? 0.01;
  if (U && document.activeElement !== U) U.value = r.baby_growth_max ?? 0.09;
  if (V && document.activeElement !== V)
    V.value = r.baby_overflow_trigger ?? 0.25;
  if (ee && document.activeElement !== ee)
    ee.value = r.baby_cull_cooldown_seconds ?? 300;
  if (E && document.activeElement !== E)
    E.value = JSON.stringify(r.limits || {}, null, 2);
}
function renderServerRestartScript(e) {
  _serverRestartScript = e || {};
  const t = !!_serverRestartScript.error;
  const n = _serverRestartScript.config || {};
  const a = _serverRestartScript.status || {};
  const r = !!_serverRestartScript.enabled;
  const s = !!a.maintenance_active;
  const c = document.getElementById("server-restart-state");
  const f = document.getElementById("server-restart-counter");
  const g = document.getElementById("server-restart-skip-btn");
  const _ = Number(a.next_restart_at || 0);
  const w = Math.max(0, _ - Math.round(Date.now() / 1e3));
  const C = Math.ceil(w / 60);
  if (c) {
    c.textContent = t
      ? "Pending API"
      : s
        ? "Maintenance"
        : r
          ? "Scheduled"
          : "Disabled";
    c.classList.toggle("running", !t && r);
    c.classList.toggle("stopped", t || !r);
  }
  if (f) {
    const R = _ > 0 ? new Date(_ * 1e3).toLocaleString() : "not scheduled";
    const U = _ > 0 ? ` · ${C}m remaining` : "";
    const V = a.skip_next ? " · next restart skipped" : "";
    const ee = a.last_restart_result ? ` · last ${a.last_restart_result}` : "";
    f.textContent = t
      ? "Backend restart required before this card can control the schedule"
      : `${_serverRestartScript.message || "Status pending"} · next ${R}${U}${V}${ee}`;
  }
  if (g) {
    g.textContent = a.skip_next ? "Cancel Skip" : "Skip Next Restart";
    g.disabled = t || !r || s;
  }
  const k = document.getElementById("server-restart-enabled");
  const A = document.getElementById("server-restart-times");
  const $ = document.getElementById("server-restart-hold-minutes");
  const E = n.warning_messages || {};
  if (k && document.activeElement !== k) k.checked = n.enabled !== false;
  if (A && document.activeElement !== A)
    A.value = (n.restart_times || ["00:00", "06:00", "18:00"]).join(", ");
  if ($ && document.activeElement !== $)
    $.value = Math.max(1, Math.round(Number(n.hold_seconds || 300) / 60));
  for (const R of [10, 5, 1, 0]) {
    const U = document.getElementById(`server-restart-warning-${R}`);
    if (U && document.activeElement !== U) U.value = E[String(R)] || "";
  }
}
function renderSpeciesGroupLimitRows() {
  const e = document.getElementById("species-group-limits-list");
  if (!e) return;
  e.innerHTML = "";
  if (!_speciesGroupLimitRows.length) {
    const t = document.createElement("div");
    t.className = "script-debuff-empty";
    t.textContent = "No species group limits configured.";
    e.appendChild(t);
    return;
  }
  for (const t of _speciesGroupLimitRows) {
    const n = document.createElement("div");
    n.className = "script-debuff-row";
    const a = document.createElement("div");
    a.className = "script-debuff-name";
    a.textContent = formatDinoClass(t.species) || t.species;
    const r = document.createElement("input");
    r.type = "number";
    r.min = "1";
    r.max = "100";
    r.value = Number(t.limit || 1);
    r.dataset.speciesGroupLimit = t.species;
    r.addEventListener("input", () => {
      const s = parseInt(r.value || "1", 10);
      t.limit = Number.isFinite(s) ? Math.max(1, Math.min(100, s)) : 1;
    });
    n.appendChild(a);
    n.appendChild(r);
    e.appendChild(n);
  }
}
function renderSpeciesGroupLimitsScript(e) {
  _speciesGroupLimitsScript = e || {};
  const t = _speciesGroupLimitsScript.config || {};
  const n = _speciesGroupLimitsScript.status || {};
  const a = t.enabled !== false;
  const r = document.getElementById("species-group-limits-state");
  const s = document.getElementById("species-group-limits-counter");
  const c = document.getElementById("species-group-limits-settings-btn");
  const f = !document
    .getElementById("species-group-limits-modal")
    ?.classList.contains("hidden");
  if (!f) {
    _speciesGroupLimitRows = Array.isArray(t.limits)
      ? t.limits
          .map((w) => ({
            species: String(w.species || ""),
            limit: Number(w.limit || 1),
          }))
          .filter((w) => w.species)
      : [];
    const g = document.getElementById("species-group-limits-enabled");
    const _ = document.getElementById("species-group-limits-interval");
    if (g) g.checked = a;
    if (_)
      _.value = String(
        Math.max(1e3, Math.min(6e4, Number(t.interval_ms) || 5e3)),
      );
    renderSpeciesGroupLimitRows();
  }
  if (r) {
    r.textContent = a ? "Running" : "Stopped";
    r.classList.toggle("running", a);
    r.classList.toggle("stopped", !a);
  }
  if (s) {
    const g = Number(n.updated) || 0;
    const _ =
      g > 0
        ? `${Math.max(0, Math.round(Date.now() / 1e3 - g))}s ago`
        : "pending";
    s.textContent = `${Number(n.configured_limits) || _speciesGroupLimitRows.length} limits · seen ${Number(n.seen) || 0} · applied ${Number(n.applied) || 0} · errors ${Number(n.errors) || 0} · heartbeat ${_}`;
  }
  if (c) c.disabled = !!_speciesGroupLimitsScript.error;
}
function scriptMetricValue(e) {
  const t = String(e || "").trim();
  if (!t) return "Pending";
  if (t.toLowerCase() === "pending") return "Pending";
  return t.charAt(0).toUpperCase() + t.slice(1);
}
function scriptMetricFromChunk(e) {
  const t = String(e || "").trim();
  if (!t) return null;
  const n = t.toLowerCase();
  let a = t.match(/^(\d+)\s+inside$/i);
  if (a) return ["Inside", a[1]];
  a = t.match(/^(\d+)\s+cooldown$/i);
  if (a) return ["Cooldown", a[1]];
  a = t.match(/^S([123])\s+(.+)$/i);
  if (a) return [`Stage ${a[1]}`, a[2]];
  a = t.match(/^(\d+)\s+zones$/i);
  if (a) return ["Zones", a[1]];
  a = t.match(/^heartbeat\s+(.+)$/i);
  if (a) return ["Heartbeat", scriptMetricValue(a[1])];
  a = t.match(/^mutations\s+(.+)$/i);
  if (a) return ["Mutations", scriptMetricValue(a[1])];
  a = t.match(/^(\d+)\s+blocked$/i);
  if (a) return ["Blocked", a[1]];
  a = t.match(/^limits\s+(.+)$/i);
  if (a) return ["Limits", scriptMetricValue(a[1])];
  a = t.match(/^mixed\s+(.+)$/i);
  if (a) return ["Mixed", scriptMetricValue(a[1])];
  a = t.match(/^native hook\s+(.+)$/i);
  if (a) return ["Native Hook", scriptMetricValue(a[1])];
  a = t.match(/^mixed hook\s+(.+)$/i);
  if (a) return ["Mixed Hook", scriptMetricValue(a[1])];
  a = t.match(/^(\d+)\s+limits$/i);
  if (a) return ["Limits", a[1]];
  a = t.match(/^(\d+)\s+checks$/i);
  if (a) return ["Checks", a[1]];
  a = t.match(/^applies on next server restart$/i);
  if (a) return ["Applies", "Next restart"];
  a = t.match(/^changed\s+(.+)$/i);
  if (a) return ["Changed", scriptMetricValue(a[1])];
  a = t.match(/^queue\s+(.+)$/i);
  if (a) return ["Queue", scriptMetricValue(a[1])];
  a = t.match(/^log\s+(.+)$/i);
  if (a) return ["Log", scriptMetricValue(a[1])];
  a = t.match(/^event\s+(.+)$/i);
  if (a) return ["Event", scriptMetricValue(a[1])];
  a = t.match(/^pending\s+(.+)$/i);
  if (a) return ["Pending", a[1]];
  a = t.match(/^award\s+(.+)$/i);
  if (a) return ["Award", scriptMetricValue(a[1])];
  a = t.match(/^(\d+)\/(\d+)\s+players$/i);
  if (a) return ["Players", `${a[1]} / ${a[2]}`];
  a = t.match(/^(\d+)\s+points$/i);
  if (a) return ["Points", a[1]];
  a = t.match(/^current\s+(.+)$/i);
  if (a) return ["Current", scriptMetricValue(a[1])];
  a = t.match(/^next\s+(.+)$/i);
  if (a) return ["Next", scriptMetricValue(a[1])];
  a = t.match(/^scan\s+(.+)$/i);
  if (a) return ["Scan", scriptMetricValue(a[1])];
  a = t.match(/^(\d+)\s+players$/i);
  if (a) return ["Players", a[1]];
  a = t.match(/^(\d+)\s+groups$/i);
  if (a) return ["Groups", a[1]];
  a = t.match(/^(\d+)\s+sessions$/i);
  if (a) return ["Sessions", a[1]];
  a = t.match(/^(\d+)\s+warnings$/i);
  if (a) return ["Warnings", a[1]];
  a = t.match(/^(\d+)\s+disabled$/i);
  if (a) return ["Disabled", a[1]];
  a = t.match(/^seen\s+(.+)$/i);
  if (a) return ["Seen", a[1]];
  a = t.match(/^applied\s+(.+)$/i);
  if (a) return ["Applied", a[1]];
  a = t.match(/^errors\s+(.+)$/i);
  if (a) return ["Errors", a[1]];
  a = t.match(/^last\s+(.+)$/i);
  if (a) return ["Last Result", scriptMetricValue(a[1])];
  a = t.match(/^(.+?):(.+)$/);
  if (a) return [a[1], a[2]];
  if (n.includes("backend restart required")) return ["Attention", t];
  if (n.includes("files are missing")) return ["Unavailable", t];
  if (n === "status pending") return ["Status", "Pending"];
  return ["Status", t];
}
function syncScriptCardVisuals(e) {
  const t = e.querySelector(".section-title");
  const n = e.querySelector(".script-state");
  const a = e.querySelector(".script-card-meta span:not(.script-state)");
  const r = e.querySelector(".script-card-meta");
  if (!t || !n || !a || !r) return;
  const s = String(n.textContent || "")
    .trim()
    .toLowerCase();
  n.classList.toggle(
    "is-disabled",
    ["disabled", "missing", "pending api", "api error"].includes(s),
  );
  n.classList.toggle(
    "is-pending",
    ["loading", "starting", "pending"].includes(s),
  );
  let c = e.querySelector(".script-card-header");
  if (!c) {
    c = document.createElement("div");
    c.className = "script-card-header";
    t.parentNode.insertBefore(c, t);
    c.append(t, n);
  } else if (n.parentNode !== c) {
    c.appendChild(n);
  }
  let f = e.querySelector(".script-metrics-grid");
  if (!f) {
    f = document.createElement("div");
    f.className = "script-metrics-grid";
    r.insertAdjacentElement("afterend", f);
  }
  f.innerHTML = "";
  const g = String(a.textContent || "")
    .split(" · ")
    .map(scriptMetricFromChunk)
    .filter(Boolean);
  for (const [_, w] of g) {
    const C = document.createElement("div");
    C.className = "script-metric";
    const k = document.createElement("span");
    k.textContent = _;
    const A = document.createElement("strong");
    A.textContent = w;
    if (String(w).toLowerCase().includes("pending"))
      C.classList.add("is-pending");
    if (String(_).toLowerCase().includes("error")) C.classList.add("is-error");
    C.append(k, A);
    f.appendChild(C);
  }
}
function syncScriptsSummary() {
  const e = Array.from(document.querySelectorAll("#scripts-grid .script-card"));
  let t = 0;
  let n = 0;
  let a = 0;
  for (const s of e) {
    const c = String(s.querySelector(".script-state")?.textContent || "")
      .trim()
      .toLowerCase();
    if (["running", "enabled", "scheduled", "maintenance"].includes(c)) t += 1;
    else if (["disabled", "missing", "pending api", "api error"].includes(c))
      a += 1;
    else n += 1;
  }
  const r = (s, c) => {
    const f = document.getElementById(s);
    if (f) f.textContent = String(c);
  };
  r("scripts-summary-total", e.length);
  r("scripts-summary-running", t);
  r("scripts-summary-stopped", n);
  r("scripts-summary-disabled", a);
}
let _scriptsVisualObserver = null;
function syncScriptsVisuals() {
  const e = document.getElementById("scripts-grid");
  if (_scriptsVisualObserver) _scriptsVisualObserver.disconnect();
  document
    .querySelectorAll("#scripts-grid .script-card")
    .forEach(syncScriptCardVisuals);
  syncScriptsSummary();
  if (_scriptsVisualObserver && e) {
    _scriptsVisualObserver.observe(e, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "disabled"],
    });
  }
}
function initScriptsVisualObserver() {
  if (_scriptsVisualObserver) return;
  const e = document.getElementById("scripts-grid");
  if (!e) return;
  _scriptsVisualObserver = new MutationObserver(() => syncScriptsVisuals());
  _scriptsVisualObserver.observe(e, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: ["class", "disabled"],
  });
  syncScriptsVisuals();
}
async function loadScripts() {
  try {
    const e = await api("GET", "/scripts/overview");
    renderSanctuaryScript(e.sanctuary);
    renderGameplayRules(e.gameplay);
    renderPlayerCommandsScript(e.player_commands);
    renderInviteListenerScript(e.invite_listener);
    renderPointsServiceScript(e.points_service);
    renderWeatherCycleScript(e.weather_cycle);
    renderInteractionWatchScript(e.interaction_watch);
    renderSpeciesControlScript(e.species_control);
    renderServerRestartScript(e.server_restart);
    renderSpeciesGroupLimitsScript(e.species_group_limits);
    syncScriptsVisuals();
    filterScripts();
  } catch (e) {
    toast(`Failed to load scripts: ${e.message}`, "error");
  }
}
async function refreshGlobalPendingReview() {
  if (effectiveRole && !canViewRole(effectiveRole(), "admin")) {
    _sanctuaryScript = null;
    updateGlobalPendingReview();
    return;
  }
  try {
    const e = await api("GET", "/scripts/sanctuary", void 0, _serverUrl, {
      logoutOnAuthFailure: false,
    });
    _sanctuaryScript = e || {};
    updateGlobalPendingReview();
    if (document.getElementById("tab-scripts")?.classList.contains("active")) {
      renderSanctuaryScript(e);
    }
  } catch (e) {
    if (e?.status === 401 || e?.status === 403) {
      clientLog("voice", "BACKGROUND_API_AUTH_FAILURE", {
        stage: "global-pending-review",
        category: "auth-failure",
        endpoint: "/scripts/sanctuary",
        status: e.status,
        poll: "global-pending-review",
        source: "global-pending-review",
        selectedServer: currentServer()?.id || currentServer()?.name || "",
        activeTab: _activeTab || "",
        sessionPresent: !!_token,
        accountPresent: !!_identity,
        desiredConnected: _voiceShouldReconnectOnSessionChange?.() === true,
        timestamp: new Date().toISOString(),
        message: String(e?.message || "").slice(0, 180),
      });
    }
    updateGlobalPendingReview();
  }
}
function readSanctuaryScriptForm() {
  const e = parseInt(
    document.getElementById("sanc-script-radius-buffer")?.value || "10000",
    10,
  );
  const t = parseFloat(
    document.getElementById("sanc-script-growth-threshold")?.value || "0.5",
  );
  const n = parseInt(
    document.getElementById("sanc-script-debuff-delay")?.value || "300",
    10,
  );
  const a = parseFloat(
    document.getElementById("sanc-script-cooldown-minutes")?.value || "75",
  );
  const r = parseInt(
    document.getElementById("sanc-script-outside-grace")?.value || "120",
    10,
  );
  const s = parseInt(
    document.getElementById("sanc-script-pressure-interval")?.value || "30",
    10,
  );
  const c = parseInt(
    document.getElementById("sanc-script-stage1-seconds")?.value || "300",
    10,
  );
  const f = parseInt(
    document.getElementById("sanc-script-stage2-seconds")?.value || "600",
    10,
  );
  const g = parseInt(
    document.getElementById("sanc-script-stage3-seconds")?.value || "900",
    10,
  );
  const _ = Number.isFinite(t) ? Math.max(0, Math.min(100, t)) / 100 : 0.5;
  const w = {
    radius_buffer: Number.isFinite(e) ? e : 1e4,
    growth_threshold: _,
    debuff_delay_seconds: Number.isFinite(n) ? n : 300,
    cooldown_seconds: Number.isFinite(a)
      ? Math.round(Math.max(0, Math.min(360, a)) * 60)
      : 4500,
    outside_grace_seconds: Number.isFinite(r) ? r : 120,
    pressure_interval_seconds: Number.isFinite(s) ? s : 30,
    stage1_seconds: Number.isFinite(c) ? c : 300,
    stage2_seconds: Number.isFinite(f) ? f : 600,
    stage3_seconds: Number.isFinite(g) ? g : 900,
    enforce_hypsi: !!document.getElementById("sanc-script-enforce-hypsi")
      ?.checked,
    enforce_troodon: !!document.getElementById("sanc-script-enforce-troodon")
      ?.checked,
    enforce_pteranodon: !!document.getElementById(
      "sanc-script-enforce-pteranodon",
    )?.checked,
    enforce_herrera: !!document.getElementById("sanc-script-enforce-herrera")
      ?.checked,
  };
  for (let C = 1; C <= 3; C++) {
    const k = _sanctuaryStageDebuffs[C] || {};
    for (const A of SANCTUARY_DEBUFF_OPTIONS) {
      const $ = sanctuaryDebuffField(C, A.key);
      if (A.type === "percent") {
        const E = Number(k[A.key] || 0);
        w[$] = Number.isFinite(E) ? Math.max(0, Math.min(50, E)) : 0;
      } else {
        w[$] = k[A.key] === true;
      }
    }
  }
  return w;
}
async function saveSanctuaryScript() {
  try {
    renderSanctuaryScript(
      await api("PATCH", "/scripts/sanctuary", readSanctuaryScriptForm()),
    );
    closeScriptSettings();
    toast("Sanctuary settings submitted for approval", "success");
  } catch (e) {
    toast(`Save failed: ${e.message}`, "error");
  }
}
async function decideSanctuaryScript(e) {
  try {
    renderSanctuaryScript(
      await api("POST", "/scripts/sanctuary/approval", { decision: e }),
    );
    closeSanctuaryReview();
    const t =
      e === "approve" ? "approved" : e === "cancel" ? "cancelled" : "rejected";
    toast(`Sanctuary settings ${t}`, "success");
  } catch (t) {
    toast(`Approval failed: ${t.message}`, "error");
  }
}
async function controlSanctuaryScript(e) {
  try {
    renderSanctuaryScript(
      await api("POST", "/scripts/sanctuary/action", { action: e }),
    );
    toast(`Sanctuary script ${e} sent`, "success");
  } catch (t) {
    toast(`Script control failed: ${t.message}`, "error");
  }
}
async function controlPlayerCommandsScript(e) {
  try {
    renderPlayerCommandsScript(
      await api("POST", "/scripts/player-commands/action", { action: e }),
    );
    toast(`Player Commands ${e} saved for next server restart`, "success");
  } catch (t) {
    toast(`Player Commands control failed: ${t.message}`, "error");
  }
}
async function controlInviteListenerScript(e) {
  try {
    renderInviteListenerScript(
      await api("POST", "/scripts/invite-listener/action", { action: e }),
    );
    toast(`Invite Listener ${e} sent`, "success");
  } catch (t) {
    toast(`Invite Listener control failed: ${t.message}`, "error");
  }
}
async function controlPointsServiceScript(e) {
  try {
    renderPointsServiceScript(
      await api("POST", "/scripts/points-service/action", { action: e }),
    );
    toast(`Points Service ${e} sent`, "success");
  } catch (t) {
    toast(`Points Service control failed: ${t.message}`, "error");
  }
}
async function controlWeatherCycleScript(e) {
  try {
    renderWeatherCycleScript(
      await api("POST", "/scripts/weather-cycle/action", { action: e }),
    );
    toast(`Weather Cycle ${e} sent`, "success");
  } catch (t) {
    toast(`Weather Cycle control failed: ${t.message}`, "error");
  }
}
async function controlInteractionWatchScript(e) {
  try {
    renderInteractionWatchScript(
      await api("POST", "/scripts/interaction-watch/action", { action: e }),
    );
    toast(`Interaction Watch ${e} sent`, "success");
  } catch (t) {
    toast(`Interaction Watch control failed: ${t.message}`, "error");
  }
}
async function controlSpeciesControlScript(e) {
  try {
    renderSpeciesControlScript(
      await api("POST", "/scripts/species-control/action", { action: e }),
    );
    toast(`Species Control ${e} sent`, "success");
  } catch (t) {
    toast(`Species Control control failed: ${t.message}`, "error");
  }
}
async function savePointsServiceConfig() {
  const e = parseInt(
    document.getElementById("points-service-interval")?.value || "300",
    10,
  );
  let t = {};
  for (const n of Array.from(document.querySelectorAll("[data-points-dino]"))) {
    const a = String(n.dataset.pointsDino || "").trim();
    const r = parseInt(n.value || "200", 10);
    if (a) t[a] = Number.isFinite(r) ? r : 200;
  }
  try {
    renderPointsServiceScript(
      await api("PATCH", "/scripts/points-service", {
        interval_seconds: Number.isFinite(e) ? e : 300,
        rewards: t,
      }),
    );
    closePointsServiceSettings();
    toast("Points Service rewards saved", "success");
  } catch (n) {
    toast(`Points Service save failed: ${n.message}`, "error");
  }
}
async function saveWeatherCycleConfig() {
  const e = parseInt(
    document.getElementById("weather-cycle-min-duration")?.value || "1800",
    10,
  );
  const t = parseInt(
    document.getElementById("weather-cycle-max-duration")?.value || "2700",
    10,
  );
  const n = parseInt(
    document.getElementById("weather-cycle-reapply-seconds")?.value || "1800",
    10,
  );
  const a = {};
  for (const r of Array.from(
    document.querySelectorAll("[data-weather-preset]"),
  )) {
    const s = String(r.dataset.weatherPreset || "").trim();
    const c = parseInt(r.value || "0", 10);
    if (s) a[s] = Number.isFinite(c) ? c : 0;
  }
  try {
    renderWeatherCycleScript(
      await api("PATCH", "/scripts/weather-cycle", {
        min_duration_seconds: Number.isFinite(e) ? e : 1800,
        max_duration_seconds: Number.isFinite(t) ? t : 2700,
        reapply_enabled: !!document.getElementById(
          "weather-cycle-reapply-enabled",
        )?.checked,
        reapply_seconds: Number.isFinite(n) ? n : 1800,
        weights: a,
      }),
    );
    closeWeatherCycleSettings();
    toast("Weather Cycle settings saved", "success");
  } catch (r) {
    toast(`Weather Cycle save failed: ${r.message}`, "error");
  }
}
async function saveSpeciesControlConfig() {
  const e = parseInt(
    document.getElementById("species-control-interval")?.value || "30",
    10,
  );
  const t = parseFloat(
    document.getElementById("species-control-baby-min")?.value || "0.01",
  );
  const n = parseFloat(
    document.getElementById("species-control-baby-max")?.value || "0.09",
  );
  const a = parseFloat(
    document.getElementById("species-control-baby-trigger")?.value || "0.25",
  );
  const r = parseFloat(
    document.getElementById("species-control-cull-cooldown")?.value || "300",
  );
  let s = {};
  try {
    s = JSON.parse(
      document.getElementById("species-control-limits-json")?.value || "{}",
    );
  } catch (c) {
    toast("Species limits must be valid JSON", "error");
    return;
  }
  try {
    renderSpeciesControlScript(
      await api("PATCH", "/scripts/species-control", {
        check_interval_seconds: Number.isFinite(e) ? e : 30,
        limits: s,
        baby_growth_min: Number.isFinite(t) ? t : 0.01,
        baby_growth_max: Number.isFinite(n) ? n : 0.09,
        baby_overflow_trigger: Number.isFinite(a) ? a : 0.25,
        baby_cull_cooldown_seconds: Number.isFinite(r) ? r : 300,
      }),
    );
    closeSpeciesControlSettings();
    toast("Species Control settings saved", "success");
  } catch (c) {
    toast(`Species Control save failed: ${c.message}`, "error");
  }
}
async function saveServerRestartConfig() {
  const e = String(document.getElementById("server-restart-times")?.value || "")
    .split(",")
    .map((a) => a.trim())
    .filter(Boolean);
  const t = parseInt(
    document.getElementById("server-restart-hold-minutes")?.value || "5",
    10,
  );
  const n = {};
  for (const a of [10, 5, 1, 0]) {
    n[String(a)] = String(
      document.getElementById(`server-restart-warning-${a}`)?.value || "",
    ).trim();
  }
  try {
    renderServerRestartScript(
      await api("PATCH", "/scripts/server-restart", {
        enabled: !!document.getElementById("server-restart-enabled")?.checked,
        restart_times: e,
        warning_minutes: [10, 5, 1],
        hold_seconds: (Number.isFinite(t) ? t : 5) * 60,
        warning_messages: n,
      }),
    );
    closeServerRestartSettings();
    toast("Server restart schedule saved", "success");
  } catch (a) {
    toast(`Server restart save failed: ${a.message}`, "error");
  }
}
async function toggleServerRestartSkip() {
  const e = _serverRestartScript?.status?.skip_next
    ? "cancel-skip"
    : "skip-next";
  try {
    renderServerRestartScript(
      await api("POST", "/scripts/server-restart/action", { action: e }),
    );
    toast(
      e === "skip-next"
        ? "Next scheduled restart skipped"
        : "Restart skip cancelled",
      "success",
    );
  } catch (t) {
    toast(`Server restart action failed: ${t.message}`, "error");
  }
}
function openScriptSettings() {
  document.getElementById("script-settings-modal")?.classList.remove("hidden");
}
function closeScriptSettings() {
  document.getElementById("script-settings-modal")?.classList.add("hidden");
}
function openGameplayRulesSettings() {
  document.getElementById("gameplay-rules-modal")?.classList.remove("hidden");
}
function closeGameplayRulesSettings() {
  document.getElementById("gameplay-rules-modal")?.classList.add("hidden");
}
function openPointsServiceSettings() {
  renderPointsServiceScript(_pointsServiceScript || {});
  document.getElementById("points-service-modal")?.classList.remove("hidden");
}
function closePointsServiceSettings() {
  document.getElementById("points-service-modal")?.classList.add("hidden");
}
function openWeatherCycleSettings() {
  renderWeatherCycleScript(_weatherCycleScript || {});
  document.getElementById("weather-cycle-modal")?.classList.remove("hidden");
}
function closeWeatherCycleSettings() {
  document.getElementById("weather-cycle-modal")?.classList.add("hidden");
}
function openSpeciesControlSettings() {
  renderSpeciesControlScript(_speciesControlScript || {});
  document.getElementById("species-control-modal")?.classList.remove("hidden");
}
function closeSpeciesControlSettings() {
  document.getElementById("species-control-modal")?.classList.add("hidden");
}
function openServerRestartSettings() {
  renderServerRestartScript(_serverRestartScript || {});
  document.getElementById("server-restart-modal")?.classList.remove("hidden");
}
function closeServerRestartSettings() {
  document.getElementById("server-restart-modal")?.classList.add("hidden");
}
function openSpeciesGroupLimitsSettings() {
  renderSpeciesGroupLimitsScript(_speciesGroupLimitsScript || {});
  document
    .getElementById("species-group-limits-modal")
    ?.classList.remove("hidden");
}
function closeSpeciesGroupLimitsSettings() {
  document
    .getElementById("species-group-limits-modal")
    ?.classList.add("hidden");
}
async function openAppSettings() {
  const e = document.getElementById("app-settings-modal");
  const t = document.getElementById("close-action-select");
  const n = document.getElementById("voice-overlay-enabled");
  const a = document.getElementById("hardware-acceleration-disabled");
  const r = document.getElementById("map-overlay-shortcut-input");
  const s = document.getElementById("map-overlay-lock-shortcut-input");
  const c = document.getElementById("map-overlay-locked");
  if (!e || !t || !n) return;
  const [f, g, _, w, C, k] = await Promise.all([
    window.electronAPI.loadConfig().catch(() => ({})),
    window.electronAPI.getCloseAction().catch(() => "tray"),
    window.electronAPI.getVoiceOverlayEnabled().catch(() => true),
    window.electronAPI.getVoiceOverlayStatus().catch(() => null),
    window.electronAPI.getHardwareAccelerationDisabled
      ? window.electronAPI.getHardwareAccelerationDisabled().catch(() => false)
      : Promise.resolve(false),
    window.electronAPI.getMapOverlayLocked
      ? window.electronAPI.getMapOverlayLocked().catch(() => false)
      : Promise.resolve(false),
  ]);
  t.value = g === "quit" ? "quit" : "tray";
  n.checked = _ !== false;
  if (a) a.checked = C === true || f.hardwareAccelerationDisabled === true;
  _mapOverlayLocked = k === true || f.mapOverlayLocked === true;
  if (c) c.checked = _mapOverlayLocked;
  if (r)
    r.value = mapOverlayShortcutDisplay(f.mapOverlayShortcut || "Ctrl+Shift+M");
  if (s)
    s.value = mapOverlayShortcutDisplay(
      f.mapOverlayLockShortcut || "Ctrl+Shift+L",
      "Ctrl+Shift+L",
    );
  bindMapOverlayShortcutRecorder();
  renderVoiceOverlayStatus(w);
  e.classList.remove("hidden");
}
function renderVoiceOverlayStatus(e) {
  const t = document.getElementById("voice-overlay-status");
  if (!t) return;
  if (!e) {
    t.textContent = "Overlay status is unavailable.";
    return;
  }
  const n = [e.reason, e.process, e.title].filter(Boolean);
  t.textContent = n.join(" | ") || "Overlay status is unavailable.";
}
function closeAppSettings() {
  document.getElementById("app-settings-modal")?.classList.add("hidden");
}
function mapOverlayShortcutFromKeyEvent(e) {
  const t = String(e.key || "").trim();
  if (!t || ["Control", "Shift", "Alt", "Meta"].includes(t)) return "";
  const n = [];
  if (e.ctrlKey) n.push("Ctrl");
  if (e.metaKey) n.push("Meta");
  if (e.altKey) n.push("Alt");
  if (e.shiftKey) n.push("Shift");
  let a = t.length === 1 ? t.toUpperCase() : t;
  if (a === " ") a = "Space";
  if (a === "ArrowUp") a = "Up";
  if (a === "ArrowDown") a = "Down";
  if (a === "ArrowLeft") a = "Left";
  if (a === "ArrowRight") a = "Right";
  if (a === "Escape") a = "Esc";
  n.push(a);
  return n.join("+");
}
function mapOverlayShortcutDisplay(e, t = "Ctrl+Shift+M") {
  return String(e || t)
    .replace(/CommandOrControl/gi, "Ctrl")
    .replace(/Control/gi, "Ctrl")
    .replace(/Escape/gi, "Esc");
}
function bindMapOverlayShortcutRecorder() {
  [
    ["map-overlay-shortcut-input", "Ctrl+Shift+M"],
    ["map-overlay-lock-shortcut-input", "Ctrl+Shift+L"],
  ].forEach(([e, t]) => {
    const n = document.getElementById(e);
    if (!n || n.dataset.bound === "true") return;
    n.dataset.bound = "true";
    n.addEventListener("focus", () => {
      n.dataset.previousValue = n.value || t;
      n.value = "Press shortcut...";
      n.classList.add("is-recording");
    });
    n.addEventListener("blur", () => {
      if (n.value === "Press shortcut...")
        n.value = n.dataset.previousValue || t;
      n.classList.remove("is-recording");
    });
    n.addEventListener("keydown", (a) => {
      a.preventDefault();
      a.stopPropagation();
      if (a.key === "Backspace" || a.key === "Delete") {
        n.value = t;
        return;
      }
      const r = mapOverlayShortcutFromKeyEvent(a);
      if (r) {
        n.value = r;
        n.blur();
      }
    });
  });
}
async function saveAppSettings() {
  const e = document.getElementById("close-action-select");
  const t = document.getElementById("voice-overlay-enabled");
  const n = document.getElementById("hardware-acceleration-disabled");
  const a = document.getElementById("map-overlay-shortcut-input");
  const r = document.getElementById("map-overlay-lock-shortcut-input");
  const s = document.getElementById("map-overlay-locked");
  const c = await window.electronAPI.loadConfig().catch(() => ({}));
  const f = e?.value === "quit" ? "quit" : "tray";
  _voiceOverlayEnabled = t?.checked !== false;
  const g = n?.checked === true;
  _mapOverlayLocked = s?.checked === true;
  const [, , , , _, w] = await Promise.all([
    window.electronAPI.setCloseAction(f),
    window.electronAPI.setVoiceOverlayEnabled(_voiceOverlayEnabled),
    window.electronAPI.setHardwareAccelerationDisabled?.(g) ||
      window.electronAPI.saveConfig({ hardwareAccelerationDisabled: g }),
    window.electronAPI.setMapOverlayLocked?.(_mapOverlayLocked) ||
      window.electronAPI.saveConfig({ mapOverlayLocked: _mapOverlayLocked }),
    window.electronAPI.setMapOverlayShortcut(a?.value || "Ctrl+Shift+M"),
    window.electronAPI.setMapOverlayLockShortcut?.(
      r?.value || "Ctrl+Shift+L",
    ) ||
      window.electronAPI.saveConfig({
        mapOverlayLockShortcut: r?.value || "Ctrl+Shift+L",
      }),
  ]);
  _voiceOverlaySync?.();
  closeAppSettings();
  const C = _ === true || _?.ok !== false;
  const k = w === true || w?.ok !== false;
  const A = (c.hardwareAccelerationDisabled === true) !== g;
  const $ = A
    ? "App settings saved. Restart Bosch Island to apply hardware acceleration changes."
    : "App settings saved";
  const E = !C
    ? mapOverlayShortcutDisplay(_?.accelerator || a?.value || "Ctrl+Shift+M")
    : mapOverlayShortcutDisplay(
        w?.accelerator || r?.value || "Ctrl+Shift+L",
        "Ctrl+Shift+L",
      );
  toast(
    C && k ? $ : `Settings saved, but ${E} is already in use.`,
    C && k ? "success" : "error",
  );
}
function addGameplayGroupLimit() {
  const e = document.getElementById("gameplay-group-species");
  const t = document.getElementById("gameplay-group-limit");
  const n = String(e?.value || "").trim();
  const a = parseInt(t?.value || "1", 10);
  if (!n) return;
  _gameplayGroupLimits = _gameplayGroupLimits.filter(
    (r) => r.species.toLowerCase() !== n.toLowerCase(),
  );
  _gameplayGroupLimits.push({
    species: n,
    limit: Number.isFinite(a) ? Math.max(1, Math.min(100, a)) : 1,
  });
  _gameplayGroupLimits.sort((r, s) => r.species.localeCompare(s.species));
  renderGameplaySpeciesSelect();
  renderGameplayGroupLimitRows();
}
async function saveGameplayRules() {
  try {
    const e = Array.from(
      document.querySelectorAll(
        '#gameplay-mutation-list input[type="checkbox"]',
      ),
    )
      .filter((n) => !n.checked)
      .map((n) => String(n.dataset.mutationName || "").trim())
      .filter(Boolean);
    const t = {
      enabled: !!document.getElementById("gameplay-rules-enabled")?.checked,
      mutations_enabled: !!document.getElementById("gameplay-mutations-enabled")
        ?.checked,
      disabled_mutations: e,
      group_limits_enabled: !!document.getElementById(
        "gameplay-group-limits-enabled",
      )?.checked,
      group_limit_mode: "native",
      mixed_groups_enabled: !!document.getElementById(
        "gameplay-mixed-groups-enabled",
      )?.checked,
      mixed_group_limit: Math.max(
        1,
        Math.min(
          100,
          parseInt(
            document.getElementById("gameplay-mixed-group-limit")?.value || "8",
            10,
          ) || 8,
        ),
      ),
      group_limits: _gameplayGroupLimits.map((n) => ({
        species: n.species,
        limit: Math.max(1, Math.min(100, parseInt(n.limit || 1, 10) || 1)),
      })),
    };
    renderGameplayRules(await api("PATCH", "/gameplay/rules", t));
    closeGameplayRulesSettings();
    toast("Gameplay rules saved", "success");
  } catch (e) {
    toast(`Gameplay rules save failed: ${e.message}`, "error");
  }
}
async function saveSpeciesGroupLimitsConfig() {
  try {
    const e = parseInt(
      document.getElementById("species-group-limits-interval")?.value || "5000",
      10,
    );
    const t = _speciesGroupLimitRows
      .map((n) => ({
        species: String(n.species || "").trim(),
        limit: Math.max(1, Math.min(100, parseInt(n.limit || 1, 10) || 1)),
      }))
      .filter((n) => n.species);
    renderSpeciesGroupLimitsScript(
      await api("PATCH", "/scripts/species-group-limits", {
        enabled: !!document.getElementById("species-group-limits-enabled")
          ?.checked,
        interval_ms: Number.isFinite(e) ? Math.max(1e3, Math.min(6e4, e)) : 5e3,
        limits: t,
      }),
    );
    closeSpeciesGroupLimitsSettings();
    toast("Species group limits saved", "success");
  } catch (e) {
    toast(`Species group limits save failed: ${e.message}`, "error");
  }
}
function filterScripts() {
  const e = (document.getElementById("scripts-search-input")?.value || "")
    .trim()
    .toLowerCase();
  const t = Array.from(document.querySelectorAll("#scripts-grid .script-card"));
  let n = 0;
  for (const a of t) {
    const r = String(a.dataset.scriptTitle || "").toLowerCase();
    const s = !e || r.includes(e);
    a.classList.toggle("hidden", !s);
    if (s) n += 1;
  }
  document.getElementById("scripts-empty")?.classList.toggle("hidden", n > 0);
}
function playerHomeSetMode(e, t = false) {
  document.getElementById("player-home-view")?.classList.toggle("hidden", !e);
  document
    .getElementById("full-changelog-view")
    ?.classList.toggle("hidden", !t);
}
function loadHome(e = {}) {
  const t = effectiveRole() === "player";
  if (!t || e.fullChangelog) {
    playerHomeSetMode(false, true);
    loadChangelog();
    return;
  }
  playerHomeSetMode(true, false);
  refreshPlayerHome();
}
function playerHomeValue(e, t = null) {
  return e && e.status === "fulfilled" ? e.value : t;
}
function playerHomePct(e) {
  const t = Number(e);
  if (!Number.isFinite(t)) return "-";
  const n = t <= 1 ? t * 100 : t;
  return `${Math.max(0, Math.min(100, Math.round(n)))}%`;
}
function currentSteamId() {
  return String(
    _identity?.steam || _identity?.steam_id || _identity?.steamId || "",
  ).trim();
}
function playerHomeOwnOnlineRow(e) {
  const t = normalizePlayersResponse(e || []);
  const n = currentSteamId();
  const a = String(_identity?.name || _identity?.display_name || "")
    .trim()
    .toLowerCase();
  return (
    t.find((r) => n && String(r.steam || r.steam_id || "").trim() === n) ||
    t.find(
      (r) =>
        a &&
        String(r.name || r.display_name || "")
          .trim()
          .toLowerCase() === a,
    ) ||
    null
  );
}
function mergePlayerHomePosition(e, t) {
  if (!t) return e || {};
  const n = { ...(e || {}) };
  for (const [a, r] of Object.entries({
    dino_class: ["dino_class", "dino", "species"],
    growth: ["growth", "growth_percent"],
    health: ["health"],
    stamina: ["stamina"],
    hunger: ["hunger"],
    thirst: ["thirst"],
  })) {
    if (n[a] != null && n[a] !== "") continue;
    for (const s of r) {
      if (t[s] != null && t[s] !== "") {
        n[a] = t[s];
        break;
      }
    }
  }
  return n;
}
function mergePlayerHomeVitals(e, t) {
  if (!t || typeof t !== "object") return e || {};
  return mergePlayerHomePosition(e, t);
}
function playerHomeVoiceLabel(e) {
  const t = String(e || "").trim();
  return /^connected\b/i.test(t) ? "Connected" : "Not connected";
}
function playerHomeMapLabel(e) {
  const t = String(e || "").trim();
  if (!t || /^map unavailable$/i.test(t)) return "Gateway";
  if (/^the\s+gateway$/i.test(t) || /^gateway$/i.test(t) || /^isle$/i.test(t))
    return "Gateway";
  return t;
}
function playerHomeDetailRows(e) {
  return e
    .map((t) => {
      const n = t.pct && t.value !== "-";
      return `
      <div class="player-home-detail-row">
        <span>${escHtml(t.label)}</span>
        <strong>${escHtml(t.value)}</strong>
        ${n ? `<em style="--value:${escHtml(t.value)}"></em>` : ""}
      </div>
    `;
    })
    .join("");
}
function playerHomeUpdateRows(e) {
  const t = Array.isArray(e) ? e.slice(0, 5) : [];
  if (!t.length)
    return '<div class="changelog-empty">No updates posted yet.</div>';
  return t
    .map((n) => {
      const a = n.category || "update";
      const r = _CHANGELOG_TAG_LABELS[a] || "Update";
      const s = String(n.body || "").trim();
      const c = s.length > 118 ? `${s.slice(0, 118)}...` : s;
      return `
      <div class="player-home-update-row">
        <span class="changelog-tag changelog-tag-${escHtml(a)}">${escHtml(r)}</span>
        <div>
          <strong>${escHtml(n.title || "Bosch Island update")}</strong>
          ${c ? `<p>${escHtml(c)}</p>` : ""}
        </div>
        <time>${escHtml(_fmtChangelogDate(n.ts || Date.now() / 1e3))}</time>
      </div>
    `;
    })
    .join("");
}
function playerUpdatesModalRows(e) {
  const t = Array.isArray(e) ? e : [];
  if (!t.length)
    return '<div class="changelog-empty">No updates posted yet.</div>';
  return t
    .map((n) => {
      const a = n.category || "update";
      const r = _CHANGELOG_TAG_LABELS[a] || "Update";
      return `
      <article class="player-updates-modal-row">
        <div>
          <span class="changelog-tag changelog-tag-${escHtml(a)}">${escHtml(r)}</span>
          <time>${escHtml(_fmtChangelogDate(n.ts || Date.now() / 1e3))}</time>
        </div>
        <strong>${escHtml(n.title || "Bosch Island update")}</strong>
        ${n.body ? `<p>${escHtml(n.body)}</p>` : ""}
      </article>
    `;
    })
    .join("");
}
async function openPlayerUpdatesModal() {
  const e = document.getElementById("player-updates-modal");
  const t = document.getElementById("player-updates-modal-list");
  if (!e || !t) return;
  e.classList.remove("hidden");
  t.innerHTML = '<div class="changelog-empty">Loading updates...</div>';
  try {
    const n = await api("GET", "/changelog");
    _changelogLatest = n || [];
    t.innerHTML = playerUpdatesModalRows(_changelogLatest);
    updateChangelogBadge();
  } catch (n) {
    t.innerHTML = '<div class="changelog-empty">Could not load updates.</div>';
  }
}
function closePlayerUpdatesModal() {
  document.getElementById("player-updates-modal")?.classList.add("hidden");
}
function dailyRewardPoints(e) {
  const t = Number(e);
  return Number.isFinite(t) ? t.toLocaleString() : "-";
}
function applyDailyRewardVisualState(e) {
  const t = ["is-ready", "is-claimed", "is-waiting", "is-warning"];
  const n = `is-${e}`;
  document
    .querySelectorAll(".daily-reward-card-status, .daily-reward-card-today")
    .forEach((r) => {
      t.forEach((s) => r.classList.remove(s));
      r.classList.add(n);
    });
  const a = document.querySelector(".daily-reward-info-strip");
  if (a) {
    a.classList.toggle("is-warning", e === "warning");
    a.classList.toggle("is-claimed", e === "claimed");
  }
}
function renderDailyReward(e = {}) {
  const t = e.status && typeof e.status === "object" ? e.status : e;
  const n = currentServer();
  const a = Number(t.streak ?? 0);
  const r = Number(t.next_streak ?? Math.min(7, a + 1));
  const s = Number(t.reward_amount ?? 0);
  const c = Number(t.supporter_bonus ?? 0);
  const f = !!t.already_claimed;
  const g = !!t.can_claim_off_server;
  const _ = !!t.server_online;
  const w = String(t.server_dino || "").trim();
  const C = w ? formatDinoClass(w) : "";
  const k = Number(t.hours_until_next ?? 0);
  const A = g || _;
  const $ = Number.isFinite(a) ? `${a} ${a === 1 ? "DAY" : "DAYS"}` : "-";
  setDashboardText("daily-reward-streak", $);
  setDashboardText(
    "daily-reward-amount",
    s ? `+${dailyRewardPoints(s)} POINTS` : "-",
  );
  setDashboardText(
    "daily-reward-server",
    n?.name || n?.description || "Bosch Island",
  );
  setDashboardText("daily-reward-map", GATEWAY_MAP_META.name || "Gateway");
  setDashboardText("daily-reward-dino", C || (_ ? "In Game" : "Not Detected"));
  setDashboardText(
    "daily-reward-online-state",
    _
      ? "Your current server sees your live character."
      : "Join a Bosch Island server, then refresh this page.",
  );
  const E = document.getElementById("daily-reward-bonus");
  if (E) {
    E.classList.toggle("hidden", !(c > 0));
    E.textContent =
      c > 0 ? `Supporter bonus +${dailyRewardPoints(c)} points` : "";
  }
  let R = "You must be in-game on a Bosch Island server to claim.";
  if (g) {
    R = "Level 3 supporter perk active: you can claim without being in-game.";
  } else if (_) {
    const ne = C ? ` as ${C}` : "";
    R = `Detected in-game${ne}. Ready to claim.`;
  }
  if (f) {
    R = "You've already claimed today's reward.";
  }
  setDashboardText("daily-reward-requirement", R);
  const U = document.getElementById("daily-reward-claim-btn");
  if (U) {
    U.disabled = f || !A;
    U.textContent = f ? "Claimed Today" : "Claim Reward";
  }
  let V = "waiting";
  let ee = A ? "Ready to claim" : "Not eligible";
  if (f && k > 0) {
    V = "claimed";
    ee = `Claimed today. Next reward in ${k}h.`;
  } else if (f) {
    V = "claimed";
    ee = "Claimed today. Next reward unlocks tomorrow.";
  } else if (A) {
    V = "ready";
  }
  setDashboardText("daily-reward-status", ee);
  let Y = "NOT ELIGIBLE";
  if (f) {
    Y = "CLAIMED TODAY";
  } else if (A) {
    Y = "READY TO CLAIM";
  }
  setDashboardText("daily-reward-claim-state", Y);
  applyDailyRewardVisualState(V);
  setDashboardText("daily-reward-info-title", f ? "Status" : "How It Works");
  setDashboardText(
    "daily-reward-message",
    f
      ? "Your streak has been saved for today. Come back tomorrow to continue it."
      : `${R} Streaks reset if you miss a day; day 7 rewards repeat while active.`,
  );
  const Z = Array.isArray(t.tiers) ? t.tiers : [];
  const z = document.getElementById("daily-reward-tiers");
  if (z) {
    z.innerHTML = Z.length
      ? Z.map((ne) => {
          const ue = ["daily-reward-tier"];
          if (ne.completed) ue.push("completed");
          if (ne.current) ue.push("current");
          if (ne.locked) ue.push("locked");
          let Me = "Completed";
          if (ne.current) {
            Me = "Current";
          } else if (ne.locked) {
            Me = "Locked";
          }
          return `
        <div class="${ue.join(" ")}">
          ${ne.completed ? "<em>Claimed</em>" : ""}
          <strong>Day ${escHtml(ne.day ?? "")}</strong>
          <span>${dailyRewardPoints(ne.points)}</span>
          <small>${Me}</small>
        </div>
      `;
        }).join("")
      : '<div class="changelog-empty">No reward tiers available.</div>';
  }
}
async function loadDailyReward({ silent: e = false } = {}) {
  if (!canUseProtectedApi()) return;
  if (!e) {
    setDashboardText("daily-reward-status", "Checking your claim window...");
    setDashboardText("daily-reward-claim-state", "CHECKING");
    setDashboardText("daily-reward-info-title", "Status");
    setDashboardText(
      "daily-reward-message",
      "Loading your current streak and reward eligibility.",
    );
    applyDailyRewardVisualState("waiting");
  }
  try {
    const t = await api("GET", "/daily-reward/status", void 0, _serverUrl, {
      logoutOnAuthFailure: false,
    });
    renderDailyReward(t);
  } catch (t) {
    const n = t.message || "Could not load daily reward status.";
    const a = n.toLowerCase().includes("rate limit");
    setDashboardText("daily-reward-status", n);
    setDashboardText(
      "daily-reward-claim-state",
      a ? "PLEASE WAIT" : "UNAVAILABLE",
    );
    setDashboardText("daily-reward-requirement", n);
    setDashboardText("daily-reward-info-title", "Status");
    setDashboardText(
      "daily-reward-message",
      t.message || "Could not load daily reward status.",
    );
    applyDailyRewardVisualState("warning");
    const r = document.getElementById("daily-reward-claim-btn");
    if (r) {
      r.disabled = true;
      r.textContent = "Claim Reward";
    }
  }
}
async function claimDailyReward() {
  if (!canUseProtectedApi()) return;
  const e = document.getElementById("daily-reward-claim-btn");
  let t = false;
  if (e) {
    e.disabled = true;
    e.textContent = "Claiming...";
  }
  try {
    const n = await api("POST", "/daily-reward/claim", void 0, _serverUrl, {
      logoutOnAuthFailure: false,
    });
    if (n?.success) {
      t = true;
      toast(n.message || "Daily reward claimed.");
    } else {
      toast(n?.message || "Unable to claim daily reward.", "error");
    }
  } catch (n) {
    toast(n.message || "Daily reward claim failed.", "error");
  } finally {
    try {
      await loadDailyReward({ silent: true });
    } finally {
      if (e && e.textContent === "Claiming...") {
        e.disabled = t;
        e.textContent = t ? "Claimed Today" : "Claim Reward";
      }
    }
  }
}
function renderPlayerHome(e = {}) {
  const t = currentServer();
  const n = e.publicStatus || {};
  const a = e.storage || {};
  const r = e.mapAccess || _mapTrackerAccess || {};
  const s = e.position || {};
  const c = Array.isArray(a.slots) ? a.slots : [];
  const f = Number(a.slots_used ?? c.filter((ne) => ne.filled).length ?? 0);
  const g = Number(a.slots_total ?? c.length ?? 0);
  const _ = Number(a.points ?? r.points ?? 0);
  const w =
    formatDinoClass(s.dino_class || s.dino || s.species || "") || "Not in-game";
  const C = playerHomePct(s.growth ?? s.growth_percent);
  const k = !!r.owned;
  const A = playerHomeVoiceLabel(
    document.getElementById("voice-status-text")?.textContent,
  );
  const $ = Number(n.player_count);
  const E = Number(n.max_players);
  const R = n.name || t?.name || t?.description || "Bosch Island";
  const U = playerHomeMapLabel(n.map || n.map_name || GATEWAY_MAP_META.name);
  const V = n.stale ? "Status stale" : "Online";
  setDashboardText("player-home-name", accountDisplayName(_identity));
  setDashboardText("player-home-server", R);
  setDashboardText("player-home-map", U);
  setDashboardText("player-home-status", V);
  setDashboardText(
    "command-players",
    Number.isFinite($) && Number.isFinite(E) ? `${$} / ${E}` : "-",
  );
  setDashboardText("command-fps", "-");
  setDashboardText("command-cpu", "-");
  setDashboardText("command-gpu", "-");
  setDashboardText("command-lat", "-");
  updateCommandTelemetryVisibility();
  setDashboardText("player-stat-dino", w);
  setDashboardText(
    "player-stat-growth",
    C === "-" ? "Growth unavailable" : `${C} Growth`,
  );
  setDashboardText(
    "player-stat-storage",
    `${Number.isFinite(f) ? f : 0} / ${Number.isFinite(g) ? g : 0}`,
  );
  setDashboardText(
    "player-stat-points",
    Number.isFinite(_) ? _.toLocaleString() : "-",
  );
  setDashboardText("player-stat-map", k ? "Unlocked" : "Locked");
  setDashboardText(
    "player-stat-map-note",
    k
      ? "Available on supported servers"
      : `${mapTrackerCostLabel()} points to unlock`,
  );
  setDashboardText("player-stat-voice", A);
  setDashboardText(
    "player-stat-voice-note",
    A === "Connected" ? "Microphone ready" : "Voice disconnected",
  );
  const ee = document.getElementById("player-home-dino-details");
  if (ee) {
    ee.innerHTML = playerHomeDetailRows([
      { label: "Species", value: w },
      { label: "Growth", value: C === "-" ? "Unavailable" : C, pct: C !== "-" },
      {
        label: "Health",
        value: playerHomePct(s.health),
        pct: Number.isFinite(Number(s.health)),
      },
      {
        label: "Stamina",
        value: playerHomePct(s.stamina),
        pct: Number.isFinite(Number(s.stamina)),
      },
      {
        label: "Hunger",
        value: playerHomePct(s.hunger),
        pct: Number.isFinite(Number(s.hunger)),
      },
      {
        label: "Thirst",
        value: playerHomePct(s.thirst),
        pct: Number.isFinite(Number(s.thirst)),
      },
      {
        label: "Prime Status",
        value: s.prime?.is_prime ? "Prime" : "Unavailable",
      },
    ]);
  }
  const Y = document.getElementById("player-home-server-info");
  if (Y) {
    Y.innerHTML = [
      ["Server Name", R],
      ["Map", U],
      [
        "Players",
        Number.isFinite($) && Number.isFinite(E) ? `${$} / ${E}` : "-",
      ],
      ["Status", V],
    ]
      .map(
        ([ne, ue]) =>
          `<div><span>${escHtml(ne)}</span><strong>${escHtml(ue)}</strong></div>`,
      )
      .join("");
  }
  const Z = document.getElementById("player-home-storage-summary");
  if (Z) {
    const ne = c.filter((ue) => ue.filled).slice(0, 3);
    Z.innerHTML = `
      <div class="player-home-storage-metrics">
        <div><strong>${Number.isFinite(f) ? f : 0} / ${Number.isFinite(g) ? g : 0}</strong><span>Slots Used</span></div>
        <div><strong>${storageNumber(a.prime_count || 0)}</strong><span>Prime Dinosaurs</span></div>
        <div><strong>${Number.isFinite(_) ? _.toLocaleString() : "-"}</strong><span>Points</span></div>
      </div>
      <div class="player-home-storage-list">
        ${ne.length ? ne.map((ue) => `<span>${escHtml(formatDinoClass(ue.dino_class) || "Stored Dinosaur")} <small>${escHtml(storagePct(ue.vitals?.growth))}</small></span>`).join("") : "<span>No dinosaurs stored yet.</span>"}
      </div>
    `;
  }
  const z = document.getElementById("player-home-updates");
  if (z) z.innerHTML = playerHomeUpdateRows(e.changelog || []);
}
async function refreshPlayerHome() {
  if (!canUseProtectedApi()) return;
  setDashboardText("player-home-name", accountDisplayName(_identity));
  const e = currentSteamId();
  const t = e && hasServerRole("admin");
  const [n, a, r, s, c, f, g] = await Promise.allSettled([
    api("GET", "/storage", void 0, _serverUrl, { logoutOnAuthFailure: false }),
    loadMapTrackerAccess({ silent: true }),
    api("GET", "/voice/my-position", void 0, _serverUrl, {
      logoutOnAuthFailure: false,
    }).catch(() =>
      api("GET", "/map-tracker/my-position", void 0, _serverUrl, {
        logoutOnAuthFailure: false,
      }),
    ),
    api("GET", "/server/public-status", void 0, _serverUrl, {
      logoutOnAuthFailure: false,
    }),
    api("GET", "/changelog", void 0, _serverUrl, {
      logoutOnAuthFailure: false,
    }),
    api("GET", "/players/online", void 0, _serverUrl, {
      logoutOnAuthFailure: false,
    }),
    t
      ? api("GET", `/player/${e}/vitals`, void 0, _serverUrl, {
          logoutOnAuthFailure: false,
        })
      : Promise.resolve(null),
  ]);
  const _ = playerHomeValue(n, _storageSnapshot || {});
  const w = playerHomeValue(a, _mapTrackerAccess || {});
  const C = f.status === "fulfilled" ? playerHomeOwnOnlineRow(f.value) : null;
  const k = mergePlayerHomeVitals(
    mergePlayerHomePosition(playerHomeValue(r, {}), C),
    playerHomeValue(g, null),
  );
  const A = playerHomeValue(s, {});
  const $ = playerHomeValue(c, []);
  if (n.status === "fulfilled") _storageSnapshot = _;
  if (a.status === "fulfilled") _mapTrackerAccess = w;
  renderPlayerHome({
    storage: _,
    mapAccess: w,
    position: k,
    publicStatus: A,
    changelog: $,
  });
}
function _escHtml(e) {
  return String(e ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function _fmtChangelogDate(e) {
  const t = new Date(e * 1e3);
  return t.toLocaleDateString(void 0, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
const _CHANGELOG_TAG_LABELS = {
  update: "Update",
  feature: "Feature",
  fix: "Fix",
  improvement: "Improvement",
  notice: "Notice",
};
let _changelogLatest = [];
let _changelogPollTimer = null;
function _changelogSeenIds() {
  try {
    return new Set(JSON.parse(localStorage.getItem("cl_seen") || "[]"));
  } catch {
    return new Set();
  }
}
function _markChangelogSeen(e) {
  try {
    localStorage.setItem("cl_seen", JSON.stringify([...e]));
  } catch {}
}
function _countUnseenChangelog(e) {
  if (!e || e.length === 0) return 0;
  const t = Date.now() / 1e3;
  const n = _changelogSeenIds();
  return e.filter((a) => t - (a.ts || 0) < 86400 && !n.has(a.id)).length;
}
function updateChangelogBadge() {
  const e = document.getElementById("nav-home-badge");
  if (!e) return;
  const t = _countUnseenChangelog(_changelogLatest);
  if (t > 0) {
    e.textContent = t;
    e.classList.remove("hidden");
  } else {
    e.classList.add("hidden");
  }
}
function startChangelogPoll() {
  if (_changelogPollTimer) return;
  _changelogPollTimer = setInterval(async () => {
    if (document.getElementById("tab-home")?.classList.contains("active"))
      return;
    try {
      const e = await api("GET", "/changelog", void 0, _serverUrl, {
        logoutOnAuthFailure: false,
      });
      _changelogLatest = e || [];
      updateChangelogBadge();
    } catch (e) {
      if (e?.status === 401 || e?.status === 403) {
        clientLog("voice", "BACKGROUND_API_AUTH_FAILURE", {
          stage: "changelog-poll",
          category: "auth-failure",
          endpoint: "/changelog",
          status: e.status,
          poll: "changelog-poll",
          source: "changelog-poll",
          selectedServer: currentServer()?.id || currentServer()?.name || "",
          activeTab: _activeTab || "",
          sessionPresent: !!_token,
          accountPresent: !!_identity,
          desiredConnected: _voiceShouldReconnectOnSessionChange?.() === true,
          timestamp: new Date().toISOString(),
          message: String(e?.message || "").slice(0, 180),
        });
      }
    }
  }, 6e4);
}
function renderChangelog(e) {
  const t = document.getElementById("changelog-feed");
  if (!t) return;
  const n = Date.now() / 1e3;
  const a = _changelogSeenIds();
  _changelogLatest = e || [];
  if (!e || e.length === 0) {
    t.innerHTML = '<div class="changelog-empty">No updates posted yet.</div>';
    updateChangelogBadge();
    return;
  }
  t.innerHTML = e
    .map((s) => {
      const c = s.category || "update";
      const f = _CHANGELOG_TAG_LABELS[c] || "Update";
      const g = n - (s.ts || 0) < 86400;
      const _ = g && !a.has(s.id);
      return `
    <div class="changelog-entry" data-id="${_escHtml(s.id)}">
      <div class="changelog-entry-aside">
        <div class="changelog-entry-date">${_fmtChangelogDate(s.ts)}</div>
        <div class="changelog-entry-author">${_escHtml(s.author)}</div>
      </div>
      <div class="changelog-entry-main">
        <div class="changelog-entry-top">
          <span class="changelog-tag changelog-tag-${_escHtml(c)}">${_escHtml(f)}</span>
          ${_ ? '<span class="changelog-new-badge">New</span>' : ""}
          <span class="changelog-entry-title">${_escHtml(s.title)}</span>
          <button class="changelog-delete-btn owner-only" data-id="${_escHtml(s.id)}" title="Delete">✕</button>
        </div>
        ${s.body ? `<div class="changelog-entry-body">${_escHtml(s.body)}</div>` : ""}
      </div>
    </div>`;
    })
    .join("");
  t.querySelectorAll(".changelog-delete-btn").forEach((s) => {
    s.addEventListener("click", () => deleteChangelogEntry(s.dataset.id));
  });
  updateChangelogBadge();
  const r = new Set(e.map((s) => s.id));
  setTimeout(() => {
    _markChangelogSeen(r);
    updateChangelogBadge();
  }, 3e3);
}
async function loadChangelog() {
  try {
    const e = await api("GET", "/changelog");
    renderChangelog(e);
  } catch {}
}
async function loadChangelogBadge() {
  if (document.getElementById("tab-home")?.classList.contains("active")) return;
  try {
    const e = await api("GET", "/changelog");
    _changelogLatest = e || [];
    updateChangelogBadge();
  } catch {}
}
async function deleteChangelogEntry(e) {
  if (
    !(await adminConfirm(
      "Delete Update",
      "Remove this changelog entry? This cannot be undone.",
    ))
  )
    return;
  try {
    await api("DELETE", `/changelog/${e}`);
    await loadChangelog();
  } catch (t) {
    toast(t.message || "Could not delete entry", "error");
  }
}
function openChangelogModal() {
  document.getElementById("changelog-title-input").value = "";
  document.getElementById("changelog-body-input").value = "";
  document.getElementById("changelog-category-input").value = "update";
  document.getElementById("changelog-modal").classList.remove("hidden");
  document.getElementById("changelog-title-input").focus();
}
function closeChangelogModal() {
  document.getElementById("changelog-modal").classList.add("hidden");
}
async function submitChangelogEntry() {
  const e = document.getElementById("changelog-title-input").value.trim();
  const t = document.getElementById("changelog-body-input").value.trim();
  const n =
    document.getElementById("changelog-category-input").value || "update";
  if (!e) {
    toast("Title is required", "error");
    return;
  }
  const a = document.getElementById("changelog-submit-btn");
  a.disabled = true;
  try {
    await api("POST", "/changelog", { title: e, body: t, category: n });
    closeChangelogModal();
    await loadChangelog();
    toast("Update posted");
  } catch (r) {
    toast(r.message || "Could not post update", "error");
  } finally {
    a.disabled = false;
  }
}
window.electronAPI
  .getAppInfo()
  .then((e) => {
    _appInfo = e || _appInfo;
    checkForUpdates({ prompt: true });
  })
  .catch(() => {});
window.electronAPI?.onUpdateDownloadProgress?.(({ pct: e }) => {
  const t = document.getElementById("update-progress-bar");
  const n = document.getElementById("update-progress-pct");
  if (!t || !n) return;
  t.style.width = `${e}%`;
  n.textContent = `${e}%`;
});
window.electronAPI?.onVoiceOverlayStatus?.(renderVoiceOverlayStatus);
renderLoginServers();
document
  .getElementById("steam-login-btn")
  ?.addEventListener("click", loginToSelectedServer);
document
  .getElementById("sidebar-signout-btn")
  .addEventListener("click", signOut);
document
  .getElementById("current-server-select")
  ?.addEventListener("change", (e) => {
    const t = availableServerChoices().find(
      (n) => String(n.id || n.api_url) === e.target.value,
    );
    if (!t) {
      renderServerSwitcher();
      return;
    }
    selectServer(t);
  });
document
  .getElementById("check-updates-btn")
  .addEventListener("click", () => checkForUpdates({ manual: true }));
document
  .getElementById("login-check-updates-btn")
  ?.addEventListener("click", () =>
    checkForUpdates({ manual: true, prompt: true }),
  );
document
  .getElementById("update-banner-details-btn")
  .addEventListener("click", openUpdateModal);
document
  .getElementById("update-banner-dismiss-btn")
  .addEventListener("click", () => renderUpdateBanner(null));
document
  .getElementById("update-close-btn")
  .addEventListener("click", closeUpdateModal);
document
  .getElementById("update-later-btn")
  .addEventListener("click", closeUpdateModal);
document
  .getElementById("changelog-add-btn")
  .addEventListener("click", openChangelogModal);
document
  .getElementById("dashboard-add-changelog-btn")
  ?.addEventListener("click", openChangelogModal);
document
  .getElementById("changelog-modal-close-btn")
  .addEventListener("click", closeChangelogModal);
document
  .getElementById("changelog-modal-cancel-btn")
  .addEventListener("click", closeChangelogModal);
document
  .getElementById("changelog-submit-btn")
  .addEventListener("click", submitChangelogEntry);
document
  .getElementById("update-download-btn")
  .addEventListener("click", async () => {
    if (!_availableUpdate?.download_url) return;
    const e = updateBaseUrl();
    if (!e) {
      toast("No update server available", "error");
      return;
    }
    const t = document.getElementById("update-download-btn");
    const n = document.getElementById("update-install-btn");
    const a = document.getElementById("update-progress-wrap");
    const r = document.getElementById("update-progress-bar");
    const s = document.getElementById("update-progress-pct");
    t.disabled = true;
    t.textContent = "Downloading…";
    document
      .getElementById("update-modal")
      ?.classList.add("update-state-downloading");
    a.classList.remove("hidden");
    try {
      if (!window.electronAPI?.downloadUpdate) {
        throw new Error(
          "Updater unavailable. Please reinstall using the latest setup exe.",
        );
      }
      await window.electronAPI.downloadUpdate({
        serverUrl: e,
        downloadUrl: _availableUpdate.download_url,
        sha256: _availableUpdate.sha256,
        version: _availableUpdate.version,
      });
      r.style.width = "100%";
      s.textContent = "100%";
      document.getElementById("update-modal-title").textContent =
        `Update ready ${_availableUpdate.version}`;
      document
        .getElementById("update-modal")
        ?.classList.remove("update-state-downloading");
      document
        .getElementById("update-modal")
        ?.classList.add("update-state-ready");
      t.classList.add("hidden");
      n.classList.remove("hidden");
      toast("Download complete. Click Install & Restart to apply the update");
    } catch (c) {
      t.disabled = false;
      t.textContent = "Download Update";
      document
        .getElementById("update-modal")
        ?.classList.remove("update-state-downloading");
      document
        .getElementById("update-modal")
        ?.classList.add("update-state-error");
      a.classList.add("hidden");
      toast(c.message || "Download failed", "error");
    }
  });
document
  .getElementById("update-install-btn")
  .addEventListener("click", async () => {
    const e = document.getElementById("update-install-btn");
    const t = document.getElementById("update-modal-title");
    const n = e.textContent;
    e.disabled = true;
    e.textContent = "Starting update…";
    t.textContent = "Installing update and restarting";
    try {
      if (!window.electronAPI?.installUpdate) {
        throw new Error(
          "Updater unavailable. Please reinstall using the latest setup exe.",
        );
      }
      await window.electronAPI.installUpdate();
    } catch (a) {
      t.textContent = a.message || "Windows could not open the installer.";
      document
        .getElementById("update-modal")
        ?.classList.add("update-state-error");
      e.textContent = n;
      e.disabled = false;
    }
  });
document.getElementById("mfa-submit-btn").addEventListener("click", submitMfa);
document.getElementById("mfa-cancel-btn").addEventListener("click", signOut);
document.getElementById("notifications-btn")?.addEventListener("click", () => {
  openNotifications().catch((e) =>
    toast(`Notifications failed: ${e.message}`, "error"),
  );
});
document
  .getElementById("notifications-close-btn")
  ?.addEventListener("click", closeNotifications);
document
  .getElementById("notifications-read-all-btn")
  ?.addEventListener("click", async () => {
    try {
      await api("POST", "/notifications/read-all");
      _notifications.forEach((e) => {
        e.unread = false;
      });
      _notificationsUnread = 0;
      renderNotifications();
    } catch (e) {
      toast(`Could not mark notifications read: ${e.message}`, "error");
    }
  });
document
  .getElementById("map-tracker-gift-close-btn")
  ?.addEventListener("click", closeMapTrackerGiftModal);
document
  .getElementById("map-tracker-gift-cancel-btn")
  ?.addEventListener("click", closeMapTrackerGiftModal);
document
  .getElementById("map-tracker-gift-confirm-btn")
  ?.addEventListener("click", () => {
    submitMapTrackerGift().catch((e) =>
      toast(`Gift failed: ${e.message}`, "error"),
    );
  });
document
  .getElementById("map-tracker-gift-steam")
  ?.addEventListener("keydown", (e) => {
    if (e.key === "Enter")
      submitMapTrackerGift().catch((t) =>
        toast(`Gift failed: ${t.message}`, "error"),
      );
  });
document.getElementById("mfa-code").addEventListener("keydown", (e) => {
  if (e.key === "Enter") submitMfa();
});
document.getElementById("view-as-role").addEventListener("change", (e) => {
  if (!_identity || _identity.role !== "owner") return;
  _viewRole = e.target.value;
  applyShellRole();
  const t = effectiveRole();
  const n = document.querySelector(".nav-item.active");
  if (
    !n ||
    n.style.display === "none" ||
    !canViewRole(t, NAV_MIN_ROLE[n.dataset.tab] || "trial_admin")
  ) {
    switchTab(canViewRole(t, "trial_admin") ? "dashboard" : "home");
  }
});
document
  .getElementById("dashboard-refresh-btn")
  .addEventListener("click", refreshDashboard);
document
  .getElementById("dashboard-view-changelog-btn")
  ?.addEventListener("click", openPlayerUpdatesModal);
document
  .getElementById("player-home-refresh-btn")
  ?.addEventListener("click", refreshPlayerHome);
document
  .getElementById("player-home-storage-btn")
  ?.addEventListener("click", () => switchTab("storage"));
document
  .getElementById("player-home-map-btn")
  ?.addEventListener("click", () => switchTab("maptracker"));
document
  .getElementById("player-home-view-changelog-btn")
  ?.addEventListener("click", openPlayerUpdatesModal);
document
  .getElementById("player-updates-close-btn")
  ?.addEventListener("click", closePlayerUpdatesModal);
document
  .getElementById("daily-reward-refresh-btn")
  ?.addEventListener("click", () => loadDailyReward());
document
  .getElementById("daily-reward-claim-btn")
  ?.addEventListener("click", claimDailyReward);
document
  .getElementById("player-updates-modal")
  ?.addEventListener("click", (e) => {
    if (e.target?.id === "player-updates-modal") closePlayerUpdatesModal();
  });
document
  .getElementById("serverload-refresh-btn")
  .addEventListener("click", () => refreshServerLoad());
document
  .getElementById("announce-btn")
  .addEventListener("click", handleDashboardAnnounce);
document.getElementById("announce-text").addEventListener("keydown", (e) => {
  if (e.key === "Enter") sendAnnouncement();
});
document
  .getElementById("announce-modal-close-btn")
  ?.addEventListener("click", closeAnnouncementModal);
document
  .getElementById("announce-modal-cancel-btn")
  ?.addEventListener("click", closeAnnouncementModal);
document
  .getElementById("announce-modal-send-btn")
  ?.addEventListener("click", submitAnnouncementModal);
document.getElementById("announce-modal")?.addEventListener("click", (e) => {
  if (e.target?.id === "announce-modal") closeAnnouncementModal();
});
document
  .getElementById("announce-modal-input")
  ?.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      submitAnnouncementModal();
    }
  });
document
  .getElementById("dashboard-kick-player-btn")
  ?.addEventListener("click", () => focusPlayersForAction("player to kick"));
document
  .getElementById("dashboard-ban-player-btn")
  ?.addEventListener("click", () => focusPlayersForAction("player to ban"));
document
  .getElementById("dashboard-restart-ai-btn")
  ?.addEventListener("click", () => switchTab("ai"));
document
  .getElementById("dashboard-clear-corpses-btn")
  ?.addEventListener("click", (e) => clearCorpses(e.currentTarget));
document
  .getElementById("dashboard-save-world-btn")
  ?.addEventListener("click", (e) => handleDashboardSaveWorld(e.currentTarget));
document
  .getElementById("dashboard-customise-actions-btn")
  ?.addEventListener("click", () => switchTab("environment"));
document
  .getElementById("command-search-input")
  ?.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleCommandSearchSubmit();
    }
  });
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
    e.preventDefault();
    document.getElementById("command-search-input")?.focus();
  }
});
document
  .getElementById("clear-corpses-btn")
  .addEventListener("click", (e) => clearCorpses(e.currentTarget));
document
  .getElementById("clear-corpses-around-btn")
  ?.addEventListener("click", (e) => clearCorpsesAround(e.currentTarget));
document
  .getElementById("announce-save-btn")
  .addEventListener("click", saveAnnouncement);
document
  .getElementById("scripts-refresh-btn")
  .addEventListener("click", loadScripts);
document
  .getElementById("scripts-search-input")
  .addEventListener("input", filterScripts);
document
  .getElementById("sanc-script-settings-btn")
  .addEventListener("click", openScriptSettings);
document
  .getElementById("sanc-script-save-btn")
  .addEventListener("click", saveSanctuaryScript);
document
  .getElementById("script-settings-close-btn")
  .addEventListener("click", closeScriptSettings);
document
  .getElementById("script-settings-cancel-btn")
  .addEventListener("click", closeScriptSettings);
document
  .getElementById("gameplay-rules-settings-btn")
  .addEventListener("click", openGameplayRulesSettings);
document
  .getElementById("gameplay-rules-refresh-btn")
  .addEventListener("click", loadScripts);
document
  .getElementById("gameplay-rules-close-btn")
  .addEventListener("click", closeGameplayRulesSettings);
document
  .getElementById("gameplay-rules-cancel-btn")
  .addEventListener("click", closeGameplayRulesSettings);
document
  .getElementById("gameplay-rules-save-btn")
  .addEventListener("click", saveGameplayRules);
document
  .getElementById("gameplay-group-add-btn")
  .addEventListener("click", addGameplayGroupLimit);
document
  .getElementById("sanc-script-start-btn")
  .addEventListener("click", () => controlSanctuaryScript("start"));
document
  .getElementById("sanc-script-stop-btn")
  .addEventListener("click", () => controlSanctuaryScript("stop"));
document
  .getElementById("sanc-script-restart-btn")
  .addEventListener("click", () => controlSanctuaryScript("restart"));
document
  .getElementById("player-commands-start-btn")
  .addEventListener("click", () => controlPlayerCommandsScript("start"));
document
  .getElementById("player-commands-stop-btn")
  .addEventListener("click", () => controlPlayerCommandsScript("stop"));
document
  .getElementById("player-commands-restart-btn")
  .addEventListener("click", () => controlPlayerCommandsScript("restart"));
document
  .getElementById("invite-listener-start-btn")
  .addEventListener("click", () => controlInviteListenerScript("start"));
document
  .getElementById("invite-listener-stop-btn")
  .addEventListener("click", () => controlInviteListenerScript("stop"));
document
  .getElementById("invite-listener-restart-btn")
  .addEventListener("click", () => controlInviteListenerScript("restart"));
document
  .getElementById("points-service-start-btn")
  .addEventListener("click", () => controlPointsServiceScript("start"));
document
  .getElementById("points-service-stop-btn")
  .addEventListener("click", () => controlPointsServiceScript("stop"));
document
  .getElementById("points-service-restart-btn")
  .addEventListener("click", () => controlPointsServiceScript("restart"));
document
  .getElementById("points-service-settings-btn")
  .addEventListener("click", openPointsServiceSettings);
document
  .getElementById("points-service-close-btn")
  .addEventListener("click", closePointsServiceSettings);
document
  .getElementById("points-service-cancel-btn")
  .addEventListener("click", closePointsServiceSettings);
document
  .getElementById("points-service-save-btn")
  .addEventListener("click", savePointsServiceConfig);
document
  .getElementById("weather-cycle-start-btn")
  .addEventListener("click", () => controlWeatherCycleScript("start"));
document
  .getElementById("weather-cycle-stop-btn")
  .addEventListener("click", () => controlWeatherCycleScript("stop"));
document
  .getElementById("weather-cycle-restart-btn")
  .addEventListener("click", () => controlWeatherCycleScript("restart"));
document
  .getElementById("weather-cycle-settings-btn")
  .addEventListener("click", openWeatherCycleSettings);
document
  .getElementById("weather-cycle-close-btn")
  .addEventListener("click", closeWeatherCycleSettings);
document
  .getElementById("weather-cycle-cancel-btn")
  .addEventListener("click", closeWeatherCycleSettings);
document
  .getElementById("weather-cycle-save-btn")
  .addEventListener("click", saveWeatherCycleConfig);
document
  .getElementById("interaction-watch-start-btn")
  .addEventListener("click", () => controlInteractionWatchScript("start"));
document
  .getElementById("interaction-watch-stop-btn")
  .addEventListener("click", () => controlInteractionWatchScript("stop"));
document
  .getElementById("interaction-watch-restart-btn")
  .addEventListener("click", () => controlInteractionWatchScript("restart"));
document
  .getElementById("species-control-start-btn")
  .addEventListener("click", () => controlSpeciesControlScript("start"));
document
  .getElementById("species-control-stop-btn")
  .addEventListener("click", () => controlSpeciesControlScript("stop"));
document
  .getElementById("species-control-restart-btn")
  .addEventListener("click", () => controlSpeciesControlScript("restart"));
document
  .getElementById("species-control-check-btn")
  .addEventListener("click", () => controlSpeciesControlScript("check"));
document
  .getElementById("species-control-settings-btn")
  .addEventListener("click", openSpeciesControlSettings);
document
  .getElementById("species-control-close-btn")
  .addEventListener("click", closeSpeciesControlSettings);
document
  .getElementById("species-control-cancel-btn")
  .addEventListener("click", closeSpeciesControlSettings);
document
  .getElementById("species-control-save-btn")
  .addEventListener("click", saveSpeciesControlConfig);
document
  .getElementById("server-restart-settings-btn")
  .addEventListener("click", openServerRestartSettings);
document
  .getElementById("server-restart-skip-btn")
  .addEventListener("click", toggleServerRestartSkip);
document
  .getElementById("server-restart-refresh-btn")
  .addEventListener("click", loadScripts);
document
  .getElementById("server-restart-close-btn")
  .addEventListener("click", closeServerRestartSettings);
document
  .getElementById("server-restart-cancel-btn")
  .addEventListener("click", closeServerRestartSettings);
document
  .getElementById("server-restart-save-btn")
  .addEventListener("click", saveServerRestartConfig);
document
  .getElementById("species-group-limits-settings-btn")
  .addEventListener("click", openSpeciesGroupLimitsSettings);
document
  .getElementById("species-group-limits-refresh-btn")
  .addEventListener("click", loadScripts);
document
  .getElementById("species-group-limits-close-btn")
  .addEventListener("click", closeSpeciesGroupLimitsSettings);
document
  .getElementById("species-group-limits-cancel-btn")
  .addEventListener("click", closeSpeciesGroupLimitsSettings);
document
  .getElementById("species-group-limits-save-btn")
  .addEventListener("click", saveSpeciesGroupLimitsConfig);
document
  .getElementById("app-settings-btn")
  ?.addEventListener("click", openAppSettings);
document
  .getElementById("app-settings-close-btn")
  ?.addEventListener("click", closeAppSettings);
document
  .getElementById("app-settings-cancel-btn")
  ?.addEventListener("click", closeAppSettings);
document
  .getElementById("app-settings-save-btn")
  ?.addEventListener("click", saveAppSettings);
document
  .getElementById("sanc-script-review-btn")
  .addEventListener("click", openSanctuaryReview);
document
  .getElementById("script-review-close-btn")
  .addEventListener("click", closeSanctuaryReview);
document
  .getElementById("sanc-script-approve-btn")
  .addEventListener("click", () => decideSanctuaryScript("approve"));
document
  .getElementById("sanc-script-reject-btn")
  .addEventListener("click", () => decideSanctuaryScript("reject"));
document
  .getElementById("sanc-script-cancel-review-btn")
  .addEventListener("click", () => decideSanctuaryScript("cancel"));
for (let e = 1; e <= 3; e++) {
  document
    .querySelector(`[data-sanc-add-stage="${e}"]`)
    ?.addEventListener("click", () => addSanctuaryStageDebuff(e));
}
document
  .getElementById("players-refresh-btn")
  .addEventListener("click", refreshPlayers);
document
  .getElementById("players-search-input")
  .addEventListener("input", () => renderPlayers(_onlinePlayersCache));
document
  .getElementById("players-retry-btn")
  ?.addEventListener("click", refreshPlayers);
document
  .getElementById("players-tbody")
  .addEventListener("click", _handlePlayerTableClick);
document
  .getElementById("detail-close-btn")
  .addEventListener("click", closeDetail);
document
  .getElementById("player-detail-panel")
  .addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeDetail();
  });
document
  .getElementById("kills-refresh-btn")
  ?.addEventListener("click", refreshKills);
document
  .getElementById("bans-refresh-btn")
  .addEventListener("click", refreshBans);
document
  .getElementById("bans-search-input")
  .addEventListener("input", queueBansSearch);
document
  .getElementById("adminlog-refresh-btn")
  .addEventListener("click", refreshPointsPayouts);
document
  .getElementById("airdrops-refresh-btn")
  .addEventListener("click", loadAirdrops);
document
  .getElementById("airdrop-launch-btn")
  .addEventListener("click", launchAirdrop);
document
  .getElementById("map-tracker-start-btn")
  ?.addEventListener("click", () => {
    if (!requireServerRole("player")) return;
    if (_mapTrackerTracking) stopMapTrackerAutoRefresh();
    else
      startMapTrackerAutoRefresh().catch((e) =>
        toast(`Map tracker failed: ${e.message}`, "error"),
      );
    renderMapTracker();
  });
document
  .getElementById("map-tracker-gift-header-btn")
  ?.addEventListener("click", openMapTrackerGiftModal);
document
  .getElementById("map-tracker-clear-btn")
  ?.addEventListener("click", () => {
    _mapTrackerTrails = [];
    _mapTrackerRouteVersion += 1;
    _mapTrackerFollowMain = true;
    renderMapTracker();
    syncMapOverlayState();
    toast("Map route cleared");
  });
document
  .getElementById("map-tracker-refresh-btn")
  ?.addEventListener("click", () => loadMapTracker());
document.addEventListener("keydown", handleMapTrackerHotkey);
document
  .getElementById("map-tracker-search")
  ?.addEventListener("input", renderMapTracker);
async function toggleMapOverlay() {
  if (_mapOverlayEnabled) {
    _mapOverlayEnabled = false;
    _mapOverlayVisible = false;
    clientLog("overlay", "hide requested", { reason: "user-toggle" });
    await window.electronAPI.hideMapOverlay?.();
    if (
      !document.getElementById("tab-maptracker")?.classList.contains("active")
    )
      stopMapTrackerAutoRefresh();
    return;
  }
  if (!hasServerRole("player")) {
    clientLog("overlay", "show rejected", { reason: "not-authenticated" });
    return;
  }
  try {
    const e =
      _mapTrackerAccess && mapTrackerOwned()
        ? _mapTrackerAccess
        : await loadMapTrackerAccess({ silent: true });
    if (!e || !e.owned) {
      renderMapTracker();
      clientLog("overlay", "show rejected", { reason: "map-tracker-locked" });
      toast("Unlock Map Tracker before opening the overlay.", "error");
      return;
    }
    clientLog("overlay", "show requested", { reason: "user-toggle" });
    const t = await window.electronAPI?.showMapOverlay?.(
      mapTrackerStatePayload(),
    );
    const n = t === true || t?.ok === true;
    if (!n) throw new Error("Overlay window did not open");
    _mapOverlayEnabled = true;
    _mapOverlayVisible = t?.visible === true;
    await startMapTrackerAutoRefresh();
    if (!_mapOverlayVisible)
      toast("Map will appear when The Isle is the foreground window.");
  } catch (e) {
    clientLog("overlay", "show rejected", { reason: "open-failed" });
    toast(`Map overlay failed: ${e.message}`, "error");
  }
}
function handleMapOverlayShortcutFallback(e) {
  const t = String(e.key || "").toLowerCase();
  if (t !== "m" || !e.ctrlKey || !e.shiftKey || e.altKey || e.metaKey) return;
  const n = e.target;
  const a = String(n?.tagName || "").toLowerCase();
  if (
    a === "input" ||
    a === "textarea" ||
    a === "select" ||
    n?.isContentEditable
  )
    return;
  e.preventDefault();
  toggleMapOverlay();
}
document
  .getElementById("map-tracker-overlay-btn")
  ?.addEventListener("click", () => {
    if (!requireServerRole("player")) return;
    toggleMapOverlay();
  });
document.addEventListener("keydown", handleMapOverlayShortcutFallback);
window.electronAPI?.onMapOverlayVisibility?.((e) => {
  _mapOverlayVisible = !!e;
  if (_mapOverlayEnabled) startMapTrackerAutoRefresh();
});
window.electronAPI?.onMapOverlayLockState?.((e) => {
  _mapOverlayLocked = e === true;
  const t = document.getElementById("map-overlay-locked");
  if (t) t.checked = _mapOverlayLocked;
});
window.electronAPI?.onMapOverlayStartTrackingRequest?.(() => {
  if (!hasServerRole("player")) return;
  _mapTrackerFollowMain = true;
  startMapTrackerAutoRefresh()
    .then(() => loadMapTracker({ silent: true }))
    .catch((e) => toast(`Map tracker failed: ${e.message}`, "error"));
});
window.electronAPI?.onMapOverlayPrefsChanged?.((e) => {
  if (e?.layerPrefs && typeof e.layerPrefs === "object") {
    mapTrackerWriteLayerPrefs(e.layerPrefs);
  }
  if (typeof e?.grayscale === "boolean") {
    mapTrackerSetGrayscale(e.grayscale);
  }
  renderMapTracker();
  syncMapOverlayState();
});
window.electronAPI?.onMapOverlayToggleRequest?.(() => toggleMapOverlay());
document
  .getElementById("ai-refresh-btn")
  .addEventListener("click", loadAIStatus);
document.getElementById("ai-toggle-btn").addEventListener("click", toggleAI);
document
  .getElementById("ai-density-btn")
  .addEventListener("click", applyAIDensity);
document
  .getElementById("ai-classes-btn")
  .addEventListener("click", applyAIClasses);
document.getElementById("ai-cap-btn").addEventListener("click", applyAICap);
document
  .getElementById("airdrop-per-player")
  .addEventListener("change", function () {
    const e = document.getElementById("airdrop-per-player-hint");
    const t = document.getElementById("airdrop-count");
    e?.classList.toggle("hidden", !this.checked);
    if (this.checked) {
      t.max = "10";
      t.value = Math.min(parseInt(t.value, 10) || 1, 10);
    } else {
      t.max = "50";
    }
    updateAirdropSummary();
  });
document
  .getElementById("airdrop-count")
  ?.addEventListener("input", updateAirdropSummary);
document
  .getElementById("airdrop-radius")
  ?.addEventListener("input", updateAirdropSummary);
document
  .getElementById("admins-refresh-btn")
  .addEventListener("click", refreshAdmins);
document.getElementById("add-admin-btn").addEventListener("click", addAdmin);
document
  .getElementById("admins-search-input")
  ?.addEventListener("input", renderAdminsTable);
document
  .getElementById("admins-retry-btn")
  ?.addEventListener("click", refreshAdmins);
document
  .querySelector('.nav-item[data-tab="admins"]')
  ?.addEventListener("click", () => {
    const e = document.querySelector('#new-admin-role option[value="owner"]');
    if (e)
      e.style.display = canViewRole(effectiveRole(), "owner") ? "" : "none";
  });
document.querySelectorAll(".nav-item").forEach((e) => {
  e.addEventListener("click", () => switchTab(e.dataset.tab));
});
let _stuckRequests = [];
let _stuckPollTimer = null;
function getNavPlayersEl() {
  return document.querySelector('.nav-item[data-tab="players"]');
}
function renderStuckBadge() {
  const e = getNavPlayersEl();
  if (!e) return;
  let t = e.querySelector(".stuck-badge");
  if (_stuckRequests.length === 0) {
    if (t) t.remove();
    return;
  }
  if (!t) {
    t = document.createElement("span");
    t.className = "stuck-badge";
    t.style.cssText =
      "display:inline-block;background:#ef4444;color:#fff;font-size:.65rem;font-weight:700;border-radius:999px;padding:0 .38rem;margin-left:.35rem;line-height:1.5;animation:stuckPulse 1.5s ease-in-out infinite";
    e.appendChild(t);
  }
  t.textContent = _stuckRequests.length;
}
function renderStuckAlerts() {
  let e = document.getElementById("stuck-alert-strip");
  if (!e) {
    e = document.createElement("div");
    e.id = "stuck-alert-strip";
    e.className = "players-stuck-alert-strip";
    e.style.cssText =
      "display:none;flex-direction:column;gap:.35rem;padding:.5rem .75rem;background:rgba(239,68,68,.08);border-bottom:1px solid rgba(239,68,68,.3)";
    const n = document.getElementById("tab-players");
    if (n) n.prepend(e);
  }
  if (_stuckRequests.length === 0) {
    e.style.display = "none";
    e.innerHTML = "";
    return;
  }
  e.style.display = "flex";
  e.innerHTML = "";
  const t = document.createElement("div");
  t.className = "players-stuck-alert-heading";
  t.style.cssText =
    "font-size:.72rem;font-weight:700;color:#ef4444;letter-spacing:.05em;margin-bottom:.1rem";
  t.textContent = `STUCK REQUESTS (${_stuckRequests.length})`;
  e.appendChild(t);
  for (const n of _stuckRequests) {
    const a = document.createElement("div");
    a.className = "players-stuck-alert-row";
    a.style.cssText =
      "display:flex;align-items:center;gap:.5rem;padding:.3rem .5rem;background:rgba(239,68,68,.12);border:1px solid rgba(239,68,68,.25);border-radius:6px";
    const r = Math.round(Date.now() / 1e3 - n.ts);
    const s = r < 60 ? `${r}s ago` : `${Math.round(r / 60)}m ago`;
    const c = document.createElement("div");
    c.style.cssText = "flex:1;font-size:.8rem";
    c.innerHTML = `<strong>${n.name || n.steam}</strong> <span style="color:var(--text-dim);font-size:.72rem">${s}</span>`;
    const f = document.createElement("button");
    f.className = "btn-action";
    f.style.cssText = "font-size:.72rem;padding:.2rem .5rem";
    f.textContent = "View Player";
    f.addEventListener("click", () => {
      showPlayerDetail(n.steam, n.name || n.steam);
      switchTab("players");
    });
    const g = document.createElement("button");
    g.style.cssText =
      "font-size:.72rem;padding:.2rem .5rem;background:none;border:1px solid var(--border);border-radius:4px;color:var(--text-dim);cursor:pointer";
    g.textContent = "Resolve";
    g.addEventListener("click", async () => {
      try {
        await api("POST", `/stuck/${n.steam}/resolve`);
        _stuckRequests = _stuckRequests.filter((_) => _.steam !== n.steam);
        renderStuckAlerts();
        renderStuckBadge();
        toast(`Resolved stuck request for ${n.name || n.steam}`);
      } catch (_) {
        toast(_.message, "error");
      }
    });
    a.append(c, f, g);
    e.appendChild(a);
  }
}
async function pollStuck() {
  if (!canUseProtectedApi() || !canViewRole(_identity.role, "trial_admin"))
    return;
  try {
    const e = await api("GET", "/stuck");
    _stuckRequests = Array.isArray(e) ? e : [];
    renderStuckBadge();
    renderStuckAlerts();
  } catch {}
}
const stuckStyle = document.createElement("style");
stuckStyle.textContent = `@keyframes stuckPulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:.7;transform:scale(1.15)} }`;
document.head.appendChild(stuckStyle);
_stuckPollTimer = setInterval(pollStuck, 1e4);
pollStuck();
window.electronAPI.onOpenSettings(() => signOut());
function formatTodLabel(e) {
  const t = Math.floor(e);
  const n = Math.round((e - t) * 60);
  return `${String(t).padStart(2, "0")}:${String(n).padStart(2, "0")}`;
}
function todPeriodLabel(e) {
  const t = Number(e);
  if (!Number.isFinite(t)) return "World time";
  if (t < 5) return "Night";
  if (t < 8) return "Dawn";
  if (t < 12) return "Morning";
  if (t < 15) return "Noon";
  if (t < 18) return "Afternoon";
  if (t < 21) return "Dusk";
  return "Night";
}
function updateTodVisualState(e) {
  document
    .getElementById("env-tod-period")
    ?.replaceChildren(document.createTextNode(todPeriodLabel(e)));
  document.querySelectorAll(".env-preset").forEach((t) => {
    const n = Number(t.dataset.hour);
    t.classList.toggle(
      "is-active",
      Number.isFinite(n) && Math.abs(n - Number(e)) < 0.01,
    );
  });
}
function applyTod(e) {
  e = Math.max(0, Math.min(24, parseFloat(e)));
  document.getElementById("env-tod-slider").value = e;
  document.getElementById("env-tod-label").textContent = formatTodLabel(e);
  updateTodVisualState(e);
  api("POST", "/env/tod", { hour: e }).catch((t) =>
    toast("TOD failed: " + t.message, "error"),
  );
}
document.querySelectorAll(".env-preset").forEach((e) => {
  e.addEventListener("click", () => applyTod(parseFloat(e.dataset.hour)));
});
let _todDebounce;
document.getElementById("env-tod-slider").addEventListener("input", (e) => {
  const t = parseFloat(e.target.value);
  document.getElementById("env-tod-label").textContent = formatTodLabel(t);
  updateTodVisualState(t);
  clearTimeout(_todDebounce);
  _todDebounce = setTimeout(() => applyTod(t), 120);
});
document.querySelectorAll(".env-weather").forEach((e) => {
  e.addEventListener("click", () => {
    const t = e.dataset.preset;
    api("POST", "/env/weather", { preset: t })
      .then(() => toast(`Weather: ${e.textContent.trim()}`))
      .catch((n) => toast("Weather failed: " + n.message, "error"));
  });
});
window.electronAPI.loadConfig().then((e) => {
  const t = new Set(
    LOGIN_SERVERS.map((c) => String(c.api_url || "").replace(/\/$/, "")),
  );
  const n = (e.centralUrl || "").replace(/\/$/, "");
  const a = (e.serverUrl || "").replace(/\/$/, "");
  const r = (e.voiceApiUrl || "").replace(/\/$/, "");
  const s = a && t.has(a);
  renderLoginServers();
  if (s && e.token) {
    const c = captureSessionState();
    _centralUrl = t.has(n) ? n : a;
    _serverUrl = a;
    _voiceApiUrl = r;
    _token = e.token;
    logSessionStateChanged("saved-session-token-restore", c, {
      source: "loadConfig",
    });
    fetch(`${a}/api/me`, {
      headers: {
        Authorization: `Bearer ${e.token}`,
        "Content-Type": "application/json",
      },
    })
      .then((f) => (f.ok ? f.json() : Promise.reject(f.status)))
      .then((f) => {
        const g = captureSessionState();
        _identity = f;
        logSessionStateChanged("saved-session-account-restore", g, {
          source: "loadConfig:/me",
        });
        _voiceOverlaySync?.();
        _availableServers = f.servers || [];
        _pendingLoginServer =
          _availableServers.find(
            (_) => _.id === e.selectedServerId || _.api_url === _serverUrl,
          ) ||
          _availableServers[0] ||
          null;
        _currentServerId = String(
          _pendingLoginServer?.id || e.selectedServerId || "",
        );
        _voiceApiUrl = String(
          _pendingLoginServer?.voice_api_url || _voiceApiUrl || "",
        ).replace(/\/$/, "");
        if (roleNeedsMfa(_identity) && !_identity.mfa_verified) {
          if (!_identity.mfa_enabled)
            beginMfaSetup().catch((_) =>
              showLoginError(_.message || "2FA setup failed"),
            );
          else showMfaPanel(false);
          return;
        }
        bootApp();
        _voiceReconnectAfterSessionChange?.("auth-restore");
        registerCurrentDevice().catch((_) =>
          toast(_.message || "Device registration failed", "error"),
        );
      })
      .catch(() => {
        stopProtectedPolling();
        const f = captureSessionState();
        _identity = null;
        _availableServers = [];
        _currentServerId = "";
        _serverUrl = "";
        _voiceApiUrl = "";
        _token = "";
        logSessionStateChanged("saved-session-restore-failure", f, {
          source: "loadConfig:/me",
        });
        _voiceOverlaySync?.();
        window.electronAPI.clearConfig().catch(() => {});
        showLogin();
      });
  } else if ((n || a) && !s) {
    window.electronAPI.clearConfig().catch(() => {});
  }
});
(function () {
  const e = window.LivekitClient;
  if (!e) {
    console.warn("LivekitClient not loaded");
    return;
  }
  const t = window.boschVoiceStatePolicy || {};
  const {
    Room: n,
    RoomEvent: a,
    Track: r,
    AudioPresets: s,
    DisconnectReason: c,
    createLocalAudioTrack: f,
  } = e;
  const g = new TextDecoder();
  const _ = 0.12;
  const w = {
    dtx: false,
    red: true,
    forceStereo: false,
    audioPreset: { maxBitrate: 32e3 },
    audioBitrate: 32e3,
  };
  const C = {
    dtx: false,
    red: true,
    forceStereo: false,
    audioPreset: s?.speech || { maxBitrate: 24e3 },
    audioBitrate: 24e3,
  };
  const k = new Set([16e3, 2e4, 24e3, 28e3, 32e3, 4e4, 48e3, 56e3, 64e3]);
  const A = 32e3;
  let $ = A;
  let E = null;
  let R = null;
  let U = true;
  let V = false;
  let ee = false;
  let Y = "Space";
  let Z = false;
  const z = "ptt";
  const ne = window.boschVoicePtt.createInputLease();
  let ue = 0;
  let Me = "";
  let Ce = false;
  let Ee = null;
  let Xe = [];
  let Te = null;
  let tt = 0;
  let na = 0;
  let nn = null;
  let an = false;
  let st = false;
  const qt = document.getElementById("voice-caption-toggle");
  const ie = document.getElementById("voice-caption-status");
  let ye = null;
  let Ie = false;
  try {
    Ie = localStorage.getItem("bosch.server3LocalCaptions") === "on";
  } catch {}
  const He = !!window.electronAPI?.setCaptionSession;
  const Ze = He
    ? window.BoschVoiceCaptions.create({
        api: window.electronAPI,
        status(i, o) {
          ie.textContent =
            i === "loading"
              ? "Preparing local subtitles…"
              : i === "ready"
                ? "Ready for nearby speech in The Isle."
                : i === "error"
                  ? String(
                      o ||
                        "Subtitles unavailable. Turn them off and on to retry.",
                    )
                  : "";
          ie.classList.toggle("hidden", !ie.textContent);
        },
      })
    : null;
  function Ct() {
    const i = He && !!window.boschVoicePtt.proximityRoom(dt());
    document
      .getElementById("voice-caption-field")
      ?.classList.toggle("hidden", !i);
    if (qt) qt.checked = Ie;
    if (!i) ie?.classList.add("hidden");
  }
  qt?.addEventListener("change", () => {
    Ie = qt.checked;
    try {
      localStorage.setItem("bosch.server3LocalCaptions", Ie ? "on" : "off");
    } catch {}
    ye?.();
  });
  window.addEventListener("beforeunload", () => Ze?.stop());
  let Le = {};
  let It = {};
  let Je = {};
  let xt = {};
  let rn = Object.create(null);
  let An = null;
  let yt = [];
  let ci = 0;
  const Mi = 6e4;
  let Ne = null;
  let ct = null;
  let Tt = {};
  let Ot = [];
  const me = {
    fitted: false,
    scale: 1,
    offsetX: 0,
    offsetY: 0,
    dragging: false,
    lastX: 0,
    lastY: 0,
    userControlled: false,
  };
  const Ut = document.getElementById("voice-connect-btn");
  const qa = document.getElementById("voice-disconnect-btn");
  const Pi = document.getElementById("voice-mute-self-btn");
  const Vr = document.getElementById("voice-status-bar");
  const Gr = document.getElementById("voice-status-text");
  const zr = document.getElementById("voice-status-icon");
  const lr = document.getElementById("voice-talking-indicator");
  const li = document.getElementById("voice-proximity-status");
  const aa = document.getElementById("voice-nearby-diagnostics");
  const Ri = document.getElementById("voice-active-speakers");
  const dr = document.getElementById("voice-controls");
  const ha = document.getElementById("voice-participants-body");
  const ur = document.getElementById("voice-participant-search");
  let lt = [];
  let Ua = null;
  let Nn = null;
  let va = null;
  let ia = null;
  let yn = null;
  let Lt = null;
  let nt = null;
  let hn = 0;
  let jt = null;
  let ra = null;
  let ba = 0;
  let Di = false;
  let Qe = false;
  let ht = false;
  let vn = 0;
  let At = "";
  let Bt = 0;
  let Kt = "";
  let Mt = "";
  let on = "";
  let Wt = "";
  let sn = "";
  let Ea = "";
  let $n = null;
  let Oi = 0;
  let bn = "";
  const oa = 3e4;
  let Ke = null;
  const Oe = document.getElementById("voice-health-status");
  const Ft = [];
  const Fi = "bosch.voice.desiredConnected";
  const Vi = 20;
  try {
    ht = localStorage.getItem(Fi) === "1";
  } catch (i) {}
  function di() {
    try {
      if (ht) localStorage.setItem(Fi, "1");
      else localStorage.removeItem(Fi);
    } catch (i) {}
  }
  function Bn() {
    try {
      if (crypto?.randomUUID) return crypto.randomUUID().slice(0, 12);
    } catch (i) {}
    return Math.random().toString(36).slice(2, 10);
  }
  function dt() {
    const i = String(
      _currentServerId || currentServer()?.id || selectedLoginServerId || "",
    ).toLowerCase();
    if (i.includes("server-1") || i.endsWith("-1")) return "server-1";
    if (i.includes("server-2") || i.endsWith("-2")) return "server-2";
    if (i.includes("gory-dev") || i.includes("server-3") || i.endsWith("-3"))
      return "server-3";
    return i ? "selected" : "unknown";
  }
  function mr(i = {}) {
    const o = ei();
    return {
      cid: At || Bn(),
      selectedServer: dt(),
      state: E
        ? String(E.state || "connected")
        : Lt
          ? "reconnecting"
          : jt
            ? "connecting"
            : "disconnected",
      roomState: E && E.state ? String(E.state) : "",
      connectionState: E && E.state ? String(E.state) : "",
      disconnectOperationId: on || Wt || "",
      connectOperationId: sn || Ea || "",
      online: navigator.onLine === true,
      intentionalDisconnect: Qe === true,
      desiredConnected: ht === true,
      durationConnectedMs: Bt ? Date.now() - Bt : 0,
      micReadyState: o.micReadyState,
      micEnded: o.micEnded,
      published: o.published,
      audioContextState: o.audioContextState,
      ...i,
    };
  }
  _voiceDiagnosticsSnapshot = () => mr();
  function cn(i, o = {}) {
    Ft.push({ t: Date.now(), label: String(i || "").slice(0, 64), ...mr(o) });
    while (Ft.length > Vi) Ft.shift();
  }
  function zn(i = {}) {
    const o = ei();
    return {
      cid: At || Bn(),
      selectedServer: dt(),
      connectionState: E && E.state ? String(E.state) : "",
      disconnectOperationId: on || Wt || "",
      connectOperationId: sn || Ea || "",
      desiredConnected: ht === true,
      intentionalDisconnect: Qe === true,
      sessionPresent: !!_token,
      accountPresent: !!_identity,
      roomBound: !!Kt,
      roomAgeMs: Bt ? Date.now() - Bt : 0,
      micReadyState: o.micReadyState,
      micEnded: o.micEnded,
      published: o.published,
      audioContextState: o.audioContextState,
      ...i,
    };
  }
  function Sa(i, o, l = {}) {
    const d = zn({
      source: String(i || "unknown").slice(0, 96),
      reason: String(o || "unspecified").slice(0, 96),
      ...l,
    });
    cn("disconnect-requested", d);
    clientLog("voice", "VOICE_DISCONNECT_REQUESTED", {
      stage: "teardown",
      category: "disconnect-requested",
      ...d,
    });
  }
  function Mn(i, o, l = {}) {
    const d = zn({
      source: String(i || "unknown").slice(0, 96),
      reason: String(o || "unspecified").slice(0, 96),
      ...l,
    });
    cn("mic-stop-requested", d);
    clientLog("voice", "MIC_STOP_REQUESTED", {
      stage: "microphone",
      category: "mic-stop-requested",
      ...d,
    });
  }
  function ui(i, o = "unspecified", l = "unknown", d = {}) {
    const m = ht === true;
    const S = i === true;
    if (m !== S) {
      const x = {
        oldDesiredConnected: m,
        newDesiredConnected: S,
        reason: String(o || "unspecified").slice(0, 96),
        source: String(l || "unknown").slice(0, 96),
        caller: String(l || "unknown").slice(0, 96),
        operationId:
          d.operationId ||
          d.disconnectOperationId ||
          d.connectOperationId ||
          "",
        disconnectOperationId: d.disconnectOperationId || "",
        connectOperationId: d.connectOperationId || "",
        selectedServer: dt(),
        activeTab: String(_activeTab || "").slice(0, 64),
        sessionPresent: !!_token,
        accountPresent: !!_identity,
        connectionState: E && E.state ? String(E.state) : "",
        roomState: E && E.state ? String(E.state) : "",
        timestamp: new Date().toISOString(),
      };
      if (m && !S) {
        x.stack = String(new Error("VOICE_INTENT_CHANGED").stack || "").slice(
          0,
          2e3,
        );
      }
      clientLog("voice", "VOICE_INTENT_CHANGED", x);
    }
    ht = S;
    di();
  }
  function Gi(i, o, l, d) {
    clientLog("voice", "BACKGROUND_API_AUTH_FAILURE", {
      stage: "background-api",
      category: "auth-failure",
      endpoint: String(i || "").slice(0, 160),
      status: o || d?.status || null,
      poll: String(l || "unknown").slice(0, 96),
      source: String(l || "unknown").slice(0, 96),
      selectedServer: dt(),
      voiceConnectionState: E && E.state ? String(E.state) : "",
      roomState: E && E.state ? String(E.state) : "",
      desiredConnected: ht === true,
      intentionalDisconnect: Qe === true,
      timestamp: new Date().toISOString(),
      message: String(d?.message || "").slice(0, 180),
    });
  }
  async function ln(i, o, l, d) {
    try {
      return await api(i, o, l, _serverUrl, { logoutOnAuthFailure: false });
    } catch (m) {
      if (m?.status === 401 || m?.status === 403) {
        Gi(o, m.status, d, m);
      }
      throw m;
    }
  }
  function dn() {
    window.electronAPI
      ?.setVoiceOverlayState?.({
        enabled: !!_identity && _voiceOverlayEnabled,
        connected: an,
        speaking: st,
        muted: V,
      })
      .catch(() => {});
  }
  _voiceOverlaySync = dn;
  window.electronAPI
    ?.getVoiceOverlayEnabled?.()
    .then((i) => {
      _voiceOverlayEnabled = i !== false;
      dn();
    })
    .catch(dn);
  function ja() {
    if (yn) return yn;
    yn = voiceBgFetch("POST", "/voice/leave").finally(() => {
      yn = null;
    });
    return yn;
  }
  function En() {
    if (!Lt) return;
    if (nt) {
      nt.timerClearedAtMs = Date.now();
      nt.timerClearedAt = new Date(nt.timerClearedAtMs).toISOString();
      clientLog(
        "voice",
        "VOICE_RECONNECT_TIMER_CLEARED",
        voiceOriginSnapshot({
          reconnectTimerId: nt.timerId,
          timerId: nt.timerId,
          timerCreatedAt: nt.timerCreatedAt,
          timerDelayMs: nt.timerDelayMs,
          timerReason: nt.timerReason,
          timerOrigin: nt.timerOrigin,
          timerClearedAt: nt.timerClearedAt,
          timerAgeMs: nt.timerClearedAtMs - nt.timerCreatedAtMs,
          stack: fullStack("VOICE_RECONNECT_TIMER_CLEARED"),
        }),
      );
    }
    clearTimeout(Lt);
    Lt = null;
    nt = null;
  }
  function zi() {
    if ($n) clearTimeout($n);
    $n = null;
    bn = "";
  }
  function wa() {
    return (
      ht === true && !!_identity && !!_token && !!voiceApiBase() && !_mfaPending
    );
  }
  function pt(i = {}) {
    if (!Oe) return;
    const o = vn ? Math.max(0, Math.round((Date.now() - vn) / 1e3)) : null;
    const l = E
      ? "connected"
      : Lt
        ? "reconnecting"
        : jt
          ? "connecting"
          : "disconnected";
    const d = [
      `State: ${i.state || l}`,
      `Reconnects: ${ba}`,
      `Room: ${Kt || i.room || "unknown"}`,
      o == null ? "Token: none" : `Token age: ${o}s`,
      `Publish: ${oe()}`,
    ];
    if (at) d.push("Playback: streaming");
    if (i.livekit) d.push(`LiveKit: ${i.livekit}`);
    if (i.participants != null) d.push(`Participants: ${i.participants}`);
    if (bn) d.push(`Shard switch: ${bn}`);
    if (Mt) d.push(`Last error: ${Mt}`);
    Oe.textContent = d.join(" | ");
  }
  function Hn(i) {
    if (t.retryDelayMs)
      return t.retryDelayMs(i, { baseMs: 500, maxMs: 8e3, factor: 1.8 });
    return Math.min(8e3, Math.round(500 * Math.pow(1.8, Math.max(0, i))));
  }
  function vt(i) {
    if (t.isPermanentError) return t.isPermanentError(i);
    const o = String(i?.message || i || "");
    return (
      i?.status === 426 ||
      o.includes("Voice app update required") ||
      o.includes("Install the required update") ||
      o.includes("Invalid or revoked token") ||
      o.includes("MFA required") ||
      o.includes("Insufficient role")
    );
  }
  async function _a(i, o, l = 3) {
    let d = null;
    for (let m = 0; m < l; m += 1) {
      if (Qe) throw new Error("Voice disconnect requested");
      try {
        return await o();
      } catch (S) {
        d = S;
        Mt = `${i}: ${String(S?.message || S).slice(0, 180)}`;
        pt();
        if (vt(S) || m >= l - 1) break;
        await new Promise((x) => setTimeout(x, Hn(m)));
      }
    }
    throw d || new Error(`${i} failed`);
  }
  function ka(i = "auto-reconnect", o = "scheduleVoiceReconnect", l = {}) {
    if (Lt || Qe || !wa()) return;
    ba += 1;
    const d = t.retryDelayMs
      ? t.retryDelayMs(ba - 1, { baseMs: 1e3, maxMs: 3e4, factor: 1.6 })
      : Math.min(3e4, Math.round(1e3 * Math.pow(1.6, Math.min(ba - 1, 8))));
    const m = {
      timerId: `voice-reconnect-${++hn}`,
      timerCreatedAtMs: Date.now(),
      timerCreatedAt: new Date().toISOString(),
      timerDelayMs: d,
      timerReason: String(i || "auto-reconnect").slice(0, 120),
      timerOrigin: String(o || "scheduleVoiceReconnect").slice(0, 120),
      ...l,
    };
    nt = m;
    clientLog(
      "voice",
      "VOICE_RECONNECT_TIMER_CREATED",
      voiceOriginSnapshot({
        reconnectTimerId: m.timerId,
        timerId: m.timerId,
        timerCreatedAt: m.timerCreatedAt,
        timerDelayMs: m.timerDelayMs,
        timerReason: m.timerReason,
        timerOrigin: m.timerOrigin,
        stack: fullStack("VOICE_RECONNECT_TIMER_CREATED"),
      }),
    );
    logVoiceConnectOrigin("reconnect-timer-scheduled", {
      reconnectTimerId: m.timerId,
      timerId: m.timerId,
      timerCreatedAt: m.timerCreatedAt,
      timerDelayMs: m.timerDelayMs,
      timerReason: m.timerReason,
      timerOrigin: m.timerOrigin,
    });
    cn("reconnect-scheduled", { delayMs: d });
    ma("", `Disconnected - reconnecting in ${Math.ceil(d / 1e3)}s`);
    pt({ state: `reconnecting in ${Math.ceil(d / 1e3)}s` });
    Lt = setTimeout(() => {
      const S = m;
      S.timerFiredAtMs = Date.now();
      S.timerFiredAt = new Date(S.timerFiredAtMs).toISOString();
      const x = !!S.timerClearedAtMs;
      clientLog(
        "voice",
        x
          ? "VOICE_RECONNECT_TIMER_FIRED_AFTER_CLEAR"
          : "VOICE_RECONNECT_TIMER_FIRED",
        voiceOriginSnapshot({
          reconnectTimerId: S.timerId,
          timerId: S.timerId,
          timerCreatedAt: S.timerCreatedAt,
          timerDelayMs: S.timerDelayMs,
          timerReason: S.timerReason,
          timerOrigin: S.timerOrigin,
          timerClearedAt: S.timerClearedAt || "",
          timerFiredAt: S.timerFiredAt,
          timerAgeMs: S.timerFiredAtMs - S.timerCreatedAtMs,
          stack: fullStack(
            x
              ? "VOICE_RECONNECT_TIMER_FIRED_AFTER_CLEAR"
              : "VOICE_RECONNECT_TIMER_FIRED",
          ),
        }),
      );
      Lt = null;
      if (nt === S) nt = null;
      const N = logVoiceConnectOrigin("reconnect-timer-fired", {
        reconnectTimerId: S.timerId,
        timerId: S.timerId,
        timerCreatedAt: S.timerCreatedAt,
        timerDelayMs: S.timerDelayMs,
        timerReason: S.timerReason,
        timerOrigin: S.timerOrigin,
        timerClearedAt: S.timerClearedAt || "",
        timerFiredAt: S.timerFiredAt,
        timerAgeMs: S.timerFiredAtMs - S.timerCreatedAtMs,
      });
      Tr({
        connectOperationId: N,
        source: "reconnect-timer",
        origin: "reconnect-timer-fired",
      }).catch((F) => console.warn("voice reconnect failed:", F));
    }, d);
  }
  ha.addEventListener("click", function (i) {
    const o = i.target.closest(".voice-mute-btn");
    if (!o) return;
    fc(o.dataset.steam, o.dataset.muted === "true");
  });
  ur?.addEventListener("input", () => Ci());
  const _e = document.getElementById("voice-mic-select");
  const Nt = document.getElementById("voice-speaker-select");
  const Pt = document.getElementById("voice-ptt-bind-btn");
  const Pn = document.getElementById("voice-controller-status");
  const Pe = document.getElementById("voice-ns-toggle");
  const Ca = document.getElementById("voice-ec-toggle");
  const mi = document.getElementById("voice-agc-toggle");
  const qn = document.getElementById("voice-remote-volume-slider");
  const Ka = document.getElementById("voice-remote-volume-label");
  const Yt = document.getElementById("voice-gain-slider");
  const Wa = document.getElementById("voice-gain-label");
  const Xt = document.getElementById("voice-gate-slider");
  const Sn = document.getElementById("voice-gate-label");
  const sa = document.getElementById("voice-monitor-toggle");
  const Ia = document.getElementById("voice-self-echo-toggle");
  const xa = document.getElementById("voice-ptt-beep-toggle");
  const Zt = document.getElementById("voice-streaming-toggle");
  const Fe = document.getElementById("voice-zone-canvas");
  const W = Fe?.getContext("2d");
  const un = document.getElementById("voice-zone-reset-view");
  const Un = document.getElementById("voice-zone-name");
  const Rn = document.getElementById("voice-zone-effect");
  const jn = document.getElementById("voice-zone-minz");
  const ft = document.getElementById("voice-zone-maxz");
  const wn = document.getElementById("voice-zone-player");
  const pi = document.getElementById("voice-zone-points");
  const Ya = document.getElementById("voice-zone-list");
  const ca = document.getElementById("voice-zone-status");
  const Ta = document.getElementById("voice-zone-saved-status");
  const Kn = document.getElementById("voice-meter-fill");
  const Wn = document.getElementById("voice-meter-label");
  const Xa = document.getElementById("voice-global-bitrate-section");
  const La = document.getElementById("voice-global-bitrate-select");
  const Yn = document.getElementById("voice-global-bitrate-apply");
  const Vt = document.getElementById("voice-global-bitrate-status");
  const Xn = document.getElementById("voice-global-bitrate-current");
  let bt = 1;
  let Zn = 1;
  let mn = 0;
  let We = false;
  let Jn = false;
  let Aa = true;
  let Dn = true;
  let at = false;
  let p = false;
  let v = false;
  let L = null;
  let B = -1;
  let I = null;
  let M = null;
  let G = null;
  let H = null;
  const fe = [
    "A / Cross",
    "B / Circle",
    "X / Square",
    "Y / Triangle",
    "LB / L1",
    "RB / R1",
    "LT / L2",
    "RT / R2",
    "Back / Share",
    "Start / Options",
    "L3 (Left Stick)",
    "R3 (Right Stick)",
    "D-Pad Up",
    "D-Pad Down",
    "D-Pad Left",
    "D-Pad Right",
  ];
  function xe(i) {
    return fe[i] || "Button " + i;
  }
  function Se() {
    if (Pe) Pe.checked = false;
    if (Xt) Xt.value = "0";
    if (Sn) Sn.textContent = "Off";
    mn = 0;
  }
  Se();
  function ce() {
    if (at) return { ...C };
    const i = $ || A;
    return { ...w, audioPreset: { maxBitrate: i }, audioBitrate: i };
  }
  function qe(i) {
    if (at) return;
    try {
      const o = E?.engine?.pcManager?.publisher?.pc;
      if (!o || typeof o.getSenders !== "function") return;
      const l = [];
      o.getSenders().forEach((d) => {
        if (!d?.track || d.track.kind !== "audio") return;
        const m = d.getParameters();
        if (!m?.encodings?.length) return;
        m.encodings.forEach((S) => {
          S.maxBitrate = i;
        });
        l.push([d, m]);
      });
      l.forEach(([d, m]) => d.setParameters(m).catch(() => {}));
    } catch (o) {}
  }
  function oe() {
    const i = ce();
    return at
      ? `streaming raw ${Math.round(i.audioBitrate / 1e3)}kbps`
      : `standard ${Math.round(i.audioBitrate / 1e3)}kbps`;
  }
  function Et() {
    if (G) return;
    let i = true;
    G = setInterval(() => {
      if (!Ce || !R || !v || B < 0 || Z) return;
      const o =
        document.hasFocus() && navigator.getGamepads
          ? navigator.getGamepads()
          : [];
      let l = false;
      let d = false;
      for (const m of o) {
        if (!m || m.connected === false) continue;
        const S = m.buttons[B];
        if (S) d = true;
        if (S && S.pressed) {
          l = true;
          break;
        }
      }
      if (!d) i = true;
      else if (!l) i = false;
      vi({
        generation: ue,
        sequence: ++na,
        at: Date.now(),
        pressed: i ? null : l,
        physicalPoll: d,
      });
    }, 50);
  }
  function Ue() {
    if (G) {
      clearInterval(G);
      G = null;
    }
  }
  Yt.addEventListener("input", () => {
    bt = parseInt(Yt.value, 10) / 100;
    Wa.textContent = Yt.value + "%";
    if (_n) _n.gain.value = bt;
    if (ea) ea.gain.value = U ? 0 : bt;
    it();
  });
  qn?.addEventListener("input", () => {
    const i = parseInt(qn.value, 10);
    Zn = Math.max(0, Math.min(1.2, (Number.isFinite(i) ? i : 100) / 100));
    if (Ka) Ka.textContent = Math.round(Zn * 100) + "%";
    it();
    applyGains();
  });
  Xt.addEventListener("input", () => {
    const i = Math.max(0, Math.min(60, parseInt(Xt.value, 10) || 0));
    Xt.value = String(i);
    mn = We ? i : 0;
    Sn.textContent = !We || i === 0 ? "Off" : i + "%";
    it();
  });
  const we = document.getElementById("voice-gate-enabled");
  const St = document.getElementById("voice-gate-field");
  we?.addEventListener("change", () => {
    We = !!we.checked;
    if (St) St.classList.toggle("hidden", !We);
    const i = Math.max(0, Math.min(60, parseInt(Xt.value, 10) || 0));
    mn = We ? i : 0;
    Sn.textContent = !We || i === 0 ? "Off" : i + "%";
    it();
  });
  sa.addEventListener("change", () => {
    Jn = sa.checked;
    it();
    if (Jn) {
      const i = (_e.options[_e.selectedIndex] || {}).text || "";
      if (
        i.toLowerCase().includes("goxlr") ||
        i.toLowerCase().includes("helicon") ||
        i.toLowerCase().includes("focusrite") ||
        i.toLowerCase().includes("scarlett")
      ) {
        toast(
          "Monitor mode may cause feedback loops on audio interfaces. Use headphones and check your hardware routing",
          "error",
        );
      }
    }
    if (Ve && _n) {
      if (Jn) {
        try {
          _n.connect(Ve.destination);
        } catch (i) {}
      } else {
        try {
          _n.disconnect(Ve.destination);
        } catch (i) {}
      }
    }
  });
  Ia.addEventListener("change", () => {
    Aa = Ia.checked;
    it();
    Eo();
    bi(ua);
  });
  xa?.addEventListener("change", () => {
    Dn = !!xa.checked;
    it();
  });
  Zt?.addEventListener("change", () => {
    at = !!Zt.checked;
    it();
    pt();
    if (E) toast("Reconnect voice to apply Streaming mode.");
  });
  Yn?.addEventListener("click", async () => {
    if (!canViewRole(_identity?.role || "player", "owner")) return;
    const i = parseInt(La?.value || "32000", 10);
    if (!k.has(i)) {
      if (Vt) Vt.textContent = "Invalid bitrate selection.";
      return;
    }
    if (Yn) Yn.disabled = true;
    if (Vt) Vt.textContent = "Applying…";
    try {
      await voiceApi("PUT", "/voice/config", { voice_bitrate_bps: i });
      if (Vt) Vt.textContent = "Applied globally.";
    } catch (o) {
      if (Vt) Vt.textContent = `Error: ${o.message || "Failed"}`;
    } finally {
      if (Yn) Yn.disabled = false;
    }
  });
  function Jt(i) {
    const o = !!i;
    const l = o ? true : at ? false : !!Ca.checked;
    const d = false;
    return {
      noiseSuppression: o,
      echoCancellation: l,
      autoGainControl: d,
      googEchoCancellation: l,
      googEchoCancellation2: l,
      googAutoGainControl: d,
      googAutoGainControl2: d,
      googHighpassFilter: l,
      googTypingNoiseDetection: false,
      sampleRate: { ideal: 48e3 },
      channelCount: { ideal: 1 },
      latency: { ideal: 0.01 },
    };
  }
  function Na() {
    return Jt(!!(Pe && Pe.checked));
  }
  function fi(i) {
    const o = String(i || "").trim();
    return !o || o === "default" || o === "communications";
  }
  function pr(i) {
    if (!i) return;
    i.getTracks().forEach((o) => {
      try {
        o.stop();
      } catch (l) {}
    });
  }
  function gi(i = "interactive") {
    try {
      return new AudioContext({ latencyHint: i, sampleRate: 48e3 });
    } catch (o) {
      return new AudioContext({ latencyHint: i });
    }
  }
  async function yi(i, o = {}, l = false) {
    const d = String(i || "").trim();
    if (l && d) {
      return navigator.mediaDevices.getUserMedia({
        audio: { ...o, deviceId: { exact: d } },
      });
    }
    if (!fi(d)) {
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: { ...o, deviceId: { exact: d } },
        });
      } catch (S) {}
    }
    const m = { ...o };
    if (!fi(d)) m.deviceId = { ideal: d };
    return navigator.mediaDevices.getUserMedia({ audio: m });
  }
  const Hi = "voice_prefs_v1";
  function Hr(i) {
    const o = Object.create(null);
    if (!i || typeof i !== "object" || Array.isArray(i)) return o;
    Object.entries(i)
      .slice(0, 500)
      .forEach(([l, d]) => {
        const m = Number(d);
        if (!l || l.length > 128 || !Number.isFinite(m)) return;
        o[l] = Math.max(10, Math.min(200, Math.round(m)));
      });
    return o;
  }
  function $t(i) {
    const o = Number(rn[i] ?? 100);
    return Math.max(10, Math.min(200, Number.isFinite(o) ? o : 100));
  }
  function it() {
    const i = _e.options[_e.selectedIndex];
    const o = Nt.options[Nt.selectedIndex];
    const l = {
      micId: (E && zt)?.id ?? _e.value,
      micLabel: (E && zt)?.label ?? i?.textContent ?? "",
      speakerId: Nt.value,
      speakerLabel: o ? o.textContent : "",
      mode: z,
      pttKey: Y,
      pttNativeKeycode: L,
      pttIsMouseBtn: p,
      pttIsGamepad: v,
      pttGamepadButton: B,
      pttMouseNativeButton: I,
      pttControllerBinding: M,
      gain: Yt.value,
      remoteVolume: qn ? qn.value : Math.round(Zn * 100),
      gate: We ? String(Xt.value) : "0",
      ns: !!(Pe && Pe.checked),
      noiseSuppressionEnabled: !!(Pe && Pe.checked),
      noiseGateEnabled: !!We,
      noiseGateThreshold: Math.max(
        0,
        Math.min(60, parseInt(Xt.value, 10) || 0),
      ),
      ec: Ca.checked,
      agc: mi.checked,
      monitor: sa.checked,
      selfEcho: Ia.checked,
      pttBeeps: Dn,
      streamingMode: at,
      participantVolumes: { ...rn },
    };
    try {
      localStorage.setItem(Hi, JSON.stringify(l));
    } catch (d) {}
  }
  function hi() {
    try {
      const i = localStorage.getItem(Hi);
      if (!i) return null;
      return JSON.parse(i);
    } catch (i) {
      return null;
    }
  }
  function ge(i) {
    Ct();
    if (!i) return;
    if (i.mode !== z) {
      try {
        localStorage.setItem(Hi, JSON.stringify({ ...i, mode: z }));
      } catch (d) {}
    }
    if (i.pttKey) {
      const d = i.pttKey;
      const m = !!i.pttIsMouseBtn;
      const S = !!i.pttIsGamepad;
      const x = Number.isInteger(i.pttNativeKeycode)
        ? i.pttNativeKeycode
        : null;
      const N = i.pttGamepadButton ?? -1;
      const F = Number.isInteger(i.pttMouseNativeButton)
        ? i.pttMouseNativeButton
        : null;
      const D =
        i.pttControllerBinding && typeof i.pttControllerBinding === "object"
          ? i.pttControllerBinding
          : null;
      if (S && (D || N >= 0)) {
        Y = d;
        L = null;
        p = false;
        v = true;
        B = N;
        I = null;
        M = D;
        Pt.textContent = D?.label || "Controller: " + xe(N);
      } else if (d === "Mouse0" || (m && d === "Mouse0")) {
        Y = "Space";
        L = null;
        p = false;
        v = false;
        B = -1;
        I = null;
        M = null;
        Pt.textContent = "Space";
      } else {
        Y = d;
        L = m ? null : x;
        p = m;
        v = false;
        B = -1;
        I = m ? F : null;
        M = null;
        const q = {
          Mouse1: "Middle Click",
          Mouse2: "Right Click",
          Mouse3: "Back Button",
          Mouse4: "Forward Button",
        };
        Pt.textContent = q[Y] || Y.replace("Key", "").replace("Digit", "");
      }
    }
    if (i.remoteVolume != null && qn && Ka) {
      qn.value = String(i.remoteVolume);
      const d = parseInt(qn.value, 10);
      Zn = Math.max(0, Math.min(1.2, (Number.isFinite(d) ? d : 100) / 100));
      Ka.textContent = Math.round(Zn * 100) + "%";
    }
    if (i.gain != null) {
      Yt.value = i.gain;
      bt = parseInt(i.gain, 10) / 100;
      Wa.textContent = i.gain + "%";
    }
    if (Pe) Pe.checked = i.noiseSuppressionEnabled === true;
    const o = document.getElementById("voice-gate-enabled");
    We = i.noiseGateEnabled === true;
    if (o) o.checked = We;
    if (We && i.noiseGateThreshold != null && Xt) {
      const d = Math.max(
        0,
        Math.min(60, parseInt(i.noiseGateThreshold, 10) || 0),
      );
      Xt.value = String(d);
      mn = d;
      if (Sn) Sn.textContent = d === 0 ? "Off" : d + "%";
    } else {
      mn = 0;
      if (Sn && !We) Sn.textContent = "Off";
    }
    const l = document.getElementById("voice-gate-field");
    if (l) l.classList.toggle("hidden", !We);
    if (i.ec != null) Ca.checked = i.ec;
    mi.checked = false;
    if (i.monitor != null) {
      sa.checked = i.monitor;
      Jn = i.monitor;
    }
    if (i.selfEcho != null) {
      Ia.checked = i.selfEcho;
      Aa = i.selfEcho;
    }
    if (i.pttBeeps != null) {
      Dn = !!i.pttBeeps;
      if (xa) xa.checked = Dn;
    }
    if (i.streamingMode != null) {
      at = !!i.streamingMode;
      if (Zt) Zt.checked = at;
    }
    rn = Hr(i.participantVolumes);
  }
  function X(i = false) {
    const o = Ce && !V && !Z;
    const l = {
      enabled: o,
      pttKey: Y,
      pttNativeKeycode: L,
      pttIsMouseBtn: p,
      pttIsGamepad: v,
      pttGamepadButton: B,
      pttMouseNativeButton: I,
      pttControllerBinding: M,
    };
    const d = JSON.stringify(l);
    if (i && d === Me) return;
    Me = d;
    const m = (ue = ne.reset());
    na = 0;
    Qn("input-configuration");
    Ue();
    window.electronAPI
      ?.setPttHookConfig?.({ generation: m, ...l })
      .then((S) => {
        if (m !== ue || !o) return;
        if (v && !S?.controllerAvailable && !M && B >= 0) {
          Et();
        } else if (v ? !S?.controllerAvailable : !S?.available) {
          toast(
            "This push-to-talk input is unavailable. Choose another button in Voice settings.",
            "error",
          );
        }
      })
      .catch(() => {});
  }
  async function Re(i = false) {
    if (!Pn || !window.electronAPI?.getPttControllerStatus) return;
    try {
      const o = await window.electronAPI.getPttControllerStatus();
      if (o?.diagnostic) $e(o.diagnostic);
      if (!o?.available) {
        Pn.textContent = "Native controller input unavailable";
        if (i)
          toast(
            "Native controller input is unavailable in this build.",
            "error",
          );
        return;
      }
      const l = Array.isArray(o.devices) ? o.devices : [];
      if (l.length === 0) {
        Pn.textContent = "No controller detected";
        if (i) toast("No controller detected by native input.", "error");
        return;
      }
      const d = l
        .slice(0, 2)
        .map((m) => m.label || "Controller")
        .join(", ");
      Pn.textContent = `${l.length} controller${l.length === 1 ? "" : "s"} detected: ${d}`;
      if (o?.diagnostic) $e(o.diagnostic);
      if (i) toast("Controller input detected.");
    } catch (o) {
      Pn.textContent = "Controller check failed";
      if (i) toast(o.message || "Controller check failed", "error");
    }
  }
  function $e(i) {
    if (!Pn || !i) return;
    const o = i.xinput || {};
    const l = Array.isArray(o.slots) ? o.slots.filter((S) => S.connected) : [];
    const d = l[0] || null;
    const m = [];
    m.push(`XInput ${o.available ? "loaded" : "not loaded"}`);
    if (o.dll) m.push(o.dll);
    if (o.error) m.push(`error: ${o.error}`);
    m.push(`${l.length} Xbox pad${l.length === 1 ? "" : "s"}`);
    m.push(o.polling ? "polling" : "not polling");
    m.push(o.pressed ? "button DOWN" : "button up");
    if (d)
      m.push(`buttons=${d.buttons} LT=${d.leftTrigger} RT=${d.rightTrigger}`);
    if (i.effectiveBinding?.label) m.push(`bind=${i.effectiveBinding.label}`);
    Pn.textContent = m.join(" | ");
  }
  window.electronAPI?.onPttControllerDiagnostic?.($e);
  function Be() {
    if (Te) {
      try {
        Te.source.disconnect(Te.analyser);
      } catch (i) {}
      Te = null;
    }
    tt = 0;
  }
  function ut() {
    Ee?.close();
    Ee = null;
    Be();
  }
  function pn(i) {
    if (!Ee) return;
    if (!i || !da) {
      Be();
      Ee.update(false);
      return;
    }
    try {
      if (Te?.source !== da) {
        Be();
        const l = da.context.createAnalyser();
        l.fftSize = 2048;
        da.connect(l);
        Te = { source: da, analyser: l, samples: new Float32Array(l.fftSize) };
      }
      Te.analyser.getFloatTimeDomainData(Te.samples);
      const o = performance.now();
      if (window.boschVoicePtt.hasAudibleSignal(Te.samples)) tt = o + 300;
      Ee.update(o < tt, true);
    } catch (o) {
      Be();
      Ee.update(false);
    }
  }
  function la() {
    clearTimeout(nn);
    nn = null;
  }
  function Qn(i = "input-timeout") {
    la();
    const o = Ce && R && !Z && !V ? ne.remaining() : 0;
    const l = o > 0;
    U = !l;
    window.boschVoicePtt.gateMedia(
      R?.mediaStreamTrack,
      Gt,
      { volume: ea, deadline: da },
      bt,
      da?.context.currentTime || 0,
      o,
    );
    pn(l);
    if (o)
      nn = setTimeout(() => {
        if (ee && ne.remaining() <= 0)
          clientLog("voice", "VOICE_PTT_INPUT_EXPIRED");
        Qn();
      }, o + 1);
    if (ee !== l) {
      ee = l;
      if (!l) {
        const d = V
          ? "server-mute"
          : !Ce || !R
            ? "session-unavailable"
            : Z
              ? "rebinding"
              : i;
        clientLog("voice", "PTT_TRANSMISSION_ENDED", { reason: d });
      }
      if (R) Ps(l ? "down" : "up");
    }
    lr.style.display = l ? "inline" : "none";
    if (st !== l) {
      st = l;
      dn();
    }
    Rs();
  }
  function vi(i) {
    if (!Ce || Z || V) return;
    const o = ne.sample(i);
    Qn(o);
  }
  function Ms() {
    if (H) return H;
    const i = new AudioContext({ latencyHint: "interactive" });
    H = i;
    keepAudioContextAlive(i);
    return i;
  }
  function Ps(i) {
    if (!Dn) return;
    const o = Ms();
    o.resume().catch(() => {});
    const l = o.currentTime;
    const d = o.createOscillator();
    const m = o.createGain();
    const S = i === "down" ? 880 : 660;
    const x = 0.055;
    d.type = "sine";
    d.frequency.setValueAtTime(S, l);
    m.gain.setValueAtTime(1e-4, l);
    m.gain.exponentialRampToValueAtTime(0.02, l + 0.012);
    m.gain.exponentialRampToValueAtTime(1e-4, l + x);
    d.connect(m);
    m.connect(o.destination);
    d.start(l);
    d.stop(l + x + 0.01);
    d.onended = () => {
      try {
        d.disconnect();
      } catch (N) {}
      try {
        m.disconnect();
      } catch (N) {}
    };
  }
  function Rs() {
    Pi.disabled = true;
    Pi.title = V
      ? "Voice disabled while dead or out of game"
      : "Hold your configured push-to-talk button to speak";
    Pi.textContent = V ? "Voice Disabled" : ee ? "Transmitting" : "PTT Ready";
  }
  function fr() {
    Qn();
  }
  window.electronAPI?.onGlobalPttState?.(vi);
  window.addEventListener("beforeunload", ut);
  window.addEventListener("blur", () => {
    if (Ce && G) X();
  });
  let $a = null;
  let gr = false;
  let Ve = null;
  let Za = null;
  let Ja = null;
  let _n = null;
  let ea = null;
  let Qa = null;
  let da = null;
  let Qt = null;
  let Gt = null;
  let zt = null;
  let qi = null;
  let vo = null;
  let Ge = null;
  let ua = "";
  let bo = 0;
  function Eo() {
    if (Ge) return true;
    if (!Gt) return false;
    const i = Gt.getAudioTracks()[0];
    if (!i || i.readyState !== "live") return false;
    const o = Qt || new AudioContext({ latencyHint: "interactive" });
    Qt = o;
    keepAudioContextAlive(o);
    o.resume().catch(() => {});
    const l = o.createMediaStreamSource(Gt);
    ea = o.createGain();
    ea.gain.value = U ? 0 : bt;
    Qa = o.createGain();
    Qa.gain.value = 1;
    l.connect(ea);
    ea.connect(Qa);
    Ge = So(o, Qa);
    bi(ua);
    return true;
  }
  function Ds(i, o, l) {
    const d = i.sampleRate;
    const m = Math.max(1, Math.floor(d * o));
    const S = i.createBuffer(2, m, d);
    for (let x = 0; x < S.numberOfChannels; x++) {
      const N = S.getChannelData(x);
      for (let F = 0; F < m; F++) {
        N[F] = (Math.random() * 2 - 1) * Math.pow(1 - F / m, l);
      }
    }
    return S;
  }
  function So(i, o) {
    const l = i.createConvolver();
    const d = i.createGain();
    const m = window.BoschVoiceZoneEcho.create(i, [0.12, 0.28, 0.38]);
    const S = i.createBiquadFilter();
    const x = i.createGain();
    const N = i.createGain();
    l.buffer = Ds(i, 1.25, 2.1);
    d.gain.value = 0;
    S.type = "lowpass";
    S.frequency.value = 1800;
    x.gain.value = 0;
    N.gain.value = 0;
    o.connect(l);
    l.connect(d);
    d.connect(i.destination);
    o.connect(m.input);
    m.output.connect(S);
    S.connect(x);
    x.connect(i.destination);
    m.output.connect(N);
    N.connect(m.input);
    return {
      ctx: i,
      reverbGain: d,
      delayGain: x,
      feedbackGain: N,
      delayNode: m,
      delayFilter: S,
    };
  }
  function bi(i) {
    if (!Ge) return;
    const o = Ge.ctx;
    const l =
      Aa &&
      ["cave_reverb", "tunnel_echo", "open_valley_echo", "radio_echo"].includes(
        i,
      )
        ? i
        : "";
    if (Ge.effect === l) return;
    Ge.effect = l;
    Ge.reverbGain.gain.setTargetAtTime(0, o.currentTime, 0.05);
    Ge.delayGain.gain.setTargetAtTime(0, o.currentTime, 0.05);
    Ge.feedbackGain.gain.setTargetAtTime(0, o.currentTime, 0.05);
    Ge.delayFilter.frequency.setTargetAtTime(1800, o.currentTime, 0.05);
    if (l === "cave_reverb") {
      Ge.reverbGain.gain.setTargetAtTime(0.48, o.currentTime, 0.08);
    } else if (l === "open_valley_echo") {
      Ge.reverbGain.gain.setTargetAtTime(0.14, o.currentTime, 0.08);
      Ge.delayGain.gain.setTargetAtTime(0.22, o.currentTime, 0.08);
      Ge.feedbackGain.gain.setTargetAtTime(0.16, o.currentTime, 0.08);
      Ge.delayNode.select(0.38);
      Ge.delayFilter.frequency.setTargetAtTime(2600, o.currentTime, 0.08);
    } else if (l === "tunnel_echo") {
      Ge.delayGain.gain.setTargetAtTime(0.28, o.currentTime, 0.08);
      Ge.feedbackGain.gain.setTargetAtTime(0.28, o.currentTime, 0.08);
      Ge.delayNode.select(0.28);
      Ge.delayFilter.frequency.setTargetAtTime(1500, o.currentTime, 0.08);
    } else if (l === "radio_echo") {
      Ge.delayGain.gain.setTargetAtTime(0.18, o.currentTime, 0.08);
      Ge.feedbackGain.gain.setTargetAtTime(0.12, o.currentTime, 0.08);
      Ge.delayNode.select(0.12);
      Ge.delayFilter.frequency.setTargetAtTime(1100, o.currentTime, 0.08);
    }
  }
  function qr(i) {
    return [
      "cave_reverb",
      "tunnel_echo",
      "open_valley_echo",
      "muffle",
      "radio_echo",
    ].includes(i);
  }
  function Os(i) {
    return [
      "cave_reverb",
      "tunnel_echo",
      "open_valley_echo",
      "radio_echo",
    ].includes(i);
  }
  function Fs(i, o, l) {
    if (!Array.isArray(l) || l.length < 3) return false;
    let d = false;
    let m = l.length - 1;
    for (let S = 0; S < l.length; S++) {
      const x = l[S];
      const N = l[m];
      const F = Number(x?.y);
      const D = Number(N?.y);
      if (F > o !== D > o) {
        const q = Number(x?.x);
        const J = Number(N?.x);
        if (
          Number.isFinite(q) &&
          Number.isFinite(J) &&
          i < ((J - q) * (o - F)) / (D - F || 1e-6) + q
        ) {
          d = !d;
        }
      }
      m = S;
    }
    return d;
  }
  function Rt() {
    return canViewRole(effectiveRole(), "admin");
  }
  function wo() {
    if (La) La.value = String($);
    if (Xn) {
      Xn.textContent = `Global: ${($ / 1e3).toFixed(0)} kbps`;
    }
  }
  function Vs() {
    const i = Rt();
    document.querySelectorAll(".voice-admin-only").forEach((l) => {
      l.classList.toggle("hidden", !i);
    });
    const o = canViewRole(_identity?.role || "player", "owner");
    if (Xa) Xa.classList.toggle("hidden", !o);
    if (o) wo();
  }
  function Ei(i, o) {
    for (const l of o) {
      const d = i?.[l];
      if (d === void 0 || d === null || d === "") continue;
      const m = Number(d);
      if (Number.isFinite(m)) return m;
    }
    return NaN;
  }
  function _o(i) {
    if (!i || typeof i !== "object") return null;
    const o = i.location || i.loc || i.position || i.coords || i;
    const l = Ei(i, ["x", "X", "loc_x", "pos_x"]);
    const d = Ei(i, ["y", "Y", "loc_y", "pos_y"]);
    const m = Ei(i, ["z", "Z", "loc_z", "pos_z"]);
    const S = {
      x: Number.isFinite(l) ? l : Ei(o, ["x", "X"]),
      y: Number.isFinite(d) ? d : Ei(o, ["y", "Y"]),
      z: Number.isFinite(m) ? m : Ei(o, ["z", "Z"]),
    };
    return Number.isFinite(S.x) && Number.isFinite(S.y) ? S : null;
  }
  async function dl() {
    if (!canUseProtectedApi()) return false;
    const i = _identity?.steam || _identity?.steam_id || _identity?.id;
    if (!i) return false;
    try {
      const o = canViewRole(
        (_identity && _identity.role) || "player",
        "trial_admin",
      )
        ? `${_serverUrl}/api/players/positions`
        : `${voiceApiBase()}/api/voice/my-position`;
      const [l, d] = await Promise.all([
        Date.now() - ci > Mi
          ? voiceBgFetch("GET", "/voice/zones").then((F) => {
              ci = Date.now();
              return F ?? yt;
            })
          : Promise.resolve(yt),
        fetch(o, {
          headers: {
            Authorization: `Bearer ${_token}`,
            "Content-Type": "application/json",
          },
        })
          .then((F) => (F.ok ? F.json() : null))
          .catch(() => null),
      ]);
      if (Array.isArray(l)) yt = l;
      const m =
        d && typeof d === "object" && !d.steam ? d : d ? { [i]: d } : null;
      const S = m?.[i] || m?.[String(i)];
      const x = _o(S);
      let N = "";
      if (x) {
        const F = 2500;
        for (const D of yt) {
          const q = Number(D?.min_z ?? -1e6);
          const J = Number(D?.max_z ?? 1e6);
          const se = Number.isFinite(x.z) ? x.z : 0;
          if (se < Math.min(q, J) - F || se > Math.max(q, J) + F) continue;
          if (Os(D?.effect) && Fs(x.x, x.y, D?.points)) {
            N = D.effect;
            break;
          }
        }
      }
      if (N !== ua) {
        ua = N;
        bi(ua);
        bo = Date.now() + 1500;
        return true;
      }
      bo = Date.now() + 1500;
    } catch (o) {}
    return false;
  }
  async function Si(i) {
    yr();
    try {
      $a = await yi(i, {
        noiseSuppression: false,
        echoCancellation: false,
        autoGainControl: false,
      });
      gr = true;
      Ve = gi("interactive");
      keepAudioContextAlive(Ve);
      await Ve.resume();
      const o = $a.getAudioTracks()[0];
      if (!o || o.readyState !== "live") {
        throw new Error("Audio track not live: " + (o ? o.readyState : "none"));
      }
      const l = o.getSettings();
      console.log("Meter track:", o.label, l);
      const d = Ve.createMediaStreamSource($a);
      _n = Ve.createGain();
      _n.gain.value = bt;
      d.connect(_n);
      Ja = Ve.createGain();
      Ja.gain.value = 1;
      _n.connect(Ja);
      const m = Ve.createAnalyser();
      m.fftSize = 256;
      _n.connect(m);
      const S = Ve.createAnalyser();
      S.fftSize = 256;
      Ja.connect(S);
      if (Jn) _n.connect(Ve.destination);
      const x = new Uint8Array(m.frequencyBinCount);
      const N = setInterval(() => {
        if (!Ve) {
          clearInterval(N);
          return;
        }
        if (mn > 0) {
          m.getByteFrequencyData(x);
          const J = x.reduce((Q, j) => Q + j, 0) / x.length;
          const se = (mn / 60) * 60;
          Ja.gain.setTargetAtTime(J > se ? 1 : 0, Ve.currentTime, 0.012);
        } else {
          Ja.gain.setTargetAtTime(1, Ve.currentTime, 0.012);
        }
      }, 25);
      const F = new Uint8Array(S.frequencyBinCount);
      const D = () => {
        if (!Ve) return;
        S.getByteFrequencyData(F);
        const J = F.reduce((Q, j) => Q + j, 0) / F.length;
        const se = Math.min(100, Math.round((J / 128) * 100 * 2.5));
        Kn.style.width = se + "%";
        Kn.style.background =
          se > 80 ? "#f87171" : se > 50 ? "#facc15" : "#4ade80";
        Wn.textContent = se + "%";
        Za = requestAnimationFrame(D);
      };
      Za = requestAnimationFrame(D);
      const q = document.getElementById("voice-active-device-label");
      if (q) q.textContent = o.label || "unknown device";
    } catch (o) {
      Wn.textContent = "err";
      console.warn("startMeter failed:", o);
      toast("Mic access failed: " + o.message, "error");
    }
  }
  async function Ur(i) {
    yr();
    const o = i?.getAudioTracks?.()[0];
    if (!o || o.readyState !== "live") return;
    try {
      $a = i;
      gr = false;
      Ve = gi("interactive");
      keepAudioContextAlive(Ve);
      await Ve.resume();
      const l = Ve.createMediaStreamSource(i);
      const d = Ve.createAnalyser();
      d.fftSize = 256;
      l.connect(d);
      const m = new Uint8Array(d.frequencyBinCount);
      const S = () => {
        if (!Ve || $a !== i) return;
        d.getByteFrequencyData(m);
        const N = m.reduce((D, q) => D + q, 0) / m.length;
        const F = Math.min(100, Math.round((N / 128) * 250));
        Kn.style.width = F + "%";
        Kn.style.background =
          F > 80 ? "#f87171" : F > 50 ? "#facc15" : "#4ade80";
        Wn.textContent = F + "%";
        Za = requestAnimationFrame(S);
      };
      Za = requestAnimationFrame(S);
      const x = document.getElementById("voice-active-device-label");
      if (x) x.textContent = o.label || "unknown device";
    } catch (l) {
      yr();
      console.warn("startConnectedMeter failed:", l);
    }
  }
  function yr() {
    if (Za) {
      cancelAnimationFrame(Za);
      Za = null;
    }
    if ($a && gr) $a.getTracks().forEach((i) => i.stop());
    $a = null;
    gr = false;
    if (Ve) {
      _audioContexts.delete(Ve);
      Ve.close().catch(() => {});
      Ve = null;
    }
    _n = null;
    Ja = null;
    Kn.style.width = "0%";
    Wn.textContent = "";
  }
  function ko(i = "stopLkAudio", o = "cleanup") {
    zt = null;
    if (qi) {
      clearInterval(qi);
      qi = null;
    }
    if (Gt) {
      Gt.getTracks().forEach((l) => {
        Mn(i, o, {
          trackReadyState: String(l?.readyState || "unknown"),
          mediaKind: String(l?.kind || ""),
        });
        try {
          l.stop();
        } catch (d) {}
      });
      Gt = null;
    }
    ea = null;
    Qa = null;
    da = null;
    vo = null;
    Ge = null;
    if (Qt) {
      _audioContexts.delete(Qt);
      Qt.close().catch(() => {});
    }
    Qt = null;
  }
  function jr(i, o = "releaseMicrophoneCapture", l = "cleanup") {
    if (!i) return;
    if (i.gateInterval) {
      clearInterval(i.gateInterval);
      i.gateInterval = null;
    }
    if (i.stream) {
      i.stream.getTracks().forEach((d) => {
        Mn(o, l, {
          trackReadyState: String(d?.readyState || "unknown"),
          mediaKind: String(d?.kind || ""),
        });
        try {
          d.stop();
        } catch (m) {}
      });
      i.stream = null;
    }
    if (i.context) {
      _audioContexts.delete(i.context);
      i.context.close().catch(() => {});
      i.context = null;
    }
  }
  function Co(i) {
    Gt = i.stream;
    zt = i.device;
    Qt = i.context;
    ea = i.gainNode || null;
    Qa = i.gateNode || null;
    da = i.deadlineNode;
    vo = i.destination || null;
    Ge = i.zoneReturn || null;
    qi = i.gateInterval || null;
  }
  function Gs(i, o, l, d) {
    const m = i.createGain();
    m.gain.value = U ? 0 : bt;
    o.connect(m);
    const S = i.createGain();
    S.gain.value = 1;
    m.connect(S);
    S.connect(l);
    if (d && Jn) S.connect(i.destination);
    let x = null;
    if (!d) x = So(i, S);
    const N = i.createAnalyser();
    N.fftSize = 256;
    m.connect(N);
    const F = new Uint8Array(N.frequencyBinCount);
    const D = setInterval(() => {
      if (i.state === "closed") {
        clearInterval(D);
        return;
      }
      if (!ee) {
        S.gain.setValueAtTime(0, i.currentTime);
        return;
      }
      if (mn > 0) {
        N.getByteFrequencyData(F);
        const q = F.reduce((se, Q) => se + Q, 0) / F.length;
        const J = (mn / 60) * 60;
        S.gain.setTargetAtTime(q > J ? 1 : 0, i.currentTime, 0.012);
      } else {
        S.gain.setTargetAtTime(1, i.currentTime, 0.012);
      }
    }, 25);
    return { gainNode: m, gateNode: S, zoneReturn: x, gateInterval: D };
  }
  function Io(i) {
    if (!i?.noiseSuppressionFallback) return;
    if (Pe) Pe.checked = false;
    it();
    clientLog("voice", "noise suppression fallback", {
      stage: "noise-suppression",
      result: "continued",
    });
    toast(
      "Noise suppression is unavailable. Voice stayed connected with the normal microphone.",
    );
  }
  async function xo(i = _e.value, o = false) {
    const l = Na().noiseSuppression === true;
    let d = null;
    let m = false;
    try {
      d = await yi(i, Na(), o);
    } catch (N) {
      const F = window.boschVoiceCapturePlan.planMicrophoneOpen(l, true);
      if (F !== "retry-without-noise-suppression") {
        const q =
          N instanceof Error ? N : new Error("Microphone capture failed");
        q.voiceStage = "microphone";
        q.voiceCategory = "microphone-capture-failure";
        throw q;
      }
      m = true;
      const D = {
        ...Na(),
        noiseSuppression: false,
        googNoiseSuppression: false,
        googNoiseSuppression2: false,
      };
      try {
        d = await yi(i, D, o);
      } catch (q) {
        const J =
          q instanceof Error ? q : new Error("Microphone capture failed");
        J.voiceStage = "microphone";
        J.voiceCategory = "microphone-capture-failure";
        throw J;
      }
    }
    const S = d.getAudioTracks()[0];
    if (!S || S.readyState !== "live") {
      d.getTracks().forEach((F) => {
        try {
          F.stop();
        } catch (D) {}
      });
      const N = new Error(
        "Audio track not live: " + (S ? S.readyState : "none"),
      );
      N.voiceStage = "microphone";
      N.voiceCategory = "microphone-capture-failure";
      throw N;
    }
    if (!S.__boschInterruptWatch) {
      S.__boschInterruptWatch = true;
      S.addEventListener("ended", () => {
        clientLog("voice", "microphone track ended", {
          stage: "microphone",
          category: "track-ended",
          micReadyState: "ended",
          duringInterruption: On > 0,
        });
      });
    }
    if (!m && l) {
      let N = false;
      try {
        N = S.getSettings().noiseSuppression === true;
      } catch (F) {
        N = false;
      }
      if (
        window.boschVoiceCapturePlan.planMicrophoneSettings(true, N) ===
        "continue-without-noise-suppression"
      ) {
        m = true;
      }
    }
    S.enabled = false;
    let x = null;
    try {
      x = gi("interactive");
    } catch (N) {
      d.getTracks().forEach((F) => {
        try {
          F.stop();
        } catch (D) {}
      });
      throw N;
    }
    keepAudioContextAlive(x);
    x.addEventListener("statechange", () => {
      const N = String(x.state || "");
      if (N !== "closed" && N !== "interrupted") return;
      clientLog("voice", "audio context state", {
        stage: "audio-processing",
        category: "audio-context-" + N,
        audioContextState: N,
        duringInterruption: On > 0,
      });
    });
    try {
      await x.resume();
      const N = x.createMediaStreamSource(d);
      const F = x.createMediaStreamDestination();
      const D = x.createGain();
      D.gain.value = 0;
      D.connect(F);
      let q = {};
      if (at) {
        N.connect(D);
      } else {
        q = Gs(x, N, D, false);
        q.gainNode.gain.value = 0;
      }
      const J = F.stream.getAudioTracks()[0];
      if (!J || J.readyState !== "live") {
        throw new Error(
          "Processed audio track not live: " + (J ? J.readyState : "none"),
        );
      }
      J.enabled = false;
      const se = S.getSettings?.().deviceId;
      const Q = !o && !fi(i) ? se || i : i;
      const j = Array.from(_e.options).find((te) => te.value === Q);
      return {
        device: { id: Q, label: j?.textContent || S.label || "" },
        stream: d,
        context: x,
        mediaTrack: J,
        deadlineNode: D,
        gainNode: q.gainNode,
        gateNode: q.gateNode,
        destination: F,
        zoneReturn: q.zoneReturn,
        gateInterval: q.gateInterval,
        noiseSuppressionFallback: m,
      };
    } catch (N) {
      jr(
        { stream: d, context: x },
        "createMicrophoneCapture",
        "processed-track-build-failed",
      );
      throw N;
    }
  }
  async function To() {
    const i = await xo();
    Co(i);
    vr();
    Io(i);
    if (!at) bi("");
    try {
      i.mediaTrack?.addEventListener?.(
        "ended",
        () => {
          clientLog("voice", "MIC_TRACK_ENDED", {
            stage: "microphone",
            category: "mic-track-ended",
            ...zn({
              source: "mediaStreamTrack.ended",
              reason: "browser-ended-track",
            }),
          });
        },
        { once: true },
      );
    } catch (o) {}
    return new e.LocalAudioTrack(i.mediaTrack, {}, true);
  }
  async function hr() {
    let i = null;
    try {
      i = await navigator.mediaDevices.getUserMedia({
        audio: {
          noiseSuppression: false,
          echoCancellation: false,
          autoGainControl: false,
          googEchoCancellation: false,
          googAutoGainControl: false,
        },
      });
    } catch (d) {
      console.warn("populateDevices getUserMedia:", d);
    }
    pr(i);
    let o = [];
    try {
      o = await navigator.mediaDevices.enumerateDevices();
    } catch (d) {
      console.error("populateDevices enumerateDevices:", d);
      return;
    }
    _e.innerHTML = "";
    Nt.innerHTML = "";
    o.forEach((d) => {
      const m = document.createElement("option");
      m.value = d.deviceId;
      m.textContent = d.label || "Device " + d.deviceId.slice(0, 8);
      if (d.kind === "audioinput") _e.appendChild(m);
      if (d.kind === "audiooutput") Nt.appendChild(m);
    });
    if (!Nt.options.length) {
      const d = document.createElement("option");
      d.value = "default";
      d.textContent = "System Default";
      Nt.appendChild(d);
    }
    const l = hi();
    if (E && zt) vr();
    else Kr(_e, l?.micId, l?.micLabel);
    Kr(Nt, l?.speakerId, l?.speakerLabel);
    console.log("Devices populated. mic:", _e.value, "| speaker:", Nt.value);
    if (E && Gt) Ur(Gt);
    else Si(_e.value);
  }
  function Kr(i, o, l) {
    if (!i.options.length) return;
    if (o) {
      i.value = o;
      if (i.value === o) return;
    }
    if (l) {
      const d = l.toLowerCase();
      for (const m of i.options) {
        if (
          m.textContent.toLowerCase().includes(d) ||
          d.includes(m.textContent.toLowerCase())
        ) {
          i.value = m.value;
          return;
        }
      }
    }
    i.selectedIndex = 0;
  }
  function vr() {
    if (!zt) return;
    _e.value = zt.id;
    if (_e.value !== zt.id) {
      const i = new Option(zt.label || "Current microphone", zt.id);
      _e.add(i);
      _e.value = zt.id;
    }
  }
  async function Lo(i) {
    const o = R;
    const l = E;
    if (!l?.localParticipant || !o || typeof o.replaceTrack !== "function") {
      voiceReportClientEvent("mic_capture_failure");
      clientLog("voice", "microphone failed", {
        stage: "microphone",
        category: "microphone-capture-failure",
      });
      throw new Error("Microphone replacement is unavailable");
    }
    let d = null;
    const m = () => {
      if (E !== l || R !== o) throw new Error("Voice connection changed");
    };
    X(true);
    try {
      d = await xo(i, true);
      m();
      await o.replaceTrack(d.mediaTrack, true);
      m();
    } catch (x) {
      jr(d, "replacePublishedMicrophone", "replacement-capture-failed");
      voiceReportClientEvent("mic_capture_failure");
      clientLog("voice", "microphone failed", {
        stage: "microphone",
        category: x?.voiceCategory || "microphone-capture-failure",
      });
      throw x;
    }
    const S = { stream: Gt, context: Qt, gateInterval: qi };
    Co(d);
    Io(d);
    jr(S, "replacePublishedMicrophone", "replaced-previous-capture");
    try {
      if (!at) bi("");
      await Ur(Gt);
      fr();
    } catch (x) {
      console.warn("microphone replacement bookkeeping failed:", x && x.name);
    }
  }
  async function zs() {
    if (_e.disabled) return;
    const i = _e.value;
    if (!E) {
      it();
      await Si(i);
      return;
    }
    _e.disabled = true;
    if (Pe) Pe.disabled = true;
    try {
      await Lo(i);
      vr();
      it();
    } catch {
      if (zt) {
        vr();
        it();
      } else {
        const d = hi();
        Kr(_e, d?.micId, d?.micLabel);
      }
      const o = Gt?.getAudioTracks()[0];
      const l = E && R && o?.readyState === "live" && zt?.label;
      toast(
        l
          ? `Couldn’t switch microphone. Still using ${zt.label}.`
          : "Couldn’t switch microphone. Check the device and select it again.",
        "error",
      );
    } finally {
      _e.disabled = false;
      if (Pe) Pe.disabled = false;
    }
  }
  _e.addEventListener("change", () => {
    zs();
  });
  Nt.addEventListener("change", () => {
    it();
    _voiceReapplyRemotePlayback?.();
  });
  Pe?.addEventListener("change", () => {
    if (Pe.disabled) return;
    const i = !!Pe.checked;
    if (!E) {
      it();
      Si(_e.value);
      return;
    }
    _e.disabled = true;
    Pe.disabled = true;
    Lo(zt?.id ?? _e.value)
      .then(() => {
        it();
      })
      .catch((o) => {
        if (o && o.code === "ns-unavailable") {
          Pe.checked = false;
          toast(
            "Noise suppression is not available for this microphone.",
            "error",
          );
          return;
        }
        Pe.checked = !i;
        console.warn("noise suppression replacement failed:", o && o.name);
        toast(
          "Noise suppression could not be applied. Voice stayed connected.",
          "error",
        );
      })
      .finally(() => {
        _e.disabled = false;
        Pe.disabled = false;
      });
  });
  [Ca, mi].forEach((i) =>
    i.addEventListener("change", () => {
      it();
      if (!E) Si(_e.value);
    }),
  );
  Pt.addEventListener("click", () => {
    if (Z) return;
    Z = true;
    X();
    const i = performance.now();
    Pt.textContent = "Press key, mouse or controller button…";
    let o = null;
    const l = window.electronAPI?.capturePttKey?.(6e3).catch(() => null);
    const d = window.electronAPI
      ?.capturePttMouseButton?.(6e3)
      .catch(() => null);
    const m = window.electronAPI
      ?.capturePttControllerButton?.(8e3)
      .catch(() => null);
    const S = (j, te, pe, et, Cn = null, wt = null, Oa = null) => {
      if (!Z) return;
      Y = j;
      L = !te && !pe && Number.isInteger(Oa) ? Oa : null;
      p = te;
      v = pe;
      B = et;
      I = te && Number.isInteger(Cn) ? Cn : null;
      M = pe && wt ? wt : null;
      Z = false;
      if (o) {
        clearInterval(o);
        o = null;
      }
      if (te || pe) window.electronAPI?.cancelPttKeyCapture?.().catch(() => {});
      if (!te) window.electronAPI?.cancelPttMouseCapture?.().catch(() => {});
      if (!pe)
        window.electronAPI?.cancelPttControllerCapture?.().catch(() => {});
      it();
      X();
      x();
    };
    const x = () => {
      window.removeEventListener("keydown", N, true);
      window.removeEventListener("mousedown", J, true);
    };
    m?.then((j) => {
      if (!Z || !j || j.timeout || j.cancelled || j.unavailable) return;
      Pt.textContent = j.label || "Controller button";
      S(j.key || "GamepadNative", false, true, -1, null, j);
    });
    const N = async (j) => {
      j.preventDefault();
      if (performance.now() - i < 250) return;
      Pt.textContent = j.code.replace("Key", "").replace("Digit", "");
      const te = await l;
      const pe = te && Number.isInteger(te.keycode) ? te.keycode : null;
      S(j.code, false, false, -1, null, null, pe);
    };
    const F = {
      1: "Middle Click",
      2: "Right Click",
      3: "Back Button",
      4: "Forward Button",
    };
    const D = {
      3: "Middle Click",
      4: "Back Button",
      5: "Forward Button",
      8: "Back Button",
      9: "Forward Button",
    };
    const q = (j) => {
      if (j === 4 || j === 8) return "Mouse3";
      if (j === 5 || j === 9) return "Mouse4";
      if (j === 3) return "Mouse1";
      return "Mouse" + j;
    };
    const J = async (j) => {
      j.preventDefault();
      if (performance.now() - i < 250) return;
      if (j.button === 0) {
        Pt.textContent = "Left click not allowed, try another button";
        setTimeout(() => {
          Pt.textContent = "Press key, mouse or controller button…";
        }, 1500);
        return;
      }
      const te = await d;
      const pe = te && Number.isInteger(te.button) ? te.button : null;
      const et = pe == null ? "Mouse" + j.button : q(pe);
      Pt.textContent =
        pe == null
          ? F[j.button] || "Mouse " + j.button
          : D[pe] || "Mouse " + pe;
      S(et, true, false, -1, pe);
    };
    const se = {};
    const Q = () => {
      const j = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const te of j) {
        if (!te) continue;
        for (let pe = 0; pe < te.buttons.length; pe++) {
          se[te.index + "_" + pe] = !!te.buttons[pe]?.pressed;
        }
      }
    };
    Q();
    o = setInterval(() => {
      const j = navigator.getGamepads ? navigator.getGamepads() : [];
      for (const te of j) {
        if (!te) continue;
        for (let pe = 0; pe < te.buttons.length; pe++) {
          const et = te.buttons[pe]?.pressed;
          if (performance.now() - i < 350) {
            se[te.index + "_" + pe] = et;
            continue;
          }
          if (et && !se[te.index + "_" + pe]) {
            const Cn = "Controller: " + xe(pe);
            Pt.textContent = Cn;
            S("Gamepad" + pe, false, true, pe, null, null);
            return;
          }
          se[te.index + "_" + pe] = et;
        }
      }
    }, 50);
    window.addEventListener("keydown", N, true);
    window.addEventListener("mousedown", J, true);
  });
  function ma(i, o) {
    Vr.className = "voice-status-bar " + i;
    zr.textContent = i === "connected" ? "🟢" : i === "error" ? "🔴" : "⚪";
    Gr.textContent = o;
    const l = document.getElementById("voice-status-detail");
    if (l) {
      l.textContent =
        i === "connected"
          ? "Voice is currently connected"
          : i === "error"
            ? "Voice needs attention"
            : "Voice is currently disconnected";
    }
    an = i === "connected";
    ye?.();
    if (!an) {
      st = false;
      Bo();
    }
    dn();
  }
  function Ao() {
    return (
      _activeTab === "voice" &&
      !document.hidden &&
      an &&
      hasServerRole("admin") &&
      Rt()
    );
  }
  function No(i, o, l) {
    if (
      !i ||
      ![
        "in_game",
        "ingame",
        "spectate",
        "spectating",
        "alive",
        "playing",
        "active",
        "spawned",
        "admin",
        "admin_pawn",
      ].includes(i.status)
    )
      return null;
    const d = o - Number(i.ts);
    if (!Number.isFinite(d) || d < -2 || d >= l) return null;
    return _o(i);
  }
  function Hs(i, o, l) {
    const d = Math.hypot(i.x - o.x, i.y - o.y);
    if (d >= l) return 0;
    const m = l * 0.1;
    if (d <= m) return 100;
    const S = 1 - (d - m) / Math.max(1, l - m);
    return Math.round(100 * S ** 3 * (S * (S * 6 - 15) + 10));
  }
  function $o(i) {
    const o = Ua;
    if (!o || o.server !== _serverUrl || o.token !== _token || o.room !== E)
      return null;
    const l = o.values.get(i);
    return l && Date.now() < l.expires ? l.percent : null;
  }
  function Wr() {
    ha.querySelectorAll(".voice-participant-row").forEach((i) => {
      const o = i.querySelector(".voice-gain-fill");
      const l = i.querySelector(".voice-gain-pct");
      const d = $o(i.dataset.steam);
      const m = (d ?? 0) + "%";
      const S = d == null ? "—" : d + "%";
      if (o && o.style.width !== m) o.style.width = m;
      if (l && l.textContent !== S) l.textContent = S;
    });
  }
  function Bo() {
    Nn = null;
    if (!Ua) return;
    Ua = null;
    Wr();
  }
  async function Mo() {
    if (!Ao()) {
      Bo();
      return;
    }
    Wr();
    if (Nn) return;
    const i = { server: _serverUrl, token: _token, room: E };
    const o = String(_identity.steam || _identity.steam_id || "");
    Nn = i;
    try {
      const l = await ln(
        "GET",
        "/players/positions",
        void 0,
        "voice-staff-distance",
      );
      if (
        i !== Nn ||
        !Ao() ||
        i.room !== E ||
        i.server !== _serverUrl ||
        i.token !== _token
      )
        return;
      const d = ia?.server === i.server ? ia : null;
      const m = d?.radius ?? 5e3;
      const S = d?.maxAge ?? 12;
      const x = Date.now() / 1e3;
      const N = No(l?.[o], x, S);
      const F = new Map();
      if (N) {
        for (const D of lt) {
          const q = String(D.steam || "");
          const J = l?.[q];
          const se = No(J, x, S);
          if (se)
            F.set(q, {
              percent: Hs(N, se, m),
              expires: (Math.min(l[o].ts, J.ts) + S) * 1e3,
            });
        }
      }
      Ua = { ...i, values: F };
    } catch {
      if (Nn === i) Ua = null;
    } finally {
      if (Nn === i) Nn = null;
      Wr();
    }
  }
  let On = 0;
  let br = "";
  let Ui = null;
  let ji = false;
  let Po = false;
  let Er = null;
  let Ba = 0;
  let qs = 0;
  let wi = null;
  let Ro = false;
  let Sr = "";
  const Do = 2e3;
  function ei() {
    const i = R && R.mediaStreamTrack;
    let o = false;
    try {
      const l =
        E && E.localParticipant && E.localParticipant.audioTrackPublications;
      if (l && typeof l.forEach === "function") {
        l.forEach((d) => {
          if (d && d.source === r.Source.Microphone && d.track) o = true;
        });
      }
    } catch (l) {}
    return {
      micReadyState: i ? String(i.readyState || "unknown") : "none",
      micMuted: !!(i && i.muted),
      micEnded: !i || i.readyState === "ended",
      published: o,
      audioContextState: Qt && Qt.state ? String(Qt.state) : "none",
    };
  }
  function wr(i) {
    const o = { 0: "CONNECTING", 1: "OPEN", 2: "CLOSING", 3: "CLOSED" };
    return o[i] || (i == null ? "none" : String(i));
  }
  function Ma(i) {
    return String(i || "")
      .replace(
        /([?&](?:access_token|token|jwt|authorization)=)[^&#\s]+/gi,
        "$1<redacted>",
      )
      .replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]+/gi, "$1<redacted>")
      .slice(0, 500);
  }
  function Us(i) {
    try {
      const o = new URL(String(i || ""));
      o.search = "";
      o.hash = "";
      return o.toString();
    } catch (o) {
      return Ma(i);
    }
  }
  function js(i) {
    try {
      return new URL(String(i || "")).host;
    } catch (o) {
      return "";
    }
  }
  function Yr(i, o = 0) {
    if (i == null) return i;
    if (typeof i === "string") return Ma(i);
    if (typeof i === "number" || typeof i === "boolean") return i;
    if (o > 2) return "[truncated]";
    if (Array.isArray(i)) return i.slice(0, 10).map((l) => Yr(l, o + 1));
    if (typeof i === "object") {
      const l = {};
      Object.entries(i)
        .slice(0, 20)
        .forEach(([d, m]) => {
          if (/token|authorization|secret|password|credential/i.test(d)) {
            l[d] = "<redacted>";
          } else {
            l[d] = Yr(m, o + 1);
          }
        });
      return l;
    }
    return String(i).slice(0, 200);
  }
  function Ks(i) {
    const o = {
      0: "NEW",
      1: "CONNECTING",
      2: "CONNECTED",
      3: "FAILED",
      4: "CLOSING",
      5: "CLOSED",
    };
    return o[i] || (i == null ? "unknown" : String(i));
  }
  function je(i, o = void 0) {
    try {
      return i();
    } catch (l) {
      return o;
    }
  }
  function _r(i) {
    return je(() => i?._pc || i?.pc || null, null);
  }
  function Oo(i, o) {
    const l = _r(o);
    const d = () => o?.getConnectionState?.() || l?.connectionState || "";
    const m = () => o?.getICEConnectionState?.() || l?.iceConnectionState || "";
    const S = () => o?.getSignallingState?.() || l?.signalingState || "";
    return {
      [`${i}TransportExists`]: !!o,
      [`${i}PeerConnectionExists`]: !!l,
      [`${i}ConnectionState`]: String(je(d, l?.connectionState || "") || ""),
      [`${i}IceConnectionState`]: String(
        je(m, l?.iceConnectionState || "") || "",
      ),
      [`${i}IceGatheringState`]: String(
        je(() => l?.iceGatheringState || "", "") || "",
      ),
      [`${i}SignalingState`]: String(je(S, l?.signalingState || "") || ""),
    };
  }
  function Ws(i) {
    const o = i?.client || null;
    const l = o?.ws || null;
    return {
      signalClientExists: !!o,
      signalState: String(je(() => o?.currentState, "") ?? ""),
      signalDisconnected: je(() => o?.isDisconnected === true, false),
      signalWsExists: !!l,
      signalWsCid: l?.__boschSignalWsCid || "",
      signalWsReadyState: l ? wr(l.readyState) : "none",
      signalWsReadyStateRaw: l ? Number(l.readyState) : null,
      signalPingIntervalSeconds: je(
        () => o?.pingIntervalDuration ?? null,
        null,
      ),
      signalPingTimeoutSeconds: je(() => o?.pingTimeoutDuration ?? null, null),
      signalLastPingAt: o?.__boschLastPingAt
        ? new Date(o.__boschLastPingAt).toISOString()
        : "",
      signalLastPongAt: o?.__boschLastPongAt
        ? new Date(o.__boschLastPongAt).toISOString()
        : "",
      signalMsSinceLastPong: o?.__boschLastPongAt
        ? Date.now() - o.__boschLastPongAt
        : null,
      signalPingTimeoutInvoked: o?.__boschPingTimeoutInvoked === true,
    };
  }
  function Ys() {
    let i = 0;
    let o = 0;
    je(() => {
      const l = E?.localParticipant?.trackPublications;
      if (l && typeof l.forEach === "function")
        l.forEach(() => {
          i += 1;
        });
      const d = E?.localParticipant?.audioTrackPublications;
      if (d && typeof d.forEach === "function")
        d.forEach(() => {
          o += 1;
        });
    });
    return {
      localParticipantExists: !!E?.localParticipant,
      localParticipantIdentityPresent: !!E?.localParticipant?.identity,
      localParticipantSidPresent: !!E?.localParticipant?.sid,
      localPublicationCount: i,
      localAudioPublicationCount: o,
    };
  }
  function ze(i = {}) {
    const o = E;
    const l = o?.engine || null;
    const d = l?.pcManager || null;
    const m = ei();
    const S = R?.mediaStreamTrack || null;
    let x = null;
    if (l && typeof l.verifyTransport === "function") {
      x = je(() => l.verifyTransport(), null);
    }
    return {
      cid: At || Bn(),
      selectedServer: dt(),
      roomAgeMs: Bt ? Date.now() - Bt : 0,
      roomState: String(o?.state || ""),
      roomNamePresent: !!o?.name,
      engineExists: !!l,
      engineIsClosed: l ? je(() => l.isClosed === true, null) : null,
      verifyTransport: x,
      pcManagerExists: !!d,
      pcManagerState: Ks(je(() => d?.currentState, null)),
      pcManagerStateRaw: je(() => d?.currentState, null),
      publisherRequired: je(() => d?.needsPublisher === true, null),
      subscriberRequired: je(() => d?.needsSubscriber === true, null),
      ...Ws(l),
      ...Oo("publisher", d?.publisher),
      ...Oo("subscriber", d?.subscriber),
      ...Ys(),
      micReadyState: m.micReadyState,
      micEnded: m.micEnded,
      micMuted: m.micMuted,
      micPublished: m.published,
      micEnabled: S ? S.enabled === true : null,
      online: navigator.onLine === true,
      audioContextState: m.audioContextState,
      desiredConnected: ht === true,
      intentionalDisconnect: Qe === true,
      disconnectOperationId: on || Wt || "",
      connectOperationId: sn || Ea || "",
      ...i,
    };
  }
  const Fo = new WeakMap();
  const Vo = new WeakMap();
  const Go = new WeakMap();
  const Xr = new WeakMap();
  let Xs = 0;
  let Zs = 0;
  let Js = 0;
  let Qs = 0;
  let ec = 0;
  let kr = null;
  let Zr = 0;
  let Ki = "";
  let zo = "";
  let Pa = "";
  const Wi = new Map();
  function tc() {
    return je(() => E?.engine?.pcManager?.publisher || null, null);
  }
  function ti() {
    return _r(tc());
  }
  function Yi(i, o = "publisher") {
    if (!i) return "";
    let l = Fo.get(i);
    if (!l) {
      l = `${o}-pc-${++Xs}`;
      Fo.set(i, l);
      clientLog(
        "voice",
        "LIVEKIT_PUBLISHER_PC_CREATED",
        ze({
          publisherPcId: l,
          publisherPcConnectionState: String(i.connectionState || ""),
          publisherPcIceConnectionState: String(i.iceConnectionState || ""),
          publisherPcSignalingState: String(i.signalingState || ""),
          publisherPcCreatedAt: new Date().toISOString(),
        }),
      );
    }
    return l;
  }
  function Fn(i) {
    if (!i) return "";
    let o = Vo.get(i);
    if (!o) {
      o = `sender-${++Zs}`;
      Vo.set(i, o);
      clientLog(
        "voice",
        "LIVEKIT_SENDER_OBSERVED",
        ze({ senderId: o, senderTrackId: String(i.track?.id || "") }),
      );
    }
    return o;
  }
  function Ho(i) {
    if (!i) return "";
    let o = Go.get(i);
    if (!o) {
      o = `local-track-${++Js}`;
      Go.set(i, o);
    }
    return o;
  }
  function fn(i = "sample") {
    const o = ti();
    const l = Yi(o);
    if (!o || !l) return;
    je(() => {
      o.getSenders().forEach((d) => {
        if (!d) return;
        const m = Fn(d);
        const S = Xr.get(d) || "";
        if (S !== l) {
          Xr.set(d, l);
          clientLog(
            "voice",
            "LIVEKIT_SENDER_OWNER_OBSERVED",
            ze({
              reason: i,
              senderId: m,
              senderOwnerPcId: l,
              previousSenderOwnerPcId: S,
              senderTrackId: String(d.track?.id || ""),
              publisherPcId: l,
            }),
          );
        }
      });
    });
  }
  function kn(i = {}) {
    const o = ti();
    const l = Yi(o);
    const d = je(() => (o?.getSenders?.() || []).map((m) => Fn(m)), []);
    return {
      publisherPcId: l,
      publisherPcConnectionState: String(o?.connectionState || ""),
      publisherPcIceConnectionState: String(o?.iceConnectionState || ""),
      publisherPcSignalingState: String(o?.signalingState || ""),
      publisherPcLocalDescriptionType: String(o?.localDescription?.type || ""),
      publisherPcRemoteDescriptionType: String(
        o?.remoteDescription?.type || "",
      ),
      publisherPcHasLocalDescription: !!o?.localDescription,
      publisherPcHasRemoteDescription: !!o?.remoteDescription,
      publisherSenderIds: d,
      ...i,
    };
  }
  function Jr(i, o = R, l = {}) {
    const d = ti();
    const m = Yi(d);
    const S = Fn(i);
    const x = i ? Xr.get(i) || "" : "";
    const N = je(() => d?.getSenders?.() || [], []);
    const F = !!i && N.includes(i);
    const D = o?.mediaStreamTrack || null;
    return {
      senderId: S,
      senderOwnerPcId: x,
      currentPublisherPcId: m,
      senderBelongsToCurrentPublisher: !!i && !!m && x === m,
      senderPresentInCurrentPublisherGetSenders: F,
      senderTrackId: String(i?.track?.id || ""),
      localMediaTrackId: String(D?.id || ""),
      currentPublisherSenderIds: N.map((q) => Fn(q)),
      localAudioTrackSenderId: Fn(o?.sender),
      ...kn(),
      ...l,
    };
  }
  function _i(i = R, o = {}) {
    const l = i?.mediaStreamTrack || null;
    const d = i?.sender || null;
    return Jr(d, i, {
      localTrackObjectId: Ho(i),
      isUserProvided: i?.isUserProvided ?? null,
      mediaStreamTrackId: String(l?.id || ""),
      mediaStreamTrackReadyState: String(l?.readyState || ""),
      mediaStreamTrackEnabled: l ? l.enabled !== false : null,
      publicationSid: String(i?.sid || ""),
      ...o,
    });
  }
  function Dt(i, o = R, l = {}) {
    clientLog(
      "voice",
      i,
      ze({
        stage: "livekit-track-lifecycle",
        category: "track-lifecycle",
        ..._i(o, l),
      }),
    );
  }
  function qo(i, o = {}) {
    fn(`negotiation:${i}`);
    const l = `negotiation-${++Qs}`;
    const d = Date.now();
    const m = zo || "";
    const S = Wi.size;
    const x = ze({
      ...kn(),
      negotiationId: l,
      restartId: Pa || "",
      origin: String(i || "unknown").slice(0, 120),
      source: String(i || "unknown").slice(0, 120),
      stack: fullStack(`LIVEKIT_NEGOTIATION_BEGIN:${i || "unknown"}`),
      startedAt: new Date(d).toISOString(),
      timeSincePreviousNegotiationMs: Zr ? d - Zr : null,
      pendingNegotiationCount: S,
      previousNegotiationId: m,
      signalingStateAtEntry: ti()?.signalingState || "",
      senderTrackIds: je(
        () =>
          (ti()?.getSenders?.() || []).map((N) => String(N.track?.id || "")),
        [],
      ),
      ...o,
    });
    Wi.set(l, { startedAt: d, origin: i });
    Ki = l;
    zo = l;
    Zr = d;
    if (S > 0 || x.signalingStateAtEntry !== "stable") {
      clientLog("voice", "LIVEKIT_NEGOTIATION_OVERLAP", x);
    }
    clientLog("voice", "LIVEKIT_NEGOTIATION_BEGIN", x);
    return l;
  }
  function ki(i, o, l = null, d = {}) {
    const m = Wi.get(i) || {};
    Wi.delete(i);
    const S = Date.now();
    clientLog(
      "voice",
      o ? "LIVEKIT_NEGOTIATION_SUCCESS" : "LIVEKIT_NEGOTIATION_FAILURE",
      ze({
        ...kn(),
        negotiationId: i,
        restartId: Pa || "",
        origin: String(m.origin || d.origin || "").slice(0, 120),
        startedAt: m.startedAt ? new Date(m.startedAt).toISOString() : "",
        completedAt: new Date(S).toISOString(),
        durationMs: m.startedAt ? S - m.startedAt : null,
        pendingNegotiationCount: Wi.size,
        signalingStateAtExit: ti()?.signalingState || "",
        errorName: String(l?.name || "").slice(0, 120),
        errorMessage: String(l?.message || l || "").slice(0, 500),
        errorStack: String(l?.stack || "").slice(0, 4e3),
        ...d,
      }),
    );
    if (Ki === i) Ki = "";
  }
  function rt(i, o, l, d) {
    if (!i || typeof i[o] !== "function") return;
    const m = `__boschDiagWrapped_${o}_${l}`;
    if (i[m]) return;
    const S = i[o];
    i[m] = true;
    i[o] = d(S);
  }
  function Xi(i, o, l, d, m = () => ({})) {
    const S = qo(i, m());
    try {
      const x = o.apply(l, d);
      if (x && typeof x.then === "function") {
        return x.then(
          (N) => {
            ki(S, true);
            return N;
          },
          (N) => {
            ki(S, false, N);
            throw N;
          },
        );
      }
      ki(S, true);
      return x;
    } catch (x) {
      ki(S, false, x);
      throw x;
    }
  }
  function Cr(i, o, l = R, d = {}) {
    fn(`removeTrack:${i}`);
    clientLog(
      "voice",
      "LIVEKIT_REMOVE_TRACK_ATTEMPT",
      ze({
        stage: "livekit-remove-track",
        category: "remove-track",
        origin: i,
        stack: fullStack(`LIVEKIT_REMOVE_TRACK_ATTEMPT:${i}`),
        ...Jr(o, l, d),
      }),
    );
  }
  function Ra(i, o, l, d = null, m = R, S = {}) {
    clientLog(
      "voice",
      i ? "LIVEKIT_REMOVE_TRACK_SUCCESS" : "LIVEKIT_REMOVE_TRACK_FAILURE",
      ze({
        stage: "livekit-remove-track",
        category: "remove-track",
        origin: o,
        errorName: String(d?.name || "").slice(0, 120),
        errorMessage: String(d?.message || d || "").slice(0, 500),
        errorStack: String(d?.stack || "").slice(0, 4e3),
        ...Jr(l, m, S),
      }),
    );
  }
  function Uo(i, o = "sample") {
    if (!i) return;
    const l = Yi(i);
    if (kr && kr !== i) {
      clientLog(
        "voice",
        "LIVEKIT_PUBLISHER_PC_REPLACED",
        ze({
          previousPublisherPcId: Yi(kr),
          publisherPcId: l,
          reason: o,
          ...kn(),
        }),
      );
    }
    kr = i;
    fn(`pc-wrap:${o}`);
    if (!i.__boschDiagPcEventsAttached) {
      i.__boschDiagPcEventsAttached = true;
      [
        "connectionstatechange",
        "iceconnectionstatechange",
        "signalingstatechange",
      ].forEach((d) => {
        i.addEventListener?.(d, () => {
          fn(`pc-event:${d}`);
          clientLog(
            "voice",
            "LIVEKIT_PUBLISHER_PC_SDP_STATE",
            ze({
              event: d,
              negotiationId: Ki || "",
              restartId: Pa || "",
              ...kn({ publisherPcId: l }),
            }),
          );
          if (i.connectionState === "closed" || i.signalingState === "closed") {
            clientLog(
              "voice",
              "LIVEKIT_PUBLISHER_PC_CLOSED",
              ze({
                publisherPcId: l,
                publisherPcClosedAt: new Date().toISOString(),
                ...kn(),
              }),
            );
          }
        });
      });
      rt(
        i,
        "removeTrack",
        "rtcp",
        (d) =>
          function m(S, ...x) {
            Cr("RTCPeerConnection.removeTrack", S);
            try {
              const N = d.call(this, S, ...x);
              fn("rtcp-removeTrack-success");
              Ra(true, "RTCPeerConnection.removeTrack", S);
              return N;
            } catch (N) {
              Ra(false, "RTCPeerConnection.removeTrack", S, N);
              throw N;
            }
          },
      );
    }
  }
  function jo(i, o = "sample") {
    if (!i) return;
    Uo(_r(i), o);
    rt(
      i,
      "negotiate",
      "publisher",
      (l) =>
        function d(...m) {
          return Xi("publisher.negotiate", l, this, m);
        },
    );
    rt(
      i,
      "createAndSendOffer",
      "publisher",
      (l) =>
        function d(...m) {
          return Xi("publisher.createAndSendOffer", l, this, m);
        },
    );
    rt(
      i,
      "setRemoteDescription",
      "publisher",
      (l) =>
        function d(m, S, ...x) {
          clientLog(
            "voice",
            "LIVEKIT_PUBLISHER_PC_SDP_STATE",
            ze({
              event: "setRemoteDescription",
              negotiationId: Ki || "",
              offerId: S ?? null,
              remoteDescriptionTypeIncoming: String(m?.type || ""),
              ...kn(),
            }),
          );
          return l.call(this, m, S, ...x);
        },
    );
    rt(
      i,
      "removeTrack",
      "publisher",
      (l) =>
        function d(m, ...S) {
          Cr("PCTransport.removeTrack", m);
          try {
            const x = l.call(this, m, ...S);
            Ra(true, "PCTransport.removeTrack", m);
            return x;
          } catch (x) {
            Ra(false, "PCTransport.removeTrack", m, x);
            throw x;
          }
        },
    );
    rt(
      i,
      "addTrack",
      "publisher",
      (l) =>
        function d(m, ...S) {
          const x = l.call(this, m, ...S);
          fn("publisher.addTrack");
          clientLog(
            "voice",
            "LIVEKIT_LOCAL_TRACK_LIFECYCLE",
            ze({
              event: "publisher.addTrack",
              mediaStreamTrackId: String(m?.id || ""),
              ...kn(),
            }),
          );
          return x;
        },
    );
    rt(
      i,
      "addTransceiver",
      "publisher",
      (l) =>
        function d(m, ...S) {
          const x = l.call(this, m, ...S);
          fn("publisher.addTransceiver");
          clientLog(
            "voice",
            "LIVEKIT_LOCAL_TRACK_LIFECYCLE",
            ze({
              event: "publisher.addTransceiver",
              mediaStreamTrackId: String(m?.id || ""),
              senderId: Fn(x?.sender),
              ...kn(),
            }),
          );
          return x;
        },
    );
    rt(
      i,
      "createDataChannel",
      "publisher",
      (l) =>
        function d(m, ...S) {
          clientLog(
            "voice",
            "LIVEKIT_NEGOTIATION_BEGIN",
            ze({
              negotiationId: `datachannel-${Date.now().toString(36)}`,
              origin: "publisher.createDataChannel",
              dataChannelLabel: String(m || "").slice(0, 120),
              stack: fullStack("publisher.createDataChannel"),
              ...kn(),
            }),
          );
          return l.call(this, m, ...S);
        },
    );
  }
  function Ko(i, o = "sample") {
    if (!i) return;
    jo(i.publisher, o);
    rt(
      i,
      "negotiate",
      "pcManager",
      (l) =>
        function d(...m) {
          return Xi("PCTransportManager.negotiate", l, this, m);
        },
    );
    rt(
      i,
      "removeTrack",
      "pcManager",
      (l) =>
        function d(m, ...S) {
          Cr("PCTransportManager.removeTrack", m);
          try {
            const x = l.call(this, m, ...S);
            Ra(true, "PCTransportManager.removeTrack", m);
            return x;
          } catch (x) {
            Ra(false, "PCTransportManager.removeTrack", m, x);
            throw x;
          }
        },
    );
    rt(
      i,
      "addPublisherTrack",
      "pcManager",
      (l) =>
        function d(m, ...S) {
          const x = l.call(this, m, ...S);
          fn("pcManager.addPublisherTrack");
          clientLog(
            "voice",
            "LIVEKIT_LOCAL_TRACK_LIFECYCLE",
            ze({
              event: "pcManager.addPublisherTrack",
              mediaStreamTrackId: String(m?.id || ""),
              senderId: Fn(x),
              ...kn(),
            }),
          );
          return x;
        },
    );
    rt(
      i,
      "addPublisherTransceiver",
      "pcManager",
      (l) =>
        function d(m, ...S) {
          const x = l.call(this, m, ...S);
          fn("pcManager.addPublisherTransceiver");
          clientLog(
            "voice",
            "LIVEKIT_LOCAL_TRACK_LIFECYCLE",
            ze({
              event: "pcManager.addPublisherTransceiver",
              mediaStreamTrackId: String(m?.id || ""),
              senderId: Fn(x?.sender),
              ...kn(),
            }),
          );
          return x;
        },
    );
    rt(
      i,
      "triggerIceRestart",
      "pcManager",
      (l) =>
        function d(...m) {
          return Xi("PCTransportManager.triggerIceRestart", l, this, m);
        },
    );
  }
  function nc(i, o = "sample") {
    if (!i) return;
    Ko(i.pcManager, o);
    if (
      i.client &&
      typeof i.client.onMediaSectionsRequirement === "function" &&
      !i.client.__boschDiagMediaSectionsWrapped
    ) {
      const l = i.client.onMediaSectionsRequirement;
      i.client.__boschDiagMediaSectionsWrapped = true;
      i.client.onMediaSectionsRequirement = function d(m, ...S) {
        const x = qo("SignalClient.onMediaSectionsRequirement", {
          requiredAudios: m?.numAudios ?? null,
          requiredVideos: m?.numVideos ?? null,
        });
        try {
          const N = l.call(this, m, ...S);
          ki(x, true, null, {
            note: "handler-returned; downstream negotiate may continue asynchronously",
          });
          return N;
        } catch (N) {
          ki(x, false, N);
          throw N;
        }
      };
    }
    rt(
      i,
      "negotiate",
      "engine",
      (l) =>
        function d(...m) {
          return Xi("RTCEngine.negotiate", l, this, m);
        },
    );
    rt(
      i,
      "removeTrack",
      "engine",
      (l) =>
        function d(m, ...S) {
          Cr("RTCEngine.removeTrack", m);
          try {
            const x = l.call(this, m, ...S);
            Ra(
              x !== false,
              "RTCEngine.removeTrack",
              m,
              x === false
                ? new Error("RTCEngine.removeTrack returned false")
                : null,
            );
            return x;
          } catch (x) {
            Ra(false, "RTCEngine.removeTrack", m, x);
            throw x;
          }
        },
    );
    rt(
      i,
      "createSender",
      "engine",
      (l) =>
        async function d(m, ...S) {
          Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", m, {
            event: "engine.createSender-before",
          });
          const x = await l.call(this, m, ...S);
          fn("engine.createSender");
          Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", m, {
            event: "engine.createSender-after",
            senderId: Fn(x),
          });
          return x;
        },
    );
    rt(
      i,
      "emit",
      "engine",
      (l) =>
        function d(m, ...S) {
          const x = String(m || "");
          if (/Restarting|SignalRestarted|Restarted|Resumed|Resuming/.test(x)) {
            if (x.includes("Restarting")) Pa = `restart-${++ec}`;
            clientLog(
              "voice",
              `LIVEKIT_ENGINE_EVENT_${x}`,
              ze({ event: x, restartId: Pa || "", ..._i(R) }),
            );
          }
          return l.call(this, m, ...S);
        },
    );
  }
  function Zi(i, o = "sample") {
    if (!i || i.__boschDiagTrackWrapped) return;
    i.__boschDiagTrackWrapped = true;
    Ho(i);
    let l = Object.getPrototypeOf(i);
    let d = null;
    while (l && !d) {
      d = Object.getOwnPropertyDescriptor(l, "sender");
      l = Object.getPrototypeOf(l);
    }
    if (d?.get && d?.set) {
      try {
        Object.defineProperty(i, "sender", {
          configurable: true,
          enumerable: false,
          get() {
            return d.get.call(this);
          },
          set(m) {
            const S = d.get.call(this);
            d.set.call(this, m);
            fn("local-track-sender-set");
            clientLog(
              "voice",
              "LIVEKIT_LOCAL_TRACK_LIFECYCLE",
              ze({
                event: "sender-assignment",
                reason: o,
                oldSenderId: Fn(S),
                newSenderId: Fn(m),
                ..._i(this),
              }),
            );
          },
        });
      } catch (m) {}
    }
    ["restartTrack", "mute", "unmute", "stop"].forEach((m) => {
      rt(
        i,
        m,
        "localTrack",
        (S) =>
          function x(...N) {
            Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", i, {
              event: `${m}-begin`,
              reason: o,
            });
            try {
              const F = S.apply(this, N);
              if (F && typeof F.then === "function") {
                return F.then(
                  (D) => {
                    Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", i, {
                      event: `${m}-success`,
                      reason: o,
                    });
                    return D;
                  },
                  (D) => {
                    Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", i, {
                      event: `${m}-failure`,
                      reason: o,
                      errorMessage: String(D?.message || D || "").slice(0, 500),
                    });
                    throw D;
                  },
                );
              }
              Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", i, {
                event: `${m}-success`,
                reason: o,
              });
              return F;
            } catch (F) {
              Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", i, {
                event: `${m}-failure`,
                reason: o,
                errorMessage: String(F?.message || F || "").slice(0, 500),
              });
              throw F;
            }
          },
      );
    });
    Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", i, {
      event: "track-wrapped",
      reason: o,
    });
  }
  function ac(i, o = "sample") {
    if (!i || i.__boschDiagLocalParticipantWrapped) return;
    i.__boschDiagLocalParticipantWrapped = true;
    rt(
      i,
      "publishTrack",
      "localParticipant",
      (l) =>
        async function d(m, S, ...x) {
          Zi(m, "publishTrack");
          Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", m, {
            event: "publish-begin",
            optionsSource: String(S?.source || ""),
          });
          try {
            const N = await l.call(this, m, S, ...x);
            fn("localParticipant.publishTrack");
            Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", N?.track || m, {
              event: "publish-success",
              publicationSid: String(N?.trackSid || ""),
            });
            return N;
          } catch (N) {
            Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", m, {
              event: "publish-failure",
              errorMessage: String(N?.message || N || "").slice(0, 500),
            });
            throw N;
          }
        },
    );
    rt(
      i,
      "unpublishTrack",
      "localParticipant",
      (l) =>
        async function d(m, ...S) {
          Zi(m, "unpublishTrack");
          Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", m, { event: "unpublish-begin" });
          try {
            const x = await l.call(this, m, ...S);
            Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", x?.track || m, {
              event: "unpublish-success",
              publicationSid: String(x?.trackSid || ""),
            });
            return x;
          } catch (x) {
            Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", m, {
              event: "unpublish-failure",
              errorMessage: String(x?.message || x || "").slice(0, 500),
            });
            throw x;
          }
        },
    );
    rt(
      i,
      "republishAllTracks",
      "localParticipant",
      (l) =>
        async function d(...m) {
          clientLog(
            "voice",
            "LIVEKIT_REPUBLISH_ALL_TRACKS_BEGIN",
            ze({ restartId: Pa || "", reason: o, ..._i(R) }),
          );
          try {
            const S = await l.apply(this, m);
            clientLog(
              "voice",
              "LIVEKIT_REPUBLISH_ALL_TRACKS_END",
              ze({ restartId: Pa || "", result: "success", ..._i(R) }),
            );
            return S;
          } catch (S) {
            clientLog(
              "voice",
              "LIVEKIT_REPUBLISH_ALL_TRACKS_END",
              ze({
                restartId: Pa || "",
                result: "failure",
                errorName: String(S?.name || "").slice(0, 120),
                errorMessage: String(S?.message || S || "").slice(0, 500),
                errorStack: String(S?.stack || "").slice(0, 4e3),
                ..._i(R),
              }),
            );
            throw S;
          }
        },
    );
  }
  function Wo(i = "sample") {
    const o = E;
    if (!o) return;
    nc(o.engine, i);
    Ko(o.engine?.pcManager, i);
    jo(o.engine?.pcManager?.publisher, i);
    Uo(ti(), i);
    ac(o.localParticipant, i);
    Zi(R, i);
    fn(i);
  }
  function ic(i, o, l = {}) {
    const d = Date.now();
    const m = o?.__boschSignalWsOpenedAt || o?.__boschSignalWsCreatedAt || 0;
    const S = i?.__boschLastPongAt || 0;
    return {
      signalWsCid: o?.__boschSignalWsCid || "",
      signalUrl: Us(Sr),
      signalHost: js(Sr),
      signalCreatedAt: o?.__boschSignalWsCreatedAt
        ? new Date(o.__boschSignalWsCreatedAt).toISOString()
        : "",
      signalOpenedAt: m ? new Date(m).toISOString() : "",
      signalLifetimeMs: m ? d - m : null,
      readyStateLastObserved: o?.__boschSignalWsLastReadyStateName || "",
      readyStateLastObservedRaw: o?.__boschSignalWsLastReadyStateRaw ?? null,
      signalStateAtEvent: String(je(() => i?.currentState, "") ?? ""),
      pingIntervalSeconds: je(() => i?.pingIntervalDuration ?? null, null),
      pingTimeoutSeconds: je(() => i?.pingTimeoutDuration ?? null, null),
      lastPingAt: i?.__boschLastPingAt
        ? new Date(i.__boschLastPingAt).toISOString()
        : "",
      lastPongAt: S ? new Date(S).toISOString() : "",
      msSinceLastPong: S ? d - S : null,
      pingTimeoutInvoked: i?.__boschPingTimeoutInvoked === true,
      ...l,
    };
  }
  function Yo() {
    if (Ro) return;
    if (typeof e?.setLogExtension !== "function") return;
    Ro = true;
    const i = (o) =>
      ({
        0: "trace",
        1: "debug",
        2: "info",
        3: "warn",
        4: "error",
        5: "silent",
      })[o] || String(o);
    e.setLogExtension((o, l, d) => {
      try {
        const m = Yr(d || {});
        const S = Ma(l);
        const x = `${S} ${JSON.stringify(m || {})}`.toLowerCase();
        const N =
          /websocket|signal|reconnect|ping timeout|connection state mismatch|transport|leave request|disconnected|closed/.test(
            x,
          );
        if (!N && Number(o) < 3) return;
        clientLog("voice", "LIVEKIT_INTERNAL_LOG", {
          stage: "livekit",
          category: "internal-log",
          level: i(o),
          message: S,
          cid: At || "",
          signalWsCid: wi?.__boschSignalWsCid || "",
          selectedServer: dt(),
          context: m,
        });
      } catch (m) {}
    });
  }
  function pa(i, o, l, d = {}) {
    clientLog("voice", i, {
      stage: "livekit-signal",
      category: "signal-websocket",
      cid: At || "",
      selectedServer: dt(),
      ...ze({ signalWsEvent: i }),
      ...ic(o, l, d),
    });
  }
  function rc(i) {
    if (!i || i.__boschSignalDiagnosticsWrapped) return;
    i.__boschSignalDiagnosticsWrapped = true;
    if (typeof i.sendPing === "function") {
      const o = i.sendPing.bind(i);
      i.sendPing = (...l) => {
        i.__boschLastPingAt = Date.now();
        pa("SIGNAL_WS_PING_SENT", i, i.ws, {});
        return o(...l);
      };
    }
    if (typeof i.handleSignalResponse === "function") {
      const o = i.handleSignalResponse.bind(i);
      i.handleSignalResponse = (l, ...d) => {
        const m = String(l?.message?.case || "");
        const S = o(l, ...d);
        if (m === "pong" || m === "pongResp") {
          i.__boschLastPongAt = Date.now();
          pa("SIGNAL_WS_PONG_RECEIVED", i, i.ws, {
            messageCase: m,
            rttMs: je(() => i.rtt ?? null, null),
          });
        }
        return S;
      };
    }
    if (typeof i.handleOnClose === "function") {
      const o = i.handleOnClose.bind(i);
      i.handleOnClose = (l, ...d) => {
        if (
          String(l || "")
            .toLowerCase()
            .includes("ping timeout")
        ) {
          i.__boschPingTimeoutInvoked = true;
          pa("SIGNAL_WS_PING_TIMEOUT", i, i.ws, {
            closeReason: String(l || "").slice(0, 160),
          });
        }
        i.__boschHandlingWsClose = true;
        try {
          pa("SIGNAL_WS_REMOTE_CLOSE_OBSERVED", i, i.ws, {
            closeReason: Ma(l || ""),
          });
          return o(l, ...d);
        } finally {
          i.__boschHandlingWsClose = false;
        }
      };
    }
    if (typeof i.close === "function") {
      const o = i.close.bind(i);
      i.close = (l, d, ...m) => {
        if (i.ws) {
          const S = l === false;
          const x = i.__boschHandlingWsClose === true;
          if (!x) {
            i.ws.__boschLocalCloseRequestedAt = Date.now();
            i.ws.__boschLocalCloseRequestedReason = Ma(
              d || "Close method called on signal client",
            );
            i.ws.__boschLocalCloseRequestedUpdateState = l;
          }
          pa(
            x
              ? "SIGNAL_WS_REMOTE_CLOSE_CLEANUP"
              : S
                ? "SIGNAL_WS_REPLACEMENT_REQUESTED"
                : "SIGNAL_WS_CLOSE_REQUESTED",
            i,
            i.ws,
            {
              closeRequestedUpdateState: l,
              closeRequestedReason: Ma(
                d || "Close method called on signal client",
              ),
              remoteCloseCleanup: x,
            },
          );
        }
        return o(l, d, ...m);
      };
    }
  }
  function Xo(i = "sample") {
    const o = E?.engine?.client || null;
    if (!o) return;
    rc(o);
    const l = o.ws || null;
    if (!l) return;
    l.__boschSignalWsLastReadyStateRaw = l.readyState;
    l.__boschSignalWsLastReadyStateName = wr(l.readyState);
    if (wi && wi !== l && !l.__boschSignalWsDiagnosticsAttached) {
      pa("SIGNAL_WS_REPLACEMENT_OBSERVED", o, wi, {
        replacementReason: i,
        newReadyState: wr(l.readyState),
      });
    }
    wi = l;
    if (l.__boschSignalWsDiagnosticsAttached) return;
    const d = Date.now();
    l.__boschSignalWsDiagnosticsAttached = true;
    l.__boschSignalWsCid = `${At || Bn()}-ws${++qs}`;
    l.__boschSignalWsCreatedAt = d;
    l.__boschSignalWsOpenedAt = d;
    pa("SIGNAL_WS_OPEN", o, l, { openObserved: true, attachReason: i });
    if (l.closed && typeof l.closed.then === "function") {
      l.closed
        .then((m) => {
          const S = Date.now();
          const x = Number(m?.closeCode ?? 0);
          pa("SIGNAL_WS_CLOSED", o, l, {
            closeTimestamp: new Date(S).toISOString(),
            closeCode: x,
            closeReason: Ma(m?.reason || ""),
            wasClean: x === 1e3,
            localCloseRequested: !!l.__boschLocalCloseRequestedAt,
            localCloseRequestedAt: l.__boschLocalCloseRequestedAt
              ? new Date(l.__boschLocalCloseRequestedAt).toISOString()
              : "",
            localCloseRequestedReason: l.__boschLocalCloseRequestedReason || "",
            localCloseRequestedUpdateState:
              l.__boschLocalCloseRequestedUpdateState,
            readyStateAtCloseCallback: wr(l.readyState),
            readyStateAtCloseCallbackRaw: l.readyState ?? null,
            lifetimeMs: l.__boschSignalWsOpenedAt
              ? S - l.__boschSignalWsOpenedAt
              : null,
          });
        })
        .catch((m) => {
          pa("SIGNAL_WS_CLOSED_ERROR", o, l, {
            closeError: Ma(m?.message || m),
          });
        });
    }
  }
  function oc(i) {
    if (!i.engineExists) return true;
    if (i.engineIsClosed === true) return true;
    if (i.verifyTransport === false) return true;
    return false;
  }
  function Qr(i = "sample") {
    if (!E) return;
    const o = ze({ reason: i });
    const l = oc(o);
    if (l) {
      Ba += 1;
      clientLog("voice", "LIVEKIT_RECONCILE_WARNING", {
        stage: "livekit",
        category: "reconcile-warning",
        failure: Ba,
        sampleIntervalMs: Do,
        ...o,
      });
      cn("livekit-reconcile-warning", {
        failure: Ba,
        engineIsClosed: o.engineIsClosed,
        verifyTransport: o.verifyTransport,
        pcManagerState: o.pcManagerState,
        publisherConnectionState: o.publisherConnectionState,
        publisherIceConnectionState: o.publisherIceConnectionState,
        subscriberConnectionState: o.subscriberConnectionState,
        subscriberIceConnectionState: o.subscriberIceConnectionState,
        signalState: o.signalState,
        signalWsReadyState: o.signalWsReadyState,
      });
    } else if (Ba > 0) {
      clientLog("voice", "LIVEKIT_RECONCILE_RECOVERED", {
        stage: "livekit",
        category: "reconcile-recovered",
        previousFailures: Ba,
        ...o,
      });
      Ba = 0;
    }
  }
  function Zo(i, o) {
    const l = ze({ peer: i, event: o });
    clientLog("voice", "LIVEKIT_PEER_CONNECTION_STATE", {
      stage: "livekit",
      category: "peer-connection-state",
      ...l,
    });
    cn(`pc-${i}-${o}`, {
      publisherConnectionState: l.publisherConnectionState,
      publisherIceConnectionState: l.publisherIceConnectionState,
      subscriberConnectionState: l.subscriberConnectionState,
      subscriberIceConnectionState: l.subscriberIceConnectionState,
      signalState: l.signalState,
    });
  }
  function Ir(i, o) {
    const l = _r(o);
    if (!l || l.__boschLivekitDiagnosticsAttached) return;
    l.__boschLivekitDiagnosticsAttached = true;
    [
      "connectionstatechange",
      "iceconnectionstatechange",
      "signalingstatechange",
      "icegatheringstatechange",
    ].forEach((d) => {
      l.addEventListener?.(d, () => Zo(i, d));
    });
    Zo(i, "attached");
  }
  function sc() {
    xr();
    Yo();
    Ba = 0;
    Wo("connect");
    Xo("connect");
    Qr("connect");
    Ir("publisher", E?.engine?.pcManager?.publisher);
    Ir("subscriber", E?.engine?.pcManager?.subscriber);
    Er = setInterval(() => {
      Wo("interval");
      Xo("interval");
      Qr("interval");
      Ir("publisher", E?.engine?.pcManager?.publisher);
      Ir("subscriber", E?.engine?.pcManager?.subscriber);
    }, Do);
  }
  function xr() {
    if (Er) clearInterval(Er);
    Er = null;
    Ba = 0;
    wi = null;
  }
  function cc(i) {
    if (i == null || i === "") return "none";
    if (typeof i === "string") return i.slice(0, 64);
    const o = c && typeof c === "object" ? Object.entries(c) : [];
    for (const [d, m] of o) {
      if (typeof m === "number" && m === i && !/^\d+$/.test(d))
        return d.slice(0, 64);
    }
    const l = Number(i);
    return Number.isFinite(l) ? "code-" + String(l) : "unknown";
  }
  function lc(i) {
    if (Qe) return "application-disconnect";
    if (bn) return "shard-disconnect";
    const o = {
      SIGNAL_CLOSE: "signal",
      MEDIA_FAILURE: "media",
      CONNECTION_TIMEOUT: "connection-timeout",
      CLIENT_INITIATED: "client-initiated",
      DUPLICATE_IDENTITY: "duplicate-identity",
      JOIN_FAILURE: "join-failure",
      STATE_MISMATCH: "state-mismatch",
      MIGRATION: "migration",
      PARTICIPANT_REMOVED: "server",
      SERVER_SHUTDOWN: "server",
      ROOM_DELETED: "server",
      ROOM_CLOSED: "server",
      UNKNOWN_REASON: "unknown",
    };
    return o[i] || "livekit-disconnect";
  }
  function eo(i, o) {
    Ce = false;
    X();
    if (!On) {
      On = Date.now();
      Ui = ei();
      ji = false;
    }
    br = i;
    cn("interrupt-begin", { interruptCategory: i, reason: o || i });
    const l = Ui || ei();
    clientLog("voice", "DISCONNECTED/RECONNECTING", {
      stage: i,
      category: i,
      reason: o || i,
      cid: At || Bn(),
      selectedServer: dt(),
      connectionState: E && E.state ? String(E.state) : "",
      online: navigator.onLine === true,
      micReadyState: l.micReadyState,
      micEnded: l.micEnded,
      published: l.published,
      audioContextState: l.audioContextState,
      intentionalDisconnect: Qe === true,
      durationConnectedMs: Bt ? Date.now() - Bt : 0,
      preEvent: Ft.slice(-10),
    });
  }
  function Jo(i) {
    if (!On) return;
    Ce = !!R && E?.state === "connected" && !Qe;
    X();
    const o = Date.now() - On;
    const l = ei();
    const d = !!(Ui && Ui.micEnded && l.micReadyState === "live");
    clientLog("voice", "RECONNECTED", {
      stage: "reconnected",
      category: br,
      reason: i,
      cid: At || Bn(),
      selectedServer: dt(),
      durationMs: o,
      online: navigator.onLine === true,
      micReadyState: l.micReadyState,
      micEnded: l.micEnded,
      published: l.published,
      republished: ji,
      micRecreated: d,
      audioContextState: l.audioContextState,
    });
    clientLog(
      "voice",
      l.published
        ? "microphone track restored/published"
        : "microphone track not published",
      {
        stage: "microphone",
        category: l.published ? "published" : "not-published",
        republished: ji,
        micRecreated: d,
        micReadyState: l.micReadyState,
      },
    );
    clientLog("voice", "total interruption duration", {
      stage: "reconnected",
      category: br,
      interruptionDurationMs: o,
    });
    On = 0;
    br = "";
    Ui = null;
    ji = false;
  }
  if (!Po) {
    Po = true;
    window.addEventListener("offline", () => {
      clientLog("voice", "network offline", {
        stage: "network",
        category: "network-offline",
        online: false,
      });
    });
    window.addEventListener("online", () => {
      clientLog("voice", "network online", {
        stage: "network",
        category: "network-online",
        online: true,
      });
    });
  }
  async function Tr(i = {}) {
    const o =
      i.connectOperationId ||
      logVoiceConnectOrigin(i.origin || "connectVoice-direct", {
        ...i,
        source: i.source || "connectVoice",
      });
    sn = o;
    Ea = o;
    ui(true, "connect-request", i.source || "connectVoice", {
      connectOperationId: o,
      operationId: o,
    });
    if (jt) return jt;
    jt = dc().finally(() => {
      jt = null;
      pt();
    });
    return jt;
  }
  async function dc() {
    if (E) return;
    cn("connect-attempt");
    voiceReportClientEvent("connect_attempt");
    const i = voiceApiBase();
    const o = _token;
    const l = dt();
    const d = currentSteamId();
    const m = window.boschVoicePtt.proximityRoom(l);
    const S = () =>
      !Qe &&
      o === _token &&
      d === currentSteamId() &&
      i === voiceApiBase() &&
      l === dt();
    const x = () => !_mfaPending && S();
    if (
      _availableUpdate?.mandatory &&
      isNewerVersion(_availableUpdate.version, _appInfo.version)
    ) {
      openUpdateModal();
      clientLog("voice", "update gate", {
        stage: "mandatory-update",
        result: "blocked",
      });
      const le = new Error(
        "Install the required update before connecting to voice.",
      );
      le.status = 426;
      le.voiceStage = "mandatory-update";
      le.voiceCategory = "mandatory-update";
      throw le;
    }
    En();
    Qe = false;
    ut();
    Ce = false;
    ge(hi());
    X();
    ma("", "Connecting…");
    Ut.disabled = true;
    pt({ state: "connecting" });
    if (!_e.options.length) {
      await hr();
    }
    V = false;
    Le = {};
    It = {};
    Je = {};
    xt = {};
    const N = new Map();
    const F = new Map();
    let D = null;
    let q = false;
    let J = {};
    let se = null;
    let Q = null;
    let j = null;
    let te = null;
    let pe = null;
    let et = false;
    let Cn = false;
    let wt = {
      lastRequestAt: 0,
      status: "none",
      returnedNull: false,
      found: "",
      neighbourCount: 0,
      preview: [],
      error: "",
      appliedAt: 0,
    };
    let Oa = 0;
    let as = -Infinity;
    let is = -Infinity;
    let Nr = 0;
    let $r = false;
    let tr = null;
    let rs = "";
    let os = "";
    let ro = 0;
    let Ii = null;
    let xi = false;
    let Ti = false;
    const Ye = new Set();
    const gn = new Map();
    const In = new Set();
    const _t = new Map();
    const Li = new Map();
    const fa = new Map();
    const oo = new Set();
    const ta = new Set();
    const en = new Map();
    const Br = new Map();
    const Fa = new Map();
    const Tc = 3e3;
    const Lc = 600;
    const Ac = 2500;
    const Nc = 3e4;
    const $c = 15e3;
    const Bc = 15e3;
    const Mc = 2e4;
    const Pc = 5e3;
    let nr = 0;
    let Rc = false;
    let ss = 0;
    let cs = "";
    let ls = 0;
    let ds = "";
    let us = 0;
    let so = false;
    function ga(le, re) {
      return Math.max(0, Math.min(2, re * Zn * ($t(ar(le)) / 100) * 1.6));
    }
    let ri = null;
    function Dc(le, re, de) {
      const he = String(le || "").trim();
      const gt = String(re || "")
        .replace(/\0/g, "")
        .trim()
        .slice(0, 64);
      const kt = String(de || "").trim();
      if (!he) return;
      const Vn = Fa.get(he) || {};
      Fa.set(he, {
        name: gt || Vn.name || "",
        volumeKey: kt || Vn.volumeKey || he,
      });
    }
    function ar(le) {
      return Fa.get(String(le || ""))?.volumeKey || String(le || "");
    }
    function Va(le) {
      const re = E?.remoteParticipants;
      if (!re) return null;
      if (typeof re.get === "function") {
        const gt = re.get(le);
        if (gt) return gt;
      }
      let de = null;
      const he = (gt) => {
        if (de || !gt) return;
        if (String(gt.identity || "") === le) de = gt;
      };
      if (typeof re.forEach === "function") re.forEach(he);
      else Object.values(re).forEach(he);
      return de;
    }
    function ms(le) {
      const re = String(le || "").trim();
      if (!re) return "";
      const de = Fa.get(re)?.name || "";
      if (de) return de;
      const he = Va(re);
      const gt = String(he?.name || "")
        .replace(/\0/g, "")
        .trim()
        .slice(0, 64);
      return gt && gt.toLowerCase() !== "player" ? gt : "";
    }
    function co(le) {
      const re = String(le || "").trim();
      if (!re || !In.has(re)) return;
      const de = en.get(re);
      if (de) clearTimeout(de);
      en.delete(re);
      ta.add(re);
    }
    function ps(le) {
      if (en.has(le)) return;
      const re = setTimeout(() => {
        en.delete(le);
        ta.delete(le);
        Ai();
      }, Tc);
      en.set(le, re);
    }
    function Ai() {
      if (!Ri) return;
      const le = Array.from(ta)
        .filter((de) => In.has(de))
        .map((de) => ({ identity: de, name: ms(de) }))
        .filter((de) => !!de.name)
        .sort((de, he) => {
          const gt = en.has(de.identity) ? 0 : 1;
          const kt = en.has(he.identity) ? 0 : 1;
          return kt - gt || de.name.localeCompare(he.name);
        });
      const re = new Set(le.map((de) => de.identity));
      Br.forEach((de, he) => {
        if (re.has(he)) return;
        de.remove();
        Br.delete(he);
      });
      le.forEach(({ identity: de, name: he }, gt) => {
        let kt = Br.get(de);
        if (kt) {
          kt.style.order = String(gt);
          kt.querySelector(".voice-active-speaker-name").textContent = he;
          kt.querySelector(".voice-active-speaker-name").title = he;
          kt.querySelector(".voice-active-speaker-live").classList.toggle(
            "voice-active-speaker-live-held",
            en.has(de),
          );
          return;
        }
        kt = document.createElement("div");
        const Vn = document.createElement("span");
        const oi = document.createElement("span");
        const tn = document.createElement("div");
        const xn = document.createElement("input");
        const ir = document.createElement("span");
        const uo = ar(de);
        const rr = $t(uo);
        kt.className = "voice-active-speaker";
        kt.style.order = String(gt);
        Vn.className = "voice-active-speaker-live";
        Vn.setAttribute("aria-label", "Speaking now");
        oi.className = "voice-active-speaker-name";
        oi.textContent = he;
        oi.title = he;
        tn.className = "voice-active-speaker-volume";
        xn.type = "range";
        xn.min = "10";
        xn.max = "200";
        xn.step = "5";
        xn.value = String(rr);
        xn.setAttribute("aria-label", `Volume for ${he}`);
        ir.textContent = `${rr}%`;
        xn.addEventListener("input", () => {
          const or = Math.max(10, Math.min(200, Number(xn.value) || 100));
          rn[ar(de)] = or;
          xn.value = String(or);
          ir.textContent = `${or}%`;
          it();
          applyGains();
        });
        tn.append(xn, ir);
        kt.append(Vn, oi, tn);
        Ri.appendChild(kt);
        Br.set(de, kt);
      });
      Ri.classList.toggle("hidden", le.length === 0);
    }
    function lo(le) {
      const re = en.get(le);
      if (re) clearTimeout(re);
      en.delete(le);
      ta.delete(le);
    }
    function fs() {
      en.forEach((le) => clearTimeout(le));
      en.clear();
      ta.clear();
      In.clear();
      _t.clear();
      Fa.clear();
      Ai();
    }
    function Oc() {
      if (!E) return;
      const le = (de) => {
        if (!de || de.isLocal || !de.identity) return;
        if (de.isSpeaking) co(de.identity);
      };
      if (Array.isArray(E.activeSpeakers)) E.activeSpeakers.forEach(le);
      const re = E.remoteParticipants;
      if (re && typeof re.forEach === "function") re.forEach(le);
      else if (re) Object.values(re).forEach(le);
      Array.from(ta).forEach((de) => {
        const he = Va(de);
        if (!he || he.isSpeaking !== false || en.has(de)) return;
        ps(de);
      });
      Ai();
    }
    try {
      let xn = function () {
          if (!D) {
            D = new AudioContext({ latencyHint: "playback" });
            keepAudioContextAlive(D);
            if (q) {
              const u = D;
              u.addEventListener("statechange", () => {
                F.forEach((y, h) => {
                  if (y.ctx === u && y.spatialStage) {
                    window.BoschVoiceSpatial.syncOutput(y, ga(h, Le[h] ?? 0));
                  }
                });
              });
            }
          }
          D.resume().catch(() => {});
          return D;
        },
        ir = function (u, y, h) {
          const b = u.sampleRate;
          const T = Math.max(1, Math.floor(b * y));
          const P = u.createBuffer(2, T, b);
          for (let O = 0; O < P.numberOfChannels; O++) {
            const ae = P.getChannelData(O);
            for (let ve = 0; ve < T; ve++) {
              ae[ve] = (Math.random() * 2 - 1) * Math.pow(1 - ve / T, h);
            }
          }
          return P;
        },
        uo = function (u) {
          if (u.effectNodes) return;
          const y = u.ctx;
          const h = y.createGain();
          const b = y.createGain();
          const T = y.createGain();
          const P = y.createGain();
          const O = y.createConvolver();
          const ae = window.BoschVoiceZoneEcho.create(y, [0.12, 0.24, 0.42]);
          const ve = y.createBiquadFilter();
          const De = y.createBiquadFilter();
          h.gain.value = 0;
          b.gain.value = 0;
          T.gain.value = 0;
          P.gain.value = 0;
          O.buffer = ir(y, 1.15, 2.2);
          ve.type = "lowpass";
          ve.frequency.value = 2200;
          De.type = "lowpass";
          De.frequency.value = 1200;
          u.panNode.connect(O);
          O.connect(h);
          h.connect(u.dest);
          u.panNode.connect(ae.input);
          ae.output.connect(ve);
          ve.connect(b);
          b.connect(u.dest);
          ae.output.connect(T);
          T.connect(ae.input);
          u.panNode.connect(De);
          De.connect(P);
          P.connect(u.dest);
          u.effectNodes = {
            reverbGain: h,
            delayGain: b,
            feedbackGain: T,
            muffleGain: P,
            convolver: O,
            delayNode: ae,
            delayFilter: ve,
            muffleFilter: De,
          };
        },
        rr = function (u, y) {
          const h = F.get(u);
          if (!h) return;
          const b = h.ctx;
          const T = qr(y) ? y : "";
          if (h.effect === T) return;
          h.effect = T;
          if (!T) {
            h.dryGain.gain.setTargetAtTime(1, b.currentTime, 0.03);
            if (h.effectNodes) {
              const O = h.effectNodes;
              O.reverbGain.gain.setTargetAtTime(0, b.currentTime, 0.03);
              O.delayGain.gain.setTargetAtTime(0, b.currentTime, 0.03);
              O.feedbackGain.gain.setTargetAtTime(0, b.currentTime, 0.03);
              O.muffleGain.gain.setTargetAtTime(0, b.currentTime, 0.03);
            }
            return;
          }
          uo(h);
          const P = h.effectNodes;
          h.dryGain.gain.setTargetAtTime(0, b.currentTime, 0.03);
          P.reverbGain.gain.setTargetAtTime(0, b.currentTime, 0.03);
          P.delayGain.gain.setTargetAtTime(0, b.currentTime, 0.03);
          P.feedbackGain.gain.setTargetAtTime(0, b.currentTime, 0.03);
          P.muffleGain.gain.setTargetAtTime(0, b.currentTime, 0.03);
          P.delayFilter.frequency.setTargetAtTime(2200, b.currentTime, 0.03);
          P.muffleFilter.frequency.setTargetAtTime(1200, b.currentTime, 0.03);
          P.muffleFilter.Q.setTargetAtTime(1, b.currentTime, 0.03);
          if (T === "cave_reverb") {
            P.reverbGain.gain.setTargetAtTime(0.72, b.currentTime, 0.04);
          } else if (T === "open_valley_echo") {
            P.reverbGain.gain.setTargetAtTime(0.2, b.currentTime, 0.04);
            P.delayGain.gain.setTargetAtTime(0.3, b.currentTime, 0.04);
            P.feedbackGain.gain.setTargetAtTime(0.18, b.currentTime, 0.04);
            P.delayNode.select(0.42);
            P.delayFilter.frequency.setTargetAtTime(2800, b.currentTime, 0.04);
          } else if (T === "tunnel_echo") {
            P.delayGain.gain.setTargetAtTime(0.42, b.currentTime, 0.04);
            P.feedbackGain.gain.setTargetAtTime(0.35, b.currentTime, 0.04);
            P.delayNode.select(0.24);
            P.delayFilter.frequency.setTargetAtTime(1600, b.currentTime, 0.04);
          } else if (T === "muffle") {
            P.muffleGain.gain.setTargetAtTime(0.88, b.currentTime, 0.04);
            P.muffleFilter.frequency.setTargetAtTime(850, b.currentTime, 0.04);
          } else if (T === "radio_echo") {
            P.delayGain.gain.setTargetAtTime(0.22, b.currentTime, 0.04);
            P.feedbackGain.gain.setTargetAtTime(0.18, b.currentTime, 0.04);
            P.muffleGain.gain.setTargetAtTime(0.72, b.currentTime, 0.04);
            P.delayNode.select(0.12);
            P.delayFilter.frequency.setTargetAtTime(1200, b.currentTime, 0.04);
            P.muffleFilter.frequency.setTargetAtTime(1800, b.currentTime, 0.04);
          } else {
            h.dryGain.gain.setTargetAtTime(1, b.currentTime, 0.03);
          }
        },
        or = function () {
          F.forEach((u, y) => {
            rr(y, ua || J[y] || "");
          });
        },
        Ga = function (u, y = false) {
          const h = N.get(u);
          if (h) {
            h.srcObject = null;
            h.remove();
            N.delete(u);
          }
          const b = F.get(u);
          if (b) {
            try {
              b.spatialStage?.disconnect();
            } catch (T) {}
            try {
              b.source.disconnect();
            } catch (T) {}
            try {
              b.inputGain.disconnect();
            } catch (T) {}
            try {
              b.panNode?.disconnect();
            } catch (T) {}
            try {
              b.limiter?.disconnect();
            } catch (T) {}
            try {
              b.outputDest?.disconnect();
            } catch (T) {}
            if (b.effectNodes) {
              try {
                b.effectNodes.convolver.disconnect();
              } catch (T) {}
              try {
                b.effectNodes.delayNode.disconnect();
              } catch (T) {}
              try {
                b.effectNodes.feedbackGain.disconnect();
              } catch (T) {}
              try {
                b.effectNodes.muffleFilter.disconnect();
              } catch (T) {}
            }
            if (b.wetEl) {
              b.wetEl.srcObject = null;
              b.wetEl.remove();
            }
            if (b.baseEl) {
              b.baseEl.srcObject = null;
              b.baseEl.remove();
            }
            F.delete(u);
          }
          if (y) return;
          delete Je[u];
          delete xt[u];
        },
        Fc = function (u) {
          if (!u || u.kind !== r.Kind.Audio) return;
          if (q) return;
          try {
            u.setPlayoutDelay?.(_);
          } catch (y) {}
        },
        Ni = function (u) {
          const y = [];
          u?.audioTrackPublications?.forEach((h) => {
            if (h?.kind === r.Kind.Audio) y.push(h);
          });
          return y;
        },
        mo = function () {
          return (
            E === $i &&
            window.BoschVoiceCaptions.inSession({
              pilot: He,
              enabled: Ie,
              selected: dt(),
              room: $i?.name,
              connected: an && $i?.state === "connected" && !Qe,
            })
          );
        },
        vs = function () {
          return mo() && hs && !V && !$r && Oa > ys && Date.now() - Oa <= 4e3;
        },
        Vc = function (u) {
          if (!vs() || $t(ar(u.id)) <= 0) return false;
          const y = Va(u.id);
          if (!y || y !== u.participant) return false;
          const h = _t.get(u.id);
          if (h && (h.row?.muted || h.row?.muted_self || !(h.gain > 0)))
            return false;
          const b = Ni(y).find((P) => P.source === r.Source.Microphone);
          if (b && b !== u.publication) return false;
          const T = b?.track?.mediaStreamTrack;
          return !T || T === u.track;
        },
        bs = function (u) {
          if (!vs() || !In.has(u) || !Ye.has(u)) return null;
          const y = _t.get(u);
          if (y?.row?.continuing && !(y.holdExpires > performance.now()))
            return null;
          const h = Va(u);
          if (!h || h.isLocal) return null;
          const b = Ni(h).find((O) => O.source === r.Source.Microphone);
          const T = b?.track?.mediaStreamTrack;
          const P = window.BoschVoiceCaptions.activity({
            location: y,
            track: T,
            volume: $t(ar(u)),
            speaking: h.isSpeaking,
            subscribed: b?.isSubscribed,
            publicationMuted: b?.isMuted || b?.track?.isMuted,
          });
          if (!P) return null;
          return {
            id: u,
            label: ms(u) || "Nearby player",
            gain: y.gain,
            track: T,
            activity: P,
            participant: h,
            publication: b,
          };
        },
        Gc = function () {
          if (!mo()) return [];
          return Array.from(In, bs).filter(Boolean);
        },
        zc = function (u) {
          const y = gn.get(u);
          if (!y) return false;
          clearTimeout(y);
          gn.delete(u);
          return true;
        },
        sr = function (u) {
          return Ye.has(u) || In.has(u);
        },
        Es = function (u) {
          return new Promise((y) => setTimeout(y, u));
        },
        Ss = function (u) {
          const y = F.get(u);
          return [N.get(u), y?.wetEl, y?.baseEl].filter(
            (h, b, T) => h && T.indexOf(h) === b,
          );
        },
        po = function (u) {
          return N.get(u) || F.get(u)?.wetEl || null;
        },
        fo = function () {
          return Nt.value || "default";
        },
        Mr = function (u, y = null) {
          const h = F.get(u);
          const b = N.get(u);
          const T = y?.mediaStreamTrack?.id || "";
          if (T && h?.sourceTrackId && h.sourceTrackId !== T) return false;
          if (
            T &&
            b?.dataset?.voiceSourceTrackId &&
            b.dataset.voiceSourceTrackId !== T
          )
            return false;
          const P = b?.srcObject?.getAudioTracks?.() || [];
          if (P.some((ae) => ae.readyState === "live")) return true;
          const O = h?.baseEl?.srcObject?.getAudioTracks?.() || [];
          return O.some((ae) => ae.readyState === "live");
        },
        Bi = function (u, y, h = {}) {
          if (
            !u ||
            u.kind !== r.Kind.Audio ||
            !u.mediaStreamTrack ||
            !y?.identity
          )
            return false;
          if (!sr(y.identity)) return false;
          Fc(u);
          if (Ze && !gs.has(u.mediaStreamTrack)) {
            gs.add(u.mediaStreamTrack);
            for (const P of ["unmute", "mute", "ended"])
              u.mediaStreamTrack.addEventListener(P, Tn);
          }
          if (!h.force && Mr(y.identity, u)) return false;
          Ye.add(y.identity);
          Ga(y.identity, true);
          const b = Nt.value;
          const T = new MediaStream([u.mediaStreamTrack]);
          if (h.direct) {
            const P = document.createElement("audio");
            P.autoplay = true;
            P.muted = false;
            P.srcObject = T;
            P.volume = 1;
            P.dataset.voiceSourceTrackId = u.mediaStreamTrack.id;
            document.body.appendChild(P);
            N.set(y.identity, P);
            za(y.identity, P, 1).catch(() => {});
            return true;
          }
          try {
            const P = document.createElement("audio");
            P.autoplay = true;
            P.muted = false;
            P.srcObject = T;
            P.volume = 0;
            if (b && b !== "default" && P.setSinkId) {
              P.setSinkId(b).catch((Ae) => {
                fa.set(
                  y.identity,
                  `base setSinkId: ${String(Ae?.message || Ae).slice(0, 120)}`,
                );
              });
            }
            document.body.appendChild(P);
            za(y.identity, P, 0).catch(() => {});
            const O = xn();
            O.resume().catch(() => {});
            const ae = O.createMediaStreamSource(T);
            const ve = O.createMediaStreamDestination();
            const De = document.createElement("audio");
            De.autoplay = true;
            De.muted = false;
            const Ht = O.createGain();
            const K = q ? O.createGain() : O.createStereoPanner();
            const be = q
              ? window.BoschVoiceSpatial.createStage(O, Ht, K)
              : null;
            const mt = O.createGain();
            const ke = O.createDynamicsCompressor();
            Ht.gain.value = ga(y.identity, Le[y.identity] ?? 0);
            mt.gain.value = 1;
            ke.threshold.value = -3;
            ke.knee.value = 6;
            ke.ratio.value = 12;
            ke.attack.value = 0.003;
            ke.release.value = 0.15;
            ae.connect(Ht);
            if (!be) Ht.connect(K);
            K.connect(mt);
            mt.connect(ke);
            ke.connect(ve);
            De.srcObject = ve.stream;
            De.volume = 0;
            if (b && b !== "default" && De.setSinkId) {
              De.setSinkId(b).catch((Ae) => {
                fa.set(
                  y.identity,
                  `setSinkId: ${String(Ae?.message || Ae).slice(0, 120)}`,
                );
              });
            }
            document.body.appendChild(De);
            za(y.identity, De, 1).catch(() => {});
            F.set(y.identity, {
              ctx: O,
              source: ae,
              inputGain: Ht,
              dryGain: mt,
              panNode: K,
              spatialStage: be,
              dest: ke,
              limiter: ke,
              outputDest: ve,
              wetEl: De,
              effect: "",
              effectNodes: null,
              baseEl: P,
              sourceTrackId: u.mediaStreamTrack.id,
            });
            N.set(y.identity, De);
            rr(y.identity, ua || J[y.identity] || "");
            const ot = ga(y.identity, Le[y.identity] ?? 0);
            if (be) {
              const Ae = F.get(y.identity);
              const Ln = _t.get(y.identity);
              const ya =
                Ln && performance.now() < Ln.bearingExpires
                  ? Ln.bearing
                  : void 0;
              be.update(Ln?.pan ?? 0, ya);
              Ae._lastBearing = ya;
              window.BoschVoiceSpatial.syncOutput(Ae, ot);
              return true;
            }
            setTimeout(() => {
              const Ae = F.get(y.identity);
              if (!Ae) return;
              if (Ae.ctx && Ae.ctx.state === "running") return;
              if (Ae.baseEl) Ae.baseEl.volume = Math.min(1, ot);
            }, 750);
          } catch (P) {
            const O = document.createElement("audio");
            O.autoplay = true;
            O.muted = false;
            O.srcObject = T;
            O.volume = 1;
            if (b && b !== "default" && O.setSinkId) {
              O.setSinkId(b).catch((ae) => {
                fa.set(
                  y.identity,
                  `fallback setSinkId: ${String(ae?.message || ae).slice(0, 120)}`,
                );
              });
            }
            document.body.appendChild(O);
            O.dataset.voiceSourceTrackId = u.mediaStreamTrack.id;
            N.set(y.identity, O);
            za(y.identity, O, 1).catch(() => {});
          }
          return true;
        },
        qc = function (u, y) {
          if (Mr(u)) return true;
          let h = false;
          y?.audioTrackPublications?.forEach((b) => {
            const T = b?.track?.mediaStreamTrack;
            if (T && T.readyState === "live") h = true;
          });
          return h;
        },
        ws = function (u) {
          if (!u?.setSubscribed) return false;
          if (
            u.isSubscribed &&
            u.track?.mediaStreamTrack?.readyState === "live"
          )
            return false;
          const y = u.isSubscribed === true || !!u.track;
          try {
            u.setSubscribed(true);
          } catch (h) {}
          return !y;
        },
        cr = function (u) {
          const y = String(u?.identity || "");
          if (!y) return false;
          Ye.add(y);
          const h = zc(y);
          let b = h;
          Ni(u).forEach((T) => {
            if (ws(T)) b = true;
            if (T.track && Bi(T.track, u)) b = true;
          });
          return b;
        },
        go = function (u, y) {
          return `${u}:${y?.trackSid || y?.sid || y?.track?.sid || "unknown"}`;
        },
        jc = function (u, y, h) {
          const b = go(u, y);
          const T = Li.get(b);
          const P = Date.now();
          const O = Number(h?.bytesReceived || 0);
          const ae =
            T && T.track === y.track && T.bytesReceived <= O ? T : null;
          const ve = Number(h?.packetsReceived || 0);
          const De = Number(h?.packetsLost || 0);
          const Ht = ae?.firstSeenAt || P;
          const K = ae && O > ae.bytesReceived ? P : ae?.lastIncreaseAt || 0;
          const be = P - Ht;
          const mt = K > 0 && P - K <= 2500;
          const ke = {
            track: y.track,
            bytesReceived: O,
            packetsReceived: ve,
            packetsLost: De,
            bytesIncreasing: mt,
            observedMs: be,
            updatedAt: P,
            firstSeenAt: Ht,
            lastIncreaseAt: K,
          };
          if (q) {
            ke.playout = h?.playout;
            ke.quality = window.BoschVoiceSpatial.playoutQuality(
              ke.playout,
              ae?.playout,
            );
          }
          Li.set(b, ke);
          return ke;
        },
        Kc = function (u, y) {
          const h = Li.get(go(u, y));
          if (h && h.track === y?.track) return h;
          return {
            bytesReceived: 0,
            packetsReceived: 0,
            packetsLost: 0,
            bytesIncreasing: false,
            observedMs: 0,
          };
        },
        yo = function (u, y, h) {
          const b = _t.get(u) || {};
          const T = h?.track || null;
          const P = T?.mediaStreamTrack || null;
          const O = po(u);
          const ae = F.get(u);
          const ve = Kc(u, h);
          const De = !y
            ? "proximity has remote, LiveKit remote participant missing"
            : !h
              ? "remote participant present, audio publication missing"
              : "";
          return {
            local_steam: String(_identity?.steam || ""),
            remote_steam: String(b.steam || Fa.get(u)?.volumeKey || ""),
            remote_livekit_identity: u,
            desired: Ye.has(u),
            subscribed: h?.isSubscribed === true || !!T,
            track: !!T,
            audio_element_attached: Mr(u, T),
            track_sid: String(h?.trackSid || h?.sid || h?.track?.sid || ""),
            media_ready_state: P?.readyState || "none",
            media_enabled: P ? P.enabled !== false : false,
            audio_element_exists: !!O,
            audio_element_paused: O ? O.paused === true : true,
            audio_element_muted: O ? O.muted === true : false,
            audio_element_volume: Number(O?.volume ?? 0),
            sink_id: String(O?.sinkId || fo() || "default"),
            audio_context_state: ae?.ctx?.state || (O ? "direct" : "none"),
            inbound_bytes_received: ve.bytesReceived,
            inbound_packets_received: ve.packetsReceived,
            inbound_packets_lost: ve.packetsLost,
            inbound_bytes_increasing: ve.bytesIncreasing,
            last_byte_increase_at: ve.lastIncreaseAt || 0,
            inbound_observed_ms: ve.observedMs,
            playback_error: fa.get(u) || "",
            proximity_issue: De,
            gain: Number.isFinite(b.gain) ? b.gain : (It[u] ?? 0),
            pan: Number.isFinite(b.pan) ? b.pan : (xt[u] ?? 0),
          };
        },
        Wc = function () {
          const u = [];
          Array.from(In)
            .sort()
            .forEach((y) => {
              const h = Va(y);
              const b = Ni(h);
              if (!b.length) {
                u.push(yo(y, h, null));
                return;
              }
              b.forEach((T) => u.push(yo(y, h, T)));
            });
          return u;
        },
        Yc = function (u) {
          const y = Array.isArray(u?.neighbours) ? u.neighbours : [];
          return y
            .slice(0, 5)
            .map((h) => ({
              steam: String(h?.steam || ""),
              identity: String(h?.id || h?.voice_id || h?.steam || ""),
              gain: Number(h?.gain || 0),
            }));
        },
        Gn = function (u) {
          wt = { ...wt, ...u };
          ho(true);
        },
        Xc = function () {
          const u = wt.lastRequestAt
            ? new Date(wt.lastRequestAt).toLocaleTimeString()
            : "never";
          const y = wt.appliedAt
            ? new Date(wt.appliedAt).toLocaleTimeString()
            : "never";
          const h = wt.preview.length
            ? wt.preview
                .map(
                  (b) =>
                    `${b.steam || "?"}/${b.identity || "?"}:${Number(b.gain || 0).toFixed(2)}`,
                )
                .join(",")
            : "none";
          return `Fallback /voice/proximity-self last ${u} status ${wt.status} null ${wt.returnedNull} found ${wt.found} count ${wt.neighbourCount} first ${h} applied ${y}${wt.error ? ` error ${wt.error}` : ""}`;
        },
        _s = function () {
          if (!aa) return;
          aa.classList.add("hidden");
          aa.textContent = "";
        },
        Zc = function (u) {
          if (!aa) return;
          if (!Rt()) {
            _s();
            return;
          }
          const y = Is();
          const h = u.map(
            (T) =>
              `Remote local ${T.local_steam || "?"} -> remote ${T.remote_steam || "?"} (${T.remote_livekit_identity}) desired ${T.desired} subscribed ${T.subscribed} attached ${T.audio_element_attached} track ${T.track} sid ${T.track_sid || "?"} media ${T.media_ready_state}/${T.media_enabled} el ${T.audio_element_exists} paused ${T.audio_element_paused} muted ${T.audio_element_muted} vol ${Number(T.audio_element_volume || 0).toFixed(2)} sink ${T.sink_id || "default"} ctx ${T.audio_context_state} bytes ${T.inbound_bytes_received} packets ${T.inbound_packets_received} lost ${T.inbound_packets_lost} bytes+ ${T.inbound_bytes_increasing} gain ${Number(T.gain || 0).toFixed(2)} pan ${Number(T.pan || 0).toFixed(2)}${T.proximity_issue ? ` issue ${T.proximity_issue}` : ""}${T.playback_error ? ` error ${T.playback_error}` : ""}`,
          );
          const b = [
            Xc(),
            `Local steam ${y.local_steam || "?"} mode ${y.mode} muted ${y.mic_muted} serverMuted ${y.server_muted} ptt ${y.ptt_active} shouldTx ${y.should_transmit} trackEnabled ${y.track_enabled} trackMuted ${y.track_muted} track ${y.track_ready} raw ${y.raw_ready} ctx ${y.audio_context} gain ${y.gain.toFixed(2)} gate ${y.gate.toFixed(2)}`,
            ...h,
          ];
          if (q) {
            for (const T of u) {
              const P = Li.get(
                go(T.remote_livekit_identity, { trackSid: T.track_sid }),
              );
              if (P?.quality && Date.now() - P.updatedAt < 5e3)
                b.push(T.remote_livekit_identity + " · " + P.quality);
            }
          }
          aa.classList.remove("hidden");
          aa.textContent = b.join(" || ");
        },
        ho = function (u = false) {
          if (!Rt()) {
            _s();
            return;
          }
          const y = Wc();
          const h = JSON.stringify(y);
          const b = Date.now();
          if (b - ls >= 5e3) {
            const T = {
              authorized: Ye.size > 0,
              subscribed: y.some((O) => O.desired && O.subscribed),
              incoming: y.some(
                (O) =>
                  O.desired &&
                  O.last_byte_increase_at > 0 &&
                  b - O.last_byte_increase_at <= 2500,
              ),
              outputReady: y.some((O) => {
                const ae = O.remote_livekit_identity;
                return (
                  O.desired &&
                  ga(ae, Le[ae] ?? 0) > 0 &&
                  !!window.BoschVoiceSpatial.playbackMode(F.get(ae), N.get(ae))
                );
              }),
            };
            const P = JSON.stringify(T);
            if (P !== ds) {
              clientLog("voice", "RECEIVE_PATH_STATE", {
                selectedServer: l,
                ...T,
              });
              ds = P;
              ls = b;
            }
          }
          Zc(y);
          if (!y.length) return;
          if (!u && h === cs && b - ss < Pc) return;
          cs = h;
          ss = b;
          console.info("[voice nearby diagnostics]", {
            fallback: wt,
            local: Is(),
            remote: y,
          });
        },
        ks = function () {
          return Ce && !V && !Z && ne.remaining() > 0;
        },
        Cs = function () {
          if (Qt?.state === "suspended") Qt.resume().catch(() => {});
          const u = R?.mediaStreamTrack?.enabled;
          Qn();
          return u !== R?.mediaStreamTrack?.enabled;
        },
        Is = function () {
          const u = R?.mediaStreamTrack || null;
          const y = Gt?.getAudioTracks?.()[0] || null;
          return {
            local_steam: String(_identity?.steam || ""),
            mode: z,
            mic_muted: U,
            server_muted: V,
            ptt_active: ee,
            should_transmit: ks(),
            track_enabled: u ? u.enabled !== false : false,
            track_muted: u ? u.muted === true : false,
            track_ready: u?.readyState || "none",
            raw_ready: y?.readyState || "none",
            audio_context: Qt?.state || (at ? "streaming" : "none"),
            gain: Number(ea?.gain?.value ?? (at && ks() ? bt : 0)),
            gate: Number(Qa?.gain?.value ?? 1),
          };
        },
        Jc = function (u) {
          if (
            !u.desired ||
            !u.subscribed ||
            !u.track ||
            Number(u.gain || 0) <= 0
          )
            return false;
          if (
            !u.audio_element_exists ||
            u.audio_element_paused ||
            u.audio_element_muted
          )
            return true;
          if (Number(u.audio_element_volume || 0) <= 0) return true;
          if (
            u.audio_context_state &&
            !["running", "direct"].includes(u.audio_context_state)
          )
            return true;
          if (u.playback_error) return true;
          const y = fo();
          if (!y || !po(u.remote_livekit_identity)?.setSinkId) return false;
          return (
            String(po(u.remote_livekit_identity)?.sinkId || "default") !== y
          );
        },
        Qc = function (u, y) {
          if (
            !u.desired ||
            !u.subscribed ||
            !u.audio_element_attached ||
            !u.track
          )
            return false;
          if (Number(u.gain || 0) <= 0) return false;
          if (Number(u.inbound_observed_ms || 0) < 2e3) return false;
          const h = 2500;
          if (q) {
            const b = _t.get(u.remote_livekit_identity);
            if (
              b?.row?.speaking !== true ||
              !Number.isFinite(b.speechStartedAt) ||
              performance.now() - b.speechStartedAt < h
            )
              return false;
          } else {
            const b = y?.lastSpokeAt?.getTime();
            if (
              y?.isSpeaking !== true ||
              !Number.isFinite(b) ||
              Date.now() - b < h
            )
              return false;
          }
          return u.inbound_bytes_increasing !== true;
        },
        Pr = function (u, y) {
          const h = u.identity;
          return E === tn && sr(h) && Va(h) === u && Ni(u).includes(y);
        },
        ml = function () {
          if (!E || !Ye.size || Rc) return;
          if (Date.now() - Bt < Bc) return;
          let u = false;
          let y = false;
          E.remoteParticipants.forEach((h) => {
            if (!Ye.has(h.identity)) return;
            let b = false;
            h.audioTrackPublications.forEach((T) => {
              if (T?.kind === r.Kind.Audio) b = true;
            });
            if (!b) return;
            u = true;
            if (qc(h.identity, h)) y = true;
          });
          if (!u || y) {
            nr = 0;
            return;
          }
          if (!nr) {
            nr = Date.now();
            si(true).catch(() => {});
            return;
          }
          if (Date.now() - nr < Mc) return;
          nr = Date.now();
          Mt = "remote audio stalled; repairing";
          pt({ state: "repairing audio" });
          si(true).catch((h) => {
            console.warn("remote audio repair failed:", h);
          });
        },
        al = function () {
          const u = new Set(N.keys());
          if (!E) return u;
          E.remoteParticipants.forEach((y) => {
            y.audioTrackPublications.forEach((h) => {
              if (h.track) u.add(y.identity);
            });
          });
          return u;
        },
        xs = function () {
          const u = Array.from(al()).sort();
          const y = Array.from(Ye).sort();
          const h = `${y.join(",")}|${u.join(",")}|${gn.size}`;
          return { subscribed: u, desired: y, key: h, pending: gn.size };
        },
        Ha = function (u = false) {
          if (!E) return;
          const y = xs();
          const h = Date.now();
          const b = u ? $c : Nc;
          const T = Math.max(Ac, b - (h - ro));
          const P = y.key;
          if (!u && P === rs) return;
          rs = P;
          clearTimeout(Ii);
          Ii = setTimeout(il, T);
        },
        il = function () {
          if (!E) return;
          if (xi) {
            Ti = true;
            return;
          }
          xi = true;
          Ti = false;
          const u = xs();
          const y = Date.now();
          if (u.key === os && y - ro < 3e4) {
            xi = false;
            return;
          }
          os = u.key;
          ro = y;
          voiceBgFetch("POST", "/voice/subscription-status", {
            desired: u.desired,
            subscribed: u.subscribed,
            pending_unsubscribe: u.pending,
            mode: Vn ? "server_managed" : "selective_proximity",
            role: _identity?.role || "player",
          }).finally(() => {
            xi = false;
            if (Ti) {
              Ti = false;
              Ha(true);
            }
          });
        },
        Ts = function (u, y, h) {
          if (!y) return;
          const b = u.identity;
          if (Vn) {
            if (h) {
              cr(u);
            } else {
              Ga(b);
            }
            return;
          }
          if (h) {
            cr(u);
            return;
          }
          if (!y.setSubscribed) {
            Ga(b);
            return;
          }
          if (gn.has(b)) return;
          const T = setTimeout(() => {
            gn.delete(b);
            if (Ye.has(b)) return;
            y.setSubscribed(false);
            Ga(b);
            Ha(true);
          }, Lc);
          gn.set(b, T);
        },
        rl = function (u) {
          Ye.clear();
          u.forEach((y) => {
            if (y) Ye.add(y);
          });
          if (!E) return;
          E.remoteParticipants.forEach((y) => {
            const h = Ye.has(y.identity);
            if (h) {
              cr(y);
              return;
            }
            y.audioTrackPublications.forEach((b) => {
              Ts(y, b, false);
            });
          });
          Ha();
        },
        Ls = function () {
          N.forEach((u, y) => {
            const h = F.get(y);
            const b = ga(y, Le[y] ?? 0);
            if (h) {
              h.inputGain.gain.setTargetAtTime(b, h.ctx.currentTime, 0.02);
              if (h.spatialStage) window.BoschVoiceSpatial.syncOutput(h, b);
              else u.volume = 1;
              return;
            }
            u.volume = b;
          });
        },
        ol = function () {
          if (q) {
            const h = performance.now();
            const b = [..._t.values()].some(
              (T) => T.row.continuing && h >= T.holdExpires,
            );
            if (b) {
              const T = [..._t.values()].filter(
                (P) => !P.row.continuing || h < P.holdExpires,
              );
              Rr({ neighbours: T.map((P) => P.row) }, new Map(_t));
            }
          }
          const u = q && an ? new Set() : null;
          const y = new Set([
            ...Object.keys(Le),
            ...Object.keys(It),
            ...Object.keys(Je),
            ...Object.keys(xt),
            ...N.keys(),
          ]);
          y.forEach((h) => {
            const b = It[h] ?? 0;
            const T = Le[h] ?? 0;
            const P = Math.abs(b - T) < 0.003 ? b : T + (b - T) * 0.28;
            if (P <= 0.001 && b <= 0) {
              delete Le[h];
            } else {
              Le[h] = P;
            }
            const O = N.get(h);
            const ae = F.get(h);
            const ve = ga(h, P);
            const De = xt[h] ?? 0;
            const Ht = Je[h] ?? 0;
            const K = Math.abs(De - Ht) < 0.003 ? De : Ht + (De - Ht) * 0.48;
            if (Math.abs(K) <= 0.001 && Math.abs(De) <= 0.001 && b <= 0) {
              delete Je[h];
            } else {
              Je[h] = K;
            }
            if (ae) {
              if (Math.abs(ve - (ae._lastGain ?? -1)) > 0.002) {
                ae.inputGain.gain.setTargetAtTime(
                  ve,
                  ae.ctx.currentTime,
                  0.025,
                );
                ae._lastGain = ve;
              }
              const be = ae.spatialStage && _t.get(h);
              const mt =
                be && performance.now() < be.bearingExpires
                  ? be.bearing
                  : void 0;
              if (
                Math.abs(K - (ae._lastPan ?? 99)) > 0.002 ||
                mt !== ae._lastBearing
              ) {
                if (ae.spatialStage) ae.spatialStage.update(K, mt);
                else
                  ae.panNode.pan.setTargetAtTime(
                    Math.max(-1, Math.min(1, K)),
                    ae.ctx.currentTime,
                    0.05,
                  );
                ae._lastBearing = mt;
                ae._lastPan = K;
              }
              if (ae.spatialStage) window.BoschVoiceSpatial.syncOutput(ae, ve);
              else if (O) O.volume = 1;
            } else if (O) {
              O.volume = ve;
            }
            if (
              u &&
              ve > 0.001 &&
              Ye.has(h) &&
              (_t.get(h)?.row?.speaking === true || ta.has(h))
            ) {
              const be = window.BoschVoiceSpatial.playbackMode(ae, O);
              if (be) u.add(be);
            }
          });
          if (u) {
            const h = document.getElementById("voice-status-detail");
            const b = window.BoschVoiceSpatial.playbackLabel(u);
            if (h && h.textContent !== b) h.textContent = b;
          }
        },
        As = function (u, y = "metadata") {
          if (Object.prototype.hasOwnProperty.call(u || {}, "muted")) {
            const h = u.muted === true;
            const b = Date.now();
            if (y !== "metadata") {
              us = b;
            } else if (h && !V && b - us < 1e4) {
              return;
            }
            if (h !== V) {
              V = h;
              X();
              dn();
            }
          }
          if (Object.prototype.hasOwnProperty.call(u || {}, "effect")) {
            ua = qr(u.effect) ? u.effect : "";
            bi(ua);
          }
        },
        sl = function (u) {
          const y = String(u?.room || "").trim();
          const h = String(E?.name || Kt || "").trim();
          if (!y || !h || y === h || Qe) return;
          if ($n || jt || ra) return;
          const b = Date.now() - Oi;
          const T = Math.max(0, oa - b);
          bn = y;
          Mt = `voice shard changing to ${y}`;
          pt({
            state:
              T > 0
                ? `switching shard in ${Math.ceil(T / 1e3)}s`
                : "switching shard",
          });
          $n = setTimeout(() => {
            $n = null;
            const P = E;
            if (!P || Qe) {
              bn = "";
              return;
            }
            Oi = Date.now();
            voiceReportClientEvent("shard_disconnect");
            clientLog("voice", "DISCONNECTED/RECONNECTING", {
              stage: "shard",
              category: "shard-disconnect",
              reason: "shard-assignment",
            });
            const O = logVoiceDisconnectOrigin("shard-direct-room-disconnect", {
              reason: "shard-assignment",
              source: "handleVoiceShardAssignment",
            });
            on = O;
            Wt = O;
            P.disconnect().catch(() =>
              ka("shard-disconnect-catch", "shard-recovery"),
            );
          }, T);
        },
        Rr = function (u, y = null) {
          hs = u?.found !== false;
          As(u, "proximity");
          sl(u);
          const h = Array.isArray(u?.neighbours)
            ? u.neighbours.slice(0, 256)
            : [];
          const b = new Map(_t);
          const T = performance.now();
          const P = h
            .map((K) => {
              if (K?.continuing !== true) return K;
              if (u.muted === true || u.found === false) return null;
              const be =
                !y && K.hold_until_ms !== void 0 ? Ee?.serverNow() : void 0;
              return window.BoschVoiceSpatial.holdRow(
                K,
                b.get(K.id),
                T,
                u.generated_at_ms,
                be,
                !!y,
              );
            })
            .filter(Boolean);
          const O = new Set();
          const ae = new Set(
            P.map((K) => String(K.steam || "")).filter(Boolean),
          );
          _t.clear();
          P.forEach((K) => {
            const be = String(K.id || K.voice_id || K.steam || "").trim();
            if (!be) return;
            const mt = Number(K.gain);
            const ke = Number(K.pan);
            const ot = b.get(be);
            const Ae = y?.get(be);
            const Ln =
              K.speaking === true
                ? (Ae?.lastSpeechAt ?? T)
                : K.continuing
                  ? ot?.lastSpeechAt
                  : void 0;
            O.add(be);
            _t.set(be, {
              row: K,
              lastSpeechAt: Ln,
              speechStartedAt:
                K.speaking === true ? (ot?.speechStartedAt ?? T) : void 0,
              holdExpires: K.continuing
                ? K.localHoldExpires || Math.min(Ln + 2500, T + 1600)
                : 0,
              steam: String(K.steam || ""),
              gain: Number.isFinite(mt) ? Math.max(0, Math.min(1, mt)) : 0,
              pan: Number.isFinite(ke) ? Math.max(-1, Math.min(1, ke)) : 0,
              bearing:
                K.speaking === true &&
                window.BoschVoiceSpatial.isBearing(K.azimuth_deg)
                  ? K.azimuth_deg
                  : void 0,
              bearingExpires: K.continuing
                ? 0
                : (Ae?.bearingExpires ?? T + 2e3),
            });
          });
          In.clear();
          O.forEach((K) => In.add(K));
          Array.from(ta).forEach((K) => {
            if (O.has(K)) return;
            lo(K);
            Fa.delete(K);
          });
          const ve = {};
          const De = new Set([
            ...Object.keys(Le),
            ...Object.keys(It),
            ...Object.keys(Je),
            ...Object.keys(xt),
            ...N.keys(),
          ]);
          De.forEach((K) => {
            if (!O.has(K)) {
              It[K] = 0;
              xt[K] = 0;
            }
          });
          P.forEach((K) => {
            const be = String(K.id || K.voice_id || K.steam || "");
            const mt = Number(K.gain);
            const ke = Number(K.pan);
            if (
              !be ||
              be.length > 128 ||
              !Number.isFinite(mt) ||
              !Number.isFinite(ke)
            )
              return;
            It[be] = Math.max(0, Math.min(1, mt));
            xt[be] = Math.max(-1, Math.min(1, ke));
            const ot = F.get(be);
            const Ae = _t.get(be);
            if (
              q &&
              K.speaking === true &&
              u.found !== false &&
              u.muted !== true
            ) {
              Le[be] = It[be];
              const ya = ga(be, It[be]);
              if (ot?.spatialStage && ya !== ot._lastGain) {
                ot.inputGain.gain.setTargetAtTime(ya, ot.ctx.currentTime, 0.02);
                ot._lastGain = ya;
              }
            }
            if (
              ot?.spatialStage &&
              Ae &&
              (K.continuing ||
                (Ae.bearing !== void 0 && T < Ae.bearingExpires)) &&
              Ae.bearing !== ot._lastBearing
            ) {
              ot.spatialStage.update(xt[be], Ae.bearing);
              ot._lastBearing = Ae.bearing;
            }
            const Ln = String(K.name || "")
              .replace(/\0/g, "")
              .slice(0, 64);
            Dc(be, Ln, K.steam);
            if (K.speaking === true) co(be);
            else if (K.continuing && ta.has(be)) lo(be);
            if (qr(K.effect)) ve[be] = K.effect;
          });
          J = ve;
          const Ht =
            !q ||
            u.muted === true ||
            u.found === false ||
            b.size !== O.size ||
            Ye.size !== O.size ||
            Array.from(O).some((K) => !Ye.has(K));
          if (Ht) rl(O);
          Tn();
          if (Ht)
            si().catch((K) => {
              console.warn("remote audio repair failed:", K);
            });
          or();
          Ai();
          if (Rt()) {
            const K = new Map(lt.map((ke) => [String(ke.steam || ""), ke]));
            const be = lt.length;
            lt = lt.filter(
              (ke) => !ke._proximityFallback || ae.has(String(ke.steam || "")),
            );
            let mt = be !== lt.length;
            P.forEach((ke) => {
              const ot = String(ke.steam || "");
              if (!ot) return;
              const Ae = K.get(ot);
              if (Ae) {
                const Ln = String(ke.id || ke.voice_id || Ae.voice_id || "");
                const ya = String(ke.name || Ae.name || ot);
                if (Ae.voice_id !== Ln || Ae.name !== ya) mt = true;
                Ae.voice_id = Ln;
                Ae.name = ya;
                return;
              }
              mt = true;
              lt.push({
                steam: ot,
                voice_id: String(ke.id || ke.voice_id || ""),
                name: String(ke.name || ot),
                muted: false,
                muted_self: false,
                _proximityFallback: true,
              });
            });
            if (mt) Ci();
          }
        },
        Ns = function (u, y = {}) {
          const h = Number(u?.sequence || u?.generated_at_ms || 0);
          if (Number.isFinite(h) && h > 0) {
            if (h <= Nr && !y.allowStale) return false;
            if (h > Nr) Nr = h;
          }
          Oa = Date.now();
          $r = false;
          return true;
        },
        $s = function () {
          if ($r) return;
          $r = true;
          Rr({ neighbours: [], muted: V });
        },
        Dr = function () {
          if (!E || !Oa) return;
          if (Date.now() - Oa <= 12e3) return;
          $s();
        },
        Or = function (u) {
          try {
            const y = JSON.parse(u || "{}");
            As(y);
          } catch (y) {}
        },
        ll = function (u, y) {
          if (y !== "voice.proximity" || !u || u.byteLength > 65536) return;
          try {
            const h = g.decode(u);
            const b = JSON.parse(h || "{}");
            if (
              b?.type !== "voice.proximity" ||
              !Array.isArray(b.neighbours) ||
              b.neighbours.length > 256
            )
              return;
            if (q && b.room !== m) return;
            if (!Ns(b)) return;
            as = performance.now();
            Cn = false;
            Rr(b);
          } catch (h) {}
        };
      if (!x()) throw new Error("Voice session changed");
      await voiceBgFetch("POST", "/voice/reconnect-reset");
      const le = encodeURIComponent(_appInfo.version || "0.0.0");
      let re, de;
      let he = "";
      try {
        cn("token-request");
        const u = m ? 3 : 2;
        re = await _a("voice token", () => {
          if (!x()) throw new Error("Voice session changed");
          de = performance.now();
          return voiceApi(
            "GET",
            `/voice/token?client_capability=${u}&app_version=${le}`,
          );
        });
      } catch (u) {
        voiceReportClientEvent("token_failure");
        clientLog("voice", "token failed", {
          stage: "token",
          category: "token-failure",
          selectedServer: dt(),
          retryable: !vt(u),
          desiredConnected: ht === true,
        });
        u.voiceStage = "token";
        u.voiceCategory = "token-failure";
        throw u;
      }
      const { token: gt, url: kt } = re;
      if (
        !x() ||
        (re.steam && d && re.steam !== d) ||
        (m && window.boschVoicePtt.isProximityRoom(re.room) && re.room !== m)
      ) {
        throw new Error("Voice session changed");
      }
      if (m && re.room === m && d && re.steam === d) {
        const u = window.boschVoicePtt.createTalkReporter(
          re,
          (y, h) => {
            if (_mfaPending && S()) {
              throw Object.assign(new Error("MFA required"), { status: 403 });
            }
            if (!x()) {
              throw Object.assign(new Error("Voice session changed"), {
                status: 410,
              });
            }
            return voiceApi("POST", "/voice/talk-state", y, h);
          },
          void 0,
          de,
          (y) => {
            if (Ee !== u || !S() || !ht || !E || E !== tn || E.name !== m)
              return;
            if (y.status === 401 || y.status === 403) {
              if (_mfaPending)
                he = "Complete two-factor sign-in to reconnect to voice.";
              else if (
                y.status === 401 ||
                y.message === "Invalid or revoked token"
              ) {
                he =
                  "Your voice sign-in has expired. Sign in again to reconnect.";
              } else {
                he = y.message || "Voice access denied.";
              }
              Gi("/voice/talk-state", y.status, "push-to-talk", y);
              ma("error", he);
              Lr({
                reason: "voice-access-denied",
                source: "push-to-talk",
                apiPath: "/voice/talk-state",
                httpStatus: y.status,
              }).catch(() => {
                if (E === tn) ma("error", he);
              });
              return;
            }
            if (_mfaPending) return;
            const h = performance.now();
            Xe = Xe.filter((T) => T.time > h - 6e4);
            const b = Xe.filter((T) => T.steam === d && T.origin === i);
            if (b.length >= 2) {
              ma(
                "error",
                "Voice keeps losing its session. Reconnect to voice.",
              );
              return;
            }
            Xe.push({ time: h, steam: d, origin: i });
            cn("talk-session-reconnect");
            tn.disconnect().catch(() => {
              if (E === tn && x()) ma("error", "Reconnect to restore voice.");
            });
          },
        );
        Ee = u;
        q = !!Ee && re.talk_hold_supported === true;
      }
      vn = Date.now();
      Kt = String(re.room || "");
      Sr = String(kt || "");
      const Vn = re.subscription_mode === "managed";
      const oi = Number(re.voice_bitrate_bps) || 0;
      $ = k.has(oi) ? oi : A;
      window.electronAPI?.setVoiceActive?.(true).catch(() => {});
      At = Bn();
      clientLog("voice", "ROOM_REPLACEMENT", {
        stage: "livekit",
        category: "room-replacement",
        ...zn({
          source: "connectVoiceInner",
          reason: E ? "replace-existing-room" : "create-new-room",
        }),
      });
      E = new n({
        adaptiveStream: false,
        dynacast: true,
        publishDefaults: { ...ce() },
      });
      const tn = E;
      const $i = E;
      const gs = new WeakSet();
      let ys = 0;
      let hs = true;
      const Tn = () => {
        if (!Ze || E !== $i) return;
        Ze.update(
          mo() ? $i : null,
          Gc,
          (u, y, h) => {
            const b = bs(u);
            return b?.track === y &&
              b.participant === h.participant &&
              b.publication === h.publication
              ? b.activity
              : null;
          },
          Vc,
        );
      };
      if (Ze) ye = Tn;
      async function za(u, y, h = 1) {
        if (!y) return false;
        let b = false;
        y.autoplay = true;
        if (y.muted) {
          y.muted = false;
          b = true;
        }
        if (Math.abs(Number(y.volume || 0) - h) > 0.001) {
          y.volume = h;
          b = true;
        }
        const T = fo();
        if (T && y.setSinkId && y.sinkId !== T) {
          try {
            await y.setSinkId(T);
            b = true;
          } catch (P) {
            if (h > 0)
              fa.set(u, `setSinkId: ${String(P?.message || P).slice(0, 120)}`);
          }
        }
        try {
          await y.play();
          if (h > 0) fa.delete(u);
        } catch (P) {
          if (h > 0)
            fa.set(u, `play: ${String(P?.message || P).slice(0, 120)}`);
        }
        return b;
      }
      async function Hc() {
        if (E) E.startAudio?.().catch(() => {});
        if (D) D.resume().catch(() => {});
        const u = [];
        N.forEach((y, h) => {
          const b = F.get(h);
          const T = ga(h, Le[h] ?? 0);
          if (b?.spatialStage) window.BoschVoiceSpatial.syncOutput(b, T);
          u.push(
            za(h, y, b ? (b.spatialStage ? y.volume : 1) : Math.min(1, T)),
          );
          if (b?.baseEl)
            u.push(za(h, b.baseEl, b.spatialStage ? b.baseEl.volume : 0));
        });
        await Promise.allSettled(u);
      }
      async function Uc(u) {
        const y = await u?.getRTCStatsReport?.();
        if (!y) return null;
        let h = null;
        y.forEach((b) => {
          if (b?.type !== "inbound-rtp") return;
          if (b.kind && b.kind !== "audio") return;
          if (b.mediaType && b.mediaType !== "audio") return;
          h = b;
        });
        if (!h || !Number.isFinite(h.bytesReceived)) return null;
        return {
          bytesReceived: Number(h.bytesReceived || 0),
          packetsReceived: Number(h.packetsReceived || 0),
          packetsLost: Number(h.packetsLost || 0),
          playout: q
            ? {
                streamId: h.id,
                jitterBufferDelay: h.jitterBufferDelay,
                jitterBufferEmittedCount: h.jitterBufferEmittedCount,
                concealedSamples: h.concealedSamples,
                removedSamplesForAcceleration: h.removedSamplesForAcceleration,
                totalSamplesReceived: h.totalSamplesReceived,
              }
            : null,
        };
      }
      async function el(u, y, h) {
        if (!h || oo.has(u)) return false;
        const b = () => Pr(y, h);
        if (!b()) return false;
        oo.add(u);
        fa.set(u, "receive repair: resubscribing");
        try {
          if (h.setSubscribed) {
            h.setSubscribed(false);
            await Es(250);
            if (!b()) return false;
            h.setSubscribed(true);
          }
          await Es(250);
          if (!b()) return false;
          if (h.track) Bi(h.track, y, { force: true });
          return true;
        } finally {
          oo.delete(u);
        }
      }
      async function tl(u, y, h) {
        E?.startAudio?.().catch(() => {});
        const b = F.get(u);
        const T = h?.track;
        const P = b?.ctx && b.ctx.state !== "running";
        if (P) {
          if (b.spatialStage) {
            window.BoschVoiceSpatial.syncOutput(b, ga(u, Le[u] ?? 0));
            b.ctx.resume().catch(() => {});
            Ss(u).forEach((O) => za(u, O, O.volume).catch(() => {}));
            return false;
          }
          await b?.ctx?.resume?.().catch((O) => {
            fa.set(u, `ctx resume: ${String(O?.message || O).slice(0, 120)}`);
          });
          if (!Pr(y, h) || h.track !== T) return false;
        }
        Ss(u).forEach((O) => {
          const ae = O === b?.baseEl ? 0 : 1;
          za(u, O, ae).catch(() => {});
        });
        if (b?.ctx && b.ctx.state !== "running" && h?.track) {
          Bi(h.track, y, { force: true, direct: true });
          return true;
        }
        if (h?.track) {
          Bi(h.track, y, { force: true });
          return true;
        }
        return false;
      }
      async function nl(u, y) {
        const h = String(u?.identity || "");
        if (!h || !y || y.kind !== r.Kind.Audio || !Pr(u, y)) return false;
        let b = false;
        ws(y);
        if (y.track && !Mr(h, y.track)) {
          if (Bi(y.track, u)) b = true;
        }
        const T = y.track;
        const P = await Uc(T).catch(() => null);
        if (!Pr(u, y) || y.track !== T) return b;
        if (P) jc(h, y, P);
        const O = yo(h, u, y);
        if (P && Qc(O, u)) {
          return await el(h, u, y);
        }
        if (Jc(O)) {
          return (await tl(h, u, y)) || b;
        }
        return b;
      }
      async function si(u = false) {
        if (E !== tn || so) return;
        so = true;
        try {
          E.startAudio?.().catch(() => {});
          if (D) D.resume().catch(() => {});
          let y = Cs();
          Array.from(In).forEach((h) => Ye.add(h));
          for (const h of Array.from(Ye)) {
            if (E !== tn) return;
            if (!Ye.has(h)) continue;
            const b = Va(h);
            if (!b) continue;
            if (cr(b)) y = true;
            for (const T of Ni(b)) {
              if (await nl(b, T)) y = true;
            }
          }
          if (E !== tn) return;
          Array.from(N.keys()).forEach((h) => {
            if (Ye.has(h) && Va(h)) return;
            Ga(h);
            Li.forEach((b, T) => {
              if (T.startsWith(`${h}:`)) Li.delete(T);
            });
            y = true;
          });
          ho(u || y);
          if (y || u) {
            Ls();
            Ha(true);
          }
        } finally {
          so = false;
        }
      }
      _voiceReapplyRemotePlayback = () => {
        Hc()
          .then(() => si(true))
          .catch((u) => {
            console.warn("remote playback reapply failed:", u);
          });
      };
      async function cl() {
        const u = voiceApiBase();
        const y = Date.now();
        Gn({
          lastRequestAt: y,
          status: "pending",
          returnedNull: false,
          error: "",
        });
        if (!u || !_token || _mfaPending) {
          Gn({
            status: "blocked",
            returnedNull: true,
            error: "Session not ready",
          });
          return null;
        }
        const h = new AbortController();
        const b = setTimeout(() => h.abort(), BG_FETCH_TIMEOUT_MS);
        try {
          const T = await fetch(`${u}/api/voice/proximity-self`, {
            method: "GET",
            signal: h.signal,
            headers: {
              Authorization: `Bearer ${_token}`,
              "Content-Type": "application/json",
            },
          });
          if (await handleVoiceMfaResponse(T)) {
            Gn({ status: T.status, returnedNull: true, error: "MFA required" });
            return null;
          }
          const P = await T.text();
          let O = null;
          try {
            O = P ? JSON.parse(P) : null;
          } catch (ve) {
            Gn({
              status: T.status,
              returnedNull: true,
              error: `JSON: ${String(ve?.message || ve).slice(0, 140)}`,
            });
            return null;
          }
          if (!T.ok) {
            const ve = O?.detail;
            Gn({
              status: T.status,
              returnedNull: true,
              error:
                typeof ve === "string"
                  ? ve
                  : ve?.message || P.slice(0, 160) || `HTTP ${T.status}`,
            });
            return null;
          }
          const ae = Array.isArray(O?.neighbours) ? O.neighbours : [];
          Gn({
            status: T.status,
            returnedNull: O == null,
            found: String(O?.found ?? ""),
            neighbourCount: ae.length,
            preview: Yc(O),
            error: "",
          });
          return O;
        } catch (T) {
          Gn({
            status: "fetch-error",
            returnedNull: true,
            error: String(T?.message || T).slice(0, 160),
          });
          return null;
        } finally {
          clearTimeout(b);
        }
      }
      async function Bs() {
        if (!E || et) return;
        const u = E;
        const y = Ee;
        const h = q;
        et = true;
        try {
          const b = await cl();
          if (!E || u !== E || !x()) return;
          if (!b) {
            Dr();
            return;
          }
          if (h && (b.steam !== d || b.room !== m) && b.found !== false) {
            $s();
            return;
          }
          if (h && y && y === Ee) {
            y.observeAuthenticatedTime(b);
          }
          const T = h
            ? window.BoschVoiceSpatial.fallbackFrame(b, Nr, _t)
            : { data: b, fresh: true };
          if (!T) {
            Dr();
            return;
          }
          if (T.fresh && !Ns(T.data, { allowStale: !h })) return;
          Cn = true;
          const P =
            T.data.found === false
              ? { ...T.data, neighbours: [], muted: V }
              : T.data;
          Rr(P, T.fresh ? null : new Map(_t));
          Gn({ appliedAt: Date.now() });
        } catch (b) {
          Gn({
            status: "apply-error",
            returnedNull: false,
            error: String(b?.message || b).slice(0, 160),
          });
          Dr();
        } finally {
          et = false;
        }
      }
      _voicePollProximityNow = () => {
        Bs().catch((u) => {
          Gn({
            status: "refresh-error",
            returnedNull: true,
            error: String(u?.message || u).slice(0, 160),
          });
        });
      };
      E.on(a.TrackPublished, (u, y) => {
        if (u.kind !== r.Kind.Audio) return;
        const h = sr(y.identity);
        if (Vn) {
          if (h || In.has(y.identity)) cr(y);
          return;
        }
        Ts(y, u, h);
      });
      E.on(a.TrackSubscribed, (u, y, h) => {
        const b = String(h?.identity || "");
        if (!sr(b)) {
          if (!Vn && y?.setSubscribed) y.setSubscribed(false);
          return;
        }
        Ye.add(b);
        Bi(u, h);
        Tn();
        Ha(true);
        ho(true);
      });
      E.on(a.TrackUnsubscribed, (u, y, h) => {
        if (E !== tn || u?.kind !== r.Kind.Audio) return;
        const b = h.identity;
        const T =
          F.get(b)?.sourceTrackId || N.get(b)?.dataset?.voiceSourceTrackId;
        if (T && u.mediaStreamTrack?.id && T !== u.mediaStreamTrack.id) return;
        Ga(b);
        Tn();
        if (sr(h.identity)) {
          si(true).catch((P) => {
            console.warn("remote audio repair failed:", P);
          });
        }
        Ha(true);
      });
      E.on(a.ParticipantDisconnected, (u) => {
        if (E === $i) Ze?.forget(u.identity);
        const y = gn.get(u.identity);
        if (y) clearTimeout(y);
        gn.delete(u.identity);
        Ye.delete(u.identity);
        In.delete(u.identity);
        Fa.delete(u.identity);
        lo(u.identity);
        Ga(u.identity);
        Ai();
        Ha(true);
      });
      E.on(a.AudioPlaybackStatusChanged, () => {
        if (!E.canPlaybackAudio) E.startAudio().catch(() => {});
      });
      if (Ze) {
        E.on(a.TrackUnmuted, Tn);
        E.on(a.TrackMuted, Tn);
        E.on(a.TrackUnpublished, Tn);
      }
      E.on(a.ParticipantMetadataChanged, (u, y) => {
        if (y !== E?.localParticipant) return;
        Or(u);
      });
      E.on(a.DataReceived, (u, y, h, b) => {
        if (y || E !== tn || !x()) return;
        ll(u, b);
      });
      Or(E?.localParticipant?.metadata);
      Ls();
      j = setInterval(ol, 33);
      se = setInterval(() => {
        if (E?.localParticipant) Or(E.localParticipant.metadata);
      }, 1500);
      te = setInterval(
        () => {
          if (q) {
            const u = performance.now();
            const y = window.BoschVoiceSpatial.fallbackInterval(_t, u, as);
            if (u - is < y - 5) return;
            is = u;
          }
          Bs().catch((u) => {
            Gn({
              status: "poll-error",
              returnedNull: true,
              error: String(u?.message || u).slice(0, 160),
            });
          });
        },
        q ? 250 : 750,
      );
      pe = setInterval(() => {
        Dr();
        si().catch((u) => {
          console.warn("remote audio repair failed:", u);
        });
      }, 1e3);
      ri = setInterval(() => {
        Oc();
        Tn();
      }, 250);
      setTimeout(() => _voicePollProximityNow?.(), 750);
      si(true).catch((u) => {
        console.warn("remote audio repair failed:", u);
      });
      E.on(a.ActiveSpeakersChanged, (u) => {
        const y = new Set();
        u.forEach((h) => {
          if (h.isLocal || !h.identity) return;
          y.add(h.identity);
          co(h.identity);
        });
        Array.from(ta).forEach((h) => {
          if (y.has(h) || en.has(h)) return;
          ps(h);
        });
        Tn();
        Ai();
      });
      if (a.SignalReconnecting) {
        E.on(a.SignalReconnecting, () => {
          eo("signal", "SignalReconnecting");
        });
      }
      if (a.Reconnecting) {
        E.on(a.Reconnecting, () => {
          voiceReportClientEvent("livekit_reconnecting");
          eo("reconnecting", "Reconnecting");
        });
      }
      if (a.Reconnected) {
        E.on(a.Reconnected, () => {
          voiceReportClientEvent("livekit_reconnected");
          Jo("livekit-reconnected");
        });
      }
      if (a.ConnectionStateChanged) {
        E.on(a.ConnectionStateChanged, (u) => {
          if (u !== "connected") ys = Date.now();
          Tn();
          clientLog("voice", "connection state", {
            stage: "livekit",
            category: "connection-state",
            connectionState: String(u || ""),
            online: navigator.onLine === true,
          });
        });
      }
      if (a.LocalTrackUnpublished) {
        E.on(a.LocalTrackUnpublished, (u) => {
          if (!u || u.source !== r.Source.Microphone) return;
          clientLog("voice", "microphone unpublished", {
            stage: "microphone",
            category: "unpublished",
            duringInterruption: On > 0,
          });
        });
      }
      if (a.LocalTrackPublished) {
        E.on(a.LocalTrackPublished, (u) => {
          if (!u || u.source !== r.Source.Microphone) return;
          if (On) ji = true;
          clientLog("voice", "microphone published", {
            stage: "microphone",
            category: "published",
            duringInterruption: On > 0,
          });
        });
      }
      E.on(a.Disconnected, (u) => {
        if (ye === Tn) {
          ye = null;
          Ze.stop();
        }
        ut();
        voiceReportClientEvent("livekit_disconnected");
        Qr("room-disconnected");
        const y = cc(u);
        clientLog("voice", "LIVEKIT_DISCONNECTED_REASON", {
          stage: "livekit",
          category: "disconnect-reason",
          reasonName: y,
          reasonRaw: u == null ? null : String(u),
          ...ze({ reason: y }),
        });
        eo(lc(y), y);
        const h = ht && !Qe && wa();
        Array.from(N.keys()).forEach((b) => Ga(b));
        N.clear();
        F.clear();
        V = false;
        if (D) {
          _audioContexts.delete(D);
          D.close().catch(() => {});
          D = null;
        }
        _voiceReapplyRemotePlayback = null;
        _voicePollProximityNow = null;
        if (se) clearInterval(se);
        if (Q) clearInterval(Q);
        if (te) clearInterval(te);
        te = null;
        if (pe) clearInterval(pe);
        pe = null;
        if (ri) clearInterval(ri);
        ri = null;
        if (tr) clearInterval(tr);
        clearTimeout(Ii);
        Ii = null;
        xi = false;
        Ti = false;
        gn.forEach((b) => clearTimeout(b));
        gn.clear();
        Ye.clear();
        fs();
        if (j) clearInterval(j);
        j = null;
        la();
        window.electronAPI?.setVoiceActive?.(false).catch(() => {});
        ma(he ? "error" : "", he || "Disconnected");
        dr.style.display = "none";
        Ut.style.display = "inline-block";
        lr.style.display = "none";
        E = null;
        R = null;
        xr();
        clearInterval(An);
        Ut.disabled = false;
        if (h) {
          ka("room-disconnected", "RoomEvent.Disconnected", {
            disconnectReason: y,
          });
          Si(_e.value);
          return;
        }
        ja().finally(() => {
          const b = String(_identity?.steam || "");
          lt = lt.filter((T) => String(T.steam || "") !== b);
          Ci();
          setTimeout(ni, 1e3);
        });
        Si(_e.value);
      });
      try {
        Yo();
        clientLog("voice", "livekit connect", { stage: "livekit" });
        await E.connect(kt, gt, { autoSubscribe: false });
        sc();
      } catch (u) {
        clientLog("voice", "livekit connect failed", {
          stage: "livekit",
          category: "livekit-connection-failure",
          reason: String(
            (u && (u.reasonName || u.name)) || "connection-error",
          ).slice(0, 64),
        });
        u.voiceStage = "livekit";
        u.voiceCategory = "livekit-connection-failure";
        throw u;
      }
      if (!E) return;
      X();
      try {
        await E.startAudio();
      } catch (u) {}
      if (!E) return;
      Or(E.localParticipant?.metadata);
      tr = setInterval(() => Ha(), 3e4 + Math.random() * 15e3);
      yr();
      try {
        R = await To();
        Zi(R, "processed-mic-created");
        Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", R, {
          event: "processed-mic-created",
          constructorUserProvidedArgument: true,
        });
      } catch (u) {
        if (u && u.code === "ns-unavailable" && Pe) {
          Pe.checked = false;
          it();
          try {
            R = await To();
            Zi(R, "processed-mic-created-retry");
            Dt("LIVEKIT_LOCAL_TRACK_LIFECYCLE", R, {
              event: "processed-mic-created-retry",
              constructorUserProvidedArgument: true,
            });
          } catch (y) {
            voiceReportClientEvent("mic_capture_failure");
            clientLog("voice", "microphone failed", {
              stage: "microphone",
              category: y?.voiceCategory || "microphone-capture-failure",
            });
            throw y;
          }
        } else {
          voiceReportClientEvent("mic_capture_failure");
          clientLog("voice", "microphone failed", {
            stage: "microphone",
            category: u?.voiceCategory || "microphone-capture-failure",
          });
          throw u;
        }
      }
      if (!E) return;
      try {
        Qn();
        await E.localParticipant.publishTrack(R, {
          source: r.Source.Microphone,
          ...ce(),
        });
        voiceReportClientEvent("mic_publish_success");
      } catch (u) {
        voiceReportClientEvent("mic_publish_failure");
        clientLog("voice", "publish failed", {
          stage: "publish",
          category: "publish-failure",
        });
        u.voiceStage = "publish";
        u.voiceCategory = "publish-failure";
        throw u;
      }
      Ce = !Qe && E?.state === "connected";
      X();
      Cs();
      await Ur(Gt);
      if (!at) Eo();
      fr();
      setTimeout(() => fr(), 250);
      setTimeout(() => fr(), 1e3);
      Di = true;
      ba = 0;
      Mt = "";
      Bt = Date.now();
      Kt = E.name || Kt || "isle_proximity";
      if (bn && bn === Kt) bn = "";
      ma("connected", "Connected: " + (E.name || "isle_proximity"));
      pt({ state: "connected" });
      voiceReportClientEvent("connect_success");
      if (On) Jo("new-session");
      const Fr = ei();
      cn("connected", { roomBound: !!Kt });
      clientLog("voice", "VOICE CONNECTED", {
        stage: "connected",
        category: "connected",
        cid: At || Bn(),
        selectedServer: dt(),
        connectionState: E && E.state ? String(E.state) : "",
        online: navigator.onLine === true,
        micReadyState: Fr.micReadyState,
        micEnded: Fr.micEnded,
        published: Fr.published,
        audioContextState: Fr.audioContextState,
      });
      dr.style.display = "flex";
      Ut.disabled = false;
      Ut.style.display = "none";
      An = setInterval(ni, 3e4);
      ni();
    } catch (le) {
      voiceReportClientEvent("connect_failure");
      const re = ht && !Qe && wa() && !vt(le);
      clientLog("voice", "connect failed", {
        stage: le?.voiceStage || "connect",
        category: le?.voiceCategory || "connect-failure",
        selectedServer: dt(),
        retryable: re,
      });
      if (le?.status === 426) checkForUpdates({ prompt: true });
      const de = E;
      if (R) {
        Mn("connectVoiceInner", "connect-failure-local-track-stop");
        R.stop();
      }
      R = null;
      if (de) {
        try {
          voiceReportClientEvent("app_disconnect");
          const he = logVoiceDisconnectOrigin(
            "connect-failure-direct-room-disconnect",
            {
              reason: "connect-failure-room-disconnect",
              source: "connectVoiceInner",
            },
          );
          on = he;
          Wt = he;
          Sa("connectVoiceInner", "connect-failure-room-disconnect", {
            targetRoomState: String(de.state || ""),
            disconnectOperationId: he,
            operationId: he,
          });
          await de.disconnect();
        } catch (he) {}
      }
      _voiceReapplyRemotePlayback = null;
      _voicePollProximityNow = null;
      if (!re) await ja();
      window.electronAPI?.setVoiceActive?.(false).catch(() => {});
      xr();
      ut();
      Ce = false;
      X();
      ko("connectVoiceInner", "connect-failure-cleanup");
      la();
      if (se) clearInterval(se);
      if (Q) clearInterval(Q);
      if (j) clearInterval(j);
      if (te) clearInterval(te);
      te = null;
      if (pe) clearInterval(pe);
      pe = null;
      if (ri) clearInterval(ri);
      ri = null;
      if (tr) clearInterval(tr);
      clearTimeout(Ii);
      Ii = null;
      xi = false;
      Ti = false;
      gn.forEach((he) => clearTimeout(he));
      gn.clear();
      ma(
        "error",
        le?.status === 426
          ? "Update required before connecting to voice"
          : "Failed: " + le.message,
      );
      Mt = String(le?.message || le).slice(0, 180);
      pt({ state: re ? "recovering" : "failed" });
      fs();
      E = null;
      Ut.disabled = false;
      if (re)
        ka("connect-failure", "connect-failure-recovery", {
          stage: le?.voiceStage || "connect",
        });
    }
  }
  async function Lr(i = {}) {
    const o =
      i.disconnectOperationId ||
      logVoiceDisconnectOrigin("disconnect-wrapper-direct", {
        ...i,
        reason: i.reason || "application-disconnect",
        source: i.source || "disconnectVoice",
      });
    i.disconnectOperationId = o;
    logVoiceDisconnectOrigin("disconnect-wrapper", {
      ...i,
      disconnectOperationId: o,
      source: i.source || "disconnectVoice",
    });
    if (ra) return ra;
    ra = uc(i).finally(() => {
      ra = null;
      pt();
    });
    return ra;
  }
  async function uc(i = {}) {
    ye = null;
    Ze?.stop();
    ut();
    Ce = false;
    X();
    const o = i && i.preserveIntent === true;
    const l = i?.reason || "application-disconnect";
    const d = i?.source || "disconnectVoiceInner";
    const m =
      i.disconnectOperationId ||
      logVoiceDisconnectOrigin("disconnect-inner-direct", {
        ...i,
        reason: l,
        source: d,
      });
    i.disconnectOperationId = m;
    on = m;
    Wt = m;
    logVoiceDisconnectOrigin("disconnect-inner", {
      ...i,
      disconnectOperationId: m,
      reason: l,
      source: d,
    });
    if (!o) ui(false, l, d, { disconnectOperationId: m, operationId: m });
    Qe = true;
    clientLog("voice", "DISCONNECTED/RECONNECTING", {
      stage: "disconnect",
      category: o ? "session-transition" : "application-disconnect",
      reason: o
        ? String(l || "session-transition").slice(0, 64)
        : String(l || "application-disconnect").slice(0, 64),
      source: String(d || "").slice(0, 96),
      operationId: m,
      disconnectOperationId: m,
      apiPath: String(i?.apiPath || "").slice(0, 160),
      httpStatus: i?.httpStatus || null,
      selectedServer: dt(),
      desiredConnected: ht === true,
    });
    Di = false;
    En();
    zi();
    const S = jt;
    if (S) await S.catch(() => {});
    const x = E;
    Ue();
    la();
    if (R) {
      Mn(d, l, { operationId: m, disconnectOperationId: m });
      R.stop();
    }
    if (x) {
      voiceReportClientEvent("app_disconnect");
      Sa(d, l, {
        operationId: m,
        disconnectOperationId: m,
        targetRoomState: String(x.state || ""),
        apiPath: String(i?.apiPath || "").slice(0, 160),
        httpStatus: i?.httpStatus || null,
      });
      await x.disconnect();
    }
    _voicePollProximityNow = null;
    _voiceReapplyRemotePlayback = null;
    await ja();
    window.electronAPI?.setVoiceActive?.(false).catch(() => {});
    xr();
    ko("disconnectVoiceInner", i?.reason || "application-disconnect");
    const N = String(_identity?.steam || "");
    lt = lt.filter((F) => String(F.steam || "") !== N);
    Ci();
    Kt = "";
    Sr = "";
    vn = 0;
    Bt = 0;
    Mt = "";
    Ut.disabled = false;
    setTimeout(ni, 1e3);
  }
  _voiceDisconnectFn = Lr;
  _voiceShouldReconnectOnSessionChange = () =>
    ht === true || !!E || !!jt || !!Lt;
  _voiceReconnectAfterSessionChange = (i = "session-change") => {
    if (!ht) return false;
    Qe = false;
    En();
    cn("session-rebind", { reason: String(i || "").slice(0, 64) });
    const o = logVoiceConnectOrigin("session-rebind", {
      reason: String(i || "session-change").slice(0, 120),
      source: "_voiceReconnectAfterSessionChange",
    });
    Tr({
      connectOperationId: o,
      source: "session-rebind",
      origin: "_voiceReconnectAfterSessionChange",
    }).catch((l) => {
      Mt = String(l?.message || l).slice(0, 180);
      if (!vt(l))
        ka(
          "session-rebind-connect-failure",
          "_voiceReconnectAfterSessionChange",
          { connectOperationId: o },
        );
    });
    return true;
  };
  function Qo(i) {
    if (!li) return;
    const o = (i && i.proximity) || {};
    if (Number(o.join_radius) > 0 && Number(o.stale_seconds) > 0) {
      ia = {
        server: _serverUrl,
        radius: Number(o.join_radius),
        maxAge: Number(o.stale_seconds),
      };
    }
    const l = (i && i.positions) || {};
    const d = (i && i.subscriptions) || {};
    const m = l.last_load_at
      ? Math.max(0, Date.now() / 1e3 - Number(l.last_load_at))
      : null;
    const S =
      m == null
        ? "no position load yet"
        : `${m.toFixed(1)}s since position load`;
    const x =
      o.room_counts && typeof o.room_counts === "object" ? o.room_counts : {};
    const N = Object.values(x).map((D) => Number(D) || 0);
    const F = o.sharding_enabled
      ? `${Object.keys(x).length || 0} shards, max ${Math.max(0, ...N)}`
      : "single room";
    li.textContent = [
      `Selective proximity`,
      `${o.active_players || 0}/${o.tracked_players || 0} live`,
      F,
      `${o.audible_pairs || 0} audible links`,
      `${d.reporting_clients || 0} reporting`,
      `${d.avg_subscribed || 0} avg subs`,
      `${d.max_subscribed || 0} max subs`,
      `${d.observer_clients || 0} observers`,
      `${o.avg_candidates || 0} avg candidates`,
      `${o.last_tick_ms || 0}ms tick`,
      `${l.last_load_ms || 0}ms ingest`,
      S,
    ].join(" | ");
  }
  function mc(i) {
    const o = i?.livekit || {};
    const l = i?.room || {};
    const d = i?.broker || {};
    const m = i?.proximity || {};
    const S = i?.positions || {};
    let x =
      o.api_reachable === false
        ? `down${o.last_error ? ` (${String(o.last_error).slice(0, 80)})` : ""}`
        : o.api_reachable
          ? `ok ${Number(o.request_ms || 0).toFixed(1)}ms`
          : "cached";
    if (!i?.livekit && m.livekit_clients != null) {
      x = "proximity feed";
    }
    const N =
      d.age_seconds == null
        ? "unknown"
        : `${Number(d.age_seconds).toFixed(1)}s`;
    const F = S.last_load_at
      ? `${Math.max(0, Date.now() / 1e3 - Number(S.last_load_at)).toFixed(1)}s`
      : "unknown";
    Mt = "";
    pt({
      livekit: `${x}, broker ${d.healthy ? "ok" : "degraded"} age ${N}, positions ${F}`,
      participants:
        o.participant_count ?? l.participant_count ?? m.livekit_clients,
      room: l.name,
    });
  }
  _voiceParticipantsPushHandler = (i) => {
    lt = Array.isArray(i) ? i : [];
    if (Rt()) Ci();
  };
  _voiceProximityStatusPushHandler = (i) => {
    if (Rt()) Qo(i);
  };
  _voiceBitrateUpdateHandler = (i) => {
    if (!k.has(i)) return;
    $ = i;
    qe(i);
    wo();
  };
  async function ul() {
    if (!canUseProtectedApi() || !Rt() || !li) return;
    if (_inflightRefreshes.has("voice-proximity-status")) return;
    _inflightRefreshes.set("voice-proximity-status", Date.now());
    const i = pageRefreshBegin("voice-proximity", "poll");
    try {
      Qo(await ln("GET", "/voice/proximity/status", void 0, "voice-proximity"));
      i();
    } catch (o) {
      li.textContent = `Proximity status unavailable: ${o.message}`;
      i({ error: true });
    } finally {
      _inflightRefreshes.delete("voice-proximity-status");
    }
  }
  function pc(i) {
    clientLog("voice", "VOICE_HEALTH_REQUEST_FAILED", {
      stage: "voice-health",
      category: "request-failed",
      timestamp: new Date().toISOString(),
      status: i?.status ?? null,
      requestDurationMs: i?.durationMs ?? null,
      errorType: String(i?.errorName || i?.name || "Error").slice(0, 80),
      errorCode: String(i?.errorCode || i?.code || "").slice(0, 80),
      timeout: i?.timeout === true || i?.name === "AbortError",
      path: String(i?.apiPath || "/voice/proximity/status").slice(0, 120),
      message: String(i?.message || i || "").slice(0, 180),
      selectedServer: dt(),
      online: navigator.onLine === true,
      cid: At || "",
    });
  }
  async function to() {
    if (!canUseProtectedApi() || !Rt() || !Oe) return;
    if (_inflightRefreshes.has("voice-health-status")) return;
    _inflightRefreshes.set("voice-health-status", Date.now());
    const i = pageRefreshBegin("voice-health", "poll");
    try {
      mc(await ln("GET", "/voice/proximity/status", void 0, "voice-health"));
      i();
    } catch (o) {
      pc(o);
      Mt = `health: ${String(o?.message || o).slice(0, 160)}`;
      pt({ livekit: "health unavailable" });
      i({ error: true });
    } finally {
      _inflightRefreshes.delete("voice-health-status");
    }
  }
  async function ni() {
    if (!canUseProtectedApi() || !Rt()) return;
    if (_inflightRefreshes.has("voice-participants")) return;
    _inflightRefreshes.set("voice-participants", Date.now());
    const i = pageRefreshBegin("voice-participants", "poll");
    try {
      const o = await ln(
        "GET",
        "/voice/participants",
        void 0,
        "voice-participants",
      );
      lt = Array.isArray(o) ? o : [];
      Ci();
      i({ rows: lt.length });
    } catch (o) {
      console.warn("refreshVoiceParticipants:", o);
      i({ error: true });
    } finally {
      _inflightRefreshes.delete("voice-participants");
    }
  }
  function Ci() {
    ha.innerHTML = "";
    const i = (ur?.value || "").trim().toLowerCase();
    if (!lt.length) {
      ha.innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:#666">No players in voice</td></tr>';
      return;
    }
    const o = i
      ? lt.filter((l) => {
          const d = String(l.name || "").toLowerCase();
          const m = String(l.steam || "").toLowerCase();
          return d.includes(i) || m.includes(i);
        })
      : lt;
    if (!o.length) {
      ha.innerHTML =
        '<tr><td colspan="5" style="text-align:center;color:#666">No matching voice players</td></tr>';
      return;
    }
    o.forEach((l) => {
      const d = $o(String(l.steam || ""));
      const m = l.muted_admin;
      const S = l.muted_self;
      const x = m || S;
      const N = document.createElement("tr");
      N.className = "voice-participant-row";
      N.dataset.steam = String(l.steam || "");
      const F = x
        ? '<span class="voice-muted-badge">Mic Off</span>'
        : '<span class="voice-active-badge">Active</span>';
      N.innerHTML = `
        <td>${er(l.name)}</td>
        <td style="font-family:monospace;font-size:12px">${er(l.steam)}</td>
        <td><div class="voice-gain-wrap"><div class="voice-gain-bar"><div class="voice-gain-fill" style="width:${d ?? 0}%"></div></div><span class="voice-gain-pct">${d == null ? "—" : d + "%"}</span></div></td>
        <td>${F}</td>
        <td><button class="btn-sm ${m ? "" : "btn-danger"} voice-mute-btn"
          data-steam="${er(l.steam)}" data-muted="${!m}">
          ${m ? "Unmute" : "Mute"}</button></td>`;
      ha.appendChild(N);
    });
  }
  async function fc(i, o) {
    try {
      await api("POST", "/voice/mute", { steam: i, muted: o });
      ni();
    } catch (l) {
      toast("Mute failed: " + l.message, "error");
    }
  }
  function Ar() {
    return Ne?.points || [];
  }
  function ai(i, o = "") {
    if (!ca) return;
    ca.textContent = i;
    ca.className = `voice-zone-status ${o}`.trim();
  }
  function ii() {
    ct = null;
    Ne = {
      name: "",
      effect: "cave_reverb",
      min_z: -1e6,
      max_z: 1e6,
      points: [],
    };
    Un.value = "";
    Rn.value = "cave_reverb";
    jn.value = "";
    ft.value = "";
    Da();
  }
  function es(i) {
    ct = i.id;
    Ne = JSON.parse(JSON.stringify(i));
    Un.value = i.name || "";
    Rn.value = i.effect || "cave_reverb";
    jn.value = Number.isFinite(Number(i.min_z)) ? String(i.min_z) : "";
    ft.value = Number.isFinite(Number(i.max_z)) ? String(i.max_z) : "";
    Da();
  }
  function gc() {
    const i = [
      ...yt.flatMap((x) => x.points || []),
      ...Ar(),
      ...Object.values(Tt).map((x) => ({ x: x.x, y: x.y })),
    ].filter(
      (x) => Number.isFinite(Number(x.x)) && Number.isFinite(Number(x.y)),
    );
    if (!i.length) return { minX: -1e3, maxX: 1e3, minY: -1e3, maxY: 1e3 };
    let o = Infinity,
      l = -Infinity,
      d = Infinity,
      m = -Infinity;
    for (const x of i) {
      const N = Number(x.x),
        F = Number(x.y);
      o = Math.min(o, N);
      l = Math.max(l, N);
      d = Math.min(d, F);
      m = Math.max(m, F);
    }
    const S = Math.max((l - o) * 0.15, (m - d) * 0.15, 1e3);
    return { minX: o - S, maxX: l + S, minY: d - S, maxY: m + S };
  }
  function no() {
    if (!Fe) return;
    const i = Fe.getBoundingClientRect();
    const o = Math.max(1, i.width);
    const l = Math.max(1, i.height);
    const d = gc();
    const m = Math.max(1, d.maxX - d.minX);
    const S = Math.max(1, d.maxY - d.minY);
    const x = Math.min(o / m, l / S);
    me.scale = Math.max(1e-5, x);
    me.offsetX = (o - (d.minX + d.maxX) * me.scale) / 2;
    me.offsetY = (l - S * me.scale) / 2 + d.maxY * me.scale;
    me.fitted = true;
  }
  function yc() {
    me.fitted = false;
    me.userControlled = false;
    no();
    Ji();
  }
  function Ji() {
    if (!Fe || !W) return;
    const i = Fe.getBoundingClientRect();
    const o = window.devicePixelRatio || 1;
    const l = Math.max(1, Math.floor(i.width * o));
    const d = Math.max(1, Math.floor(i.height * o));
    if (Fe.width !== l || Fe.height !== d) {
      Fe.width = l;
      Fe.height = d;
    }
    W.setTransform(o, 0, 0, o, 0, 0);
    const m = i.width;
    const S = i.height;
    W.clearRect(0, 0, m, S);
    W.fillStyle = "#0b0d14";
    W.fillRect(0, 0, m, S);
    if (!me.fitted) no();
    const x = (Q) => ({
      x: me.offsetX + Number(Q.x) * me.scale,
      y: me.offsetY - Number(Q.y) * me.scale,
    });
    W.strokeStyle = "rgba(255,255,255,.06)";
    W.lineWidth = 1;
    const N = Math.max(25, Math.min(120, 5e3 * me.scale));
    const F = ((me.offsetX % N) + N) % N;
    const D = ((me.offsetY % N) + N) % N;
    for (let Q = F; Q < m; Q += N) {
      W.beginPath();
      W.moveTo(Q, 0);
      W.lineTo(Q, S);
      W.stroke();
    }
    for (let Q = D; Q < S; Q += N) {
      W.beginPath();
      W.moveTo(0, Q);
      W.lineTo(m, Q);
      W.stroke();
    }
    const q = (Q, j, te, pe = null) => {
      const et = x(Q);
      W.fillStyle = j ? "#2563eb" : "#334155";
      W.strokeStyle = j ? "#dbeafe" : "#93c5fd";
      W.lineWidth = j ? 2.5 : 1.5;
      W.beginPath();
      W.arc(et.x, et.y, j ? 8 : 6, 0, Math.PI * 2);
      W.fill();
      W.stroke();
      if (pe !== null) {
        W.fillStyle = "#ffffff";
        W.font = "700 11px Segoe UI";
        W.textAlign = "center";
        W.textBaseline = "middle";
        W.fillText(String(pe + 1), et.x, et.y);
      }
      if (te) {
        W.fillStyle = j ? "#dbeafe" : "#bfdbfe";
        W.font = "12px Segoe UI";
        W.textAlign = "left";
        W.textBaseline = "alphabetic";
        W.fillText(te, et.x + 11, et.y - 10);
      }
    };
    const J = (Q, j, te) => {
      if (!Q || !Q.length) return;
      if (Q.length === 1) {
        q(Q[0], j, te, 0);
        return;
      }
      W.beginPath();
      Q.forEach((pe, et) => {
        const Cn = x(pe);
        if (et === 0) W.moveTo(Cn.x, Cn.y);
        else W.lineTo(Cn.x, Cn.y);
      });
      if (Q.length >= 3) W.closePath();
      W.fillStyle = j ? "rgba(91,141,238,.24)" : "rgba(91,141,238,.10)";
      W.strokeStyle = j ? "#7aa2ff" : "rgba(91,141,238,.65)";
      W.lineWidth = j ? 2 : 1.5;
      if (Q.length >= 3) W.fill();
      W.stroke();
      Q.forEach((pe, et) => q(pe, j, "", et));
      if (te && Q[0]) {
        const pe = x(Q[0]);
        W.fillStyle = "#dbe6ff";
        W.font = "12px Segoe UI";
        W.textAlign = "left";
        W.textBaseline = "alphabetic";
        W.fillText(te, pe.x + 7, pe.y - 7);
      }
    };
    for (const Q of yt) J(Q.points, Q.id === ct, Q.name);
    if (!ct) J(Ar(), true, Un.value || "Draft");
    for (const Q of Object.values(Tt)) {
      if (!Number.isFinite(Number(Q.x)) || !Number.isFinite(Number(Q.y)))
        continue;
      const j = x(Q);
      W.fillStyle = "#4ade80";
      W.beginPath();
      W.arc(j.x, j.y, 4, 0, Math.PI * 2);
      W.fill();
      W.fillStyle = "#b8f7ca";
      W.font = "11px Segoe UI";
      W.fillText(Q.name || Q.steam, j.x + 7, j.y + 4);
    }
    const se = Ar();
    if (!ct && se.length < 3) {
      W.fillStyle = "rgba(15, 23, 42, .78)";
      W.strokeStyle = "rgba(148, 163, 184, .28)";
      W.lineWidth = 1;
      const Q = se.length
        ? `Point ${se.length} added. Add ${3 - se.length} more to form a zone.`
        : "Select a player and add positions to mark zone corners.";
      const j = Math.min(m - 32, 360);
      const te = (m - j) / 2;
      W.fillRect(te, 16, j, 34);
      W.strokeRect(te, 16, j, 34);
      W.fillStyle = "#cbd5e1";
      W.font = "12px Segoe UI";
      W.textAlign = "center";
      W.textBaseline = "middle";
      W.fillText(Q, m / 2, 33);
    }
  }
  function hc() {
    const i = Ar();
    if (!i.length) {
      pi.textContent = "No points yet.";
      return;
    }
    pi.innerHTML = i
      .map((o, l) => {
        const d = i.length < 3 ? ` · ${3 - i.length} more needed` : "";
        return `<div class="voice-zone-point-row"><b>#${l + 1}</b> X ${Math.round(o.x)} · Y ${Math.round(o.y)} · Z ${Math.round(o.z || 0)}${l === i.length - 1 ? d : ""}</div>`;
      })
      .join("");
  }
  function vc() {
    Ya.innerHTML = "";
    if (!yt.length) {
      Ya.innerHTML = '<div class="empty-msg">No voice zones saved yet.</div>';
      return;
    }
    for (const i of yt) {
      const o = document.createElement("div");
      o.className = `voice-zone-card ${i.id === ct ? "active" : ""}`;
      o.innerHTML = `<div class="voice-zone-card-title">${er(i.name)}</div><div class="voice-zone-card-meta">${er(i.effect)} · ${(i.points || []).length} points</div>`;
      o.addEventListener("click", () => es(i));
      Ya.appendChild(o);
    }
  }
  function ao(i, o = "") {
    if (!Ta) return;
    Ta.textContent = i;
    Ta.className = `voice-zone-status ${o}`.trim();
  }
  function bc() {
    const i = wn.value;
    wn.innerHTML = "";
    for (const o of Ot) {
      const l = document.createElement("option");
      l.value = o.steam;
      l.textContent = `${o.name || o.steam} (${o.steam})`;
      wn.appendChild(l);
    }
    if ([...wn.options].some((o) => o.value === i)) wn.value = i;
    if (Ot.length) {
      ai(
        `Loaded ${Ot.length} live position${Ot.length === 1 ? "" : "s"}.`,
        "ok",
      );
    }
  }
  function Da() {
    bc();
    hc();
    vc();
    if (!me.userControlled) me.fitted = false;
    Ji();
  }
  async function Qi() {
    if (_inflightRefreshes.has("voice-zones")) return;
    _inflightRefreshes.set("voice-zones", Date.now());
    try {
      const i = await ln("GET", "/voice/zones", void 0, "voice-zones");
      yt = Array.isArray(i) ? i : Array.isArray(i?.zones) ? i.zones : [];
      ci = Date.now();
      if (!Ne) ii();
      Da();
      ao(`Saved maps: ${yt.length}`, yt.length ? "ok" : "error");
      if (yt.length)
        ai(`Loaded ${yt.length} saved map${yt.length === 1 ? "" : "s"}.`, "ok");
      else ai("Saved maps API returned 0 zones.", "error");
    } catch (i) {
      Da();
      if (yt.length) {
        ao(`Saved maps: ${yt.length} cached`, "ok");
        ai(
          `Saved maps refresh failed; showing last loaded maps. ${i.message}`,
          "error",
        );
      } else {
        ao(`Saved maps failed: ${i.message}`, "error");
        ai(`Saved maps failed to load: ${i.message}`, "error");
      }
      console.warn("loadVoiceZones:", i);
    } finally {
      _inflightRefreshes.delete("voice-zones");
    }
  }
  async function ts() {
    if (_inflightRefreshes.has("voice-zone-positions")) return;
    _inflightRefreshes.set("voice-zone-positions", Date.now());
    try {
      const [i, o] = await Promise.all([
        ln("GET", "/players/online", void 0, "voice-zone-positions").catch(
          () => [],
        ),
        ln("GET", "/players/positions", void 0, "voice-zone-positions").catch(
          () => ({}),
        ),
      ]);
      Tt = {};
      Ot = [];
      const l = {};
      const d = new Set(["in_game", "spectate"]);
      for (const D of i) {
        if (!D || !D.steam) continue;
        if (D.status && !d.has(String(D.status))) continue;
        l[D.steam] = D;
      }
      const m = (D, q) => {
        for (const J of q) {
          const se = D?.[J];
          const Q = Number(se);
          if (Number.isFinite(Q)) return Q;
        }
        return NaN;
      };
      const S = (D) => {
        if (!D || typeof D !== "object") return false;
        const q = D.location || D.loc || D.position || {};
        const J = m(D, ["x", "X", "loc_x", "locX", "world_x", "worldX"]);
        const se = m(D, ["y", "Y", "loc_y", "locY", "world_y", "worldY"]);
        const Q = m(q, ["x", "X"]);
        const j = m(q, ["y", "Y"]);
        return (
          (Number.isFinite(J) || Number.isFinite(Q)) &&
          (Number.isFinite(se) || Number.isFinite(j))
        );
      };
      const x = [];
      const N = new Set();
      const F = (D, q = "") => {
        if (!D) return;
        if (Array.isArray(D)) {
          D.forEach((J, se) =>
            F(J, String(J?.steam || J?.Steam || J?.id || se)),
          );
          return;
        }
        if (typeof D !== "object") return;
        if (S(D)) {
          const J = String(
            D.steam || D.Steam || D.steam_id || D.steamId || q || "",
          ).trim();
          const se = `${J}:${D.x ?? D.X ?? D.loc_x ?? D.locX ?? ""}:${D.y ?? D.Y ?? D.loc_y ?? D.locY ?? ""}`;
          if (!N.has(se)) {
            N.add(se);
            x.push([J, D]);
          }
          return;
        }
        for (const J of [
          "positions",
          "players",
          "data",
          "items",
          "results",
          "live",
          "online",
        ]) {
          if (D[J] != null) F(D[J], J);
        }
        for (const [J, se] of Object.entries(D)) {
          if (se && typeof se === "object") F(se, J);
        }
      };
      F(o);
      for (const [D, q] of x) {
        if (!q) continue;
        const J = String(q.steam || q.Steam || D || "").trim();
        if (!J) continue;
        const se = String(q.status || q.Status || "").trim();
        if (se && !d.has(se)) continue;
        const Q = l[J] || {};
        if (!l[J] && se !== "in_game" && se !== "spectate") continue;
        const j = q.location || q.loc || q.position || {};
        const te = {
          steam: J,
          name: cleanUnknown(Q.name) || cleanUnknown(q.name) || J,
          x: m(q, ["x", "X", "loc_x", "locX", "world_x", "worldX"]),
          y: m(q, ["y", "Y", "loc_y", "locY", "world_y", "worldY"]),
          z: m(q, ["z", "Z", "loc_z", "locZ", "world_z", "worldZ"]),
        };
        if (!Number.isFinite(te.x)) te.x = m(j, ["x", "X"]);
        if (!Number.isFinite(te.y)) te.y = m(j, ["y", "Y"]);
        if (!Number.isFinite(te.z)) te.z = m(j, ["z", "Z"]);
        if (!Number.isFinite(te.x) || !Number.isFinite(te.y)) continue;
        Tt[J] = te;
        Ot.push(te);
      }
      Ot.sort((D, q) => String(D.name).localeCompare(String(q.name)));
      if (!Ot.length) {
        const D =
          o && typeof o === "object" && !Array.isArray(o)
            ? Object.keys(o).slice(0, 6).join(", ")
            : "";
        ai(
          D
            ? `No valid X/Y found. Payload keys: ${D}`
            : "No live positions returned by API.",
          "error",
        );
      }
      Da();
    } catch (i) {
      ai(`Position load failed: ${i.message}`, "error");
      Da();
      console.warn("loadVoiceZonePositions:", i);
    } finally {
      _inflightRefreshes.delete("voice-zone-positions");
    }
  }
  async function ns() {
    if (!Rt()) return;
    await Qi();
    await ts();
  }
  async function Ec() {
    if (ct) ct = null;
    if (!Ne) ii();
    const i = wn.value;
    await ts();
    if (i && Tt[i]) wn.value = i;
    let o = Tt[wn.value];
    if (!o && Ot.length === 1) {
      o = Ot[0];
      wn.value = o.steam;
    }
    if (!o) {
      toast("No live player position selected", "error");
      return;
    }
    const l = Ne.points.some(
      (d) =>
        Math.hypot(Number(d.x) - Number(o.x), Number(d.y) - Number(o.y)) < 250,
    );
    if (l) {
      toast("Move to a new corner before adding another point", "error");
      return;
    }
    Ne.name = Un.value.trim();
    Ne.effect = Rn.value;
    Ne.min_z = Number(jn.value || o.z - 1e3);
    Ne.max_z = Number(ft.value || o.z + 1e3);
    jn.value = String(Math.round(Ne.min_z));
    ft.value = String(Math.round(Ne.max_z));
    Ne.points.push({ x: o.x, y: o.y, z: o.z });
    Da();
  }
  async function Sc() {
    if (!Ne) ii();
    Ne.name = Un.value.trim();
    Ne.effect = Rn.value;
    Ne.min_z = Number(jn.value || -1e6);
    Ne.max_z = Number(ft.value || 1e6);
    if (!Ne.name) {
      toast("Zone name is required", "error");
      return;
    }
    if (Ne.points.length < 3) {
      toast("Add at least 3 points", "error");
      return;
    }
    try {
      const i = ct ? "PUT" : "POST";
      const o = ct ? `/voice/zones/${ct}` : "/voice/zones";
      const l = await api(i, o, Ne);
      ct = l.id;
      await Qi();
      es(l);
      toast("Voice zone saved");
    } catch (i) {
      toast(i.message, "error");
    }
  }
  async function wc() {
    if (!Ne) ii();
    const i = {
      name: Un.value.trim() || "Draft voice zone",
      effect: Rn.value,
      min_z: Number(jn.value || -1e6),
      max_z: Number(ft.value || 1e6),
      points: Ne.points,
    };
    if (i.points.length < 3) {
      toast("Add at least 3 points before previewing", "error");
      return;
    }
    try {
      const o = await api("POST", "/voice/zones/preview", i);
      toast(`Preview sent for ${o.duration || 45}s`);
    } catch (o) {
      toast(o.message, "error");
    }
  }
  async function _c() {
    if (!ct) {
      toast("Select a saved zone first", "error");
      return;
    }
    try {
      await api("DELETE", `/voice/zones/${ct}`);
      ii();
      await Qi();
      toast("Voice zone deleted");
    } catch (i) {
      toast(i.message, "error");
    }
  }
  function kc(i) {
    const o = Fe.getBoundingClientRect();
    return { x: i.clientX - o.left, y: i.clientY - o.top };
  }
  function Cc(i) {
    if (!Fe) return;
    i.preventDefault();
    if (!me.fitted) no();
    const o = kc(i);
    const l = (o.x - me.offsetX) / me.scale;
    const d = (me.offsetY - o.y) / me.scale;
    const m = i.deltaY < 0 ? 1.18 : 1 / 1.18;
    me.scale = Math.max(1e-6, Math.min(1, me.scale * m));
    me.offsetX = o.x - l * me.scale;
    me.offsetY = o.y + d * me.scale;
    me.userControlled = true;
    Ji();
  }
  function Ic(i) {
    if (!Fe || i.button !== 0) return;
    me.dragging = true;
    me.userControlled = true;
    me.lastX = i.clientX;
    me.lastY = i.clientY;
    Fe.classList.add("dragging");
    Fe.setPointerCapture?.(i.pointerId);
  }
  function xc(i) {
    if (!me.dragging) return;
    me.offsetX += i.clientX - me.lastX;
    me.offsetY += i.clientY - me.lastY;
    me.lastX = i.clientX;
    me.lastY = i.clientY;
    Ji();
  }
  function io(i) {
    if (!me.dragging) return;
    me.dragging = false;
    Fe?.classList.remove("dragging");
    Fe?.releasePointerCapture?.(i.pointerId);
  }
  window.voiceTabOpened = async function () {
    if (!canUseProtectedApi()) return;
    Vs();
    if (Rt()) {
      if (!va)
        va = setInterval(() => {
          if (_activeTab !== "voice" || !hasServerRole("admin") || !Rt()) {
            clearInterval(va);
            va = null;
          }
          Mo();
        }, 2e3);
      Mo();
      await Qi();
    }
    ge(hi());
    X(true);
    await hr();
    if (Rt()) {
      ni();
      to();
      ns();
    }
    if (!Ke) Ke = setInterval(to, 15e3);
  };
  Ut.addEventListener("click", () => {
    clientLog(
      "voice",
      "VOICE_CONNECT_BUTTON_CLICKED",
      voiceOriginSnapshot({ stack: fullStack("VOICE_CONNECT_BUTTON_CLICKED") }),
    );
    const i = logVoiceConnectOrigin("voice-connect-button", {
      reason: "button-click",
      source: "voice-connect-button",
    });
    Tr({
      connectOperationId: i,
      source: "voice-connect-button",
      origin: "voice-connect-button",
    });
  });
  qa.addEventListener("click", () => {
    clientLog(
      "voice",
      "VOICE_DISCONNECT_BUTTON_CLICKED",
      voiceOriginSnapshot({
        stack: fullStack("VOICE_DISCONNECT_BUTTON_CLICKED"),
      }),
    );
    const i = logVoiceDisconnectOrigin("voice-disconnect-button", {
      reason: "button-click",
      source: "voice-disconnect-button",
    });
    Lr({
      disconnectOperationId: i,
      reason: "voice-disconnect-button",
      source: "voice-disconnect-button",
    });
  });
  document.getElementById("voice-refresh-btn").addEventListener("click", () => {
    _voicePollProximityNow?.();
    if (Rt()) {
      Qi();
    }
    hr();
    if (Rt()) {
      ni();
      to();
      ns();
    }
  });
  document
    .getElementById("voice-reset-btn")
    ?.addEventListener("click", async () => {
      clientLog(
        "voice",
        "VOICE_RESET_BUTTON_CLICKED",
        voiceOriginSnapshot({ stack: fullStack("VOICE_RESET_BUTTON_CLICKED") }),
      );
      const i = document.getElementById("voice-reset-btn");
      const o = !!E || !!jt;
      try {
        if (i) {
          i.disabled = true;
          i.textContent = "Resetting...";
        }
        En();
        const l = logVoiceDisconnectOrigin("voice-reset", {
          reason: "voice-reset",
          source: "voice-reset-button",
        });
        await Lr({
          preserveIntent: o,
          reason: "voice-reset",
          source: "voice-reset-button",
          disconnectOperationId: l,
        });
        await hr();
        if (o) {
          const d = logVoiceConnectOrigin("voice-reset-reconnect", {
            reason: "voice-reset",
            source: "voice-reset-button",
          });
          await Tr({
            connectOperationId: d,
            source: "voice-reset-button",
            origin: "voice-reset-reconnect",
          });
        }
        Re(false);
        toast(
          o ? "Voice connection reset" : "Audio devices re-detected",
          "success",
        );
      } catch (l) {
        toast(`Voice reset failed: ${l.message}`, "error");
      } finally {
        if (i) {
          i.disabled = false;
          i.textContent = "Reset Voice";
        }
      }
    });
  document.getElementById("voice-zone-add-point").addEventListener("click", Ec);
  document.getElementById("voice-zone-undo").addEventListener("click", () => {
    if (!Ne) ii();
    Ne.points.pop();
    Da();
  });
  document.getElementById("voice-zone-new").addEventListener("click", ii);
  document.getElementById("voice-zone-save").addEventListener("click", Sc);
  document.getElementById("voice-zone-preview").addEventListener("click", wc);
  document.getElementById("voice-zone-delete").addEventListener("click", _c);
  un?.addEventListener("click", yc);
  Fe?.addEventListener("wheel", Cc, { passive: false });
  Fe?.addEventListener("pointerdown", Ic);
  Fe?.addEventListener("pointermove", xc);
  Fe?.addEventListener("pointerup", io);
  Fe?.addEventListener("pointercancel", io);
  Fe?.addEventListener("pointerleave", io);
  Un.addEventListener("input", () => {
    if (!ct) Ji();
  });
  Rn.addEventListener("change", () => {
    if (Ne) Ne.effect = Rn.value;
  });
  function er(i) {
    return String(i)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
})();
const _CHART_COLORS = [
  "#4f8ef7",
  "#f7914f",
  "#4ff794",
  "#f74f8e",
  "#c44ff7",
  "#f7e24f",
  "#4fc4f7",
  "#f74f4f",
  "#8ef74f",
  "#f7c44f",
];
let _analyticsData = null;
const ANALYTICS_AUTO_REFRESH_MS = 3e4;
function _niceChartMax(e) {
  const t = Math.max(1, e / 4);
  const n = 10 ** Math.floor(Math.log10(t));
  const a = t / n;
  const r = (a <= 1 ? 1 : a <= 2 ? 2 : a <= 5 ? 5 : 10) * n;
  return Math.max(1, Math.ceil(e / r) * r);
}
function _formatChartTime(e, t) {
  const n = new Date(e * 1e3);
  if (t > 172800) {
    return n.toLocaleDateString([], { day: "2-digit", month: "short" });
  }
  return n.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
function _drawChartFrame(e, t, n, a, r, s, c) {
  const f = n - t.l - t.r;
  const g = a - t.t - t.b;
  e.strokeStyle = "#2a2d3a";
  e.lineWidth = 1;
  [0, 0.25, 0.5, 0.75, 1].forEach((w) => {
    const C = t.t + g * (1 - w);
    e.beginPath();
    e.moveTo(t.l, C);
    e.lineTo(t.l + f, C);
    e.stroke();
    e.fillStyle = "#777";
    e.font = "10px sans-serif";
    e.textAlign = "right";
    e.fillText(String(Math.round(r * w)), t.l - 6, C + 3);
  });
  const _ = c - s;
  [0, 0.25, 0.5, 0.75, 1].forEach((w) => {
    const C = s + _ * w;
    e.fillStyle = "#777";
    e.font = "10px sans-serif";
    e.textAlign = w === 0 ? "left" : w === 1 ? "right" : "center";
    e.fillText(_formatChartTime(C, _), t.l + f * w, a - 6);
  });
}
function _drawNoAnalyticsData(e, t, n) {
  e.fillStyle = "#777";
  e.font = "12px sans-serif";
  e.textAlign = "center";
  e.fillText("No reliable data in this period", t / 2, n / 2);
}
function _prepareAnalyticsCanvas(e, t) {
  const n = window.devicePixelRatio || 1;
  const a = e.offsetWidth || e.parentElement?.offsetWidth || 480;
  const r = parseInt(e.getAttribute("height"), 10) || t;
  e.width = a * n;
  e.height = r * n;
  const s = e.getContext("2d");
  s.scale(n, n);
  s.clearRect(0, 0, a, r);
  return { ctx: s, W: a, H: r };
}
function _drawBarChart(e, t, n, a) {
  const { ctx: r, W: s, H: c } = _prepareAnalyticsCanvas(e, 200);
  if (!t?.length) {
    _drawNoAnalyticsData(r, s, c);
    return;
  }
  const f = a?.from_ts || t[0].ts;
  const g = a?.to_ts || t[t.length - 1].ts || f + 1;
  const _ = { t: 10, r: 14, b: 28, l: 42 };
  const w = s - _.l - _.r;
  const C = c - _.t - _.b;
  const k = _niceChartMax(Math.max(...t.map((R) => Number(R.v) || 0), 1));
  const A = (R) => _.l + ((R - f) / Math.max(1, g - f)) * w;
  const $ = (R) => _.t + C - (R / k) * C;
  const E = Math.max(
    2,
    Math.min(24, ((a?.bucket_seconds || 300) / Math.max(1, g - f)) * w * 0.78),
  );
  _drawChartFrame(r, _, s, c, k, f, g);
  r.fillStyle = n;
  t.forEach((R) => {
    const U = Number(R.v) || 0;
    const V = A(R.ts) - E / 2;
    const ee = $(U);
    r.globalAlpha = U > 0 ? 0.85 : 0.2;
    r.fillRect(V, ee, E, Math.max(1, _.t + C - ee));
  });
  r.globalAlpha = 1;
}
function _drawMultiLineChart(e, t, n) {
  const { ctx: a, W: r, H: s } = _prepareAnalyticsCanvas(e, 220);
  const c = Object.keys(t || {}).filter(
    (Y) => Array.isArray(t[Y]) && t[Y].length,
  );
  if (!c.length) {
    _drawNoAnalyticsData(a, r, s);
    return;
  }
  const f = c.flatMap((Y) => t[Y].map((Z) => Z.v));
  const g = c.flatMap((Y) => t[Y].map((Z) => Z.ts));
  const _ = _niceChartMax(Math.max(...f, 1));
  const w = n?.from_ts || Math.min(...g);
  const C = n?.to_ts || Math.max(...g, w + 1);
  const k = Math.min(4, c.length);
  const A = Math.ceil(c.length / k) * 18;
  const $ = { t: 10, r: 14, b: 30 + A, l: 36 };
  const E = r - $.l - $.r,
    R = s - $.t - $.b;
  const U = (Y) => $.l + ((Y - w) / (C - w || 1)) * E;
  const V = (Y) => $.t + R - (Y / _) * R;
  const ee = (n?.bucket_seconds || 300) * 2.5;
  _drawChartFrame(a, $, r, s, _, w, C);
  c.forEach((Y, Z) => {
    const z = t[Y];
    const ne = _CHART_COLORS[Z % _CHART_COLORS.length];
    let ue = null;
    z.forEach((Ee) => {
      if (!ue || Ee.ts - ue.ts > ee) {
        if (ue) a.stroke();
        a.beginPath();
        a.moveTo(U(Ee.ts), V(Ee.v));
      } else {
        a.lineTo(U(Ee.ts), V(Ee.v));
      }
      a.strokeStyle = ne;
      a.lineWidth = Y === "Total" ? 2.5 : 1.7;
      ue = Ee;
    });
    if (ue) a.stroke();
    const Me = (Z % k) * (r / k) + 4;
    const Ce = s - A + Math.floor(Z / k) * 18 + 11;
    a.fillStyle = ne;
    a.fillRect(Me, Ce - 7, 14, 3);
    a.fillStyle = "#ccc";
    a.font = "10px sans-serif";
    a.textAlign = "left";
    a.fillText(Y, Me + 18, Ce);
  });
}
function _populateDinoFilter(e) {
  const t = document.getElementById("analytics-dino-filter");
  if (!t) return "";
  const n = t.value;
  const a = Object.keys(e || {}).sort((r, s) => r.localeCompare(s));
  t.innerHTML = '<option value="">All classes</option>';
  a.forEach((r) => {
    const s = document.createElement("option");
    s.value = r;
    s.textContent = r;
    t.appendChild(s);
  });
  if (a.includes(n)) t.value = n;
  return t.value;
}
function isAnalyticsTabActive() {
  return (
    document.getElementById("tab-analytics")?.classList.contains("active") ===
    true
  );
}
function stopAnalyticsAutoRefresh() {
  if (_analyticsAutoRefreshTimer) {
    clearInterval(_analyticsAutoRefreshTimer);
    _analyticsAutoRefreshTimer = null;
  }
}
function startAnalyticsAutoRefresh() {
  stopAnalyticsAutoRefresh();
  loadAnalytics();
  _analyticsAutoRefreshTimer = setInterval(() => {
    if (!isAnalyticsTabActive()) {
      stopAnalyticsAutoRefresh();
      return;
    }
    loadAnalytics({ silent: true });
  }, ANALYTICS_AUTO_REFRESH_MS);
}
function _setAnalyticsStat(e, t) {
  const n = document.getElementById(e);
  if (n) n.textContent = t;
}
function _setAnalyticsNote(e, t) {
  const n = document.getElementById(e);
  if (n) n.textContent = t;
}
function _analyticsSeriesLabel(e) {
  return String(e || "")
    .replace(/_/g, " ")
    .replace(/\b\w/g, (t) => t.toUpperCase());
}
function _analyticsBucketLabel(e) {
  if (e >= 3600) return `${e / 3600} hour buckets`;
  return `${e / 60} minute buckets`;
}
function _hasAnalyticsSeries(e) {
  return (
    Array.isArray(e) && e.some((t) => Number(t?.v) > 0 || Number(t?.ts) > 0)
  );
}
function _hasAnalyticsSeriesMap(e) {
  return Object.values(e || {}).some((t) => _hasAnalyticsSeries(t));
}
function _setAnalyticsChartState(e, t) {
  const n = document.getElementById(e);
  const a = n?.closest(".analytics-card");
  if (!a) return;
  a.classList.toggle("is-loading", t === "loading");
  a.classList.toggle("is-empty", t === "empty");
  a.classList.toggle("is-error", t === "error");
  const r = a.querySelector(".analytics-empty-state");
  const s = r?.querySelector("strong");
  const c = r?.querySelector("span");
  if (t === "loading") {
    if (s) s.textContent = "Loading telemetry";
    if (c) c.textContent = "Fetching analytics for the selected period.";
  } else if (t === "error") {
    if (s) s.textContent = "Analytics unavailable";
    if (c) c.textContent = "Telemetry could not be loaded.";
  } else if (t === "empty") {
    if (s) s.textContent = "No reliable data";
    if (c)
      c.textContent =
        e === "chart-dinos"
          ? "Analytics have not collected enough dinosaur snapshots for this period yet."
          : "Analytics have not collected enough snapshots for this period yet.";
  }
}
function _setAnalyticsStatus(e, t = "") {
  const n = document.getElementById("analytics-data-status");
  if (!n) return;
  n.classList.toggle("is-loading", t === "loading");
  n.classList.toggle("is-error", t === "error");
  const a = n.querySelector("span");
  if (a) a.textContent = e;
}
function renderAnalyticsLoading() {
  [
    "analytics-current",
    "analytics-peak",
    "analytics-average",
    "analytics-unique",
    "analytics-deaths",
    "analytics-top-dino",
  ].forEach((e) => _setAnalyticsStat(e, "—"));
  [
    "analytics-current-note",
    "analytics-peak-note",
    "analytics-average-note",
    "analytics-unique-note",
    "analytics-deaths-note",
  ].forEach((e) => _setAnalyticsNote(e, "Loading telemetry"));
  _setAnalyticsNote("analytics-top-dino-note", "Loading class data");
  _setAnalyticsStatus("Loading analytics...", "loading");
  document.getElementById("analytics-error")?.classList.add("hidden");
  ["chart-players", "chart-unique", "chart-deaths", "chart-dinos"].forEach(
    (e) => _setAnalyticsChartState(e, "loading"),
  );
}
function renderAnalyticsError() {
  _setAnalyticsStatus("Telemetry could not be loaded.", "error");
  ["chart-players", "chart-unique", "chart-deaths", "chart-dinos"].forEach(
    (e) => _setAnalyticsChartState(e, "error"),
  );
  document.getElementById("analytics-error")?.classList.remove("hidden");
}
function renderAnalytics(e) {
  if (!e) return;
  document.getElementById("analytics-error")?.classList.add("hidden");
  const t = _populateDinoFilter(e.dinos);
  const n = Object.fromEntries(
    Object.entries(e.player_statuses || {})
      .filter(
        ([R]) => !["unknown", "none", "null", "?"].includes(R.toLowerCase()),
      )
      .map(([R, U]) => [_analyticsSeriesLabel(R), U]),
  );
  const a = { Total: e.players || [], ...n };
  const r = Object.fromEntries(Object.entries(e.dinos || {}).slice(0, 6));
  const s = t ? { [t]: e.dinos?.[t] || [] } : r;
  const c = _hasAnalyticsSeriesMap(a);
  const f = _hasAnalyticsSeries(e.unique_players);
  const g = _hasAnalyticsSeries(e.deaths);
  const _ = _hasAnalyticsSeriesMap(s);
  _setAnalyticsChartState("chart-players", c ? "" : "empty");
  _setAnalyticsChartState("chart-unique", f ? "" : "empty");
  _setAnalyticsChartState("chart-deaths", g ? "" : "empty");
  _setAnalyticsChartState("chart-dinos", _ ? "" : "empty");
  _drawMultiLineChart(document.getElementById("chart-players"), a, e.meta);
  _drawBarChart(
    document.getElementById("chart-unique"),
    e.unique_players,
    "#4ff794",
    e.meta,
  );
  _drawBarChart(
    document.getElementById("chart-deaths"),
    e.deaths,
    "#f74f4f",
    e.meta,
  );
  _drawMultiLineChart(document.getElementById("chart-dinos"), s, e.meta);
  const w = e.summary || {};
  const C = (R, U, V, ee) => {
    const Y = V !== void 0 && V !== null && V !== "";
    _setAnalyticsStat(R, Y ? V : "—");
    _setAnalyticsNote(U, Y ? ee : "Awaiting data");
  };
  C(
    "analytics-current",
    "analytics-current-note",
    w.current_players,
    "Current population",
  );
  C(
    "analytics-peak",
    "analytics-peak-note",
    w.peak_players,
    "Highest population",
  );
  C(
    "analytics-average",
    "analytics-average-note",
    w.average_players,
    "Selected period",
  );
  C(
    "analytics-unique",
    "analytics-unique-note",
    w.unique_players,
    "Distinct players",
  );
  C("analytics-deaths", "analytics-deaths-note", w.deaths, "Recorded deaths");
  const k = w.top_dino?.name
    ? `${w.top_dino.name} (${w.top_dino.count ?? 0})`
    : "—";
  _setAnalyticsStat("analytics-top-dino", k);
  _setAnalyticsNote(
    "analytics-top-dino-note",
    w.top_dino?.name ? "By average activity" : "No class data",
  );
  const A = Number(e.meta?.latest_ts || 0);
  const $ = A ? Math.max(0, Math.round(Date.now() / 1e3 - A)) : null;
  const E =
    $ === null
      ? "Awaiting reliable snapshot"
      : $ < 60
        ? "Updated just now"
        : `Updated ${Math.floor($ / 60)}m ago`;
  _setAnalyticsStatus(
    `${e.meta?.samples || 0} snapshots · ${_analyticsBucketLabel(e.meta?.bucket_seconds || 300)} · ${E}`,
  );
}
async function loadAnalytics(e = {}) {
  const t = e?.silent === true;
  const n =
    parseInt(document.getElementById("analytics-period").value, 10) || 24;
  if (!t) renderAnalyticsLoading();
  try {
    const a = await api("GET", `/stats/graphs?hours=${n}`);
    _analyticsData = a;
    setTimeout(() => {
      renderAnalytics(a);
    }, 50);
  } catch (a) {
    console.warn("loadAnalytics:", a);
    renderAnalyticsError();
    if (!t) toast(a.message || "Failed to load analytics", "error");
  }
}
document
  .getElementById("analytics-refresh-btn")
  .addEventListener("click", () => loadAnalytics());
document
  .getElementById("analytics-period")
  .addEventListener("change", () => loadAnalytics());
document
  .getElementById("analytics-retry-btn")
  ?.addEventListener("click", () => loadAnalytics());
document
  .getElementById("analytics-dino-filter")
  ?.addEventListener("change", () => renderAnalytics(_analyticsData));
const _audioContexts = new Set();
function keepAudioContextAlive(e) {
  _audioContexts.add(e);
  e.addEventListener?.("statechange", () => {
    if (e.state === "suspended")
      setTimeout(() => e.resume().catch(() => {}), 250);
  });
  const t = e.createOscillator();
  const n = e.createGain();
  n.gain.value = 0;
  t.connect(n);
  n.connect(e.destination);
  t.start();
}
function resumeAllAudioContexts() {
  _audioContexts.forEach((e) => {
    if (e.state === "suspended") e.resume().catch(() => {});
  });
}
document.addEventListener("visibilitychange", () => {
  resumeAllAudioContexts();
  if (!document.hidden) {
    if (isAnalyticsTabActive()) loadAnalytics({ silent: true });
  }
});
window.addEventListener("focus", () => {
  resumeAllAudioContexts();
  if (isAnalyticsTabActive()) loadAnalytics({ silent: true });
});
window.addEventListener("blur", resumeAllAudioContexts);
setInterval(resumeAllAudioContexts, 3e3);
