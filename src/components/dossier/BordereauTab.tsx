import { useState } from "react";
import { Check, CheckCheck, ExternalLink, FileSpreadsheet, History, Info, RefreshCw, Sparkles, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { EmptyState } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { CHANTIERS_REFERENCE, LINE_REASONS, RATE, type Line } from "@/data/mock";
import { aVerifier, heuresRetenues, prixDeReference, resumeParPhase, type TypeAVerifier } from "@/lib/chiffrage";
import { stats, useLines, useStore } from "@/lib/store";
import { fmtEur, fmtNum } from "@/lib/format";
import { CONF_DOT, CONF_LABEL, sleep } from "./bits";

const NO_HISTORY: never[] = [];
const SUGG = ["Appliquer l'offre retenue au lot châssis", "Augmenter la marge du gros œuvre de 2 %", "Explique le prix de la ligne 1.4"];
const r2 = (n: number) => Math.round(n * 100) / 100;
const num = (v: string) => parseFloat(v.replace(/\s/g, "").replace(",", "."));
const TYPE_V: Record<TypeAVerifier, "warn" | "bad" | "secondary" | "none"> = { "À vérifier": "warn", "Sans référence": "bad", "Écart avec le cahier des charges": "secondary", "Offre manquante": "none" };

export function BordereauTab({ dossierId, nom }: { dossierId: string; nom: string }) {
  const lines = useLines(dossierId);
  const conversion = useStore((s) => s.conversions[dossierId]);
  const { commit, undo } = useStore.getState();
  const history = useStore((s) => s.history[dossierId] ?? NO_HISTORY);
  const [prompt, setPrompt] = useState("");
  const [busy, setBusy] = useState(false);
  const [explain, setExplain] = useState<string | null>(null);
  const [refs, setRefs] = useState<string[]>(CHANTIERS_REFERENCE.slice(0, 1));
  const [ouverte, setOuverte] = useState<string | null>(null);
  const file = conversion?.path.split("/").pop() ?? `Bordereau_Derey_${nom.replace(/ /g, "_")}.xlsx`;
  const s = stats(lines);
  const phases = resumeParPhase(lines);
  const controles = aVerifier(lines);
  const ligne = lines.find((l) => l.id === ouverte);

  const relancer = async () => {
    if (busy) return;
    setBusy(true);
    await sleep(1200);
    const touche = (l: Line) => (l.valide || l.source.startsWith("Offre") ? null : prixDeReference(l.id, refs));
    const n = lines.filter((l) => { const r = touche(l); return r != null && r.prix !== l.pu; }).length;
    if (!n) toast("Aucun prix de ces chantiers ne change le bordereau : le prix général de la Bible est conservé");
    else {
      commit(dossierId, `Chiffrage relancé avec ${refs.join(", ")} : ${n} prix repris de ces chantiers, prix général de la Bible pour le reste.`, (ls) => ls.map((l) => {
        const r = touche(l); if (!r || r.prix === l.pu) return l;
        return { ...l, pu: r.prix, fourniture: r2(r.prix * 0.42), heures: r2((r.prix * 0.58) / RATE), st: 0, heuresRetenues: null, source: `Chantier ${r.chantier}`, sourceDate: r.chantier.slice(-4), conf: "vert", refs: [{ label: `Chantier ${r.chantier}`, prix: r.prix }, ...l.refs.filter((x) => x.prix > 0).slice(0, 2)] };
      }));
      toast.success(`${n} prix repris des chantiers de référence`);
    }
    setBusy(false);
  };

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
    } else toast("Dans cette démo, essayez une des trois suggestions.");
    if (ids.length) toast.success("Bordereau Excel modifié par l'IA");
    setBusy(false); setPrompt("");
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
        <div className="min-w-0"><div className="flex flex-wrap items-center gap-2 text-sm font-medium"><FileSpreadsheet className="h-4 w-4 text-ok" />{file}<Badge variant="secondary">Taux horaire du modèle : {RATE} €/h</Badge></div><div className="mt-1 truncate font-mono text-xs text-muted-foreground">{conversion.path}</div></div>
        <div className="flex flex-wrap gap-2"><Button variant="outline" size="sm" onClick={validateGreen}><CheckCheck className="h-4 w-4" />Valider les lignes vertes</Button><Button onClick={() => toast.success("Le bordereau s'ouvre dans Excel ; les modifications sont enregistrées dans SharePoint")}><ExternalLink className="h-4 w-4" />Ouvrir dans Excel</Button></div>
      </div>

      <section className="rounded-lg border bg-background p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div><h2 className="text-sm font-semibold">Chantiers de référence</h2><p className="mt-0.5 text-xs text-muted-foreground">L'IA prend d'abord leurs prix, sinon le prix général de la Bible.</p></div>
          <Button variant="outline" size="sm" disabled={busy} onClick={() => void relancer()}><RefreshCw className={`h-4 w-4 ${busy ? "animate-spin" : ""}`} />Relancer le chiffrage</Button>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">{CHANTIERS_REFERENCE.map((c) => { const on = refs.includes(c); return <button key={c} type="button" aria-pressed={on} disabled={busy} onClick={() => setRefs((x) => (on ? x.filter((y) => y !== c) : [...x, c]))} className={`inline-flex items-center gap-1 rounded-full border px-3 py-1 text-xs transition-colors ${on ? "border-primary bg-accent font-medium text-primary" : "bg-surface text-muted-foreground hover:border-primary/50"}`}>{on && <Check className="h-3 w-3" />}{c}</button>; })}</div>
      </section>

      <div className="grid items-start gap-5 2xl:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <section className="overflow-hidden rounded-lg border bg-background">
          <div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">Résumé par phase</h2><p className="mt-0.5 text-xs text-muted-foreground">À l'image de l'onglet « Rentabilité chantier » du modèle Derey.</p></div>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-secondary/50 text-xs text-muted-foreground"><tr><th className="px-3 py-2 text-left font-medium">Phase</th><th className="whitespace-nowrap px-3 py-2 text-right font-medium">Heures MO</th><th className="whitespace-nowrap px-3 py-2 text-right font-medium">Sous-traité</th><th className="whitespace-nowrap px-3 py-2 text-right font-medium">Total vente</th><th className="px-3 py-2 text-right font-medium">Marge</th></tr></thead>
            <tbody>{phases.map((p) => <tr key={p.code} className="border-t"><td className="whitespace-nowrap px-3 py-2"><span className="mr-2 inline-block min-w-14 rounded border bg-surface px-1.5 py-0.5 text-center font-mono text-[11px]">{p.code}</span><span className="text-muted-foreground">{p.nom}</span></td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtNum(p.heures)} h</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{p.sousTraite ? fmtEur(p.sousTraite) : "—"}</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(p.vente)}</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(p.marge)} <span className="text-xs text-muted-foreground">· {fmtNum(Math.round(p.margePct * 10) / 10)} %</span></td></tr>)}
              <tr className="border-t bg-secondary/50 font-semibold"><td className="px-3 py-2">Total</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtNum(phases.reduce((a, p) => a + p.heures, 0))} h</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(phases.reduce((a, p) => a + p.sousTraite, 0))}</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(s.total)}</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(phases.reduce((a, p) => a + p.marge, 0))}</td></tr></tbody></table></div>
        </section>

        <section className="overflow-hidden rounded-lg border bg-background">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"><h2 className="text-sm font-semibold">À vérifier <span className="font-normal text-muted-foreground">({controles.length})</span></h2><div className="flex items-center gap-3 text-xs text-muted-foreground">{(["vert", "orange", "rouge", "gris"] as const).map((c) => <span key={c} title={CONF_LABEL[c]}><span className={`mr-1 inline-block h-2 w-2 rounded-full ${CONF_DOT[c]}`} />{s.count[c]}</span>)}</div></div>
          {controles.length === 0 ? <p className="px-4 py-6 text-center text-sm text-muted-foreground">Plus rien à vérifier sur ce bordereau.</p> : <ul>{controles.map((c) => <li key={c.cle} className="border-b last:border-b-0"><button type="button" onClick={() => setOuverte(c.ligne)} className="flex w-full items-start gap-3 px-4 py-2.5 text-left text-sm hover:bg-accent/40"><span className="w-8 shrink-0 font-mono text-xs font-medium leading-5">{c.ligne}</span><span className="min-w-0 flex-1">{c.texte}</span><Badge variant={TYPE_V[c.type]} className="shrink-0">{c.type}</Badge></button></li>)}</ul>}
        </section>
      </div>

      <section className="rounded-lg border bg-background p-4">
        <h2 className="mb-3 text-sm font-semibold">Demander à l'IA</h2>
        <form onSubmit={(e) => { e.preventDefault(); void run(prompt); }} className="flex gap-2"><div className="relative flex-1"><Sparkles className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-primary" /><Input className="pl-9" placeholder="Ex. Augmenter la marge du gros œuvre de 2 %" value={prompt} onChange={(e) => setPrompt(e.target.value)} disabled={busy} /></div><Button type="submit" disabled={busy || !prompt.trim()}>Envoyer</Button></form>
        <div className="mt-2 flex flex-wrap gap-1.5">{SUGG.map((x) => <button key={x} disabled={busy} onClick={() => { setPrompt(x); void run(x); }} className="rounded-full border bg-surface px-3 py-1 text-xs hover:border-primary hover:text-primary disabled:opacity-50">{x}</button>)}</div>
        {busy && <div className="mt-3 space-y-2"><div className="flex items-center gap-2 text-xs font-medium text-primary"><Sparkles className="h-3.5 w-3.5 animate-pulse" />L'IA modifie l'Excel…</div><Skeleton className="h-3 w-2/3" /><Skeleton className="h-3 w-1/2" /></div>}
        {explain && <div className="mt-3 rounded-md border-l-4 border-l-primary bg-accent/50 p-3 text-sm">{explain} <button type="button" className="font-medium text-primary hover:underline" onClick={() => setOuverte("1.4")}>Voir la ligne</button></div>}
        {history.length > 0 && <div className="mt-3 border-t pt-3"><div className="mb-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><History className="h-3.5 w-3.5" />Historique des modifications</div>{history.map((h) => <div key={h.id} className="flex items-center gap-3 py-1.5 text-sm"><span className="text-xs tabular-nums text-muted-foreground">{h.at}</span><span className={`flex-1 ${h.undone ? "text-muted-foreground line-through" : ""}`}>{h.summary}</span>{!h.undone && <Button size="sm" variant="ghost" onClick={() => { undo(dossierId, h.id); toast("Modification annulée"); }}><Undo2 className="h-3.5 w-3.5" />Annuler</Button>}</div>)}</div>}
      </section>

      <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><Info className="h-3.5 w-3.5" />3 colonnes ajoutées au modèle Derey : Confiance IA, Commentaire IA, Source du prix</p>

      <Sheet open={!!ligne} onOpenChange={(o) => { if (!o) setOuverte(null); }}><SheetContent className="w-[480px] overflow-y-auto sm:max-w-[480px]">{ligne && <LignePanel key={ligne.id} dossierId={dossierId} l={ligne} />}</SheetContent></Sheet>
    </div>
  );
}

function LignePanel({ dossierId, l }: { dossierId: string; l: Line }) {
  const updateLine = useStore((s) => s.updateLine);
  const savePu = (v: string) => { const n = num(v); if (isNaN(n) || n === l.pu) return; updateLine(dossierId, l.id, { pu: n, source: "Saisie manuelle (BV)", sourceDate: "02/2027", conf: "vert" }); toast.success(`Prix de la ligne ${l.id} mis à jour`); };
  const saveH = (v: string) => { const n = num(v); if (isNaN(n) || n === heuresRetenues(l)) return; updateLine(dossierId, l.id, { heuresRetenues: n }); toast.success(`Heures retenues de la ligne ${l.id} mises à jour`); };
  const refs = l.refs.filter((r) => r.prix > 0);
  const champ = "mt-1 h-9 bg-background tabular-nums";
  return <>
    <SheetHeader><SheetTitle className="pr-6 text-left">{l.id} · {l.designation}</SheetTitle></SheetHeader>
    <div className="mt-2 flex items-center gap-2 text-sm"><span className={`h-2 w-2 rounded-full ${CONF_DOT[l.conf]}`} />{CONF_LABEL[l.conf]}</div>
    {LINE_REASONS[l.id] && l.conf !== "vert" && <p className="mt-3 rounded-md border-l-4 border-l-warn bg-warn/10 p-3 text-sm">{LINE_REASONS[l.id]}</p>}
    <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
      <div><dt className="text-xs text-muted-foreground">Quantité</dt><dd className="mt-1 font-medium tabular-nums">{fmtNum(l.qte)} {l.unite}</dd></div>
      <div><dt className="text-xs text-muted-foreground">Total de la ligne</dt><dd className="mt-1 font-medium tabular-nums">{l.pu == null ? "—" : fmtEur(l.pu * l.qte)}</dd></div>
      <label className="block"><span className="text-xs text-muted-foreground">Prix unitaire (€ / {l.unite})</span><Input key={`pu${l.pu}`} aria-label="Prix unitaire" className={champ} defaultValue={l.pu == null ? "" : fmtNum(l.pu)} placeholder="À chiffrer" onBlur={(e) => savePu(e.target.value)} /></label>
      <div><dt className="text-xs text-muted-foreground">Heures par unité</dt><dd className="mt-1 flex h-9 items-center font-medium tabular-nums">{l.heures == null ? "—" : `${fmtNum(l.heures)} h / ${l.unite}`}</dd></div>
      <label className="col-span-2 block"><span className="text-xs text-muted-foreground">Heures retenues</span><Input key={`h${heuresRetenues(l)}`} aria-label="Heures retenues" className={`${champ} w-40`} defaultValue={fmtNum(heuresRetenues(l))} onBlur={(e) => saveH(e.target.value)} /><span className="mt-1 flex items-center gap-1 text-xs text-muted-foreground"><Sparkles className="h-3 w-3 text-primary" />Arrondies à 4 h, préremplies par l'IA</span></label>
      <div className="col-span-2"><dt className="text-xs text-muted-foreground">Source du prix</dt><dd className="mt-1 font-medium">{l.source}{l.sourceDate !== "—" && <span className="font-normal text-muted-foreground"> · {l.sourceDate}</span>}</dd></div>
    </dl>
    <div className="mt-6"><h3 className="text-sm font-semibold">Références Bible et chantiers</h3>
      {refs.length === 0 ? <p className="mt-2 text-sm text-muted-foreground">Aucune référence trouvée pour cette ligne.</p> : <ul className="mt-2 divide-y rounded-lg border bg-background">{refs.map((r) => <li key={r.label} className="flex items-center justify-between gap-3 px-3 py-2 text-sm"><span className="min-w-0">{r.label}</span><span className="shrink-0 font-medium tabular-nums">{fmtEur(r.prix)}</span></li>)}</ul>}
    </div>
  </>;
}
