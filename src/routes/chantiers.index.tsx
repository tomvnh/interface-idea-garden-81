import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2 } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { AppShellAvatar } from "@/components/dossier/bits";
import { Bar, Delai, ETAT_VARIANT, Kpi, TD, TDR, TH, THR, pct } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { fmtDate, fmtEur } from "@/lib/format";
import { ETATS_AVANCEMENT, GESTIONNAIRES_IDS, MOIS_COURANT, USERS } from "@/data/mock";
import { cumulFacture, estFacture, etatsDuChantier, nomMois, pctFacture, totalEtat, venteChantier } from "@/lib/avancements";
import { delaiCalc } from "@/lib/pilotage";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/chantiers/")({
  head: () => ({ meta: [{ title: "Chantiers · Chiffrage Derey" }, { name: "description", content: "Chantiers gagnés, commandes, états d'avancement et budgets." }, { property: "og:title", content: "Chantiers · Chiffrage Derey" }, { property: "og:description", content: "Chantiers gagnés, commandes, états d'avancement et budgets." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ChantiersPage,
});

function ChantiersPage() {
  const tous = useStore((s) => s.chantiers);
  const vue = useStore((s) => s.vue);
  const statuts = useStore((s) => s.statutsMois);
  const gestionnaire = GESTIONNAIRES_IDS.includes(vue);
  const chantiers = gestionnaire ? tous.filter((c) => c.gestionnaire === vue) : tous;
  const rows = chantiers.map((c) => {
    const statut = statuts[c.id] ?? "Néant ce mois";
    const etats = etatsDuChantier(c, ETATS_AVANCEMENT, statut);
    return { c, statut, delai: delaiCalc(c), facture: pctFacture(c, etats), aFacturer: totalEtat(etats[etats.length - 1]!), dejaFacture: cumulFacture(etats, c.id) };
  });
  const vente = rows.reduce((a, r) => a + venteChantier(r.c), 0);
  const facture = rows.reduce((a, r) => a + r.dejaFacture, 0);
  const aFacturer = rows.filter((r) => !estFacture(r.statut)).reduce((a, r) => a + r.aFacturer, 0);
  return <div><PageHeader title="Chantiers" subtitle={gestionnaire ? `Vos chantiers · ${rows.length} sur ${tous.length}` : `${rows.length} chantiers gagnés · commandes, avancement et budget`} />
    <div className="space-y-5 px-8 py-6"><div className="grid gap-3 md:grid-cols-3"><Kpi label="Chantiers en cours" value={rows.length} /><Kpi label="Déjà facturé" value={pct(vente ? facture / vente * 100 : 0)} sub={`${fmtEur(facture)} sur ${fmtEur(vente)} HTVA`} /><Kpi label={`À facturer en ${nomMois(MOIS_COURANT)}`} value={fmtEur(aFacturer)} sub="États du mois pas encore facturés" /></div>
      <section className="overflow-hidden rounded-lg border bg-background"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-secondary/50"><tr><th className={TH}>Chantier</th><th className={`${TH} whitespace-nowrap`}>N° de chantier</th><th className={TH}>Gestionnaire</th><th className={TH}>Date de fin</th><th className={TH}>Délai écoulé</th><th className={TH}>% facturé</th><th className={TH}>État du mois</th><th className={THR}>Montant à facturer</th></tr></thead>
        <tbody>{rows.map(({ c, statut, delai, facture: f, aFacturer: m }) => <tr key={c.id} className="border-t hover:bg-accent/40">
          <td className={`${TD} font-medium`}><Link to="/chantiers/$id" params={{ id: c.id }} search={{ tab: "avancements" }} className="flex items-center gap-2 hover:text-primary"><Building2 className="h-4 w-4 shrink-0 text-muted-foreground" /><span className="whitespace-nowrap">{c.nom}<span className="block text-xs font-normal text-muted-foreground">{c.architecte}</span></span></Link></td>
          <td className={`${TD} font-mono text-xs`}>{c.numero}</td>
          <td className={TD}><div className="flex items-center gap-2 whitespace-nowrap"><AppShellAvatar i={c.gestionnaire} />{USERS.find((u) => u.id === c.gestionnaire)?.nom ?? c.gestionnaire}</div></td>
          <td className={`${TD} whitespace-nowrap tabular-nums`}>{fmtDate(c.fin)}</td>
          <td className={TD}><Delai ecoules={delai.ecoules} total={delai.total} /></td>
          <td className={TD}><Bar value={f} /></td>
          <td className={TD}><Badge variant={ETAT_VARIANT[statut]} className="whitespace-nowrap">{statut}</Badge></td>
          <td className={`${TDR} font-medium`}>{statut === "Néant ce mois" || m === 0 ? <span className="font-normal text-muted-foreground">—</span> : fmtEur(m)}</td>
        </tr>)}{rows.length === 0 && <tr><td colSpan={8} className="px-4 py-8 text-center text-sm text-muted-foreground">Aucun chantier ne vous est attribué.</td></tr>}</tbody></table></div></section>
    </div></div>;
}
