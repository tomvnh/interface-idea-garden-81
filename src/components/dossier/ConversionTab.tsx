import { useState } from "react";
import { ArrowRight, Check, CheckCircle2, FileSpreadsheet, FolderCheck, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { LOTS } from "@/data/mock";
import { useLines, useStore } from "@/lib/store";

const CORRESPONDANCES = [
  { id: "num", source: "N°", cible: "N°", confiance: 99, options: ["N°", "Description", "Ignorer"] },
  { id: "designation", source: "Désignation", cible: "Description", confiance: 98, options: ["Description", "Commentaires internes", "Ignorer"] },
  { id: "unite", source: "U", cible: "Unité", confiance: 100, options: ["Unité", "Description", "Ignorer"] },
  { id: "qte", source: "Qté", cible: "Quantité", confiance: 100, options: ["Quantité", "Heures retenues", "Ignorer"] },
  { id: "obs", source: "Observations", cible: "Commentaires internes", confiance: 82, options: ["Commentaires internes", "Description", "Ignorer"] },
];

export function ConversionTab({ dossierId, nom, onValide }: { dossierId: string; nom: string; onValide: () => void }) {
  const lines = useLines(dossierId);
  const conversion = useStore((s) => s.conversions[dossierId]);
  const validate = useStore((s) => s.validateConversion);
  const [mapping, setMapping] = useState(Object.fromEntries(CORRESPONDANCES.map((c) => [c.id, c.cible])));
  const path = `Offres/${nom}/03 Bordereau/Bordereau_Derey_${nom.replace(/ /g, "_")}.xlsx`;

  const valider = () => {
    validate(dossierId, path);
    toast.success("Conversion validée", { description: "Le bordereau Derey a été créé dans SharePoint." });
    onValide();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-background px-4 py-3">
        <div><h2 className="text-sm font-semibold">Reprendre le bordereau de l'architecte dans le modèle Derey</h2><p className="mt-0.5 text-xs text-muted-foreground">Vérifiez les correspondances avant de créer le fichier Excel utilisé pour la rentabilité.</p></div>
        {conversion && <Badge variant="ok"><CheckCircle2 className="mr-1 h-3 w-3" />Conversion validée</Badge>}
      </div>
      <div className="grid items-start gap-4 xl:grid-cols-[minmax(360px,1.1fr)_minmax(330px,0.9fr)_300px]">
        <section className="min-w-0 overflow-hidden rounded-lg border bg-background">
          <div className="border-b px-4 py-3"><div className="flex items-center gap-2 text-sm font-semibold"><FileSpreadsheet className="h-4 w-4 text-ok" />Bordereau de l'architecte</div><div className="mt-1 text-xs text-muted-foreground">Metre_{nom.replace(/ /g, "_")}.xlsx · présentation d'origine</div></div>
          <div className="max-h-[590px] overflow-auto"><table className="w-full text-xs">
            <thead className="sticky top-0 bg-secondary text-left text-muted-foreground"><tr><th className="px-3 py-2 font-medium">N°</th><th className="px-3 py-2 font-medium">Désignation</th><th className="px-3 py-2 font-medium">U</th><th className="px-3 py-2 text-right font-medium">Qté</th></tr></thead>
            <tbody>{LOTS.map((lot) => <LotRows key={lot.num} lot={lot.num} nom={lot.nom} lines={lines.filter((l) => l.lot === lot.num)} />)}</tbody>
          </table></div>
        </section>

        <section className="rounded-lg border bg-background">
          <div className="border-b px-4 py-3"><div className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" />Correspondance proposée par l'IA</div><div className="mt-1 text-xs text-muted-foreground">Colonne architecte → colonne du modèle Derey</div></div>
          <div className="divide-y">{CORRESPONDANCES.map((c) => (
            <div key={c.id} className="grid grid-cols-[minmax(0,1fr)_20px_minmax(0,1fr)] items-center gap-2 px-4 py-3 text-sm">
              <div><div className="font-medium">{c.source}</div><Badge variant={c.confiance >= 90 ? "ok" : "warn"} className="mt-1">{c.confiance} % de confiance</Badge></div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
              <Select value={mapping[c.id] ?? c.cible} onValueChange={(v) => setMapping((m) => ({ ...m, [c.id]: v }))}><SelectTrigger className="h-8 w-full"><SelectValue /></SelectTrigger><SelectContent>{c.options.map((o) => <SelectItem key={o} value={o}>{o}</SelectItem>)}</SelectContent></Select>
            </div>
          ))}</div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-lg border bg-background p-4">
            <h3 className="text-sm font-semibold">Contrôle de la reprise</h3>
            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-center justify-between"><span>Lignes reprises</span><Badge variant="ok">15 sur 15</Badge></div>
              <div className="flex items-center justify-between"><span>Titres de lots</span><b>3</b></div>
              <div className="flex items-center justify-between"><span>Lignes ignorées</span><b>0</b></div>
            </div>
            <div className="mt-4 flex items-start gap-2 rounded-md bg-ok/10 p-3 text-xs text-ok"><Check className="mt-0.5 h-3.5 w-3.5 shrink-0" />Toutes les quantités et toutes les désignations ont été retrouvées.</div>
          </section>
          <section className="rounded-lg border bg-background p-4"><h3 className="text-sm font-semibold">Lignes non placées par l'IA</h3><p className="mt-2 text-sm text-muted-foreground">Aucune ligne à traiter manuellement.</p></section>
          {conversion ? <div className="rounded-lg border bg-ok/5 p-4 text-sm"><div className="flex items-center gap-2 font-medium text-ok"><FolderCheck className="h-4 w-4" />Fichier SharePoint créé</div><p className="mt-2 break-all text-xs text-muted-foreground">{conversion.path}</p><Button className="mt-3 w-full" variant="outline" onClick={onValide}>Ouvrir le bordereau</Button></div>
            : <Button className="w-full" size="lg" onClick={valider}><CheckCircle2 className="h-4 w-4" />Valider la conversion</Button>}
        </aside>
      </div>
    </div>
  );
}

function LotRows({ lot, nom, lines }: { lot: number; nom: string; lines: ReturnType<typeof useLines> }) {
  return <>
    <tr className="border-y bg-secondary/60 font-semibold"><td className="px-3 py-2">{lot}</td><td className="px-3 py-2" colSpan={3}>Lot {lot} – {nom}</td></tr>
    {lines.map((l) => <tr key={l.id} className="border-b last:border-0"><td className="px-3 py-2 font-mono text-[11px]">{l.id}</td><td className="px-3 py-2">{l.designation}</td><td className="px-3 py-2">{l.unite}</td><td className="px-3 py-2 text-right tabular-nums">{l.qte}</td></tr>)}
  </>;
}
