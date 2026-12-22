import React from "react";
import { requireOptionalNativeModule } from "expo";

type ObserveRootComponent = React.ComponentType<{ children: React.ReactNode }>;

type ObserveApi = {
  configure: (options: import("expo-observe").ObserveConfig) => void;
  logEvent?: (
    name: string,
    params?: Record<string, string | number | boolean>,
  ) => void;
};

let cachedObserveModule: {
  ObserveRoot?: ObserveRootComponent;
  ObserveInteractiveMarker?: React.ComponentType;
  Observe?: ObserveApi;
} | null = null;
let resolved = false;

function getObserveModule() {
  if (resolved) return cachedObserveModule;
  resolved = true;

  // `expo-observe` requires a development or production build and is not bundled in Expo Go.
  // Checking `requireOptionalNativeModule` first avoids an import-time crash in Expo Go & Web.
  if (!requireOptionalNativeModule("ExpoObserve")) {
    cachedObserveModule = null;
    return null;
  }

  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    cachedObserveModule = require("expo-observe");
    cachedObserveModule?.Observe?.configure({
      integrations: {
        "expo-router": { filteredParams: ["cityId", "photoId", "issueId"] },
      },
      networkTraces: false,
    });
  } catch {
    cachedObserveModule = null;
  }
  return cachedObserveModule;
}

// Initialize the native router integration before any route mounts.
getObserveModule();

export function SafeObserveRoot({ children }: { children: React.ReactNode }) {
  const mod = getObserveModule();
  if (mod?.ObserveRoot) {
    const NativeObserveRoot = mod.ObserveRoot;
    return <NativeObserveRoot>{children}</NativeObserveRoot>;
  }
  return <>{children}</>;
}

export function logObserveEvent(
  eventName: string,
  params: Record<string, string | number | boolean>,
) {
  try {
    const mod = getObserveModule();
    mod?.Observe?.logEvent?.(eventName, params);
  } catch {
    // Safe no-op when native observe runtime is unavailable
  }
}

export const hasObserve = () => !!getObserveModule()?.Observe;
export function Ready() {
  const Marker = getObserveModule()?.ObserveInteractiveMarker;
  return Marker ? <Marker /> : null;
}
