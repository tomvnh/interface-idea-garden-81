import { createFileRoute, Link } from "@tanstack/react-router";
import { Building2, CalendarDays } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { AppShellAvatar } from "@/components/dossier/bits";
import { Bar, Kpi, TD, TDR, TH, THR, TXT, pct } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { fmtDate, fmtEur } from "@/lib/format";
import { chantierCalc } from "@/lib/pilotage";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/chantiers/")({
  head: () => ({ meta: [{ title: "Chantiers · Chiffrage Derey" }, { name: "description", content: "Chantiers gagnés, commandes, états d'avancement et budgets." }, { property: "og:title", content: "Chantiers · Chiffrage Derey" }, { property: "og:description", content: "Chantiers gagnés, commandes, états d'avancement et budgets." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: ChantiersPage,
});

function ChantiersPage() {
  const chantiers = useStore((s) => s.chantiers);
  const commandes = useStore((s) => s.commandes);
  const rows = chantiers.map((c) => ({ c, k: chantierCalc(c, commandes) }));
  const vente = rows.reduce((a, r) => a + r.k.vente, 0);
  const realise = rows.reduce((a, r) => a + r.k.realise, 0);
  return <div><PageHeader title="Chantiers" subtitle={`${rows.length} chantiers gagnés · commandes, avancement et budget`} />
    <div className="space-y-5 px-8 py-6"><div className="grid gap-3 md:grid-cols-3"><Kpi label="Chantiers en cours" value={rows.length} /><Kpi label="Prix de vente figés" value={fmtEur(vente)} /><Kpi label="Déjà facturé" value={pct(vente ? realise / vente * 100 : 0)} sub={`${fmtEur(realise)} HTVA`} /></div>
      <section className="overflow-hidden rounded-lg border bg-background"><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-secondary/50"><tr><th className={TH}>Chantier</th><th className={TH}>Architecte</th><th className={TH}>Gestionnaire</th><th className={TH}>Démarrage</th><th className={TH}>Déjà facturé</th><th className={THR}>Marge projetée</th><th className={TH}></th></tr></thead><tbody>{rows.map(({ c, k }) => <tr key={c.id} className="border-t hover:bg-accent/40"><td className={`${TD} font-medium`}><Link to="/chantiers/$id" params={{ id: c.id }} search={{ tab: "budget" }} className="flex items-center gap-2 hover:text-primary"><Building2 className="h-4 w-4 text-muted-foreground" />{c.nom}</Link></td><td className={TD}>{c.architecte}</td><td className={TD}><div className="flex items-center gap-2"><AppShellAvatar i={c.gestionnaire} />{c.gestionnaire}</div></td><td className={TD}><span className="flex items-center gap-1.5 whitespace-nowrap"><CalendarDays className="h-3.5 w-3.5 text-muted-foreground" />{fmtDate(c.demarrage)}</span></td><td className={TD}><Bar value={k.vente ? k.realise / k.vente * 100 : 0} /></td><td className={`${TDR} font-medium ${TXT[k.couleur]}`}>{pct(k.margeProjeteePct)}<div className="text-xs font-normal text-muted-foreground">{fmtEur(k.margeProjetee)}</div></td><td className={TD}><Badge variant={k.couleur === "vert" ? "ok" : k.couleur === "orange" ? "warn" : "bad"}>{k.couleur === "vert" ? "Dans le budget" : k.couleur === "orange" ? "À surveiller" : "À risque"}</Badge></td></tr>)}</tbody></table></div></section>
    </div></div>;
}
