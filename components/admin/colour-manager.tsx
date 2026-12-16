"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";

type Colour = {
  id: string;
  code: string | null;
  color_name: string | null;
  thumb_url: string | null;
  swatch_url: string | null;
  in_visualizer?: boolean;
};

// "Ariane 05 - Sage.jpg" -> code 05, nome Sage
function parseName(filename: string) {
  const base = filename.replace(/\.[a-z0-9]+$/i, "").trim();
  const m = base.match(/(\d{2,4})\s*[-–_]?\s*(.*)$/);
  if (m) return { code: m[1], color_name: (m[2] || "").trim() || null };
  return { code: base.slice(0, 12), color_name: null };
}

export function ColourManager({ articleId, initial }: { articleId: string; initial: Colour[] }) {
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Colour[]>(initial);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const post = async (body: any) => {
    const res = await fetch("/api/admin/colours", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const j = await res.json();
    if (!res.ok) throw new Error(j.error || "failed");
    return j;
  };

  const addFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setErr(""); setMsg("");
    try {
      const uploaded: { url: string; code: string; color_name: string | null }[] = [];
      const list = Array.from(files);
      for (const [i, f] of list.entries()) {
        setProgress(`Enviando ${i + 1}/${list.length}…`);
        const fd = new FormData();
        fd.append("file", f);
        fd.append("folder", "colours");
        // eslint-disable-next-line no-await-in-loop
        const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
        // eslint-disable-next-line no-await-in-loop
        const j = await res.json();
        if (!res.ok) throw new Error(j.error);
        uploaded.push({ url: j.url, ...parseName(f.name) });
      }
      setProgress("Salvando…");
      const out = await post({ action: "bulk-create", articleId, rows: uploaded });
      setRows(rs => {
        const byId = new Map(rs.map(r => [r.id, r]));
        (out.rows ?? []).forEach((r: Colour) => byId.set(r.id, r));
        return Array.from(byId.values()).sort(
          (a, b) => (parseInt(a.code || "0") || 0) - (parseInt(b.code || "0") || 0));
      });
      setMsg(`${uploaded.length} cores adicionadas.`);
      router.refresh();
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(false); setProgress(""); if (ref.current) ref.current.value = ""; }
  };

  const save = async (r: Colour, k: "code" | "color_name", v: string) => {
    setRows(rs => rs.map(x => x.id === r.id ? { ...x, [k]: v } : x));
    try { await post({ action: "update", id: r.id, values: { [k]: v || null } }); }
    catch (e: any) { setErr(e.message); }
  };

  const del = async (r: Colour) => {
    if (!confirm(`Remover a cor ${r.code ?? ""}?`)) return;
    try {
      await post({ action: "delete", id: r.id });
      setRows(rs => rs.filter(x => x.id !== r.id));
      router.refresh();
    } catch (e: any) { setErr(e.message); }
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <p className="text-xs uppercase tracking-widest text-stone">Colours ({rows.length})</p>
        <button onClick={() => ref.current?.click()} disabled={busy}
          className="text-[11px] uppercase tracking-widest border border-ink/20 px-3 h-8 hover:border-ink disabled:opacity-40">
          {busy ? (progress || "Enviando…") : "+ Upload da cartela"}
        </button>
      </div>

      <p className="text-xs text-stone mb-5">
        Selecione várias imagens de uma vez. O nome do arquivo vira código e cor —
        <code className="mx-1">05 Sage.jpg</code> → código <b>05</b>, cor <b>Sage</b>. Dá para corrigir abaixo.
      </p>

      {err && <p className="text-sm text-red-600 border border-red-200 bg-red-50 p-3 mb-4">{err}</p>}
      {msg && <p className="text-sm text-green-700 border border-green-200 bg-green-50 p-3 mb-4">{msg}</p>}

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-4">
        {rows.map(r => (
          <div key={r.id} className="group">
            <div className="relative aspect-square border border-ink/10 overflow-hidden bg-bone/40">
              {(r.thumb_url || r.swatch_url) &&
                /* eslint-disable-next-line @next/next/no-img-element */
                <img src={(r.thumb_url || r.swatch_url) as string} alt="" className="w-full h-full object-cover" />}
              <button onClick={() => del(r)}
                className="absolute top-1 right-1 w-6 h-6 bg-paper/90 text-xs opacity-0 group-hover:opacity-100 transition hover:text-red-600">✕</button>
              {r.in_visualizer && (
                <span className="absolute bottom-1 left-1 text-[9px] uppercase tracking-widest bg-paper/90 px-1">viz</span>
              )}
            </div>
            <input defaultValue={r.code ?? ""} placeholder="código"
              onBlur={e => save(r, "code", e.target.value)}
              className="w-full mt-1 text-xs border-b border-ink/15 bg-transparent focus:outline-none focus:border-ink" />
            <input defaultValue={r.color_name ?? ""} placeholder="nome da cor"
              onBlur={e => save(r, "color_name", e.target.value)}
              className="w-full mt-1 text-[11px] text-stone border-b border-ink/10 bg-transparent focus:outline-none focus:border-ink" />
          </div>
        ))}
      </div>

      {rows.length === 0 && (
        <p className="text-stone text-sm border border-dashed border-ink/15 p-8 text-center">
          Nenhuma cor ainda. Nem todo artigo precisa de cartela.
        </p>
      )}

      <input ref={ref} type="file" accept="image/*" multiple hidden onChange={e => addFiles(e.target.files)} />
    </div>
  );
}
