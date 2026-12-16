import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

// Cores cadastradas direto no artigo (sem passar pelo Visualizer).
// slug = art-<articleId>-<code>, para nao colidir com as copias lt-<id> do visualizer.
const colourSlug = (articleId: string, code: string) =>
  `art-${articleId}-${code}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-").slice(0, 96);

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const { action, articleId, id, rows, values } = await req.json();
    const sb = createServiceClient() as any;

    const { data: brand } = await sb.from("brands").select("id").eq("slug", "lady-fabrics").maybeSingle();
    if (!brand) return NextResponse.json({ error: "brand not found" }, { status: 500 });

    // cria varias cores de uma vez (um upload de cartela)
    if (action === "bulk-create" && articleId && Array.isArray(rows)) {
      const { data: art } = await sb.from("fabric_articles")
        .select("id,name,collection_id").eq("id", articleId).eq("brand_id", brand.id).maybeSingle();
      if (!art) return NextResponse.json({ error: "article not found" }, { status: 404 });

      const payload = rows.map((r: any) => ({
        brand_id: brand.id,
        article_id: art.id,
        collection_id: art.collection_id,
        slug: colourSlug(art.id, r.code || Math.random().toString(36).slice(2, 7)),
        name: art.name,
        code: r.code ?? null,
        color_name: r.color_name ?? null,
        swatch_url: r.url,
        thumb_url: r.url,
        in_visualizer: false,
      }));

      const { data, error } = await sb.from("fabrics")
        .upsert(payload, { onConflict: "brand_id,slug" })
        .select("id,code,color_name,thumb_url,swatch_url");
      if (error) throw error;
      return NextResponse.json({ ok: true, rows: data });
    }

    if (action === "update" && id) {
      const patch: Record<string, any> = {};
      for (const k of ["code", "color_name"]) if (values && k in values) patch[k] = values[k];
      const { error } = await sb.from("fabrics").update(patch).eq("id", id).eq("brand_id", brand.id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }

    if (action === "delete" && id) {
      // cor do visualizer nunca e apagada aqui: so se desliga do artigo
      const { data: cur } = await sb.from("fabrics")
        .select("id,in_visualizer").eq("id", id).eq("brand_id", brand.id).maybeSingle();
      if (!cur) return NextResponse.json({ ok: true });
      if (cur.in_visualizer) {
        const { error } = await sb.from("fabrics")
          .update({ article_id: null, collection_id: null }).eq("id", id);
        if (error) throw error;
      } else {
        const { error } = await sb.from("fabrics").delete().eq("id", id);
        if (error) throw error;
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "invalid action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
