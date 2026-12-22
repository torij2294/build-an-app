import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import React, { useRef, useState } from "react";
import {
  TextInput,
  Text,
  Pressable,
  ActivityIndicator,
  Platform,
  View,
  StyleSheet,
  Alert,
  type TextInputProps,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Haptics from "expo-haptics";
import { message } from "@/context/postmark-context";
export function feedback(kind: "select" | "success" | "error" = "select") {
  if (Platform.OS === "web") return;
  if (Platform.OS === "android") {
    const types = Haptics.AndroidHaptics;
    void Haptics.performAndroidHapticsAsync(
      kind === "success"
        ? types.Confirm
        : kind === "error"
          ? types.Reject
          : types.Segment_Tick,
    ).catch(() => {});
  } else if (kind === "select") void Haptics.selectionAsync().catch(() => {});
  else
    void Haptics.notificationAsync(
      kind === "success"
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error,
    ).catch(() => {});
}
export function Sheet({
  children,
  dark = false,
}: {
  children: React.ReactNode;
  dark?: boolean;
}) {
  const { bottom, top } = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: dark ? "#080f1a" : "white" }}>
      <KeyboardAwareScrollView
        bottomOffset={38}
        automaticallyAdjustContentInsets={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingTop: Math.max(18, top + 8),
          paddingBottom: bottom + 44,
          paddingHorizontal: 23,
          width: "100%",
          maxWidth: 570,
          alignSelf: "center",
          gap: 15,
        }}
      >
        {children}
      </KeyboardAwareScrollView>
    </View>
  );
}
export function Field({
  label,
  dark,
  ...props
}: TextInputProps & { label: string; dark?: boolean }) {
  return (
    <View style={{ gap: 7, flexGrow: 1 }}>
      <Text style={[ui.label, dark && { color: "#dce2ef" }]}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        autoCorrect={false}
        placeholderTextColor={dark ? "#a8b1c2" : "#687281"}
        keyboardAppearance={dark ? "dark" : "light"}
        {...props}
        style={[
          ui.input,
          props.multiline && { minHeight: 105, textAlignVertical: "top" },
          dark && { color: "white", backgroundColor: "#162231" },
          props.style,
        ]}
      />
    </View>
  );
}
type ActionProps = {
  label: string;
  id?: string;
  onPress: () => unknown;
  quiet?: boolean;
  danger?: boolean;
  dark?: boolean;
  disabled?: boolean;
};
export function Action({
  label,
  id,
  onPress,
  quiet,
  danger,
  dark,
  disabled,
}: ActionProps) {
  const lock = useRef(false),
    [working, busy] = useState(false);
  const ink = danger ? "#b11e32" : dark ? "white" : "#0b1625";
  async function act() {
    if (lock.current || disabled) return;
    lock.current = true;
    busy(true);
    try {
      await onPress();
    } catch (e) {
      feedback("error");
      Alert.alert("Please try again", message(e));
    } finally {
      lock.current = false;
      busy(false);
    }
  }
  return (
    <Pressable
      testID={id}
      accessibilityLabel={label}
      accessibilityRole="button"
      disabled={disabled || working}
      accessibilityState={{ disabled: !!disabled || working, busy: working }}
      onPress={act}
      style={({ pressed }) => [
        ui.button,
        {
          backgroundColor: quiet ? "transparent" : ink,
          opacity: disabled ? 0.46 : pressed ? 0.65 : 1,
        },
      ]}
    >
      {working ? (
        <ActivityIndicator color={quiet ? ink : dark ? "#071121" : "white"} />
      ) : (
        <Text
          style={[
            ui.label,
            { color: quiet ? ink : dark ? "#071121" : "white", fontSize: 16 },
          ]}
        >
          {label}
        </Text>
      )}
    </Pressable>
  );
}
export const ui = StyleSheet.create({
  title: {
    color: "#101927",
    fontSize: 35,
    fontWeight: "700",
    letterSpacing: -1.3,
  },
  label: { fontSize: 15, fontWeight: "600", color: "#253448" },
  body: { fontSize: 16, lineHeight: 23, color: "#566173" },
  input: {
    color: "#121b28",
    paddingHorizontal: 15,
    paddingVertical: 13,
    minHeight: 51,
    fontSize: 17,
    backgroundColor: "#f0f3f7",
    borderRadius: 13,
  },
  button: {
    borderRadius: 28,
    paddingHorizontal: 14,
    paddingVertical: 14,
    minHeight: 49,
    justifyContent: "center",
    alignItems: "center",
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    flexWrap: "wrap",
  },
});
