import React, { useCallback, useMemo, useState } from "react";
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { usePostmark } from "@/context/postmark-context";
import { LiquidGlass } from "@/components/liquid-glass";
import { FloatingDock } from "@/components/floating-dock";
import { AppIcon } from "@/components/app-icon";
import { colors, radius, spacing } from "@/theme";
import { GlobeRenderer } from "./globe-renderer";
import {
  type GlobeIssuePin,
  type GlobeZoomCommand,
} from "./maplibre-globe-dom";

// In Expo Go the SDK 58 DOM bridge can send props before its native view
// is registered. Use the installed RN WebView for development sessions.
const GLOBE_DOM_PROPS = {
  useExpoDOMWebView: !__DEV__,
  style: StyleSheet.absoluteFill,
  scrollEnabled: false,
  bounces: false,
  overScrollMode: "never" as const,
  contentInsetAdjustmentBehavior: "never" as const,
  automaticallyAdjustsScrollIndicatorInsets: false,
};

export function GlobeScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { issues, user, globeTarget, flyTo, track } = usePostmark();

  const [zoomCommand, setZoomCommand] = useState<GlobeZoomCommand | null>(null);

  const globePins = useMemo<GlobeIssuePin[]>(
    () =>
      issues.map((iss) => ({
        id: iss.id,
        cityName: iss.cityName,
        countryName: iss.countryName,
        lat: iss.lat,
        lon: iss.lon,
        featuredPhotoUrl: iss.featuredPhotoUrl,
        memoryCount: Math.max(1, iss.checkIns.length),
      })),
    [issues],
  );

  // Derive active chip cleanly from globeTarget (covers city chips, All, and Search Fly-To)
  const activeFilterId = useMemo(() => {
    if (!globeTarget || (globeTarget.zoom ?? 3.6) < 2.2) {
      return "all";
    }
    const matched = issues.find(
      (iss) =>
        Math.abs(iss.lat - globeTarget.lat) < 0.05 &&
        Math.abs(iss.lon - globeTarget.lon) < 0.05,
    );
    return matched ? matched.id : "all";
  }, [globeTarget, issues]);

  const handleOpenSearch = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    track("globe_search_open");
    router.push("/search");
  }, [router, track]);

  const handleOpenSettings = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    router.push("/settings");
  }, [router]);

  const handleSelectFilterAll = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const anchor = issues[0];
    flyTo(anchor ? anchor.lat : 30, anchor ? anchor.lon : 20, 1.65);
    track("globe_filter_all");
  }, [flyTo, issues, track]);

  const handleSelectCityChip = useCallback(
    (issueId: string, lat: number, lon: number, cityName: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      flyTo(lat, lon, 3.8);
      track("globe_city_chip_tap", { issueId, cityName });
    },
    [flyTo, track],
  );

  const handleZoom = useCallback(
    (delta: number) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
      setZoomCommand({ delta, timestamp: Date.now() });
      track("globe_zoom", { direction: delta > 0 ? "in" : "out" });
    },
    [track],
  );

  const handleSelectIssue = useCallback(
    async (issueId: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
      track("globe_stamp_open", { issueId });
      router.push({
        pathname: "/issue/[cityId]",
        params: { cityId: issueId },
      });
    },
    [router, track],
  );

  return (
    <View style={styles.container}>
      <StatusBar style="light" />

      {/* Full-bleed interactive 3D Earth (Canvas DOM on iOS/Web, Native 3D Sphere on Android) */}
      <View style={StyleSheet.absoluteFill}>
        {user ? (
          <GlobeRenderer
            dom={GLOBE_DOM_PROPS}
            issues={globePins}
            flyToTarget={globeTarget}
            zoomCommand={zoomCommand}
            centerReactiveStamps={user.centerReactiveStamps ?? true}
            labelDensity={user.labelDensity ?? "rich"}
            onSelectIssue={handleSelectIssue}
          />
        ) : null}
      </View>

      {/* Subtle Top Scrim so white status bar stays crisp over bright polar ice/terrain */}
      <View
        pointerEvents="none"
        style={[styles.topStatusScrim, { height: insets.top + 28 }]}
      />

      {/* Top Floating Liquid Glass Chrome */}
      <View
        pointerEvents="box-none"
        style={[styles.topChrome, { top: Math.max(12, insets.top + 6) }]}
      >
        {/* Row 1: Search pill + Account button */}
        <View pointerEvents="box-none" style={styles.searchRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Search places and memories"
            onPress={handleOpenSearch}
            style={({ pressed }) => [
              styles.searchPressable,
              pressed && styles.pressedButton,
            ]}
          >
            <LiquidGlass
              tint="dark"
              isInteractive
              borderRadius={radius.pill}
              style={styles.searchPill}
            >
              <AppIcon
                name="search"
                size={17}
                color="rgba(255, 255, 255, 0.84)"
                weight="medium"
              />
              <Text numberOfLines={1} style={styles.searchPlaceholder}>
                Search places &amp; memories…
              </Text>
            </LiquidGlass>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Account and settings"
            onPress={handleOpenSettings}
            style={({ pressed }) => [pressed && styles.pressedButton]}
          >
            <LiquidGlass
              tint="dark"
              isInteractive
              borderRadius={radius.pill}
              style={styles.accountBtn}
            >
              <AppIcon
                name="user"
                size={19}
                color={colors.white}
                weight="medium"
              />
            </LiquidGlass>
          </Pressable>
        </View>

        {/* Row 2: Horizontal scrollable city filter chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipsContent}
          style={styles.chipsScroll}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: activeFilterId === "all" }}
            onPress={handleSelectFilterAll}
            style={({ pressed }) => [pressed && styles.pressedButton]}
          >
            {activeFilterId === "all" ? (
              <View style={styles.chipActive}>
                <Text style={styles.chipActiveText}>All</Text>
              </View>
            ) : (
              <LiquidGlass
                tint="dark"
                isInteractive
                borderRadius={radius.pill}
                style={styles.chipGlass}
              >
                <Text style={styles.chipGlassText}>All</Text>
              </LiquidGlass>
            )}
          </Pressable>

          {issues.map((issue) => {
            const isSelected = activeFilterId === issue.id;
            return (
              <Pressable
                key={issue.id}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`Fly to ${issue.cityName}`}
                onPress={() =>
                  handleSelectCityChip(
                    issue.id,
                    issue.lat,
                    issue.lon,
                    issue.cityName,
                  )
                }
                style={({ pressed }) => [pressed && styles.pressedButton]}
              >
                {isSelected ? (
                  <View style={styles.chipActive}>
                    <Text style={styles.chipActiveText}>{issue.cityName}</Text>
                  </View>
                ) : (
                  <LiquidGlass
                    tint="dark"
                    isInteractive
                    borderRadius={radius.pill}
                    style={styles.chipGlass}
                  >
                    <Text style={styles.chipGlassText}>{issue.cityName}</Text>
                  </LiquidGlass>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      {/* Right-Edge Unified Liquid Glass Zoom Rocker Pill */}
      <View
        pointerEvents="box-none"
        style={[
          styles.zoomRail,
          { bottom: Math.max(128, insets.bottom + 114) },
        ]}
      >
        <LiquidGlass
          tint="dark"
          isInteractive
          borderRadius={14}
          style={styles.zoomRocker}
        >
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zoom in"
            testID="globe-zoom-in"
            onPress={() => handleZoom(1.5)}
            style={({ pressed }) => [
              styles.zoomHalf,
              pressed && styles.zoomHalfPressed,
            ]}
          >
            <AppIcon
              name="plus"
              size={15}
              color="rgba(255, 255, 255, 0.9)"
              weight="medium"
            />
          </Pressable>

          <View style={styles.zoomDivider} />

          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Zoom out"
            testID="globe-zoom-out"
            onPress={() => handleZoom(-1.5)}
            style={({ pressed }) => [
              styles.zoomHalf,
              pressed && styles.zoomHalfPressed,
            ]}
          >
            <AppIcon
              name="minus"
              size={15}
              color="rgba(255, 255, 255, 0.9)"
              weight="medium"
            />
          </Pressable>
        </LiquidGlass>
      </View>

      {/* Bottom Floating Liquid Glass Navigation Dock */}
      {!issues.length && (
        <View
          pointerEvents="none"
          style={{
            position: "absolute",
            bottom: insets.bottom + 114,
            left: 28,
            right: 78,
            alignItems: "center",
          }}
        >
          <Text
            style={{
              color: "white",
              backgroundColor: "#101c31",
              padding: 13,
              borderRadius: 14,
              fontSize: 15,
            }}
          >
            Tap + to pin your first memory.
          </Text>
        </View>
      )}
      <Text
        accessibilityRole="link"
        onPress={() =>
          void Linking.openURL(
            "https://www.arcgis.com/home/item.html?id=10df2279f9684e4a9f6a7f08febac2a9",
          )
        }
        style={{
          position: "absolute",
          bottom: insets.bottom + 82,
          left: 16,
          color: "#e3ebff",
          backgroundColor: "#111927",
          fontSize: 11,
          paddingHorizontal: 6,
          paddingVertical: 3,
          borderRadius: 4,
        }}
      >
        Imagery © Esri and contributors
      </Text>
      <FloatingDock activeTab="globe" darkSurface />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.spaceBg,
  },
  topStatusScrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    zIndex: 20,
    backgroundColor: "rgba(5, 8, 17, 0.34)",
  },
  topChrome: {
    position: "absolute",
    left: 0,
    right: 0,
    zIndex: 30,
    gap: 10,
  },
  searchRow: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: spacing.md,
  },
  searchPressable: {
    flex: 1,
  },
  searchPill: {
    height: 46,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchPlaceholder: {
    flex: 1,
    fontSize: 15,
    fontWeight: "400",
    color: "rgba(255, 255, 255, 0.78)",
    letterSpacing: -0.1,
  },
  accountBtn: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  chipsScroll: {
    width: "100%",
    maxWidth: 640,
    alignSelf: "center",
    flexGrow: 0,
  },
  chipsContent: {
    paddingHorizontal: spacing.md,
    gap: 8,
    alignItems: "center",
  },
  chipActive: {
    height: 34,
    paddingHorizontal: 15,
    borderRadius: radius.pill,
    backgroundColor: colors.white,
    alignItems: "center",
    justifyContent: "center",
  },
  chipActiveText: {
    fontSize: 13.5,
    fontWeight: "600",
    color: colors.ink,
    letterSpacing: -0.1,
  },
  chipGlass: {
    height: 34,
    paddingHorizontal: 15,
    alignItems: "center",
    justifyContent: "center",
  },
  chipGlassText: {
    fontSize: 13.5,
    fontWeight: "500",
    color: "rgba(255, 255, 255, 0.92)",
    letterSpacing: -0.1,
  },
  zoomRail: {
    position: "absolute",
    right: spacing.md + 4,
    zIndex: 30,
    alignItems: "center",
  },
  zoomRocker: {
    width: 38,
    height: 80,
    alignItems: "center",
    justifyContent: "space-between",
  },
  zoomHalf: {
    width: 38,
    height: 39,
    alignItems: "center",
    justifyContent: "center",
  },
  zoomHalfPressed: {
    opacity: 0.6,
  },
  zoomDivider: {
    width: 22,
    height: 0.75,
    backgroundColor: "rgba(255, 255, 255, 0.22)",
  },
  pressedButton: {
    opacity: 0.78,
  },
});
