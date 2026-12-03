import { NextResponse } from "next/server";
import { getSupabase } from "@/lib/supabase";

export const runtime = "nodejs";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body.name ?? "").trim().slice(0, 40);
    const age = Number(body.age);
    const healthNotes = String(body.healthNotes ?? "").trim().slice(0, 300);

    if (!name || !Number.isFinite(age) || age < 3 || age > 120) {
      return NextResponse.json({ error: "Invalid profile" }, { status: 400 });
    }

    const supabase = getSupabase();
    if (!supabase) return NextResponse.json({ id: null });

    const { data, error } = await supabase
      .from("profiles")
      .insert({ name, age, health_notes: healthNotes || null })
      .select("id")
      .single();

    if (error) {
      console.error("Supabase profile insert failed:", error.message);
      return NextResponse.json({ id: null });
    }
    return NextResponse.json({ id: data.id });
  } catch {
    return NextResponse.json({ error: "Bad request" }, { status: 400 });
  }
}
