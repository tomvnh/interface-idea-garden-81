import { useState } from "react";
import { CheckCircle2, Eye, FileSpreadsheet, FileText, Map, Upload } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { DOCUMENTS } from "@/data/mock";
import { useLines } from "@/lib/store";
import { sleep } from "./bits";

type Doc = { id: string; nom: string; type: string; taille: string; date: string; lu?: boolean };
const ICON = { excel: FileSpreadsheet, pdf: FileText, plan: Map } as Record<string, typeof FileText>;

export function DocumentsTab({ dossierId }: { dossierId: string }) {
  const lines = useLines(dossierId);
  const [docs, setDocs] = useState<Doc[]>(DOCUMENTS.map((d) => ({ ...d, lu: true })));
  const [preview, setPreview] = useState<Doc | null>(null);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    const nd = Array.from(files).map((f, i) => ({ id: `n${Date.now()}${i}`, nom: f.name, type: f.name.endsWith(".xlsx") || f.name.endsWith(".xls") ? "excel" : f.name.toLowerCase().includes("plan") ? "plan" : "pdf", taille: `${Math.max(1, Math.round(f.size / 1024))} Ko`, date: "13/02/2027", lu: false }));
    setDocs((d) => [...d, ...nd]); await sleep(1600); setDocs((d) => d.map((x) => ({ ...x, lu: true }))); toast.success("Nouveaux documents lus par l'IA");
  };
  return <div className="grid gap-6 lg:grid-cols-[1fr_320px]"><div className="overflow-hidden rounded-lg border bg-background">{docs.map((d) => { const I = ICON[d.type] ?? FileText; return <div key={d.id} className="flex items-center gap-4 border-b px-4 py-3 last:border-b-0"><div className={`flex h-10 w-10 items-center justify-center rounded-lg ${d.type === "excel" ? "bg-ok/10 text-ok" : d.type === "plan" ? "bg-accent text-primary" : "bg-bad/10 text-bad"}`}><I className="h-5 w-5" /></div><div className="min-w-0 flex-1"><div className="truncate font-medium">{d.nom}</div><div className="text-xs text-muted-foreground">{d.taille} · déposé le {d.date}</div></div>{d.lu ? <Badge variant="ok"><CheckCircle2 className="mr-1 h-3 w-3" />Lu par l'IA</Badge> : <Skeleton className="h-5 w-24" />}<Button variant="ghost" size="sm" onClick={() => setPreview(d)}><Eye className="h-4 w-4" />Aperçu</Button></div>; })}</div>
    <label className="flex h-fit cursor-pointer flex-col items-center rounded-lg border border-dashed bg-background px-4 py-10 text-center text-sm hover:border-primary"><Upload className="mb-2 h-6 w-6 text-primary" /><span className="font-medium">Ajouter un fichier</span><span className="mt-1 text-xs text-muted-foreground">Métré, cahier des charges, plans, offres…</span><input type="file" multiple className="hidden" onChange={(e) => add(e.target.files)} /></label>
    <Sheet open={!!preview} onOpenChange={(o) => !o && setPreview(null)}><SheetContent className="w-[720px] sm:max-w-[720px]"><SheetHeader><SheetTitle>{preview?.nom}</SheetTitle></SheetHeader><div className="mt-4 space-y-3 rounded-lg border bg-surface p-6"><div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Aperçu</div>{preview?.type === "pdf" ? <><div className="font-semibold">Cahier spécial des charges – Rue du Parc</div><p className="text-sm text-muted-foreground"><b>Art. 4.3 Menuiseries extérieures.</b> Les châssis sont en aluminium à rupture de pont thermique, équipés d'un triple vitrage Ug ≤ 0,6 W/m²K…</p><p className="text-sm text-muted-foreground"><b>Art. 5.2 Pare-vapeur.</b> Pose d'un pare-vapeur adapté à la classe de climat intérieur…</p></> : preview?.type === "excel" ? <div className="max-h-[65vh] overflow-auto rounded border bg-background"><table className="w-full text-xs"><thead className="sticky top-0 bg-secondary text-left"><tr><th className="px-3 py-2">N°</th><th className="px-3 py-2">Désignation</th><th className="px-3 py-2">Unité</th><th className="px-3 py-2 text-right">Quantité</th></tr></thead><tbody>{lines.map((l) => <tr key={l.id} className="border-t"><td className="px-3 py-2 font-mono">{l.id}</td><td className="px-3 py-2">{l.designation}</td><td className="px-3 py-2">{l.unite}</td><td className="px-3 py-2 text-right tabular-nums">{l.qte}</td></tr>)}</tbody></table><div className="border-t bg-secondary/40 px-3 py-2 text-xs text-muted-foreground">{lines.length} lignes · identiques au bordereau Derey de Rue du Parc</div></div> : <div className="flex h-64 items-center justify-center rounded border bg-background text-sm text-muted-foreground"><Map className="mr-2 h-5 w-5" />Plan – rez-de-chaussée et étage</div>}</div></SheetContent></Sheet>
  </div>;
}
