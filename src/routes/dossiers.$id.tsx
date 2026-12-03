import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { ArrowLeft, CalendarDays, Sparkles, Trophy } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { AppShellAvatar } from "@/components/dossier/bits";
import { DocumentsTab } from "@/components/dossier/DocumentsTab";
import { PointsTab } from "@/components/dossier/PointsTab";
import { BordereauTab } from "@/components/dossier/BordereauTab";
import { SousTraitantsTab } from "@/components/dossier/SousTraitantsTab";
import { ExportTab } from "@/components/dossier/ExportTab";
import { CommandesTab } from "@/components/dossier/CommandesTab";
import type { Cible } from "@/components/dossier/CommandePanel";
import { chantierCalc } from "@/lib/pilotage";
import { ETAPES, USERS, type Etape } from "@/data/mock";
import { stats, useLines, useStore } from "@/lib/store";
import { fmtDate, fmtEur } from "@/lib/format";

const TABS = ["documents", "points", "bordereau", "sous-traitants", "export", "commandes"] as const;
type Tab = (typeof TABS)[number];

export const Route = createFileRoute("/dossiers/$id")({
  validateSearch: (s: Record<string, unknown>): { tab?: Tab; lot?: string; cmd?: string; fourn?: string } => ({
    ...(TABS.includes(s["tab"] as Tab) ? { tab: s["tab"] as Tab } : {}),
    ...(typeof s["lot"] === "string" ? { lot: s["lot"] } : {}),
    ...(typeof s["cmd"] === "string" ? { cmd: s["cmd"] } : {}),
    ...(s["fourn"] != null ? { fourn: String(s["fourn"]) } : {}),
  }),
  head: () => ({ meta: [{ title: "Dossier · Chiffrage Derey" }, { name: "description", content: "Fiche dossier : documents, points d'attention, bordereau et offres." }, { property: "og:title", content: "Dossier · Chiffrage Derey" }, { property: "og:description", content: "Fiche dossier : documents, points d'attention, bordereau et offres." }] }),
  component: DossierPage,
});

function DossierPage() {
  const { id } = Route.useParams();
  const { tab = "bordereau", lot, cmd, fourn } = Route.useSearch();
  const nav = useNavigate({ from: Route.fullPath });
  const d = useStore((s) => s.dossiers.find((x) => x.id === id));
  const patch = useStore((s) => s.patchDossier);
  const lines = useLines(id);
  const st = stats(lines);
  const ch = useStore((s) => s.chantiers.find((c) => c.dossierId === id));
  const commandes = useStore((s) => s.commandes);
  const fige = d?.sansMetre && ch ? chantierCalc(ch, commandes) : null;
  const cible: Cible | null = cmd ? { kind: "cmd", id: cmd } : fourn != null ? { kind: "fourniture", lot } : lot ? { kind: "lot", lot } : null;
  const setCible = (c: Cible | null) => nav({ search: { tab: "commandes", ...(c?.kind === "cmd" ? { cmd: c.id } : c?.kind === "lot" ? { lot: c.lot } : c?.kind === "fourniture" ? { fourn: "1", ...(c.lot ? { lot: c.lot } : {}) } : {}) } });

  useEffect(() => {
    if (!d?.analysing) return;
    const t = setTimeout(() => { patch(id, { analysing: false, etape: "Analyse", points: 4, sansRef: 1 }); toast.success("Dossier lu : 4 points d'attention trouvés"); }, 2400);
    return () => clearTimeout(t);
  }, [d?.analysing, id, patch]);

  if (!d) { throw notFound(); }
  const resp = USERS.find((u) => u.id === d.resp);

  return (
    <div className="flex min-h-screen flex-col">
      <div className="border-b bg-background px-8 pb-0 pt-5">
        <Link to="/dossiers" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Dossiers</Link>
        <div className="mt-2 flex flex-wrap items-start justify-between gap-6">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight">{d.nom}</h1>
            <div className="mt-1.5 flex flex-wrap items-center gap-4 text-sm text-muted-foreground">
              <span>{d.architecte}</span>
              <span className="flex items-center gap-1"><CalendarDays className="h-4 w-4" />Remise le {fmtDate(d.remise)}</span>
              <span className="flex items-center gap-1.5"><AppShellAvatar i={d.resp} />{resp?.nom}</span>
              {d.statut === "gagne" ? <Badge variant="ok" className="h-7 px-2.5 text-sm"><Trophy className="mr-1 h-3.5 w-3.5" />Gagné · en chantier</Badge> : <Select value={d.etape} onValueChange={(v) => { patch(id, { etape: v as Etape }); toast.success(`Étape : ${v}`); }}>
                <SelectTrigger className="h-8 w-40"><SelectValue /></SelectTrigger>
                <SelectContent>{ETAPES.map((e) => <SelectItem key={e} value={e}>{e}</SelectItem>)}</SelectContent>
              </Select>}
            </div>
          </div>
          <div className="flex gap-3">
            {fige ? <>
              <Kpi label="Prix de vente figé" value={fmtEur(fige.vente)} />
              <Kpi label="Marge prévue" value={`${fmtEur(fige.margePrevue)} · ${fige.margePrevuePct.toFixed(1).replace(".", ",")} %`} />
            </> : <>
              <Kpi label="Total HTVA" value={fmtEur(st.total)} />
              <Kpi label="Marge moyenne" value={`${st.marge.toFixed(1).replace(".", ",")} %`} />
              <Kpi label="Lignes validées" value={`${st.valides} / ${st.n}`} />
            </>}
          </div>
        </div>
        <Tabs value={tab} onValueChange={(v) => nav({ search: { tab: v as Tab } })} className="mt-4">
          <TabsList className="h-auto gap-1 rounded-none bg-transparent p-0">
            {[["documents", "Documents"], ["points", "Points d'attention"], ["bordereau", "Bordereau"], ["sous-traitants", "Sous-traitants"], ["export", "Export"], ["commandes", "Commandes"]].map(([v, l]) => (
              <TabsTrigger key={v} value={v!} className="rounded-none border-b-2 border-transparent px-3 pb-2.5 pt-1 data-[state=active]:border-primary data-[state=active]:bg-transparent data-[state=active]:shadow-none">{l}</TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      </div>
      <div className="flex-1 px-8 py-6">
        {d.analysing ? <Analysing /> : (
          <Tabs value={tab}>
            <TabsContent value="documents" className="mt-0"><DocumentsTab /></TabsContent>
            <TabsContent value="points" className="mt-0"><PointsTab dossier={d} /></TabsContent>
            <TabsContent value="bordereau" className="mt-0"><BordereauTab dossierId={id} nom={d.nom} /></TabsContent>
            <TabsContent value="sous-traitants" className="mt-0"><SousTraitantsTab dossierId={id} nom={d.nom} /></TabsContent>
            <TabsContent value="export" className="mt-0"><ExportTab nom={d.nom} /></TabsContent>
            <TabsContent value="commandes" className="mt-0"><CommandesTab dossier={d} cible={tab === "commandes" ? cible : null} setCible={setCible} /></TabsContent>
          </Tabs>
        )}
      </div>
    </div>
  );
}

function Kpi({ label, value }: { label: string; value: string }) {
  return <div className="min-w-36 rounded-lg border bg-surface px-4 py-2.5"><div className="text-xs text-muted-foreground">{label}</div><div className="mt-0.5 text-lg font-semibold tabular-nums">{value}</div></div>;
}

function Analysing() {
  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 text-sm font-medium text-primary"><Sparkles className="h-4 w-4 animate-pulse" />L'IA lit le dossier…</div>
      {[0, 1, 2, 3].map((i) => <div key={i} className="flex items-center gap-4 rounded-lg border bg-background p-4"><Skeleton className="h-10 w-10" /><div className="flex-1 space-y-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="h-3 w-1/2" /></div></div>)}
    </div>
  );
}
