import { NextResponse } from "next/server";
import { buildSystemPrompt, outOfScopeReply, OUT_OF_SCOPE_TOKEN, Profile } from "@/lib/prompt";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";

type ChatMsg = { role: "user" | "bot"; text: string };

const MAX_MSG_LEN = 800;
const MAX_HISTORY = 12;
const MAX_IMAGE_CHARS = 3_000_000; // ~2.2 MB image after base64
const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/;

export async function POST(req: Request) {
  const apiKey = process.env.OPENROUTER_API_KEY;
  const model = process.env.OPENROUTER_MODEL || "google/gemini-3.6-flash";
  if (!apiKey) {
    return NextResponse.json({ error: "Server is missing OPENROUTER_API_KEY" }, { status: 500 });
  }

  let body: { profile?: Profile; profileId?: string | null; messages?: ChatMsg[]; image?: string };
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

  let image: string | undefined;
  if (typeof body.image === "string" && body.image) {
    if (body.image.length > MAX_IMAGE_CHARS || !IMAGE_RE.test(body.image)) {
      return NextResponse.json({ error: "That photo is too big or not supported. Please try a JPG or PNG." }, { status: 400 });
    }
    image = body.image;
  }

  // Start the conversation with a user turn.
  while (history.length && history[0].role !== "user") history.shift();

  const messages = [
    { role: "system", content: buildSystemPrompt(profile) },
    ...history.map((m, i) => {
      const isLastUser = i === history.length - 1 && m.role === "user";
      if (isLastUser && image) {
        return {
          role: "user",
          content: [
            { type: "text", text: `${m.text}\n\n(The user attached a photo. Follow the PHOTOS rules.)` },
            { type: "image_url", image_url: { url: image } },
          ],
        };
      }
      return { role: m.role === "user" ? "user" : "assistant", content: m.text };
    }),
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
      { profile_id: body.profileId, role: "user", content: image ? `[📷 photo] ${last.text}` : last.text },
      { profile_id: body.profileId, role: "bot", content: finalReply, out_of_scope: outOfScope },
    ]);
    if (error) console.error("Supabase message insert failed:", error.message);
  }

  return NextResponse.json({ reply: finalReply, outOfScope });
}
