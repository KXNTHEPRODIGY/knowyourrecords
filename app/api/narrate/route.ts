import { NextRequest, NextResponse } from "next/server";

// OpenRouter exposes an OpenAI-compatible endpoint; we call the DeepSeek V3
// model through it (the key is an OpenRouter `sk-or-v1-…` key).
const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MODEL = "deepseek/deepseek-chat"; // DeepSeek V3 via OpenRouter

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Body = { label?: string; description?: string };

/** A safe, punchy broadcast line used whenever the model is unavailable. */
function fallbackLine(label: string, description: string): string {
  const clean = description?.trim();
  if (clean) return clean;
  if (label?.trim()) return `${label.trim()} — history in the making!`;
  return "A moment for the history books!";
}

export async function POST(req: NextRequest) {
  let body: Body = {};
  try {
    body = (await req.json()) as Body;
  } catch {
    // ignore — treated as empty
  }
  const label = (body.label ?? "").toString().slice(0, 200);
  const description = (body.description ?? "").toString().slice(0, 400);

  const apiKey = process.env.OPENROUTER_API_KEY;

  // No key configured → graceful fallback, still a 200 so the UI flows.
  if (!apiKey) {
    return NextResponse.json({
      line: fallbackLine(label, description),
      source: "fallback",
    });
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(OPENROUTER_URL, {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        // Optional OpenRouter attribution headers.
        "HTTP-Referer": "https://know-your-records.vercel.app",
        "X-Title": "Know Your Records",
      },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.9,
        max_tokens: 60,
        messages: [
          {
            role: "system",
            content:
              "You are a world-class football broadcast commentator. Given a sporting record that has just been broken in the 2026 World Cup Final, respond with ONE punchy, electric sentence — no more than 22 words. No quotes, no emojis, no preamble. Pure commentary energy.",
          },
          {
            role: "user",
            content: `Record: ${label}\nContext: ${description}`,
          },
        ],
      }),
    });

    if (!res.ok) {
      return NextResponse.json({
        line: fallbackLine(label, description),
        source: "fallback",
      });
    }

    const data = await res.json();
    const line: string | undefined = data?.choices?.[0]?.message?.content
      ?.toString()
      .trim()
      .replace(/^["']|["']$/g, "");

    if (!line) {
      return NextResponse.json({
        line: fallbackLine(label, description),
        source: "fallback",
      });
    }

    return NextResponse.json({ line, source: "ai" });
  } catch {
    return NextResponse.json({
      line: fallbackLine(label, description),
      source: "fallback",
    });
  } finally {
    clearTimeout(timeout);
  }
}
