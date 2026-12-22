import { KeyboardProvider } from "react-native-keyboard-controller";
import { configured } from "@/lib/supabase";
import { Sheet, Action, ui } from "@/components/form";
import { Text, Platform } from "react-native";
import { SafeObserveRoot } from "@/lib/observe-safe";
import React, { useEffect } from "react";
import { Stack, usePathname } from "expo-router";
import { isRunningInExpoGo } from "expo";
import * as SplashScreen from "expo-splash-screen";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { StatusBar } from "expo-status-bar";
import { PostmarkProvider, usePostmark } from "@/context/postmark-context";

void SplashScreen.preventAutoHideAsync().catch(() => {});

// Expo Go owns its status bar. The standalone iOS stack can set contrast
// at the start of the native transition, including when a tab is revisited.
const nativeBar = Platform.OS === "ios" && !isRunningInExpoGo();

function Routes() {
  const pathname = usePathname();
  const { user, authLoading, problem, refresh, signOut } = usePostmark();
  useEffect(() => {
    if (!authLoading) {
      const frame = requestAnimationFrame(() => {
        void SplashScreen.hideAsync().catch(() => {});
      });
      return () => cancelAnimationFrame(frame);
    }
  }, [authLoading]);

  // Mount only the correct initial route. A redirect after first paint briefly
  // showed the globe underneath sign-in and restarted the map on sign-out.
  if (authLoading) return null;
  if (problem)
    return (
      <Sheet>
        <Text style={ui.title}>Journal unavailable</Text>
        <Text style={ui.body}>{problem}</Text>
        <Action label="Retry" onPress={refresh} />
        <Action quiet label="Sign out" onPress={signOut} />
      </Sheet>
    );

  return (
    <>
      <Stack
        screenOptions={{
          headerShown: false,
          ...(nativeBar ? { statusBarStyle: "dark" as const } : {}),
          animation: "default",
          contentStyle: { backgroundColor: "#050811" },
        }}
      >
        <Stack.Protected guard={!user}>
          <Stack.Screen
            name="(auth)"
            options={{
              animation: "fade",
              gestureEnabled: false,
              ...(nativeBar ? { statusBarStyle: "light" } : {}),
            }}
          />
        </Stack.Protected>
        <Stack.Protected guard={Boolean(user)}>
          <Stack.Screen
            name="(tabs)"
            options={{
              animation: "fade",
              ...(nativeBar && pathname === "/"
                ? { statusBarStyle: "light" }
                : {}),
            }}
          />
          <Stack.Screen
            name="issue/[cityId]"
            options={{
              animation: "default",
              contentStyle: { backgroundColor: "#FFFFFF" },
            }}
          />
          <Stack.Screen
            name="photo/[photoId]"
            options={{
              presentation: "fullScreenModal",
              ...(nativeBar ? { statusBarStyle: "light" } : {}),
              animation: "fade",
              contentStyle: { backgroundColor: "#08090C" },
            }}
          />
          <Stack.Screen
            name="check-in"
            options={{
              presentation: "modal",
              animation: "default",
              contentStyle: { backgroundColor: "#FFFFFF" },
            }}
          />
          <Stack.Screen
            name="edit-issue"
            options={{
              presentation: "modal",
              animation: "default",
              contentStyle: { backgroundColor: "#FFFFFF" },
            }}
          />
          <Stack.Screen
            name="search"
            options={{
              presentation: "transparentModal",
              ...(nativeBar ? { statusBarStyle: "light" } : {}),
              animation: "fade",
              contentStyle: { backgroundColor: "transparent" },
            }}
          />
          <Stack.Screen
            name="settings"
            options={{
              animation: "default",
              contentStyle: { backgroundColor: "#FFFFFF" },
            }}
          />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  useEffect(() => {
    if (!configured) void SplashScreen.hideAsync();
  }, []);
  if (!configured)
    return (
      <KeyboardProvider>
        <Sheet>
          <Text style={ui.title}>Connect Postmark</Text>
          <Text style={ui.body}>
            Set your Supabase URL and publishable key in .env.local using the
            Postmark setup guide, then restart Expo.
          </Text>
        </Sheet>
      </KeyboardProvider>
    );
  return (
    <SafeObserveRoot>
      <GestureHandlerRootView style={{ flex: 1, backgroundColor: "#050811" }}>
        <KeyboardProvider>
          <PostmarkProvider>
            <StatusBar style="auto" />
            <Routes />
          </PostmarkProvider>
        </KeyboardProvider>
      </GestureHandlerRootView>
    </SafeObserveRoot>
  );
}
