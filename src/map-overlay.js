const data = window.BOSCH_MAP_TRACKER_DATA || {};
let state = {
  meta: data.meta || {},
  overlays: data.overlays || { layers: [] },
  rows: [],
  trails: [],
  layerPrefs: {},
  grayscale: false,
};
let viewport = null;
let followPlayer = true;
let dragState = null;
let overlayMoveState = null;
let overlayControlledResizeState = null;
let queuedControlledResizeDelta = 0;
let controlledResizeFrame = null;
let trackedIdentity = "";
let overlayLocked = false;
let overlayResizeMode = false;
function svgNode(e, t = {}) {
  const n = document.createElementNS("http://www.w3.org/2000/svg", e);
  for (const [o, r] of Object.entries(t)) n.setAttribute(o, String(r));
  return n;
}
function layerEnabled(e) {
  if (Object.prototype.hasOwnProperty.call(state.layerPrefs || {}, e.id))
    return !!state.layerPrefs[e.id];
  return false;
}
function simplePoint(e, t) {
  const n = state.meta || {};
  const o = n.simpleBounds || { minX: -607, maxX: 509, minY: -505, maxY: 607 };
  const r = Number(n.width || 750);
  const a = Number(n.height || 750);
  const s = Number(e);
  const i = Number(t);
  if (!Number.isFinite(s) || !Number.isFinite(i)) return null;
  return [
    Number((((i - o.minY) / (o.maxY - o.minY)) * r).toFixed(2)),
    Number((((s - o.minX) / (o.maxX - o.minX)) * a).toFixed(2)),
  ];
}
function worldPoint(e) {
  const t = state.meta || {};
  const n = t.bounds || { minX: -43e4, maxX: 43e4, minY: -43e4, maxY: 43e4 };
  const o = Number(t.width || 750);
  const r = Number(t.height || 750);
  const a = Number(e?.x);
  const s = Number(e?.y);
  if (!Number.isFinite(a) || !Number.isFinite(s)) return null;
  const i = Array.isArray(t.affine?.x) ? t.affine.x.map(Number) : null;
  const l = Array.isArray(t.affine?.y) ? t.affine.y.map(Number) : null;
  if (i?.length === 3 && l?.length === 3) {
    return {
      ...e,
      map_x: Math.max(0, Math.min(o, i[0] * a + i[1] * s + i[2])),
      map_y: Math.max(0, Math.min(r, l[0] * a + l[1] * s + l[2])),
    };
  }
  return {
    ...e,
    map_x: Math.max(0, Math.min(o, ((a - n.minX) / (n.maxX - n.minX)) * o)),
    map_y: Math.max(0, Math.min(r, ((s - n.minY) / (n.maxY - n.minY)) * r)),
  };
}
function simpleEllipse(e, t, n, o = 0) {
  if (!Array.isArray(e)) return [];
  const r = [];
  const a = Number(t);
  const s = Number(n);
  const i = (Number(o || 0) * Math.PI) / 180;
  for (let l = 0; l < 36; l += 1) {
    const c = (2 * Math.PI * l) / 36;
    const m = a * Math.cos(c);
    const d = s * Math.sin(c);
    const u = simplePoint(
      Number(e[0]) + m * Math.cos(i) - d * Math.sin(i),
      Number(e[1]) + m * Math.sin(i) + d * Math.cos(i),
    );
    if (u) r.push(u);
  }
  return r;
}
function appendPolygon(e, t, n) {
  if (n.length >= 3)
    e.push({ shape: "polygon", label: t, points: n.splice(0) });
  n.length = 0;
}
function vulnonaPath(e, t) {
  const n = [];
  const o = [];
  for (const r of Array.isArray(t) ? t : []) {
    const a = String(r || "").match(
      /^\s*(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?),(.*)$/,
    );
    if (!a) continue;
    const s = Number(a[1]);
    const i = Number(a[2]);
    const l = a[3] || "";
    const c = l.match(
      /R=(-?\d+(?:\.\d+)?)(?:\/(-?\d+(?:\.\d+)?))?(?:\/(-?\d+(?:\.\d+)?))?/,
    );
    if (c) {
      appendPolygon(n, e, o);
      const d = simpleEllipse(
        [s, i],
        Number(c[1]),
        c[2] ? Number(c[2]) : Number(c[1]),
        c[3] ? Number(c[3]) : 0,
      );
      if (d.length >= 3) n.push({ shape: "polygon", label: e, points: d });
      continue;
    }
    if (l.includes("M")) appendPolygon(n, e, o);
    const m = simplePoint(s, i);
    if (m) o.push(m);
  }
  appendPolygon(n, e, o);
  return n;
}
function layerItems(e) {
  const t = [];
  for (const n of Array.isArray(e.items) ? e.items : []) {
    if (e.type === "labels") {
      t.push(n);
    } else if (n.shape === "vulnona_path") {
      t.push(...vulnonaPath(n.label || "", n.simple_lines));
    } else if (Array.isArray(n.simple_points)) {
      const o = n.simple_points
        .map((r) => simplePoint(r?.[0], r?.[1]))
        .filter(Boolean);
      if (o.length >= 3)
        t.push({ shape: "polygon", label: n.label || "", points: o });
    } else if (n.shape === "ellipse") {
      const o = simpleEllipse(n.simple_center, n.rx, n.ry, n.rotation);
      if (o.length >= 3)
        t.push({ shape: "polygon", label: n.label || "", points: o });
    } else {
      t.push(n);
    }
  }
  return t;
}
function renderLayers(e) {
  for (const t of state.overlays?.layers || []) {
    if (!layerEnabled(t)) continue;
    if (t.type === "labels") {
      for (const o of layerItems(t)) {
        const r = svgNode("text", {
          x: o.x,
          y: o.y,
          class: "map-overlay-label",
          "text-anchor": "middle",
          "dominant-baseline": "middle",
        });
        r.textContent = o.label || "";
        e.appendChild(r);
      }
      continue;
    }
    const n = `map-overlay-zone map-overlay-zone--${String(t.id || "")
      .replace(/[^a-z0-9]+/gi, "-")
      .toLowerCase()}`;
    for (const o of layerItems(t)) {
      if (o.shape === "polygon" && Array.isArray(o.points)) {
        e.appendChild(
          svgNode("polygon", {
            points: o.points.map((r) => `${r[0]},${r[1]}`).join(" "),
            class: n,
          }),
        );
      }
    }
  }
}
function renderLayerControls() {
  const e = document.getElementById("overlay-layer-controls");
  e.innerHTML = "";
  const t = {
    names: "Names",
    migration_zones: "Migration",
    mass_migrations: "Mass migration",
    patrol_zones: "Patrols",
    sanctuaries: "Sanctuaries",
  };
  for (const o of state.overlays?.layers || []) {
    const r = document.createElement("button");
    r.type = "button";
    r.textContent = t[o.id] || o.label || o.id;
    r.classList.toggle("is-active", layerEnabled(o));
    r.addEventListener("click", () => {
      state.layerPrefs = {
        ...(state.layerPrefs || {}),
        [o.id]: !layerEnabled(o),
      };
      window.mapOverlay?.setPrefs?.(state.layerPrefs, state.grayscale);
      render();
    });
    e.appendChild(r);
  }
  const n = document.createElement("button");
  n.type = "button";
  n.textContent = "B&W Map";
  n.classList.toggle("is-active", !!state.grayscale);
  n.addEventListener("click", () => {
    state.grayscale = !state.grayscale;
    window.mapOverlay?.setPrefs?.(state.layerPrefs, state.grayscale);
    render();
  });
  e.appendChild(n);
}
function mapSize() {
  const e = state.meta || {};
  return { width: Number(e.width || 750), height: Number(e.height || 750) };
}
function clampViewport(e) {
  const { width: t, height: n } = mapSize();
  const o = Math.max(60, Math.min(t, n) * 0.12);
  const r = Math.max(t, n);
  const a = Math.max(o, Math.min(r, Number(e?.size || r)));
  return {
    x: Math.max(0, Math.min(t - a, Number(e?.x || 0))),
    y: Math.max(0, Math.min(n - a, Number(e?.y || 0))),
    size: a,
  };
}
function ensureViewport(e = null) {
  const { width: t, height: n } = mapSize();
  if (!viewport) viewport = { x: 0, y: 0, size: Math.max(t, n) };
  if (followPlayer && e) {
    const o = Math.min(Math.max(t, n), 280);
    viewport = clampViewport({
      x: e.map_x - o / 2,
      y: e.map_y - o / 2,
      size: o,
    });
  } else {
    viewport = clampViewport(viewport);
  }
  return viewport;
}
function zoomOverlay(e) {
  exitOverlayResizeMode();
  const t = ensureViewport();
  const n = t.size * e;
  const o = t.x + t.size / 2;
  const r = t.y + t.size / 2;
  followPlayer = false;
  viewport = clampViewport({ x: o - n / 2, y: r - n / 2, size: n });
  render();
}
function resetOverlayView() {
  exitOverlayResizeMode();
  const { width: e, height: t } = mapSize();
  followPlayer = false;
  viewport = { x: 0, y: 0, size: Math.max(e, t) };
  render();
}
function setOverlayLocked(e) {
  overlayLocked = e === true;
  document.body.classList.toggle("is-overlay-locked", overlayLocked);
  const t = document.getElementById("overlay-lock-btn");
  if (t) {
    t.textContent = overlayLocked ? "Locked" : "Lock";
    t.classList.toggle("is-active", overlayLocked);
  }
}
function setOverlayResizeMode(e) {
  overlayResizeMode = e === true;
  document.body.classList.toggle("is-overlay-resize-mode", overlayResizeMode);
  const t = document.getElementById("overlay-resize-btn");
  if (t) {
    t.textContent = overlayResizeMode ? "Done" : "Resize";
    t.classList.toggle("is-active", overlayResizeMode);
  }
}
function exitOverlayResizeMode() {
  if (!overlayResizeMode) return;
  setOverlayResizeMode(false);
  window.mapOverlay?.setResizable?.(false);
}
function queueControlledResize(e) {
  queuedControlledResizeDelta += Number(e || 0);
  if (controlledResizeFrame) return;
  controlledResizeFrame = requestAnimationFrame(() => {
    const t = queuedControlledResizeDelta;
    queuedControlledResizeDelta = 0;
    controlledResizeFrame = null;
    window.mapOverlay?.resizeControlled?.(t);
  });
}
async function followOverlayPlayer() {
  exitOverlayResizeMode();
  followPlayer = true;
  await window.mapOverlay?.requestStartTracking?.();
  render();
}
function loadPreviewState() {
  if (!new URLSearchParams(window.location.search).has("preview")) return;
  const e = Math.floor(Date.now() / 1e3);
  state = {
    ...state,
    rows: [
      {
        steam: "76561198243692866",
        name: "GoryHoles",
        dino_class: "Unknown dino",
        x: -23949,
        y: 96260,
        ts: e,
      },
    ],
    layerPrefs: {},
    trails: [
      {
        steam: "76561198243692866",
        points: [
          { x: -52e3, y: 71e3, ts: e - 45 },
          { x: -42e3, y: 78e3, ts: e - 30 },
          { x: -33e3, y: 86500, ts: e - 15 },
          { x: -23949, y: 96260, ts: e },
        ],
      },
    ],
  };
}
function render() {
  renderLayerControls();
  const e = state.meta || {};
  const { width: t, height: n } = mapSize();
  const o = document.getElementById("overlay-map");
  o.innerHTML = "";
  const r = (state.rows || [])[0];
  const a = worldPoint(r);
  const s = ensureViewport(a);
  const i = svgNode("svg", {
    viewBox: `${s.x} ${s.y} ${s.size} ${s.size}`,
    preserveAspectRatio: "xMidYMid meet",
  });
  i.appendChild(
    svgNode("image", {
      href: e.asset || "assets/evrima-map-gateway-v0.21.7.webp",
      x: 0,
      y: 0,
      width: t,
      height: n,
      class: `map-overlay-image${state.grayscale ? " is-grayscale" : ""}`,
    }),
  );
  renderLayers(i);
  const l = (state.trails || [])[0];
  const c = (l?.points || []).map(worldPoint).filter(Boolean);
  if (c.length > 1) {
    i.appendChild(
      svgNode("polyline", {
        points: c
          .map((d) => `${d.map_x.toFixed(1)},${d.map_y.toFixed(1)}`)
          .join(" "),
        class: "map-overlay-trail",
      }),
    );
  }
  if (a) {
    i.appendChild(
      svgNode("circle", {
        cx: a.map_x.toFixed(1),
        cy: a.map_y.toFixed(1),
        r: 6,
        class: "map-overlay-dot",
      }),
    );
  }
  o.append(i);
  const m = document.getElementById("overlay-status");
  m.textContent = a ? "Tracking" : "No live position yet.";
  document
    .getElementById("overlay-follow")
    ?.classList.toggle("is-active", !!followPlayer);
}
document
  .getElementById("overlay-hide-btn")
  ?.addEventListener("click", () => window.mapOverlay?.hide?.());
document.getElementById("overlay-layers-btn")?.addEventListener("click", () => {
  if (overlayLocked) return;
  document
    .getElementById("overlay-layer-controls")
    ?.classList.toggle("is-open");
});
document.getElementById("overlay-lock-btn")?.addEventListener("click", () => {
  if (overlayLocked) return;
  window.mapOverlay?.setLocked?.(true);
});
document.getElementById("overlay-resize-btn")?.addEventListener("click", () => {
  if (overlayLocked) return;
  window.mapOverlay?.setResizable?.(!overlayResizeMode);
});
document
  .getElementById("overlay-zoom-in")
  ?.addEventListener("click", () => zoomOverlay(0.72));
document
  .getElementById("overlay-zoom-out")
  ?.addEventListener("click", () => zoomOverlay(1.28));
document
  .getElementById("overlay-reset")
  ?.addEventListener("click", resetOverlayView);
document
  .getElementById("overlay-follow")
  ?.addEventListener("click", followOverlayPlayer);
document
  .querySelector(".map-overlay-drag-handle")
  ?.addEventListener("pointerdown", (e) => {
    if (overlayLocked) return;
    exitOverlayResizeMode();
    overlayMoveState = { pointerId: e.pointerId };
    window.mapOverlay?.beginMove?.();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.preventDefault();
  });
document
  .querySelector(".map-overlay-drag-handle")
  ?.addEventListener("pointermove", (e) => {
    if (!overlayMoveState || overlayMoveState.pointerId !== e.pointerId) return;
    window.mapOverlay?.moveToCursor?.();
  });
document
  .querySelector(".map-overlay-drag-handle")
  ?.addEventListener("pointerup", (e) => {
    if (overlayMoveState?.pointerId === e.pointerId) {
      overlayMoveState = null;
      window.mapOverlay?.endMove?.();
    }
  });
document
  .querySelector(".map-overlay-drag-handle")
  ?.addEventListener("pointercancel", (e) => {
    if (overlayMoveState?.pointerId === e.pointerId) {
      overlayMoveState = null;
      window.mapOverlay?.endMove?.();
    }
  });
document
  .getElementById("overlay-controlled-resize")
  ?.addEventListener("pointerdown", (e) => {
    if (overlayLocked || !overlayResizeMode) return;
    overlayControlledResizeState = {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.preventDefault();
    e.stopPropagation();
  });
document
  .getElementById("overlay-controlled-resize")
  ?.addEventListener("pointermove", (e) => {
    if (
      !overlayControlledResizeState ||
      overlayControlledResizeState.pointerId !== e.pointerId
    )
      return;
    const t = e.clientX - overlayControlledResizeState.clientX;
    const n = e.clientY - overlayControlledResizeState.clientY;
    const o = Math.abs(t) >= Math.abs(n) ? t : n;
    overlayControlledResizeState.clientX = e.clientX;
    overlayControlledResizeState.clientY = e.clientY;
    queueControlledResize(o);
    e.preventDefault();
    e.stopPropagation();
  });
document
  .getElementById("overlay-controlled-resize")
  ?.addEventListener("pointerup", (e) => {
    if (overlayControlledResizeState?.pointerId !== e.pointerId) return;
    overlayControlledResizeState = null;
    e.preventDefault();
    e.stopPropagation();
  });
document
  .getElementById("overlay-controlled-resize")
  ?.addEventListener("pointercancel", (e) => {
    if (overlayControlledResizeState?.pointerId !== e.pointerId) return;
    overlayControlledResizeState = null;
    e.preventDefault();
    e.stopPropagation();
  });
document.getElementById("overlay-map")?.addEventListener(
  "wheel",
  (e) => {
    if (overlayLocked) return;
    e.preventDefault();
    zoomOverlay(e.deltaY < 0 ? 0.82 : 1.18);
  },
  { passive: false },
);
document.getElementById("overlay-map")?.addEventListener("pointerdown", (e) => {
  if (overlayLocked) return;
  exitOverlayResizeMode();
  if (
    e.target?.closest?.(
      ".map-overlay-titlebar, .overlay-zoom-controls, .overlay-layer-controls",
    )
  )
    return;
  const t = ensureViewport();
  dragState = {
    pointerId: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    view: t,
  };
  e.currentTarget.setPointerCapture?.(e.pointerId);
  e.currentTarget.classList.add("is-dragging");
});
document.getElementById("overlay-map")?.addEventListener("pointermove", (e) => {
  if (!dragState || dragState.pointerId !== e.pointerId) return;
  const t = e.currentTarget.getBoundingClientRect();
  const n = dragState.view.size / Math.max(1, Math.min(t.width, t.height));
  followPlayer = false;
  viewport = clampViewport({
    x: dragState.view.x - (e.clientX - dragState.startX) * n,
    y: dragState.view.y - (e.clientY - dragState.startY) * n,
    size: dragState.view.size,
  });
  render();
});
document.getElementById("overlay-map")?.addEventListener("pointerup", (e) => {
  if (dragState?.pointerId === e.pointerId) dragState = null;
  e.currentTarget.classList.remove("is-dragging");
});
document
  .getElementById("overlay-map")
  ?.addEventListener("pointercancel", (e) => {
    if (dragState?.pointerId === e.pointerId) dragState = null;
    e.currentTarget.classList.remove("is-dragging");
  });
window.mapOverlay?.onState?.((e) => {
  state = { ...state, ...(e || {}) };
  const t = (state.rows || [])[0];
  const n = `${t?.steam || ""}:${t?.dino_class || ""}:${state.routeVersion || 0}`;
  if (n && n !== trackedIdentity) {
    trackedIdentity = n;
    viewport = null;
    followPlayer = true;
  }
  render();
});
window.mapOverlay?.onLockState?.(setOverlayLocked);
window.mapOverlay?.onResizeModeState?.(setOverlayResizeMode);
loadPreviewState();
render();
