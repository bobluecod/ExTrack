import React from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";

import { ACCENT_SWATCHES } from "@/lib/palette";
import { useColors } from "@/hooks/useColors";
import { haptics } from "@/lib/haptics";

type Props = {
  value: string;
  onChange: (hex: string) => void;
};

export function ColorPicker({ value, onChange }: Props) {
  const c = useColors();
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.row}
    >
      {ACCENT_SWATCHES.map((s) => {
        const swatchColor = c.scheme === "dark" ? s.dark : s.light;
        const selected =
          value.toLowerCase() === s.light.toLowerCase() ||
          value.toLowerCase() === s.dark.toLowerCase();
        return (
          <Pressable
            key={s.id}
            onPress={() => {
              haptics.light();
              onChange(c.scheme === "dark" ? s.dark : s.light);
            }}
            accessibilityLabel={s.name}
            style={({ pressed }) => [
              styles.outer,
              {
                borderColor: selected ? c.foreground : "transparent",
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <View style={[styles.dot, { backgroundColor: swatchColor }]} />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  row: { gap: 12, paddingVertical: 4, paddingHorizontal: 2 },
  outer: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  dot: {
    width: 30,
    height: 30,
    borderRadius: 15,
  },
});
