(function () {
  if (window.electronAPI) return;
  const m = new URLSearchParams(window.location.search || "");
  const _ = ["owner", "lead_admin", "admin", "trial_admin", "player"].includes(
    m.get("role"),
  )
    ? m.get("role")
    : "owner";
  const h =
    window.location.pathname.includes("/app-preview/") ||
    m.has("preview") ||
    m.has("redesign") ||
    m.has("dashboard-preview");
  const u = {
    id: "gory-dev",
    name: "Bosch Island - Server 3",
    api_url: "https://api.bosch-island.com",
    voice_api_url: "https://api.bosch-island.com",
    description: "Server 3",
  };
  const o = {
    steam: "76561198243692866",
    steam_id: "76561198243692866",
    name: _ === "player" ? "Preview Player" : "Preview Owner",
    display_name: _ === "player" ? "Preview Player" : "Preview Owner",
    role: _,
    mfa_enabled: true,
    mfa_verified: true,
    servers: [
      {
        id: "bosch-server-1",
        name: "Bosch Island - Server 1",
        api_url: "https://api.bosch-island.com/server-1",
        voice_api_url: "https://api.bosch-island.com/server-1",
        description: "Server 1",
      },
      u,
    ],
  };
  const l = () => {};
  const r = (a) => () => Promise.resolve(a);
  const w = window.fetch.bind(window);
  let c = !new URL(window.location.href).searchParams.has("locked");
  function f(a, i = 200) {
    return new Response(JSON.stringify(a), {
      status: i,
      headers: { "Content-Type": "application/json" },
    });
  }
  function v(a, i = {}) {
    const n = new URL(String(a), window.location.href);
    const e = n.pathname.replace(/^\/server-\d+/, "");
    const s = String(i.method || "GET").toUpperCase();
    if (e === "/api/me") return o;
    if (e === "/api/health") return { ok: true, preview: true };
    if (e === "/api/app/update")
      return { available: false, version: "browser-preview", mandatory: false };
    if (e === "/api/login/servers") return { servers: o.servers };
    if (e === "/api/notifications") {
      return {
        unread: 1,
        notifications: [
          {
            id: 1,
            kind: "map_tracker_gift_received",
            title: "Map Tracker unlocked",
            message: "Preview Owner gifted you lifetime Map Tracker access.",
            unread: true,
            created_at: new Date().toISOString(),
          },
        ],
      };
    }
    if (e.startsWith("/api/notifications/")) return { ok: true, updated: 1 };
    if (e === "/api/map-tracker/access") {
      return {
        owned: c,
        cost: 5e4,
        points: c ? 124500 : 42e3,
        gift_limit: 2,
        gift_window_hours: 24,
      };
    }
    if (e === "/api/map-tracker/buy" && s === "POST") {
      c = true;
      return { owned: true, cost: 5e4, points: 74500, purchased: true };
    }
    if (e === "/api/map-tracker/gift" && s === "POST") {
      return { ok: true, gifted: true, gifts_remaining: 1 };
    }
    if (e === "/api/players" || e === "/api/players/online") {
      return Array.from({ length: 243 }, (t, d) => ({
        steam: `76561198${String(d).padStart(9, "0")}`,
        name: d === 0 ? o.name : `Preview ${d + 1}`,
        dino_class: d % 3 === 0 ? "BP_Trex_C" : "BP_Tenontosaurus_C",
        status: "in_game",
        role: "player",
      }));
    }
    if (e === "/api/players/positions" || e === "/api/server/positions") {
      const t = Math.floor(Date.now() / 1e3);
      return {
        players: [
          {
            steam: o.steam,
            name: o.name,
            dino_class: "BP_Tenontosaurus_C",
            status: "online",
            x: -23949,
            y: 96260,
            ts: t,
          },
        ],
      };
    }
    if (
      e === "/api/voice/my-position" ||
      e === "/api/map-tracker/my-position"
    ) {
      if (e === "/api/map-tracker/my-position" && !c) {
        return { __previewStatus: 402, detail: "Map Tracker unlock required" };
      }
      return {
        steam: o.steam,
        name: o.name,
        dino_class: "BP_Tenontosaurus_C",
        status: "online",
        growth: 0.78,
        health: 0.91,
        stamina: 0.64,
        hunger: 0.72,
        thirst: 0.58,
        x: -23949,
        y: 96260,
        ts: Math.floor(Date.now() / 1e3),
      };
    }
    if (e === "/api/server/public-status") {
      return {
        name: "Bosch Island - Server 1",
        map: "Gateway",
        map_name: "Gateway",
        game_version: "Build 24664709 (evrima)",
        environment: "Dynamic Weather",
        growth_multiplier: "1",
        spawn_density: "0.001",
        ai_spawn_enabled: "On",
        max_players: 360,
        player_count: 243,
        stale: false,
      };
    }
    if (e === "/api/server-status") {
      return { ai_count: 0, player_count: 243, ai_cap: 100, stale: false };
    }
    if (e === "/api/ai-control") {
      return {
        enabled: true,
        disabled_classes: ["Chicken"],
        density: 0.001,
        ai_max_count: 100,
      };
    }
    if (e === "/api/server-load") {
      return {
        cpu: { system_percent: 32 },
        processes: { game: { running: true, uptime_seconds: 225360 } },
      };
    }
    if (e === "/api/kills/count") return { count: 3 };
    if (e === "/api/exploits/recent") {
      const t = Math.floor(Date.now() / 1e3);
      return Array.from({ length: 50 }, (d, p) => ({
        id: p + 1,
        ts: t - 7200 - p * 900,
        event_type: "exploit_flag",
        steam: `76561199${p}`,
        name: `Flag ${p + 1}`,
      }));
    }
    if (e === "/api/events/history") {
      const t = Math.floor(Date.now() / 1e3);
      return [
        {
          ts: t - 20,
          event: "player_connect",
          steam: "76561198052006496",
          name: "Inknenko",
          data: {},
        },
        {
          ts: t - 38,
          event: "player_connect",
          steam: "76561198282664924",
          name: "Magma",
          data: {},
        },
        {
          ts: t - 55,
          event: "admin_command",
          steam: "",
          name: "",
          data: { admin_name: "Admin Panel", command: "Admin Panel" },
        },
        {
          ts: t - 110,
          event: "player_connect",
          steam: "76561198614520585",
          name: "Syrup",
          data: {},
        },
        {
          ts: t - 165,
          event: "player_connect",
          steam: "76561198654670966",
          name: "tuji",
          data: {},
        },
      ];
    }
    if (e === "/api/changelog") {
      const t = Math.floor(Date.now() / 1e3);
      return [
        {
          id: "preview-voip",
          ts: t - 86400,
          category: "update",
          author: "Preview",
          title: "VOIP tweaks",
          body: "Some VOIP updates have been deployed which should resolve a lot of the known issues.",
        },
        {
          id: "preview-save",
          ts: t - 86400,
          category: "update",
          author: "Preview",
          title: "Auto Save",
          body: "A custom auto save has been implemented.",
        },
        {
          id: "preview-storage",
          ts: t - 86400,
          category: "fix",
          author: "Preview",
          title: "Storage + Hidden Mutations",
          body: "Resolved storing and loading mutation issues.",
        },
        {
          id: "preview-corpses",
          ts: t - 172800,
          category: "feature",
          author: "Preview",
          title: "Corpse Cleanup",
          body: "New corpse cleanup will run roughly every 2 hours.",
        },
        {
          id: "preview-storage-live",
          ts: t - 172800,
          category: "update",
          author: "Preview",
          title: "Storage",
          body: "Storage has now been enabled.",
        },
      ];
    }
    if (e.startsWith("/api/storage"))
      return {
        points: 2381911,
        slots_used: 9,
        slots_total: 11,
        slot_cost: 5e4,
        prime_count: 3,
        servers: o.servers,
        slots: [
          {
            id: 1,
            slot_number: 1,
            filled: true,
            dino_class: "BP_Trex_C",
            vitals: {
              growth: 1,
              health: 0.88,
              stamina: 0.74,
              hunger: 0.9,
              thirst: 0.82,
            },
            skin: {
              gender: "male",
              colors: [
                { label: "Body", hex: "#4e463c" },
                { label: "Markings", hex: "#b68a54" },
              ],
            },
            mutations: [{ label: "Slot 1", name: "Strong Bones" }],
            mutation_count: 1,
            prime: { is_prime: true },
          },
          {
            id: 2,
            slot_number: 2,
            filled: true,
            dino_class: "BP_Tenontosaurus_C",
            vitals: {
              growth: 0.92,
              health: 0.95,
              stamina: 0.8,
              hunger: 0.72,
              thirst: 0.68,
            },
            skin: { gender: "female", colors: [] },
            mutations: [],
            mutation_count: 0,
            prime: { is_prime: false },
          },
          {
            id: 3,
            slot_number: 3,
            filled: true,
            dino_class: "BP_Carnotaurus_C",
            vitals: {
              growth: 0.67,
              health: 0.76,
              stamina: 0.61,
              hunger: 0.55,
              thirst: 0.49,
            },
            skin: { gender: "male", colors: [] },
            mutations: [],
            mutation_count: 0,
            prime: { is_prime: true },
          },
          {
            id: 4,
            slot_number: 4,
            filled: true,
            dino_class: "BP_Ceratosaurus_C",
            vitals: { growth: 0.84, health: 0.91, stamina: 0.69 },
            skin: { gender: "female", colors: [] },
            mutations: [],
            mutation_count: 0,
            prime: { is_prime: false },
          },
          {
            id: 5,
            slot_number: 5,
            filled: true,
            dino_class: "BP_Diablo_C",
            vitals: { growth: 0.73, health: 0.86, stamina: 0.77 },
            skin: { gender: "male", colors: [] },
            mutations: [],
            mutation_count: 0,
            prime: { is_prime: false },
          },
          {
            id: 6,
            slot_number: 6,
            filled: true,
            dino_class: "BP_Stegosaurs_C",
            vitals: { growth: 1, health: 0.93, stamina: 0.52 },
            skin: { gender: "female", colors: [] },
            mutations: [],
            mutation_count: 0,
            prime: { is_prime: true },
          },
          {
            id: 7,
            slot_number: 7,
            filled: true,
            dino_class: "BP_Oviraptor_C",
            vitals: { growth: 0.58, health: 0.79, stamina: 0.88 },
            skin: { gender: "female", colors: [] },
            mutations: [],
            mutation_count: 0,
            prime: { is_prime: false },
          },
          {
            id: 8,
            slot_number: 8,
            filled: true,
            dino_class: "BP_Gallimimus_C",
            vitals: { growth: 0.42, health: 0.71, stamina: 0.96 },
            skin: { gender: "male", colors: [] },
            mutations: [],
            mutation_count: 0,
            prime: { is_prime: false },
          },
          {
            id: 9,
            slot_number: 9,
            filled: true,
            dino_class: "BP_Pachy_C",
            vitals: { growth: 0.89, health: 0.84, stamina: 0.73 },
            skin: { gender: "female", colors: [] },
            mutations: [],
            mutation_count: 0,
            prime: { is_prime: false },
          },
          { id: 10, slot_number: 10, filled: false },
          { id: 11, slot_number: 11, filled: false },
        ],
      };
    if (e.startsWith("/api/bans")) {
      const t = (d) =>
        new Date(Date.now() + d)
          .toISOString()
          .replace("T", " ")
          .replace(/\.\d+Z$/, "");
      return {
        total: 4,
        items: [
          {
            steam: "76561198052006496",
            name: "Inknenko",
            player_ban: true,
            device_ban: false,
            device_count: 0,
            reason: "Combat logging after admin warning",
            banned_at: t(-86400 * 2 * 1e3),
            expires_at: t(86400 * 5 * 1e3),
            linked_steam_ids: [],
          },
          {
            steam: "76561198282664924",
            name: "Magma",
            player_ban: true,
            device_ban: true,
            device_count: 2,
            reason: "Ban evasion linked through device fingerprint",
            banned_at: t(-86400 * 8 * 1e3),
            expires_at: null,
            linked_steam_ids: ["76561198614520585", "76561198654670966"],
          },
          {
            steam: "76561199123456789",
            name: "NorthernRex",
            player_ban: false,
            device_ban: true,
            device_count: 1,
            reason: "Device ban inherited from linked account",
            banned_at: t(-3600 * 14 * 1e3),
            expires_at: null,
            linked_steam_ids: ["76561199000001111"],
          },
          {
            steam: "76561198987654321",
            name: "DryoRunner",
            player_ban: true,
            device_ban: false,
            device_count: 0,
            reason: "Repeated slur use in global chat",
            banned_at: t(-3600 * 4 * 1e3),
            expires_at: t(86400 * 1e3),
            linked_steam_ids: [],
          },
        ],
      };
    }
    if (e.startsWith("/api/admin_log")) {
      const t = Math.floor(Date.now() / 1e3);
      return [
        {
          id: 301,
          ts: t - 180,
          admin_steam: "api_admin",
          admin_steam_name: "Admin Panel",
          command: "api_ban",
          target_steam: "76561198282664924",
          target_name: "Magma",
          details: "Ban evasion linked through device fingerprint",
          evidence_attached: true,
        },
        {
          id: 300,
          ts: t - 620,
          admin_steam: "76561198243692866",
          admin_steam_name: "Preview Owner",
          command: "api_tod",
          target_steam: "",
          target_name: "",
          details: "16:00",
          evidence_attached: false,
        },
        {
          id: 299,
          ts: t - 1160,
          admin_steam: "76561198243692866",
          admin_steam_name: "Preview Owner",
          command: "api_weather",
          target_steam: "",
          target_name: "",
          details: "thunderstorm",
          evidence_attached: false,
        },
        {
          id: 298,
          ts: t - 1680,
          admin_steam: "api_admin",
          admin_steam_name: "Admin Panel",
          command: "api_clearcorpses",
          target_steam: "",
          target_name: "",
          details: "Server utility action",
          evidence_attached: false,
        },
      ];
    }
    if (e.startsWith("/api/points/payouts")) {
      const t = Math.floor(Date.now() / 1e3);
      return [
        {
          ts: t - 420,
          players_seen: 243,
          players_awarded: 238,
          points_awarded: 47600,
          details: {
            players: [
              {
                steam: "76561198052006496",
                dino: "Tyrannosaurus",
                points: 200,
              },
              {
                steam: "76561198282664924",
                dino: "Diabloceratops",
                points: 200,
              },
              { steam: "76561198614520585", dino: "Gallimimus", points: 200 },
            ],
          },
        },
      ];
    }
    if (e === "/api/admins") {
      return {
        admins: [
          {
            steam: "76561198243692866",
            name: "Preview Owner",
            role: "owner",
            permanent: true,
          },
          {
            steam: "76561198052006496",
            name: "GoryHoles",
            role: "lead_admin",
            permanent: false,
          },
          {
            steam: "76561198282664924",
            name: "Magma",
            role: "admin",
            permanent: false,
          },
          {
            steam: "76561198614520585",
            name: "Syrup",
            role: "trial_admin",
            permanent: false,
          },
        ],
      };
    }
    if (e.startsWith("/api/admins/")) return { ok: true, preview: true };
    if (e === "/api/airdrops") {
      const t = Math.floor(Date.now() / 1e3);
      return [
        { ts: t - 900, count: 10, radius: 250, triggered_by: "Preview Owner" },
        { ts: t - 86400, count: 20, radius: 500, triggered_by: "Admin Panel" },
        {
          ts: t - 172800,
          count: "Per player x5",
          radius: 150,
          triggered_by: "GoryHoles",
        },
      ];
    }
    if (e === "/api/airdrop" && s === "POST")
      return { ok: true, preview: true };
    if (
      e.startsWith("/api/events") ||
      e.startsWith("/api/kills") ||
      e.startsWith("/api/admin")
    )
      return { rows: [], events: [], bans: [] };
    if (e.startsWith("/api/scripts")) return { scripts: [], status: "preview" };
    if (
      e.startsWith("/api/server") ||
      e.startsWith("/api/analytics") ||
      e.startsWith("/api/dashboard")
    )
      return { preview: true };
    if (e.startsWith("/api/voice"))
      return { connected: false, participants: [], zones: [] };
    return { preview: true };
  }
  if (h) {
    try {
      localStorage.removeItem("bosch.app.mapTracker.layers");
      localStorage.removeItem("bosch.app.mapTracker.grayscale");
    } catch {}
    window.fetch = async (a, i) => {
      const n = new URL(String(a), window.location.href);
      if (n.pathname.includes("/api/")) {
        const e = v(n.href, i);
        return f(e, e.__previewStatus || 200);
      }
      return w(a, i);
    };
  }
  window.electronAPI = new Proxy(
    {
      clearConfig: r(true),
      copyText: async (a) => {
        try {
          await navigator.clipboard.writeText(String(a || ""));
          return true;
        } catch {
          return false;
        }
      },
      getAppInfo: r({ version: "browser-preview", platform: "browser" }),
      getCloseAction: r("tray"),
      getVoiceOverlayEnabled: r(true),
      getVoiceOverlayStatus: r({ reason: "Browser preview mode" }),
      loadConfig: r(
        h
          ? {
              centralUrl: "https://api.bosch-island.com",
              serverUrl: u.api_url,
              voiceApiUrl: u.voice_api_url,
              selectedServerId: u.id,
              token: "browser-preview-token",
              identity: o,
            }
          : {},
      ),
      onGlobalPttState: l,
      onMapOverlayToggleRequest: l,
      onMapOverlayVisibility: l,
      onOpenSettings: l,
      onPttControllerDiagnostic: l,
      onUpdateDownloadProgress: l,
      onVoiceOverlayState: l,
      onVoiceOverlayStatus: l,
      requestJson: async (a, i = {}) => {
        if (
          h &&
          new URL(String(a), window.location.href).pathname.includes("/api/")
        ) {
          return v(a, i);
        }
        const n = await fetch(a, {
          method: i.method || "GET",
          headers: i.headers || {},
          body: i.body,
        });
        const e = await n.text();
        let s = null;
        try {
          s = e ? JSON.parse(e) : null;
        } catch {
          s = e;
        }
        if (!n.ok) {
          const t = new Error(
            (s && s.detail) || n.statusText || `HTTP ${n.status}`,
          );
          t.status = n.status;
          t.body = s;
          throw t;
        }
        return s;
      },
      saveConfig: r(true),
      setCloseAction: r(true),
      setMapOverlayShortcut: r({ ok: true, accelerator: "Ctrl+Shift+M" }),
      setMapOverlayState: r(true),
      setPttHookConfig: r(true),
      setVoiceActive: r(true),
      setVoiceOverlayEnabled: r(true),
      setVoiceOverlayState: r(true),
    },
    {
      get(a, i) {
        if (i in a) return a[i];
        return r(null);
      },
    },
  );
})();
