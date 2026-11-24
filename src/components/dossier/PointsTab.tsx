import { useState } from "react";
import { HelpCircle, Mail, SearchX, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { POINTS, type Dossier, type PointType } from "@/data/mock";
import { EmptyState } from "@/components/AppShell";

const META: Record<PointType, { icon: typeof HelpCircle; cls: string; v: "bad" | "warn" | "ai" }> = {
  Lacune: { icon: SearchX, cls: "border-l-bad", v: "bad" },
  "Point flou": { icon: TriangleAlert, cls: "border-l-warn", v: "warn" },
  "Question à l'architecte": { icon: HelpCircle, cls: "border-l-primary", v: "ai" },
};

export function PointsTab({ dossier }: { dossier: Dossier }) {
  const [open, setOpen] = useState(false);
  const qs = POINTS.filter((p) => p.type !== "Lacune" || true);
  const body = `Bonjour,\n\nDans le cadre de notre offre pour le chantier ${dossier.nom}, nous aurions besoin de quelques précisions :\n\n${qs.map((p, i) => `${i + 1}. ${p.texte} (${p.ref})`).join("\n")}\n\nMerci d'avance pour votre retour.\n\nBien à vous,\nBenoît\nDerey`;
  const [text, setText] = useState(body);
  if (dossier.points === 0 && dossier.etape === "Nouveau") return <EmptyState icon={HelpCircle} title="Aucun point d'attention pour l'instant" text="Déposez le métré et le cahier des charges : l'IA relèvera les lacunes et les questions à poser." />;
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between"><p className="text-sm text-muted-foreground">{POINTS.length} points relevés en comparant le métré et le cahier des charges.</p><Button onClick={() => { setText(body); setOpen(true); }}><Mail className="h-4 w-4" />Préparer l'email à l'architecte</Button></div>
      {(Object.keys(META) as PointType[]).map((t) => { const items = POINTS.filter((p) => p.type === t); const M = META[t]; return (
        <div key={t}>
          <div className="mb-2 flex items-center gap-2 text-sm font-medium"><M.icon className="h-4 w-4" />{t}<span className="text-muted-foreground">({items.length})</span></div>
          <div className="grid gap-2 md:grid-cols-2">
            {items.map((p) => <div key={p.id} className={`rounded-lg border border-l-4 bg-background p-4 ${M.cls}`}><Badge variant={M.v}>{p.ref}</Badge><p className="mt-2 text-sm">{p.texte}</p></div>)}
          </div>
        </div>
      ); })}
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
