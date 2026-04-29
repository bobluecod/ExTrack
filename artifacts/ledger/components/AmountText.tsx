import React, { useEffect, useRef, useState } from "react";
import { TextStyle } from "react-native";

import { AppText } from "./Typography";
import { formatCurrency } from "@/lib/format";
import { useSettings } from "@/contexts/SettingsContext";

type Props = {
  amount: number;
  variant?: "mono" | "monoLg" | "monoXl";
  tone?: "default" | "muted" | "primary";
  animate?: boolean;
  style?: TextStyle;
};

export function AmountText({
  amount,
  variant = "mono",
  tone = "default",
  animate = false,
  style,
}: Props) {
  const { currencySymbol } = useSettings();
  const [displayed, setDisplayed] = useState(amount);
  const fromRef = useRef(amount);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (!animate || amount === displayed) {
      setDisplayed(amount);
      fromRef.current = amount;
      return;
    }
    const start = performance.now();
    const from = fromRef.current;
    const to = amount;
    const duration = 300;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Ease-out cubic for a natural settle.
      const eased = 1 - Math.pow(1 - t, 3);
      const next = from + (to - from) * eased;
      setDisplayed(next);
      if (t < 1) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        fromRef.current = to;
      }
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, animate]);

  return (
    <AppText variant={variant} tone={tone} style={style}>
      {formatCurrency(displayed, currencySymbol)}
    </AppText>
  );
}
