import React, { useEffect, useState } from "react";
import {
  AccessibilityInfo,
  Platform,
  StyleProp,
  View,
  ViewStyle,
} from "react-native";
import { GlassView, isLiquidGlassAvailable } from "expo-glass-effect";
import { colors } from "@/theme";

interface LiquidGlassProps {
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  tint?: "dark" | "light";
  isInteractive?: boolean;
  borderRadius?: number;
}

/**
 * Native Apple Liquid Glass (`expo-glass-effect`) wrapper.
 * Follows expo-native-ui rules:
 * - Never applies `overflow: 'hidden'` on GlassView (preserves specular rim & press bulge)
 * - Falls back cleanly when Reduce Transparency is enabled or on non-iOS-26 platforms
 */
export function LiquidGlass({
  children,
  style,
  tint = "dark",
  isInteractive = false,
  borderRadius = 9999,
}: LiquidGlassProps) {
  const [reduceTransparency, setReduceTransparency] = useState(false);

  useEffect(() => {
    AccessibilityInfo.isReduceTransparencyEnabled()
      .then(setReduceTransparency)
      .catch(() => {});
  }, []);

  let liquidGlassSupported = false;
  if (Platform.OS === "ios" && !reduceTransparency) {
    try {
      liquidGlassSupported = isLiquidGlassAvailable();
    } catch {
      liquidGlassSupported = false;
    }
  }
  const canUseGlass = liquidGlassSupported;

  if (canUseGlass) {
    return (
      <GlassView
        glassEffectStyle="regular"
        isInteractive={isInteractive}
        tintColor={
          tint === "dark"
            ? "rgba(18, 22, 34, 0.34)"
            : "rgba(255, 255, 255, 0.58)"
        }
        style={[
          {
            borderRadius,
            borderCurve: "continuous",
          },
          style,
        ]}
      >
        {children}
      </GlassView>
    );
  }

  return (
    <View
      style={[
        {
          borderRadius,
          borderCurve: "continuous",
          backgroundColor:
            tint === "dark"
              ? colors.glassDarkFallback
              : colors.glassLightFallback,
          borderWidth: 0.75,
          borderColor:
            tint === "dark" ? "rgba(255,255,255,0.22)" : "rgba(17,17,19,0.09)",
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}
