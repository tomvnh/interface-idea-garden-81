import { useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { toast } from "sonner";
import { AlertTriangle, Check, CheckCircle2, Download, FileSpreadsheet, Mail, Paperclip, Plus, Save, Search, Send, Sparkles, Trash2, Upload } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { sleep } from "@/components/dossier/bits";
import {
  ADRESSES, ARTICLES, CONDITIONS_DEREY, CONDITIONS_TEXTE, FOURNISSEURS, LOT_SOUS_TRAITE, PILOTAGE_TODAY, SOUS_TRAITANTS, USERS,
  cheminCommandes, fichierCommande, offreRetenue, type Chantier, type Commande, type LigneCommande, type StatutCommande, type TypeCommande,
} from "@/data/mock";
import { fmtDate, fmtEur } from "@/lib/format";
import { ecartPct, fmtEcart, offreExpiree, pointsAVerifier, totalLignes, tvaCommande } from "@/lib/pilotage";
import { useStore } from "@/lib/store";

export type CommandeMode = { kind: "lot"; lot: string } | { kind: "fourniture" } | { kind: "edit"; id: string };

export const STATUT_CMD_VARIANT: Record<StatutCommande, "secondary" | "warn" | "ok"> = { Brouillon: "secondary", "Envoyée": "warn", "Confirmée": "ok" };

export function CommandeSheet({ chantier, mode, onClose }: { chantier: Chantier; mode: CommandeMode | null; onClose: () => void }) {
  return (
    <Sheet open={!!mode} onOpenChange={(o) => !o && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-6xl">
        {mode && <Inner key={JSON.stringify(mode)} chantier={chantier} mode={mode} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

const emailDe = (nom: string) => SOUS_TRAITANTS.find((s) => s.nom === nom)?.email ?? FOURNISSEURS.find((f) => f.nom === nom)?.email ?? "";
const todayIso = () => PILOTAGE_TODAY.toISOString().slice(0, 10);

function Inner({ chantier, mode, onClose }: { chantier: Chantier; mode: CommandeMode; onClose: () => void }) {
  const existing = useStore((s) => (mode.kind === "edit" ? s.commandes.find((c) => c.id === mode.id) : undefined));
  const saveCommande = useStore((s) => s.saveCommande);
  const [num] = useState(() => existing?.num ?? useStore.getState().nextNum());
  const [lot, setLot] = useState(existing?.lot ?? (mode.kind === "lot" ? mode.lot : chantier.lots[0]?.nom ?? ""));
  const type: TypeCommande = existing?.type ?? (mode.kind === "lot" && LOT_SOUS_TRAITE[lot] ? "Sous-traitance" : "Fourniture");
  const offre = useMemo(() => (type === "Sous-traitance" ? offreRetenue(chantier, lot) : null), [type, chantier, lot]);
  const gest = USERS.find((u) => u.id === chantier.gestionnaire);
  const lotInfo = chantier.lots.find((l) => l.nom === lot);

  const [step, setStep] = useState<1 | 2 | 3>(existing ? 3 : 1);
  const [fournisseur, setFournisseur] = useState(existing?.fournisseur ?? offre?.fournisseur ?? FOURNISSEURS[0]!.nom);
  const [libre, setLibre] = useState(false);
  const [lignes, setLignes] = useState<LigneCommande[]>(existing?.lignes ?? offre?.lignes ?? []);
  const [nouvelle, setNouvelle] = useState<LigneCommande[] | null>(null);
  const [lecture, setLecture] = useState<"off" | "drop" | "reading" | "done">("off");
  const [cond, setCond] = useState({
    delai: existing?.delai ?? (type === "Sous-traitance" ? "4 semaines d'intervention" : "Livraison sous 5 jours ouvrables"),
    demarrage: existing?.demarrage ?? lotInfo?.demarrage ?? todayIso(),
    paiement: existing?.paiement ?? CONDITIONS_DEREY.paiement,
    contact: existing?.contact ?? gest?.nom ?? "",
    adresse: existing?.adresse ?? ADRESSES[chantier.id] ?? "",
  });
  const [preparing, setPreparing] = useState(false);
  const [mailOpen, setMailOpen] = useState(false);
  const [confOpen, setConfOpen] = useState(false);
  const [q, setQ] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  const statut: StatutCommande = existing?.statut ?? "Brouillon";
  const readonly = statut !== "Brouillon";
  const fichier = fichierCommande(chantier.nom, lot, fournisseur);
  const chemin = cheminCommandes(chantier.nom);
  const ht = totalLignes(lignes);
  const tva = tvaCommande(type, ht);
  const points = pointsAVerifier({ offre, reconsultee: nouvelle != null, lignes, paiement: cond.paiement });
  const [mail, setMail] = useState({ to: "", objet: "", texte: "" });

  const build = (s: StatutCommande): Commande => ({
    id: existing?.id ?? "n-" + num, chantierId: chantier.id, num, date: existing && s === existing.statut ? existing.date : todayIso(), type, fournisseur, lot, lignes,
    ...cond, statut: s, alertes: points, fichier, chemin,
  });

  const goStep3 = async () => {
    if (type === "Sous-traitance" && nouvelle) setLignes(nouvelle);
    setStep(3); setPreparing(true); await sleep(1500); setPreparing(false);
  };
  const lireOffre = async () => {
    setLecture("reading"); await sleep(1500);
    const base = offre?.lignes ?? [];
    setNouvelle(base.map((l, i) => ({ ...l, pu: Math.round(l.pu * (1 + [0.035, 0.028, 0.041, 0.019, 0.032, 0.044, 0.025, 0.03][i % 8]!) * 100) / 100, ...(l.metreQte != null ? { qte: l.metreQte } : {}) })));
    setLecture("done");
  };
  const ouvrirMail = () => {
    setMail({ to: emailDe(fournisseur), objet: `Bon de commande ${num} – ${chantier.nom} – ${lot}`,
      texte: `Bonjour,\n\nVeuillez trouver ci-joint notre bon de commande ${num} pour le lot ${lot} du chantier ${chantier.nom} (${cond.adresse}).\nDémarrage prévu le ${fmtDate(cond.demarrage)}. Merci de nous renvoyer un exemplaire signé pour confirmation.\n\nBien à vous,\n${cond.contact}\nDerey` });
    setMailOpen(true);
  };
  const envoyer = () => {
    saveCommande(build("Envoyée")); setMailOpen(false);
    toast.success(`Commande envoyée, classée dans ${chemin.replace(/\/$/, "")}`); onClose();
  };
  const setL = (i: number, p: Partial<LigneCommande>) => setLignes((ls) => ls.map((l, j) => (j === i ? { ...l, ...p } : l)));

  const steps = [type === "Sous-traitance" ? "Offre" : "Articles", "Conditions", "Bon de commande"] as const;
  const canNext1 = lignes.length > 0 && fournisseur.trim() !== "";

  return (
    <div className="space-y-5">
      <SheetHeader>
        <SheetTitle className="flex flex-wrap items-center gap-2">{existing ? `Bon de commande ${num}` : "Préparer la commande"}<Badge variant={STATUT_CMD_VARIANT[statut]}>{statut}</Badge><Badge variant="outline">{type}</Badge></SheetTitle>
        <p className="text-sm text-muted-foreground">{chantier.nom} · {lot} · {fournisseur}</p>
      </SheetHeader>

      <ol className="grid grid-cols-3 gap-2">
        {steps.map((s, i) => { const n = (i + 1) as 1 | 2 | 3; const active = step === n, done = step > n; return (
          <li key={s}><button type="button" disabled={readonly || n > step} onClick={() => setStep(n)}
            className={`flex w-full items-center gap-2 rounded-md border px-3 py-2 text-left text-sm ${active ? "border-primary bg-primary/5 font-medium text-primary" : done ? "text-foreground" : "text-muted-foreground"}`}>
            <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs ${active ? "bg-primary text-primary-foreground" : done ? "bg-ok text-white" : "bg-secondary"}`}>{done ? <Check className="h-3 w-3" /> : n}</span>{n}. {s}
          </button></li>); })}
      </ol>

      {step === 1 && type === "Sous-traitance" && offre && (
        <div className="space-y-4">
          <div className="rounded-lg border">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
              <div><div className="text-sm font-semibold">Offre retenue en soumission · {offre.fournisseur}</div><div className="text-xs text-muted-foreground">Offre du {fmtDate(offre.date)} · validité {CONDITIONS_DEREY.validiteOffre} jours</div></div>
              <div className="text-right"><div className="text-xs text-muted-foreground">Total HTVA</div><div className="text-lg font-semibold tabular-nums">{fmtEur(totalLignes(offre.lignes))}</div></div>
            </div>
            {offreExpiree(offre.date) && <div className="flex items-center gap-2 border-b bg-warn/10 px-4 py-2.5 text-sm text-warn"><AlertTriangle className="h-4 w-4 shrink-0" />Offre du {fmtDate(offre.date)}, validité dépassée : reconsulter ou confirmer les prix</div>}
            <LignesTable lignes={offre.lignes} compare={nouvelle} />
          </div>
          {lecture === "off" && <button type="button" className="text-sm font-medium text-primary hover:underline" onClick={() => setLecture("drop")}>Utiliser une nouvelle offre (reconsultation)</button>}
          {lecture === "drop" && (
            <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-6 py-8 text-sm text-muted-foreground hover:bg-accent/40">
              <Upload className="h-6 w-6" />Déposez la nouvelle offre (PDF ou Excel) ou cliquez pour choisir un fichier
              <input type="file" className="sr-only" aria-label="Nouvelle offre" onChange={() => void lireOffre()} />
            </label>
          )}
          {lecture === "reading" && <div className="space-y-2 rounded-lg border p-4"><div className="flex items-center gap-2 text-sm text-primary"><Sparkles className="h-4 w-4 animate-pulse" />L'IA lit l'offre…</div><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-4 w-2/3" /></div>}
          {lecture === "done" && nouvelle && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-primary/40 bg-primary/5 px-4 py-3 text-sm">
              <span><Sparkles className="mr-1.5 inline h-4 w-4 text-primary" />Nouvelle offre lue : <b className="tabular-nums">{fmtEur(totalLignes(nouvelle))}</b>, soit <b className="text-warn">{fmtEcart(ecartPct(totalLignes(nouvelle), totalLignes(offre.lignes)))}</b> par rapport à l'offre de soumission. Les écarts par ligne sont affichés ci-dessus.</span>
              <Button variant="ghost" size="sm" onClick={() => { setNouvelle(null); setLecture("off"); }}>Revenir à l'offre de soumission</Button>
            </div>
          )}
          <div className="flex justify-end"><Button onClick={() => { if (nouvelle) setLignes(nouvelle); setStep(2); }}>Continuer vers les conditions</Button></div>
        </div>
      )}

      {step === 1 && type === "Fourniture" && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5"><Label>Fournisseur</Label>
              {libre ? <Input value={fournisseur} onChange={(e) => setFournisseur(e.target.value)} placeholder="Nom du fournisseur" aria-label="Fournisseur (saisie libre)" />
                : <Select value={fournisseur} onValueChange={setFournisseur}><SelectTrigger aria-label="Fournisseur"><SelectValue /></SelectTrigger><SelectContent>{[...FOURNISSEURS.map((f) => f.nom), ...SOUS_TRAITANTS.map((s) => s.nom)].map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent></Select>}
              <button type="button" className="text-xs text-primary hover:underline" onClick={() => { setLibre(!libre); if (!libre) setFournisseur(""); else setFournisseur(FOURNISSEURS[0]!.nom); }}>{libre ? "Choisir dans le carnet" : "Saisie libre"}</button>
            </div>
            <div className="space-y-1.5"><Label>Lot</Label>
              <Select value={lot} onValueChange={setLot}><SelectTrigger aria-label="Lot"><SelectValue /></SelectTrigger><SelectContent>{chantier.lots.map((l) => <SelectItem key={l.nom} value={l.nom}>{l.nom}</SelectItem>)}</SelectContent></Select>
            </div>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-lg border">
              <div className="border-b p-3"><div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un article interne (réf. ou désignation)" className="pl-8" /></div></div>
              <ul className="max-h-80 divide-y overflow-y-auto text-sm">
                {ARTICLES.filter((a) => `${a.ref} ${a.designation}`.toLowerCase().includes(q.toLowerCase())).map((a) => (
                  <li key={a.ref} className="flex items-center gap-3 px-3 py-2"><span className="w-20 shrink-0 font-mono text-xs text-muted-foreground">{a.ref}</span><span className="min-w-0 flex-1">{a.designation}</span><span className="shrink-0 tabular-nums text-muted-foreground">{fmtEur(a.pu)} / {a.unite}</span>
                    <Button size="sm" variant="outline" aria-label={`Ajouter ${a.designation}`} onClick={() => setLignes((ls) => ls.some((l) => l.ref === a.ref) ? ls.map((l) => (l.ref === a.ref ? { ...l, qte: l.qte + 1 } : l)) : [...ls, { ref: a.ref, designation: a.designation, unite: a.unite, qte: 1, pu: a.pu }])}><Plus className="h-3.5 w-3.5" /></Button></li>
                ))}
              </ul>
            </div>
            <div className="rounded-lg border">
              <div className="border-b px-3 py-2.5 text-sm font-semibold">Lignes de la commande ({lignes.length})</div>
              {lignes.length === 0 ? <div className="px-3 py-8 text-center text-sm text-muted-foreground">Ajoutez des articles depuis la liste.</div> : (
                <ul className="divide-y text-sm">{lignes.map((l, i) => (
                  <li key={l.ref} className="flex items-center gap-2 px-3 py-2"><span className="min-w-0 flex-1 truncate">{l.designation}</span>
                    <Input type="number" min={0} value={l.qte} onChange={(e) => setL(i, { qte: Number(e.target.value) })} className="h-8 w-20 text-right" aria-label={`Quantité ${l.designation}`} /><span className="w-12 text-xs text-muted-foreground">{l.unite}</span>
                    <span className="w-24 text-right tabular-nums">{fmtEur(l.qte * l.pu)}</span>
                    <Button size="icon" variant="ghost" className="h-7 w-7" aria-label="Retirer" onClick={() => setLignes((ls) => ls.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" /></Button></li>))}
                  <li className="flex justify-between px-3 py-2 font-semibold"><span>Total HTVA</span><span className="tabular-nums">{fmtEur(ht)}</span></li></ul>
              )}
            </div>
          </div>
          <div className="flex justify-end"><Button disabled={!canNext1} onClick={() => setStep(2)}>Continuer vers les conditions</Button></div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Délai d'intervention" value={cond.delai} onChange={(v) => setCond({ ...cond, delai: v })} />
            <Field label="Date de démarrage" type="date" value={cond.demarrage} onChange={(v) => setCond({ ...cond, demarrage: v })} />
            <Field label="Conditions de paiement" value={cond.paiement} onChange={(v) => setCond({ ...cond, paiement: v })} hint={CONDITIONS_TEXTE} />
            <Field label="Contact Derey sur chantier" value={cond.contact} onChange={(v) => setCond({ ...cond, contact: v })} />
            <div className="sm:col-span-2"><Field label="Adresse du chantier" value={cond.adresse} onChange={(v) => setCond({ ...cond, adresse: v })} /></div>
          </div>
          <div className="flex justify-between"><Button variant="outline" onClick={() => setStep(1)}>Retour</Button><Button onClick={() => void goStep3()}><Sparkles className="h-4 w-4" />Préparer le bon de commande</Button></div>
        </div>
      )}

      {step === 3 && preparing && (
        <div className="space-y-3 rounded-lg border p-5"><div className="flex items-center gap-2 text-sm text-primary"><Sparkles className="h-4 w-4 animate-pulse" />L'IA prépare le bon de commande…</div>
          <Skeleton className="h-6 w-1/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /></div>
      )}

      {step === 3 && !preparing && (
        <div className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_280px]">
            <div className="min-w-0 overflow-hidden rounded-lg border">
              <div className="flex items-center gap-2 border-b bg-ok/10 px-3 py-1.5 text-xs"><FileSpreadsheet className="h-4 w-4 text-ok" /><span className="font-medium">{fichier}</span><span className="text-muted-foreground">· {chemin}</span></div>
              <div className="overflow-x-auto"><table className="w-full border-collapse text-sm">
                <thead><tr className="bg-secondary/60 text-xs text-muted-foreground"><th className="w-8 border-r" />{["A", "B", "C", "D", "E", "F"].map((c) => <th key={c} className="border-r px-2 py-1 font-normal last:border-r-0">{c}</th>)}</tr></thead>
                <tbody>
                  <Row n={1}><td colSpan={4} className="px-2 py-2 text-base font-bold">DEREY SA · Entreprise générale de construction</td><td colSpan={2} className="px-2 text-right text-xs text-muted-foreground">Bon de commande <b className="text-foreground">{num}</b><br />Date : {fmtDate(existing?.date ?? todayIso())}</td></Row>
                  <Row n={2}><td colSpan={3} className="px-2 py-1.5 align-top text-xs"><div className="text-muted-foreground">Fournisseur</div><b>{fournisseur}</b><div>{emailDe(fournisseur)}</div></td><td colSpan={3} className="px-2 py-1.5 align-top text-xs"><div className="text-muted-foreground">Chantier</div><b>{chantier.nom}</b> · {lot}<div>{cond.adresse}</div></td></Row>
                  <tr className="border-y bg-secondary/40 text-xs font-medium"><td className="border-r text-center text-muted-foreground">3</td><td className="px-2 py-1">Réf.</td><td className="px-2">Désignation</td><td className="px-2">Unité</td><td className="px-2 text-right">Quantité</td><td className="px-2 text-right">Prix unitaire</td><td className="px-2 text-right">Total</td></tr>
                  {lignes.map((l, i) => (
                    <Row key={l.ref + i} n={4 + i}>
                      <td className="px-2 py-1 font-mono text-xs">{l.ref}</td><td className="px-2">{l.designation}</td><td className="px-2 text-xs">{l.unite}</td>
                      <td className="px-1 text-right">{readonly ? <span className="tabular-nums">{l.qte}</span> : <input type="number" min={0} value={l.qte} aria-label={`Quantité ligne ${i + 1}`} onChange={(e) => setL(i, { qte: Number(e.target.value) })} className="h-7 w-20 rounded border bg-background px-1.5 text-right tabular-nums" />}</td>
                      <td className="px-1 text-right">{readonly ? <span className="tabular-nums">{fmtEur(l.pu)}</span> : <input type="number" min={0} step="0.01" value={l.pu} aria-label={`Prix unitaire ligne ${i + 1}`} onChange={(e) => setL(i, { pu: Number(e.target.value) })} className="h-7 w-24 rounded border bg-background px-1.5 text-right tabular-nums" />}</td>
                      <td className="whitespace-nowrap px-2 text-right tabular-nums">{fmtEur(l.qte * l.pu)}</td>
                    </Row>
                  ))}
                  <Row n={4 + lignes.length} className="font-semibold"><td colSpan={5} className="px-2 py-1.5 text-right">Total HTVA</td><td className="whitespace-nowrap px-2 text-right tabular-nums">{fmtEur(ht)}</td></Row>
                  <Row n={5 + lignes.length}><td colSpan={5} className="px-2 py-1 text-right text-xs">{tva.label}</td><td className="whitespace-nowrap px-2 text-right text-xs tabular-nums">{type === "Sous-traitance" ? "—" : fmtEur(tva.tva)}</td></Row>
                  {type === "Fourniture" && <Row n={6 + lignes.length} className="font-semibold"><td colSpan={5} className="px-2 py-1 text-right">Total TVAC</td><td className="whitespace-nowrap px-2 text-right tabular-nums">{fmtEur(tva.ttc)}</td></Row>}
                  <Row n={(type === "Fourniture" ? 7 : 6) + lignes.length}><td colSpan={6} className="px-2 py-2 text-xs"><b>Conditions :</b> paiement à {cond.paiement}. Délai : {cond.delai}. Démarrage le {fmtDate(cond.demarrage)}. Retenue de garantie de {CONDITIONS_DEREY.retenue} % jusqu'à la réception provisoire.<br /><b>Contact Derey sur chantier :</b> {cond.contact}</td></Row>
                </tbody>
              </table></div>
            </div>
            <aside className="h-fit rounded-lg border border-warn/40 bg-warn/5">
              <div className="flex items-center gap-2 border-b border-warn/30 px-3 py-2.5 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" />Points à vérifier</div>
              {points.length === 0 ? <div className="flex items-center gap-2 px-3 py-3 text-sm text-ok"><CheckCircle2 className="h-4 w-4" />Rien à signaler</div>
                : <ul className="space-y-2 p-3 text-sm">{points.map((p) => <li key={p} className="flex gap-2"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-warn" />{p}</li>)}</ul>}
              <div className="border-t border-warn/30 px-3 py-2 text-xs text-muted-foreground">L'agent « Commandes » signale ; c'est vous qui relisez et envoyez.</div>
            </aside>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {!readonly && <Button variant="ghost" className="mr-auto" onClick={() => setStep(2)}>Retour</Button>}
            <Button variant="outline" onClick={() => toast.success(`${fichier} téléchargé`)}><Download className="h-4 w-4" />Télécharger l'Excel</Button>
            {!readonly && <Button variant="outline" onClick={() => { saveCommande(build("Brouillon")); toast.success(`Brouillon ${num} enregistré`); onClose(); }}><Save className="h-4 w-4" />Enregistrer en brouillon</Button>}
            {!readonly && <Button onClick={ouvrirMail} disabled={lignes.length === 0}><Send className="h-4 w-4" />Envoyer au fournisseur</Button>}
            {statut === "Envoyée" && <Button onClick={() => setConfOpen(true)}><CheckCircle2 className="h-4 w-4" />Marquer confirmée</Button>}
          </div>
        </div>
      )}

      <Dialog open={mailOpen} onOpenChange={setMailOpen}>
        <DialogContent className="sm:max-w-xl">
          <DialogHeader><DialogTitle className="flex items-center gap-2"><Mail className="h-4 w-4" />Envoyer le bon de commande</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Field label="Destinataire" value={mail.to} onChange={(v) => setMail({ ...mail, to: v })} />
            <Field label="Objet" value={mail.objet} onChange={(v) => setMail({ ...mail, objet: v })} />
            <div className="space-y-1.5"><Label htmlFor="mail-texte">Message</Label><Textarea id="mail-texte" className="min-h-40 text-sm" value={mail.texte} onChange={(e) => setMail({ ...mail, texte: e.target.value })} /></div>
            <div className="inline-flex items-center gap-2 rounded-md border bg-secondary/50 px-2.5 py-1.5 text-xs"><Paperclip className="h-3.5 w-3.5" />{fichier}</div>
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setMailOpen(false)}>Annuler</Button><Button onClick={envoyer} disabled={!mail.to.trim()}><Send className="h-4 w-4" />Envoyer</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={confOpen} onOpenChange={setConfOpen} fileRef={fileRef} onConfirm={() => { saveCommande(build("Confirmée")); setConfOpen(false); toast.success(`Commande ${num} confirmée`); onClose(); }} />
    </div>
  );
}

function ConfirmDialog({ open, onOpenChange, onConfirm, fileRef }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: () => void; fileRef: RefObject<HTMLInputElement | null> }) {
  const [name, setName] = useState<string | null>(null);
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setName(null); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>Marquer la commande confirmée</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Déposez l'exemplaire du bon de commande signé par le fournisseur.</p>
        <label className="flex cursor-pointer flex-col items-center gap-2 rounded-lg border-2 border-dashed px-6 py-6 text-sm text-muted-foreground hover:bg-accent/40">
          <Upload className="h-5 w-5" />{name ? <span className="font-medium text-foreground">{name}</span> : "Choisir le bon signé (PDF)"}
          <input ref={fileRef} type="file" className="sr-only" aria-label="Bon signé" onChange={(e) => setName(e.target.files?.[0]?.name ?? null)} />
        </label>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button><Button disabled={!name} onClick={onConfirm}>Confirmer</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Row({ n, children, className = "" }: { n: number; children: ReactNode; className?: string }) {
  return <tr className={`border-b ${className}`}><td className="w-8 border-r bg-secondary/40 text-center text-xs text-muted-foreground">{n}</td>{children}</tr>;
}

function Field({ label, value, onChange, type = "text", hint }: { label: string; value: string; onChange: (v: string) => void; type?: string; hint?: string }) {
  const id = "f-" + label.replace(/\W+/g, "-");
  return <div className="space-y-1.5"><Label htmlFor={id}>{label}</Label><Input id={id} type={type} value={value} onChange={(e) => onChange(e.target.value)} />{hint && <p className="text-xs text-muted-foreground">{hint}</p>}</div>;
}

function LignesTable({ lignes, compare }: { lignes: LigneCommande[]; compare: LigneCommande[] | null }) {
  const tot = totalLignes(lignes), totN = compare ? totalLignes(compare) : 0;
  return (
    <div className="overflow-x-auto"><table className="w-full text-sm">
      <thead className="border-b bg-secondary/40 text-xs text-muted-foreground"><tr><th className="px-3 py-2 text-left font-medium">Réf.</th><th className="px-3 text-left font-medium">Désignation</th><th className="px-3 text-right font-medium">Qté</th><th className="px-3 text-right font-medium">Prix unitaire</th><th className="px-3 text-right font-medium">Total</th>{compare && <><th className="px-3 text-right font-medium">Nouvelle offre</th><th className="px-3 text-right font-medium">Écart</th></>}</tr></thead>
      <tbody>
        {lignes.map((l, i) => { const n = compare?.[i]; const t = l.qte * l.pu; const tn = n ? n.qte * n.pu : 0; return (
          <tr key={l.ref} className="border-b last:border-0"><td className="px-3 py-2 font-mono text-xs">{l.ref}</td><td className="px-3">{l.designation}</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{l.qte} {l.unite}</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(l.pu)}</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(t)}</td>
            {compare && <><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(tn)}</td><td className="whitespace-nowrap px-3 text-right text-xs tabular-nums text-warn">{fmtEcart(ecartPct(tn, t))}</td></>}</tr>); })}
        <tr className="bg-secondary/40 font-semibold"><td colSpan={4} className="px-3 py-2">Total HTVA</td><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(tot)}</td>
          {compare && <><td className="whitespace-nowrap px-3 text-right tabular-nums">{fmtEur(totN)}</td><td className="whitespace-nowrap px-3 text-right tabular-nums text-warn">{fmtEcart(ecartPct(totN, tot))}</td></>}</tr>
      </tbody>
    </table></div>
  );
}
