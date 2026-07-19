"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { RecordDef } from "@/lib/types";

type Props = {
  record: RecordDef;
  index: number;
  total: number;
  narration: string; // resolved narration (from API or fallback)
  narrationReady: boolean; // whether to start typing yet
  onNext: () => void;
  onPrev: () => void;
  isLast: boolean;
  isFirst: boolean;
};

// 12 triangular shards radiating from center — the "record shatter".
const SHARDS = Array.from({ length: 12 }, (_, i) => {
  const a0 = (i / 12) * Math.PI * 2;
  const a1 = ((i + 1) / 12) * Math.PI * 2;
  const r = 190;
  const jitter = 0.55 + (i % 3) * 0.18;
  const x1 = Math.cos(a0) * r;
  const y1 = Math.sin(a0) * r;
  const x2 = Math.cos(a1) * r * jitter;
  const y2 = Math.sin(a1) * r * jitter;
  return {
    points: `0,0 ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`,
    angle: (a0 + a1) / 2,
  };
});

export default function RecordReveal({
  record,
  index,
  total,
  narration,
  narrationReady,
  onNext,
  onPrev,
  isLast,
  isFirst,
}: Props) {
  const root = useRef<HTMLDivElement>(null);
  const statRef = useRef<HTMLDivElement>(null);
  const shardRefs = useRef<Array<SVGPolygonElement | null>>([]);
  const [typed, setTyped] = useState("");
  const [typingDone, setTypingDone] = useState(false);

  const { stat, accent } = record;
  const words = record.label.split(" ");

  // ---- Main entrance timeline ----
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: "power3.out" } });

      // 0. flash
      tl.fromTo(
        ".flash",
        { opacity: 0.9 },
        { opacity: 0, duration: 0.5, ease: "power2.out" }
      );

      // 1. kicker slides in
      tl.from(
        ".record-kicker",
        { y: -20, opacity: 0, duration: 0.4 },
        0.05
      );

      // 2. shatter — shards burst outward
      tl.fromTo(
        shardRefs.current,
        { x: 0, y: 0, rotate: 0, scale: 0.2, opacity: 0.9 },
        {
          x: (i) => Math.cos(SHARDS[i].angle) * (160 + (i % 4) * 40),
          y: (i) => Math.sin(SHARDS[i].angle) * (160 + (i % 4) * 40),
          rotate: (i) => (i % 2 ? 1 : -1) * (120 + i * 12),
          scale: 1.1,
          opacity: 0,
          duration: 0.9,
          ease: "power2.out",
          stagger: 0.02,
        },
        0.15
      );

      // 3. big stat slams in + counter roll-up
      const statEl = statRef.current;
      const proxy = { n: 0 };
      tl.fromTo(
        statEl,
        { scale: 1.8, opacity: 0, filter: "blur(14px)" },
        { scale: 1, opacity: 1, filter: "blur(0px)", duration: 0.5, ease: "power4.out" },
        0.2
      );
      tl.to(
        proxy,
        {
          n: stat.value,
          duration: 0.9,
          ease: "power1.inOut",
          onUpdate: () => {
            if (statEl) {
              statEl.textContent =
                (stat.prefix ?? "") +
                Math.round(proxy.n).toString() +
                (stat.suffix ?? "");
            }
          },
        },
        0.28
      );
      // tiny overshoot punch when it lands
      tl.to(statEl, { scale: 1.06, duration: 0.12, yoyo: true, repeat: 1 }, 1.1);

      // 4. caption
      tl.from(".stat-caption", { y: 14, opacity: 0, duration: 0.4 }, 0.9);

      // 5. label words stagger up
      tl.from(
        ".label-word",
        { y: 40, opacity: 0, rotateX: -60, duration: 0.5, stagger: 0.06 },
        1.05
      );

      // 6. description
      tl.from(".record-desc", { y: 16, opacity: 0, duration: 0.5 }, 1.35);

      // 7. narration container appears (text types separately)
      tl.from(".narration", { opacity: 0, duration: 0.5 }, 1.55);
    }, root);

    return () => ctx.revert();
    // record.id drives a remount via key in the parent, so deps stay minimal
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---- Typewriter for the narration line ----
  useEffect(() => {
    if (!narrationReady || !narration) return;
    setTyped("");
    setTypingDone(false);
    const proxy = { i: 0 };
    const tween = gsap.to(proxy, {
      i: narration.length,
      duration: Math.min(2.4, 0.28 + narration.length * 0.022),
      ease: "none",
      delay: 1.7,
      onUpdate: () => setTyped(narration.slice(0, Math.round(proxy.i))),
      onComplete: () => setTypingDone(true),
    });
    return () => {
      tween.kill();
    };
  }, [narration, narrationReady]);

  return (
    <div className="stage" ref={root}>
      <div className="flash" aria-hidden style={flashStyle} />

      <div className="dots" aria-hidden>
        {Array.from({ length: total }).map((_, i) => (
          <span key={i} className={`dot${i === index ? " on" : ""}`} />
        ))}
      </div>

      <div className="stage-inner">
        <div className="reveal-count">
          Record {index + 1} / {total}
        </div>

        <div className={`record-kicker ${accent}`}>Record Broken</div>

        {/* Shatter SVG sits behind the stat */}
        <svg
          className="shatter"
          viewBox="-260 -260 520 520"
          aria-hidden
          preserveAspectRatio="xMidYMid meet"
        >
          <defs>
            <linearGradient id={`shardgrad-${record.id}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#ffffff" stopOpacity="0.9" />
              <stop offset="1" stopColor="#7fdfff" stopOpacity="0.25" />
            </linearGradient>
          </defs>
          {SHARDS.map((s, i) => (
            <polygon
              key={i}
              ref={(el) => {
                shardRefs.current[i] = el;
              }}
              points={s.points}
              fill={`url(#shardgrad-${record.id})`}
              stroke="rgba(255,255,255,0.5)"
              strokeWidth="0.6"
            />
          ))}
        </svg>

        <div className={`big-stat ${accent}`} ref={statRef}>
          {(stat.prefix ?? "") + "0" + (stat.suffix ?? "")}
        </div>
        <div className="stat-caption">{stat.caption}</div>

        <h2 className="record-label" style={{ perspective: 600 }}>
          {words.map((w, i) => (
            <span
              key={i}
              className="label-word"
              style={{ display: "inline-block", marginRight: "0.28em" }}
            >
              {w}
            </span>
          ))}
        </h2>

        <p className="record-desc">{record.description}</p>

        <p className="narration">
          {narrationReady ? (
            <>
              {typed}
              {!typingDone && <span className="caret" />}
            </>
          ) : (
            <span style={{ opacity: 0.5 }}>…</span>
          )}
        </p>
      </div>

      <div className="reveal-nav">
        {!isFirst && (
          <button onClick={onPrev} aria-label="Previous record">
            ← Prev
          </button>
        )}
        <button className="primary" onClick={onNext} aria-label="Next">
          {isLast ? "See Verdict" : "Next Record →"}
        </button>
      </div>
    </div>
  );
}

const flashStyle: React.CSSProperties = {
  position: "absolute",
  inset: 0,
  background: "radial-gradient(circle at 50% 40%, #ffffff, #bfefff 40%, transparent 70%)",
  pointerEvents: "none",
  zIndex: 5,
};
