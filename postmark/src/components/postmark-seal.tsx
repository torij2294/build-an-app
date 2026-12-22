import React from "react";
import { StyleProp, View, ViewStyle } from "react-native";
import Svg, { Circle, Text as SvgText } from "react-native-svg";

interface PostmarkSealProps {
  city: string;
  dateLabel: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Circular charcoal archival-ink postmark stamp seal (strictly zero orange).
 */
export function PostmarkSeal({
  city,
  dateLabel,
  size = 64,
  style,
}: PostmarkSealProps) {
  const shortCity = city.toUpperCase().slice(0, 10);
  const cityFontSize =
    shortCity.length >= 9 ? 5.9 : shortCity.length >= 7 ? 7.2 : 8.5;
  return (
    <View style={[{ width: size, height: size, opacity: 0.72 }, style]}>
      <Svg width={size} height={size} viewBox="0 0 80 80">
        <Circle
          cx={40}
          cy={40}
          r={34}
          stroke="#1C1C1E"
          strokeWidth={1.4}
          strokeDasharray="3 2"
          fill="none"
        />
        <Circle
          cx={40}
          cy={40}
          r={26.5}
          stroke="#1C1C1E"
          strokeWidth={0.95}
          fill="none"
        />
        <SvgText
          x={40}
          y={37}
          textAnchor="middle"
          fill="#1C1C1E"
          fontSize={cityFontSize}
          fontWeight="700"
          letterSpacing={shortCity.length >= 8 ? 0.35 : 1}
        >
          {shortCity}
        </SvgText>
        <SvgText
          x={40}
          y={49}
          textAnchor="middle"
          fill="#1C1C1E"
          fontSize={7}
          fontWeight="600"
          letterSpacing={0.8}
        >
          {dateLabel.toUpperCase()}
        </SvgText>
      </Svg>
    </View>
  );
}
