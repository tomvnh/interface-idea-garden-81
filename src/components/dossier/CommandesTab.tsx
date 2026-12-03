import { Lock, PackagePlus, ShoppingCart, Trophy } from "lucide-react";
import { EmptyState } from "@/components/AppShell";
import { CMD_VARIANT, TD, TDR, TH, THR } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { USERS, type Dossier } from "@/data/mock";
import { totalLignes } from "@/lib/commandes";
import { fmtDate, fmtEur } from "@/lib/format";
import { useStore } from "@/lib/store";
import { CommandePanel, type Cible } from "./CommandePanel";

export function CommandesTab({ dossier, cible, setCible }: { dossier: Dossier; cible: Cible | null; setCible: (c: Cible | null) => void }) {
  const ch = useStore((s) => s.chantiers.find((c) => c.dossierId === dossier.id));
  const all = useStore((s) => s.commandes);
  const offres = useStore((s) => s.offres);
  if (dossier.statut !== "gagne" || !ch) return <EmptyState icon={Trophy} title="Les commandes s'ouvrent quand le dossier est gagné" text="Marquez le dossier gagné depuis le Kanban : les prix sont figés et chaque lot peut être commandé." />;
  const cmds = all.filter((c) => c.chantierId === ch.id);
  const gest = USERS.find((u) => u.id === ch.gestionnaire);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-lg border bg-surface px-4 py-2.5 text-sm">
        <span>Démarrage du chantier le <b>{fmtDate(ch.demarrage)}</b></span><span>Gestionnaire : <b>{gest?.nom ?? ch.gestionnaire}</b></span>
        <Badge variant="secondary"><Lock className="mr-1 h-3 w-3" />Prix figés le {fmtDate(ch.figeLe)}</Badge>
      </div>
      <section className="rounded-lg border bg-card">
        <div className="flex items-center justify-between border-b px-4 py-3"><h2 className="text-sm font-semibold">Commandes par lot</h2><Button size="sm" variant="outline" onClick={() => setCible({ kind: "fourniture" })}><PackagePlus className="h-4 w-4" />Nouvelle commande de fournitures</Button></div>
        <div className="overflow-x-auto"><table className="w-full text-sm">
          <thead className="border-b bg-secondary/40"><tr><th className={TH}>Lot</th><th className={TH}>Offre retenue en soumission</th><th className={THR}>Montant prévu</th><th className={TH}>Démarrage du lot</th><th className={TH}>Commande</th></tr></thead>
          <tbody>{ch.lots.map((l) => {
            const o = offres.find((x) => x.chantierId === ch.id && x.lot === l.nom);
            const lc = cmds.filter((c) => c.lot === l.nom);
            return (
              <tr key={l.nom} className="border-b last:border-0">
                <td className={`${TD} font-medium`}>{l.nom}</td>
                <td className={TD}>{o ? <>{o.fournisseur} <span className="tabular-nums text-muted-foreground">· {fmtEur(totalLignes(o.lignes))}</span></> : <span className="text-muted-foreground">Travaux en propre</span>}</td>
                <td className={TDR}>{fmtEur(l.prevu)}</td>
                <td className={`${TD} tabular-nums`}>{fmtDate(l.demarrage)}</td>
                <td className={TD}><div className="flex flex-wrap items-center gap-1.5">
                  {lc.map((c) => <button key={c.id} type="button" onClick={() => setCible({ kind: "cmd", id: c.id })} className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs hover:border-primary"><span className="font-mono">{c.num}</span><Badge variant={CMD_VARIANT[c.statut]}>{c.statut}</Badge></button>)}
                  {lc.length === 0 && <Button size="sm" onClick={() => setCible(o ? { kind: "lot", lot: l.nom } : { kind: "fourniture", lot: l.nom })}><ShoppingCart className="h-3.5 w-3.5" />Préparer la commande</Button>}
                </div></td>
              </tr>);
          })}</tbody>
        </table></div>
      </section>
      <section className="rounded-lg border bg-card">
        <div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">Toutes les commandes du chantier</h2></div>
        {cmds.length === 0 ? <div className="px-4 py-6 text-center text-sm text-muted-foreground">Aucune commande pour l'instant.</div> : (
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="border-b bg-secondary/40"><tr><th className={TH}>N° de commande</th><th className={TH}>Date</th><th className={TH}>Sous-traitant ou fournisseur</th><th className={TH}>Lot</th><th className={THR}>Montant HTVA</th><th className={TH}>Statut</th></tr></thead>
            <tbody>{[...cmds].sort((a, b) => b.date.localeCompare(a.date)).map((c) => (
              <tr key={c.id} onClick={() => setCible({ kind: "cmd", id: c.id })} className="cursor-pointer border-b last:border-0 hover:bg-accent/40"><td className={`${TD} font-mono text-xs`}>{c.num}</td><td className={`${TD} tabular-nums`}>{fmtDate(c.date)}</td><td className={TD}>{c.fournisseur}</td><td className={TD}>{c.lot}</td><td className={TDR}>{fmtEur(c.montant)}</td><td className={TD}><Badge variant={CMD_VARIANT[c.statut]}>{c.statut}</Badge></td></tr>
            ))}</tbody>
          </table></div>)}
      </section>
      <CommandePanel chantier={ch} cible={cible} onClose={() => setCible(null)} />
    </div>
  );
}
