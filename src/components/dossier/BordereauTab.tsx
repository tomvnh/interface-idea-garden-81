import { useRef, useState } from "react";
import { CheckCheck, ChevronDown, ChevronUp, ExternalLink, FileSpreadsheet, History, Sparkles, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/AppShell";
import { Kpi } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { LINE_REASONS, LOTS, type Line } from "@/data/mock";
import { stats, useLines, useStore } from "@/lib/store";
import { fmtEur } from "@/lib/format";
import { Spreadsheet, type SheetHandle } from "./Spreadsheet";
import { CONF_BORDER, CONF_DOT, sleep } from "./bits";

const NO_HISTORY: never[] = [];
const SUGG = ["Appliquer l'offre retenue au lot châssis", "Augmenter la marge du gros œuvre de 2 %", "Explique le prix de la ligne 1.4"];
const r2 = (n: number) => Math.round(n * 100) / 100;

export function BordereauTab({ dossierId, nom }: { dossierId: string; nom: string }) {
  const lines = useLines(dossierId);
  const conversion = useStore((s) => s.conversions[dossierId]);
  const { commit, updateLine, undo } = useStore.getState();
  const history = useStore((s) => s.history[dossierId] ?? NO_HISTORY);
  const sheet = useRef<SheetHandle>(null);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const [flashKey, setFlashKey] = useState(0);
  const [explain, setExplain] = useState<string | null>(null);
  const [preview, setPreview] = useState(false);
  const file = conversion?.path.split("/").pop() ?? `Bordereau_Derey_${nom.replace(/ /g, "_")}.xlsx`;
  const s = stats(lines);

  const doFlash = (ids: string[]) => { setFlash(new Set(ids)); setFlashKey((k) => k + 1); setTimeout(() => setFlash(new Set()), 1500); };
  const jump = (id: string) => { setPreview(true); setTimeout(() => sheet.current?.jump(id), 80); };

  const run = async (p: string) => {
    if (!p.trim() || busy) return;
    setBusy(true); setExplain(null);
    await sleep(1200);
    const low = p.toLowerCase();
    let ids: string[] = [];
    if (low.includes("châssis") || low.includes("chassis") || low.includes("offre")) {
      ids = commit(dossierId, "Offre Alu Concept appliquée au lot 2 : châssis à 612,00 €/m², porte d'entrée à 2 850,00 €.", (ls) => ls.map((l) =>
        l.id === "2.1" ? { ...l, pu: 612, st: 612, fourniture: 0, heures: 0, source: "Offre Alu Concept, 01/2027", sourceDate: "01/2027", conf: "vert" } :
          l.id === "2.2" ? { ...l, pu: 2850, st: 2850, fourniture: 0, heures: 0, source: "Offre Alu Concept, 01/2027", sourceDate: "01/2027", conf: "vert", refs: [{ label: "Offre Alu Concept 01/2027", prix: 2850 }, { label: "MEN-030 Porte alu (2024)", prix: 2750 }, { label: "Offre Châssis Delvaux 01/2027", prix: 3120 }] } : l));
    } else if (low.includes("marge")) {
      ids = commit(dossierId, "Marge du gros œuvre augmentée de 2 % : 6 prix unitaires du lot 1 recalculés.", (ls) => ls.map((l) => l.lot === 1 && l.pu != null ? { ...l, pu: r2(l.pu * 1.02), fourniture: l.fourniture == null ? null : r2(l.fourniture * 1.02), heures: l.heures == null ? null : r2(l.heures * 1.02) } : l));
    } else if (low.includes("1.4") || low.includes("explique")) {
      setExplain("Ligne 1.4 – Maçonnerie en blocs béton 14 cm : 62,00 €/m² repris du poste MAC-014 de la Bible (03/2026, utilisé 42 fois). Ventilation : 26,04 € de fourniture et 0,69 h de main d'œuvre à 52 €/h. Les postes voisins MAC-009 et MAC-019 encadrent ce prix ; confiance verte.");
      jump("1.4");
    } else toast("Dans cette démo, essayez une des trois suggestions.");
    if (ids.length) { doFlash(ids); toast.success("Bordereau Excel modifié par l'IA"); }
    setBusy(false); setPrompt("");
  };

  const onEdit = (id: string, f: "designation" | "qte" | "pu", v: string) => {
    if (f === "designation") { updateLine(dossierId, id, { designation: v }); return; }
    const n = parseFloat(v.replace(/\s/g, "").replace(",", "."));
    if (isNaN(n)) return;
    if (f === "qte") updateLine(dossierId, id, { qte: n });
    else { updateLine(dossierId, id, { pu: n, source: "Saisie manuelle (BV)", sourceDate: "02/2027", conf: "vert" }); doFlash([id]); }
  };

  const validateGreen = () => {
    const n = lines.filter((l) => l.conf === "vert" && !l.valide).length;
    if (!n) { toast("Toutes les lignes vertes sont déjà validées"); return; }
    commit(dossierId, `${n} lignes vertes validées par Benoît.`, (ls) => ls.map((l) => (l.conf === "vert" ? { ...l, valide: true } : l)));
    toast.success(`${n} lignes validées`);
  };

  if (!conversion) return <EmptyState icon={FileSpreadsheet} title="Validez d'abord la conversion" text="Le bordereau Derey sera disponible après la reprise et la validation du bordereau de l'architecte." />;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-4 py-3">
        <div className="min-w-0"><div className="flex items-center gap-2 text-sm font-medium"><FileSpreadsheet className="h-4 w-4 text-ok" />{file}<Badge variant="secondary">Taux horaire du modèle : 52 €/h</Badge></div><div className="mt-1 truncate text-xs text-muted-foreground">{conversion.path}</div></div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={validateGreen}><CheckCheck className="h-4 w-4" />Valider les lignes vertes</Button><Button onClick={() => toast.success("Le bordereau s'ouvre dans Excel ; les modifications sont enregistrées dans SharePoint")}><ExternalLink className="h-4 w-4" />Ouvrir dans Excel</Button></div>
      </div>

      <div className="grid gap-3 md:grid-cols-3"><Kpi label="Total HTVA" value={fmtEur(s.total)} /><Kpi label="Marge moyenne" value={`${s.marge.toFixed(1).replace(".", ",")} %`} /><Kpi label="Lignes chiffrées" value={`${s.chiffrees} / ${s.n}`} sub={`${Math.round((s.chiffrees / s.n) * 100)} % du bordereau`} /></div>

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(300px,0.7fr)]">
        <div className="space-y-5 min-w-0">
          <LignesAControler lines={lines} onJump={jump} />
          <section className="rounded-lg border bg-background p-4">
            <h2 className="mb-3 text-sm font-semibold">Demander une modification à l'IA</h2>
            <form onSubmit={(e) => { e.preventDefault(); void run(prompt); }} className="flex gap-2"><div className="relative flex-1"><Sparkles className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" /><Input className="pl-9" placeholder="Ex. Augmenter la marge du gros œuvre de 2 %" value={prompt} onChange={(e) => setPrompt(e.target.value)} disabled={busy} /></div><Button type="submit" disabled={busy || !prompt.trim()}>Envoyer</Button></form>
            <div className="mt-2 flex flex-wrap gap-1.5">{SUGG.map((s) => <button key={s} disabled={busy} onClick={() => { setPrompt(s); void run(s); }} className="rounded-full border bg-surface px-3 py-1 text-xs hover:border-primary hover:text-primary disabled:opacity-50">{s}</button>)}</div>
            {busy && <div className="mt-3 space-y-2"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-1/2" /></div>}
            {explain && <div className="mt-3 rounded-md border-l-4 border-l-primary bg-accent/50 p-3 text-sm">{explain}</div>}
            {history.length > 0 && <div className="mt-3 border-t pt-3"><div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><History className="h-3.5 w-3.5" />Historique des modifications</div>{history.map((h) => <div key={h.id} className="flex items-center gap-3 py-1.5 text-sm"><span className="text-xs tabular-nums text-muted-foreground">{h.at}</span><span className={`flex-1 ${h.undone ? "text-muted-foreground line-through" : ""}`}>{h.summary}</span>{!h.undone && <Button size="sm" variant="ghost" onClick={() => { undo(dossierId, h.id); toast("Modification annulée"); }}><Undo2 className="h-3.5 w-3.5" />Annuler</Button>}</div>)}</div>}
          </section>
        </div>
        <Feedback lines={lines} onJump={jump} />
      </div>

      <section className="rounded-lg border bg-background">
        <button type="button" className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-semibold" onClick={() => setPreview(!preview)}><span className="flex items-center gap-2"><FileSpreadsheet className="h-4 w-4 text-ok" />Aperçu du bordereau <span className="font-normal text-muted-foreground">· modèle Excel Derey complet</span></span><span className="flex items-center gap-1 text-xs font-normal text-primary">{preview ? "Replier" : "Afficher"}{preview ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</span></button>
        {preview && <div className="relative h-[560px] border-t p-3"><Spreadsheet ref={sheet} lines={lines} flash={flash} flashKey={flashKey} onEdit={onEdit} fileName={file} />{busy && <div className="absolute inset-3 flex items-center justify-center rounded-lg bg-background/60"><div className="flex items-center gap-2 rounded-lg border bg-background px-4 py-3 text-sm font-medium text-primary"><Sparkles className="h-4 w-4 animate-pulse" />L'IA modifie l'Excel…</div></div>}</div>}
      </section>
    </div>
  );
}

function LignesAControler({ lines, onJump }: { lines: Line[]; onJump: (id: string) => void }) {
  const rows = lines.filter((l) => l.conf === "orange" || l.conf === "rouge");
  return <section className="overflow-hidden rounded-lg border bg-background"><div className="flex items-center justify-between border-b px-4 py-3"><h2 className="text-sm font-semibold">Lignes à contrôler</h2><Badge variant="warn">{rows.length} lignes orange ou rouges</Badge></div>
    <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-secondary/50 text-xs text-muted-foreground"><tr><th className="px-3 py-2 text-left font-medium">Ligne</th><th className="px-3 py-2 text-left font-medium">Raison</th><th className="px-3 py-2 text-left font-medium">Références de la Bible</th><th className="px-3 py-2 text-right font-medium">Prix</th></tr></thead><tbody>{rows.map((l) => <tr key={l.id} className="border-t"><td className="px-3 py-3"><button onClick={() => onJump(l.id)} className="text-left font-medium hover:text-primary">{l.id} · {l.designation}</button><Badge variant={l.conf === "rouge" ? "bad" : "warn"} className="ml-2">{l.conf === "rouge" ? "Sans référence" : "À vérifier"}</Badge></td><td className="max-w-sm px-3 py-3 text-muted-foreground">{LINE_REASONS[l.id] ?? "Prix à contrôler"}</td><td className="px-3 py-3"><div className="flex flex-wrap gap-1">{l.refs.filter((r) => r.prix > 0).slice(0, 2).map((r) => <Badge key={r.label} variant="secondary">{r.label} · {fmtEur(r.prix)}</Badge>)}</div></td><td className="px-3 py-3 text-right tabular-nums">{fmtEur(l.pu)}</td></tr>)}</tbody></table></div>
  </section>;
}

function FCard({ title, color, count, children }: { title: string; color: string; count?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return <div className={`rounded-lg border border-l-4 bg-background ${CONF_BORDER[color]}`}><button className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium" onClick={() => setOpen(!open)}><span>{title}{count != null && <span className="ml-1.5 text-muted-foreground">({count})</span>}</span><ChevronDown className={`h-4 w-4 transition-transform ${open ? "" : "-rotate-90"}`} /></button>{open && <div className="px-4 pb-3">{children}</div>}</div>;
}
function Item({ id, text, onJump }: { id?: string; text: string; onJump: (id: string) => void }) {
  return <button disabled={!id} onClick={() => id && onJump(id)} className="block w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent disabled:hover:bg-transparent">{id && <span className="mr-1 font-medium">{id}</span>}{text}</button>;
}
function Feedback({ lines, onJump }: { lines: Line[]; onJump: (id: string) => void }) {
  const s = stats(lines); const gris = lines.filter((l) => l.conf === "gris"); const offreRecue = lines.find((l) => l.id === "2.1")?.source.includes("01/2027");
  return <div className="h-fit space-y-3">
    <FCard title="Confiance du chiffrage" color="blue"><div className="flex h-2 overflow-hidden rounded-full">{(["vert", "orange", "rouge", "gris"] as const).map((c) => <div key={c} className={CONF_DOT[c]} style={{ width: `${(s.count[c] / s.n) * 100}%` }} />)}</div><div className="mt-2 grid grid-cols-4 text-center text-xs text-muted-foreground">{(["vert", "orange", "rouge", "gris"] as const).map((c) => <div key={c}><span className={`mr-1 inline-block h-2 w-2 rounded-full ${CONF_DOT[c]}`} />{s.count[c]}</div>)}</div></FCard>
    <FCard title="Écarts avec le cahier des charges" color="gris" count={1}><Item id="2.1" text="Art. 4.3 : triple vitrage imposé, vérifier le prix des châssis" onJump={onJump} /></FCard>
    <FCard title="Offres manquantes" color="gris" count={offreRecue ? 0 : 1}>{offreRecue ? <p className="px-2 text-sm text-muted-foreground">Toutes les offres utiles sont reçues.</p> : <Item id="2.2" text="Menuiseries extérieures : 1 offre reçue sur 3" onJump={onJump} />}</FCard>
    {gris.length > 0 && <FCard title="Prix encore attendus" color="orange" count={gris.length}>{gris.map((l) => <Item key={l.id} id={l.id} text={LINE_REASONS[l.id] ?? l.designation} onJump={onJump} />)}</FCard>}
  </div>;
}
