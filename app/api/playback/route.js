import { createClient } from "@supabase/supabase-js";
import { decode, readMarks } from "../../../lib/playback.mjs";
export const maxDuration = 300;
export async function POST(request) {
  const authorization = request.headers.get("authorization");
  if (!authorization?.startsWith("Bearer "))
    return new Response(null, { status: 401 });
  const db = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      global: { headers: { Authorization: authorization } },
      auth: { persistSession: false },
    },
  );
  const {
    data: { user },
  } = await db.auth.getUser(authorization.slice(7));
  if (!user) return new Response(null, { status: 401 });
  const { id, mode } = await request.json();
  const { data: row } = await db
    .from("recordings")
    .select(mode === "marks" ? "id,path,parts,original" : "id,path")
    .eq("owner", user.id)
    .eq("id", id)
    .not("completed_at", "is", null)
    .single();
  if (!row) return new Response(null, { status: 404 });
  try {
    if (mode === "marks") return Response.json(await readMarks(db, row));
    const audio = await decode(db, row.path, false);
    return new Response(new Blob([audio]).stream(), {
      headers: {
        "Content-Type": "audio/mpeg",
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error(
      "Playback failed",
      mode === "marks" ? "marks" : "audio",
      error.code ?? error.name,
    );
    return new Response(null, { status: 502 });
  }
}
