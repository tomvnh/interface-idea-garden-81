import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import { Ban, CalendarDays, History, Inbox, Mail, MoreHorizontal, Plus, Search, ShoppingCart, Trophy, XCircle } from "lucide-react";
import { toast } from "sonner";
import { AppShellAvatar, Proba } from "@/components/dossier/bits";
import { NewDossierDialog, type NewDossierMode } from "@/components/dossier/NewDossierDialog";
import { RefusDialog } from "@/components/dossier/RefusDialog";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { DEVISEURS, MONTANTS_DOSSIERS, PROGRESS, STATUTS_HISTORIQUE, STATUTS_KANBAN, USERS, type Dossier, type Statut } from "@/data/mock";
import { useStore } from "@/lib/store";
import { brouillons, lotsACommander } from "@/lib/commandes";
import { datePromiseUrgente, enCours, fmtMillions, STATUTS_EN_COURS, totalOffresEnvoyees } from "@/lib/dossiers";
import { daysUntil, fmtDate } from "@/lib/format";

export const Route = createFileRoute("/dossiers/")({
  head: () => ({ meta: [{ title: "Dossiers · Chiffrage Derey" }, { name: "description", content: "Suivi des demandes de prix, de la réception à l'envoi." }, { property: "og:title", content: "Dossiers · Chiffrage Derey" }, { property: "og:description", content: "Suivi des demandes de prix, de la réception à l'envoi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: DossiersPage,
});

function DossiersPage() {
  const all = useStore((s) => s.dossiers);
  const move = useStore((s) => s.moveDossier);
  const [q, setQ] = useState("");
  const [resp, setResp] = useState("tous");
  const [ech, setEch] = useState("toutes");
  const [hist, setHist] = useState(false);
  const [nouveau, setNouveau] = useState<NewDossierMode | null>(null);
  const [refus, setRefus] = useState<Dossier | null>(null);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const filtered = all.filter((d) =>
    (d.nom + d.numero + d.architecte).toLowerCase().includes(q.toLowerCase()) &&
    (resp === "tous" || d.resp === resp) &&
    (ech === "toutes" || !enCours(d) || (ech === "7" ? daysUntil(d.remise) < 7 : daysUntil(d.remise) < 30)));
  const colonnes = hist ? [...STATUTS_KANBAN, ...STATUTS_HISTORIQUE] : STATUTS_KANBAN;
  const totalEnvoyees = totalOffresEnvoyees(all, MONTANTS_DOSSIERS);

  const onEnd = (e: DragEndEvent) => {
    if (!e.over) return;
    const st = e.over.id as Statut; const d = all.find((x) => x.id === e.active.id);
    if (d && d.statut !== st) { move(d.id, st); toast.success(`${d.nom} déplacé vers « ${st} »`); }
  };

  return (
    <div>
      <PageHeader title="Dossiers" subtitle={`${all.filter(enCours).length} offres en cours`} actions={<><Button variant="outline" onClick={() => setNouveau("email")}><Mail className="h-4 w-4" />Depuis un email</Button><Button onClick={() => setNouveau("vide")}><Plus className="h-4 w-4" />Nouveau dossier</Button></>} />
      <div className="flex flex-wrap items-center gap-2 px-8 py-3">
        <div className="relative w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="bg-background pl-9" placeholder="Rechercher un chantier, un numéro, un architecte…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={resp} onValueChange={setResp}><SelectTrigger className="w-48 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Tous les deviseurs</SelectItem>{USERS.filter((u) => DEVISEURS.includes(u.id)).map((u) => <SelectItem key={u.id} value={u.id}>{u.nom} ({u.id})</SelectItem>)}</SelectContent></Select>
        <Select value={ech} onValueChange={setEch}><SelectTrigger className="w-48 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="toutes">Toutes les échéances</SelectItem><SelectItem value="7">Moins de 7 jours</SelectItem><SelectItem value="30">Moins de 30 jours</SelectItem></SelectContent></Select>
        <Button variant="outline" className="ml-auto" aria-pressed={hist} onClick={() => setHist(!hist)}><History className="h-4 w-4" />{hist ? "Masquer l'historique" : "Afficher l'historique"}</Button>
      </div>
      <DndContext id="dossiers-kanban" sensors={sensors} onDragEnd={onEnd}>
        <div className="overflow-x-auto px-8 pb-8"><div className="grid items-end gap-3" style={{ gridTemplateColumns: `repeat(${colonnes.length}, minmax(0, 1fr))`, minWidth: colonnes.length * 220 }}>
          {colonnes.map((st) => <Column key={st} statut={st} items={filtered.filter((d) => d.statut === st)} total={st === "Offre envoyée" ? totalEnvoyees : null} onRefus={setRefus} />)}
        </div></div>
      </DndContext>
      <NewDossierDialog mode={nouveau} onClose={() => setNouveau(null)} />
      <RefusDialog dossier={refus} onClose={() => setRefus(null)} />
    </div>
  );
}

function Column({ statut, items, total, onRefus }: { statut: Statut; items: Dossier[]; total: number | null; onRefus: (d: Dossier) => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: statut, disabled: !STATUTS_EN_COURS.includes(statut) });
  return (
    <div>
      {total != null && <div className="mb-1.5 px-1.5 text-sm font-semibold tabular-nums">{fmtMillions(total)} en cours</div>}
      <div ref={setNodeRef} className={`flex min-h-[70vh] flex-col rounded-lg border p-2 transition-colors ${isOver ? "border-primary bg-accent" : statut === "Chantier en cours" ? "bg-ok/5" : "bg-secondary/60"}`}>
        <div className="flex items-center justify-between px-1.5 pb-2 pt-1"><span className="text-sm font-medium">{statut}</span><span className="rounded-full bg-background px-2 text-xs text-muted-foreground">{items.length}</span></div>
        <div className="space-y-1.5">
          {items.map((d) => <Card key={d.id} d={d} onRefus={onRefus} />)}
          {items.length === 0 && <div className="flex flex-col items-center rounded-md border border-dashed py-6 text-xs text-muted-foreground"><Inbox className="mb-1 h-4 w-4" />Aucun dossier</div>}
        </div>
      </div>
    </div>
  );
}

function Card({ d, onRefus }: { d: Dossier; onRefus: (d: Dossier) => void }) {
  const nav = useNavigate();
  const actif = enCours(d);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: d.id, disabled: !actif });
  const ch = useStore((s) => s.chantiers.find((c) => c.dossierId === d.id));
  const commandes = useStore((s) => s.commandes);
  const gagne = d.statut === "Chantier en cours";
  const aCommander = gagne && ch ? lotsACommander(ch, commandes).length : 0;
  const nbBrouillons = gagne && ch ? brouillons(ch.id, commandes).length : 0;
  const urgent = datePromiseUrgente(d);
  const pct = PROGRESS[d.id] ?? 0;
  const open = () => {
    if (gagne && ch) void nav({ to: "/chantiers/$id", params: { id: ch.id }, search: { tab: "commandes" } });
    else void nav({ to: "/dossiers/$id", params: { id: d.id }, search: { tab: d.id === "rue-du-parc" ? "conversion" : "documents" } });
  };
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} style={{ transform: CSS.Translate.toString(transform) }} onClick={open} onKeyDown={(e) => { if (e.key === "Enter" && e.target === e.currentTarget) open(); }}
      className={`cursor-pointer rounded-lg border bg-card px-2.5 py-2 text-left transition hover:border-primary/50 ${isDragging ? "relative z-50 opacity-90 ring-2 ring-primary" : ""}`}>
      <div className="flex items-center gap-1.5"><div className="min-w-0 flex-1 truncate text-sm font-medium leading-5">{d.nom}</div>{actif && <StatutMenu d={d} onRefus={onRefus} />}<AppShellAvatar i={d.resp} /></div>
      <div className="truncate text-[11px] leading-4 text-muted-foreground"><span className="font-mono">{d.numero}</span> · {d.architecte}</div>
      <div className="mt-1 flex items-center justify-between gap-2 text-[11px] leading-4"><span className={`flex items-center gap-1 ${urgent ? "font-medium text-warn" : "text-muted-foreground"}`}><CalendarDays className="h-3 w-3" />{fmtDate(d.remise)}</span><Proba value={d.proba} /></div>
      {gagne
        ? <div className="mt-1 flex items-center gap-1 truncate text-[11px] leading-4 text-muted-foreground"><ShoppingCart className="h-3 w-3 shrink-0" />{aCommander > 0 ? `${aCommander} lot${aCommander > 1 ? "s" : ""} à commander` : "Tous les lots commandés"}{nbBrouillons > 0 && ` · ${nbBrouillons} brouillon${nbBrouillons > 1 ? "s" : ""}`}</div>
        : <div className="mt-1.5 flex items-center gap-2"><div className="h-1 flex-1 rounded-full bg-secondary"><div className="h-1 rounded-full bg-primary" style={{ width: `${pct}%` }} /></div><span className="w-8 text-right text-[10px] tabular-nums leading-3 text-muted-foreground">{pct} %</span></div>}
    </div>
  );
}

function StatutMenu({ d, onRefus }: { d: Dossier; onRefus: (d: Dossier) => void }) {
  const router = useRouter();
  const won = useStore((s) => s.markWon);
  const move = useStore((s) => s.moveDossier);
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  return (
    <div onPointerDown={stop} onClick={stop} onKeyDown={stop}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><button aria-label={`Changer le statut de ${d.nom}`} className="block rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"><MoreHorizontal className="h-4 w-4" /></button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => { move(d.id, "Dossier non suivi"); toast(`${d.nom} : dossier non suivi`); }}><Ban className="h-4 w-4 text-muted-foreground" />Ne pas suivre</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => { const id = won(d.id); if (id) toast.success("Chantier créé, prix figés", { description: d.nom, action: { label: "Ouvrir le chantier", onClick: () => void router.navigate({ to: "/chantiers/$id", params: { id }, search: { tab: "commandes" } }) } }); }}><Trophy className="h-4 w-4 text-ok" />Chantier en cours (gagné)</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => onRefus(d)}><XCircle className="h-4 w-4 text-bad" />Offre refusée</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
