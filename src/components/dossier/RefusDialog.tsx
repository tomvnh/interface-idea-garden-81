import { useState } from "react";
import { Mail, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { RAISONS_REFUS, SOUS_TRAITANTS, type Dossier } from "@/data/mock";
import { useStore } from "@/lib/store";

/** Passe un dossier en « Offre refusée » : raison du refus, puis brouillons d'emails aux sous-traitants consultés. */
export function RefusDialog({ dossier, onClose }: { dossier: Dossier | null; onClose: () => void }) {
  return <Dialog open={!!dossier} onOpenChange={(o) => { if (!o) onClose(); }}>{dossier && <Inner key={dossier.id} dossier={dossier} onClose={onClose} />}</Dialog>;
}

function Inner({ dossier, onClose }: { dossier: Dossier; onClose: () => void }) {
  const lost = useStore((s) => s.markLost);
  const consultes = SOUS_TRAITANTS.filter((s) => s.lot === "Menuiseries extérieures");
  const [raison, setRaison] = useState("");
  const [prevenir, setPrevenir] = useState(true);
  const [step, setStep] = useState<1 | 2>(1);
  const confirmer = () => {
    if (!raison) { toast.error("Indiquez la raison du refus"); return; }
    lost(dossier.id, raison);
    toast(`${dossier.nom} : offre refusée`, { description: raison });
    if (prevenir) setStep(2); else onClose();
  };
  if (step === 2) return (
    <DialogContent className="max-h-[85vh] max-w-3xl overflow-y-auto">
      <DialogHeader><DialogTitle>Emails aux sous-traitants consultés</DialogTitle></DialogHeader>
      <p className="text-sm text-muted-foreground">Brouillons à relire avant l'envoi. Rien ne part sans votre accord.</p>
      <div className="grid gap-3">
        {consultes.map((s) => <div key={s.id} className="space-y-2 rounded-lg border bg-surface p-3">
          <div className="flex items-center gap-2 text-sm font-medium"><Mail className="h-4 w-4 text-primary" />{s.nom}<span className="text-xs font-normal text-muted-foreground">{s.email}</span></div>
          <Textarea className="min-h-28 bg-background text-xs" defaultValue={`Bonjour,\n\nNous vous informons que notre offre pour le chantier ${dossier.nom} (offre ${dossier.numero}) n'a pas été retenue. Votre prix pour le lot ${s.lot} ne sera donc pas suivi d'une commande.\n\nMerci pour votre réponse et à bientôt sur un prochain dossier.\n\nBien à vous,\nPerrine – Derey`} />
        </div>)}
      </div>
      <DialogFooter><Button variant="outline" onClick={onClose}>Plus tard</Button><Button onClick={() => { toast.success(`${consultes.length} emails envoyés aux sous-traitants`); onClose(); }}><Send className="h-4 w-4" />Envoyer les {consultes.length} emails</Button></DialogFooter>
    </DialogContent>
  );
  return (
    <DialogContent className="max-w-md">
      <DialogHeader><DialogTitle>Offre refusée · {dossier.nom}</DialogTitle></DialogHeader>
      <div className="grid gap-4">
        <div className="grid gap-1.5"><Label htmlFor="raison-refus">Raison du refus</Label>
          <Select value={raison} onValueChange={setRaison}><SelectTrigger id="raison-refus"><SelectValue placeholder="Choisir une raison" /></SelectTrigger><SelectContent>{RAISONS_REFUS.map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent></Select></div>
        <label className="flex items-start gap-2 text-sm"><Checkbox className="mt-0.5" checked={prevenir} onCheckedChange={(c) => setPrevenir(c === true)} /><span>Préparer l'email aux sous-traitants consultés</span></label>
      </div>
      <DialogFooter><Button variant="outline" onClick={onClose}>Annuler</Button><Button onClick={confirmer}>Confirmer le refus</Button></DialogFooter>
    </DialogContent>
  );
}
