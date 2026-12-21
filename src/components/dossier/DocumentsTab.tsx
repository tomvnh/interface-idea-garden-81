import { useState } from "react";
import { ChevronRight, ExternalLink, FileSpreadsheet, FileText, Folder, FolderOpen, Mail, Map, Sparkles, Upload } from "lucide-react";
import { toast } from "sonner";
import { ENVOIS_INITIAUX, type Dossier, type Envoi } from "@/data/mock";
import { nomFichierEnvoi } from "@/lib/chiffrage";
import { useStore } from "@/lib/store";

type Fichier = { nom: string; type: "excel" | "pdf" | "plan"; taille: string; date: string };
type Dossierf = { nom: string; fichiers: Fichier[]; sous?: Dossierf[] };
const ICON = { excel: FileSpreadsheet, pdf: FileText, plan: Map };
const RECU = "01 Dossier reçu pour appel d'offres";

function arborescence(nom: string, envois: Envoi[]): Dossierf[] {
  const n = nom.replace(/ /g, "_");
  return [
    { nom: RECU, fichiers: [
      { nom: `Metre_${n}.xlsx`, type: "excel", taille: "84 Ko", date: "02/02/2027" },
      { nom: `CSC_${n}.pdf`, type: "pdf", taille: "3,2 Mo", date: "02/02/2027" },
      { nom: "Plans_RDC_Etage.pdf", type: "plan", taille: "12,8 Mo", date: "02/02/2027" },
      { nom: "Plans_chassis.pdf", type: "plan", taille: "1,1 Mo", date: "04/02/2027" },
    ], sous: [{ nom: "2027-02-12 Mise à jour architecte", fichiers: [
      { nom: `CSC_${n}_rev_B.pdf`, type: "pdf", taille: "3,3 Mo", date: "12/02/2027" },
      { nom: "Plans_chassis_rev_B.pdf", type: "plan", taille: "1,2 Mo", date: "12/02/2027" },
    ] }] },
    { nom: "02 Métré et bordereau", fichiers: [
      { nom: `Metre_original_${n}.xlsx`, type: "excel", taille: "84 Ko", date: "02/02/2027" },
      { nom: `Bordereau_Derey_${n}.xlsx`, type: "excel", taille: "212 Ko", date: "05/02/2027" },
    ] },
    { nom: "03 Offres sous-traitants", fichiers: [
      { nom: "Offre_Alu_Concept.xlsx", type: "excel", taille: "46 Ko", date: "08/02/2027" },
      { nom: "Offre_Chassis_Delvaux.pdf", type: "pdf", taille: "640 Ko", date: "10/02/2027" },
    ] },
    { nom: "04 Envois architecte", fichiers: envois.map((e): Fichier => ({ nom: nomFichierEnvoi(nom, e.n), type: "excel", taille: "198 Ko", date: e.date })) },
  ];
}

const EMAILS = [
  { date: "12/02/2027", de: "Architecte", objet: "Mise à jour du cahier des charges", resume: "Le cahier des charges passe en révision B : triple vitrage confirmé pour toutes les menuiseries extérieures. Les plans des châssis sont adaptés en conséquence." },
  { date: "09/02/2027", de: "Benoît (Derey)", objet: "Questions sur le métré", resume: "Demande de précisions sur les appuis de fenêtre, la classe de climat intérieur et la performance acoustique du faux plafond. Réponse attendue avant la remise." },
  { date: "04/02/2027", de: "Architecte", objet: "Plans des châssis", resume: "Envoi du carnet de détails des châssis, qui manquait dans le dossier initial. Les dimensions du métré restent valables." },
  { date: "02/02/2027", de: "Architecte", objet: "Demande de prix", resume: "Envoi du dossier d'appel d'offres : métré, cahier des charges et plans. Offre souhaitée pour la mi-février, démarrage des travaux visé au printemps." },
];

export function DocumentsTab({ dossier }: { dossier: Dossier }) {
  const [ajoutes, setAjoutes] = useState<Fichier[]>([]);
  const envois = useStore((s) => s.envois[dossier.id]) ?? ENVOIS_INITIAUX;
  const tree = arborescence(dossier.nom, envois).map((d) => (d.nom === RECU ? { ...d, fichiers: [...d.fichiers, ...ajoutes] } : d));
  const add = (files: FileList | null) => {
    if (!files?.length) return;
    setAjoutes((a) => [...a, ...Array.from(files).map((f): Fichier => ({ nom: f.name, type: /\.xlsx?$/i.test(f.name) ? "excel" : f.name.toLowerCase().includes("plan") ? "plan" : "pdf", taille: `${Math.max(1, Math.round(f.size / 1024))} Ko`, date: "13/02/2027" }))]);
    toast.success(`Rangé dans ${RECU}`);
  };
  return <div className="grid items-start gap-6 xl:grid-cols-[1fr_440px]">
    <section className="overflow-hidden rounded-lg border bg-background">
      <div className="flex items-center justify-between gap-3 border-b bg-secondary/50 px-4 py-2.5"><span className="truncate font-mono text-xs text-muted-foreground">Offres / {dossier.numero} {dossier.nom}</span>
        <label className="flex cursor-pointer items-center gap-1.5 text-sm font-medium text-primary hover:underline"><Upload className="h-4 w-4" />Ajouter un fichier<input type="file" multiple className="hidden" onChange={(e) => add(e.target.files)} /></label></div>
      <div className="py-1.5">{tree.map((d) => <Dossierv key={d.nom} d={d} depth={0} />)}</div>
    </section>
    <section className="rounded-lg border bg-background">
      <div className="border-b px-4 py-3"><h2 className="text-sm font-semibold">Emails et conversations</h2><p className="mt-0.5 text-xs text-muted-foreground">Dossier Outlook relié : « Offres / {dossier.numero} {dossier.nom} »</p></div>
      <div className="m-4 space-y-2 rounded-lg border bg-accent/40 p-3 text-sm">
        <div className="flex items-center gap-1.5 text-xs font-medium text-primary"><Sparkles className="h-3.5 w-3.5" />Résumé des échanges par l'IA</div>
        <p><span className="font-medium">Cadre de la demande.</span> {dossier.architecte} consulte Derey pour le chantier {dossier.nom}. Offre attendue en entreprise générale, date promise le {dossier.remise.split("-").reverse().join("/")}.</p>
        <p><span className="font-medium">Contexte.</span> Le cahier des charges a été mis à jour le 12/02/2027 (triple vitrage). Trois questions de Derey restent sans réponse de l'architecte.</p>
      </div>
      <ul>{EMAILS.map((e) => <li key={e.date + e.objet} className="border-t px-4 py-3">
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground"><span className="flex items-center gap-1.5"><Mail className="h-3.5 w-3.5" />{e.de === "Architecte" ? dossier.architecte : e.de}</span><span className="tabular-nums">{e.date}</span></div>
        <div className="mt-1 text-sm font-medium">{e.objet} – {dossier.nom}</div>
        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{e.resume}</p>
        <button type="button" onClick={() => toast.success("Ouvert dans Outlook", { description: e.objet })} className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"><ExternalLink className="h-3 w-3" />Ouvrir dans Outlook</button>
      </li>)}</ul>
    </section>
  </div>;
}

function Dossierv({ d, depth }: { d: Dossierf; depth: number }) {
  const [open, setOpen] = useState(true);
  const pad = { paddingLeft: 12 + depth * 22 };
  const vide = d.fichiers.length === 0 && !d.sous?.length;
  return <div>
    <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} style={pad} className="flex w-full items-center gap-1.5 py-1.5 pr-4 text-left text-sm font-medium hover:bg-accent/40">
      <ChevronRight className={`h-3.5 w-3.5 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-90" : ""}`} />{open ? <FolderOpen className="h-4 w-4 shrink-0 text-warn" /> : <Folder className="h-4 w-4 shrink-0 text-warn" />}<span className="truncate">{d.nom}</span>
    </button>
    {open && <>
      {d.sous?.map((s) => <Dossierv key={s.nom} d={s} depth={depth + 1} />)}
      {d.fichiers.map((f) => { const I = ICON[f.type]; const prog = f.type === "excel" ? "Excel" : "Acrobat"; return (
        <button key={f.nom} type="button" title={`Ouvrir dans ${prog}`} onClick={() => toast.success(`Ouvert dans ${prog}`, { description: f.nom })} style={{ paddingLeft: 12 + (depth + 1) * 22 + 18 }} className="flex w-full items-center gap-2 py-1.5 pr-4 text-left text-sm hover:bg-accent/40">
          <I className={`h-4 w-4 shrink-0 ${f.type === "excel" ? "text-ok" : f.type === "plan" ? "text-primary" : "text-bad"}`} /><span className="min-w-0 flex-1 truncate">{f.nom}</span><span className="shrink-0 text-xs tabular-nums text-muted-foreground">{f.taille} · {f.date}</span>
        </button>
      ); })}
      {vide && <div style={{ paddingLeft: 12 + (depth + 1) * 22 + 18 }} className="py-1.5 text-xs text-muted-foreground">Dossier vide</div>}
    </>}
  </div>;
}
