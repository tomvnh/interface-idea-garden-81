import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from "react";
import { Check } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { LOTS, type Line } from "@/data/mock";
import { fmtEur, fmtNum } from "@/lib/format";
import { CONF_CELL, CONF_DOT, CONF_LABEL } from "./bits";

const COLS = [
  { k: "A", label: "N°", w: 52 }, { k: "B", label: "Désignation", w: 300 }, { k: "C", label: "Unité", w: 56 }, { k: "D", label: "Quantité", w: 76 },
  { k: "E", label: "Prix unitaire", w: 104, ai: true }, { k: "F", label: "Total", w: 116, ai: true }, { k: "G", label: "Fourniture", w: 96, ai: true },
  { k: "H", label: "Heures", w: 70, ai: true }, { k: "I", label: "Sous-traitance", w: 108, ai: true }, { k: "J", label: "Source", w: 190, ai: true }, { k: "K", label: "Confiance", w: 120, ai: true },
];
type Row = { t: "lot"; lot: number } | { t: "line"; l: Line } | { t: "sub"; lot: number; total: number } | { t: "blank" } | { t: "total"; total: number };

export interface SheetHandle { jump: (id: string) => void }
interface Props { lines: Line[]; flash: Set<string>; flashKey: number; onEdit: (id: string, field: "designation" | "qte" | "pu", v: string) => void; fileName: string }

export const Spreadsheet = forwardRef<SheetHandle, Props>(function Spreadsheet({ lines, flash, flashKey, onEdit }, ref) {
  const [sheet, setSheet] = useState<"metre" | "recap">("metre");
  const [sel, setSel] = useState<string>("B3");
  const [selVal, setSelVal] = useState<string>("Terrassement en déblai");
  const [edit, setEdit] = useState<{ id: string; f: "designation" | "qte" | "pu" } | null>(null);
  const [ring, setRing] = useState<{ id: string; n: number } | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useImperativeHandle(ref, () => ({
    jump: (id) => {
      setSheet("metre");
      requestAnimationFrame(() => {
        const el = scroller.current?.querySelector(`[data-line="${id}"]`) as HTMLElement | null;
        if (el && scroller.current) scroller.current.scrollTo({ top: el.offsetTop - 120, behavior: "smooth" });
        setRing({ id, n: Date.now() });
        setTimeout(() => setRing(null), 2600);
      });
    },
  }));

  const rows = useMemo<Row[]>(() => {
    const r: Row[] = [];
    let grand = 0;
    for (const lot of LOTS) {
      const ls = lines.filter((l) => l.lot === lot.num);
      const tot = ls.reduce((a, l) => a + (l.pu ?? 0) * l.qte, 0); grand += tot;
      r.push({ t: "lot", lot: lot.num }, ...ls.map((l) => ({ t: "line" as const, l })), { t: "sub", lot: lot.num, total: tot }, { t: "blank" });
    }
    r.push({ t: "total", total: grand });
    return r;
  }, [lines]);

  const width = 44 + COLS.reduce((a, c) => a + c.w, 0);
  const cell = "h-7 border-b border-r border-grid px-2 align-middle whitespace-nowrap overflow-hidden text-ellipsis";
  const pick = (addr: string, v: string) => { setSel(addr); setSelVal(v); };

  return (
    <div className="flex h-full flex-col overflow-hidden rounded-lg border bg-background">
      <div className="flex items-center border-b text-xs">
        <div className="w-20 border-r px-2 py-1.5 font-mono text-muted-foreground">{sel}</div>
        <div className="px-2 italic text-muted-foreground">fx</div>
        <div className="flex-1 truncate px-2 py-1.5">{selVal}</div>
      </div>
      <div ref={scroller} className="relative flex-1 overflow-auto text-[13px]">
        {sheet === "metre" ? (
          <table className="border-separate border-spacing-0" style={{ width, tableLayout: "fixed" }}>
            <colgroup><col style={{ width: 44 }} />{COLS.map((c) => <col key={c.k} style={{ width: c.w }} />)}</colgroup>
            <thead className="sticky top-0 z-10">
              <tr className="bg-secondary text-center text-[11px] text-muted-foreground">
                <th className="sticky left-0 z-20 h-6 border-b border-r border-grid bg-secondary" />
                {COLS.map((c) => <th key={c.k} className={`h-6 border-b border-r border-grid font-normal ${sel.startsWith(c.k) ? "bg-accent text-accent-foreground" : ""}`}>{c.k}</th>)}
              </tr>
              <tr className="bg-background text-left text-xs font-semibold">
                <th className="sticky left-0 z-20 border-b border-r border-grid bg-secondary text-center text-[11px] font-normal text-muted-foreground">1</th>
                {COLS.map((c) => <th key={c.k} className={`${cell} border-b-2 border-b-foreground/20 ${["D","E","F","G","H","I"].includes(c.k) ? "text-right" : ""}`}>
                  <span className="inline-flex items-center gap-1">{c.label}{c.ai && <span className="rounded bg-primary px-1 text-[9px] font-bold leading-4 text-primary-foreground">IA</span>}</span>
                </th>)}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const n = i + 2;
                const rn = <td className="sticky left-0 z-[5] border-b border-r border-grid bg-secondary text-center text-[11px] text-muted-foreground">{n}</td>;
                if (r.t === "blank") return <tr key={i}>{rn}{COLS.map((c) => <td key={c.k} className={cell} />)}</tr>;
                if (r.t === "lot") { const lot = LOTS.find((x) => x.num === r.lot)!; return <tr key={i} className="bg-secondary/70 font-semibold">{rn}<td className={cell}>{lot.num}</td><td className={cell} colSpan={10}>Lot {lot.num} – {lot.nom}{lot.sousTraite && <span className="ml-2 text-xs font-normal text-muted-foreground">(sous-traité)</span>}</td></tr>; }
                if (r.t === "sub") return <tr key={i} className="font-semibold">{rn}<td className={cell} /><td className={`${cell} text-right`} colSpan={4}>Sous-total lot {r.lot}</td><td className={`${cell} text-right tabular-nums`}>{fmtEur(r.total)}</td><td className={cell} colSpan={5} /></tr>;
                if (r.t === "total") return <tr key={i} className="bg-accent font-bold">{rn}<td className={cell} /><td className={`${cell} text-right`} colSpan={4}>TOTAL GÉNÉRAL HTVA</td><td className={`${cell} text-right tabular-nums`}>{fmtEur(r.total)}</td><td className={cell} colSpan={5} /></tr>;
                const l = r.l; const tint = CONF_CELL[l.conf]; const fl = flash.has(l.id) ? "cell-flash" : ""; const rg = ring?.id === l.id ? "cell-ring" : "";
                const ed = (f: "designation" | "qte" | "pu", v: string | number | null, cls = "") => edit?.id === l.id && edit.f === f
                  ? <input autoFocus defaultValue={v ?? ""} className={`h-full w-full bg-background outline-none ring-2 ring-primary ${cls}`} onBlur={(e) => { onEdit(l.id, f, e.target.value); setEdit(null); }} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setEdit(null); }} />
                  : null;
                const td = (addr: string, content: React.ReactNode, cls: string, raw: string, f?: "designation" | "qte" | "pu", v?: string | number | null) => (
                  <td key={`${addr}-${flashKey}`} className={`${cell} ${cls} ${sel === addr + n ? "outline outline-2 -outline-offset-2 outline-primary" : ""}`} onClick={() => pick(addr + n, raw)} onDoubleClick={() => f && setEdit({ id: l.id, f })}>
                    {f && ed(f, v ?? null, cls.includes("text-right") ? "text-right" : "") || content}
                  </td>
                );
                return (
                  <tr key={l.id} data-line={l.id} className={rg}>
                    {rn}
                    {td("A", l.id, "", l.id)}
                    {td("B", l.designation, "", l.designation, "designation", l.designation)}
                    {td("C", l.unite, "text-center", l.unite)}
                    {td("D", fmtNum(l.qte), "text-right tabular-nums", String(l.qte), "qte", l.qte)}
                    <td key={`E-${flashKey}`} className={`${cell} text-right tabular-nums ${tint} ${fl} ${sel === "E" + n ? "outline outline-2 -outline-offset-2 outline-primary" : ""}`} onClick={() => pick("E" + n, l.pu == null ? "" : String(l.pu))} onDoubleClick={() => setEdit({ id: l.id, f: "pu" })}>
                      {ed("pu", l.pu, "text-right") || (
                        <Tooltip><TooltipTrigger asChild><span className="block w-full cursor-default">{l.pu == null ? <span className="text-muted-foreground">—</span> : fmtEur(l.pu)}</span></TooltipTrigger>
                          <TooltipContent side="left" className="w-72 border bg-popover p-3 text-popover-foreground">
                            <div className="text-xs font-semibold">{l.source}</div><div className="text-[11px] text-muted-foreground">Date du prix : {l.sourceDate}</div>
                            <div className="mt-2 text-[11px] font-medium text-muted-foreground">Références les plus proches</div>
                            {l.refs.length ? l.refs.filter((x) => x.prix).map((x) => <div key={x.label} className="mt-1 flex justify-between gap-3 text-xs"><span className="truncate">{x.label}</span><span className="tabular-nums">{fmtEur(x.prix)}</span></div>) : <div className="mt-1 text-xs text-muted-foreground">Aucune référence</div>}
                          </TooltipContent></Tooltip>)}
                    </td>
                    {td("F", fmtEur(l.pu == null ? null : l.pu * l.qte), `text-right tabular-nums ${tint} ${fl}`, l.pu == null ? "" : `=D${n}*E${n}`)}
                    {td("G", fmtEur(l.fourniture), `text-right tabular-nums ${tint} ${fl}`, String(l.fourniture ?? ""))}
                    {td("H", fmtNum(l.heures), `text-right tabular-nums ${tint} ${fl}`, String(l.heures ?? ""))}
                    {td("I", fmtEur(l.st), `text-right tabular-nums ${tint} ${fl}`, String(l.st ?? ""))}
                    {td("J", l.source, `${tint} ${fl} text-xs`, l.source)}
                    {td("K", <span className="flex items-center gap-1.5 text-xs">{l.valide ? <><Check className="h-3.5 w-3.5 text-ok" />Validé</> : <><span className={`h-2 w-2 rounded-full ${CONF_DOT[l.conf]}`} />{CONF_LABEL[l.conf]}</>}</span>, `${tint} ${fl}`, l.valide ? "Validé" : CONF_LABEL[l.conf])}
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <table className="m-4 text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="px-3 py-2">Lot</th><th className="px-3 text-right">Total HTVA</th><th className="px-3 text-right">Lignes</th></tr></thead>
            <tbody>{LOTS.map((lot) => { const ls = lines.filter((l) => l.lot === lot.num); return <tr key={lot.num} className="border-t"><td className="px-3 py-2">Lot {lot.num} – {lot.nom}</td><td className="px-3 text-right tabular-nums">{fmtEur(ls.reduce((a, l) => a + (l.pu ?? 0) * l.qte, 0))}</td><td className="px-3 text-right">{ls.length}</td></tr>; })}
              <tr className="border-t font-bold"><td className="px-3 py-2">Total</td><td className="px-3 text-right tabular-nums">{fmtEur(lines.reduce((a, l) => a + (l.pu ?? 0) * l.qte, 0))}</td><td className="px-3 text-right">{lines.length}</td></tr></tbody>
          </table>
        )}
      </div>
      <div className="flex items-center gap-0.5 border-t bg-secondary px-2 text-xs">
        {([["metre", "Métré"], ["recap", "Récapitulatif"]] as const).map(([k, l]) => <button key={k} onClick={() => setSheet(k)} className={`px-4 py-1.5 ${sheet === k ? "-mt-px border-x border-b-2 border-b-ok bg-background font-medium" : "text-muted-foreground hover:text-foreground"}`}>{l}</button>)}
      </div>
    </div>
  );
});
