import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { ArrowLeft, CalendarDays, Info, Sparkles, Trophy } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { VersionTag } from "@/components/AppShell";
import { AppShellAvatar, Proba } from "@/components/dossier/bits";
import { RefusDialog } from "@/components/dossier/RefusDialog";
import { DocumentsTab } from "@/components/dossier/DocumentsTab";
import { ConversionTab } from "@/components/dossier/ConversionTab";
import { PointsTab } from "@/components/dossier/PointsTab";
import { BordereauTab } from "@/components/dossier/BordereauTab";
import { SousTraitantsTab } from "@/components/dossier/SousTraitantsTab";
import { ExportTab } from "@/components/dossier/ExportTab";
import { ETAPES, STATUTS, USERS, type Etape, type Statut } from "@/data/mock";
import { stats, useLines, useStore } from "@/lib/store";
import { fmtDate, fmtEur } from "@/lib/format";

const TABS = ["documents", "conversion", "points", "sous-traitants", "bordereau", "export"] as const;
type Tab = (typeof TABS)[number];
const TAB_VERSION: Record<Tab, "V1" | "V2"> = { documents: "V1", conversion: "V1", points: "V1", bordereau: "V2", "sous-traitants": "V1", export: "V2" };

export const Route = createFileRoute("/dossiers/$id")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab } => ({ ...(TABS.includes(s["tab"] as Tab) ? { tab: s["tab"] as Tab } : {}) }),
  head: () => ({ meta: [{ title: "Dossier · Chiffrage Derey" }, { name: "description", content: "Fiche d'offre : documents, conversion, points d'attention, bordereau et sous-traitants." }, { property: "og:title", content: "Dossier · Chiffrage Derey" }, { property: "og:description", content: "Fiche d'offre : documents, conversion, points d'attention, bordereau et sous-traitants." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: DossierPage,
});

function DossierPage() {
  const { id } = Route.useParams(); const { tab = "documents" } = Route.useSearch();
  const nav = useNavigate({ from: Route.fullPath });
  const d = useStore((s) => s.dossiers.find((x) => x.id === id)); const patch = useStore((s) => s.patchDossier);
  const won = useStore((s) => s.markWon); const [refus, setRefus] = useState(false);
  const conversion = useStore((s) => s.conversions[id]); const lines = useLines(id); const st = stats(lines);
  useEffect(() => { if (!d?.analysing) return; const t = setTimeout(() => { patch(id, { analysing: false, etape: "Points d'attention", points: 4 }); toast.success("Dossier lu : 4 points d'attention trouvés"); }, 2400); return () => clearTimeout(t); }, [d?.analysing, id, patch]);
  if (!d) throw notFound();
  const resp = USERS.find((u) => u.id === d.resp);
  const setStatut = (v: Statut) => {
    if (v === "Offre refusée") { setRefus(true); return; }
    if (v === "Chantier en cours") { if (won(id)) toast.success("Chantier créé, prix figés", { description: d.nom }); return; }
    patch(id, { statut: v }); toast.success(`Statut : ${v}`);
  };
  const labels: [Tab, string][] = [["documents", "Documents"], ["conversion", "Conversion"], ["points", "Points d'attention"], ["sous-traitants", "Sous-traitants"], ["bordereau", "Bordereau"], ["export", "Export"]];
  return <div className="flex min-h-screen flex-col"><div className="border-b bg-background px-8 pb-0 pt-5"><Link to="/dossiers" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Dossiers</Link><div className="mt-2 flex flex-wrap items-start justify-between gap-6"><div><h1 className="text-2xl font-semibold tracking-tight">{d.nom}</h1><div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground"><span className="rounded border bg-surface px-1.5 py-0.5 font-mono text-xs text-foreground">Offre {d.numero}</span><span>{d.architecte}</span><span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />Date promise : {fmtDate(d.remise)}</span><span className="flex items-center gap-1.5"><AppShellAvatar i={d.resp} />{resp?.nom}</span><span className="flex items-center gap-1.5">Probabilité<Proba value={d.proba} onChange={(v) => patch(id, { proba: v })} /></span></div>
        <div className="mt-2.5 flex flex-wrap items-center gap-4 text-sm"><label className="flex items-center gap-2 text-muted-foreground">Statut{d.statut === "Chantier en cours" ? <Badge variant="ok" className="h-7 px-2.5 text-sm"><Trophy className="mr-1 h-3.5 w-3.5" />Chantier en cours</Badge> : <Select value={d.statut} onValueChange={(v) => setStatut(v as Statut)}><SelectTrigger aria-label="Statut" className="h-8 w-52 text-foreground"><SelectValue /></SelectTrigger><SelectContent>{STATUTS.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent></Select>}</label>{d.statut === "Offre à faire" && <div className="flex items-center gap-2 text-muted-foreground"><span>Avancement de l'offre</span><Tooltip><TooltipTrigger asChild><button type="button" aria-label="À quoi sert l'avancement de l'offre ?" className="rounded-full hover:text-foreground"><Info className="h-3.5 w-3.5" /></button></TooltipTrigger><TooltipContent className="max-w-xs">Le statut suit le récapitulatif des projets ; l'avancement montre où en est le travail sur l'offre</TooltipContent></Tooltip><Select value={d.etape} onValueChange={(v) => { patch(id, { etape: v as Etape }); toast.success(`Avancement de l'offre : ${v}`); }}><SelectTrigger aria-label="Avancement de l'offre" className="h-8 w-44 text-foreground"><SelectValue /></SelectTrigger><SelectContent>{ETAPES.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent></Select></div>}</div></div><div className="flex gap-3"><Kpi label="Total HTVA" value={fmtEur(st.total)} /><Kpi label="Marge moyenne" value={`${st.marge.toFixed(1).replace(".", ",")} %`} /><Kpi label="Lignes validées" value={`${st.valides} / ${st.n}`} /></div></div>
    <Tabs value={tab} onValueChange={(v) => nav({ search: { tab: v as Tab } })} className="mt-4"><TabsList className="h-auto gap-1 rounded-none bg-transparent p-0">{labels.map(([v, l]) => <TabsTrigger key={v} value={v} disabled={v === "bordereau" && !conversion} className="rounded-none border-b-2 border-transparent px-3 pb-2.5 pt-1 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none"><span className="flex items-center gap-2">{l}<VersionTag version={TAB_VERSION[v]} /></span></TabsTrigger>)}</TabsList></Tabs></div>
    <div className="flex-1 px-8 py-6">{d.analysing ? <Analysing /> : <Tabs value={tab}><TabsContent value="documents" className="mt-0"><DocumentsTab dossier={d} /></TabsContent><TabsContent value="conversion" className="mt-0"><ConversionTab dossierId={id} nom={d.nom} onValide={() => { void nav({ search: { tab: "bordereau" } }); }} /></TabsContent><TabsContent value="points" className="mt-0"><PointsTab dossier={d} /></TabsContent><TabsContent value="bordereau" className="mt-0"><BordereauTab dossierId={id} nom={d.nom} /></TabsContent><TabsContent value="sous-traitants" className="mt-0"><SousTraitantsTab dossierId={id} nom={d.nom} resp={d.resp} /></TabsContent><TabsContent value="export" className="mt-0"><ExportTab nom={d.nom} /></TabsContent></Tabs>}</div>
    <RefusDialog dossier={refus ? d : null} onClose={() => setRefus(false)} />
  </div>;
}
function Kpi({ label, value }: { label: string; value: string }) { return <div className="min-w-36 rounded-lg border bg-surface px-4 py-2.5"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-0.5 text-lg font-semibold tabular-nums">{value}</div></div>; }
function Analysing() { return <div className="space-y-4"><div className="flex items-center gap-2 text-sm font-medium text-primary"><Sparkles className="h-4 w-4 animate-pulse" />L'IA lit le dossier…</div>{[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-4 rounded-lg border bg-background p-4"><Skeleton className="h-10 w-10" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></div></div>)}</div>; }
