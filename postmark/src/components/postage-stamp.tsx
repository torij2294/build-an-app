import { AppIcon } from "./app-icon";
import React, { useId } from "react";
import { View, StyleProp, ViewStyle } from "react-native";
import Svg, {
  Circle,
  ClipPath,
  Defs,
  Image as SvgImage,
  Mask,
  Rect,
} from "react-native-svg";

interface PostageStampProps {
  uri: string;
  width?: number;
  height?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Authentic scalloped white perforated postage-stamp photograph frame.
 * Used on Passport Stamp Book, Issues covers, Welcome hero, and Search rows.
 */
export function PostageStamp({
  uri,
  width = 88,
  height = 108,
  style,
}: PostageStampProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const r = Math.max(3.2, width * 0.048);
  const pad = Math.max(5.5, width * 0.085);
  const step = Math.max(9.5, width * 0.14);

  const horizontalNotches: number[] = [];
  for (let x = step; x <= width - step + 0.1; x += step) {
    horizontalNotches.push(x);
  }
  const verticalNotches: number[] = [];
  for (let y = step; y <= height - step + 0.1; y += step) {
    verticalNotches.push(y);
  }

  return (
    <View
      style={[
        {
          width,
          height,
          boxShadow: "0 8px 18px rgba(17, 17, 19, 0.18)",
        },
        style,
      ]}
    >
      <Svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
        <Defs>
          <Mask id={`stampMask-${uid}`}>
            <Rect x={0} y={0} width={width} height={height} fill="#FFFFFF" />
            {horizontalNotches.map((x, idx) => (
              <React.Fragment key={`h-${idx}`}>
                <Circle cx={x} cy={0} r={r} fill="#000000" />
                <Circle cx={x} cy={height} r={r} fill="#000000" />
              </React.Fragment>
            ))}
            {verticalNotches.map((y, idx) => (
              <React.Fragment key={`v-${idx}`}>
                <Circle cx={0} cy={y} r={r} fill="#000000" />
                <Circle cx={width} cy={y} r={r} fill="#000000" />
              </React.Fragment>
            ))}
          </Mask>
          <ClipPath id={`stampClip-${uid}`}>
            <Rect
              x={pad}
              y={pad}
              width={width - pad * 2}
              height={height - pad * 2}
              rx={1.5}
            />
          </ClipPath>
        </Defs>

        <Rect
          x={0}
          y={0}
          width={width}
          height={height}
          fill="#FFFFFF"
          mask={`url(#stampMask-${uid})`}
        />
        {uri ? (
          <SvgImage
            href={{ uri }}
            x={pad}
            y={pad}
            width={width - pad * 2}
            height={height - pad * 2}
            preserveAspectRatio="xMidYMid slice"
            clipPath={`url(#stampClip-${uid})`}
          />
        ) : (
          <Rect
            x={pad}
            y={pad}
            width={width - pad * 2}
            height={height - pad * 2}
            fill="#395471"
          />
        )}
        <Rect
          x={pad}
          y={pad}
          width={width - pad * 2}
          height={height - pad * 2}
          fill="none"
          stroke="rgba(17,17,19,0.08)"
          strokeWidth={0.8}
        />
      </Svg>
      {!uri && (
        <View
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width,
            height,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <AppIcon
            name="photo"
            size={Math.min(width, height) * 0.35}
            color="#eef4ff"
          />
        </View>
      )}
    </View>
  );
}
