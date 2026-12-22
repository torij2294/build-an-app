import React from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { feedback } from "./form";
import { useIsFocused } from "expo-router/react-navigation";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { LiquidGlass } from "./liquid-glass";
import { AppIcon } from "./app-icon";
import { colors, radius } from "@/theme";

export type DockTab = "globe" | "issues" | "passport";

interface FloatingDockProps {
  activeTab: DockTab;
  darkSurface?: boolean;
}

/**
 * Split Liquid Glass floating bottom bar:
 * - Left: sleek 3-tab Liquid Glass navigation pill (Globe, Issues, Passport)
 * - Right: prominent, separate circular Liquid Glass "+" Check-In orb (62x62)
 * Uses real SF Symbols on iOS / Lucide icons on Android.
 */
export function FloatingDock({
  activeTab,
  darkSurface = false,
}: FloatingDockProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const lastTap = React.useRef(0);
  const focused = useIsFocused();
  const navigate = (route: "/" | "/issues" | "/passport" | "/check-in") => {
    if (route === (activeTab === "globe" ? "/" : "/" + activeTab)) return;
    if (!focused || Date.now() - lastTap.current < 280) return;
    lastTap.current = Date.now();
    feedback();
    if (route === "/check-in") {
      router.push("/check-in");
    } else {
      router.navigate(route);
    }
  };

  const activeBg = darkSurface ? colors.white : colors.ink;
  const activeColor = darkSurface ? colors.ink : colors.white;
  const idleColor = darkSurface
    ? "rgba(255, 255, 255, 0.84)"
    : colors.inkSecondary;

  return (
    <View
      pointerEvents="box-none"
      style={[styles.wrapper, { bottom: Math.max(18, insets.bottom + 8) }]}
    >
      <View pointerEvents="box-none" style={styles.row}>
        {/* Separate 3-Tab Liquid Glass Navigation Pill on the Left */}
        <LiquidGlass
          tint={darkSurface ? "dark" : "light"}
          isInteractive={false}
          borderRadius={radius.pill}
          style={styles.dock}
        >
          <Pressable
            accessibilityRole="tab"
            accessibilityLabel="Globe"
            accessibilityState={{ selected: activeTab === "globe" }}
            testID="dock-tab-globe"
            onPress={() => navigate("/")}
            style={({ pressed }) => [
              styles.btn,
              activeTab === "globe" && { backgroundColor: activeBg },
              pressed && { opacity: 0.82 },
            ]}
          >
            <AppIcon
              name="globe"
              size={21}
              color={activeTab === "globe" ? activeColor : idleColor}
            />
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityLabel="Issues"
            accessibilityState={{ selected: activeTab === "issues" }}
            testID="dock-tab-issues"
            onPress={() => navigate("/issues")}
            style={({ pressed }) => [
              styles.btn,
              activeTab === "issues" && { backgroundColor: activeBg },
              pressed && { opacity: 0.82 },
            ]}
          >
            <AppIcon
              name="issues"
              size={21}
              color={activeTab === "issues" ? activeColor : idleColor}
            />
          </Pressable>

          <Pressable
            accessibilityRole="tab"
            accessibilityLabel="Passport"
            accessibilityState={{ selected: activeTab === "passport" }}
            testID="dock-tab-passport"
            onPress={() => navigate("/passport")}
            style={({ pressed }) => [
              styles.btn,
              activeTab === "passport" && { backgroundColor: activeBg },
              pressed && { opacity: 0.82 },
            ]}
          >
            <AppIcon
              name="passport"
              size={21}
              color={activeTab === "passport" ? activeColor : idleColor}
            />
          </Pressable>
        </LiquidGlass>

        {/* Prominent Separate Circular "+" Check-In Orb on the Right */}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="New Check-In"
          testID="dock-new-checkin"
          onPress={() => navigate("/check-in")}
          style={({ pressed }) => [
            styles.plusPressable,
            pressed && { opacity: 0.82 },
          ]}
        >
          <LiquidGlass
            tint={darkSurface ? "dark" : "light"}
            isInteractive={false}
            borderRadius={radius.pill}
            style={[
              styles.plusOrb,
              darkSurface ? styles.plusOrbDark : styles.plusOrbLight,
            ]}
          >
            <AppIcon
              name="plus"
              size={27}
              weight="semibold"
              color={darkSurface ? colors.white : colors.ink}
            />
          </LiquidGlass>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    left: 20,
    right: 20,
    alignItems: "center",
    zIndex: 40,
  },
  row: {
    width: "100%",
    maxWidth: 360,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  plusPressable: {
    width: 62,
    height: 62,
    borderRadius: radius.pill,
  },
  plusOrb: {
    width: 62,
    height: 62,
    alignItems: "center",
    justifyContent: "center",
  },
  plusOrbDark: {
    boxShadow: "0 10px 26px rgba(0, 0, 0, 0.36)",
  },
  plusOrbLight: {
    boxShadow: "0 8px 22px rgba(17, 17, 19, 0.14)",
  },
  dock: {
    flex: 1,
    height: 62,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-around",
  },
  btn: {
    width: 48,
    height: 46,
    borderRadius: radius.pill,
    alignItems: "center",
    justifyContent: "center",
  },
});
