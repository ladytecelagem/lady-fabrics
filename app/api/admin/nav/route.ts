import { NextRequest, NextResponse } from "next/server";
import { requireAdmin } from "@/lib/auth/admin";
import { createServiceClient } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (!guard.ok) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  try {
    const { action, id, enabled, items } = await req.json();
    const sb = createServiceClient() as any;

    const { data: brand } = await sb.from("brands").select("id").eq("slug", "lady-fabrics").maybeSingle();
    if (!brand) return NextResponse.json({ error: "brand not found" }, { status: 500 });

    if (action === "toggle" && id) {
      const { error } = await sb.from("nav_items")
        .update({ enabled: !!enabled }).eq("id", id).eq("brand_id", brand.id);
      if (error) throw error;
      return NextResponse.json({ ok: true });
    }

    if (action === "reorder" && Array.isArray(items)) {
      for (const [i, itemId] of items.entries()) {
        const { error } = await sb.from("nav_items")
          .update({ order: i + 1 }).eq("id", itemId).eq("brand_id", brand.id);
        if (error) throw error;
      }
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ error: "invalid action" }, { status: 400 });
  } catch (e: any) {
    return NextResponse.json({ error: e.message }, { status: 500 });
  }
}
