import { NextRequest, NextResponse } from "next/server";

// football-data.org v4 — fetch a single match by id.
const BASE = "https://api.football-data.org/v4/matches";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type ScorePayload = {
  available: boolean;
  status?: string; // e.g. "TIMED", "IN_PLAY", "FINISHED"
  home?: { name: string; score: number | null };
  away?: { name: string; score: number | null };
  utcDate?: string;
  reason?: string;
};

export async function GET(req: NextRequest) {
  const apiKey = process.env.FOOTBALL_API_KEY;

  // The specific final's match id can be passed in or set via env once known.
  const matchId =
    req.nextUrl.searchParams.get("matchId") ??
    process.env.FOOTBALL_MATCH_ID ??
    "";

  if (!apiKey) {
    return NextResponse.json<ScorePayload>({
      available: false,
      reason: "FOOTBALL_API_KEY is not configured.",
    });
  }
  if (!matchId) {
    return NextResponse.json<ScorePayload>({
      available: false,
      reason: "No matchId provided (pass ?matchId= or set FOOTBALL_MATCH_ID).",
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);

  try {
    const res = await fetch(`${BASE}/${encodeURIComponent(matchId)}`, {
      signal: controller.signal,
      headers: { "X-Auth-Token": apiKey },
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json<ScorePayload>({
        available: false,
        reason: `football-data.org responded ${res.status}.`,
      });
    }

    const m = await res.json();
    const full = m?.score?.fullTime ?? {};

    return NextResponse.json<ScorePayload>({
      available: true,
      status: m?.status,
      utcDate: m?.utcDate,
      home: { name: m?.homeTeam?.name ?? "Home", score: full.home ?? null },
      away: { name: m?.awayTeam?.name ?? "Away", score: full.away ?? null },
    });
  } catch (err) {
    return NextResponse.json<ScorePayload>({
      available: false,
      reason: err instanceof Error && err.name === "AbortError"
        ? "Request to football-data.org timed out."
        : "Failed to reach football-data.org.",
    });
  } finally {
    clearTimeout(timeout);
  }
}
