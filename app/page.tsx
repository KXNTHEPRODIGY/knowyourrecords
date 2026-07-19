"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import Stepper from "@/components/Stepper";
import ScorerPicker from "@/components/ScorerPicker";
import RecordReveal from "@/components/RecordReveal";
import BallsBackground from "@/components/BallsBackground";
import { HOME, AWAY } from "@/data/teams";
import { matchRecords } from "@/lib/rules";
import type { Prediction, RecordDef, ScorerInput } from "@/lib/types";

type Phase = "input" | "reveal" | "verdict";

type SideScore = { name: string; score: number | null };
type RealityState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "unavailable"; reason?: string }
  | { status: "ok"; matchStatus?: string; home?: SideScore; away?: SideScore };

export default function Home() {
  const [homeScore, setHomeScore] = useState(3);
  const [awayScore, setAwayScore] = useState(2);
  const [homeScorers, setHomeScorers] = useState<ScorerInput[]>([
    { name: "Lamine Yamal", count: 1 },
  ]);
  const [awayScorers, setAwayScorers] = useState<ScorerInput[]>([
    { name: "Lionel Messi", count: 2 },
  ]);

  const [phase, setPhase] = useState<Phase>("input");
  const [matched, setMatched] = useState<RecordDef[]>([]);
  const [index, setIndex] = useState(0);
  const [narrations, setNarrations] = useState<Record<string, string>>({});
  const [reality, setReality] = useState<RealityState>({ status: "idle" });

  const inputRef = useRef<HTMLDivElement>(null);

  const prediction: Prediction = useMemo(
    () => ({
      home: { name: HOME.name, score: homeScore, scorers: homeScorers },
      away: { name: AWAY.name, score: awayScore, scorers: awayScorers },
    }),
    [homeScore, awayScore, homeScorers, awayScorers]
  );

  // Fetch a broadcast narration line; fall back gracefully on any failure.
  const loadNarration = useCallback(
    async (record: RecordDef) => {
      if (narrations[record.id]) return;
      // Show the fallback immediately so the reveal never blocks on the network…
      setNarrations((prev) => ({ ...prev, [record.id]: record.narrationFallback }));
      try {
        const res = await fetch("/api/narrate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            label: record.label,
            description: record.description,
          }),
        });
        if (!res.ok) return; // keep fallback
        const data = (await res.json()) as { line?: string };
        if (data.line && data.line.trim()) {
          setNarrations((prev) => ({ ...prev, [record.id]: data.line!.trim() }));
        }
      } catch {
        // keep fallback
      }
    },
    [narrations]
  );

  const runReveal = () => {
    const results = matchRecords(prediction);
    setMatched(results);
    setIndex(0);
    if (results.length > 0) {
      void loadNarration(results[0]);
      setPhase("reveal");
    } else {
      setPhase("verdict");
    }
  };

  const goNext = () => {
    if (index + 1 < matched.length) {
      const nextIdx = index + 1;
      setIndex(nextIdx);
      void loadNarration(matched[nextIdx]);
    } else {
      setPhase("verdict");
    }
  };

  const goPrev = () => {
    if (index > 0) setIndex(index - 1);
  };

  const reset = () => {
    setPhase("input");
    setMatched([]);
    setIndex(0);
    setReality({ status: "idle" });
  };

  // Compare the prediction against the real/final result from football-data.org.
  const checkReality = async () => {
    setReality({ status: "loading" });
    try {
      const res = await fetch("/api/score");
      const data = (await res.json()) as {
        available: boolean;
        reason?: string;
        status?: string;
        home?: { name: string; score: number | null };
        away?: { name: string; score: number | null };
      };
      if (!data.available) {
        setReality({ status: "unavailable", reason: data.reason });
        return;
      }
      setReality({
        status: "ok",
        matchStatus: data.status,
        home: data.home,
        away: data.away,
      });
    } catch {
      setReality({ status: "unavailable", reason: "Could not reach the score service." });
    }
  };

  // ---------- REVEAL ----------
  if (phase === "reveal" && matched.length > 0) {
    const record = matched[index];
    return (
      <RecordReveal
        key={record.id}
        record={record}
        index={index}
        total={matched.length}
        narration={narrations[record.id] ?? record.narrationFallback}
        narrationReady={Boolean(narrations[record.id])}
        onNext={goNext}
        onPrev={goPrev}
        isFirst={index === 0}
        isLast={index === matched.length - 1}
      />
    );
  }

  // ---------- VERDICT ----------
  if (phase === "verdict") {
    return (
      <main className="app">
        <div className="verdict">
          {matched.length > 0 ? (
            <>
              <div className="big" style={{ color: "var(--gold)" }}>
                {matched.length} record{matched.length > 1 ? "s" : ""} shattered
              </div>
              <p>
                {HOME.flag} {HOME.name} {homeScore}–{awayScore} {AWAY.name}{" "}
                {AWAY.flag} would rewrite the history books.
              </p>
            </>
          ) : (
            <>
              <div className="big">No records broken</div>
              <p>
                {HOME.flag} {HOME.name} {homeScore}–{awayScore} {AWAY.name}{" "}
                {AWAY.flag} is a fine result — but history stands. Try a wilder
                scoreline.
              </p>
            </>
          )}
          <RealityPanel
            reality={reality}
            onCheck={checkReality}
            prediction={{ home: homeScore, away: awayScore }}
          />

          <button className="ghost-btn" onClick={reset}>
            ← Change prediction
          </button>
        </div>
      </main>
    );
  }

  // ---------- INPUT ----------
  return (
    <>
      <BallsBackground />
      <main className="app" ref={inputRef}>
      <header className="masthead">
        <span className="kicker">World Cup 2026 · The Final</span>
        <h1>Know Your Records</h1>
        <span className="sub">
          Call the final scoreline. We&apos;ll show you the records it breaks.
        </span>
      </header>

      <div className="matchup">
        <TeamCard
          side="home"
          meta={HOME}
          score={homeScore}
          onScore={setHomeScore}
          scorers={homeScorers}
          onScorers={setHomeScorers}
        />
        <span className="vs">VS</span>
        <TeamCard
          side="away"
          meta={AWAY}
          score={awayScore}
          onScore={setAwayScore}
          scorers={awayScorers}
          onScorers={setAwayScorers}
        />
      </div>

      <div className="scoreline-preview">
        <b>{HOME.short}</b> {homeScore} — {awayScore} <b>{AWAY.short}</b>
      </div>

      <button className="cta" onClick={runReveal}>
        Reveal the Records
      </button>

      <p className="hint">
        built by{" "}
        <a
          href="https://gmi-dev.xyz"
          target="_blank"
          rel="noopener noreferrer"
          className="credit-link"
        >
          GMI DEV
        </a>
      </p>
      </main>
    </>
  );
}

function RealityPanel({
  reality,
  onCheck,
  prediction,
}: {
  reality: RealityState;
  onCheck: () => void;
  prediction: { home: number; away: number };
}) {
  if (reality.status === "idle") {
    return (
      <button
        className="ghost-btn"
        onClick={onCheck}
        style={{ display: "block", margin: "26px auto 0" }}
      >
        ⚽ Compare with the real result
      </button>
    );
  }

  if (reality.status === "loading") {
    return <p style={{ color: "var(--ink-dim)", marginTop: 22 }}>Fetching the real score…</p>;
  }

  if (reality.status === "unavailable") {
    return (
      <p style={{ color: "var(--ink-faint)", marginTop: 22, fontSize: 13 }}>
        Live result unavailable{reality.reason ? ` — ${reality.reason}` : ""}
        <br />
        (Add a FOOTBALL_API_KEY and match id to enable this.)
      </p>
    );
  }

  // status === "ok"
  const rh = reality.home?.score;
  const ra = reality.away?.score;
  const hasScore = typeof rh === "number" && typeof ra === "number";
  const exact = hasScore && rh === prediction.home && ra === prediction.away;

  return (
    <div style={{ marginTop: 24 }}>
      <div style={{ fontSize: 12, letterSpacing: "0.2em", color: "var(--ink-faint)" }}>
        THE REAL RESULT · {reality.matchStatus ?? "—"}
      </div>
      <div
        style={{
          fontFamily: "var(--font-mono)",
          fontSize: 30,
          fontWeight: 800,
          marginTop: 8,
          color: "var(--ink)",
        }}
      >
        {reality.home?.name} {hasScore ? rh : "–"} : {hasScore ? ra : "–"}{" "}
        {reality.away?.name}
      </div>
      {hasScore && (
        <p style={{ color: exact ? "var(--gold)" : "var(--ink-dim)", marginTop: 10 }}>
          {exact
            ? "🎯 You called it exactly — bow down, oracle."
            : `Your call was ${prediction.home}–${prediction.away}. Close, but reality had other plans.`}
        </p>
      )}
    </div>
  );
}

function TeamCard({
  side,
  meta,
  score,
  onScore,
  scorers,
  onScorers,
}: {
  side: "home" | "away";
  meta: typeof HOME;
  score: number;
  onScore: (n: number) => void;
  scorers: ScorerInput[];
  onScorers: (s: ScorerInput[]) => void;
}) {
  return (
    <div className={`team-card ${side}`}>
      <div className="team-head">
        <span className="flag">{meta.flag}</span>
        <span className="name">{meta.name}</span>
      </div>
      <Stepper value={score} onChange={onScore} label={`${meta.name} score`} />
      <ScorerPicker roster={meta.roster} scorers={scorers} onChange={onScorers} />
    </div>
  );
}
