// ---- Prediction input model ----

export type ScorerInput = {
  name: string;
  count: number;
};

export type TeamInput = {
  name: string;
  score: number;
  scorers: ScorerInput[];
};

export type Prediction = {
  home: TeamInput; // Spain
  away: TeamInput; // Argentina
};

// ---- Condition DSL ----
// Conditions are pure data (serializable in records.json) and are evaluated by
// deterministic code in lib/rules.ts. No LLM is ever involved in matching.

export type Op = ">=" | ">" | "==" | "<=" | "<";

export type Condition =
  | { type: "playerGoals"; player: string; op: Op; value: number }
  | { type: "teamScore"; team: "home" | "away"; op: Op; value: number }
  | { type: "totalGoals"; op: Op; value: number }
  | { type: "margin"; op: Op; value: number } // absolute goal difference
  | { type: "winner"; team: "home" | "away" }
  | { type: "draw" }
  | { type: "anyScorer"; op: Op; value: number } // any single scorer meeting count op value
  | { type: "and"; clauses: Condition[] }
  | { type: "or"; clauses: Condition[] }
  | { type: "not"; clause: Condition };

// ---- Record dataset shape ----

export type RecordStat = {
  value: number;
  prefix?: string;
  suffix?: string;
  caption: string; // e.g. "WORLD CUP GOALS"
};

export type RecordDef = {
  id: string;
  label: string; // punchy headline shown in the reveal
  description: string; // one-line factual explanation
  condition: Condition; // deterministic, testable rule
  stat: RecordStat; // drives the counter roll-up
  accent: "spain" | "argentina" | "neutral"; // theming for the reveal
  narrationFallback: string; // broadcast line used if /api/narrate fails
};
