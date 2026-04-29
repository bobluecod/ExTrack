import React from "react";
import Svg, { Path, Line, Rect, G } from "react-native-svg";

import { useColors } from "@/hooks/useColors";

type Props = {
  size?: number;
  color?: string;
  accent?: string;
  mutedColor?: string;
  background?: string;
};

export function LedgerIllustration({
  size = 120,
  color: colorProp,
  accent: accentProp,
  mutedColor: mutedColorProp,
  background: backgroundProp,
}: Props) {
  const c = useColors();
  const color = colorProp ?? c.foreground;
  const accent = accentProp ?? c.primary;
  const mutedColor = mutedColorProp ?? c.mutedForeground;
  const background = backgroundProp ?? c.card;
  return (
    <Svg width={size} height={size * 0.78} viewBox="0 0 200 156" fill="none">
      <G>
        {/* Open book outline */}
        <Path
          d="M12 28 C 60 18, 96 18, 100 26 L 100 138 C 96 130, 60 130, 12 138 Z"
          fill={background}
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        <Path
          d="M188 28 C 140 18, 104 18, 100 26 L 100 138 C 104 130, 140 130, 188 138 Z"
          fill={background}
          stroke={color}
          strokeWidth={2}
          strokeLinejoin="round"
        />
        {/* Center spine */}
        <Line x1="100" y1="26" x2="100" y2="138" stroke={color} strokeWidth={1.5} />
        {/* Left page lines */}
        {[40, 56, 72, 88, 104, 120].map((y) => (
          <Line
            key={`l${y}`}
            x1="22"
            y1={y}
            x2="86"
            y2={y - (y - 40) * 0.04 + 4}
            stroke={mutedColor}
            strokeWidth={1.2}
            strokeLinecap="round"
          />
        ))}
        {/* Right page lines */}
        {[40, 56, 72, 88, 104, 120].map((y) => (
          <Line
            key={`r${y}`}
            x1="114"
            y1={y - (y - 40) * 0.04 + 4}
            x2="178"
            y2={y}
            stroke={mutedColor}
            strokeWidth={1.2}
            strokeLinecap="round"
          />
        ))}
        {/* Bookmark ribbon */}
        <Rect x="148" y="14" width="8" height="42" fill={accent} />
        <Path d="M148 56 L 152 50 L 156 56 Z" fill={accent} />
      </G>
    </Svg>
  );
}
