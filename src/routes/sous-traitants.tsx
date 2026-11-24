import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Search, Users } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/AppShell";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SOUS_TRAITANTS } from "@/data/mock";

export const Route = createFileRoute("/sous-traitants")({
  head: () => ({ meta: [{ title: "Sous-traitants · Chiffrage Derey" }, { name: "description", content: "Carnet des sous-traitants de Derey, par lot." }, { property: "og:title", content: "Sous-traitants · Chiffrage Derey" }, { property: "og:description", content: "Carnet des sous-traitants de Derey, par lot." }] }),
  component: Page,
});
const LOTS = Array.from(new Set(SOUS_TRAITANTS.map((s) => s.lot)));

function Page() {
  const [q, setQ] = useState(""); const [lot, setLot] = useState("tous");
  const rows = SOUS_TRAITANTS.filter((s) => (s.nom + s.email).toLowerCase().includes(q.toLowerCase()) && (lot === "tous" || s.lot === lot));
  return (
    <div>
      <PageHeader title="Sous-traitants" subtitle={`${SOUS_TRAITANTS.length} sociétés dans le carnet`} />
      <div className="space-y-3 px-8 py-6">
        <div className="flex gap-2"><div className="relative w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="bg-background pl-9" placeholder="Rechercher une société…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select value={lot} onValueChange={setLot}><SelectTrigger className="w-56 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Tous les lots</SelectItem>{LOTS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent></Select></div>
        {rows.length === 0 ? <EmptyState icon={Users} title="Aucun sous-traitant" text="Aucune société ne correspond à cette recherche." /> : (
        <div className="overflow-hidden rounded-lg border bg-background"><table className="w-full text-sm">
          <thead className="bg-secondary text-left text-xs text-muted-foreground"><tr>{["Nom", "Lot", "Email", "Téléphone", "Note interne", "Dernier prix demandé"].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead>
          <tbody>{rows.map((s) => <tr key={s.id} className="border-t"><td className="px-4 py-2.5 font-medium">{s.nom}</td><td className="px-4">{s.lot}</td><td className="px-4 text-primary">{s.email}</td><td className="px-4 tabular-nums">{s.tel}</td><td className="px-4 text-muted-foreground">{s.note || "—"}</td><td className="px-4">{s.dernier}</td></tr>)}</tbody>
        </table></div>)}
      </div>
    </div>
  );
}
