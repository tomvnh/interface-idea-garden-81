import { useState } from "react";
import { CheckCircle2, FileSignature, Send } from "lucide-react";
import { toast } from "sonner";
import { CONTRAT_VARIANT } from "@/components/pilotage/ui";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SOUS_TRAITANTS, STATUTS_CONTRAT, USERS, type Chantier, type Commande, type StatutContrat } from "@/data/mock";
import { contratSuivant, montantNotreDevis } from "@/lib/commandes";
import { fmtDate, fmtEur } from "@/lib/format";
import { useStore } from "@/lib/store";

const DAY = 86400000;
const plus = (iso: string, jours: number) => new Date(new Date(iso).getTime() + jours * DAY).toISOString().slice(0, 10);
const SUITE: Record<StatutContrat, string> = { "Demandé": "L'agent a préparé le contrat", "Préparé par l'agent, en relecture par Camille": "Camille valide : envoyer à la signature", "Envoyé à la signature": "Marquer signé", "Signé": "" };

/** Données de la demande de contrat, reprises de la commande, de l'offre du sous-traitant et du carnet. */
function useDemande(c: Commande, ch: Chantier) {
  const commandes = useStore((s) => s.commandes);
  const offre = useStore((s) => s.offres.find((o) => o.chantierId === ch.id && o.lot === c.lot && o.fournisseur === c.fournisseur));
  const st = SOUS_TRAITANTS.find((s) => s.nom === c.fournisseur);
  const dateDevis = offre?.date ?? plus(c.date, -21);
  const notre = montantNotreDevis(c, ch, commandes);
  return {
    st, dateDevis, notre, ecart: c.montant - notre,
    numDevis: `D${dateDevis.slice(2, 4)}-${100 + (Array.from(c.id).reduce((a, x) => a + x.charCodeAt(0), 0) % 400)}`,
    debut: c.demarrageLe, fin: plus(c.demarrageLe, 56),
    responsable: USERS.find((u) => u.id === ch.gestionnaire)?.nom ?? ch.gestionnaire,
  };
}

const ecartTxt = (n: number) => `${n > 0 ? "+" : n < 0 ? "−" : ""}${fmtEur(Math.abs(n))}`;

export function ContratEtapes({ statut }: { statut: StatutContrat }) {
  const i = STATUTS_CONTRAT.indexOf(statut);
  return <ol className="grid gap-2 sm:grid-cols-4">{STATUTS_CONTRAT.map((s, n) => <li key={s} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${n === i ? "border-primary bg-accent font-medium" : n < i ? "" : "text-muted-foreground"}`}><span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[10px] ${n < i || statut === "Signé" ? "bg-ok/15 text-ok" : n === i ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>{n < i || statut === "Signé" ? <CheckCircle2 className="h-3.5 w-3.5" /> : n + 1}</span>{s}</li>)}</ol>;
}

/** Bloc « Demande de contrat à Camille » d'une commande de sous-traitance. */
export function ContratBloc({ commande: c, chantier: ch }: { commande: Commande; chantier: Chantier }) {
  const statut = useStore((s) => s.contrats[c.id]);
  const setContrat = useStore((s) => s.setContrat);
  const d = useDemande(c, ch);
  const [voir, setVoir] = useState(false);
  const champ = (id: string, label: string, value: string, type = "text") => <div className="grid gap-1"><Label htmlFor={`ct-${id}`} className="text-xs text-muted-foreground">{label}</Label><Input id={`ct-${id}`} type={type} defaultValue={value} disabled={!!statut} className="h-8" /></div>;
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold"><FileSignature className="h-4 w-4 text-primary" />Demande de contrat à Camille</h3>
        {statut ? <div className="flex items-center gap-3"><Badge variant={CONTRAT_VARIANT[statut]}>{statut}</Badge><button type="button" className="text-sm font-medium text-primary hover:underline" onClick={() => setVoir(true)}>Voir le contrat</button></div> : <span className="text-xs text-muted-foreground">Préremplie à partir de la commande et du carnet · à relire</span>}
      </div>
      <div className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-4">
        {champ("st", "Sous-traitant", c.fournisseur)}
        {champ("tva", "N° TVA", d.st?.tva ?? "")}
        {champ("ch", "Chantier", ch.nom)}
        {champ("num", "N° de chantier", ch.numero)}
        {champ("debut", "Date de début", d.debut, "date")}
        {champ("fin", "Date de fin", d.fin, "date")}
        {champ("ndevis", "N° du devis du sous-traitant", d.numDevis)}
        {champ("ddevis", "Date du devis du sous-traitant", d.dateDevis, "date")}
        <div className="grid gap-1"><span className="text-xs text-muted-foreground">Montant du devis du sous-traitant</span><span className="flex h-8 items-center font-medium tabular-nums">{fmtEur(c.montant)}</span></div>
        <div className="grid gap-1"><span className="text-xs text-muted-foreground">Montant dans notre devis</span><span className="flex h-8 items-center font-medium tabular-nums">{fmtEur(d.notre)}</span></div>
        <div className="grid gap-1"><span className="text-xs text-muted-foreground">Écart</span><span className={`flex h-8 items-center font-medium tabular-nums ${d.ecart > 0 ? "text-bad" : "text-ok"}`} data-testid="contrat-ecart">{ecartTxt(d.ecart)}</span></div>
        {champ("resp", "Responsable", d.responsable)}
        <div className="sm:col-span-2">{champ("pay", "Conditions de paiement", d.st?.paiement ?? c.paiement)}</div>
        <div className="sm:col-span-2">{champ("mail", "Email de contact", d.st?.email ?? "", "email")}</div>
      </div>
      {!statut && <div className="flex justify-end border-t px-4 py-3"><Button onClick={() => { setContrat(c.id, "Demandé"); toast.success("Demande de contrat envoyée à Camille", { description: `${c.fournisseur} · ${ch.nom} (${ch.numero})` }); }}><Send className="h-4 w-4" />Envoyer à Camille</Button></div>}
      <ContratDialog commande={voir ? c : null} chantier={ch} onClose={() => setVoir(false)} />
    </section>
  );
}

/** Aperçu du contrat et de son statut. */
export function ContratDialog({ commande: c, chantier: ch, onClose }: { commande: Commande | null; chantier: Chantier; onClose: () => void }) {
  return <Dialog open={!!c} onOpenChange={(o) => !o && onClose()}><DialogContent className="sm:max-w-3xl">{c && <ContratContenu commande={c} chantier={ch} onClose={onClose} />}</DialogContent></Dialog>;
}

function ContratContenu({ commande: c, chantier: ch, onClose }: { commande: Commande; chantier: Chantier; onClose: () => void }) {
  const statut = useStore((s) => s.contrats[c.id]) ?? "Demandé";
  const setContrat = useStore((s) => s.setContrat);
  const d = useDemande(c, ch);
  const suivant = contratSuivant(statut);
  return <>
    <DialogHeader><DialogTitle>Contrat de sous-traitance · {c.fournisseur}</DialogTitle></DialogHeader>
    <ContratEtapes statut={statut} />
    <div className="rounded-lg border bg-background">
      <div className="border-b bg-secondary/60 px-3 py-1.5 font-mono text-xs text-muted-foreground">Contrat_ST_{ch.numero}_{c.fournisseur.replace(/[^A-Za-zÀ-ÿ0-9]+/g, "_")}.docx</div>
      <dl className="grid gap-x-6 gap-y-2 p-4 text-sm sm:grid-cols-2">
        {([["Sous-traitant", `${c.fournisseur} · TVA ${d.st?.tva ?? "à compléter"}`], ["Chantier", `${ch.nom} · n° ${ch.numero}`], ["Objet", c.lot], ["Période", `du ${fmtDate(d.debut)} au ${fmtDate(d.fin)}`], ["Devis du sous-traitant", `${d.numDevis} du ${fmtDate(d.dateDevis)}`], ["Montant du contrat", `${fmtEur(c.montant)} HTVA`], ["Conditions de paiement", d.st?.paiement ?? c.paiement], ["Responsable Derey", d.responsable]] as const).map(([k, v]) => <div key={k}><dt className="text-xs text-muted-foreground">{k}</dt><dd className="font-medium">{v}</dd></div>)}
      </dl>
    </div>
    <DialogFooter><Button variant="outline" onClick={onClose}>Fermer</Button>{suivant && <Button onClick={() => { setContrat(c.id, suivant); toast.success(`Contrat : ${suivant}`); }}>{SUITE[statut]}</Button>}</DialogFooter>
  </>;
}
