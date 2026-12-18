import { useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Paperclip, Plus, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { CONCURRENTS, DEVISEURS, EXERCICE_OFFRES, NATURES, USERS, type Statut } from "@/data/mock";
import { prochainNumero } from "@/lib/dossiers";
import { useStore } from "@/lib/store";
import { Proba } from "./bits";

export type NewDossierMode = "vide" | "email";
type Form = { nom: string; adresse: string; client: string; architecte: string; nature: string; recuLe: string; souhaitee: string; remise: string; demarrage: string; resp: string; concurrents: string[]; proba: 1 | 2 | 3; commentaire: string; statut: Statut };
const VIDE: Form = { nom: "", adresse: "", client: "", architecte: "", nature: "", recuLe: "2027-02-13", souhaitee: "", remise: "", demarrage: "", resp: "BV", concurrents: [], proba: 2, commentaire: "", statut: "Offre à faire" };
/** Champs trouvés par l'IA dans l'email d'exemple. */
const EMAIL_FORM: Form = { ...VIDE, adresse: "Rue des Tilleuls 14, 7000 Mons", architecte: "Atelier Lignes", nature: "extension - rénovation", recuLe: "2027-02-12", souhaitee: "2027-03-12" };
const TROUVES = ["adresse", "architecte", "nature", "souhaitee"];
const EMAIL = { objet: "Demande de prix – extension et rénovation, rue des Tilleuls 14 à Mons", de: "Claire Lambotte <c.lambotte@atelier-lignes.exemple.be>", date: "12/02/2027 09:14", pj: ["Metre_Tilleuls_14.xlsx", "CSC_Tilleuls_14.pdf"],
  texte: "Bonjour Benoît,\n\nNous lançons la consultation pour l'extension et la rénovation d'une maison unifamiliale, rue des Tilleuls 14 à 7000 Mons.\n\nVous trouverez en pièces jointes le métré et le cahier des charges. Pourriez-vous nous remettre votre offre pour le 12 mars 2027 ?\n\nLes maîtres d'ouvrage souhaitent démarrer les travaux avant l'été.\n\nBien à vous,\nClaire Lambotte\nAtelier Lignes" };

export function NewDossierDialog({ mode, onClose }: { mode: NewDossierMode | null; onClose: () => void }) {
  return <Dialog open={!!mode} onOpenChange={(o) => { if (!o) onClose(); }}>{mode && <Inner key={mode} mode={mode} onClose={onClose} />}</Dialog>;
}

function Inner({ mode, onClose }: { mode: NewDossierMode; onClose: () => void }) {
  const add = useStore((s) => s.addDossier);
  const numero = useStore((s) => prochainNumero(s.dossiers.map((d) => d.numero), EXERCICE_OFFRES));
  const nav = useNavigate();
  const email = mode === "email";
  const [f, setF] = useState<Form>(email ? EMAIL_FORM : VIDE);
  const [liste, setListe] = useState(CONCURRENTS);
  const [nouveau, setNouveau] = useState("");
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));
  const ai = (k: string) => email && TROUVES.includes(k);
  const ajouter = () => { const n = nouveau.trim(); if (!n) return; if (!liste.includes(n)) setListe((l) => [...l, n]); if (!f.concurrents.includes(n)) set("concurrents", [...f.concurrents, n]); setNouveau(""); };
  const submit = () => {
    if (!f.nom.trim()) { toast.error("Indiquez le nom du chantier"); return; }
    if (!f.remise) { toast.error("Indiquez la date promise par Derey"); return; }
    const id = add({ nom: f.nom.trim(), architecte: f.architecte.trim() || "Architecte à préciser", remise: f.remise, resp: f.resp, statut: f.statut, proba: f.proba, concurrents: f.concurrents,
      ...(f.adresse.trim() ? { adresse: f.adresse.trim() } : {}), ...(f.client.trim() ? { client: f.client.trim() } : {}), ...(f.nature ? { nature: f.nature } : {}), ...(f.recuLe ? { recuLe: f.recuLe } : {}),
      ...(f.souhaitee ? { souhaitee: f.souhaitee } : {}), ...(f.demarrage ? { demarrageSouhaite: f.demarrage } : {}), ...(f.commentaire.trim() ? { commentaire: f.commentaire.trim() } : {}) });
    onClose();
    void nav({ to: "/dossiers/$id", params: { id }, search: { tab: "documents" } });
  };
  const form = (
    <div className="grid gap-3">
      <div className="grid grid-cols-[1fr_140px] gap-3">
        <F label="Nom du chantier" id="nd-nom"><Input id="nd-nom" placeholder="Ex. Rue des Tilleuls" value={f.nom} onChange={(e) => set("nom", e.target.value)} /></F>
        <F label="Numéro d'offre" id="nd-num"><Input id="nd-num" readOnly value={numero} className="bg-secondary font-mono" /></F>
      </div>
      <F label="Adresse" id="nd-adresse" ai={ai("adresse")}><Input id="nd-adresse" placeholder="Rue, numéro, code postal, commune" value={f.adresse} onChange={(e) => set("adresse", e.target.value)} /></F>
      <div className="grid grid-cols-2 gap-3">
        <F label="Client" id="nd-client"><Input id="nd-client" placeholder="Maître d'ouvrage" value={f.client} onChange={(e) => set("client", e.target.value)} /></F>
        <F label="Architecte" id="nd-archi" ai={ai("architecte")}><Input id="nd-archi" placeholder="Ex. Atelier Lignes" value={f.architecte} onChange={(e) => set("architecte", e.target.value)} /></F>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <F label="Nature du projet" id="nd-nature" ai={ai("nature")}><Select value={f.nature} onValueChange={(v) => set("nature", v)}><SelectTrigger id="nd-nature"><SelectValue placeholder="Choisir" /></SelectTrigger><SelectContent>{NATURES.map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent></Select></F>
        <F label="Deviseur" id="nd-resp"><Select value={f.resp} onValueChange={(v) => set("resp", v)}><SelectTrigger id="nd-resp"><SelectValue /></SelectTrigger><SelectContent>{USERS.filter((u) => DEVISEURS.includes(u.id)).map((u) => <SelectItem key={u.id} value={u.id}>{u.nom}</SelectItem>)}</SelectContent></Select></F>
        <F label="Date de réception" id="nd-recu"><Input id="nd-recu" type="date" value={f.recuLe} onChange={(e) => set("recuLe", e.target.value)} /></F>
        <F label="Date d'offre souhaitée par l'architecte" id="nd-souhaitee" ai={ai("souhaitee")}><Input id="nd-souhaitee" type="date" value={f.souhaitee} onChange={(e) => set("souhaitee", e.target.value)} /></F>
        <F label="Date promise par Derey" id="nd-remise"><Input id="nd-remise" type="date" value={f.remise} onChange={(e) => set("remise", e.target.value)} /></F>
        <F label="Date de démarrage souhaitée" id="nd-demarrage"><Input id="nd-demarrage" type="date" value={f.demarrage} onChange={(e) => set("demarrage", e.target.value)} /></F>
        <F label="Statut de départ" id="nd-statut"><Select value={f.statut} onValueChange={(v) => set("statut", v as Statut)}><SelectTrigger id="nd-statut"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="Offre à faire">Offre à faire</SelectItem><SelectItem value="Dossier archi en cours">Dossier archi en cours</SelectItem></SelectContent></Select></F>
        <div className="grid content-start gap-1.5"><Label className="flex min-h-5 items-center">Probabilité</Label><div className="flex h-9 items-center gap-2"><Proba value={f.proba} onChange={(v) => set("proba", v)} /><span className="text-xs text-muted-foreground">{f.proba} sur 3</span></div></div>
      </div>
      <div className="grid gap-1.5">
        <Label>Concurrents connus{f.concurrents.length > 0 && <span className="ml-1 font-normal text-muted-foreground">({f.concurrents.length})</span>}</Label>
        <div className="flex max-h-24 flex-wrap gap-1 overflow-y-auto rounded-md border bg-background p-2">
          {liste.map((c) => { const on = f.concurrents.includes(c); return <button key={c} type="button" aria-pressed={on} onClick={() => set("concurrents", on ? f.concurrents.filter((x) => x !== c) : [...f.concurrents, c])} className={`rounded-md border px-2 py-0.5 text-xs transition-colors ${on ? "border-primary bg-primary text-primary-foreground" : "bg-secondary text-muted-foreground hover:text-foreground"}`}>{c}</button>; })}
        </div>
        <div className="flex gap-2"><Input className="h-8" aria-label="Autre concurrent" placeholder="Autre concurrent" value={nouveau} onChange={(e) => setNouveau(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); ajouter(); } }} /><Button type="button" size="sm" variant="outline" onClick={ajouter}><Plus className="h-3.5 w-3.5" />Ajouter</Button></div>
      </div>
      <F label="Commentaire" id="nd-com"><Textarea id="nd-com" className="min-h-16" value={f.commentaire} onChange={(e) => set("commentaire", e.target.value)} /></F>
    </div>
  );
  return (
    <DialogContent className={`max-h-[90vh] overflow-y-auto ${email ? "max-w-6xl" : "max-w-2xl"}`}>
      <DialogHeader><DialogTitle>{email ? "Nouveau dossier depuis un email" : "Nouveau dossier"}</DialogTitle></DialogHeader>
      {email ? <div className="grid gap-6 lg:grid-cols-[2fr_3fr]">
        <div className="h-fit space-y-3 rounded-lg border bg-surface p-4 text-sm">
          <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Email reçu</div>
          <div className="font-semibold leading-snug">{EMAIL.objet}</div>
          <div className="text-xs text-muted-foreground">De : {EMAIL.de}<br />Reçu le {EMAIL.date}</div>
          <p className="whitespace-pre-line rounded-md border bg-background p-3 text-xs leading-relaxed">{EMAIL.texte}</p>
          <div className="flex flex-wrap gap-1">{EMAIL.pj.map((p) => <Badge key={p} variant="secondary"><Paperclip className="mr-1 h-3 w-3" />{p}</Badge>)}</div>
          <p className="flex items-start gap-1.5 text-xs text-muted-foreground"><Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />Pièces jointes rangées dans 01 Dossier reçu pour appel d'offres</p>
        </div>
        {form}
      </div> : form}
      <DialogFooter><Button variant="outline" onClick={onClose}>Annuler</Button><Button onClick={submit}>Créer le dossier</Button></DialogFooter>
    </DialogContent>
  );
}

function F({ label, id, ai, children }: { label: string; id: string; ai?: boolean; children: ReactNode }) {
  return <div className="grid content-start gap-1.5"><div className="flex min-h-5 flex-wrap items-center gap-1.5"><Label htmlFor={id}>{label}</Label>{ai && <Badge variant="ai" className="px-1.5 py-0 text-[10px]"><Sparkles className="mr-1 h-2.5 w-2.5" />prérempli par l'IA</Badge>}</div>{children}</div>;
}
