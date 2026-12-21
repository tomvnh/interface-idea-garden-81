import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, ExternalLink, Lock } from "lucide-react";
import { VersionTag } from "@/components/AppShell";
import { AvancementsTab } from "@/components/chantier/AvancementsTab";
import { BudgetTab } from "@/components/chantier/BudgetTab";
import { CommandesTab } from "@/components/dossier/CommandesTab";
import type { Cible } from "@/components/dossier/CommandePanel";
import { AppShellAvatar } from "@/components/dossier/bits";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ETATS_AVANCEMENT, USERS } from "@/data/mock";
import { etatsDuChantier, pctFacture } from "@/lib/avancements";
import { delaiCalc } from "@/lib/pilotage";
import { pct } from "@/components/pilotage/ui";
import { fmtDate } from "@/lib/format";
import { useStore } from "@/lib/store";

const TABS = ["commandes", "avancements", "budget"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/chantiers/$id")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab; lot?: string; cmd?: string; fourn?: string } => ({
    ...(TABS.includes(s["tab"] as Tab) ? { tab: s["tab"] as Tab } : {}),
    ...(typeof s["lot"] === "string" ? { lot: s["lot"] } : {}),
    ...(typeof s["cmd"] === "string" ? { cmd: s["cmd"] } : {}),
    ...(s["fourn"] != null ? { fourn: String(s["fourn"]) } : {}),
  }),
  head: () => ({ meta: [{ title: "Fiche chantier · Chiffrage Derey" }, { name: "description", content: "Commandes, états d'avancement et budget du chantier." }, { property: "og:title", content: "Fiche chantier · Chiffrage Derey" }, { property: "og:description", content: "Commandes, états d'avancement et budget du chantier." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ChantierPage,
});

function ChantierPage() {
  const { id } = Route.useParams();
  const { tab = "commandes", lot, cmd, fourn } = Route.useSearch();
  const nav = useNavigate({ from: Route.fullPath });
  const ch = useStore((s) => s.chantiers.find((c) => c.id === id));
  const statutMois = useStore((s) => s.statutsMois[id]) ?? "Néant ce mois";
  const hasDossier = useStore((s) => s.dossiers.some((d) => d.id === ch?.dossierId));
  const cible: Cible | null = cmd ? { kind: "cmd", id: cmd } : fourn != null ? { kind: "fourniture", lot } : lot ? { kind: "lot", lot } : null;
  const setCible = (c: Cible | null) => nav({ search: { tab: "commandes", ...(c?.kind === "cmd" ? { cmd: c.id } : c?.kind === "lot" ? { lot: c.lot } : c?.kind === "fourniture" ? { fourn: "1", ...(c.lot ? { lot: c.lot } : {}) } : {}) } });
  if (!ch) throw notFound();
  const gest = USERS.find((u) => u.id === ch.gestionnaire);
  const delai = delaiCalc(ch);
  const facture = pctFacture(ch, etatsDuChantier(ch, ETATS_AVANCEMENT, statutMois));
  return <div className="min-h-screen"><div className="border-b bg-background px-8 pb-0 pt-5"><div className="flex items-center justify-between gap-3"><Link to="/chantiers" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Chantiers</Link>{ch.dossierId && hasDossier && <Button variant="outline" size="sm" asChild><Link to="/dossiers/$id" params={{ id: ch.dossierId }} search={{ tab: "documents" }}><ExternalLink className="h-3.5 w-3.5" />Voir le dossier d'offre</Link></Button>}</div>
    <div className="mt-3 flex flex-wrap items-start justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-tight">{ch.nom}</h1><div className="mt-1.5 flex flex-wrap items-center gap-4 text-sm text-muted-foreground"><span className="font-mono text-xs">{ch.numero}</span><span>{ch.architecte}</span><span>Démarrage le {fmtDate(ch.demarrage)}</span><span className="flex items-center gap-1.5"><AppShellAvatar i={ch.gestionnaire} />{gest?.nom} · {gest?.role}</span></div><dl className="mt-3 flex flex-wrap gap-x-8 gap-y-2 text-sm"><div><dt className="text-xs text-muted-foreground">Date de fin</dt><dd className="font-medium tabular-nums">{fmtDate(ch.fin)}</dd></div><div><dt className="text-xs text-muted-foreground">Délai écoulé</dt><dd className="font-medium tabular-nums">{pct(delai.pct, 0)} <span className="text-xs font-normal text-muted-foreground">· {delai.ecoules} j / {delai.total} j</span></dd></div><div><dt className="text-xs text-muted-foreground">Facturé</dt><dd className="font-medium tabular-nums">{pct(facture, 0)}</dd></div></dl></div><Badge variant="secondary" className="h-8"><Lock className="mr-1 h-3.5 w-3.5" />Prix figés le {fmtDate(ch.figeLe)}</Badge></div>
    <Tabs value={tab} onValueChange={(v) => nav({ search: { tab: v as Tab } })} className="mt-4"><TabsList className="h-auto gap-1 rounded-none bg-transparent p-0">{([["commandes", "Commandes"], ["avancements", "États d'avancement"], ["budget", "Budget"]] as const).map(([v, l]) => <TabsTrigger key={v} value={v} className="rounded-none border-b-2 border-transparent px-3 pb-2.5 pt-1 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none">{l}<VersionTag version="V3" /></TabsTrigger>)}</TabsList></Tabs></div>
    <div className="px-8 py-6"><Tabs value={tab}><TabsContent value="commandes" className="mt-0"><CommandesTab chantier={ch} cible={tab === "commandes" ? cible : null} setCible={setCible} /></TabsContent><TabsContent value="avancements" className="mt-0"><AvancementsTab key={ch.id} chantier={ch} /></TabsContent><TabsContent value="budget" className="mt-0"><BudgetTab chantier={ch} /></TabsContent></Tabs></div>
  </div>;
}
