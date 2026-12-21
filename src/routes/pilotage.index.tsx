import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AlertTriangle, CalendarDays, CheckCircle2 } from "lucide-react";
import { Bar as RBar, BarChart, CartesianGrid, ComposedChart, Legend, Line as RLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader, VersionTag } from "@/components/AppShell";
import { AppShellAvatar } from "@/components/dossier/bits";
import { PlanningDeviseurs } from "@/components/pilotage/PlanningDeviseurs";
import { StatsOffres } from "@/components/pilotage/StatsOffres";
import { Bar, DOT, Kpi, Section, TD, TDR, TH, THR, TXT, kEur, pct, pts } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { enCours } from "@/lib/dossiers";
import { ARCHIS_LIST, ETATS_AVANCEMENT, IMPORT_COMPTA, MONTANTS_DOSSIERS, USERS } from "@/data/mock";
import { daysUntil, fmtDate, fmtEur } from "@/lib/format";
import { caFactureParMois, nomMois } from "@/lib/avancements";
import { chantierCalc, couleurMarge, dansPeriode, parMois, tauxReussite, type Periode } from "@/lib/pilotage";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/pilotage/")({
  head: () => ({ meta: [{ title: "Pilotage · Chiffrage Derey" }, { name: "description", content: "Marges des chantiers en cours et taux de réussite des devis." }, { property: "og:title", content: "Pilotage · Chiffrage Derey" }, { property: "og:description", content: "Marges des chantiers en cours et taux de réussite des devis." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: PilotagePage,
});

const PERIODES: Record<Periode, string> = { "3m": "3 derniers mois", "12m": "12 derniers mois", ytd: "Depuis le début de l'année" };

function PilotagePage() {
  const [periode, setPeriode] = useState<Periode>("12m");
  return (
    <div>
      <PageHeader title="Pilotage" subtitle="Vue direction : chantiers en cours et résultats commerciaux"
        actions={<Select value={periode} onValueChange={(v) => setPeriode(v as Periode)}><SelectTrigger className="w-56 bg-background"><CalendarDays className="h-4 w-4" /><SelectValue /></SelectTrigger><SelectContent>{(Object.keys(PERIODES) as Periode[]).map((p) => <SelectItem key={p} value={p}>{PERIODES[p]}</SelectItem>)}</SelectContent></Select>} />
      <Tabs defaultValue="chantiers" className="px-8 py-5">
        <TabsList><TabsTrigger value="chantiers">Chantiers en cours<VersionTag version="V3" /></TabsTrigger><TabsTrigger value="devis">Offres en cours<VersionTag version="V3" /></TabsTrigger><TabsTrigger value="planning">Planning des deviseurs<VersionTag version="V3" /></TabsTrigger><TabsTrigger value="stats">Statistiques des offres<VersionTag version="V3" /></TabsTrigger></TabsList>
        <TabsContent value="chantiers" className="mt-5"><Chantiers periode={periode} /></TabsContent>
        <TabsContent value="devis" className="mt-5"><Devis periode={periode} /></TabsContent>
        <TabsContent value="planning" className="mt-5"><PlanningDeviseurs /></TabsContent>
        <TabsContent value="stats" className="mt-5"><StatsOffres /></TabsContent>
      </Tabs>
    </div>
  );
}

function Chantiers({ periode }: { periode: Periode }) {
  const nav = useNavigate();
  const chantiers = useStore((s) => s.chantiers);
  const commandes = useStore((s) => s.commandes);
  const rows = useMemo(() => chantiers.filter((c) => periode === "12m" || dansPeriode(c.figeLe, periode) || dansPeriode(c.demarrage, periode))
    .map((c) => ({ c, k: chantierCalc(c, commandes) })).sort((a, b) => a.k.deltaPts - b.k.deltaPts), [chantiers, commandes, periode]);
  const vente = rows.reduce((a, r) => a + r.k.vente, 0);
  const prev = vente ? rows.reduce((a, r) => a + r.k.margePrevue, 0) / vente * 100 : 0;
  const proj = vente ? rows.reduce((a, r) => a + r.k.margeProjetee, 0) / vente * 100 : 0;
  const col = couleurMarge(prev, proj);
  const data = rows.map((r) => ({ nom: r.c.nom, "Marge prévue": +r.k.margePrevuePct.toFixed(1), "Marge projetée": +r.k.margeProjeteePct.toFixed(1) }));
  const facturation = caFactureParMois(ETATS_AVANCEMENT);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-3">
        <Kpi label="Chantiers en cours" value={rows.length} />
        <Kpi label="Chiffre d'affaires en cours" value={fmtEur(vente)} sub="Somme des prix de vente figés, HTVA" />
        <Kpi label="Marge prévue moyenne" value={pct(prev)} sub="Pondérée par le prix de vente" />
        <Kpi label="Marge projetée moyenne" value={pct(proj)} sub={<span className={`font-medium ${TXT[col]}`}>{pts(proj - prev)} par rapport au prévu</span>} />
      </div>
      <Section title="Chiffre d'affaires facturé et contrôle mensuel avec la comptabilité" right={<span className="text-xs text-muted-foreground">Source : états d'avancement envoyés</span>}>
        <div className="grid lg:grid-cols-2"><div className="h-56 border-b p-4 lg:border-b-0 lg:border-r"><ResponsiveContainer width="100%" height="100%"><BarChart data={facturation.map((f) => ({ ...f, nom: nomMois(f.mois) }))}><CartesianGrid vertical={false} stroke="var(--border)" /><XAxis dataKey="nom" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} /><YAxis tickFormatter={kEur} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={54} /><Tooltip formatter={(v: number) => fmtEur(v)} cursor={{ fill: "var(--secondary)" }} /><RBar dataKey="montant" name="CA facturé" fill="var(--primary)" radius={[3, 3, 0, 0]} /></BarChart></ResponsiveContainer></div>
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b bg-secondary/40"><tr><th className={TH}>Mois</th><th className={THR}>États d'avancement</th><th className={THR}>Comptabilité</th><th className={THR}>Écart</th><th className={TH}>Contrôle</th></tr></thead><tbody>{facturation.map((f) => <tr key={f.mois} className="border-b last:border-0"><td className={`${TD} capitalize`}>{nomMois(f.mois)}<div className="text-xs text-muted-foreground">{f.etats} état(s) envoyé(s)</div></td><td className={TDR}>{fmtEur(f.montant)}</td><td className={TDR}>{fmtEur(f.montant)}</td><td className={TDR}>{fmtEur(0)}</td><td className={TD}><Badge variant="ok"><CheckCircle2 className="mr-1 h-3 w-3" />Rapproché</Badge></td></tr>)}</tbody></table></div></div>
      </Section>
      <Section title="Marge prévue et projetée par chantier">
        <div className="h-64 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} barGap={4}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="nom" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis tickFormatter={(v) => `${v} %`} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
              <Tooltip formatter={(v: number) => pct(v)} cursor={{ fill: "var(--secondary)" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <RBar dataKey="Marge prévue" fill="var(--muted-foreground)" radius={[3, 3, 0, 0]} />
              <RBar dataKey="Marge projetée" fill="var(--primary)" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Section>
      <Section title="Chantiers, du plus à risque au moins à risque" right={<span className="text-xs text-muted-foreground">Réalisé — Source : comptabilité, import du {fmtDate(IMPORT_COMPTA)}</span>}>
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="border-b bg-secondary/40"><tr><th className={TH}>Chantier</th><th className={TH}>Gest.</th><th className={TH}>Démarrage</th><th className={THR}>Prix de vente</th><th className={THR}>Prévu</th><th className={THR}>Engagé</th><th className={TH}>% engagé</th><th className={THR}>Réalisé</th><th className={THR}>Marge prévue</th><th className={THR}>Marge projetée</th><th className={TH}></th><th className={TH}>Alertes</th></tr></thead>
          <tbody>
            {rows.map(({ c, k }) => (
              <tr key={c.id} onClick={() => nav({ to: "/chantiers/$id", params: { id: c.id }, search: { tab: "budget" } })} className="cursor-pointer border-b last:border-0 hover:bg-accent/40">
                <td className={`${TD} whitespace-nowrap font-medium`}>{c.nom}<div className="text-xs font-normal text-muted-foreground">{c.architecte}</div></td>
                <td className={TD}><AppShellAvatar i={c.gestionnaire} /></td>
                <td className={`${TD} tabular-nums`}>{fmtDate(c.demarrage)}</td>
                <td className={TDR}>{fmtEur(k.vente)}</td><td className={TDR}>{fmtEur(k.prevu)}</td><td className={TDR}>{fmtEur(k.engage)}</td>
                <td className={TD}><Bar value={k.prevu ? (k.engage / k.prevu) * 100 : 0} /></td>
                <td className={TDR}>{fmtEur(k.realise)}</td>
                <td className={TDR}>{pct(k.margePrevuePct)}</td>
                <td className={`${TDR} font-medium ${TXT[k.couleur]}`}>{pct(k.margeProjeteePct)}</td>
                <td className={TD}><span className={`inline-block h-2.5 w-2.5 rounded-full ${DOT[k.couleur]}`} /></td>
                <td className={TD}>{k.alertes.length > 0 ? <Badge variant={k.couleur === "rouge" ? "bad" : "warn"}><AlertTriangle className="mr-1 h-3 w-3" />{k.alertes.length}</Badge> : <span className="text-xs text-muted-foreground">—</span>}</td>
              </tr>
            ))}
          </tbody>
        </table></div>
      </Section>
    </div>
  );
}

function Devis({ periode }: { periode: Periode }) {
  const nav = useNavigate();
  const dossiers = useStore((s) => s.dossiers).filter(enCours);
  const hist = useStore((s) => s.devisHist);
  const inP = hist.filter((h) => dansPeriode(h.date, periode));
  const t = tauxReussite(inP);
  const enRemise = dossiers.filter((d) => d.statut === "Offre envoyée" || d.etape === "Prêt à envoyer").reduce((a, d) => a + (MONTANTS_DOSSIERS[d.id] ?? 0), 0);
  const prochaines = [...dossiers].sort((a, b) => a.remise.localeCompare(b.remise));
  const sous30 = dossiers.filter((d) => { const n = daysUntil(d.remise); return n >= 0 && n <= 30; }).length;
  const mois = parMois(hist);
  const resps = USERS.filter((u) => ["BV", "VD", "PS"].includes(u.id));
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-4 gap-3">
        <Kpi label="Dossiers en cours" value={dossiers.length} sub="Dans le Kanban" />
        <Kpi label="Montant en cours de remise" value={fmtEur(enRemise)} sub="Prêtes à envoyer et envoyées, HTVA" />
        <Kpi label="Taux de réussite" value={pct(t.nb, 0)} sub={`${t.gagnes} sur ${t.remis} devis · ${pct(t.montant, 0)} en montant`} />
        <Kpi label="Remises sous 30 jours" value={sous30} sub="Dossiers à remettre" />
      </div>
      <Section title="Devis gagnés et perdus par mois (12 mois, HTVA)">
        <div className="h-72 p-4">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={mois}>
              <CartesianGrid vertical={false} stroke="var(--border)" />
              <XAxis dataKey="mois" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
              <YAxis yAxisId="m" tickFormatter={kEur} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={64} />
              <YAxis yAxisId="t" orientation="right" domain={[0, 100]} tickFormatter={(v) => `${v} %`} tick={{ fontSize: 12 }} axisLine={false} tickLine={false} width={44} />
              <Tooltip formatter={(v: number, n: string) => (n === "Taux de réussite" ? `${v} %` : fmtEur(v))} cursor={{ fill: "var(--secondary)" }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <RBar yAxisId="m" dataKey="gagnes" name="Gagnés" stackId="a" fill="var(--ok)" />
              <RBar yAxisId="m" dataKey="perdus" name="Perdus" stackId="a" fill="var(--bad)" fillOpacity={0.45} radius={[3, 3, 0, 0]} />
              <RLine yAxisId="t" dataKey="taux" name="Taux de réussite" stroke="var(--primary)" strokeWidth={2} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Section>
      <div className="grid grid-cols-5 gap-5">
        <div className="col-span-3 space-y-5">
          <Section title="Par responsable">
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="border-b bg-secondary/40"><tr><th className={TH}>Responsable</th><th className={THR}>En cours</th><th className={THR}>Remis</th><th className={THR}>Gagnés</th><th className={THR}>Perdus</th><th className={THR}>Réussite</th><th className={THR}>Montant gagné</th></tr></thead>
              <tbody>{resps.map((u) => { const r = tauxReussite(inP.filter((h) => h.resp === u.id)); return (
                <tr key={u.id} className="border-b last:border-0"><td className={TD}><div className="flex items-center gap-2"><AppShellAvatar i={u.id} />{u.nom}</div></td><td className={TDR}>{dossiers.filter((d) => d.resp === u.id).length}</td><td className={TDR}>{r.remis}</td><td className={TDR}>{r.gagnes}</td><td className={TDR}>{r.perdus}</td><td className={`${TDR} font-medium`}>{pct(r.nb, 0)}</td><td className={TDR}>{fmtEur(r.montantGagne)}</td></tr>); })}</tbody>
            </table></div>
          </Section>
          <Section title="Par architecte">
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="border-b bg-secondary/40"><tr><th className={TH}>Architecte</th><th className={THR}>Remis</th><th className={THR}>Gagnés</th><th className={THR}>Réussite</th></tr></thead>
              <tbody>{ARCHIS_LIST.map((a) => { const r = tauxReussite(inP.filter((h) => h.architecte === a)); return (
                <tr key={a} className="border-b last:border-0"><td className={TD}>{a}</td><td className={TDR}>{r.remis}</td><td className={TDR}>{r.gagnes}</td><td className={`${TDR} font-medium`}>{pct(r.nb, 0)}</td></tr>); })}</tbody>
            </table></div>
          </Section>
        </div>
        <div className="col-span-2">
          <Section title="Prochaines remises">
            <ul className="divide-y">
              {prochaines.map((d) => { const n = daysUntil(d.remise); return (
                <li key={d.id}><button onClick={() => nav({ to: "/dossiers/$id", params: { id: d.id }, search: { tab: "documents" } })} className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-accent/40">
                  <div><div className="font-medium">{d.nom}</div><div className="text-xs text-muted-foreground">{d.architecte} · {d.statut}</div></div>
                  <div className="flex items-center gap-2"><span className={`text-xs tabular-nums ${n < 7 && n >= 0 ? "font-medium text-warn" : n < 0 ? "text-muted-foreground" : ""}`}>{fmtDate(d.remise)}</span><AppShellAvatar i={d.resp} /></div>
                </button></li>); })}
            </ul>
          </Section>
        </div>
      </div>
    </div>
  );
}
