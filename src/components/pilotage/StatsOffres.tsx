import { useState } from "react";
import { AppShellAvatar } from "@/components/dossier/bits";
import { Section, TD, TDR, TH, THR, pct } from "@/components/pilotage/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEVISEURS, MONTANTS_DOSSIERS, RECAP_OFFRES, USERS, type IssueOffre } from "@/data/mock";
import { enCours, fmtMillions } from "@/lib/dossiers";
import { architectesPrincipaux, parProbabilite, statsOffres, statsOffresPar, type StatsOffres as Stats } from "@/lib/pilotage";
import { useStore } from "@/lib/store";

const ISSUES: [IssueOffre, string][] = [["Acceptée", "Acceptées"], ["Refusée", "Refusées"], ["Non suivie", "Non suivies"]];
const ANNEES = Array.from(new Set(RECAP_OFFRES.map((r) => r.annee))).sort((a, b) => b - a);

const Entetes = ({ premier }: { premier: string }) => <thead className="border-b bg-secondary/40"><tr><th className={TH}>{premier}</th>{ISSUES.map(([, l]) => <th key={l} className={THR}>{l}</th>)}<th className={THR}>Total</th><th className={THR}>Taux d'acceptation</th></tr></thead>;
const Compte = ({ nb, montant }: { nb: number; montant: number }) => <td className={TDR}>{nb}<span className="block text-xs text-muted-foreground">{fmtMillions(montant)}</span></td>;
const Cellules = ({ s }: { s: Stats }) => <>{ISSUES.map(([k]) => <Compte key={k} {...s[k]} />)}<Compte {...s.total} /><td className={`${TDR} font-medium`}>{pct(s.total.nb ? (s["Acceptée"].nb / s.total.nb) * 100 : 0, 0)}</td></>;

export function StatsOffres() {
  const [annee, setAnnee] = useState("toutes");
  const dossiers = useStore((s) => s.dossiers).filter(enCours);
  const rows = annee === "toutes" ? RECAP_OFFRES : RECAP_OFFRES.filter((r) => String(r.annee) === annee);
  const probas = parProbabilite(dossiers, MONTANTS_DOSSIERS);
  const maxProba = Math.max(...probas.map((p) => p.nb), 1);
  return (
    <div className="space-y-5">
      <Section title="Offres par année" right={<span className="text-xs text-muted-foreground">Nombre et montant HTVA · comme le récapitulatif des projets</span>}>
        <div className="overflow-x-auto"><table className="w-full text-sm"><Entetes premier="Année" />
          <tbody>{statsOffresPar(RECAP_OFFRES, "annee").sort((a, b) => b.cle - a.cle).map((r) => <tr key={r.cle} className="border-b last:border-0"><td className={`${TD} font-medium tabular-nums`}>{r.cle}</td><Cellules s={r} /></tr>)}
            <tr className="border-t bg-secondary/40 font-medium"><td className={TD}>Total</td><Cellules s={statsOffres(RECAP_OFFRES)} /></tr></tbody></table></div>
      </Section>
      <div className="flex items-center justify-end gap-2 text-sm"><span id="stats-annee" className="text-muted-foreground">Détail pour</span><Select value={annee} onValueChange={setAnnee}><SelectTrigger aria-labelledby="stats-annee" className="w-48 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="toutes">Toutes les années</SelectItem>{ANNEES.map((a) => <SelectItem key={a} value={String(a)}>{a}</SelectItem>)}</SelectContent></Select></div>
      <div className="grid gap-5 2xl:grid-cols-2">
        <Section title="Par deviseur">
          <div className="overflow-x-auto"><table className="w-full text-sm"><Entetes premier="Deviseur" />
            <tbody>{DEVISEURS.map((id) => <tr key={id} className="border-b last:border-0"><td className={TD}><div className="flex items-center gap-2"><AppShellAvatar i={id} />{USERS.find((u) => u.id === id)?.nom}</div></td><Cellules s={statsOffres(rows.filter((r) => r.deviseur === id))} /></tr>)}</tbody></table></div>
        </Section>
        <Section title="Architectes avec qui Derey travaille le plus">
          <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b bg-secondary/40"><tr><th className={TH}>Architecte</th><th className={THR}>Offres</th><th className={THR}>Acceptées</th><th className={THR}>Taux d'acceptation</th></tr></thead>
            <tbody>{architectesPrincipaux(rows).map((r) => <tr key={r.cle} className="border-b last:border-0"><td className={TD}>{r.cle}</td><Compte {...r.total} /><Compte {...r["Acceptée"]} /><td className={`${TDR} font-medium`}>{pct(r.total.nb ? (r["Acceptée"].nb / r.total.nb) * 100 : 0, 0)}</td></tr>)}</tbody></table></div>
        </Section>
      </div>
      <Section title="Répartition par probabilité" right={<span className="text-xs text-muted-foreground">Offres en cours · 1 = faible, 3 = forte</span>}>
        <div className="grid gap-3 p-4 sm:grid-cols-3">{probas.map((p) => <div key={p.proba} className="rounded-lg border p-3" data-testid={`proba-${p.proba}`}>
          <div className="flex items-baseline justify-between"><span className="text-sm font-medium">Probabilité {p.proba}</span><span className="text-xs text-muted-foreground">{fmtMillions(p.montant)}</span></div>
          <div className="mt-1 text-2xl font-semibold tabular-nums">{p.nb} <span className="text-sm font-normal text-muted-foreground">offre(s)</span></div>
          <div className="mt-2 h-1.5 rounded-full bg-secondary"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${(p.nb / maxProba) * 100}%` }} /></div>
        </div>)}</div>
      </Section>
    </div>
  );
}
