import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowDown, ArrowUp, Check, Mail, MessageSquarePlus, Phone, Search, Users } from "lucide-react";
import { toast } from "sonner";
import { EmptyState, PageHeader, VersionTag } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { CHANTIERS, DEMANDES_PRIX, GESTIONNAIRES, RETOURS_ST, SOUS_TRAITANTS, type DemandePrix, type RetourST } from "@/data/mock";
import { fmtDate, fmtEur } from "@/lib/format";

const TABS = ["carnet", "suivi"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/sous-traitants")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => ({ ...(TABS.includes(s["tab"] as Tab) ? { tab: s["tab"] as Tab } : {}) }),
  head: () => ({ meta: [{ title: "Sous-traitants · Chiffrage Derey" }, { name: "description", content: "Carnet des sous-traitants de Derey et suivi des demandes de prix." }, { property: "og:title", content: "Sous-traitants · Chiffrage Derey" }, { property: "og:description", content: "Carnet des sous-traitants de Derey et suivi des demandes de prix." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});
const LOTS = Array.from(new Set(SOUS_TRAITANTS.map((s) => s.lot)));
type ST = (typeof SOUS_TRAITANTS)[number];
const DEMANDES: Record<string, { date: string; dossier: string }[]> = { s1: [{ date: "12/01/2027", dossier: "Rue du Parc" }, { date: "18/11/2026", dossier: "Clos des Érables" }], s2: [{ date: "08/12/2026", dossier: "Chemin du Moulin" }, { date: "22/09/2026", dossier: "Rue des Saules" }], s3: [{ date: "20/11/2026", dossier: "Place Verte" }, { date: "04/10/2026", dossier: "Rue Haute" }] };
const demandes = (s: ST) => DEMANDES[s.id] ?? [{ date: s.dernier, dossier: "Rue du Parc" }, { date: "16/09/2026", dossier: "Avenue des Tilleuls" }];
function Page() {
  const { tab = "carnet" } = Route.useSearch(); const nav = Route.useNavigate();
  return <div><PageHeader title="Sous-traitants" subtitle={`${SOUS_TRAITANTS.length} sociétés dans le carnet · ${DEMANDES_PRIX.length} demandes de prix suivies`} />
    <Tabs value={tab} onValueChange={(v) => void nav({ to: ".", search: { tab: v as Tab } })} className="px-8 py-6">
      <TabsList><TabsTrigger value="carnet" className="gap-2">Carnet<VersionTag version="V1" /></TabsTrigger><TabsTrigger value="suivi" className="gap-2">Suivi des demandes<VersionTag version="V1" /></TabsTrigger></TabsList>
      <TabsContent value="carnet"><Carnet /></TabsContent>
      <TabsContent value="suivi"><Suivi /></TabsContent>
    </Tabs>
  </div>;
}

function Carnet() {
  const [q, setQ] = useState(""); const [lot, setLot] = useState("tous"); const [selected, setSelected] = useState<ST | null>(null);
  const [retours, setRetours] = useState<Record<string, RetourST[]>>({}); const [saisie, setSaisie] = useState<string | null>(null); const [chantier, setChantier] = useState(""); const [auteur, setAuteur] = useState("");
  const retoursDe = (id: string) => [...(retours[id] ?? []), ...(RETOURS_ST[id] ?? [])];
  const rows = SOUS_TRAITANTS.filter((s) => (s.nom + s.email + s.code + s.travaux).toLowerCase().includes(q.toLowerCase()) && (lot === "tous" || s.lot === lot));
  const liste = selected ? retoursDe(selected.id) : [];
  const fermerSaisie = () => { setSaisie(null); setChantier(""); setAuteur(""); };
  const ajouter = () => { if (!selected || !saisie?.trim() || !chantier || !auteur) return; setRetours((r) => ({ ...r, [selected.id]: [{ auteur, chantier, date: "13/02/2027", texte: saisie.trim() }, ...(r[selected.id] ?? [])] })); fermerSaisie(); toast.success("Retour ajouté"); };
  return <div className="space-y-3 pt-2">
    <p className="text-xs text-muted-foreground">Source : fichier Contrat ST de Camille, onglet Données ST</p>
    <div className="flex gap-2"><div className="relative w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="bg-background pl-9" placeholder="Rechercher une société, un code…" value={q} onChange={(e) => setQ(e.target.value)} /></div><Select value={lot} onValueChange={setLot}><SelectTrigger className="w-56 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Tous les lots</SelectItem>{LOTS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent></Select></div>
    {rows.length === 0 ? <EmptyState icon={Users} title="Aucun sous-traitant" text="Aucune société ne correspond à cette recherche." /> : <div className="overflow-x-auto rounded-lg border bg-background"><table className="w-full text-sm"><thead className="bg-secondary text-left text-xs text-muted-foreground"><tr>{["Sous-traitant", "Travaux / compétences", "Code", "Responsable", "Email", "Téléphone", "N° TVA", "Conditions de paiement", "Convention", "Retours"].map((h) => <th key={h} className="whitespace-nowrap px-3 py-2 font-medium">{h}</th>)}</tr></thead>
      <tbody>{rows.map((s) => <tr key={s.id} onClick={() => setSelected(s)} className="cursor-pointer border-t hover:bg-accent/40"><td className="whitespace-nowrap px-3 py-2.5 font-medium text-primary"><button type="button" className="text-left hover:underline">{s.nom}</button></td><td className="px-3"><div>{s.travaux}</div><div className="text-xs text-muted-foreground">{s.lot}</div></td><td className="px-3 font-mono text-xs">{s.code}</td><td className="whitespace-nowrap px-3">{s.responsable}</td><td className="px-3">{s.email}</td><td className="whitespace-nowrap px-3 tabular-nums">{s.tel}</td><td className="whitespace-nowrap px-3 tabular-nums">{s.tva}</td><td className="whitespace-nowrap px-3">{s.paiement}</td><td className="whitespace-nowrap px-3"><Badge variant={s.convention.startsWith("Signée") ? "ok" : s.convention === "Non signée" ? "bad" : "warn"}>{s.convention}</Badge></td><td className="px-3 text-right tabular-nums">{retoursDe(s.id).length}</td></tr>)}</tbody></table></div>}
    <Sheet open={!!selected} onOpenChange={(o) => { if (!o) { setSelected(null); fermerSaisie(); } }}><SheetContent className="w-[560px] overflow-y-auto sm:max-w-[560px]">{selected && <><SheetHeader><SheetTitle>{selected.nom}</SheetTitle></SheetHeader><div className="mt-2 flex flex-wrap gap-2"><Badge variant="secondary">{selected.lot}</Badge><span className="flex items-center gap-1 text-xs text-muted-foreground"><Mail className="h-3 w-3" />{selected.email}</span><span className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3" />{selected.tel}</span></div>
      <div className="mt-6"><div className="flex items-center justify-between"><h3 className="text-sm font-semibold">Retours d'expérience</h3><Button size="sm" variant="outline" onClick={() => setSaisie("")}><MessageSquarePlus className="h-3.5 w-3.5" />Ajouter un retour</Button></div>
        {saisie != null && <div className="mt-3 space-y-2 rounded-lg border bg-surface p-3"><div className="grid grid-cols-2 gap-2"><Select value={chantier} onValueChange={setChantier}><SelectTrigger aria-label="Chantier" className="bg-background"><SelectValue placeholder="Chantier" /></SelectTrigger><SelectContent>{CHANTIERS.map((c) => <SelectItem key={c.id} value={c.nom}>{c.nom}</SelectItem>)}</SelectContent></Select><Select value={auteur} onValueChange={setAuteur}><SelectTrigger aria-label="Auteur" className="bg-background"><SelectValue placeholder="Auteur" /></SelectTrigger><SelectContent>{GESTIONNAIRES.map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent></Select></div><Textarea aria-label="Votre retour" className="min-h-20 bg-background text-sm" placeholder="Qualité, délais, tenue du planning, suppléments…" value={saisie} onChange={(e) => setSaisie(e.target.value)} /><div className="flex justify-end gap-2"><Button size="sm" variant="ghost" onClick={fermerSaisie}>Annuler</Button><Button size="sm" disabled={!saisie.trim() || !chantier || !auteur} onClick={ajouter}>Enregistrer le retour</Button></div></div>}
        <div className="mt-3 space-y-2">{liste.map((r, i) => <div key={i} className="rounded-lg border bg-background p-3"><div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span><span className="font-medium text-foreground">{r.auteur}</span> · {r.chantier}</span><span className="tabular-nums">{r.date}</span></div><p className="mt-1.5 text-sm">{r.texte}</p></div>)}</div></div>
      <div className="mt-6"><h3 className="text-sm font-semibold">Historique des offres</h3><div className="mt-3 space-y-3">{demandes(selected).map((d, i) => <div key={d.date} className="rounded-lg border bg-background p-4"><div className="flex items-center justify-between gap-3"><div><div className="font-medium">{d.dossier}</div><div className="mt-0.5 text-xs text-muted-foreground">Demande du {d.date} · {selected.lot}</div></div><Badge variant={i === 0 ? "ok" : "secondary"}>{i === 0 ? "Offre reçue" : "Archivée"}</Badge></div><div className="mt-3 flex items-end justify-between"><span className="text-xs text-muted-foreground">Offre_{selected.nom.replace(/ /g, "_")}_{d.date.slice(6)}.xlsx</span><span className="font-semibold tabular-nums">{fmtEur(28640 + selected.id.charCodeAt(1) * 137 + i * 4280)}</span></div></div>)}</div></div></>}</SheetContent></Sheet>
  </div>;
}

type Cle = "dossier" | "lot" | "st" | "envoi" | "relance" | "statut" | "montant" | "retenue";
const COLS: [Cle, string][] = [["dossier", "Dossier"], ["lot", "Lot"], ["st", "Sous-traitant"], ["envoi", "Date d'envoi"], ["relance", "Relance"], ["statut", "Statut"], ["montant", "Montant de l'offre"], ["retenue", "Retenue"]];
const uniq = (k: "dossier" | "lot" | "st") => Array.from(new Set(DEMANDES_PRIX.map((d) => d[k]))).sort((a, b) => a.localeCompare(b, "fr"));
const STATUT_V: Record<DemandePrix["statut"], "ok" | "secondary" | "warn" | "bad"> = { "Offre reçue": "ok", "En attente": "secondary", "Relancé": "warn", "Décliné": "bad" };

function Suivi() {
  const [dossier, setDossier] = useState("tous"); const [st, setSt] = useState("tous"); const [nature, setNature] = useState("toutes"); const [depuis, setDepuis] = useState("");
  const [tri, setTri] = useState<{ cle: Cle; asc: boolean }>({ cle: "envoi", asc: false });
  const val = (d: DemandePrix, k: Cle): string | number => { const v = d[k]; return typeof v === "boolean" ? (v ? 1 : 0) : v ?? (k === "montant" ? -1 : ""); };
  const rows = DEMANDES_PRIX.filter((d) => (dossier === "tous" || d.dossier === dossier) && (st === "tous" || d.st === st) && (nature === "toutes" || d.lot === nature) && (!depuis || d.envoi >= depuis))
    .sort((a, b) => { const x = val(a, tri.cle), y = val(b, tri.cle); const c = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "fr"); return tri.asc ? c : -c; });
  const sel = "w-52 bg-background";
  return <div className="space-y-3 pt-2">
    <div className="flex flex-wrap items-center gap-2">
      <Select value={dossier} onValueChange={setDossier}><SelectTrigger aria-label="Dossier" className={sel}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Tous les dossiers</SelectItem>{uniq("dossier").map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select>
      <Select value={st} onValueChange={setSt}><SelectTrigger aria-label="Sous-traitant" className={sel}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Tous les sous-traitants</SelectItem>{uniq("st").map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select>
      <Select value={nature} onValueChange={setNature}><SelectTrigger aria-label="Nature des travaux" className={sel}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="toutes">Toutes les natures de travaux</SelectItem>{uniq("lot").map((x) => <SelectItem key={x} value={x}>{x}</SelectItem>)}</SelectContent></Select>
      <label className="flex items-center gap-2 text-sm text-muted-foreground">Envoyées depuis le<Input type="date" className="w-40 bg-background" value={depuis} onChange={(e) => setDepuis(e.target.value)} /></label>
      <span className="ml-auto text-xs text-muted-foreground">{rows.length} demande{rows.length > 1 ? "s" : ""}</span>
    </div>
    {rows.length === 0 ? <EmptyState icon={Mail} title="Aucune demande de prix" text="Aucune demande ne correspond à ces filtres." /> : <div className="overflow-x-auto rounded-lg border bg-background"><table className="w-full text-sm"><thead className="bg-secondary text-left text-xs text-muted-foreground"><tr>{COLS.map(([k, l]) => <th key={k} aria-sort={tri.cle === k ? (tri.asc ? "ascending" : "descending") : "none"} className={`px-3 py-2 font-medium ${k === "montant" ? "text-right" : ""}`}><button type="button" onClick={() => setTri((t) => ({ cle: k, asc: t.cle === k ? !t.asc : true }))} className="inline-flex items-center gap-1 whitespace-nowrap hover:text-foreground">{l}{tri.cle === k && (tri.asc ? <ArrowUp className="h-3 w-3" /> : <ArrowDown className="h-3 w-3" />)}</button></th>)}</tr></thead>
      <tbody>{rows.map((d) => <tr key={d.id} className="border-t"><td className="px-3 py-2.5 font-medium">{d.dossier}</td><td className="px-3">{d.lot}</td><td className="px-3">{d.st}</td><td className="px-3 tabular-nums">{fmtDate(d.envoi)}</td><td className="px-3 tabular-nums text-muted-foreground">{d.relance ? fmtDate(d.relance) : "—"}</td><td className="px-3"><Badge variant={STATUT_V[d.statut]}>{d.statut}</Badge></td><td className="px-3 text-right tabular-nums">{d.montant == null ? "—" : fmtEur(d.montant)}</td><td className="px-3">{d.retenue ? <Badge variant="ok"><Check className="mr-1 h-3 w-3" />Retenue</Badge> : <span className="text-muted-foreground">—</span>}</td></tr>)}</tbody></table></div>}
  </div>;
}
