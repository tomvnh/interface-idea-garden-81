import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, Phone, Search, Users } from "lucide-react";
import { EmptyState, PageHeader } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { SOUS_TRAITANTS } from "@/data/mock";
import { fmtEur } from "@/lib/format";

export const Route = createFileRoute("/sous-traitants")({
  head: () => ({ meta: [{ title: "Sous-traitants · Chiffrage Derey" }, { name: "description", content: "Carnet et historique des offres des sous-traitants de Derey." }, { property: "og:title", content: "Sous-traitants · Chiffrage Derey" }, { property: "og:description", content: "Carnet et historique des offres des sous-traitants de Derey." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});
const LOTS = Array.from(new Set(SOUS_TRAITANTS.map((s) => s.lot)));
type ST = (typeof SOUS_TRAITANTS)[number];
const DEMANDES: Record<string, { date: string; dossier: string }[]> = { s1: [{ date: "12/01/2027", dossier: "Rue du Parc" }, { date: "18/11/2026", dossier: "Clos des Érables" }], s2: [{ date: "08/12/2026", dossier: "Chemin du Moulin" }, { date: "22/09/2026", dossier: "Rue des Saules" }], s3: [{ date: "20/11/2026", dossier: "Place Verte" }, { date: "04/10/2026", dossier: "Rue Haute" }] };
const demandes = (s: ST) => DEMANDES[s.id] ?? [{ date: s.dernier, dossier: "Rue du Parc" }, { date: "16/09/2026", dossier: "Avenue des Tilleuls" }];

function Page() {
  const [q, setQ] = useState(""); const [lot, setLot] = useState("tous"); const [selected, setSelected] = useState<ST | null>(null);
  const rows = SOUS_TRAITANTS.filter((s) => (s.nom + s.email).toLowerCase().includes(q.toLowerCase()) && (lot === "tous" || s.lot === lot));
  return <div><PageHeader title="Sous-traitants" subtitle={`${SOUS_TRAITANTS.length} sociétés dans le carnet · cliquez pour voir les offres`} /><div className="space-y-3 px-8 py-6"><div className="flex gap-2"><div className="relative w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="bg-background pl-9" placeholder="Rechercher une société…" value={q} onChange={(e) => setQ(e.target.value)} /></div><Select value={lot} onValueChange={setLot}><SelectTrigger className="w-56 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Tous les lots</SelectItem>{LOTS.map((l) => <SelectItem key={l} value={l}>{l}</SelectItem>)}</SelectContent></Select></div>
    {rows.length === 0 ? <EmptyState icon={Users} title="Aucun sous-traitant" text="Aucune société ne correspond à cette recherche." /> : <div className="overflow-x-auto rounded-lg border bg-background"><table className="w-full text-sm"><thead className="bg-secondary text-left text-xs text-muted-foreground"><tr>{["Nom", "Lots", "Email", "Téléphone", "Note", "Dernières demandes de prix"].map((h) => <th key={h} className="px-4 py-2 font-medium">{h}</th>)}</tr></thead><tbody>{rows.map((s) => <tr key={s.id} onClick={() => setSelected(s)} className="cursor-pointer border-t hover:bg-accent/40"><td className="px-4 py-3 font-medium text-primary">{s.nom}</td><td className="px-4"><Badge variant="secondary">{s.lot}</Badge></td><td className="px-4">{s.email}</td><td className="px-4 tabular-nums">{s.tel}</td><td className="px-4 text-muted-foreground">{s.note || "—"}</td><td className="px-4"><div className="space-y-1">{demandes(s).map((d) => <div key={d.date} className="text-xs"><span className="tabular-nums text-muted-foreground">{d.date}</span> · {d.dossier}</div>)}</div></td></tr>)}</tbody></table></div>}</div>
    <Sheet open={!!selected} onOpenChange={(o) => !o && setSelected(null)}><SheetContent className="w-[560px] sm:max-w-[560px]">{selected && <><SheetHeader><SheetTitle>{selected.nom}</SheetTitle></SheetHeader><div className="mt-2 flex flex-wrap gap-2"><Badge variant="secondary">{selected.lot}</Badge><span className="flex items-center gap-1 text-xs text-muted-foreground"><Mail className="h-3 w-3" />{selected.email}</span><span className="flex items-center gap-1 text-xs text-muted-foreground"><Phone className="h-3 w-3" />{selected.tel}</span></div><div className="mt-6"><h3 className="text-sm font-semibold">Historique des offres</h3><div className="mt-3 space-y-3">{demandes(selected).map((d, i) => <div key={d.date} className="rounded-lg border bg-background p-4"><div className="flex items-center justify-between gap-3"><div><div className="font-medium">{d.dossier}</div><div className="mt-0.5 text-xs text-muted-foreground">Demande du {d.date} · {selected.lot}</div></div><Badge variant={i === 0 ? "ok" : "secondary"}>{i === 0 ? "Offre reçue" : "Archivée"}</Badge></div><div className="mt-3 flex items-end justify-between"><span className="text-xs text-muted-foreground">Offre_{selected.nom.replace(/ /g, "_")}_{d.date.slice(6)}.xlsx</span><span className="font-semibold tabular-nums">{fmtEur(28640 + selected.id.charCodeAt(1) * 137 + i * 4280)}</span></div></div>)}</div></div></>}</SheetContent></Sheet>
  </div>;
}
