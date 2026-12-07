import { useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, FileDown, Mail, Paperclip, Send } from "lucide-react";
import { toast } from "sonner";
import { Kpi } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ETATS_AVANCEMENT, TPL, scaleLignes, type Chantier, type LigneAvancement } from "@/data/mock";
import { cumulFacture, nomMois, supplementPossible, totalEtat, totalLigneAvancement } from "@/lib/avancements";
import { fmtEur, fmtNum } from "@/lib/format";

const MOIS_COURANT = "2027-03";

function brouillonMars(ch: Chantier): LigneAvancement[] {
  const fevrier = ETATS_AVANCEMENT.find((e) => e.chantierId === ch.id && e.mois === "2027-02");
  return ch.lots.flatMap((lot) => scaleLignes(TPL[lot.nom]!, lot.vente).map((l): LigneAvancement => {
    const avant = fevrier?.lignes.find((x) => x.lot === lot.nom && x.designation === l.designation);
    const ratio = lot.nom === "Gros œuvre" ? 0.05 : lot.nom === "Parachèvements" ? 0 : 0.04;
    return { id: `${MOIS_COURANT}-${l.ref}`, lot: lot.nom, designation: l.designation, unite: l.unite, qtePrevue: l.qte, qteAvant: avant ? Math.round((avant.qteAvant + avant.qteMois) * 100) / 100 : 0, qteMois: Math.round(l.qte * ratio * 100) / 100, puVente: l.pu, origine: lot.nom === "Gros œuvre" ? "Derey" : "Sous-traitant", ...(lot.nom === "Gros œuvre" ? {} : { sousTraitant: avant?.sousTraitant ?? "Sous-traitant du lot", fichier: `Avancement_${lot.nom.replace(/ /g, "_")}_${MOIS_COURANT}.xlsx` }) };
  }));
}

export function AvancementsTab({ chantier: ch }: { chantier: Chantier }) {
  const historique = ETATS_AVANCEMENT.filter((e) => e.chantierId === ch.id);
  const [mois, setMois] = useState(historique.length ? MOIS_COURANT : (historique[0]?.mois ?? MOIS_COURANT));
  const [draft, setDraft] = useState<LigneAvancement[]>(() => brouillonMars(ch));
  const selected = historique.find((e) => e.mois === mois);
  const lignes = selected?.lignes ?? draft;
  const totalMois = selected ? totalEtat(selected) : Math.round(lignes.reduce((a, l) => a + totalLigneAvancement(l), 0) * 100) / 100;
  const avant = cumulFacture(ETATS_AVANCEMENT, ch.id, mois === MOIS_COURANT ? "2027-02" : mois) - (selected ? totalMois : 0);
  const cumul = Math.round((avant + totalMois) * 100) / 100;
  const vente = ch.lots.reduce((a, l) => a + l.vente, 0);
  const reste = Math.max(0, Math.round((vente - cumul) * 100) / 100);
  const supplements = lignes.filter(supplementPossible).length;
  const lots = useMemo(() => Array.from(new Set(lignes.map((l) => l.lot))), [lignes]);

  const updateQte = (id: string, value: number) => setDraft((rows) => rows.map((l) => l.id === id ? { ...l, qteMois: Math.max(0, value) } : l));
  const generer = () => toast.success("État d'avancement généré", { description: `Etat_avancement_${ch.nom.replace(/ /g, "_")}_${mois}.xlsx · format Derey` });

  return <div className="space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-4 py-3">
      <div><h2 className="text-sm font-semibold">Facturation mensuelle au client</h2><p className="mt-0.5 text-xs text-muted-foreground">Quantités réalisées reportées sur le bordereau Derey, aux prix de vente Derey.</p></div>
      <Select value={mois} onValueChange={setMois}><SelectTrigger className="w-52 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value={MOIS_COURANT}>Mars 2027 · brouillon</SelectItem>{[...historique].sort((a, b) => b.mois.localeCompare(a.mois)).map((e) => <SelectItem key={e.id} value={e.mois}>{nomMois(e.mois)} · envoyé</SelectItem>)}</SelectContent></Select>
    </div>
    <div className="grid gap-3 md:grid-cols-4"><Kpi label="Total du mois" value={fmtEur(totalMois)} /><Kpi label="Cumul facturé" value={fmtEur(cumul)} sub={`${vente ? (cumul / vente * 100).toFixed(1).replace(".", ",") : 0} % du prix de vente`} /><Kpi label="Reste à facturer" value={fmtEur(reste)} /><Kpi label="Suppléments possibles" value={supplements} sub={supplements ? "Quantités au-delà du prévu" : "Aucun dépassement"} /></div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_270px]">
      <section className="min-w-0 overflow-hidden rounded-lg border bg-background"><div className="border-b px-4 py-3"><h3 className="text-sm font-semibold">Quantités de {nomMois(mois)}</h3><p className="mt-0.5 text-xs text-muted-foreground">Les lots en propre sont saisis manuellement ; les autres sont extraits des documents reçus.</p></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-secondary/50 text-xs text-muted-foreground"><tr><th className="px-3 py-2 text-left font-medium">Ligne du bordereau</th><th className="px-3 py-2 text-right font-medium">Prévue</th><th className="px-3 py-2 text-right font-medium">Avant</th><th className="px-3 py-2 text-right font-medium">Ce mois</th><th className="px-3 py-2 text-right font-medium">Cumul</th><th className="px-3 py-2 text-right font-medium">PU vente</th><th className="px-3 py-2 text-right font-medium">Total</th></tr></thead><tbody>{lots.map((lot) => <LotAvancement key={lot} lot={lot} lignes={lignes.filter((l) => l.lot === lot)} readOnly={!!selected} updateQte={updateQte} />)}</tbody></table></div></section>
      <aside className="space-y-4"><section className="rounded-lg border bg-background"><div className="border-b px-4 py-3 text-sm font-semibold">Historique des mois</div><div className="divide-y">{historique.length ? [...historique].sort((a, b) => b.mois.localeCompare(a.mois)).map((e) => <button key={e.id} onClick={() => setMois(e.mois)} className={`w-full px-4 py-3 text-left hover:bg-accent/40 ${mois === e.mois ? "bg-accent/50" : ""}`}><div className="flex items-center justify-between gap-2"><span className="capitalize text-sm font-medium">{nomMois(e.mois)}</span><Badge variant="ok"><CheckCircle2 className="mr-1 h-3 w-3" />Envoyé</Badge></div><div className="mt-1 text-xs text-muted-foreground">{fmtEur(totalEtat(e))} · {e.lignes.filter(supplementPossible).length} supplément(s)</div></button>) : <p className="p-4 text-sm text-muted-foreground">Aucun état envoyé pour ce chantier.</p>}</div></section>
        <section className="rounded-lg border bg-background p-4"><h3 className="text-sm font-semibold">Documents du mois</h3><div className="mt-3 space-y-2">{Array.from(new Set(lignes.filter((l) => l.fichier).map((l) => l.fichier))).slice(0, 5).map((f) => <div key={f} className="flex items-start gap-2 text-xs"><Paperclip className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" /><span className="break-all">{f}<span className="block text-muted-foreground">Reçu par email · lu par l'IA</span></span></div>)}</div></section>
      </aside>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-4 py-3"><div className="text-sm"><b>{fmtEur(totalMois)}</b> pour {nomMois(mois)} · cumul <b>{fmtEur(cumul)}</b> · reste <b>{fmtEur(reste)}</b></div><div className="flex gap-2"><Button variant="outline" onClick={generer}><FileDown className="h-4 w-4" />Générer l'état d'avancement</Button><Button onClick={() => toast.success("État d'avancement envoyé au client", { description: `${ch.architecte} · ${nomMois(mois)} · ${fmtEur(totalMois)} HTVA` })}><Send className="h-4 w-4" />Envoyer au client</Button></div></div>
  </div>;
}

function LotAvancement({ lot, lignes, readOnly, updateQte }: { lot: string; lignes: LigneAvancement[]; readOnly: boolean; updateQte: (id: string, n: number) => void }) {
  return <><tr className="border-y bg-secondary/60"><td colSpan={7} className="px-3 py-2"><div className="flex flex-wrap items-center gap-2"><span className="font-semibold">{lot}</span>{lignes[0]?.origine === "Derey" ? <Badge variant="secondary">Saisie Derey</Badge> : <Badge variant="ai"><Mail className="mr-1 h-3 w-3" />{lignes[0]?.sousTraitant} · extrait par l'IA</Badge>}</div></td></tr>{lignes.map((l) => { const supp = supplementPossible(l); return <tr key={l.id} className="border-b last:border-0"><td className="max-w-xs px-3 py-2.5"><div>{l.designation}</div>{supp && <Badge variant="warn" className="mt-1"><AlertTriangle className="mr-1 h-3 w-3" />Supplément possible</Badge>}</td><td className="px-3 py-2.5 text-right tabular-nums">{fmtNum(l.qtePrevue)} {l.unite}</td><td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">{fmtNum(l.qteAvant)}</td><td className="px-3 py-2.5 text-right">{l.origine === "Derey" && !readOnly ? <Input type="number" min={0} step="0.01" aria-label={`Quantité réalisée ${l.designation}`} className="ml-auto h-8 w-24 text-right" defaultValue={l.qteMois} onChange={(e) => updateQte(l.id, Number(e.target.value))} /> : <span className="tabular-nums">{fmtNum(l.qteMois)}</span>}</td><td className={`px-3 py-2.5 text-right tabular-nums ${supp ? "font-medium text-warn" : ""}`}>{fmtNum(l.qteAvant + l.qteMois)}</td><td className="px-3 py-2.5 text-right tabular-nums">{fmtEur(l.puVente)}</td><td className="px-3 py-2.5 text-right font-medium tabular-nums">{fmtEur(totalLigneAvancement(l))}</td></tr>; })}</>;
}
