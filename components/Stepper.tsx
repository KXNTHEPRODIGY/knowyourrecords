"use client";

import { useRef } from "react";
import gsap from "gsap";

type Props = {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  label: string;
};

export default function Stepper({ value, onChange, min = 0, max = 9, label }: Props) {
  const valueRef = useRef<HTMLSpanElement>(null);

  const bump = (dir: 1 | -1) => {
    const next = Math.min(max, Math.max(min, value + dir));
    if (next === value) return;
    onChange(next);
    // tactile pop on the number
    const el = valueRef.current;
    if (el) {
      gsap.fromTo(
        el,
        { scale: dir === 1 ? 0.6 : 1.3, y: dir === 1 ? 10 : -10, opacity: 0.3 },
        { scale: 1, y: 0, opacity: 1, duration: 0.32, ease: "back.out(2.2)" }
      );
    }
  };

  return (
    <div className="stepper" role="group" aria-label={label}>
      <button
        className="btn"
        onClick={() => bump(-1)}
        disabled={value <= min}
        aria-label={`Decrease ${label}`}
      >
        −
      </button>
      <span className="value" ref={valueRef} aria-live="polite">
        {value}
      </span>
      <button
        className="btn"
        onClick={() => bump(1)}
        disabled={value >= max}
        aria-label={`Increase ${label}`}
      >
        +
      </button>
    </div>
  );
}
