import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, ChevronDown, FileSpreadsheet, Mail, Paperclip } from "lucide-react";
import { toast } from "sonner";
import { Delai, ETAT_VARIANT, Kpi, TD, TDR, TH, THR, pct } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ETATS_AVANCEMENT, MOIS_COURANT, type Chantier, type LigneAvancement, type StatutEtat } from "@/data/mock";
import { brouillonMois, cumulFacture, etapesFaites, etatsDuChantier, nomMois, pctFacture, supplementPossible, totalEtat, totalLigneAvancement, venteChantier } from "@/lib/avancements";
import { fmtEur, fmtNum } from "@/lib/format";
import { delaiCalc } from "@/lib/pilotage";
import { useStore } from "@/lib/store";

/** Procédure Derey du mois, dans l'ordre : chaque bouton donne le statut suivant. */
const PROCEDURE: { label: string; statut: StatutEtat; message: string }[] = [
  { label: "Envoyer à l'architecte", statut: "Envoyé archi", message: "État d'avancement envoyé à l'architecte" },
  { label: "Accord de l'architecte : à facturer (prévient Camille)", statut: "À facturer", message: "Accord de l'architecte noté : Camille est prévenue" },
  { label: "Facture envoyée", statut: "Facture envoyée", message: "Facture envoyée : le mois est compté dans le facturé" },
];

export function AvancementsTab({ chantier: ch }: { chantier: Chantier }) {
  const statutCourant = useStore((s) => s.statutsMois[ch.id]) ?? "Néant ce mois";
  const setStatut = useStore((s) => s.setStatutMois);
  const [draft, setDraft] = useState<LigneAvancement[]>(() => brouillonMois(ch, ETATS_AVANCEMENT));
  const [mois, setMois] = useState(MOIS_COURANT);
  const [detail, setDetail] = useState(false);
  const etats = useMemo(() => etatsDuChantier(ch, ETATS_AVANCEMENT, statutCourant, draft), [ch, statutCourant, draft]);
  const vente = venteChantier(ch);
  const delai = delaiCalc(ch);
  const facture = pctFacture(ch, etats);
  const selected = etats.find((e) => e.mois === mois) ?? etats[etats.length - 1]!;
  const lignes = selected.lignes;
  const totalMois = totalEtat(selected);
  const cumul = cumulFacture(etats, ch.id, selected.mois);
  const supplements = lignes.filter(supplementPossible).length;
  const lots = Array.from(new Set(lignes.map((l) => l.lot)));
  const faites = etapesFaites(statutCourant);
  const neant = statutCourant === "Néant ce mois" || statutCourant === "Continuer dans l'E.A.";
  const modifiable = selected.mois === MOIS_COURANT && (statutCourant === "Prêt" || statutCourant === "À finaliser");
  const fichier = `Etat_avancement_${ch.nom.replace(/ /g, "_")}_${selected.mois}.xlsx`;

  const updateQte = (id: string, value: number) => setDraft((rows) => rows.map((l) => (l.id === id ? { ...l, qteMois: Math.max(0, value) } : l)));

  return <div className="space-y-5">
    <div className="grid gap-3 md:grid-cols-2">
      <Kpi label="% facturé" value={pct(facture)} sub={`${fmtEur(cumulFacture(etats, ch.id))} sur ${fmtEur(vente)} HTVA`} />
      <Kpi label="% du délai" value={pct(delai.pct)} sub={<Delai ecoules={delai.ecoules} total={delai.total} />} />
    </div>

    <section className="rounded-lg border bg-background">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"><div><h2 className="text-sm font-semibold"><span className="capitalize">{nomMois(MOIS_COURANT)}</span> · mois en cours</h2><p className="mt-0.5 text-xs text-muted-foreground">Procédure Derey, dans l'ordre.</p></div><Badge variant={ETAT_VARIANT[statutCourant]}>{statutCourant}</Badge></div>
      {neant ? <p className="px-4 py-4 text-sm text-muted-foreground">{statutCourant === "Néant ce mois" ? "Néant ce mois : rien à envoyer ni à facturer." : "Le montant de ce mois est repris dans l'état du mois suivant."}</p> : (
        <ol className="grid gap-2 p-4 lg:grid-cols-3">{PROCEDURE.map((p, i) => (
          <li key={p.statut} className="flex items-center gap-2">
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${i < faites ? "bg-ok/15 text-ok" : i === faites ? "bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground"}`}>{i < faites ? <CheckCircle2 className="h-4 w-4" /> : i + 1}</span>
            <Button className="h-auto min-h-9 flex-1 whitespace-normal py-1.5 text-left" variant={i === faites ? "default" : "outline"} disabled={i !== faites} onClick={() => { setStatut(ch.id, p.statut); toast.success(p.message, { description: `${ch.nom} · ${nomMois(MOIS_COURANT)} · ${fmtEur(totalEtat(etats[etats.length - 1]!))} HTVA` }); }}>{p.label}</Button>
          </li>))}</ol>)}
    </section>

    <section className="overflow-hidden rounded-lg border bg-background">
      <div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">États d'avancement par mois</h2></div>
      <div className="overflow-x-auto"><table className="w-full text-sm"><thead className="border-b bg-secondary/40"><tr><th className={TH}>Mois</th><th className={THR}>Montant</th><th className={THR}>%</th><th className={TH}>Statut</th></tr></thead>
        <tbody>{[...etats].reverse().map((e) => { const m = totalEtat(e); return (
          <tr key={e.id} onClick={() => { setMois(e.mois); setDetail(true); }} className={`cursor-pointer border-b last:border-0 hover:bg-accent/40 ${detail && e.mois === selected.mois ? "bg-accent/50" : ""}`}>
            <td className={`${TD} font-medium capitalize`}>{nomMois(e.mois)}{e.mois === MOIS_COURANT && <span className="ml-2 text-xs font-normal normal-case text-muted-foreground">mois en cours</span>}</td>
            <td className={TDR}>{m ? fmtEur(m) : "—"}</td><td className={TDR}>{m && vente ? pct(m / vente * 100) : "—"}</td>
            <td className={TD}><Badge variant={ETAT_VARIANT[e.statut]}>{e.statut}</Badge></td>
          </tr>); })}</tbody></table></div>
    </section>

    <section className="rounded-lg border bg-background">
      <button type="button" aria-expanded={detail} onClick={() => setDetail(!detail)} className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-accent/40">
        <span><span className="text-sm font-semibold">Détail des quantités</span><span className="ml-2 text-xs capitalize text-muted-foreground">{nomMois(selected.mois)}</span></span>
        <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${detail ? "rotate-180" : ""}`} />
      </button>
      {detail && <div className="space-y-4 border-t p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground"><b className="text-foreground">{fmtEur(totalMois)}</b> ce mois · cumul facturé <b className="text-foreground">{fmtEur(cumul)}</b> · reste <b className="text-foreground">{fmtEur(Math.max(0, vente - cumul))}</b>{supplements > 0 && <> · <span className="text-warn">{supplements} supplément(s) possible(s)</span></>}</p>
          <Button variant="outline" size="sm" onClick={() => toast.success("Ouverture dans Excel", { description: fichier })}><FileSpreadsheet className="h-4 w-4" />Ouvrir l'état dans Excel</Button>
        </div>
        <div className="overflow-x-auto rounded-lg border"><table className="w-full text-sm"><thead className="bg-secondary/50 text-xs text-muted-foreground"><tr><th className="px-3 py-2 text-left font-medium">Ligne du bordereau</th><th className="px-3 py-2 text-right font-medium">Prévue</th><th className="px-3 py-2 text-right font-medium">Avant</th><th className="px-3 py-2 text-right font-medium">Ce mois</th><th className="px-3 py-2 text-right font-medium">Cumul</th><th className="px-3 py-2 text-right font-medium">PU vente</th><th className="px-3 py-2 text-right font-medium">Total</th></tr></thead><tbody>{lots.map((lot) => <LotAvancement key={lot} lot={lot} lignes={lignes.filter((l) => l.lot === lot)} readOnly={!modifiable} updateQte={updateQte} />)}</tbody></table></div>
        <div><h3 className="text-sm font-semibold">Documents reçus des sous-traitants</h3><div className="mt-2 grid gap-2 sm:grid-cols-2">{Array.from(new Set(lignes.filter((l) => l.fichier).map((l) => l.fichier))).slice(0, 6).map((f) => <div key={f} className="flex items-start gap-2 text-xs"><Paperclip className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /><span className="break-all">{f}<span className="block text-muted-foreground">Reçu par email · lu par l'IA</span></span></div>)}</div></div>
      </div>}
    </section>
  </div>;
}

function LotAvancement({ lot, lignes, readOnly, updateQte }: { lot: string; lignes: LigneAvancement[]; readOnly: boolean; updateQte: (id: string, n: number) => void }) {
  return <><tr className="border-y bg-secondary/60"><td colSpan={7} className="px-3 py-2"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{lot}</span>{lignes[0]?.origine === "Derey" ? <Badge variant="secondary">Saisie Derey</Badge> : <Badge variant="ai"><Mail className="mr-1 h-3 w-3" />{lignes[0]?.sousTraitant} · extrait par l'IA</Badge>}</div></td></tr>{lignes.map((l) => { const supp = supplementPossible(l); return <tr key={l.id} className="border-b last:border-0"><td className="max-w-xs px-3 py-2.5"><div>{l.designation}</div>{supp && <Badge variant="warn" className="mt-1"><AlertTriangle className="mr-1 h-3 w-3" />Supplément possible</Badge>}</td><td className="px-3 py-2.5 text-right tabular-nums">{fmtNum(l.qtePrevue)} {l.unite}</td><td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{fmtNum(l.qteAvant)}</td><td className="px-3 py-2.5 text-right">{l.origine === "Derey" && !readOnly ? <Input type="number" min={0} step="0.01" aria-label={`Quantité réalisée ${l.designation}`} className="ml-auto h-8 w-24 text-right" defaultValue={l.qteMois} onChange={(e) => updateQte(l.id, Number(e.target.value))} /> : <span className="tabular-nums">{fmtNum(l.qteMois)}</span>}</td><td className={`px-3 py-2.5 text-right tabular-nums ${supp ? "font-medium text-warn" : ""}`}>{fmtNum(l.qteAvant + l.qteMois)}</td><td className="px-3 py-2.5 text-right tabular-nums">{fmtEur(l.puVente)}</td><td className="px-3 py-2.5 text-right font-medium tabular-nums">{fmtEur(totalLigneAvancement(l))}</td></tr>; })}</>;
}
