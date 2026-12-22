import React from "react";
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from "react-native";
import { Image } from "expo-image";
import { colors, fonts } from "@/theme";

interface PolaroidCardProps {
  uri: string;
  width?: number;
  height?: number;
  rotation?: number;
  caption?: string;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/**
 * Tactile crisp white Polaroid frame with subtle rotation and optional editorial caption.
 */
export function PolaroidCard({
  uri,
  width = 132,
  height = 160,
  rotation = 0,
  caption,
  onPress,
  style,
}: PolaroidCardProps) {
  const pad = Math.max(5, Math.round(width * 0.05));
  const bottomPad = caption
    ? Math.max(22, Math.round(height * 0.14))
    : Math.max(16, Math.round(height * 0.11));

  const body = (
    <View
      style={[
        styles.frame,
        {
          width,
          height,
          paddingTop: pad,
          paddingHorizontal: pad,
          paddingBottom: bottomPad,
          transform: [{ rotate: `${rotation}deg` }],
        },
        style,
      ]}
    >
      <Image
        source={{ uri }}
        style={styles.photo}
        contentFit="cover"
        transition={180}
      />
      {caption ? (
        <Text
          numberOfLines={1}
          style={[styles.caption, { left: pad + 1, right: pad + 1 }]}
        >
          {caption}
        </Text>
      ) : null}
    </View>
  );

  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={caption || "Open photo"}
        style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
      >
        {body}
      </Pressable>
    );
  }

  return body;
}

const styles = StyleSheet.create({
  frame: {
    backgroundColor: colors.white,
    borderRadius: 3,
    borderWidth: 0.75,
    borderColor: "rgba(17, 17, 19, 0.07)",
    boxShadow: "0 8px 20px rgba(17, 17, 19, 0.14)",
  },
  photo: {
    flex: 1,
    width: "100%",
    borderRadius: 1.5,
    backgroundColor: colors.surfaceSubtle,
  },
  caption: {
    position: "absolute",
    bottom: 5,
    fontFamily: fonts.serif,
    fontStyle: "italic",
    fontSize: 10,
    color: colors.inkSecondary,
  },
});
