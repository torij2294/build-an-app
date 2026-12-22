import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import { Image } from "expo-image";
import Svg, { Circle, Defs, RadialGradient, Stop } from "react-native-svg";
import { PostageStamp } from "@/components/postage-stamp";
import { colors } from "@/theme";
import type { MapLibreGlobeDomProps } from "./maplibre-globe-dom";

const DEG2RAD = Math.PI / 180;
const MIN_ZOOM = 1.0;
const MAX_ZOOM = 5.5;

function clamp(v: number, min: number, max: number) {
  return Math.max(min, Math.min(max, v));
}

function normalizeLon(lon: number) {
  let l = ((((lon + 180) % 360) + 360) % 360) - 180;
  if (l === -180 && lon > 0) l = 180;
  return l;
}

function shortestLonDelta(fromLon: number, toLon: number) {
  let d = normalizeLon(toLon) - normalizeLon(fromLon);
  if (d > 180) d -= 360;
  if (d < -180) d += 360;
  return d;
}

function projectOrtho(
  lat: number,
  lon: number,
  cLat: number,
  cLon: number,
  cx: number,
  cy: number,
  R: number,
) {
  const phi = lat * DEG2RAD;
  const lam = lon * DEG2RAD;
  const phi0 = cLat * DEG2RAD;
  const lam0 = cLon * DEG2RAD;
  const dLam = lam - lam0;
  const cosC =
    Math.sin(phi0) * Math.sin(phi) +
    Math.cos(phi0) * Math.cos(phi) * Math.cos(dLam);
  const x = cx + R * Math.cos(phi) * Math.sin(dLam);
  const y =
    cy -
    R *
      (Math.cos(phi0) * Math.sin(phi) -
        Math.sin(phi0) * Math.cos(phi) * Math.cos(dLam));
  return { x, y, cosC };
}

function lonToTileFloatX(lon: number, z: number) {
  return ((normalizeLon(lon) + 180) / 360) * Math.pow(2, z);
}

function latToTileFloatY(lat: number, z: number) {
  const clamped = clamp(lat, -85, 85) * DEG2RAD;
  return (
    ((1 - Math.log(Math.tan(clamped) + 1 / Math.cos(clamped)) / Math.PI) / 2) *
    Math.pow(2, z)
  );
}

// Keep native image sizes fixed while moving the whole grid. Individual tile
// identities survive crossings, including the longitude wrap at the date line.
const TILE_SIZE = 192;
const SPHERE_RADIUS = TILE_SIZE * 1.1;
const Stamp = React.memo(PostageStamp);

const TileGrid = React.memo(function TileGrid({
  level,
  column,
  row,
  labels,
}: {
  level: number;
  column: number;
  row: number;
  labels: boolean;
}) {
  const count = 2 ** level;
  const cells = [];
  for (let dy = -2; dy <= 2; dy++) {
    const y = row + dy;
    if (y < 0 || y >= count) continue;
    for (let dx = -2; dx <= 2; dx++) {
      const x = (((column + dx) % count) + count) % count;
      const id = `${level}/${y}/${x}`;
      // At level two the fifth column repeats the first.
      const key = count === 4 && dx === 2 ? id + "/repeat" : id;
      const offset = { left: (dx + 2) * TILE_SIZE, top: (dy + 2) * TILE_SIZE };
      cells.push(
        <View key={key} style={[styles.tile, offset]}>
          <Image
            source={{
              uri: `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/${id}`,
            }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
          />
          {labels && (
            <Image
              source={{
                uri: `https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/${id}`,
              }}
              style={[StyleSheet.absoluteFill, styles.tileLabel]}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          )}
        </View>,
      );
    }
  }
  return <>{cells}</>;
});

type Camera = { lat: number; lon: number; zoom: number };

/**
 * 100% Native Android 3D Satellite Globe Renderer.
 * Zero Chromium WebView / zero Android 15 SwiftShader GPU crash!
 * Uses live Esri World Imagery + Reference tiles inside an atmospheric 3D clipped sphere,
 * Gesture Handler Pan & Pinch gestures, and center-reactive perforated PostageStamp pins.
 */
export const GlobeRenderer = React.memo(function GlobeRenderer({
  issues,
  flyToTarget,
  zoomCommand,
  centerReactiveStamps = true,
  labelDensity = "rich",
  onSelectIssue,
}: MapLibreGlobeDomProps) {
  const { width, height } = useWindowDimensions();
  const [camera, setCamera] = useState({
    lat: issues[0]?.lat ?? 35.01,
    lon: issues[0]?.lon ?? 135.77,
    zoom: 1.55,
  });

  const camRef = useRef(camera);
  const dragStartRef = useRef({ lat: 35, lon: 135 });
  const motionRef = useRef({
    x: 0,
    y: 0,
    time: 0,
    vx: 0,
    vy: 0,
    pinched: false,
  });
  const pinchStartZoomRef = useRef(1.55);
  const frameRef = useRef<number | null>(null);
  const cancelFrame = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
  }, []);

  useEffect(() => cancelFrame, [cancelFrame]);

  // Merge simultaneous pan/pinch samples before committing React state.
  const updateGesture = useCallback((change: Partial<Camera>) => {
    camRef.current = { ...camRef.current, ...change };
    if (frameRef.current !== null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      setCamera(camRef.current);
    });
  }, []);

  const startGlide = useCallback(
    (vx: number, vy: number) => {
      const degPerPx = 0.34 / Math.max(0.8, camRef.current.zoom);
      let lonSpeed = clamp(-vx * degPerPx, -540, 540);
      let latSpeed = clamp(vy * degPerPx, -130, 130);
      if (Math.abs(vy) < Math.abs(vx) * 0.12) latSpeed = 0;
      if (Math.hypot(vx, vy) < 65) return;

      // Replace the pending drag frame with a glide from that exact pose. Use
      // integrated exponential decay so a 60 Hz and a 120 Hz flick travel equally.
      cancelFrame();
      let previous: number | undefined;
      const tick = (now: number) => {
        const dt = clamp(now - (previous ?? now), 0, 50) / 1000;
        previous = now;
        const spin = Math.exp(-dt / 0.5);
        const tilt = Math.exp(-dt / 0.18);
        const { lat, lon, zoom } = camRef.current;
        const next = {
          lon: normalizeLon(lon + lonSpeed * 0.5 * (1 - spin)),
          lat: clamp(lat + latSpeed * 0.18 * (1 - tilt), -75, 75),
          zoom,
        };
        lonSpeed *= spin;
        latSpeed *= tilt;
        camRef.current = next;
        setCamera(next);
        frameRef.current =
          Math.hypot(lonSpeed, latSpeed) > 0.7
            ? requestAnimationFrame(tick)
            : null;
      };
      frameRef.current = requestAnimationFrame(tick);
    },
    [cancelFrame],
  );

  const animateCameraTo = useCallback(
    (toLat: number, toLon: number, toZoom: number) => {
      cancelFrame();
      const start = camRef.current;
      const dLon = shortestLonDelta(start.lon, toLon);
      const dLat = clamp(toLat, -75, 75) - start.lat;
      const dZoom = clamp(toZoom, MIN_ZOOM, MAX_ZOOM) - start.zoom;
      const duration = Math.min(800, 300 + Math.hypot(dLon, dLat) * 4);
      let began: number | undefined;

      const tick = (now: number) => {
        began ??= now;
        const t = clamp((now - began) / duration, 0, 1);
        const ease = t * t * (3 - 2 * t);
        const next = {
          lat: start.lat + dLat * ease,
          lon: normalizeLon(start.lon + dLon * ease),
          zoom: start.zoom + dZoom * ease,
        };
        camRef.current = next;
        setCamera(next);
        frameRef.current = t < 1 ? requestAnimationFrame(tick) : null;
      };
      frameRef.current = requestAnimationFrame(tick);
    },
    [cancelFrame],
  );

  useEffect(() => {
    if (!flyToTarget) return;
    const mappedZoom = flyToTarget.zoom
      ? clamp(flyToTarget.zoom * 0.72, MIN_ZOOM, MAX_ZOOM)
      : 2.3;
    animateCameraTo(flyToTarget.lat, flyToTarget.lon, mappedZoom);
  }, [flyToTarget, animateCameraTo]);

  useEffect(() => {
    if (!zoomCommand) return;
    const nextZoom = clamp(
      camRef.current.zoom + zoomCommand.delta * 0.55,
      MIN_ZOOM,
      MAX_ZOOM,
    );
    animateCameraTo(camRef.current.lat, camRef.current.lon, nextZoom);
  }, [zoomCommand, animateCameraTo]);

  const panGesture = useMemo(
    () =>
      Gesture.Pan()
        .runOnJS(true)
        .onBegin(() => {
          cancelFrame();
          motionRef.current = {
            x: 0,
            y: 0,
            time: performance.now(),
            vx: 0,
            vy: 0,
            pinched: false,
          };
          dragStartRef.current = {
            lat: camRef.current.lat,
            lon: camRef.current.lon,
          };
        })
        .onUpdate((e) => {
          const sample = motionRef.current;
          const dx = e.translationX - sample.x;
          const dy = e.translationY - sample.y;
          if (Math.hypot(dx, dy) >= 0.75) {
            const now = performance.now();
            const dt = Math.max(8, now - sample.time) / 1000;
            sample.x = e.translationX;
            sample.y = e.translationY;
            sample.time = now;
            sample.vx = e.velocityX || dx / dt;
            sample.vy = e.velocityY || dy / dt;
          }
          const degPerPx = 0.34 / Math.max(0.8, camRef.current.zoom);
          updateGesture({
            lon: normalizeLon(
              dragStartRef.current.lon - e.translationX * degPerPx,
            ),
            lat: clamp(
              dragStartRef.current.lat + e.translationY * degPerPx,
              -75,
              75,
            ),
          });
        })
        .onEnd((e, success) => {
          const sample = motionRef.current;
          // Some Android drivers zero velocity on finger-up. A recent motion
          // sample rescues short flicks, but a pause should always stop the map.
          if (
            !success ||
            sample.pinched ||
            performance.now() - sample.time > 85
          )
            return;
          if (e.velocityX || e.velocityY) startGlide(e.velocityX, e.velocityY);
          else startGlide(sample.vx, sample.vy);
        }),
    [cancelFrame, startGlide, updateGesture],
  );

  const pinchGesture = useMemo(
    () =>
      Gesture.Pinch()
        .runOnJS(true)
        .onBegin(() => {
          cancelFrame();
          motionRef.current.pinched = true;
          pinchStartZoomRef.current = camRef.current.zoom;
        })
        .onUpdate((e) => {
          const next = clamp(
            pinchStartZoomRef.current * e.scale,
            MIN_ZOOM,
            MAX_ZOOM,
          );
          updateGesture({ zoom: next });
        }),
    [cancelFrame, updateGesture],
  );

  const combinedGesture = useMemo(
    () => Gesture.Simultaneous(panGesture, pinchGesture),
    [panGesture, pinchGesture],
  );

  const cx = width / 2;
  const cy = height * 0.49;
  const baseRadius = Math.min(width, height) * 0.43;
  const R = baseRadius * clamp(camera.zoom * 0.78, 0.85, 2.5);
  const sphereScale = R / SPHERE_RADIUS;

  // Live 5x5 Esri World Imagery + Labels tile mosaic with exact fractional sub-tile centering
  const tileZ = clamp(Math.round(camera.zoom + 1.1), 2, 6);
  const maxTiles = Math.pow(2, tileZ);
  const floatTx = lonToTileFloatX(camera.lon, tileZ);
  const floatTy = latToTileFloatY(camera.lat, tileZ);
  const centerTx = Math.floor(floatTx);
  const centerTy = Math.floor(floatTy);
  const fracX = floatTx - centerTx;
  const fracY = floatTy - centerTy;
  // A fractional zoom keeps the map and its pins aligned when the source
  // level changes. Preserve the original framing at the initial 1.55 zoom.
  const gridScale = 2 ** (camera.zoom + 1.45 - tileZ);
  const tilePx = (R / 1.1) * gridScale;

  const stars = useMemo(() => {
    const arr: { id: number; x: number; y: number; r: number; o: number }[] =
      [];
    for (let i = 0; i < 64; i++) {
      arr.push({
        id: i,
        x: (i * 73.1) % 100,
        y: (i * 41.7) % 100,
        r: i % 5 === 0 ? 1.5 : 0.9,
        o: 0.2 + (i % 4) * 0.16,
      });
    }
    return arr;
  }, []);

  const starfield = useMemo(
    () => (
      <Svg
        width={width}
        height={height}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      >
        {stars.map((s) => (
          <Circle
            key={s.id}
            cx={(s.x / 100) * width}
            cy={(s.y / 100) * height}
            r={s.r}
            fill="#FFFFFF"
            opacity={s.o}
          />
        ))}
      </Svg>
    ),
    [stars, width, height],
  );

  const haloRadius = SPHERE_RADIUS * 1.18;
  const halo = useMemo(
    () => (
      <Svg width={haloRadius * 2} height={haloRadius * 2}>
        <Defs>
          <RadialGradient id="androidAtmo" cx="50%" cy="49%" r="54%">
            <Stop offset="0%" stopColor="#2A5EA8" stopOpacity="0.42" />
            <Stop offset="62%" stopColor="#122B56" stopOpacity="0.16" />
            <Stop offset="100%" stopColor="#050811" stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Circle
          cx={haloRadius}
          cy={haloRadius}
          r={haloRadius}
          fill="url(#androidAtmo)"
        />
      </Svg>
    ),
    [haloRadius],
  );

  const shade = useMemo(
    () => (
      <Svg
        width={SPHERE_RADIUS * 2}
        height={SPHERE_RADIUS * 2}
        style={StyleSheet.absoluteFill}
      >
        <Defs>
          <RadialGradient id="sphereShade" cx="38%" cy="34%" r="66%">
            <Stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.04" />
            <Stop offset="76%" stopColor="#050D1E" stopOpacity="0.14" />
            <Stop offset="95%" stopColor="#040A18" stopOpacity="0.46" />
            <Stop offset="100%" stopColor="#7AB8FF" stopOpacity="0.42" />
          </RadialGradient>
        </Defs>
        <Circle
          cx={SPHERE_RADIUS}
          cy={SPHERE_RADIUS}
          r={SPHERE_RADIUS}
          fill="url(#sphereShade)"
          stroke="rgba(130, 190, 255, 0.26)"
          strokeWidth={2}
        />
      </Svg>
    ),
    [],
  );

  return (
    <GestureDetector gesture={combinedGesture}>
      <View style={styles.root}>
        {starfield}
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            left: cx - haloRadius,
            top: cy - haloRadius,
            transform: [{ scale: sphereScale }],
          }}
        >
          {halo}
        </View>

        <View
          pointerEvents="none"
          style={[
            styles.sphereClip,
            {
              left: cx - SPHERE_RADIUS,
              top: cy - SPHERE_RADIUS,
              transform: [{ scale: sphereScale }],
            },
          ]}
        >
          <View
            style={[
              styles.grid,
              {
                transform: [
                  { translateX: (0.5 - fracX) * TILE_SIZE * gridScale },
                  { translateY: (0.5 - fracY) * TILE_SIZE * gridScale },
                  { scale: gridScale },
                ],
              },
            ]}
          >
            <TileGrid
              level={tileZ}
              column={centerTx}
              row={centerTy}
              labels={labelDensity === "rich"}
            />
          </View>
          {shade}
        </View>

        {/* Exact Esri Mercator-aligned Perforated Postage-Stamp Photo Pins */}
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
          {issues.map((pin) => {
            const p = projectOrtho(
              pin.lat,
              pin.lon,
              camera.lat,
              camera.lon,
              cx,
              cy,
              R,
            );
            // Smoothly hide stamps before they peek over the Earth's horizon
            if (p.cosC < 0.24) return null;
            const pinTx = lonToTileFloatX(pin.lon, tileZ);
            const pinTy = latToTileFloatY(pin.lat, tileZ);
            let dTileX = pinTx - floatTx;
            if (dTileX > maxTiles / 2) dTileX -= maxTiles;
            if (dTileX < -maxTiles / 2) dTileX += maxTiles;
            const dTileY = pinTy - floatTy;
            const px = cx + dTileX * tilePx;
            const py = cy + dTileY * tilePx;
            const distFromCenter = Math.hypot(px - cx, py - cy);
            if (distFromCenter > R * 0.92) return null;

            const limbFade = clamp(
              (R * 0.92 - distFromCenter) / (R * 0.22),
              0,
              1,
            );
            const maxR = Math.max(120, Math.min(width, height) * 0.42);
            const t = clamp(1 - distFromCenter / maxR, 0, 1);
            const eased = t * t * (3 - 2 * t);
            const scale = centerReactiveStamps
              ? 0.76 + (1.05 - 0.76) * eased
              : 0.92;

            return (
              <Pressable
                key={pin.id}
                accessibilityRole="button"
                accessibilityLabel={`Open ${pin.cityName} issue`}
                onPress={() => {
                  cancelFrame();
                  onSelectIssue(pin.id);
                }}
                style={[
                  styles.pinAnchor,
                  {
                    opacity: limbFade,
                    zIndex: Math.round(10 + eased * 40),
                    transform: [
                      { translateX: px },
                      { translateY: py },
                      { scale },
                    ],
                  },
                ]}
              >
                <Stamp uri={pin.featuredPhotoUrl} width={46} height={56} />
                <View
                  style={[
                    styles.pinPill,
                    eased > 0.62 && styles.pinPillCentered,
                  ]}
                >
                  <Text style={styles.pinPillText}>
                    {pin.cityName} · {pin.memoryCount}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>
    </GestureDetector>
  );
});

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.spaceBg,
    overflow: "hidden",
  },
  sphereClip: {
    width: SPHERE_RADIUS * 2,
    height: SPHERE_RADIUS * 2,
    borderRadius: SPHERE_RADIUS,
    position: "absolute",
    overflow: "hidden",
    backgroundColor: "#0B1D3A",
  },
  grid: {
    position: "absolute",
    width: TILE_SIZE * 5,
    height: TILE_SIZE * 5,
    left: SPHERE_RADIUS - 2.5 * TILE_SIZE,
    top: SPHERE_RADIUS - 2.5 * TILE_SIZE,
  },
  tile: {
    position: "absolute",
    width: TILE_SIZE + 1,
    height: TILE_SIZE + 1,
  },
  tileLabel: { opacity: 0.9 },
  cityLabelRow: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  cityDot: {
    width: 3,
    height: 3,
    borderRadius: 99,
    backgroundColor: "rgba(255,255,255,0.85)",
  },
  cityLabelText: {
    color: "rgba(255,255,255,0.82)",
    fontSize: 9,
    fontWeight: "700",
    letterSpacing: 0.7,
    textShadowColor: "rgba(0,0,0,0.75)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  pinAnchor: {
    left: -36,
    top: -38,
    position: "absolute",
    width: 72,
    alignItems: "center",
  },
  pinPill: {
    marginTop: 4,
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 9999,
    backgroundColor: "rgba(12, 16, 26, 0.84)",
    borderWidth: 0.75,
    borderColor: "rgba(255, 255, 255, 0.26)",
  },
  pinPillCentered: {
    borderColor: "rgba(255, 255, 255, 0.62)",
    backgroundColor: "rgba(12, 16, 26, 0.92)",
  },
  pinPillText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "600",
  },
});
