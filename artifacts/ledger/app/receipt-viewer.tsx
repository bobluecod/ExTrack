import { Feather } from "@expo/vector-icons";
import * as Sharing from "expo-sharing";
import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import React, { useState } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";
import {
  Gesture,
  GestureDetector,
} from "react-native-gesture-handler";
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/Typography";
import { haptics } from "@/lib/haptics";

const MIN_SCALE = 1;
const MAX_SCALE = 4;

export default function ReceiptViewerScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { uri } = useLocalSearchParams<{ uri: string }>();
  const [zoomedIn, setZoomedIn] = useState(false);

  const scale = useSharedValue(1);
  const baseScale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const baseX = useSharedValue(0);
  const baseY = useSharedValue(0);

  const setZoomState = (z: boolean) => setZoomedIn(z);

  const pinch = Gesture.Pinch()
    .onUpdate((e) => {
      const next = Math.min(Math.max(baseScale.value * e.scale, MIN_SCALE * 0.6), MAX_SCALE);
      scale.value = next;
    })
    .onEnd(() => {
      if (scale.value < MIN_SCALE) {
        scale.value = withTiming(MIN_SCALE);
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        baseX.value = 0;
        baseY.value = 0;
        runOnJS(setZoomState)(false);
      } else {
        runOnJS(setZoomState)(scale.value > 1.05);
      }
      baseScale.value = scale.value;
    });

  const pan = Gesture.Pan()
    .onUpdate((e) => {
      if (scale.value <= 1) return;
      translateX.value = baseX.value + e.translationX;
      translateY.value = baseY.value + e.translationY;
    })
    .onEnd(() => {
      baseX.value = translateX.value;
      baseY.value = translateY.value;
    });

  const doubleTap = Gesture.Tap()
    .numberOfTaps(2)
    .onEnd(() => {
      if (scale.value > 1.05) {
        scale.value = withTiming(1);
        baseScale.value = 1;
        translateX.value = withTiming(0);
        translateY.value = withTiming(0);
        baseX.value = 0;
        baseY.value = 0;
        runOnJS(setZoomState)(false);
      } else {
        scale.value = withTiming(2.2);
        baseScale.value = 2.2;
        runOnJS(setZoomState)(true);
      }
    });

  const composed = Gesture.Simultaneous(pinch, pan, doubleTap);

  const style = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
    ],
  }));

  async function share() {
    if (!uri) return;
    try {
      const ok = await Sharing.isAvailableAsync();
      if (!ok) return;
      haptics.light();
      await Sharing.shareAsync(uri);
    } catch {
      /* ignore */
    }
  }

  return (
    <View style={styles.root}>
      <Stack.Screen
        options={{
          headerShown: false,
          animation: "fade",
          presentation: "fullScreenModal",
        }}
      />
      <GestureDetector gesture={composed}>
        <Animated.View style={[styles.imageWrap, style]}>
          {uri ? (
            <Image
              source={{ uri }}
              style={styles.image}
              resizeMode="contain"
            />
          ) : (
            <AppText style={{ color: "#fff" }}>Receipt not found</AppText>
          )}
        </Animated.View>
      </GestureDetector>

      <View style={[styles.topBar, { top: insets.top + 8 }]}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={styles.iconBtn}
          accessibilityLabel="Close receipt"
        >
          <Feather name="x" size={22} color="#fff" />
        </Pressable>
        <View style={styles.zoomChip}>
          <AppText
            variant="caption"
            weight="semibold"
            style={{ color: "#fff", letterSpacing: 0.4 }}
          >
            {zoomedIn ? "PINCH OR DOUBLE-TAP TO RESET" : "PINCH OR DOUBLE-TAP TO ZOOM"}
          </AppText>
        </View>
        <Pressable
          onPress={share}
          hitSlop={12}
          style={styles.iconBtn}
          accessibilityLabel="Share receipt"
        >
          <Feather name="share-2" size={20} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  imageWrap: { flex: 1, alignItems: "center", justifyContent: "center" },
  image: { width: "100%", height: "100%" },
  topBar: {
    position: "absolute",
    left: 16,
    right: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  zoomChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 12,
    backgroundColor: "rgba(0,0,0,0.5)",
  },
});
