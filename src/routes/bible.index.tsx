import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { Check, FileUp, Pencil, Search, X } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, EmptyState, VersionTag } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BIBLE, COUVERTURE, PROPOSITIONS } from "@/data/mock";
import { fmtDate, fmtEur, fmtNum, monthsOld } from "@/lib/format";

export const Route = createFileRoute("/bible/")({
  head: () => ({ meta: [{ title: "Bible de prix · Chiffrage Derey" }, { name: "description", content: "Prix de référence internes de Derey, par lot." }, { property: "og:title", content: "Bible de prix · Chiffrage Derey" }, { property: "og:description", content: "Prix de référence internes de Derey, par lot." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: BiblePage,
});

const LOTS = Array.from(new Set(BIBLE.map((b) => b.lot)));

function BiblePage() {
  const nav = useNavigate();
  const [q, setQ] = useState(""); const [lot, setLot] = useState("tous"); const [fr, setFr] = useState("toutes");
  const [props, setProps] = useState(PROPOSITIONS);
  const [imports, setImports] = useState([
    { id: "i1", nom: "Bible actuelle", fichier: "Bible_Derey_2026.xlsx", statut: "Importé le 12/01/2027", ok: true },
    { id: "i2", nom: "Fichier prix de revient", fichier: "Prix_de_revient_2026.xlsx", statut: "Importé le 05/01/2027", ok: true },
    { id: "i3", nom: "Anciens devis", fichier: "48 devis (2023–2026)", statut: "En attente d'import", ok: false },
  ]);
  const rows = BIBLE.filter((b) => (b.code + b.designation).toLowerCase().includes(q.toLowerCase()) && (lot === "tous" || b.lot === lot) && (fr === "toutes" || (fr === "recent" ? monthsOld(b.date) <= 18 : monthsOld(b.date) > 18)));
  const act = (id: string, msg: string) => { setProps((p) => p.filter((x) => x.id !== id)); toast.success(msg); };
  return (
    <div>
      <PageHeader title="Bible de prix" subtitle={`${BIBLE.length} postes de référence`} />
      <div className="space-y-6 px-8 py-6">
        <div className="rounded-lg border bg-background p-5">
          <div className="text-sm font-medium">Couverture par lot</div><p className="text-xs text-muted-foreground">Part des postes fréquents ayant un prix de moins de 18 mois</p>
          <div className="mt-4 grid grid-cols-4 gap-6">{COUVERTURE.map((c) => <div key={c.lot}><div className="mb-1.5 flex justify-between text-sm"><span>{c.lot}</span><span className="font-semibold">{c.pct} %</span></div><div className="h-2 rounded-full bg-secondary"><div className={`h-2 rounded-full ${c.pct >= 60 ? "bg-ok" : c.pct >= 40 ? "bg-warn" : "bg-bad"}`} style={{ width: `${c.pct}%` }} /></div></div>)}</div>
        </div>
        <Tabs defaultValue="tous">
          <TabsList><TabsTrigger value="tous">Tous les prix<VersionTag version="V2" /></TabsTrigger><TabsTrigger value="valider">À valider ({props.length})<VersionTag version="V2" /></TabsTrigger><TabsTrigger value="imports">Imports<VersionTag version="V2" /></TabsTrigger></TabsList>
          <TabsContent value="tous" className="space-y-3">
            <div className="flex gap-2">
              <div className="relative w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="bg-background pl-9" placeholder="Rechercher un code, un poste…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <Select value={lot} onValueChange={setLot}><SelectTrigger className="w-48 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Tous les lots</SelectItem>{LOTS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent></Select>
              <Select value={fr} onValueChange={setFr}><SelectTrigger className="w-48 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="toutes">Toutes les dates</SelectItem><SelectItem value="recent">Moins de 18 mois</SelectItem><SelectItem value="ancien">Plus de 18 mois</SelectItem></SelectContent></Select>
            </div>
            {rows.length === 0 ? <EmptyState icon={Search} title="Aucun prix trouvé" text="Modifiez la recherche ou les filtres." /> : (
            <div className="overflow-x-auto rounded-lg border bg-background">
              <table className="w-full text-sm">
                <thead className="bg-secondary text-left text-xs text-muted-foreground"><tr>{["Lot", "Code", "Désignation", "Unité"].map((h) => <th key={h} className="px-3 py-2 font-medium">{h}</th>)}{["Fourniture", "Heures", "Sous-traitance", "Prix de revient", "Prix de vente"].map((h) => <th key={h} className="px-3 text-right font-medium">{h}</th>)}<th className="px-3 font-medium">Source</th><th className="px-3 font-medium">Date</th><th className="px-3 text-right font-medium">Utilisations</th></tr></thead>
                <tbody>{rows.map((b) => <tr key={b.id} onClick={() => nav({ to: "/bible/$id", params: { id: b.id } })} className="cursor-pointer border-t hover:bg-accent/40">
                  <td className="px-3 py-2 text-muted-foreground">{b.lot}</td><td className="px-3 font-mono text-xs">{b.code}</td><td className="px-3">{b.designation}</td><td className="px-3">{b.unite}</td>
                  <td className="px-3 text-right tabular-nums">{fmtEur(b.fourniture)}</td><td className="px-3 text-right tabular-nums">{fmtNum(b.heures)}</td><td className="px-3 text-right tabular-nums">{fmtEur(b.st)}</td><td className="px-3 text-right tabular-nums">{fmtEur(b.revient)}</td><td className="px-3 text-right font-medium tabular-nums">{fmtEur(b.vente)}</td>
                  <td className="px-3 text-xs text-muted-foreground">{b.source}</td><td className="whitespace-nowrap px-3">{fmtDate(b.date)}{monthsOld(b.date) > 18 && <Badge variant="warn" className="ml-1.5">Ancien</Badge>}</td><td className="px-3 text-right">{b.utilisations}</td>
                </tr>)}</tbody>
              </table>
            </div>)}
          </TabsContent>
          <TabsContent value="valider">
            {props.length === 0 ? <EmptyState icon={Check} title="Tout est validé" text="Les prochaines propositions arriveront à la fin des dossiers en cours." /> : (
            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{props.map((p) => (
              <div key={p.id} className="rounded-lg border bg-background p-4">
                <div className="flex items-center justify-between"><Badge variant={p.type === "Nouveau poste" ? "ai" : p.type === "Doublon possible" ? "bad" : "warn"}>{p.type}</Badge><span className="text-xs text-muted-foreground">Dossier {p.dossier}</span></div>
                <div className="mt-2 font-medium"><span className="mr-1 font-mono text-xs text-muted-foreground">{p.code}</span>{p.designation}</div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-sm"><div className="rounded-md bg-secondary p-2"><div className="text-xs text-muted-foreground">Ancienne valeur</div>{p.ancien}</div><div className="rounded-md bg-accent p-2"><div className="text-xs text-muted-foreground">Nouvelle valeur</div><b>{p.nouveau}</b></div></div>
                <div className="mt-3 flex gap-2"><Button size="sm" onClick={() => act(p.id, `${p.code} ajouté à la Bible`)}><Check className="h-4 w-4" />Accepter</Button><Button size="sm" variant="outline" onClick={() => toast("Correction ouverte pour " + p.code)}><Pencil className="h-4 w-4" />Corriger</Button><Button size="sm" variant="ghost" onClick={() => act(p.id, "Proposition rejetée")}><X className="h-4 w-4" />Rejeter</Button></div>
              </div>))}</div>)}
          </TabsContent>
          <TabsContent value="imports">
            <div className="grid gap-3 md:grid-cols-3">{imports.map((i) => (
              <div key={i.id} className="rounded-lg border bg-background p-4">
                <div className="font-medium">{i.nom}</div><div className="text-xs text-muted-foreground">{i.fichier}</div>
                <Badge variant={i.ok ? "ok" : "none"} className="mt-3">{i.statut}</Badge>
                <label className="mt-3 flex"><Button size="sm" variant="outline" asChild><span className="cursor-pointer"><FileUp className="h-4 w-4" />Importer un fichier</span></Button>
                  <input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) { setImports((x) => x.map((y) => (y.id === i.id ? { ...y, fichier: f.name, statut: "Importé le 13/02/2027", ok: true } : y))); toast.success(`${f.name} importé`); } }} /></label>
              </div>))}</div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}
