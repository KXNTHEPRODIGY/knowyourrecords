import rawRecords from "@/data/records.json";
import type { Condition, Op, Prediction, RecordDef } from "./types";

// The dataset is authored as JSON; cast once to the typed shape.
export const RECORDS = rawRecords as RecordDef[];

// ---- Deterministic helpers ----

function compare(op: Op, a: number, b: number): boolean {
  switch (op) {
    case ">=":
      return a >= b;
    case ">":
      return a > b;
    case "==":
      return a === b;
    case "<=":
      return a <= b;
    case "<":
      return a < b;
  }
}

function normalizeName(name: string): string {
  return name.trim().toLowerCase();
}

/** Total goals scored by a named player across both teams. */
function playerGoals(pred: Prediction, player: string): number {
  const target = normalizeName(player);
  let total = 0;
  for (const team of [pred.home, pred.away]) {
    for (const scorer of team.scorers) {
      if (normalizeName(scorer.name) === target) {
        total += scorer.count;
      }
    }
  }
  return total;
}

/** Highest goal count belonging to any single scorer. */
function topScorerCount(pred: Prediction): number {
  let max = 0;
  for (const team of [pred.home, pred.away]) {
    for (const scorer of team.scorers) {
      if (scorer.count > max) max = scorer.count;
    }
  }
  return max;
}

function totalGoals(pred: Prediction): number {
  return pred.home.score + pred.away.score;
}

function margin(pred: Prediction): number {
  return Math.abs(pred.home.score - pred.away.score);
}

// ---- Condition evaluator (pure, deterministic — never an LLM guess) ----

export function evaluateCondition(condition: Condition, pred: Prediction): boolean {
  switch (condition.type) {
    case "playerGoals":
      return compare(condition.op, playerGoals(pred, condition.player), condition.value);
    case "teamScore":
      return compare(condition.op, pred[condition.team].score, condition.value);
    case "totalGoals":
      return compare(condition.op, totalGoals(pred), condition.value);
    case "margin":
      return compare(condition.op, margin(pred), condition.value);
    case "winner":
      return condition.team === "home"
        ? pred.home.score > pred.away.score
        : pred.away.score > pred.home.score;
    case "draw":
      return pred.home.score === pred.away.score;
    case "anyScorer":
      return compare(condition.op, topScorerCount(pred), condition.value);
    case "and":
      return condition.clauses.every((c) => evaluateCondition(c, pred));
    case "or":
      return condition.clauses.some((c) => evaluateCondition(c, pred));
    case "not":
      return !evaluateCondition(condition.clause, pred);
  }
}

/**
 * The rules engine. Given a prediction, return every record whose condition
 * matches — in dataset order. Fully deterministic.
 */
export function matchRecords(pred: Prediction): RecordDef[] {
  return RECORDS.filter((record) => evaluateCondition(record.condition, pred));
}
