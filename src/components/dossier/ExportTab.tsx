import { useState } from "react";
import { Download, FileSpreadsheet, Send } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";

const VERSIONS = [
  { v: "v3", date: "12/02/2027 16:40", auteur: "VD", note: "Offre Alu Concept intégrée" },
  { v: "v2", date: "09/02/2027 11:15", auteur: "VD", note: "Chiffrage IA complet" },
  { v: "v1", date: "04/02/2027 09:02", auteur: "IA", note: "Première lecture du métré" },
];
const ROWS = [
  { id: "a", code: "MAC-014", des: "Blocs béton 14 cm", type: "Prix modifié", ancien: "62,00 €", nouveau: "63,24 €" },
  { id: "b", code: "PLA-015", des: "Faux plafond acoustique", type: "Nouveau", ancien: "—", nouveau: "68,00 €" },
  { id: "c", code: "MEN-030", des: "Porte d'entrée aluminium", type: "Prix modifié", ancien: "2 750,00 €", nouveau: "2 850,00 €" },
  { id: "d", code: "CAR-060", des: "Carrelage de sol 60 × 60", type: "Prix modifié", ancien: "58,00 €", nouveau: "61,50 €" },
];

export function ExportTab({ nom }: { nom: string }) {
  const [sel, setSel] = useState<string[]>(ROWS.map((r) => r.id));
  const [sent, setSent] = useState(false);
  return (
    <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
      <div className="space-y-4">
        <div className="rounded-lg border bg-background">
          <div className="border-b px-4 py-3 text-sm font-medium">Versions</div>
          {VERSIONS.map((v) => <div key={v.v} className="flex items-center gap-3 border-b px-4 py-3 text-sm last:border-b-0"><FileSpreadsheet className="h-4 w-4 text-ok" /><div className="flex-1"><div className="font-medium">{v.v} · {v.note}</div><div className="text-xs text-muted-foreground">{v.date} · {v.auteur}</div></div></div>)}
        </div>
        <Button className="w-full" variant="outline" onClick={() => toast.success(`Metre_${nom.replace(/ /g, "_")}_travail.xlsx téléchargé`)}><Download className="h-4 w-4" />Télécharger l'Excel de travail</Button>
        <Button className="w-full" onClick={() => toast.success("Colonnes de travail retirées, fichier prêt à envoyer")}><Download className="h-4 w-4" />Télécharger la version pour l'architecte</Button>
      </div>
      <div className="rounded-lg border bg-background">
        <div className="flex items-center justify-between border-b px-4 py-3"><div className="text-sm font-medium">Prix à verser dans la Bible</div><Button size="sm" disabled={!sel.length || sent} onClick={() => { setSent(true); toast.success(`${sel.length} prix envoyés à la validation de Benoît`); }}><Send className="h-4 w-4" />{sent ? "Envoyé à la validation" : "Envoyer à la validation"}</Button></div>
        <table className="w-full text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr className="border-b"><th className="w-10 px-4 py-2" /><th className="py-2">Code</th><th>Désignation</th><th>Type</th><th className="text-right">Ancienne valeur</th><th className="px-4 text-right">Nouvelle valeur</th></tr></thead>
          <tbody>{ROWS.map((r) => <tr key={r.id} className="border-b last:border-b-0">
            <td className="px-4 py-2.5"><Checkbox checked={sel.includes(r.id)} onCheckedChange={(c) => setSel((s) => (c ? [...s, r.id] : s.filter((x) => x !== r.id)))} /></td>
            <td className="font-mono text-xs">{r.code}</td><td>{r.des}</td><td><Badge variant={r.type === "Nouveau" ? "ai" : "warn"}>{r.type}</Badge></td>
            <td className="text-right tabular-nums text-muted-foreground line-through">{r.ancien}</td><td className="px-4 text-right font-medium tabular-nums">{r.nouveau}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
