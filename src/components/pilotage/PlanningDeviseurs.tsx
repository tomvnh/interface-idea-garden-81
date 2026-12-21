import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { CalendarPlus } from "lucide-react";
import { toast } from "sonner";
import { AppShellAvatar } from "@/components/dossier/bits";
import { Section } from "@/components/pilotage/ui";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DEMO_TODAY, DEVISEURS, USERS } from "@/data/mock";
import { fmtDate } from "@/lib/format";
import { enCouloirs, finPlacement, lundi, prochaineSemainePromettable, semainesDepuis } from "@/lib/planning";
import { useStore } from "@/lib/store";

const NB_SEMAINES = 10;
const SEMAINE_COURANTE = lundi(DEMO_TODAY);
const SEMAINES = semainesDepuis(SEMAINE_COURANTE, NB_SEMAINES);
const court = (iso: string) => fmtDate(iso).slice(0, 5);
const COLS = { gridTemplateColumns: `repeat(${NB_SEMAINES}, minmax(0, 1fr))` };

export function PlanningDeviseurs() {
  const planning = useStore((s) => s.planning);
  const dossiers = useStore((s) => s.dossiers);
  const [open, setOpen] = useState(false);
  return (
    <div className="space-y-5">
      <Section title="Planning des deviseurs" right={<div className="flex items-center gap-3"><span className="hidden text-xs text-muted-foreground lg:inline">Saisie manuelle : les offres sont placées à la main, sans IA</span><Button size="sm" onClick={() => setOpen(true)}><CalendarPlus className="h-4 w-4" />Placer une offre</Button></div>}>
        <div className="overflow-x-auto"><div className="min-w-[860px]">
          <div className="grid grid-cols-[200px_minmax(0,1fr)] border-b bg-secondary/40 text-xs font-medium text-muted-foreground">
            <div className="px-4 py-2">Deviseur</div>
            <div className="grid" style={COLS}>{SEMAINES.map((s, i) => <div key={s} className={`border-l px-2 py-2 ${i === 0 ? "text-foreground" : ""}`}>Sem. du {court(s)}</div>)}</div>
          </div>
          {DEVISEURS.map((id) => {
            const u = USERS.find((x) => x.id === id);
            const bars = enCouloirs(planning.filter((p) => p.deviseur === id));
            const libre = prochaineSemainePromettable(planning, id, SEMAINE_COURANTE);
            return (
              <div key={id} className="grid grid-cols-[200px_minmax(0,1fr)] border-b last:border-0" data-testid={`planning-${id}`}>
                <div className="px-4 py-3"><div className="flex items-center gap-2 text-sm font-medium"><AppShellAvatar i={id} />{u?.nom}</div><p className="mt-2 text-xs text-muted-foreground">Prochaine date promettable :<b className="block text-foreground">semaine du {fmtDate(libre)}</b></p></div>
                <div className="relative">
                  <div className="absolute inset-0 grid" style={COLS}>{SEMAINES.map((s) => <div key={s} className="border-l" />)}</div>
                  <div className="relative grid min-h-16 auto-rows-[30px] gap-y-1 py-2" style={COLS}>
                    {bars.map((p) => {
                      const d = dossiers.find((x) => x.id === p.dossierId);
                      const start = Math.max(SEMAINES.indexOf(p.debut), 0);
                      const end = Math.min(SEMAINES.findIndex((s) => s >= finPlacement(p)) < 0 ? NB_SEMAINES : SEMAINES.findIndex((s) => s >= finPlacement(p)), NB_SEMAINES);
                      if (!d || p.debut > SEMAINES[NB_SEMAINES - 1]! || finPlacement(p) <= SEMAINE_COURANTE || end <= start) return null;
                      return <Link key={p.id} to="/dossiers/$id" params={{ id: d.id }} search={{ tab: "documents" }} title={`${d.nom} · du ${fmtDate(p.debut)}, ${p.semaines} semaine(s) · date promise ${fmtDate(d.remise)}`} className="mx-1 flex items-center truncate rounded-md border border-primary/30 bg-accent px-2 text-xs font-medium text-accent-foreground hover:border-primary" style={{ gridColumn: `${start + 1} / ${end + 1}`, gridRow: p.couloir + 1 }}><span className="truncate">{d.nom}</span></Link>;
                    })}
                  </div>
                </div>
              </div>);
          })}
        </div></div>
      </Section>
      <PlacerDialog open={open} onClose={() => setOpen(false)} />
    </div>
  );
}

function PlacerDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dossiers = useStore((s) => s.dossiers).filter((d) => d.statut === "Dossier archi en cours" || d.statut === "Offre à faire");
  const placer = useStore((s) => s.placerOffre);
  const [dossierId, setDossierId] = useState("");
  const [deviseur, setDeviseur] = useState("");
  const [debut, setDebut] = useState(SEMAINE_COURANTE);
  const [duree, setDuree] = useState(1);
  const d = dossiers.find((x) => x.id === dossierId);
  const qui = deviseur || d?.resp || "";
  const valider = () => {
    if (!d || !qui) return;
    placer({ dossierId: d.id, deviseur: qui, debut, semaines: Math.min(Math.max(Math.round(duree) || 1, 1), NB_SEMAINES) });
    toast.success("Offre placée dans le planning", { description: `${d.nom} · ${USERS.find((u) => u.id === qui)?.nom} · semaine du ${fmtDate(debut)}` });
    setDossierId(""); setDeviseur(""); setDuree(1); onClose();
  };
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader><DialogTitle>Placer une offre</DialogTitle></DialogHeader>
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5 sm:col-span-2"><Label id="pl-offre">Offre</Label><Select value={dossierId} onValueChange={(v) => { setDossierId(v); setDeviseur(""); }}><SelectTrigger aria-labelledby="pl-offre"><SelectValue placeholder="Choisir une offre à faire" /></SelectTrigger><SelectContent>{dossiers.map((x) => <SelectItem key={x.id} value={x.id}>{x.numero} · {x.nom} · promise le {fmtDate(x.remise)}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid gap-1.5"><Label id="pl-dev">Deviseur</Label><Select value={qui} onValueChange={setDeviseur}><SelectTrigger aria-labelledby="pl-dev"><SelectValue placeholder="Choisir" /></SelectTrigger><SelectContent>{DEVISEURS.map((id) => <SelectItem key={id} value={id}>{USERS.find((u) => u.id === id)?.nom}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid gap-1.5"><Label id="pl-debut">Début</Label><Select value={debut} onValueChange={setDebut}><SelectTrigger aria-labelledby="pl-debut"><SelectValue /></SelectTrigger><SelectContent>{SEMAINES.map((s) => <SelectItem key={s} value={s}>Semaine du {fmtDate(s)}</SelectItem>)}</SelectContent></Select></div>
          <div className="grid gap-1.5"><Label htmlFor="pl-duree">Durée en semaines</Label><Input id="pl-duree" type="number" min={1} max={NB_SEMAINES} value={duree} onChange={(e) => setDuree(Number(e.target.value))} /></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={onClose}>Annuler</Button><Button disabled={!d || !qui} onClick={valider}>Placer l'offre</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
