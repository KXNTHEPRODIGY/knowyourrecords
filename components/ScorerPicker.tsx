"use client";

import type { ScorerInput } from "@/lib/types";

type Props = {
  roster: string[];
  scorers: ScorerInput[];
  onChange: (next: ScorerInput[]) => void;
  max?: number;
};

export default function ScorerPicker({ roster, scorers, onChange, max = 5 }: Props) {
  const countFor = (name: string) =>
    scorers.find((s) => s.name === name)?.count ?? 0;

  const setCount = (name: string, count: number) => {
    const next = scorers.filter((s) => s.name !== name);
    if (count > 0) next.push({ name, count });
    onChange(next);
  };

  return (
    <div className="scorers">
      <div className="label">Goal scorers</div>
      {roster.map((name) => {
        const c = countFor(name);
        return (
          <div className={`scorer-row${c > 0 ? " active" : ""}`} key={name}>
            <span className="pname">{name}</span>
            <div className="scorer-mini">
              <button
                className="btn"
                onClick={() => setCount(name, Math.max(0, c - 1))}
                disabled={c <= 0}
                aria-label={`One fewer goal for ${name}`}
              >
                −
              </button>
              <span className={`cnt${c === 0 ? " zero" : ""}`}>{c}</span>
              <button
                className="btn"
                onClick={() => setCount(name, Math.min(max, c + 1))}
                disabled={c >= max}
                aria-label={`One more goal for ${name}`}
              >
                +
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
