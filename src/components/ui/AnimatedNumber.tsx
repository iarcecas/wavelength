"use client";

import { useEffect, useRef, useState } from "react";
import { animate, useMotionValue } from "motion/react";

interface AnimatedNumberProps {
  value: number;
  formatter?: (n: number) => string;
  className?: string;
  duration?: number;
}

export function AnimatedNumber({
  value,
  formatter = (n) => Math.round(n).toLocaleString(),
  className = "",
  duration = 0.75,
}: AnimatedNumberProps) {
  const mv = useMotionValue(value);
  const [display, setDisplay] = useState(() => formatter(value));
  const prevRef = useRef(value);
  const formatterRef = useRef(formatter);
  formatterRef.current = formatter;

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;
    mv.set(startVal);
    const controls = animate(mv, value, {
      duration,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (latest) => {
        setDisplay(formatterRef.current(latest));
      },
    });
    return () => controls.stop();
  }, [value, duration, mv]);

  return <span className={`tabular-nums ${className}`}>{display}</span>;
}
