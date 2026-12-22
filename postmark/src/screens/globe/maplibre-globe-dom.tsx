"use dom";

import React, { useEffect, useMemo, useRef } from "react";
import { createSphereGPU } from "./sphere-gpu";
import type { DOMProps } from "expo/dom";

export interface GlobeIssuePin {
  id: string;
  cityName: string;
  countryName: string;
  lat: number;
  lon: number;
  featuredPhotoUrl: string;
  memoryCount: number;
}

export interface GlobeFlyToTarget {
  lat: number;
  lon: number;
  zoom?: number;
  timestamp: number;
}

export interface GlobeZoomCommand {
  delta: number;
  timestamp: number;
}

export interface MapLibreGlobeDomProps {
  dom?: DOMProps;
  issues: GlobeIssuePin[];
  flyToTarget: GlobeFlyToTarget | null;
  zoomCommand: GlobeZoomCommand | null;
  centerReactiveStamps?: boolean;
  labelDensity?: "rich" | "minimal";
  onSelectIssue: (issueId: string) => Promise<void> | void;
}

interface StarPoint {
  id: number;
  cx: number;
  cy: number;
  r: number;
  opacity: number;
}

interface CachedTile {
  key: string;
  img: HTMLImageElement | null;
  status: "loading" | "loaded" | "error";
  lastUsed: number;
}

interface FlyAnimation {
  startTime: number;
  duration: number;
  fromLat: number;
  fromLon: number;
  fromZoom: number;
  toLat: number;
  toLon: number;
  toZoom: number;
  midZoom: number;
}

interface ZoomAnimation {
  startTime: number;
  duration: number;
  fromZoom: number;
  toZoom: number;
}

interface MarkerDomRecord {
  issue: GlobeIssuePin;
  rootEl: HTMLDivElement;
  innerEl: HTMLDivElement;
  frameEl: HTMLDivElement;
  pillEl: HTMLDivElement;
}

const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
const MIN_ZOOM = 1.05;
const MAX_ZOOM = 16.5;
const MAX_CACHE_TILES = 200;
const MAX_INFLIGHT_PER_LAYER = 24;

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function normalizeLon(lon: number): number {
  let l = ((((lon + 180) % 360) + 360) % 360) - 180;
  if (l === -180 && lon > 0) l = 180;
  return l;
}

function shortestLonDelta(fromLon: number, toLon: number): number {
  let d = normalizeLon(toLon) - normalizeLon(fromLon);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function tile2lon(x: number, z: number): number {
  return (x / Math.pow(2, z)) * 360 - 180;
}

function tile2lat(y: number, z: number): number {
  const n = Math.PI - (2 * Math.PI * y) / Math.pow(2, z);
  return RAD2DEG * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

function lon2mercX(lon: number): number {
  return (lon + 180) / 360;
}

function lat2mercY(lat: number): number {
  const clamped = clamp(lat, -85.05112878, 85.05112878);
  const rad = clamped * DEG2RAD;
  return (1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2;
}

function esriTileUrl(z: number, x: number, y: number): string {
  return `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${z}/${y}/${x}`;
}

function esriLabelTileUrl(z: number, x: number, y: number): string {
  return `https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/${z}/${y}/${x}`;
}

function generateStars(count: number): StarPoint[] {
  const stars: StarPoint[] = [];
  let seed = 4219;
  const next = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    stars.push({
      id: i,
      cx: Number((next() * 100).toFixed(2)),
      cy: Number((next() * 100).toFixed(2)),
      r: Number((0.45 + next() * 1.1).toFixed(2)),
      opacity: Number((0.18 + next() * 0.62).toFixed(2)),
    });
  }
  return stars;
}

function buildPerforatedStampSvg(uid: string): string {
  const w = 46;
  const h = 56;
  const r = 2.3;
  const step = 7.4;

  const hCircles: string[] = [];
  for (let x = step; x <= w - step + 0.1; x += step) {
    const fx = x.toFixed(1);
    hCircles.push(`<circle cx="${fx}" cy="0" r="${r}" fill="#000000" />`);
    hCircles.push(`<circle cx="${fx}" cy="${h}" r="${r}" fill="#000000" />`);
  }

  const vCircles: string[] = [];
  for (let y = step; y <= h - step + 0.1; y += step) {
    const fy = y.toFixed(1);
    vCircles.push(`<circle cx="0" cy="${fy}" r="${r}" fill="#000000" />`);
    vCircles.push(`<circle cx="${w}" cy="${fy}" r="${r}" fill="#000000" />`);
  }

  return `<svg class="pm-stamp-svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <mask id="pmStampMask-${uid}">
        <rect x="0" y="0" width="${w}" height="${h}" fill="#FFFFFF" />
        ${hCircles.join("")}
        ${vCircles.join("")}
      </mask>
    </defs>
    <rect x="0" y="0" width="${w}" height="${h}" fill="#FFFFFF" mask="url(#pmStampMask-${uid})" />
  </svg>`;
}

const GLOBE_STYLES_CSS = `
* {
  box-sizing: border-box;
  -webkit-tap-highlight-color: transparent;
}
html, body, #root {
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  overflow: hidden;
  background: #050811;
  font-family: -apple-system, BlinkMacSystemFont, "SF Pro Text", "Helvetica Neue", sans-serif;
  user-select: none;
  -webkit-user-select: none;
}
.pm-globe-root {
  position: relative;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: radial-gradient(circle at 50% 44%, #101D38 0%, #081020 48%, #04070F 84%);
  touch-action: none;
}
.pm-starfield {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 0;
}
.pm-globe-canvas {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  display: block;
  z-index: 1;
  touch-action: none;
  cursor: grab;
}
.pm-globe-canvas:active {
  cursor: grabbing;
}
.pm-markers-layer {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
  overflow: hidden;
}
.pm-marker-anchor {
  position: absolute;
  top: 0;
  left: 0;
  will-change: transform, opacity;
  pointer-events: auto;
}
.pm-stamp-marker {
  display: flex;
  flex-direction: column;
  align-items: center;
  cursor: pointer;
  transform-origin: center center;
  will-change: transform;
  -webkit-tap-highlight-color: transparent;
}
.pm-stamp-frame {
  position: relative;
  width: 46px;
  height: 56px;
  border-radius: 2.5px;
  filter: drop-shadow(0 6px 14px rgba(0, 0, 0, 0.54));
  transition: filter 0.16s ease-out;
}
.pm-stamp-frame.is-centered {
  filter: drop-shadow(0 10px 20px rgba(0, 0, 0, 0.66)) drop-shadow(0 0 8px rgba(255, 255, 255, 0.42));
}
.pm-stamp-svg {
  position: absolute;
  inset: 0;
  width: 46px;
  height: 56px;
  display: block;
  pointer-events: none;
}
.pm-stamp-photo-box {
  position: absolute;
  left: 5px;
  top: 5px;
  width: 36px;
  height: 46px;
  border-radius: 1.5px;
  overflow: hidden;
  background: #1B2336;
  border: 0.65px solid rgba(17, 17, 19, 0.1);
  pointer-events: none;
}
.pm-stamp-photo {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
.pm-stamp-pill {
  margin-top: 4px;
  padding: 2.5px 8px;
  border-radius: 9999px;
  background: rgba(12, 16, 26, 0.78);
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  border: 0.75px solid rgba(255, 255, 255, 0.24);
  color: #FFFFFF;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.1px;
  line-height: 13px;
  white-space: nowrap;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.42);
  transition: border-color 0.16s ease-out, background 0.16s ease-out;
  pointer-events: none;
}
.pm-stamp-pill.is-centered {
  background: rgba(17, 21, 32, 0.9);
  border-color: rgba(255, 255, 255, 0.74);
}
.pm-stamp-dot {
  opacity: 0.56;
  margin: 0 3px;
}
`;

/**
 * Draw a single affine-mapped triangle from `img` onto `ctx`, expanding only
 * the clip boundary slightly outward from centroid to prevent hairline seams.
 */
function drawTexturedTriangle(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  u0: number,
  v0: number,
  u1: number,
  v1: number,
  u2: number,
  v2: number,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) {
  // Back-face / degenerate cull in screen space
  const area = (x1 - x0) * (y2 - y0) - (y1 - y0) * (x2 - x0);
  if (Math.abs(area) < 0.35) return;

  const du1 = u1 - u0;
  const dv1 = v1 - v0;
  const du2 = u2 - u0;
  const dv2 = v2 - v0;
  const det = du1 * dv2 - du2 * dv1;
  if (Math.abs(det) < 1e-4) return;

  const dx1 = x1 - x0;
  const dy1 = y1 - y0;
  const dx2 = x2 - x0;
  const dy2 = y2 - y0;

  const a = (dx1 * dv2 - dx2 * dv1) / det;
  const b = (dy1 * dv2 - dy2 * dv1) / det;
  const c = (du1 * dx2 - du2 * dx1) / det;
  const d = (du1 * dy2 - du2 * dy1) / det;
  const e = x0 - a * u0 - c * v0;
  const f = y0 - b * u0 - d * v0;

  // Slightly expand clip vertices by 0.85px from centroid to eliminate subpixel seams
  const mx = (x0 + x1 + x2) / 3;
  const my = (y0 + y1 + y2) / 3;
  const pad = 0.85;

  const expand = (px: number, py: number): [number, number] => {
    const vx = px - mx;
    const vy = py - my;
    const len = Math.hypot(vx, vy) || 1;
    return [px + (vx / len) * pad, py + (vy / len) * pad];
  };

  const [cx0, cy0] = expand(x0, y0);
  const [cx1, cy1] = expand(x1, y1);
  const [cx2, cy2] = expand(x2, y2);

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(cx0, cy0);
  ctx.lineTo(cx1, cy1);
  ctx.lineTo(cx2, cy2);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

export default function MapLibreGlobeDom({
  issues,
  flyToTarget,
  zoomCommand,
  centerReactiveStamps = true,
  labelDensity = "rich",
  onSelectIssue,
}: MapLibreGlobeDomProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const markersLayerRef = useRef<HTMLDivElement | null>(null);
  const markersRef = useRef<MarkerDomRecord[]>([]);
  const onSelectIssueRef = useRef(onSelectIssue);
  const centerReactiveRef = useRef(centerReactiveStamps);
  const labelDensityRef = useRef(labelDensity);
  const lastFlyTsRef = useRef<number>(0);
  const lastZoomTsRef = useRef<number>(0);

  // Live 3D camera state (mutated inside rAF loop for zero-jank 60fps rendering)
  const cameraRef = useRef({
    lat: issues[0]?.lat ?? 35.0116,
    lon: issues[0]?.lon ?? 135.7681,
    zoom: 1.95,
    velLat: 0,
    velLon: 0,
    dirty: true,
    flyAnim: null as FlyAnimation | null,
    zoomAnim: null as ZoomAnimation | null,
  });

  const stars = useMemo(() => generateStars(108), []);

  useEffect(() => {
    onSelectIssueRef.current = onSelectIssue;
  }, [onSelectIssue]);

  useEffect(() => {
    centerReactiveRef.current = centerReactiveStamps;
    cameraRef.current.dirty = true;
  }, [centerReactiveStamps]);

  useEffect(() => {
    labelDensityRef.current = labelDensity;
    cameraRef.current.dirty = true;
  }, [labelDensity]);

  // Trigger smooth curved flyTo animation when target changes
  useEffect(() => {
    if (!flyToTarget) return;
    if (flyToTarget.timestamp === lastFlyTsRef.current) return;
    lastFlyTsRef.current = flyToTarget.timestamp;

    const cam = cameraRef.current;
    const toLat = clamp(flyToTarget.lat, -82, 82);
    const toLon = normalizeLon(flyToTarget.lon);
    const toZoom = clamp(flyToTarget.zoom ?? 3.6, MIN_ZOOM, MAX_ZOOM);

    const angularDist = Math.hypot(
      toLat - cam.lat,
      shortestLonDelta(cam.lon, toLon),
    );
    const dip = angularDist > 28 ? Math.min(1.1, angularDist / 110) : 0;
    const midZoom = Math.max(MIN_ZOOM, Math.min(cam.zoom, toZoom) - dip);

    cam.velLat = 0;
    cam.velLon = 0;
    cam.zoomAnim = null;
    cam.flyAnim = {
      startTime: performance.now(),
      duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? 1
        : angularDist > 35
          ? 1150
          : 730,
      fromLat: cam.lat,
      fromLon: cam.lon,
      fromZoom: cam.zoom,
      toLat,
      toLon,
      toZoom,
      midZoom,
    };
    cam.dirty = true;
  }, [flyToTarget]);

  // Trigger smooth stackable zoom animation for + / - buttons
  useEffect(() => {
    if (!zoomCommand) return;
    if (zoomCommand.timestamp === lastZoomTsRef.current) return;
    lastZoomTsRef.current = zoomCommand.timestamp;

    const cam = cameraRef.current;
    const baseZoom = cam.zoomAnim
      ? cam.zoomAnim.toZoom
      : cam.flyAnim
        ? cam.flyAnim.toZoom
        : cam.zoom;
    const targetZoom = clamp(baseZoom + zoomCommand.delta, MIN_ZOOM, MAX_ZOOM);

    if (cam.flyAnim) {
      cam.flyAnim.toZoom = targetZoom;
    } else {
      cam.zoomAnim = {
        startTime: performance.now(),
        duration: window.matchMedia("(prefers-reduced-motion: reduce)").matches
          ? 1
          : 340,
        fromZoom: cam.zoom,
        toZoom: targetZoom,
      };
    }
    cam.dirty = true;
  }, [zoomCommand]);

  // Sync perforated postage-stamp DOM markers whenever issues change
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;

    layer.innerHTML = "";
    const nextRecords: MarkerDomRecord[] = issues.map((issue, idx) => {
      const uid = `${issue.id.replace(/[^a-zA-Z0-9]/g, "")}-${idx}`;
      const rootEl = document.createElement("div");
      rootEl.className = "pm-marker-anchor";

      const innerEl = document.createElement("div");
      innerEl.className = "pm-stamp-marker";
      innerEl.setAttribute("role", "button");
      innerEl.setAttribute("aria-label", `Open ${issue.cityName} issue`);

      const frameEl = document.createElement("div");
      frameEl.className = "pm-stamp-frame";
      frameEl.innerHTML = buildPerforatedStampSvg(uid);

      const photoBox = document.createElement("div");
      photoBox.className = "pm-stamp-photo-box";

      const img = document.createElement("img");
      img.className = "pm-stamp-photo";
      if (issue.featuredPhotoUrl) img.src = issue.featuredPhotoUrl;
      img.alt = issue.cityName;
      img.decoding = "async";
      img.loading = "eager";
      img.draggable = false;
      if (issue.featuredPhotoUrl) photoBox.appendChild(img);
      else {
        Object.assign(photoBox.style, {
          backgroundColor: "#395471",
          display: "grid",
          placeItems: "center",
          fontSize: "19px",
          fontFamily: "Georgia,serif",
          color: "white",
        });
        photoBox.textContent = issue.cityName.slice(0, 2).toUpperCase();
      }
      frameEl.appendChild(photoBox);

      const pillEl = document.createElement("div");
      pillEl.className = "pm-stamp-pill";
      const citySpan = document.createElement("span");
      citySpan.textContent = issue.cityName;
      const dotSpan = document.createElement("span");
      dotSpan.className = "pm-stamp-dot";
      dotSpan.textContent = "·";
      const countSpan = document.createElement("span");
      countSpan.textContent = String(Math.max(1, issue.memoryCount));

      pillEl.appendChild(citySpan);
      pillEl.appendChild(dotSpan);
      pillEl.appendChild(countSpan);

      innerEl.appendChild(frameEl);
      innerEl.appendChild(pillEl);
      rootEl.appendChild(innerEl);
      layer.appendChild(rootEl);

      rootEl.dataset.issue = issue.id;

      return {
        issue,
        rootEl,
        innerEl,
        frameEl,
        pillEl,
      };
    });

    markersRef.current = nextRecords;
    cameraRef.current.dirty = true;
  }, [issues]);

  // Main 60fps Canvas 3D Globe Engine + Touch/Pointer Physics
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const surface = canvas.parentElement!;
    const gpu = createSphereGPU(canvas, () => {
      cameraRef.current.dirty = true;
    });
    let usingGPU = false;
    let rafId = 0;
    let disposed = false;
    let width = window.innerWidth || 402;
    let height = window.innerHeight || 874;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const tileCache = new Map<string, CachedTile>();
    const inflightByKind = { sat: 0, lbl: 0 };
    let useCounter = 0;

    const resize = () => {
      width = canvas.clientWidth || window.innerWidth || 402;
      height = canvas.clientHeight || window.innerHeight || 874;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      cameraRef.current.dirty = true;
    };
    resize();
    window.addEventListener("resize", resize);

    const evictCacheIfNeeded = () => {
      if (tileCache.size <= MAX_CACHE_TILES) return;
      const entries = Array.from(tileCache.values())
        .filter((t) => t.status !== "loading" && !t.key.startsWith("sat:2/")) // Keep z=2 global satellite base forever
        .sort((a, b) => a.lastUsed - b.lastUsed);
      const toRemove = tileCache.size - MAX_CACHE_TILES + 20;
      for (let i = 0; i < Math.min(toRemove, entries.length); i++) {
        const tile = entries[i];
        if (tile.img) gpu?.release(tile.img);
        tileCache.delete(tile.key);
      }
    };

    const requestTile = (
      kind: "sat" | "lbl",
      z: number,
      x: number,
      y: number,
    ): HTMLImageElement | null => {
      const n = 1 << z;
      const wx = ((x % n) + n) % n;
      if (y < 0 || y >= n) return null;
      const key = `${kind}:${z}/${wx}/${y}`;
      const existing = tileCache.get(key);
      if (existing) {
        existing.lastUsed = ++useCounter;
        return existing.status === "loaded" ? existing.img : null;
      }

      if (z > 2 && inflightByKind[kind] >= MAX_INFLIGHT_PER_LAYER) {
        return null;
      }

      const entry: CachedTile = {
        key,
        img: null,
        status: "loading",
        lastUsed: ++useCounter,
      };
      tileCache.set(key, entry);
      evictCacheIfNeeded();

      const img = new Image();
      img.crossOrigin = "anonymous";
      img.decoding = "async";
      inflightByKind[kind]++;

      img.onload = () => {
        inflightByKind[kind] = Math.max(0, inflightByKind[kind] - 1);
        if (disposed) return;
        entry.img = img;
        entry.status = "loaded";
        cameraRef.current.dirty = true;
      };
      img.onerror = () => {
        inflightByKind[kind] = Math.max(0, inflightByKind[kind] - 1);
        entry.status = "error";
        if (!disposed) {
          cameraRef.current.dirty = true;
        }
      };

      img.src =
        kind === "sat" ? esriTileUrl(z, wx, y) : esriLabelTileUrl(z, wx, y);

      return null;
    };

    // Resolve best available loaded tile (exact or parent fallback) while requesting target
    const getTileWithFallback = (
      kind: "sat" | "lbl",
      z: number,
      x: number,
      y: number,
    ): {
      img: HTMLImageElement;
      uMin: number;
      vMin: number;
      uMax: number;
      vMax: number;
    } | null => {
      const exact = requestTile(kind, z, x, y);
      if (exact && exact.naturalWidth > 0) {
        return {
          img: exact,
          uMin: 0,
          vMin: 0,
          uMax: exact.naturalWidth,
          vMax: exact.naturalHeight,
        };
      }

      // Walk up parent tiles so we never show blank squares during zoom/spin
      let pz = z - 1;
      let px = x >> 1;
      let py = y >> 1;
      let subX = x & 1;
      let subY = y & 1;
      let scale = 2;

      while (pz >= 2) {
        const n = 1 << pz;
        const wx = ((px % n) + n) % n;
        const parent = tileCache.get(`${kind}:${pz}/${wx}/${py}`);
        if (
          parent &&
          parent.status === "loaded" &&
          parent.img &&
          parent.img.naturalWidth > 0
        ) {
          parent.lastUsed = ++useCounter;
          const iw = parent.img.naturalWidth;
          const ih = parent.img.naturalHeight;
          const frac = 1 / scale;
          const u0 = subX * frac * iw;
          const v0 = subY * frac * ih;
          return {
            img: parent.img,
            uMin: u0,
            vMin: v0,
            uMax: u0 + frac * iw,
            vMax: v0 + frac * ih,
          };
        }
        subX = (px & 1) * scale + subX;
        subY = (py & 1) * scale + subY;
        scale *= 2;
        pz--;
        px >>= 1;
        py >>= 1;
      }

      return null;
    };

    // Preload all 16 z=2 satellite world tiles immediately so Earth renders instantaneously
    for (let tx = 0; tx < 4; tx++) {
      for (let ty = 0; ty < 4; ty++) {
        requestTile("sat", 2, tx, ty);
      }
    }

    // Projection math: Orthographic 3D sphere + seamless Mercator transition for street zoom
    const getGlobeRadius = (zoom: number): number => {
      const worldSize = 256 * Math.pow(2, zoom);
      // Scale slightly for dramatic hero Earth presence at orbital zooms
      const tabletScale = clamp(Math.min(width, height) / 410, 1, 1.65);
      return (
        (worldSize / (2 * Math.PI)) *
        1.12 *
        (1 + (tabletScale - 1) * (1 - smoothstep(2, 4.1, zoom)))
      );
    };

    const projectOrtho = (
      lat: number,
      lon: number,
      cLatRad: number,
      cLonRad: number,
      sinCLat: number,
      cosCLat: number,
      cx: number,
      cy: number,
      R: number,
    ) => {
      const latRad = lat * DEG2RAD;
      const dLon = lon * DEG2RAD - cLonRad;
      const cosLat = Math.cos(latRad);
      const sinLat = Math.sin(latRad);
      const cosDLon = Math.cos(dLon);
      const z3d = sinCLat * sinLat + cosCLat * cosLat * cosDLon;
      const x3d = cosLat * Math.sin(dLon);
      const y3d = cosCLat * sinLat - sinCLat * cosLat * cosDLon;
      return {
        x: cx + x3d * R,
        y: cy - y3d * R,
        z3d,
      };
    };

    const projectMercator = (
      lat: number,
      lon: number,
      cLat: number,
      cLon: number,
      zoom: number,
      cx: number,
      cy: number,
    ) => {
      const worldSize = 256 * Math.pow(2, zoom);
      let dMx = lon2mercX(lon) - lon2mercX(cLon);
      if (dMx > 0.5) dMx -= 1;
      if (dMx < -0.5) dMx += 1;
      const dMy = lat2mercY(lat) - lat2mercY(cLat);
      return {
        x: cx + dMx * worldSize,
        y: cy + dMy * worldSize,
      };
    };

    const renderSphereLayer = (
      kind: "sat" | "lbl",
      tz: number,
      opacity: number,
      cLatRad: number,
      cLonRad: number,
      sinCLat: number,
      cosCLat: number,
      cx: number,
      cy: number,
      R: number,
    ) => {
      const n = 1 << tz;
      const subdiv = tz <= 2 ? 4 : tz === 3 ? 3 : 2;
      const prevAlpha = ctx.globalAlpha;
      ctx.globalAlpha = opacity;

      for (let tx = 0; tx < n; tx++) {
        const lonW = tile2lon(tx, tz);
        const lonE = tile2lon(tx + 1, tz);
        const lonMid = (lonW + lonE) * 0.5;

        for (let ty = 0; ty < n; ty++) {
          const latN = tile2lat(ty, tz);
          const latS = tile2lat(ty + 1, tz);
          const latMid = (latN + latS) * 0.5;

          // Quick tile-center hemisphere cull
          const centerProj = projectOrtho(
            latMid,
            lonMid,
            cLatRad,
            cLonRad,
            sinCLat,
            cosCLat,
            cx,
            cy,
            R,
          );
          const tileCullThreshold = tz <= 2 ? -0.62 : tz === 3 ? -0.32 : -0.18;
          if (centerProj.z3d < tileCullThreshold) continue;

          // Rough screen bounding cull when zoomed in closer
          const maxTileSpan = ((R * Math.PI) / n) * 2.2;
          if (
            centerProj.x + maxTileSpan < -40 ||
            centerProj.x - maxTileSpan > width + 40 ||
            centerProj.y + maxTileSpan < -40 ||
            centerProj.y - maxTileSpan > height + 40
          ) {
            continue;
          }

          const resolved = getTileWithFallback(kind, tz, tx, ty);
          if (!resolved) continue;

          const { img, uMin, vMin, uMax, vMax } = resolved;
          // Inset UV slightly by 0.5px on satellite tiles so clip expansion never samples outside image bounds
          const uvInset = kind === "sat" ? 0.5 : 0;
          const u0Base = uMin + uvInset;
          const v0Base = vMin + uvInset;
          const uSpan = Math.max(1, uMax - uMin - uvInset * 2);
          const vSpan = Math.max(1, vMax - vMin - uvInset * 2);

          if (usingGPU && gpu) {
            gpu.draw(
              img,
              tx,
              ty,
              n,
              opacity,
              uMin,
              vMin,
              uMax - uMin,
              vMax - vMin,
            );
            continue;
          }
          // Precompute grid vertices in Mercator-linear tile space
          const cols = subdiv + 1;
          const ptsX = new Float32Array(cols * cols);
          const ptsY = new Float32Array(cols * cols);
          const ptsZ = new Float32Array(cols * cols);
          const ptsU = new Float32Array(cols * cols);
          const ptsV = new Float32Array(cols * cols);

          for (let j = 0; j <= subdiv; j++) {
            const vf = j / subdiv;
            const tyFrac = ty + vf;
            // Close the polar caps smoothly on top/bottom satellite rows so no dark hole appears at ±85°..90°
            let lat = tile2lat(tyFrac, tz);
            if (kind === "sat" && ty === 0 && j === 0) {
              lat = 89.92;
            } else if (kind === "sat" && ty === n - 1 && j === subdiv) {
              lat = -89.92;
            }
            const vCoord = v0Base + vf * vSpan;
            for (let i = 0; i <= subdiv; i++) {
              const uf = i / subdiv;
              const lon = tile2lon(tx + uf, tz);
              const idx = j * cols + i;
              const p = projectOrtho(
                lat,
                lon,
                cLatRad,
                cLonRad,
                sinCLat,
                cosCLat,
                cx,
                cy,
                R,
              );
              ptsX[idx] = p.x;
              ptsY[idx] = p.y;
              ptsZ[idx] = p.z3d;
              ptsU[idx] = u0Base + uf * uSpan;
              ptsV[idx] = vCoord;
            }
          }

          for (let j = 0; j < subdiv; j++) {
            for (let i = 0; i < subdiv; i++) {
              const i00 = j * cols + i;
              const i10 = i00 + 1;
              const i01 = i00 + cols;
              const i11 = i01 + 1;

              // Skip cells wholly behind the globe horizon
              if (
                ptsZ[i00] < -0.04 &&
                ptsZ[i10] < -0.04 &&
                ptsZ[i01] < -0.04 &&
                ptsZ[i11] < -0.04
              ) {
                continue;
              }

              drawTexturedTriangle(
                ctx,
                img,
                ptsU[i00],
                ptsV[i00],
                ptsU[i10],
                ptsV[i10],
                ptsU[i11],
                ptsV[i11],
                ptsX[i00],
                ptsY[i00],
                ptsX[i10],
                ptsY[i10],
                ptsX[i11],
                ptsY[i11],
              );
              drawTexturedTriangle(
                ctx,
                img,
                ptsU[i00],
                ptsV[i00],
                ptsU[i11],
                ptsV[i11],
                ptsU[i01],
                ptsV[i01],
                ptsX[i00],
                ptsY[i00],
                ptsX[i11],
                ptsY[i11],
                ptsX[i01],
                ptsY[i01],
              );
            }
          }
        }
      }

      ctx.globalAlpha = prevAlpha;
    };

    const renderMercatorLayer = (
      kind: "sat" | "lbl",
      cLat: number,
      cLon: number,
      zoom: number,
      opacity: number,
      cx: number,
      cy: number,
    ) => {
      const tz = clamp(Math.round(zoom + 0.35), 2, 17);
      const n = 1 << tz;
      const worldSize = 256 * Math.pow(2, zoom);
      const tileScreenSize = worldSize / n;

      const cMx = lon2mercX(cLon) * worldSize;
      const cMy = lat2mercY(cLat) * worldSize;

      const minTx = Math.floor((cMx - cx) / tileScreenSize) - 1;
      const maxTx = Math.ceil((cMx + (width - cx)) / tileScreenSize) + 1;
      const minTy = clamp(
        Math.floor((cMy - cy) / tileScreenSize) - 1,
        0,
        n - 1,
      );
      const maxTy = clamp(
        Math.ceil((cMy + (height - cy)) / tileScreenSize) + 1,
        0,
        n - 1,
      );

      const prevAlpha = ctx.globalAlpha;
      ctx.globalAlpha = opacity;

      for (let tx = minTx; tx <= maxTx; tx++) {
        for (let ty = minTy; ty <= maxTy; ty++) {
          const resolved = getTileWithFallback(kind, tz, tx, ty);
          if (!resolved) continue;
          const dx = cx + tx * tileScreenSize - cMx;
          const dy = cy + ty * tileScreenSize - cMy;
          const { img, uMin, vMin, uMax, vMax } = resolved;
          ctx.drawImage(
            img,
            uMin,
            vMin,
            uMax - uMin,
            vMax - vMin,
            dx - 0.35,
            dy - 0.35,
            tileScreenSize + 0.7,
            tileScreenSize + 0.7,
          );
        }
      }

      ctx.globalAlpha = prevAlpha;
    };

    const updateMarkers = (
      cLat: number,
      cLon: number,
      zoom: number,
      cx: number,
      cy: number,
      R: number,
      tMerc: number,
    ) => {
      const cLatRad = cLat * DEG2RAD;
      const cLonRad = cLon * DEG2RAD;
      const sinCLat = Math.sin(cLatRad);
      const cosCLat = Math.cos(cLatRad);
      const maxRadius = Math.max(120, Math.min(width, height) * 0.46);

      for (const rec of markersRef.current) {
        const { issue, rootEl, innerEl, frameEl, pillEl } = rec;

        const ortho = projectOrtho(
          issue.lat,
          issue.lon,
          cLatRad,
          cLonRad,
          sinCLat,
          cosCLat,
          cx,
          cy,
          R,
        );
        const merc = projectMercator(
          issue.lat,
          issue.lon,
          cLat,
          cLon,
          zoom,
          cx,
          cy,
        );

        const sx = ortho.x * (1 - tMerc) + merc.x * tMerc;
        const sy = ortho.y * (1 - tMerc) + merc.y * tMerc;

        let opacity = 1;
        if (tMerc < 0.98) {
          const horizonFade = clamp((ortho.z3d - 0.22) / 0.26, 0, 1);
          opacity = horizonFade * (1 - tMerc) + tMerc;
        }

        const offscreen =
          sx < -120 || sx > width + 120 || sy < -140 || sy > height + 140;

        if (opacity <= 0.02 || offscreen) {
          rootEl.style.opacity = "0";
          rootEl.style.pointerEvents = "none";
          continue;
        }

        const dist = Math.hypot(sx - cx, sy - cy);
        const t = clamp(1 - dist / maxRadius, 0, 1);
        const eased = t * t * (3 - 2 * t);

        const scale = centerReactiveRef.current
          ? 0.76 + (1.05 - 0.76) * eased
          : 0.92;

        rootEl.style.opacity = opacity.toFixed(3);
        rootEl.style.pointerEvents = opacity > 0.28 ? "auto" : "none";
        rootEl.style.zIndex = String(Math.round(10 + eased * 90));
        rootEl.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
        innerEl.style.transform = `scale(${scale.toFixed(3)})`;

        const centered = centerReactiveRef.current && eased > 0.62;
        if (centered) {
          frameEl.classList.add("is-centered");
          pillEl.classList.add("is-centered");
        } else {
          frameEl.classList.remove("is-centered");
          pillEl.classList.remove("is-centered");
        }
      }
    };

    const renderFrame = () => {
      const cam = cameraRef.current;
      const cx = width / 2;
      const cy = height / 2;
      const R = getGlobeRadius(cam.zoom);
      const tMerc = smoothstep(4.2, 5.1, cam.zoom);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);

      const cLatRad = cam.lat * DEG2RAD;
      const cLonRad = cam.lon * DEG2RAD;
      const sinCLat = Math.sin(cLatRad);
      const cosCLat = Math.cos(cLatRad);

      usingGPU =
        gpu?.begin(sinCLat, cosCLat, cLonRad, R / cx, R / cy, tMerc < 0.99) ??
        false;
      const lblOpacity = labelDensityRef.current === "minimal" ? 0.55 : 0.95;
      const showLabels =
        labelDensityRef.current === "minimal"
          ? cam.zoom >= 2.8
          : cam.zoom >= 1.35;

      // 1. 3D Spherical Earth pass (orbital to regional zoom)
      if (tMerc < 0.99) {
        // Outer atmospheric blue-silver halo
        const haloOuter = R * 1.19;
        const halo = ctx.createRadialGradient(
          cx,
          cy,
          R * 0.94,
          cx,
          cy,
          haloOuter,
        );
        halo.addColorStop(0, "rgba(104, 168, 255, 0.38)");
        halo.addColorStop(0.32, "rgba(64, 126, 222, 0.18)");
        halo.addColorStop(0.7, "rgba(32, 74, 150, 0.05)");
        halo.addColorStop(1, "rgba(5, 8, 17, 0)");
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(cx, cy, haloOuter, 0, Math.PI * 2);
        if (usingGPU) {
          ctx.moveTo(cx + R, cy);
          ctx.arc(cx, cy, R, 0, Math.PI * 2);
        }
        ctx.fill("evenodd");

        // Clip cleanly to the Earth sphere disc
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.clip();

        // Deep opaque ocean base so stars never show through the Earth
        if (!usingGPU) {
          const oceanGrad = ctx.createRadialGradient(
            cx - R * 0.24,
            cy - R * 0.24,
            R * 0.08,
            cx,
            cy,
            R,
          );
          oceanGrad.addColorStop(0, "#12325C");
          oceanGrad.addColorStop(0.65, "#0A1E3D");
          oceanGrad.addColorStop(1, "#051024");
          ctx.fillStyle = oceanGrad;
          ctx.fillRect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);
        }
        // Live Esri World Imagery satellite tiles mapped onto the 3D sphere
        const satTz = clamp(Math.round(cam.zoom + 0.55), 2, 5);
        renderSphereLayer(
          "sat",
          satTz,
          1,
          cLatRad,
          cLonRad,
          sinCLat,
          cosCLat,
          cx,
          cy,
          R,
        );

        // Volumetric 3D limb darkening & subtle sunlit highlight
        const shadeGrad = ctx.createRadialGradient(
          cx - R * 0.26,
          cy - R * 0.28,
          R * 0.12,
          cx,
          cy,
          R,
        );
        shadeGrad.addColorStop(0, "rgba(255, 255, 255, 0.06)");
        shadeGrad.addColorStop(0.58, "rgba(0, 0, 0, 0)");
        shadeGrad.addColorStop(0.88, "rgba(3, 10, 26, 0.28)");
        shadeGrad.addColorStop(1, "rgba(2, 6, 18, 0.55)");
        ctx.fillStyle = shadeGrad;
        ctx.fillRect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);

        // Crisp atmospheric inner rim scatter
        const rimGrad = ctx.createRadialGradient(cx, cy, R * 0.86, cx, cy, R);
        rimGrad.addColorStop(0, "rgba(120, 185, 255, 0)");
        rimGrad.addColorStop(0.84, "rgba(120, 185, 255, 0.14)");
        rimGrad.addColorStop(1, "rgba(176, 218, 255, 0.42)");
        ctx.fillStyle = rimGrad;
        ctx.fillRect(cx - R - 2, cy - R - 2, R * 2 + 4, R * 2 + 4);

        // Live Carto white city/country/landmark labels on the 3D sphere
        if (showLabels) {
          const lblTz = clamp(Math.round(cam.zoom + 0.45), 2, 5);
          renderSphereLayer(
            "lbl",
            lblTz,
            lblOpacity,
            cLatRad,
            cLonRad,
            sinCLat,
            cosCLat,
            cx,
            cy,
            R,
          );
        }

        ctx.restore();
      }

      // 2. Seamless high-resolution Mercator satellite & street pass (regional to street zoom)
      if (tMerc > 0.01) {
        if (tMerc >= 0.99) {
          ctx.fillStyle = "#081529";
          ctx.fillRect(0, 0, width, height);
        }
        renderMercatorLayer("sat", cam.lat, cam.lon, cam.zoom, tMerc, cx, cy);
        if (showLabels) {
          renderMercatorLayer(
            "lbl",
            cam.lat,
            cam.lon,
            cam.zoom,
            tMerc * lblOpacity,
            cx,
            cy,
          );
        }
      }

      // 3. Position & center-scale perforated postage-stamp markers
      updateMarkers(cam.lat, cam.lon, cam.zoom, cx, cy, R, tMerc);
    };

    // Frame-rate independent physics + animation loop
    let lastTs = performance.now();
    const tick = (now: number) => {
      if (disposed) return;
      const dt = Math.min(48, Math.max(4, now - lastTs));
      lastTs = now;
      const cam = cameraRef.current;

      // Active flyTo animation
      if (cam.flyAnim) {
        const anim = cam.flyAnim;
        const p = clamp((now - anim.startTime) / anim.duration, 0, 1);
        // A gentler center speed prevents a large jump on long flights.
        const e = p * p * (3 - 2 * p);

        cam.lat = anim.fromLat + (anim.toLat - anim.fromLat) * e;
        cam.lon = normalizeLon(
          anim.fromLon + shortestLonDelta(anim.fromLon, anim.toLon) * e,
        );

        // Smooth quadratic Bezier zoom arc (fromZoom -> midZoom -> toZoom)
        const inv = 1 - e;
        cam.zoom =
          inv * inv * anim.fromZoom +
          2 * inv * e * anim.midZoom +
          e * e * anim.toZoom;

        cam.dirty = true;
        if (p >= 1) {
          cam.lat = anim.toLat;
          cam.lon = anim.toLon;
          cam.zoom = anim.toZoom;
          cam.flyAnim = null;
        }
      }

      // Active smooth zoom button animation
      if (cam.zoomAnim) {
        const zAnim = cam.zoomAnim;
        const p = clamp((now - zAnim.startTime) / zAnim.duration, 0, 1);
        // Smooth ease-out cubic
        const e = 1 - Math.pow(1 - p, 3);
        cam.zoom = zAnim.fromZoom + (zAnim.toZoom - zAnim.fromZoom) * e;
        cam.dirty = true;
        if (p >= 1) {
          cam.zoom = zAnim.toZoom;
          cam.zoomAnim = null;
        }
      }

      // Inertial glide after drag/swipe release
      if (
        activePointers.size === 0 &&
        !cam.flyAnim &&
        (Math.abs(cam.velLon) > 0.0005 || Math.abs(cam.velLat) > 0.0005)
      ) {
        const frameScale = dt / 16.667;
        cam.lon = normalizeLon(cam.lon + cam.velLon * frameScale);
        cam.lat = clamp(cam.lat + cam.velLat * frameScale, -82, 82);
        cam.velLon *= Math.pow(0.968, frameScale);
        cam.velLat *= Math.pow(0.917, frameScale);
        if (Math.abs(cam.velLon) < 0.009 && Math.abs(cam.velLat) < 0.009) {
          cam.velLon = 0;
          cam.velLat = 0;
        }
        cam.dirty = true;
      }

      if (cam.dirty) {
        cam.dirty = false;
        renderFrame();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    // Smooth single-finger drag + inertia AND two-finger pinch-to-zoom
    const activePointers = new Map<number, { x: number; y: number }>();
    let lastDragX = 0;
    let lastDragY = 0;
    let lastDragTime = 0;
    let pinchStartDist = 0;
    let pinchStartZoom = 1.95;

    const getDegPerPixel = (
      zoom: number,
      lat: number,
    ): { lonDpp: number; latDpp: number } => {
      const tMerc = smoothstep(4.2, 5.1, zoom);
      const R = getGlobeRadius(zoom);
      const orthoLatDpp = RAD2DEG / R;
      const orthoLonDpp = orthoLatDpp / Math.max(0.28, Math.cos(lat * DEG2RAD));
      const worldSize = 256 * Math.pow(2, zoom);
      const mercLonDpp = 360 / worldSize;
      const mercLatDpp = mercLonDpp * Math.max(0.25, Math.cos(lat * DEG2RAD));
      return {
        lonDpp: orthoLonDpp * (1 - tMerc) + mercLonDpp * tMerc,
        latDpp: orthoLatDpp * (1 - tMerc) + mercLatDpp * tMerc,
      };
    };

    // Delegate both stamps and the map to one gesture surface. A drag can
    // begin on a pin, and a second finger always cancels the pending tap.
    let tap: { id: string; x: number; y: number } | null = null;
    const onPointerDown = (e: PointerEvent) => {
      surface.setPointerCapture?.(e.pointerId);
      const hit = (e.target as Element).closest<HTMLElement>("[data-issue]")
        ?.dataset.issue;
      tap =
        hit && !activePointers.size
          ? { id: hit, x: e.clientX, y: e.clientY }
          : null;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const cam = cameraRef.current;
      cam.flyAnim = null;
      cam.zoomAnim = null;
      cam.velLat = 0;
      cam.velLon = 0;

      if (activePointers.size === 1) {
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        lastDragTime = e.timeStamp;
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        pinchStartDist = Math.max(
          10,
          Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
        );
        pinchStartZoom = cam.zoom;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!activePointers.has(e.pointerId)) return;
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (tap) {
        if (Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 8) return;
        tap = null;
      }
      const cam = cameraRef.current;

      if (activePointers.size === 1) {
        const now = e.timeStamp;
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        const dt = Math.max(4, now - lastDragTime);
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        lastDragTime = now;

        const { lonDpp, latDpp } = getDegPerPixel(cam.zoom, cam.lat);
        const dLon = -dx * lonDpp;
        const dLat = dy * latDpp;

        cam.lon = normalizeLon(cam.lon + dLon);
        cam.lat = clamp(cam.lat + dLat, -82, 82);

        // Exponentially smoothed velocity (deg per 16.6ms frame) for silky flick inertia
        const instVelLon = (dLon / dt) * 16.667;
        const instVelLat = (dLat / dt) * 16.667;
        cam.velLon = cam.velLon * 0.55 + instVelLon * 0.45;
        cam.velLat = cam.velLat * 0.55 + instVelLat * 0.45;
        cam.dirty = true;
      } else if (activePointers.size === 2) {
        const pts = Array.from(activePointers.values());
        const dist = Math.max(
          10,
          Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
        );
        const scaleRatio = dist / pinchStartDist;
        cam.zoom = clamp(
          pinchStartZoom + Math.log2(scaleRatio),
          MIN_ZOOM,
          MAX_ZOOM,
        );
        cam.velLat = 0;
        cam.velLon = 0;
        cam.dirty = true;
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!activePointers.delete(e.pointerId)) return;
      const target = tap;
      tap = null;
      if (
        target &&
        e.type === "pointerup" &&
        Math.hypot(e.clientX - target.x, e.clientY - target.y) < 8
      ) {
        onSelectIssueRef.current(target.id);
      }
      if (activePointers.size === 1) {
        const remaining = Array.from(activePointers.values())[0];
        lastDragX = remaining.x;
        lastDragY = remaining.y;
        lastDragTime = e.timeStamp;
      } else if (activePointers.size === 0) {
        // Dampen inertia if finger paused before lifting
        if (
          e.type === "pointercancel" ||
          e.timeStamp - lastDragTime > 80 ||
          window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ) {
          cameraRef.current.velLat = 0;
          cameraRef.current.velLon = 0;
        } else {
          cameraRef.current.velLon = clamp(cameraRef.current.velLon, -7.5, 7.5);
          cameraRef.current.velLat = clamp(cameraRef.current.velLat, -4.5, 4.5);
        }
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const cam = cameraRef.current;
      cam.flyAnim = null;
      cam.zoomAnim = null;
      cam.zoom = clamp(cam.zoom - e.deltaY * 0.003, MIN_ZOOM, MAX_ZOOM);
      cam.dirty = true;
    };

    surface.addEventListener("pointerdown", onPointerDown);
    surface.addEventListener("pointermove", onPointerMove);
    surface.addEventListener("pointerup", onPointerUp);
    surface.addEventListener("pointercancel", onPointerUp);
    surface.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      disposed = true;
      gpu?.dispose();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", resize);
      surface.removeEventListener("pointerdown", onPointerDown);
      surface.removeEventListener("pointermove", onPointerMove);
      surface.removeEventListener("pointerup", onPointerUp);
      surface.removeEventListener("pointercancel", onPointerUp);
      surface.removeEventListener("wheel", onWheel);
    };
  }, []);

  return (
    <div className="pm-globe-root">
      <style>{GLOBE_STYLES_CSS}</style>

      {/* Starlit midnight cosmos behind the 3D Earth */}
      <svg
        className="pm-starfield"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        {stars.map((s) => (
          <circle
            key={s.id}
            cx={s.cx}
            cy={s.cy}
            r={s.r * 0.14}
            fill="#FFFFFF"
            opacity={s.opacity}
          />
        ))}
      </svg>

      {/* 60fps Hardware-Composited 3D Satellite Earth Canvas */}
      <canvas
        ref={canvasRef}
        className="pm-globe-canvas"
        aria-label="Interactive 3D Earth globe"
      />

      {/* Perforated White Postage-Stamp Pins Overlay */}
      <div ref={markersLayerRef} className="pm-markers-layer" />
    </div>
  );
}
