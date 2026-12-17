import { io } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";
import { BUCKET } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  ctx: RouteContext<"/media/[id]">,
) {
  await io();
  const { id } = await ctx.params;
  const supabase = await createClient();

  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims) return new Response("Unauthorized", { status: 401 });

  // RLS memastikan hanya pemilik yang bisa menemukan baris ini
  const { data: media } = await supabase
    .from("todo_media")
    .select("path, name, mime_type")
    .eq("id", id)
    .maybeSingle();
  if (!media) return new Response("Not found", { status: 404 });

  const download =
    !media.mime_type.startsWith("image/") ||
    request.nextUrl.searchParams.has("download");

  const { data, error } = await supabase.storage
    .from(BUCKET)
    .createSignedUrl(media.path, 60, download ? { download: media.name } : {});
  if (error) return new Response("Not found", { status: 404 });

  const response = NextResponse.redirect(data.signedUrl);
  response.headers.set("Cache-Control", "private, no-store");
  return response;
}
