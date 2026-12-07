import { createFileRoute, useNavigate, useRouter } from "@tanstack/react-router";
import { DndContext, PointerSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { useState } from "react";
import { AlertTriangle, FilePen, MoreHorizontal, ShoppingCart, Trophy, XCircle, CalendarDays, FileQuestion, Inbox, Mail, Plus, Search, Upload } from "lucide-react";
import { toast } from "sonner";
import { AppShellAvatar } from "@/components/dossier/bits";
import { PageHeader } from "@/components/AppShell";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ETAPES, PROGRESS, USERS, type Dossier, type Etape } from "@/data/mock";
import { useStore } from "@/lib/store";
import { brouillons, lotsACommander } from "@/lib/commandes";
import { daysUntil, fmtDate } from "@/lib/format";

export const Route = createFileRoute("/dossiers/")({
  head: () => ({ meta: [{ title: "Dossiers · Chiffrage Derey" }, { name: "description", content: "Suivi des demandes de prix, de la réception à l'envoi." }, { property: "og:title", content: "Dossiers · Chiffrage Derey" }, { property: "og:description", content: "Suivi des demandes de prix, de la réception à l'envoi." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: DossiersPage,
});

function DossiersPage() {
  const all = useStore((s) => s.dossiers);
  const dossiers = all.filter((d) => !d.statut);
  const gagnes = all.filter((d) => d.statut === "gagne");
  const move = useStore((s) => s.moveDossier);
  const [q, setQ] = useState("");
  const [resp, setResp] = useState("tous");
  const [ech, setEch] = useState("toutes");
  const [open, setOpen] = useState(false);
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));

  const filtered = dossiers.filter((d) =>
    (d.nom + d.architecte).toLowerCase().includes(q.toLowerCase()) &&
    (resp === "tous" || d.resp === resp) &&
    (ech === "toutes" || (ech === "7" ? daysUntil(d.remise) < 7 : daysUntil(d.remise) < 30)));

  const onEnd = (e: DragEndEvent) => {
    if (e.over && e.over.id !== GAGNE) { const et = e.over.id as Etape; const d = dossiers.find((x) => x.id === e.active.id); if (d && d.etape !== et) { move(d.id, et); toast.success(`${d.nom} déplacé vers « ${et} »`); } }
  };

  return (
    <div>
      <PageHeader title="Dossiers" subtitle={`${dossiers.length} demandes de prix en cours`} actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" />Nouveau dossier</Button>} />
      <div className="flex flex-wrap items-center gap-2 px-8 py-4">
        <div className="relative w-72"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="bg-background pl-9" placeholder="Rechercher un chantier, un architecte…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select value={resp} onValueChange={setResp}><SelectTrigger className="w-48 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="tous">Tous les responsables</SelectItem>{USERS.map((u) => <SelectItem key={u.id} value={u.id}>{u.nom} ({u.id})</SelectItem>)}</SelectContent></Select>
        <Select value={ech} onValueChange={setEch}><SelectTrigger className="w-48 bg-background"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="toutes">Toutes les échéances</SelectItem><SelectItem value="7">Moins de 7 jours</SelectItem><SelectItem value="30">Moins de 30 jours</SelectItem></SelectContent></Select>
      </div>
      <DndContext id="dossiers-kanban" sensors={sensors} onDragEnd={onEnd}>
        <div className="overflow-x-auto px-8 pb-8"><div className="grid grid-cols-7 gap-3" style={{ minWidth: 1400 }}>
          {ETAPES.map((et) => <Column key={et} etape={et} items={filtered.filter((d) => d.etape === et)} />)}
          <Column etape={GAGNE} items={gagnes.filter((d) => (d.nom + d.architecte).toLowerCase().includes(q.toLowerCase()) && (resp === "tous" || d.resp === resp))} />
        </div></div>
      </DndContext>
      <NewDossierDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

const GAGNE = "Gagné";

function Column({ etape, items }: { etape: Etape | typeof GAGNE; items: Dossier[] }) {
  const { setNodeRef, isOver } = useDroppable({ id: etape, disabled: etape === GAGNE });
  return (
    <div ref={setNodeRef} className={`flex min-h-[60vh] flex-col rounded-lg border p-2 transition-colors ${isOver ? "border-primary bg-accent" : etape === GAGNE ? "bg-ok/5" : "bg-secondary/60"}`}>
      <div className="flex items-center justify-between px-1.5 pb-2 pt-1"><span className="text-sm font-medium">{etape}</span><span className="rounded-full bg-background px-2 text-xs text-muted-foreground">{items.length}</span></div>
      <div className="space-y-2">
        {items.map((d) => (d.statut === "gagne" ? <WonCard key={d.id} d={d} /> : <Card key={d.id} d={d} />))}
        {items.length === 0 && <div className="flex flex-col items-center rounded-md border border-dashed py-6 text-xs text-muted-foreground"><Inbox className="mb-1 h-4 w-4" />Aucun dossier</div>}
      </div>
    </div>
  );
}

function Card({ d }: { d: Dossier }) {
  const nav = useNavigate();
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: d.id });
  const days = daysUntil(d.remise);
  const urgent = days < 7 && d.etape !== "Envoyé";
  const pct = PROGRESS[d.id] ?? 0;
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} style={{ transform: CSS.Translate.toString(transform) }}
      onClick={() => nav({ to: "/dossiers/$id", params: { id: d.id }, search: { tab: d.id === "rue-du-parc" ? "conversion" : "documents" } })}
      className={`cursor-pointer rounded-lg border bg-card p-3 text-left transition hover:border-primary/50 ${isDragging ? "z-50 opacity-90 ring-2 ring-primary" : ""}`}>
      <div className="flex items-start justify-between gap-2"><div className="font-medium leading-tight">{d.nom}</div><div className="flex items-center gap-1">{d.etape === "Envoyé" && <IssueMenu d={d} />}<AppShellAvatar i={d.resp} /></div></div>
      <div className="mt-0.5 text-xs text-muted-foreground">{d.architecte}</div>
      <div className={`mt-2 flex items-center gap-1 text-xs ${urgent ? "font-medium text-warn" : "text-muted-foreground"}`}><CalendarDays className="h-3.5 w-3.5" />Remise le {fmtDate(d.remise)}</div>
      <div className="mt-2.5"><div className="mb-1 flex justify-between text-[11px] text-muted-foreground"><span>Lignes chiffrées</span><span>{pct} %</span></div><div className="h-1.5 rounded-full bg-secondary"><div className="h-1.5 rounded-full bg-primary" style={{ width: `${pct}%` }} /></div></div>
      {(d.offresAttendues > 0 || d.points > 0 || d.sansRef > 0) && (
        <div className="mt-2.5 flex flex-wrap gap-1">
          {d.offresAttendues > 0 && <Badge variant="ai"><Mail className="mr-1 h-3 w-3" />{d.offresAttendues} offre{d.offresAttendues > 1 ? "s" : ""} attendue{d.offresAttendues > 1 ? "s" : ""}</Badge>}
          {d.points > 0 && <Badge variant="warn"><AlertTriangle className="mr-1 h-3 w-3" />{d.points} point{d.points > 1 ? "s" : ""} d'attention</Badge>}
          {d.sansRef > 0 && <Badge variant="bad"><FileQuestion className="mr-1 h-3 w-3" />{d.sansRef} ligne{d.sansRef > 1 ? "s" : ""} sans référence</Badge>}
        </div>
      )}
    </div>
  );
}

function WonCard({ d }: { d: Dossier }) {
  const nav = useNavigate();
  const ch = useStore((s) => s.chantiers.find((c) => c.dossierId === d.id));
  const commandes = useStore((s) => s.commandes);
  const aCommander = ch ? lotsACommander(ch, commandes).length : 0;
  const nbBrouillons = ch ? brouillons(ch.id, commandes).length : 0;
  const open = () => { if (ch) void nav({ to: "/chantiers/$id", params: { id: ch.id }, search: { tab: "commandes" } }); };
  return (
    <div role="link" tabIndex={0} onClick={open} onKeyDown={(e) => { if (e.key === "Enter") open(); }}
      className="cursor-pointer rounded-lg border bg-card p-3 text-left transition hover:border-primary/50">
      <div className="flex items-start justify-between gap-2"><div className="font-medium leading-tight">{d.nom}</div><AppShellAvatar i={d.resp} /></div>
      <div className="mt-0.5 text-xs text-muted-foreground">{d.architecte}</div>
      {ch && <div className="mt-2 flex items-center gap-1 text-xs text-muted-foreground"><CalendarDays className="h-3.5 w-3.5" />Démarrage le {fmtDate(ch.demarrage)}</div>}
      <div className="mt-2.5 flex flex-wrap gap-1">
        {aCommander > 0 ? <Badge variant="warn"><ShoppingCart className="mr-1 h-3 w-3" />{aCommander} lot{aCommander > 1 ? "s" : ""} à commander</Badge> : <Badge variant="ok">Tous les lots commandés</Badge>}
        {nbBrouillons > 0 && <Badge variant="secondary"><FilePen className="mr-1 h-3 w-3" />{nbBrouillons} brouillon{nbBrouillons > 1 ? "s" : ""}</Badge>}
      </div>
    </div>
  );
}

function IssueMenu({ d }: { d: Dossier }) {
  const router = useRouter();
  const won = useStore((s) => s.markWon);
  const lost = useStore((s) => s.markLost);
  const stop = (e: { stopPropagation: () => void }) => e.stopPropagation();
  return (
    <div onPointerDown={stop} onClick={stop} onKeyDown={stop}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild><button aria-label="Issue du devis" className="rounded p-0.5 text-muted-foreground hover:bg-secondary hover:text-foreground"><MoreHorizontal className="h-4 w-4" /></button></DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={() => { const id = won(d.id); if (id) toast.success("Chantier créé, prix figés", { description: d.nom, action: { label: "Ouvrir le chantier", onClick: () => void router.navigate({ to: "/chantiers/$id", params: { id }, search: { tab: "commandes" } }) } }); }}><Trophy className="h-4 w-4 text-ok" />Marquer gagné</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => { lost(d.id); toast(`${d.nom} marqué perdu`); }}><XCircle className="h-4 w-4 text-bad" />Marquer perdu</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

function NewDossierDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const add = useStore((s) => s.addDossier);
  const nav = useNavigate();
  const [nom, setNom] = useState(""); const [arch, setArch] = useState(""); const [date, setDate] = useState("2027-03-19"); const [resp, setResp] = useState("BV");
  const [files, setFiles] = useState<string[]>([]);
  const submit = () => {
    if (!nom.trim()) { toast.error("Indiquez le nom du chantier"); return; }
    const id = add({ nom: nom.trim(), architecte: arch.trim() || "Architecte à préciser", remise: date, resp });
    onOpenChange(false); setNom(""); setArch(""); setFiles([]);
    nav({ to: "/dossiers/$id", params: { id }, search: { tab: "documents" } });
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>Nouveau dossier</DialogTitle></DialogHeader>
        <div className="grid gap-4">
          <div className="grid gap-1.5"><Label>Nom du chantier</Label><Input placeholder="Ex. Rue des Tilleuls" value={nom} onChange={(e) => setNom(e.target.value)} /></div>
          <div className="grid gap-1.5"><Label>Architecte</Label><Input placeholder="Ex. Atelier Lignes" value={arch} onChange={(e) => setArch(e.target.value)} /></div>
          <div className="grid grid-cols-2 gap-3">
            <div className="grid gap-1.5"><Label>Date de remise</Label><Input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
            <div className="grid gap-1.5"><Label>Responsable</Label><Select value={resp} onValueChange={setResp}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{USERS.map((u) => <SelectItem key={u.id} value={u.id}>{u.nom} ({u.id})</SelectItem>)}</SelectContent></Select></div>
          </div>
          <label className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed bg-surface px-4 py-6 text-center text-sm hover:border-primary">
            <Upload className="mb-2 h-5 w-5 text-primary" /><span className="font-medium">Déposez le métré Excel, le cahier des charges PDF et les plans</span><span className="text-xs text-muted-foreground">ou cliquez pour parcourir</span>
            <input type="file" multiple className="hidden" onChange={(e) => setFiles(Array.from(e.target.files ?? []).map((f) => f.name))} />
            {files.length > 0 && <div className="mt-3 flex flex-wrap justify-center gap-1">{files.map((f) => <Badge key={f} variant="secondary">{f}</Badge>)}</div>}
          </label>
        </div>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button><Button onClick={submit}>Créer le dossier</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
