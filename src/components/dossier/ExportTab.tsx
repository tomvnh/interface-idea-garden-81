import { useState } from "react";
import { ExternalLink, FileSpreadsheet, FolderOpen, Minus, Paperclip, Send } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ENVOIS_INITIAUX, PHASE_LIGNE, emailArchitecte, type Dossier } from "@/data/mock";
import { nomFichierEnvoi } from "@/lib/chiffrage";
import { fmtEur } from "@/lib/format";
import { useLines, useStore } from "@/lib/store";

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
const COLONNES_RETIREES = ["Commentaire interne", "Outil de calcul", "Rentabilité", "Colonnes IA (Confiance IA, Commentaire IA, Source du prix)", "États d'avancement"];
const DOSSIER_ENVOIS = "04 Envois architecte";

export function ExportTab({ dossier }: { dossier: Dossier }) {
  const nom = dossier.nom;
  const lines = useLines(dossier.id);
  const envois = useStore((s) => s.envois[dossier.id]) ?? ENVOIS_INITIAUX;
  const setEnvois = useStore((s) => s.setEnvois);
  const [exclus, setExclus] = useState<string[]>([]);
  const [sent, setSent] = useState(false);
  const [etape, setEtape] = useState<0 | 1 | 2>(0);
  const prochain = envois.reduce((a, e) => Math.max(a, e.n), 0) + 1;
  const fichier = nomFichierEnvoi(nom, prochain);
  /** Prix des offres de sous-traitants reportées dans le bordereau. */
  const offres = lines.filter((l) => l.source.startsWith("Offre ") && l.pu != null).map((l) => ({ id: "o" + l.id, code: PHASE_LIGNE[l.id] ?? "", des: `${l.designation} · ${l.source.replace(/^Offre /, "").replace(/,.*$/, "")}`, type: "Offre retenue", ancien: fmtEur(l.refs.find((r) => /^[A-Z]{3}-\d{3}/.test(r.label))?.prix) || "—", nouveau: fmtEur(l.pu) }));
  const rows = [...ROWS, ...offres];
  const nb = rows.filter((r) => !exclus.includes(r.id)).length;
  const ouvrir = (f: string) => toast.success("Ouvert dans Excel", { description: f });
  const envoyer = () => { setEnvois(dossier.id, [...envois, { n: prochain, date: "13/02/2027", resume: "Version architecte nettoyée, prix à jour au 13/02/2027." }]); setEtape(0); toast.success(`Envoi ${prochain} parti depuis Outlook`, { description: `${fichier} rangé dans ${DOSSIER_ENVOIS}` }); };

  return (
    <div className="space-y-6">
      <section className="rounded-lg border bg-background">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-3"><div><h2 className="text-sm font-semibold">Envois à l'architecte</h2><p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><FolderOpen className="h-3.5 w-3.5 text-warn" />Rangés dans « {DOSSIER_ENVOIS} »</p></div><Button onClick={() => setEtape(1)}><Send className="h-4 w-4" />Préparer l'envoi {prochain}</Button></div>
        <ul>{[...envois].reverse().map((e, i, all) => <li key={e.n} className="flex flex-wrap items-start gap-x-4 gap-y-2 border-b px-4 py-3 last:border-b-0">
          <div className="w-28 shrink-0"><div className="text-sm font-semibold">Envoi {e.n}</div><div className="text-xs tabular-nums text-muted-foreground">{e.date}</div></div>
          <div className="min-w-0 flex-1 basis-72"><div className="flex items-center gap-2 text-sm font-medium"><FileSpreadsheet className="h-4 w-4 shrink-0 text-ok" /><span className="truncate">{nomFichierEnvoi(nom, e.n)}</span></div><p className="mt-1 text-sm text-muted-foreground"><span className="text-xs font-medium text-foreground">{i === all.length - 1 ? "Premier envoi" : `Différences avec l'envoi ${e.n - 1}`} : </span>{e.resume}</p></div>
          <Button variant="outline" size="sm" onClick={() => ouvrir(nomFichierEnvoi(nom, e.n))}><ExternalLink className="h-3.5 w-3.5" />Ouvrir dans Excel</Button>
        </li>)}</ul>
      </section>

      <div className="grid items-start gap-6 lg:grid-cols-[360px_1fr]">
        <div className="space-y-4">
          <div className="rounded-lg border bg-background">
            <div className="border-b px-4 py-3 text-sm font-medium">Versions de travail</div>
            {VERSIONS.map((v) => <div key={v.v} className="flex items-center gap-3 border-b px-4 py-3 text-sm last:border-b-0"><FileSpreadsheet className="h-4 w-4 text-ok" /><div className="flex-1"><div className="font-medium">{v.v} · {v.note}</div><div className="text-xs text-muted-foreground">{v.date} · {v.auteur}</div></div></div>)}
          </div>
          <Button className="w-full" variant="outline" onClick={() => ouvrir(`Bordereau_Derey_${nom.replace(/ /g, "_")}.xlsx`)}><ExternalLink className="h-4 w-4" />Ouvrir dans Excel</Button>
        </div>
        <div className="overflow-hidden rounded-lg border bg-background">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3"><div className="text-sm font-medium">Prix à verser dans la Bible</div><Button size="sm" disabled={!nb || sent} onClick={() => { setSent(true); toast.success(`${nb} prix envoyés en validation`, { description: "Vincent, Perrine ou Benoît les valideront dans la Bible" }); }}><Send className="h-4 w-4" />{sent ? "Envoyé en validation" : "Envoyer en validation (Vincent, Perrine ou Benoît)"}</Button></div>
          <div className="overflow-x-auto"><table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground"><tr className="border-b"><th className="w-10 px-4 py-2" /><th className="py-2">Code</th><th>Désignation</th><th>Type</th><th className="text-right">Ancienne valeur</th><th className="px-4 text-right">Nouvelle valeur</th></tr></thead>
            <tbody>{rows.map((r) => <tr key={r.id} className="border-b last:border-b-0">
              <td className="px-4 py-2.5"><Checkbox aria-label={`Verser ${r.des}`} checked={!exclus.includes(r.id)} onCheckedChange={(c) => setExclus((s) => (c ? s.filter((x) => x !== r.id) : [...s, r.id]))} /></td>
              <td className="whitespace-nowrap pr-3 font-mono text-xs">{r.code}</td><td className="pr-3">{r.des}</td><td className="pr-3"><Badge variant={r.type === "Nouveau" ? "ai" : r.type === "Offre retenue" ? "ok" : "warn"} className="whitespace-nowrap">{r.type}</Badge></td>
              <td className="whitespace-nowrap text-right tabular-nums text-muted-foreground line-through">{r.ancien}</td><td className="whitespace-nowrap px-4 text-right font-medium tabular-nums">{r.nouveau}</td></tr>)}</tbody>
          </table></div>
        </div>
      </div>

      <Dialog open={etape !== 0} onOpenChange={(o) => { if (!o) setEtape(0); }}><DialogContent className="max-w-xl">
        <DialogHeader><DialogTitle>Préparer l'envoi {prochain} · étape {etape === 2 ? 2 : 1} sur 2</DialogTitle></DialogHeader>
        {etape === 1 && <>
          <div><h3 className="text-sm font-semibold">Version architecte nettoyée</h3><p className="mt-1 text-sm text-muted-foreground">Ces colonnes sont retirées du fichier avant l'envoi :</p></div>
          <ul className="divide-y rounded-lg border bg-surface">{COLONNES_RETIREES.map((c) => <li key={c} className="flex items-center gap-2 px-3 py-2 text-sm"><Minus className="h-3.5 w-3.5 shrink-0 text-bad" />{c}</li>)}</ul>
          <div className="flex items-center gap-2 text-sm"><FileSpreadsheet className="h-4 w-4 text-ok" /><span className="font-medium">{fichier}</span><span className="text-xs text-muted-foreground">→ {DOSSIER_ENVOIS}</span></div>
          <DialogFooter><Button variant="outline" onClick={() => setEtape(0)}>Annuler</Button><Button onClick={() => setEtape(2)}>Préparer l'email</Button></DialogFooter>
        </>}
        {etape === 2 && <>
          <div><h3 className="text-sm font-semibold">Brouillon d'email à l'architecte</h3><p className="mt-1 text-sm text-muted-foreground">Modifiable avant l'envoi. Rien ne part sans votre accord.</p></div>
          <div className="space-y-2">
            <label className="block text-xs text-muted-foreground">À<Input aria-label="Destinataire" className="mt-1 text-sm text-foreground" defaultValue={emailArchitecte(dossier.architecte)} /></label>
            <label className="block text-xs text-muted-foreground">Objet<Input aria-label="Objet" className="mt-1 text-sm text-foreground" defaultValue={`Offre ${dossier.numero} – ${nom} – Envoi ${prochain}`} /></label>
            <Textarea aria-label="Message" className="min-h-40 text-sm" defaultValue={`Bonjour,\n\nVeuillez trouver en pièce jointe notre offre mise à jour pour le chantier ${nom} (offre ${dossier.numero}, envoi ${prochain}).\n\nElle remplace notre envoi précédent. Nous restons à votre disposition pour toute question.\n\nBien à vous,\nBenoît – Derey`} />
            <Badge variant="secondary"><Paperclip className="mr-1 h-3 w-3" />{fichier}</Badge>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setEtape(1)}>Retour</Button><Button onClick={envoyer}><Send className="h-4 w-4" />Envoyer depuis Outlook</Button></DialogFooter>
        </>}
      </DialogContent></Dialog>
    </div>
  );
}
