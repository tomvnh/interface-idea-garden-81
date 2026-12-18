import { useState } from "react";
import { ChevronRight, HelpCircle, Mail, SearchX, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { POINTS, type Dossier, type PointType } from "@/data/mock";
import { EmptyState } from "@/components/AppShell";
import { useStore } from "@/lib/store";

const AUCUN: string[] = [];

const META: Record<PointType, { icon: typeof HelpCircle; cls: string; v: "bad" | "warn" | "ai" }> = {
  Lacune: { icon: SearchX, cls: "border-l-bad", v: "bad" },
  "Point flou": { icon: TriangleAlert, cls: "border-l-warn", v: "warn" },
  "Question à l'architecte": { icon: HelpCircle, cls: "border-l-primary", v: "ai" },
};

export function PointsTab({ dossier }: { dossier: Dossier }) {
  const [open, setOpen] = useState(false);
  const traites = useStore((s) => s.pointsTraites[dossier.id] ?? AUCUN); const toggle = useStore((s) => s.togglePointTraite);
  const qs = POINTS.filter((p) => !traites.includes(p.id)); const faits = POINTS.filter((p) => traites.includes(p.id));
  const body = `Bonjour,\n\nDans le cadre de notre offre pour le chantier ${dossier.nom}, nous aurions besoin de quelques précisions :\n\n${qs.map((p, i) => `${i + 1}. ${p.texte} (${p.ref})`).join("\n")}\n\nMerci d'avance pour votre retour.\n\nBien à vous,\nBenoît\nDerey`;
  const [text, setText] = useState(body);
  if (dossier.points === 0 && dossier.etape === "À lancer") return <EmptyState icon={HelpCircle} title="Aucun point d'attention pour l'instant" text="Déposez le métré et le cahier des charges : l'IA relèvera les lacunes et les questions à poser." />;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{qs.length} point{qs.length > 1 ? "s" : ""} à traiter sur {POINTS.length} relevés en comparant le métré et le cahier des charges.</p><Button onClick={() => { setText(body); setOpen(true); }}><Mail className="h-4 w-4" />Préparer l'email à l'architecte</Button></div>
      {(Object.keys(META) as PointType[]).map((t) => { const items = qs.filter((p) => p.type === t); const M = META[t]; if (items.length === 0) return null; return (
        <div key={t}>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium"><M.icon className="h-4 w-4" />{t}<span className="text-muted-foreground">({items.length})</span></div>
          <div className="grid gap-2 md:grid-cols-2">
            {items.map((p) => <div key={p.id} className={`rounded-lg border border-l-4 bg-background p-4 ${M.cls}`}><div className="flex items-center justify-between gap-2"><Badge variant={M.v}>{p.ref}</Badge><label className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground"><Checkbox checked={false} onCheckedChange={() => toggle(dossier.id, p.id)} />Traité</label></div><p className="mt-2 text-sm">{p.texte}</p></div>)}
          </div>
        </div>
      ); })}
      {qs.length === 0 && <div className="rounded-lg border border-dashed bg-background p-6 text-center text-sm text-muted-foreground">Tous les points sont traités.</div>}
      <details className="group rounded-lg border bg-background">
        <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm font-medium"><ChevronRight className="h-4 w-4 transition-transform group-open:rotate-90" />Points traités ({faits.length})</summary>
        <div className="grid gap-2 border-t p-4 md:grid-cols-2">
          {faits.length === 0 && <p className="text-sm text-muted-foreground">Aucun point traité pour l'instant.</p>}
          {faits.map((p) => <div key={p.id} className="rounded-lg border bg-surface p-4 text-muted-foreground"><div className="flex items-center justify-between gap-2"><Badge variant="secondary">{p.type} · {p.ref}</Badge><label className="flex cursor-pointer items-center gap-1.5 text-xs"><Checkbox checked onCheckedChange={() => toggle(dossier.id, p.id)} />Traité</label></div><p className="mt-2 text-sm line-through">{p.texte}</p></div>)}
        </div>
      </details>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader><DialogTitle>Email à {dossier.architecte}</DialogTitle></DialogHeader>
          <Input defaultValue={`Questions – offre ${dossier.nom}`} />
          <Textarea className="min-h-72 text-sm" value={text} onChange={(e) => setText(e.target.value)} />
          <DialogFooter><Button variant="outline" onClick={() => { navigator.clipboard?.writeText(text); toast.success("Texte copié"); }}>Copier</Button><Button onClick={() => { setOpen(false); toast.success("Email envoyé à l'architecte"); }}>Envoyer</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
