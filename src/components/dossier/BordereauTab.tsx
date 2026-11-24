import { useRef, useState } from "react";
import { CheckCheck, ChevronDown, Download, FileSpreadsheet, History, Send, Sparkles, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { LINE_REASONS, type Line } from "@/data/mock";
import { stats, useLines, useStore } from "@/lib/store";
import { fmtEur } from "@/lib/format";
import { Spreadsheet, type SheetHandle } from "./Spreadsheet";
import { CONF_BORDER, CONF_DOT, sleep } from "./bits";

const NO_HISTORY: never[] = [];
const SUGG = ["Appliquer l'offre retenue au lot châssis", "Augmenter la marge du gros œuvre de 2 %", "Explique le prix de la ligne 1.4"];
const r2 = (n: number) => Math.round(n * 100) / 100;

export function BordereauTab({ dossierId, nom }: { dossierId: string; nom: string }) {
  const lines = useLines(dossierId);
  const { commit, updateLine, undo } = useStore.getState();
  const history = useStore((s) => s.history[dossierId] ?? NO_HISTORY);
  const sheet = useRef<SheetHandle>(null);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [flash, setFlash] = useState<Set<string>>(new Set());
  const [flashKey, setFlashKey] = useState(0);
  const [explain, setExplain] = useState<string | null>(null);
  const file = `Metre_${nom.replace(/ /g, "_")}.xlsx`;

  const doFlash = (ids: string[]) => { setFlash(new Set(ids)); setFlashKey((k) => k + 1); setTimeout(() => setFlash(new Set()), 1500); };

  const run = async (p: string) => {
    if (!p.trim() || busy) return;
    setBusy(true); setExplain(null);
    await sleep(1500);
    const low = p.toLowerCase();
    let ids: string[] = [];
    if (low.includes("châssis") || low.includes("chassis") || low.includes("offre")) {
      ids = commit(dossierId, "Offre Alu Concept appliquée au lot 2 : châssis à 612,00 €/m², porte d'entrée à 2 850,00 €.", (ls) => ls.map((l) =>
        l.id === "2.1" ? { ...l, pu: 612, st: 612, fourniture: 0, heures: 0, source: "Offre Alu Concept, 02/2027", sourceDate: "02/2027", conf: "vert" } :
        l.id === "2.2" ? { ...l, pu: 2850, st: 2850, fourniture: 0, heures: 0, source: "Offre Alu Concept, 02/2027", sourceDate: "02/2027", conf: "vert", refs: [{ label: "Offre Alu Concept 02/2027", prix: 2850 }, { label: "MEN-030 Porte alu (2024)", prix: 2750 }, { label: "Offre Châssis Delvaux 02/2027", prix: 3120 }] } : l));
    } else if (low.includes("marge")) {
      ids = commit(dossierId, "Marge du gros œuvre augmentée de 2 % : 6 prix unitaires du lot 1 recalculés.", (ls) => ls.map((l) =>
        l.lot === 1 && l.pu != null ? { ...l, pu: r2(l.pu * 1.02), fourniture: l.fourniture == null ? null : r2(l.fourniture * 1.02), heures: l.heures == null ? null : r2(l.heures * 1.02) } : l));
    } else if (low.includes("1.4") || low.includes("explique")) {
      setExplain("Ligne 1.4 – Maçonnerie en blocs béton 14 cm : 62,00 €/m² repris du poste MAC-014 de la Bible (03/2026, utilisé 42 fois). Ventilation : 26,04 € de fourniture (blocs, mortier) et 0,69 h de main d'œuvre à 52 €/h. Les postes voisins MAC-009 (54,00 €) et MAC-019 (71,00 €) encadrent ce prix. Le cahier des charges (art. 3.2) ne demande rien de particulier : confiance verte.");
      sheet.current?.jump("1.4");
    } else {
      toast("Dans cette démo, essayez une des trois suggestions.");
    }
    if (ids.length) { doFlash(ids); toast.success("Excel modifié par l'IA"); }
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

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-sm font-medium"><FileSpreadsheet className="h-4 w-4 text-ok" />{file}</div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={validateGreen}><CheckCheck className="h-4 w-4" />Valider les lignes vertes</Button>
          <Button variant="outline" size="sm" onClick={() => toast.success(`${file} téléchargé`)}><Download className="h-4 w-4" />Télécharger l'Excel</Button>
          <Button size="sm" onClick={() => toast.success("Colonnes de travail retirées, fichier prêt à envoyer")}><Send className="h-4 w-4" />Version pour l'architecte</Button>
        </div>
      </div>
      <div className="grid grid-cols-[minmax(0,7fr)_minmax(300px,3fr)] gap-4">
        <div className="min-w-0 space-y-3">
          <div className="relative h-[560px]">
            <Spreadsheet ref={sheet} lines={lines} flash={flash} flashKey={flashKey} onEdit={onEdit} fileName={file} />
            {busy && <div className="absolute inset-0 flex items-center justify-center rounded-lg bg-background/60 backdrop-blur-[1px]"><div className="flex items-center gap-2 rounded-lg border bg-background px-4 py-3 text-sm font-medium text-primary"><Sparkles className="h-4 w-4 animate-pulse" />L'IA modifie l'Excel…</div></div>}
          </div>
          <div className="rounded-lg border bg-background p-3">
            <form onSubmit={(e) => { e.preventDefault(); run(prompt); }} className="flex gap-2">
              <div className="relative flex-1"><Sparkles className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" /><Input className="pl-9" placeholder="Demander une modification à l'IA…" value={prompt} onChange={(e) => setPrompt(e.target.value)} disabled={busy} /></div>
              <Button type="submit" disabled={busy || !prompt.trim()}>Envoyer</Button>
            </form>
            <div className="mt-2 flex flex-wrap gap-1.5">{SUGG.map((s) => <button key={s} disabled={busy} onClick={() => { setPrompt(s); run(s); }} className="rounded-full border bg-surface px-3 py-1 text-xs hover:border-primary hover:text-primary disabled:opacity-50">{s}</button>)}</div>
            {busy && <div className="mt-3 space-y-2"><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-1/2" /></div>}
            {explain && <div className="mt-3 rounded-md border-l-4 border-l-primary bg-accent/50 p-3 text-sm">{explain}</div>}
            {history.length > 0 && (
              <div className="mt-3 border-t pt-3">
                <div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><History className="h-3.5 w-3.5" />Historique des modifications</div>
                {history.map((h) => <div key={h.id} className="flex items-center gap-3 py-1.5 text-sm"><span className="text-xs tabular-nums text-muted-foreground">{h.at}</span><span className={`flex-1 ${h.undone ? "text-muted-foreground line-through" : ""}`}>{h.summary}</span>{!h.undone && <Button size="sm" variant="ghost" onClick={() => { undo(dossierId, h.id); toast("Modification annulée"); }}><Undo2 className="h-3.5 w-3.5" />Annuler</Button>}</div>)}
              </div>
            )}
          </div>
        </div>
        <Feedback lines={lines} onJump={(id) => sheet.current?.jump(id)} />
      </div>
    </div>
  );
}

function FCard({ title, color, count, children }: { title: string; color: string; count?: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={`rounded-lg border border-l-4 bg-background ${CONF_BORDER[color]}`}>
      <button className="flex w-full items-center justify-between px-4 py-3 text-left text-sm font-medium" onClick={() => setOpen(!open)}>
        <span>{title}{count != null && <span className="ml-1.5 text-muted-foreground">({count})</span>}</span><ChevronDown className={`h-4 w-4 transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>
      {open && <div className="px-4 pb-3">{children}</div>}
    </div>
  );
}

function Item({ id, text, onJump }: { id?: string; text: string; onJump: (id: string) => void }) {
  return <button disabled={!id} onClick={() => id && onJump(id)} className="block w-full rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent disabled:hover:bg-transparent">{id && <span className="mr-1 font-medium">{id}</span>}{text}</button>;
}

function Feedback({ lines, onJump }: { lines: Line[]; onJump: (id: string) => void }) {
  const s = stats(lines);
  const orange = lines.filter((l) => l.conf === "orange");
  const rouge = lines.filter((l) => l.conf === "rouge");
  const gris = lines.filter((l) => l.conf === "gris");
  const offreRecue = lines.find((l) => l.id === "2.1")?.source.includes("02/2027");
  return (
    <div className="h-fit space-y-3 overflow-y-auto">
      <FCard title="Synthèse du dossier" color="blue">
        <div className="grid grid-cols-2 gap-y-2 text-sm">
          <span className="text-muted-foreground">Total HTVA</span><span className="text-right font-semibold tabular-nums">{fmtEur(s.total)}</span>
          <span className="text-muted-foreground">Marge moyenne</span><span className="text-right font-semibold">{s.marge.toFixed(1).replace(".", ",")} %</span>
          <span className="text-muted-foreground">Lignes chiffrées</span><span className="text-right font-semibold">{Math.round((s.chiffrees / s.n) * 100)} %</span>
        </div>
        <div className="mt-3 flex h-2 overflow-hidden rounded-full">{(["vert", "orange", "rouge", "gris"] as const).map((c) => <div key={c} className={CONF_DOT[c]} style={{ width: `${(s.count[c] / s.n) * 100}%` }} />)}</div>
        <div className="mt-2 grid grid-cols-4 text-center text-xs text-muted-foreground">{(["vert", "orange", "rouge", "gris"] as const).map((c) => <div key={c}><span className={`mr-1 inline-block h-2 w-2 rounded-full ${CONF_DOT[c]}`} />{s.count[c]}</div>)}</div>
      </FCard>
      <FCard title="Lignes à vérifier" color="orange" count={orange.length}>
        {orange.length ? orange.map((l) => <Item key={l.id} id={l.id} text={LINE_REASONS[l.id] ?? `${l.designation} : à vérifier`} onJump={onJump} />) : <p className="px-2 text-sm text-muted-foreground">Rien à vérifier.</p>}
      </FCard>
      <FCard title="Lignes sans référence" color="rouge" count={rouge.length + gris.length}>
        {[...rouge, ...gris].map((l) => <Item key={l.id} id={l.id} text={LINE_REASONS[l.id] ?? l.designation} onJump={onJump} />)}
        {!rouge.length && !gris.length && <p className="px-2 text-sm text-muted-foreground">Toutes les lignes ont une référence.</p>}
      </FCard>
      <FCard title="Écarts avec le cahier des charges" color="gris" count={1}>
        <Item id="2.1" text="Art. 4.3 : triple vitrage imposé, vérifier le prix des châssis" onJump={onJump} />
      </FCard>
      <FCard title="Offres manquantes" color="gris" count={offreRecue ? 0 : 1}>
        {offreRecue ? <p className="px-2 text-sm text-muted-foreground">Toutes les offres utiles sont reçues.</p> : <Item id="2.2" text="Menuiseries extérieures : 1 offre reçue sur 3" onJump={onJump} />}
      </FCard>
    </div>
  );
}
