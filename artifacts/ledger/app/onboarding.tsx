import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { AppText } from "@/components/Typography";
import { LedgerIllustration } from "@/components/LedgerIllustration";
import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/contexts/SettingsContext";
import { haptics } from "@/lib/haptics";

const SLIDES = [
  {
    title: "A quiet place\nfor every spend.",
    body: "Group expenses into categories that make sense to you — groceries, travel, gifts, anything.",
    icon: "book-open" as const,
  },
  {
    title: "Capture receipts\non the spot.",
    body: "Snap a photo or pick from your gallery. Receipts are stored privately, on this device only.",
    icon: "camera" as const,
  },
  {
    title: "Yours, offline.",
    body: "No accounts. No syncing. Export to CSV any time you want a backup or to take it elsewhere.",
    icon: "shield" as const,
  },
];

export default function OnboardingScreen() {
  const c = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { setOnboardingComplete } = useSettings();
  const [step, setStep] = useState(0);
  const slide = SLIDES[step];

  async function next() {
    haptics.light();
    if (step < SLIDES.length - 1) {
      setStep((s) => s + 1);
    } else {
      await setOnboardingComplete(true);
      router.replace("/");
    }
  }

  async function skip() {
    haptics.light();
    await setOnboardingComplete(true);
    router.replace("/");
  }

  return (
    <View
      style={[
        styles.root,
        {
          backgroundColor: c.background,
          paddingTop: insets.top + 18,
          paddingBottom: insets.bottom + 24,
        },
      ]}
    >
      <View style={styles.topBar}>
        <AppText variant="display" style={{ fontSize: 22, lineHeight: 28 }}>
          Ledger
        </AppText>
        {step < SLIDES.length - 1 ? (
          <Pressable onPress={skip} hitSlop={10}>
            <AppText variant="body" tone="muted" weight="medium">
              Skip
            </AppText>
          </Pressable>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      <Animated.View
        key={step}
        entering={FadeIn.duration(280)}
        style={styles.illustrationWrap}
      >
        <LedgerIllustration size={240} />
      </Animated.View>

      <View style={styles.contentWrap}>
        <Animated.View key={`title-${step}`} entering={FadeInUp.duration(320)}>
          <View style={styles.iconChip}>
            <Feather name={slide.icon} size={16} color={c.primary} />
          </View>
          <AppText variant="display" style={styles.title}>
            {slide.title}
          </AppText>
          <AppText variant="body" tone="muted" style={styles.body}>
            {slide.body}
          </AppText>
        </Animated.View>
      </View>

      <View style={styles.dots}>
        {SLIDES.map((_, i) => (
          <View
            key={i}
            style={[
              styles.dot,
              {
                backgroundColor: i === step ? c.primary : c.border,
                width: i === step ? 22 : 6,
              },
            ]}
          />
        ))}
      </View>

      <Pressable
        onPress={next}
        style={({ pressed }) => [
          styles.cta,
          {
            backgroundColor: pressed ? c.foreground : c.primary,
            borderRadius: 12,
          },
        ]}
      >
        <AppText weight="semibold" style={{ color: c.primaryForeground }}>
          {step === SLIDES.length - 1 ? "Get Started" : "Continue"}
        </AppText>
        <Feather
          name="arrow-right"
          size={18}
          color={c.primaryForeground}
          style={{ marginLeft: 8 }}
        />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingHorizontal: 24 },
  topBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  illustrationWrap: {
    alignItems: "center",
    justifyContent: "center",
    marginTop: 24,
    marginBottom: 12,
  },
  contentWrap: {
    flex: 1,
    paddingTop: 12,
  },
  iconChip: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 16,
    backgroundColor: "rgba(45,90,61,0.10)",
  },
  title: {
    fontSize: 36,
    lineHeight: 42,
    marginBottom: 14,
  },
  body: {
    fontSize: 16,
    lineHeight: 24,
  },
  dots: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginBottom: 22,
    height: 8,
    alignItems: "center",
  },
  dot: { height: 6, borderRadius: 3 },
  cta: {
    height: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
});
