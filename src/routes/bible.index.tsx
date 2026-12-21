import { createFileRoute } from "@tanstack/react-router";
import { Fragment, useState } from "react";
import { Check, ChevronRight, FileSpreadsheet, FileUp, Info, Pencil, Search, Sparkles, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, EmptyState, VersionTag } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BIBLE, COUVERTURE, DEVIS_COMPILES, PHASES, PROPOSITIONS, prixParChantier } from "@/data/mock";
import { estAncien, SEUIL_ANCIEN_MOIS } from "@/lib/chiffrage";
import { fmtDate, fmtEur, fmtNum } from "@/lib/format";

export const Route = createFileRoute("/bible/")({
  head: () => ({ meta: [{ title: "Bible de prix · Chiffrage Derey" }, { name: "description", content: "Prix de référence internes de Derey, par phase." }, { property: "og:title", content: "Bible de prix · Chiffrage Derey" }, { property: "og:description", content: "Prix de référence internes de Derey, par phase." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: BiblePage,
});

const PHASES_BIBLE = PHASES.filter((p) => BIBLE.some((b) => b.phase === p.code));
const VALIDEURS = "Vincent, Perrine ou Benoît";

function BiblePage() {
  const [q, setQ] = useState(""); const [phase, setPhase] = useState("toutes"); const [fr, setFr] = useState("toutes");
  const [ouverts, setOuverts] = useState<string[]>([]);
  const [props, setProps] = useState(PROPOSITIONS);
  const [imports, setImports] = useState([
    { id: "i1", nom: "Bible actuelle", fichier: "Bible_Derey_2026.xlsx", statut: "Importé le 12/01/2027" },
    { id: "i2", nom: "Fichier prix de revient", fichier: "Prix_de_revient_2026.xlsx", statut: "Importé le 05/01/2027" },
  ]);
  const rows = BIBLE.filter((b) => (b.code + b.designation + b.phase).toLowerCase().includes(q.toLowerCase()) && (phase === "toutes" || b.phase === phase) && (fr === "toutes" || (fr === "ancien") === estAncien(b.date)));
  const act = (id: string, msg: string) => { setProps((p) => p.filter((x) => x.id !== id)); toast.success(msg); };
  const th = "whitespace-nowrap px-3 py-2 font-medium";
  return (
    <div>
      <PageHeader title="Bible de prix" subtitle={`${BIBLE.length} postes de référence`} />
      <div className="space-y-6 px-8 py-6">
        <div className="rounded-lg border bg-background p-5">
          <div className="text-sm font-medium">Couverture par lot</div><p className="text-xs text-muted-foreground">Part des postes fréquents ayant un prix de moins de {SEUIL_ANCIEN_MOIS} mois</p>
          <div className="mt-4 grid grid-cols-4 gap-6">{COUVERTURE.map((c) => <div key={c.lot}><div className="mb-1.5 flex justify-between text-sm"><span>{c.lot}</span><span className="font-semibold">{c.pct} %</span></div><div className="h-2 rounded-full bg-secondary"><div className={`h-2 rounded-full ${c.pct >= 60 ? "bg-ok" : c.pct >= 40 ? "bg-warn" : "bg-bad"}`} style={{ width: `${c.pct}%` }} /></div></div>)}</div>
        </div>
        <Tabs defaultValue="tous">
          <TabsList><TabsTrigger value="tous">Tous les prix<VersionTag version="V2" /></TabsTrigger><TabsTrigger value="valider">À valider ({props.length})<VersionTag version="V2" /></TabsTrigger><TabsTrigger value="constitution">Constitution de la Bible<VersionTag version="V2" /></TabsTrigger></TabsList>
          <TabsContent value="tous" className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <div className="relative w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="bg-background pl-9" placeholder="Rechercher une phase, un poste…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <Select value={phase} onValueChange={setPhase}><SelectTrigger aria-label="Phase" className="w-56 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="toutes">Toutes les phases</SelectItem>{PHASES_BIBLE.map((p) => <SelectItem key={p.code} value={p.code}>{p.code} · {p.nom}</SelectItem>)}</SelectContent></Select>
              <Select value={fr} onValueChange={setFr}><SelectTrigger aria-label="Ancienneté" className="w-48 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="toutes">Toutes les dates</SelectItem><SelectItem value="recent">Moins de {SEUIL_ANCIEN_MOIS} mois</SelectItem><SelectItem value="ancien">Plus de {SEUIL_ANCIEN_MOIS} mois</SelectItem></SelectContent></Select>
            </div>
            {rows.length === 0 ? <EmptyState icon={Search} title="Aucun prix trouvé" text="Modifiez la recherche ou les filtres." /> : (
            <div className="overflow-x-auto rounded-lg border bg-background">
              <table className="w-full text-sm">
                <thead className="bg-secondary text-left text-xs text-muted-foreground"><tr><th className="w-8" /><th className={th}>Phase</th><th className={th}>Désignation</th><th className={th}>Unité</th><th className={`${th} text-right`}>Prix général</th><th className={`${th} text-right`}>Heures / unité</th><th className={`${th} text-right`}>Matériaux / unité</th><th className={`${th} text-right`}>Chantiers</th><th className={`${th} text-right`}>Dernier prix</th><th className={th}>Date</th></tr></thead>
                <tbody>{rows.map((b) => { const open = ouverts.includes(b.id); const prix = prixParChantier(b); const dernier = prix[0]; return <Fragment key={b.id}>
                  <tr onClick={() => setOuverts((o) => (open ? o.filter((x) => x !== b.id) : [...o, b.id]))} className={`cursor-pointer border-t hover:bg-accent/40 ${open ? "bg-accent/30" : ""}`}>
                    <td className="pl-3"><button type="button" aria-expanded={open} aria-label={`Prix par chantier : ${b.designation}`} className="block rounded p-0.5 text-muted-foreground"><ChevronRight className={`h-4 w-4 transition-transform ${open ? "rotate-90" : ""}`} /></button></td>
                    <td className="px-3 py-2"><span className="rounded border bg-surface px-1.5 py-0.5 font-mono text-[11px]">{b.phase}</span></td><td className="px-3">{b.designation}</td><td className="px-3">{b.unite}</td>
                    <td className="px-3 text-right font-medium tabular-nums">{fmtEur(b.vente)}</td><td className="px-3 text-right tabular-nums">{b.heures ? fmtNum(b.heures) : "—"}</td><td className="px-3 text-right tabular-nums">{b.fourniture ? fmtEur(b.fourniture) : "—"}</td><td className="px-3 text-right tabular-nums">{b.utilisations}</td>
                    <td className="px-3 text-right tabular-nums">{fmtEur(dernier?.pu)}</td><td className="whitespace-nowrap px-3">{fmtDate(b.date)}{estAncien(b.date) && <Badge variant="warn" className="ml-1.5">Ancien</Badge>}</td>
                  </tr>
                  {open && <tr className="border-t bg-surface"><td /><td colSpan={9} className="px-3 py-3">
                    <div className="mb-2 text-xs font-medium text-muted-foreground">Prix par chantier · {prix.length} dernier{prix.length > 1 ? "s" : ""} sur {b.utilisations}</div>
                    <table className="w-full max-w-3xl rounded-lg border bg-background text-sm"><thead className="text-left text-xs text-muted-foreground"><tr><th className="px-3 py-1.5 font-medium">Chantier</th><th className="px-3 font-medium">Date</th><th className="px-3 text-right font-medium">PU</th><th className="px-3 text-right font-medium">Heures / unité</th><th className="px-3 text-right font-medium">Matériaux / unité</th></tr></thead>
                      <tbody>{prix.map((p) => <tr key={p.chantier} className="border-t"><td className="px-3 py-1.5">{p.chantier}</td><td className="px-3 tabular-nums text-muted-foreground">{fmtDate(p.date)}</td><td className="px-3 text-right font-medium tabular-nums">{fmtEur(p.pu)}</td><td className="px-3 text-right tabular-nums">{p.heures ? fmtNum(p.heures) : "—"}</td><td className="px-3 text-right tabular-nums">{p.materiaux ? fmtEur(p.materiaux) : "—"}</td></tr>)}</tbody></table>
                  </td></tr>}
                </Fragment>; })}</tbody>
              </table>
            </div>)}
          </TabsContent>
          <TabsContent value="valider" className="space-y-3">
            <p className="flex items-center gap-1.5 rounded-lg border bg-accent/40 px-3 py-2 text-xs text-muted-foreground"><Info className="h-3.5 w-3.5 shrink-0 text-primary" />Les gestionnaires consultent la Bible et proposent un prix à {VALIDEURS}</p>
            {props.length === 0 ? <EmptyState icon={Check} title="Tout est validé" text="Les prochaines propositions arriveront à la fin des dossiers en cours." /> : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{props.map((p) => (
              <div key={p.id} className="rounded-lg border bg-background p-4">
                <div className="flex items-center justify-between"><Badge variant={p.type === "Nouveau poste" ? "ai" : p.type === "Doublon possible" ? "bad" : "warn"}>{p.type}</Badge><span className="text-xs text-muted-foreground">Dossier {p.dossier}</span></div>
                <div className="mt-2 font-medium"><span className="mr-1 font-mono text-xs text-muted-foreground">{p.code}</span>{p.designation}</div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm"><div className="rounded-md bg-secondary p-2"><div className="text-xs text-muted-foreground">Ancienne valeur</div>{p.ancien}</div><div className="rounded-md bg-accent p-2"><div className="text-xs text-muted-foreground">Nouvelle valeur</div><b>{p.nouveau}</b></div></div>
                <div className="mt-3 text-xs text-muted-foreground">À valider par {VALIDEURS}</div>
                <div className="mt-2 flex gap-2"><Button size="sm" onClick={() => act(p.id, `${p.code} validé et ajouté à la Bible`)}><Check className="h-4 w-4" />Valider</Button><Button size="sm" variant="outline" onClick={() => toast("Correction ouverte pour " + p.code)}><Pencil className="h-4 w-4" />Corriger</Button><Button size="sm" variant="ghost" onClick={() => act(p.id, "Proposition rejetée")}><X className="h-4 w-4" />Rejeter</Button></div>
              </div>))}</div>)}
          </TabsContent>
          <TabsContent value="constitution" className="space-y-4">
            <div className="grid gap-3 md:grid-cols-2">{imports.map((i) => (
              <div key={i.id} className="rounded-lg border bg-background p-4">
                <div className="font-medium">{i.nom}</div><div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground"><FileSpreadsheet className="h-3.5 w-3.5 text-ok" />{i.fichier}</div>
                <Badge variant="ok" className="mt-3">{i.statut}</Badge>
                <label className="mt-3 flex"><Button size="sm" variant="outline" asChild><span className="cursor-pointer"><FileUp className="h-4 w-4" />Importer un fichier</span></Button>
                  <input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setImports((x) => x.map((y) => (y.id === i.id ? { ...y, fichier: f.name, statut: "Importé le 13/02/2027" } : y))); toast.success(`${f.name} importé`); } }} /></label>
              </div>))}</div>
            <section className="overflow-hidden rounded-lg border bg-background">
              <div className="border-b px-4 py-3"><h2 className="flex items-center gap-1.5 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" />{DEVIS_COMPILES.length} derniers devis compilés par l'IA</h2><p className="mt-0.5 text-xs text-muted-foreground">Leurs prix alimentent le dépliant « Prix par chantier » de chaque poste.</p></div>
              <table className="w-full text-sm"><thead className="bg-secondary/50 text-left text-xs text-muted-foreground"><tr><th className="px-4 py-2 font-medium">Chantier</th><th className="px-4 font-medium">Date du devis</th><th className="px-4 font-medium">Statut</th></tr></thead>
                <tbody>{DEVIS_COMPILES.map((d) => <tr key={d.chantier} className="border-t"><td className="px-4 py-2.5 font-medium">{d.chantier}</td><td className="px-4 tabular-nums text-muted-foreground">{fmtDate(d.date)}</td><td className="px-4"><Badge variant="ok"><Check className="mr-1 h-3 w-3" />{d.statut}</Badge></td></tr>)}</tbody></table>
            </section>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
