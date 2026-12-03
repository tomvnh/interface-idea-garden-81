import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { AlertTriangle, ArrowLeft, CheckCircle2, ExternalLink, Lock, X } from "lucide-react";
import { PageHeader } from "@/components/AppShell";
import { Bar, CMD_VARIANT, Kpi, Section, TD, TDR, TH, THR, TXT, pct } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { IMPORT_COMPTA, USERS } from "@/data/mock";
import { fmtDate, fmtEur } from "@/lib/format";
import { chantierCalc, type StatutLot } from "@/lib/pilotage";
import { useStore } from "@/lib/store";

export const Route = createFileRoute("/pilotage/chantiers/$id")({
  head: () => ({ meta: [{ title: "Suivi de chantier · Chiffrage Derey" }, { name: "description", content: "Prévu, engagé, réalisé et marge projetée par lot." }, { property: "og:title", content: "Suivi de chantier · Chiffrage Derey" }, { property: "og:description", content: "Prévu, engagé, réalisé et marge projetée par lot." }] }),
  component: ChantierPage,
});

const STATUT_VARIANT: Record<StatutLot, "secondary" | "ai" | "ok"> = { "Non commandé": "secondary", "En cours": "ai", "Clôturé": "ok" };

function ChantierPage() {
  const { id } = Route.useParams();
  const ch = useStore((s) => s.chantiers.find((c) => c.id === id));
  const commandes = useStore((s) => s.commandes);
  const hasDossier = useStore((s) => s.dossiers.some((d) => d.id === ch?.dossierId));
  const [lot, setLot] = useState<string | null>(null);
  const nav = useNavigate();
  const lien = ch?.dossierId && hasDossier ? ch.dossierId : null;
  const ouvrir = (cmd?: string) => { if (lien) void nav({ to: "/dossiers/$id", params: { id: lien }, search: cmd ? { tab: "commandes", cmd } : { tab: "commandes" } }); };
  if (!ch) return <div className="p-8"><p className="text-muted-foreground">Chantier introuvable.</p><Link to="/pilotage" className="mt-2 inline-block text-sm text-primary">Retour au pilotage</Link></div>;
  const k = chantierCalc(ch, commandes);
  const gest = USERS.find((u) => u.id === ch.gestionnaire);
  const cmds = commandes.filter((c) => c.chantierId === ch.id && (!lot || c.lot === lot)).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <div>
      <div className="border-b bg-background px-8 pt-4"><Link to="/pilotage" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Pilotage</Link></div>
      <PageHeader title={ch.nom} subtitle={`${ch.architecte} · Gestionnaire : ${gest?.nom ?? ch.gestionnaire} · Démarrage le ${fmtDate(ch.demarrage)}`}
        actions={<>
          <Badge variant="secondary"><Lock className="mr-1 h-3 w-3" />Prix figés le {fmtDate(ch.figeLe)}</Badge>
          {ch.dossierId && hasDossier
            ? <Button variant="outline" asChild><Link to="/dossiers/$id" params={{ id: ch.dossierId }} search={{ tab: "commandes" }}><ExternalLink className="h-4 w-4" />Ouvrir le dossier</Link></Button>
            : <Button variant="outline" disabled title="Dossier archivé"><ExternalLink className="h-4 w-4" />Ouvrir le dossier</Button>}
        </>} />
      <div className="space-y-5 px-8 py-5">
        <div className="grid grid-cols-4 gap-3">
          <Kpi label="Prévu" value={fmtEur(k.prevu)} sub={`Prix de vente ${fmtEur(k.vente)}`} />
          <Kpi label="Engagé" value={fmtEur(k.engage)} sub={`${pct(k.prevu ? (k.engage / k.prevu) * 100 : 0, 0)} du prévu`} />
          <Kpi label="Réalisé" value={fmtEur(k.realise)} sub={`Source : comptabilité, import du ${fmtDate(IMPORT_COMPTA)}`} />
          <Kpi label="Marge projetée" value={<span className={TXT[k.couleur]}>{fmtEur(k.margeProjetee)} · {pct(k.margeProjeteePct)}</span>} sub={`Marge prévue : ${fmtEur(k.margePrevue)} · ${pct(k.margePrevuePct)}`} />
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_240px] gap-5">
          <div className="min-w-0">
            <Section title="Suivi par lot" right={<span className="text-xs text-muted-foreground">Cliquez sur un lot pour filtrer les commandes</span>}>
              <div className="overflow-x-auto"><table className="w-full text-sm">
                <thead className="border-b bg-secondary/40"><tr><th className={TH}>Lot</th><th className={THR}>Prévu</th><th className={THR}>Engagé</th><th className={TH}>% engagé</th><th className={THR}>Réalisé</th><th className={THR}>Reste à engager</th><th className={THR}>Coût projeté</th><th className={THR}>Écart</th><th className={TH}>Statut</th><th className={TH}>Commande</th></tr></thead>
                <tbody>
                  {k.lots.map((l) => (
                    <tr key={l.nom} onClick={() => setLot(lot === l.nom ? null : l.nom)} className={`cursor-pointer border-b hover:bg-accent/40 ${lot === l.nom ? "bg-accent/60" : ""}`}>
                      <td className={`${TD} font-medium`}>{l.nom}</td><td className={TDR}>{fmtEur(l.prevu)}</td><td className={TDR}>{fmtEur(l.engage)}</td>
                      <td className={TD}><Bar value={l.pctEngage} /></td><td className={TDR}>{fmtEur(l.realise)}</td><td className={TDR}>{fmtEur(l.reste)}</td><td className={TDR}>{fmtEur(l.projete)}</td>
                      <td className={`${TDR} ${l.ecart > 0 ? "font-medium text-bad" : l.ecart < 0 ? "text-ok" : "text-muted-foreground"}`}>{l.ecart > 0 ? "+" : ""}{fmtEur(l.ecart)}</td>
                      <td className={TD}><Badge variant={STATUT_VARIANT[l.statut]} className="whitespace-nowrap">{l.statut}</Badge></td>
                      <td className={TD}>{(() => { const lc = commandes.filter((c) => c.chantierId === ch.id && c.lot === l.nom); return lc.length === 0 ? <span className="whitespace-nowrap text-xs text-muted-foreground">Non commandé</span>
                        : <div className="flex flex-col gap-1">{lc.map((c) => <button key={c.id} type="button" onClick={(e) => { e.stopPropagation(); ouvrir(c.id); }} className="flex items-center gap-1.5 whitespace-nowrap text-xs hover:underline"><span className="font-mono">{c.num}</span><Badge variant={CMD_VARIANT[c.statut]}>{c.statut}</Badge></button>)}</div>; })()}</td>
                    </tr>
                  ))}
                  <tr className="bg-secondary/40 font-semibold">
                    <td className={TD}>Total</td><td className={TDR}>{fmtEur(k.prevu)}</td><td className={TDR}>{fmtEur(k.engage)}</td><td className={TD}><Bar value={k.prevu ? (k.engage / k.prevu) * 100 : 0} /></td>
                    <td className={TDR}>{fmtEur(k.realise)}</td><td className={TDR}>{fmtEur(k.reste)}</td><td className={TDR}>{fmtEur(k.projete)}</td>
                    <td className={`${TDR} ${k.projete - k.prevu > 0 ? "text-bad" : "text-ok"}`}>{k.projete - k.prevu > 0 ? "+" : ""}{fmtEur(k.projete - k.prevu)}</td><td /><td />
                  </tr>
                </tbody>
              </table></div>
            </Section>
          </div>
          <Section title="Alertes">
            {k.alertes.length === 0
              ? <div className="flex items-center gap-2 px-4 py-4 text-sm text-ok"><CheckCircle2 className="h-4 w-4" />Aucune alerte sur ce chantier</div>
              : <ul className="space-y-2 p-3">{k.alertes.map((a) => <li key={a} className="flex gap-2 rounded-md border-l-4 border-l-warn bg-warn/10 px-3 py-2 text-sm"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />{a}</li>)}</ul>}
          </Section>
        </div>
        <Section title={lot ? `Commandes · ${lot}` : "Commandes"} right={<div className="flex items-center gap-1">{lot && <Button variant="ghost" size="sm" onClick={() => setLot(null)}><X className="h-3.5 w-3.5" />Tous les lots</Button>}<Button variant="outline" size="sm" disabled={!lien} onClick={() => ouvrir()}><ExternalLink className="h-3.5 w-3.5" />Gérer les commandes</Button></div>}>
          {cmds.length === 0 ? <div className="px-4 py-6 text-center text-sm text-muted-foreground">Aucune commande{lot ? " pour ce lot" : " pour l'instant"}.</div> : (
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="border-b bg-secondary/40"><tr><th className={TH}>N° de commande</th><th className={TH}>Date</th><th className={TH}>Sous-traitant ou fournisseur</th><th className={TH}>Lot</th><th className={THR}>Montant HTVA</th><th className={TH}>Statut</th></tr></thead>
              <tbody>{cmds.map((c) => (
                <tr key={c.id} onClick={() => ouvrir(c.id)} className="cursor-pointer border-b last:border-0 hover:bg-accent/40"><td className={`${TD} font-mono text-xs`}>{c.num}</td><td className={`${TD} tabular-nums`}>{fmtDate(c.date)}</td><td className={TD}>{c.fournisseur}</td><td className={TD}>{c.lot}</td><td className={TDR}>{fmtEur(c.montant)}</td><td className={TD}><Badge variant={CMD_VARIANT[c.statut]}>{c.statut}</Badge></td></tr>
              ))}</tbody>
            </table></div>
          )}
        </Section>
      </div>
    </div>
  );
}
