"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Item = { id: string; key: string; href: string; label: string | null; enabled: boolean; order: number };

export function NavManager({ initial }: { initial: Item[] }) {
  const router = useRouter();
  const [items, setItems] = useState<Item[]>(initial);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");

  const post = async (body: any) => {
    const res = await fetch("/api/admin/nav", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error((await res.json()).error || "failed");
  };

  const toggle = async (it: Item) => {
    setBusy(it.id); setErr(""); setMsg("");
    const next = !it.enabled;
    try {
      await post({ action: "toggle", id: it.id, enabled: next });
      setItems(xs => xs.map(x => x.id === it.id ? { ...x, enabled: next } : x));
      setMsg("Saved. O site atualiza em até 60s.");
      router.refresh();
    } catch (e: any) { setErr(e.message); }
    finally { setBusy(null); }
  };

  const move = async (i: number, d: number) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const next = [...items];
    [next[i], next[j]] = [next[j], next[i]];
    setItems(next);
    setBusy("order"); setErr(""); setMsg("");
    try {
      await post({ action: "reorder", items: next.map(x => x.id) });
      setMsg("Ordem salva.");
      router.refresh();
    } catch (e: any) { setErr(e.message); setItems(items); }
    finally { setBusy(null); }
  };

  const onCount = items.filter(i => i.enabled).length;

  return (
    <div className="max-w-2xl">
      <p className="text-xs uppercase tracking-widest text-stone mb-4">
        {onCount} de {items.length} visíveis
      </p>

      <ul className="border-y border-ink/10">
        {items.map((it, i) => (
          <li key={it.id} className="flex items-center gap-4 py-3 border-b border-ink/5 last:border-0">
            <button
              onClick={() => toggle(it)}
              disabled={busy === it.id}
              aria-label={it.enabled ? "Desativar" : "Ativar"}
              className={`relative w-11 h-6 rounded-full transition-colors shrink-0 ${
                it.enabled ? "bg-ink" : "bg-ink/15"
              } ${busy === it.id ? "opacity-40" : ""}`}>
              <span className={`absolute top-0.5 w-5 h-5 rounded-full bg-paper transition-all ${
                it.enabled ? "left-[22px]" : "left-0.5"
              }`} />
            </button>

            <div className="flex-1 min-w-0">
              <p className={`text-sm ${it.enabled ? "" : "text-stone line-through"}`}>
                {it.label || it.key}
              </p>
              <p className="text-[11px] text-stone">{it.href}</p>
            </div>

            <div className="flex gap-1 text-xs text-stone shrink-0">
              <button onClick={() => move(i, -1)} disabled={i === 0 || !!busy}
                className="w-7 h-7 border border-ink/15 hover:border-ink disabled:opacity-25">↑</button>
              <button onClick={() => move(i, 1)} disabled={i === items.length - 1 || !!busy}
                className="w-7 h-7 border border-ink/15 hover:border-ink disabled:opacity-25">↓</button>
            </div>
          </li>
        ))}
      </ul>

      {err && <p className="text-sm text-red-600 border border-red-200 bg-red-50 p-3 mt-6">{err}</p>}
      {msg && <p className="text-sm text-green-700 border border-green-200 bg-green-50 p-3 mt-6">{msg}</p>}

      <p className="text-xs text-stone mt-8">
        Desativar esconde o item do menu do topo e do rodapé. A página continua existindo —
        quem tiver o link direto ainda abre.
      </p>
    </div>
  );
}
