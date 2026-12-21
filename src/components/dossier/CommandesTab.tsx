import { useState } from "react";
import { Lock, PackagePlus, ShoppingCart } from "lucide-react";
import { ContratDialog } from "@/components/chantier/Contrat";
import { CMD_VARIANT, TD, TDR, TH, THR } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { USERS, type Chantier } from "@/data/mock";
import { commandeAuPlusTard, commandeEnRetard, totalLignes } from "@/lib/commandes";
import { fmtDate, fmtEur } from "@/lib/format";
import { useStore } from "@/lib/store";
import { CommandePanel, type Cible } from "./CommandePanel";

export function CommandesTab({ chantier: ch, cible, setCible }: { chantier: Chantier; cible: Cible | null; setCible: (c: Cible | null) => void }) {
  const all = useStore((s) => s.commandes);
  const offres = useStore((s) => s.offres);
  const contrats = useStore((s) => s.contrats);
  const [contratDe, setContratDe] = useState<string | null>(null);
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
            return <tr key={l.nom} className="border-b last:border-0"><td className={`${TD} font-medium`}>{l.nom}</td><td className={TD}>{o ? <>{o.fournisseur} <span className="tabular-nums text-muted-foreground">· {fmtEur(totalLignes(o.lignes))}</span></> : <span className="text-muted-foreground">Travaux en propre</span>}</td><td className={TDR}>{fmtEur(l.prevu)}</td><td className={`${TD} tabular-nums`}>{fmtDate(l.demarrage)}</td><td className={TD}><div className="flex flex-wrap items-center gap-1.5">{lc.map((c) => <button key={c.id} type="button" onClick={() => setCible({ kind: "cmd", id: c.id })} className="inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs hover:border-primary"><span className="font-mono">{c.num}</span><Badge variant={CMD_VARIANT[c.statut]}>{c.statut}</Badge></button>)}{lc.length === 0 && <Button size="sm" onClick={() => setCible(o ? { kind: "lot", lot: l.nom } : { kind: "fourniture", lot: l.nom })}><ShoppingCart className="h-3.5 w-3.5" />Préparer la commande</Button>}</div></td></tr>;
          })}</tbody>
        </table></div>
      </section>
      <section className="rounded-lg border bg-card"><div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">Tableau des commandes</h2><p className="mt-0.5 text-xs text-muted-foreground">Format du tableau de commandes Derey · une ligne par commande</p></div>{cmds.length === 0 ? <div className="px-4 py-6 text-center text-sm text-muted-foreground">Aucune commande pour l'instant.</div> : <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b bg-secondary/40"><tr><th className={TH}>N°</th><th className={TH}>Objet</th><th className={TH}>ST ou fournisseur</th><th className={TH}>Traité par</th><th className={TH}>Date d'exécution selon planning</th><th className={TH}>Date de commande au plus tard</th><th className={TH}>Firme</th><th className={TH}>Statut</th></tr></thead><tbody>{[...cmds].sort((a, b) => a.demarrageLe.localeCompare(b.demarrageLe) || a.num.localeCompare(b.num)).map((c) => { const contrat = contrats[c.id]; return <tr key={c.id} onClick={() => setCible({ kind: "cmd", id: c.id })} className="cursor-pointer border-b align-top last:border-0 hover:bg-accent/40">
        <td className={`${TD} whitespace-nowrap font-mono text-xs`}>{c.num}</td><td className={TD}>{c.lot}</td><td className={TD}>{c.type === "Sous-traitance" ? "ST" : "Fournisseur"}</td><td className={`${TD} whitespace-nowrap`}>{c.contact}</td><td className={`${TD} tabular-nums`}>{fmtDate(c.demarrageLe)}</td>
        <td className={`${TD} tabular-nums ${commandeEnRetard(c) ? "font-medium text-bad" : ""}`}>{fmtDate(commandeAuPlusTard(c))}{commandeEnRetard(c) && <span className="block text-xs font-normal">Date dépassée</span>}</td>
        <td className={TD}>{c.fournisseur}<span className="block text-xs tabular-nums text-muted-foreground">{fmtEur(c.montant)}</span></td>
        <td className={TD}><Badge variant={CMD_VARIANT[c.statut]}>{c.statut}</Badge>{c.type === "Sous-traitance" && c.statut !== "Brouillon" && <div className="mt-1 text-xs">{contrat ? <><span className="text-muted-foreground">Contrat : {contrat}</span><button type="button" className="block font-medium text-primary hover:underline" onClick={(e) => { e.stopPropagation(); setContratDe(c.id); }}>Voir le contrat</button></> : <span className="text-warn">Contrat à demander à Camille</span>}</div>}</td></tr>; })}</tbody></table></div>}</section>
      <CommandePanel chantier={ch} cible={cible} onClose={() => setCible(null)} />
      <ContratDialog commande={cmds.find((c) => c.id === contratDe) ?? null} chantier={ch} onClose={() => setContratDe(null)} />
    </div>
  );
}
