import { NextResponse } from "next/server";
import { buildSystemPrompt, outOfScopeReply, OUT_OF_SCOPE_TOKEN, Profile } from "@/lib/prompt";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";

type ChatMsg = { role: "user" | "bot"; text: string };

const MAX_MSG_LEN = 800;
const MAX_HISTORY = 12;

export async function POST(req: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL || "google/gemini-3.6-flash";
  if (!apiKey) {
    return NextResponse.json({ error: "Server is missing OPENROUTER_API_KEY" }, { status: 500 });
  }

  let body: { profile?: Profile; profileId?: string | null; messages?: ChatMsg[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }

  const profile: Profile = {
    name: String(body.profile?.name ?? "friend").slice(0, 40),
    age: Number(body.profile?.age) || 18,
    healthNotes: String(body.profile?.healthNotes ?? "").slice(0, 300),
  };

  const history = (Array.isArray(body.messages) ? body.messages : [])
    .filter((m) => m && (m.role === "user" || m.role === "bot") && typeof m.text === "string")
    .slice(-MAX_HISTORY)
    .map((m) => ({ role: m.role, text: m.text.slice(0, MAX_MSG_LEN) }));

  const last = history[history.length - 1];
  if (!last || last.role !== "user" || !last.text.trim()) {
    return NextResponse.json({ error: "No question sent" }, { status: 400 });
  }

  // Start the conversation with a user turn.
  while (history.length && history[0].role !== "user") history.shift();

  const messages = [
    { role: "system", content: buildSystemPrompt(profile) },
    ...history.map((m) => ({ role: m.role === "user" ? "user" : "assistant", content: m.text })),
  ];

  let reply = "";
  try {
    const res = await fetch("https://openrouter.ai/api/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
        // Optional: shows your app name in your OpenRouter dashboard
        "HTTP-Referer": process.env.SITE_URL || "https://sanjeevi.vercel.app",
        "X-Title": "Sanjeevi",
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: 2048,
        reasoning: { effort: "low" },
      }),
    });

    if (!res.ok) {
      const errText = await res.text();
      console.error("OpenRouter error", res.status, errText);
      return NextResponse.json(
        { error: "Sanju is having trouble thinking right now. Please try again in a moment." },
        { status: 502 }
      );
    }

    const data = await res.json();
    const content = data?.choices?.[0]?.message?.content;
    reply = (typeof content === "string" ? content : "").trim();
  } catch (e) {
    console.error("OpenRouter request failed", e);
    return NextResponse.json({ error: "Network problem. Please try again." }, { status: 502 });
  }

  const outOfScope = !reply || reply.includes(OUT_OF_SCOPE_TOKEN);
  const finalReply = outOfScope ? outOfScopeReply(profile.name) : reply;

  // Save the exchange (fire-and-forget style, never blocks the answer on failure)
  const supabase = getSupabase();
  if (supabase && body.profileId) {
    const { error } = await supabase.from("messages").insert([
      { profile_id: body.profileId, role: "user", content: last.text },
      { profile_id: body.profileId, role: "bot", content: finalReply, out_of_scope: outOfScope },
    ]);
    if (error) console.error("Supabase message insert failed:", error.message);
  }

  return NextResponse.json({ reply: finalReply, outOfScope });
}
