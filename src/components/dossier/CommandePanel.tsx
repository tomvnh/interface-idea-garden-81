import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, CheckCircle2, Download, FileUp, Mail, Paperclip, Plus, Save, Search, Send, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { CMD_VARIANT } from "@/components/pilotage/ui";
import { ARTICLES, CONDITIONS_DEREY, FOURNISSEURS, PILOTAGE_TODAY, SOUS_TRAITANTS, USERS, cheminCommandes, nomFichierBC, type Chantier, type Commande, type LigneCommande, type OffreRetenue } from "@/data/mock";
import { ecartPct, nextNum, offreExpiree, pointsAVerifier, recalc, totalLignes } from "@/lib/commandes";
import { fmtDate, fmtEur, fmtNum } from "@/lib/format";
import { useStore } from "@/lib/store";
import { ContratBloc } from "@/components/chantier/Contrat";
import { sleep } from "./bits";

export type Cible = { kind: "lot"; lot: string } | { kind: "fourniture"; lot?: string | undefined } | { kind: "cmd"; id: string };

const TODAY = PILOTAGE_TODAY.toISOString().slice(0, 10);
const pctTxt = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toLocaleString("fr-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const emailDe = (nom: string) => SOUS_TRAITANTS.find((s) => s.nom === nom)?.email ?? FOURNISSEURS.find((f) => f.nom === nom)?.email ?? "";
/** Hausse fictive des prix lus dans l'offre de reconsultation. */
const HAUSSE = [1.04, 1.025, 1.05, 0.99, 1.03, 1.06, 1.02, 1.035];

export function CommandePanel({ chantier, cible, onClose }: { chantier: Chantier; cible: Cible | null; onClose: () => void }) {
  return (
    <Sheet open={!!cible} onOpenChange={(o) => !o && onClose()}>
      <SheetContent side="right" className="w-full overflow-y-auto sm:max-w-5xl">
        {cible && <PanelBody key={JSON.stringify(cible)} chantier={chantier} cible={cible} onClose={onClose} />}
      </SheetContent>
    </Sheet>
  );
}

function PanelBody({ chantier, cible, onClose }: { chantier: Chantier; cible: Cible; onClose: () => void }) {
  const commandes = useStore((s) => s.commandes);
  const offres = useStore((s) => s.offres);
  const save = useStore((s) => s.saveCommande);
  const existing = cible.kind === "cmd" ? commandes.find((c) => c.id === cible.id) : undefined;
  const fourniture = cible.kind === "fourniture" || existing?.type === "Fourniture";
  const [lot, setLot] = useState(existing?.lot ?? (cible.kind === "cmd" ? "" : cible.lot) ?? chantier.lots[0]!.nom);
  const lotC = chantier.lots.find((l) => l.nom === lot);
  const offreSoumission = fourniture ? null : offres.find((o) => o.chantierId === chantier.id && o.lot === lot) ?? null;
  const gest = USERS.find((u) => u.id === chantier.gestionnaire)?.nom ?? chantier.gestionnaire;

  const [step, setStep] = useState<1 | 2 | 3>(existing ? 3 : 1);
  // Étape 1 : offre (ou articles)
  const [reco, setReco] = useState<"non" | "lecture" | "lue">("non");
  const [recoFichier, setRecoFichier] = useState("");
  const nouvelle = useMemo<OffreRetenue | null>(() => offreSoumission && { ...offreSoumission, date: TODAY, lignes: offreSoumission.lignes.map((l, i) => recalc({ ...l, pu: Math.round(l.pu * HAUSSE[i % HAUSSE.length]! * 100) / 100 })) }, [offreSoumission]);
  const offre = reco === "lue" ? nouvelle : offreSoumission;
  const [fournisseur, setFournisseur] = useState(existing?.fournisseur ?? (fourniture ? FOURNISSEURS[0]!.nom : offreSoumission?.fournisseur ?? ""));
  const [libre, setLibre] = useState(false);
  const [q, setQ] = useState("");
  const [articles, setArticles] = useState<LigneCommande[]>([]);
  // Étape 2 : conditions
  const [cond, setCond] = useState({
    delai: existing?.delai ?? (fourniture ? "Livraison sous 5 jours ouvrables" : "Intervention sous 3 semaines"),
    demarrage: existing?.demarrageLe ?? lotC?.demarrage ?? chantier.demarrage,
    paiement: existing?.paiement ?? CONDITIONS_DEREY.paiement,
    contact: existing?.contact ?? gest,
    adresse: existing?.adresse ?? chantier.adresse,
  });
  // Étape 3 : bon
  const [preparing, setPreparing] = useState(false);
  const [lignes, setLignes] = useState<LigneCommande[]>(existing?.lignes ?? []);
  const [num] = useState(existing?.num ?? nextNum(commandes));
  const [mail, setMail] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const allerAuBon = async () => {
    setStep(3); setPreparing(true);
    setLignes(fourniture ? articles.map(recalc) : (offre?.lignes ?? []).map((l) => ({ ...l })));
    await sleep(1500); setPreparing(false);
  };
  const lireOffre = async (f: string) => { setRecoFichier(f); setReco("lecture"); await sleep(1500); setReco("lue"); };

  const total = totalLignes(lignes);
  const points = existing && existing.alertes.length ? existing.alertes : pointsAVerifier(fourniture ? null : offre, lignes);
  const fichier = nomFichierBC(chantier.nom, lot, fournisseur || "Fournisseur");
  const build = (statut: Commande["statut"]): Commande => ({
    id: existing?.id ?? "n" + Date.now().toString(36), chantierId: chantier.id, num, date: existing?.statut === "Envoyée" || existing?.statut === "Confirmée" ? existing.date : TODAY,
    fournisseur, lot, montant: total, statut, type: fourniture ? "Fourniture" : "Sous-traitance", lignes,
    delai: cond.delai, demarrageLe: cond.demarrage, paiement: cond.paiement, contact: cond.contact, adresse: cond.adresse, alertes: points, fichier, chemin: cheminCommandes(chantier.nom),
  });
  const readOnly = existing && existing.statut !== "Brouillon";

  const etapes = [fourniture ? "Articles" : "Offre", "Conditions", "Bon de commande"] as const;
  const peutContinuer = fourniture ? !!fournisseur.trim() && articles.length > 0 : !!offre;

  return (
    <div className="space-y-5">
      <SheetHeader>
        <SheetTitle className="flex flex-wrap items-center gap-2">{existing ? `Commande ${existing.num}` : fourniture ? "Nouvelle commande de fournitures" : "Préparer la commande"}{existing && <Badge variant={CMD_VARIANT[existing.statut]}>{existing.statut}</Badge>}</SheetTitle>
        <p className="text-sm text-muted-foreground">{chantier.nom} · {lot}{fournisseur ? ` · ${fournisseur}` : ""}</p>
      </SheetHeader>
      <ol className="grid grid-cols-3 gap-2">
        {etapes.map((e, i) => { const n = (i + 1) as 1 | 2 | 3; const on = step === n, done = step > n; return (
          <li key={e}><button type="button" disabled={!!existing || n > step} onClick={() => setStep(n)} className={`flex w-full items-center gap-2 rounded-lg border px-3 py-2 text-left text-sm ${on ? "border-primary bg-accent font-medium" : done ? "text-foreground" : "text-muted-foreground"}`}>
            <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs ${on ? "bg-primary text-primary-foreground" : done ? "bg-ok/15 text-ok" : "bg-secondary"}`}>{done ? <CheckCircle2 className="h-4 w-4" /> : n}</span>{n}) {e}</button></li>); })}
      </ol>

      {step === 1 && !fourniture && (
        <div className="space-y-4">
          {!offreSoumission ? <p className="text-sm text-muted-foreground">Aucune offre retenue pour ce lot.</p> : <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-surface px-4 py-3 text-sm">
              <div><div className="font-medium">Offre retenue en soumission : {offreSoumission.fournisseur}</div><div className="text-muted-foreground">Offre du {fmtDate(offreSoumission.date)} · validité {offreSoumission.validiteJours} jours</div></div>
              <div className="text-lg font-semibold tabular-nums">{fmtEur(totalLignes(offreSoumission.lignes))} <span className="text-xs font-normal text-muted-foreground">HTVA</span></div>
            </div>
            {offreExpiree(offreSoumission) && reco !== "lue" && <div className="flex items-center gap-2 rounded-md border-l-4 border-l-warn bg-warn/10 px-3 py-2 text-sm"><AlertTriangle className="h-4 w-4 shrink-0 text-warn" />Offre du {fmtDate(offreSoumission.date)}, validité dépassée : reconsulter ou confirmer les prix</div>}
            {reco === "non" && <label className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-primary hover:underline"><FileUp className="h-4 w-4" />Utiliser une nouvelle offre (reconsultation)<input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void lireOffre(f.name); }} /></label>}
            {reco === "lecture" && <div className="space-y-2"><div className="flex items-center gap-2 text-sm font-medium text-primary"><Sparkles className="h-4 w-4 animate-pulse" />L'IA lit l'offre…</div><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-5/6" /><Skeleton className="h-4 w-2/3" /></div>}
            {reco === "lue" && <div className="flex flex-wrap items-center gap-2 text-sm"><Badge variant="ai"><Paperclip className="mr-1 h-3 w-3" />{recoFichier}</Badge>Nouvelle offre du {fmtDate(TODAY)} · écart total <b className="text-warn">{pctTxt(ecartPct(totalLignes(offreSoumission.lignes), totalLignes(nouvelle!.lignes)))}</b><Button variant="ghost" size="sm" onClick={() => setReco("non")}>Revenir à l'offre de soumission</Button></div>}
            <LignesTable lignes={offre!.lignes} ref_={reco === "lue" ? offreSoumission.lignes : undefined} />
          </>}
        </div>
      )}

      {step === 1 && fourniture && (
        <div className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1.5"><Label>Fournisseur</Label>
              {libre ? <Input placeholder="Nom du fournisseur" value={fournisseur} onChange={(e) => setFournisseur(e.target.value)} /> : (
                <Select value={fournisseur} onValueChange={setFournisseur}><SelectTrigger><SelectValue placeholder="Choisir dans le carnet" /></SelectTrigger><SelectContent>{[...FOURNISSEURS.map((f) => f.nom), ...SOUS_TRAITANTS.filter((s) => s.lot === "Gros œuvre").map((s) => s.nom)].map((n) => <SelectItem key={n} value={n}>{n}</SelectItem>)}</SelectContent></Select>)}
              <button type="button" className="text-left text-xs text-primary hover:underline" onClick={() => { setLibre(!libre); setFournisseur(""); }}>{libre ? "Choisir dans le carnet" : "Saisie libre"}</button>
            </div>
            <div className="grid gap-1.5"><Label>Lot</Label><Select value={lot} onValueChange={setLot}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{chantier.lots.map((l) => <SelectItem key={l.nom} value={l.nom}>{l.nom}</SelectItem>)}</SelectContent></Select></div>
          </div>
          <div className="rounded-lg border">
            <div className="relative border-b p-2"><Search className="absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" /><Input className="pl-9" placeholder="Rechercher un article interne (blocs, mortier, treillis…)" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <div className="max-h-52 overflow-y-auto">{ARTICLES.filter((a) => (a.ref + a.designation).toLowerCase().includes(q.toLowerCase())).map((a) => { const added = articles.some((x) => x.ref === a.ref); return (
              <div key={a.ref} className="flex items-center gap-3 border-b px-3 py-1.5 text-sm last:border-0"><span className="w-20 font-mono text-xs text-muted-foreground">{a.ref}</span><span className="flex-1">{a.designation}</span><span className="tabular-nums text-muted-foreground">{fmtEur(a.pu)} / {a.unite}</span>
                <Button size="sm" variant="outline" disabled={added} onClick={() => setArticles((x) => [...x, { ref: a.ref, designation: a.designation, unite: a.unite, qte: 1, pu: a.pu, total: a.pu }])}><Plus className="h-3.5 w-3.5" />{added ? "Ajouté" : "Ajouter"}</Button></div>); })}</div>
          </div>
          {articles.length > 0 && <div className="overflow-x-auto rounded-lg border"><table className="w-full text-sm"><thead className="bg-secondary text-xs"><tr><th className="px-3 py-2 text-left">Réf.</th><th className="px-3 text-left">Désignation</th><th className="px-3 text-right">Quantité</th><th className="px-3 text-right">Prix unitaire</th><th className="px-3 text-right">Total</th><th /></tr></thead>
            <tbody>{articles.map((a) => <tr key={a.ref} className="border-t"><td className="px-3 py-1.5 font-mono text-xs">{a.ref}</td><td className="px-3">{a.designation}</td><td className="px-3 text-right"><Input type="number" min={0} className="ml-auto h-8 w-24 text-right" aria-label={`Quantité ${a.designation}`} value={a.qte} onChange={(e) => setArticles((x) => x.map((y) => (y.ref === a.ref ? recalc({ ...y, qte: Number(e.target.value) }) : y)))} /></td><td className="px-3 text-right tabular-nums">{fmtEur(a.pu)}</td><td className="px-3 text-right tabular-nums">{fmtEur(recalc(a).total)}</td><td className="px-2"><Button size="icon" variant="ghost" aria-label="Retirer" onClick={() => setArticles((x) => x.filter((y) => y.ref !== a.ref))}><Trash2 className="h-4 w-4" /></Button></td></tr>)}</tbody></table></div>}
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="grid gap-1.5"><Label htmlFor="c-delai">Délai d'intervention</Label><Input id="c-delai" value={cond.delai} onChange={(e) => setCond({ ...cond, delai: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label htmlFor="c-dem">Date de démarrage</Label><Input id="c-dem" type="date" value={cond.demarrage} onChange={(e) => setCond({ ...cond, demarrage: e.target.value })} /></div>
          <div className="grid gap-1.5 sm:col-span-2"><Label htmlFor="c-pay">Conditions de paiement</Label><Textarea id="c-pay" value={cond.paiement} onChange={(e) => setCond({ ...cond, paiement: e.target.value })} /></div>
          <div className="grid gap-1.5"><Label>Contact Derey</Label><Select value={cond.contact} onValueChange={(v) => setCond({ ...cond, contact: v })}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{USERS.map((u) => <SelectItem key={u.id} value={u.nom}>{u.nom} ({u.role})</SelectItem>)}</SelectContent></Select></div>
          <div className="grid gap-1.5"><Label htmlFor="c-adr">Adresse du chantier</Label><Input id="c-adr" value={cond.adresse} onChange={(e) => setCond({ ...cond, adresse: e.target.value })} /></div>
        </div>
      )}

      {step === 3 && (preparing ? (
        <div className="space-y-3"><div className="flex items-center gap-2 text-sm font-medium text-primary"><Sparkles className="h-4 w-4 animate-pulse" />L'IA prépare le bon de commande…</div><Skeleton className="h-16 w-full" />{[0, 1, 2, 3, 4].map((i) => <Skeleton key={i} className="h-6 w-full" />)}</div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_260px]">
          <div className="min-w-0 overflow-hidden rounded-lg border bg-background">
            <div className="flex items-center gap-2 border-b bg-secondary/60 px-3 py-1.5 font-mono text-xs text-muted-foreground"><span className="rounded bg-ok/15 px-1.5 text-ok">xlsx</span>{fichier}</div>
            <div className="grid gap-3 border-b p-4 text-sm sm:grid-cols-3">
              <div><div className="text-lg font-bold tracking-tight text-primary">DEREY</div><div className="text-xs text-muted-foreground">Entreprise générale de construction</div><div className="mt-2 font-semibold">Bon de commande {num}</div><div className="text-xs text-muted-foreground">Date : {fmtDate(existing?.date ?? TODAY)}</div></div>
              <div><div className="text-xs uppercase text-muted-foreground">Fournisseur</div><div className="font-medium">{fournisseur}</div><div className="text-xs text-muted-foreground">{emailDe(fournisseur)}</div></div>
              <div><div className="text-xs uppercase text-muted-foreground">Chantier</div><div className="font-medium">{chantier.nom} – {lot}</div><div className="text-xs text-muted-foreground">{cond.adresse}</div></div>
            </div>
            <div className="overflow-x-auto"><table className="w-full text-sm">
              <thead className="bg-secondary text-xs"><tr><th className="px-3 py-1.5 text-left">Réf.</th><th className="px-3 text-left">Désignation</th><th className="px-3 text-left">Unité</th><th className="px-3 text-right">Quantité</th><th className="px-3 text-right">Prix unitaire</th><th className="px-3 text-right">Total HTVA</th></tr></thead>
              <tbody>{lignes.map((l, i) => (
                <tr key={l.ref + i} className="border-t"><td className="px-3 py-1 font-mono text-xs">{l.ref}</td><td className="px-3">{l.designation}</td><td className="px-3">{l.unite}</td>
                  <td className="px-2 text-right">{readOnly ? fmtNum(l.qte) : <Input type="number" aria-label={`Quantité ligne ${i + 1}`} className="ml-auto h-7 w-20 text-right tabular-nums" value={l.qte} onChange={(e) => setLignes((x) => x.map((y, j) => (j === i ? recalc({ ...y, qte: Number(e.target.value) }) : y)))} />}</td>
                  <td className="px-2 text-right">{readOnly ? fmtEur(l.pu) : <Input type="number" step="0.01" aria-label={`Prix unitaire ligne ${i + 1}`} className="ml-auto h-7 w-28 text-right tabular-nums" value={l.pu} onChange={(e) => setLignes((x) => x.map((y, j) => (j === i ? recalc({ ...y, pu: Number(e.target.value) }) : y)))} />}</td>
                  <td className="px-3 text-right tabular-nums">{fmtEur(l.total)}</td></tr>))}</tbody>
              <tfoot className="text-sm">
                <tr className="border-t bg-secondary/50 font-semibold"><td colSpan={5} className="px-3 py-1.5 text-right">Total HTVA</td><td className="px-3 text-right tabular-nums" data-testid="bc-total">{fmtEur(total)}</td></tr>
                {fourniture
                  ? <><tr className="border-t"><td colSpan={5} className="px-3 py-1 text-right">TVA 21 %</td><td className="px-3 text-right tabular-nums">{fmtEur(total * 0.21)}</td></tr><tr className="border-t font-semibold"><td colSpan={5} className="px-3 py-1 text-right">Total TVAC</td><td className="px-3 text-right tabular-nums">{fmtEur(total * 1.21)}</td></tr></>
                  : <tr className="border-t"><td colSpan={6} className="px-3 py-1 text-right text-xs text-muted-foreground">TVA : autoliquidation (art. 20 de l'AR n° 1), à déclarer par le cocontractant</td></tr>}
              </tfoot>
            </table></div>
            <div className="grid gap-2 border-t p-4 text-xs sm:grid-cols-2">
              <div><b>Délai :</b> {cond.delai} · démarrage le {fmtDate(cond.demarrage)}</div>
              <div><b>Contact Derey :</b> {cond.contact}</div>
              <div className="sm:col-span-2"><b>Conditions :</b> {cond.paiement}</div>
            </div>
          </div>
          <div className="space-y-3">
            <div className="rounded-lg border bg-card">
              <div className="flex items-center gap-2 border-b px-3 py-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-primary" />Points à vérifier</div>
              {points.length === 0 ? <p className="px-3 py-3 text-sm text-ok">Rien à signaler.</p> : <ul className="space-y-2 p-3">{points.map((p) => <li key={p} className="flex gap-2 rounded-md border-l-4 border-l-warn bg-warn/10 px-2.5 py-1.5 text-xs"><AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-warn" />{p}</li>)}</ul>}
              <p className="border-t px-3 py-2 text-[11px] text-muted-foreground">Agent Commandes · relisez avant d'envoyer, l'agent n'envoie rien seul.</p>
            </div>
            <Button variant="outline" className="w-full" onClick={() => toast.success(`${fichier} téléchargé`)}><Download className="h-4 w-4" />Télécharger l'Excel</Button>
            {!readOnly && <>
              <Button variant="outline" className="w-full" onClick={() => { save(build("Brouillon")); toast.success("Brouillon enregistré", { description: `${num} · ${lot}` }); onClose(); }}><Save className="h-4 w-4" />Enregistrer en brouillon</Button>
              <Button className="w-full" onClick={() => setMail(true)}><Send className="h-4 w-4" />Envoyer au fournisseur</Button>
            </>}
            {existing?.statut === "Envoyée" && <Button className="w-full" onClick={() => setConfirm(true)}><CheckCircle2 className="h-4 w-4" />Marquer confirmée</Button>}
            {existing?.statut === "Confirmée" && <div className="flex items-center gap-2 rounded-md bg-ok/10 px-3 py-2 text-sm text-ok"><CheckCircle2 className="h-4 w-4" />Confirmée par le fournisseur</div>}
          </div>
        </div>
      ))}
      {step === 3 && !preparing && existing && existing.type === "Sous-traitance" && <ContratBloc commande={existing} chantier={chantier} />}

      {step < 3 && <div className="flex justify-between border-t pt-4">
        <Button variant="ghost" onClick={() => (step === 1 ? onClose() : setStep(1))}>{step === 1 ? "Annuler" : "Retour"}</Button>
        <Button disabled={step === 1 ? !peutContinuer || reco === "lecture" : false} onClick={() => (step === 1 ? setStep(2) : void allerAuBon())}>{step === 1 ? "Continuer vers les conditions" : "Préparer le bon de commande"}</Button>
      </div>}

      <MailDialog open={mail} onOpenChange={setMail} num={num} chantier={chantier.nom} lot={lot} fournisseur={fournisseur} contact={cond.contact} fichier={fichier}
        onSend={() => { save(build("Envoyée")); setMail(false); toast.success(`Commande envoyée, classée dans ${cheminCommandes(chantier.nom).replace(/\/$/, "")}`); onClose(); }} />
      <ConfirmDialog open={confirm} onOpenChange={setConfirm} onConfirm={() => { save({ ...build("Confirmée") }); setConfirm(false); toast.success(`${num} confirmée par ${fournisseur}`); onClose(); }} />
    </div>
  );
}

function LignesTable({ lignes, ref_ }: { lignes: LigneCommande[]; ref_?: LigneCommande[] | undefined }) {
  return (
    <div className="overflow-x-auto rounded-lg border"><table className="w-full text-sm">
      <thead className="bg-secondary text-xs"><tr><th className="px-3 py-2 text-left">Réf.</th><th className="px-3 text-left">Désignation</th><th className="px-3 text-right">Quantité</th><th className="px-3 text-right">Prix unitaire</th><th className="px-3 text-right">Total HTVA</th>{ref_ && <th className="px-3 text-right">Écart</th>}</tr></thead>
      <tbody>{lignes.map((l, i) => <tr key={l.ref} className="border-t"><td className="px-3 py-1.5 font-mono text-xs">{l.ref}</td><td className="px-3">{l.designation}</td><td className="px-3 text-right tabular-nums">{fmtNum(l.qte)} {l.unite}</td><td className="px-3 text-right tabular-nums">{fmtEur(l.pu)}</td><td className="px-3 text-right tabular-nums">{fmtEur(l.total)}</td>
        {ref_ && <td className={`px-3 text-right text-xs tabular-nums ${l.pu > ref_[i]!.pu ? "text-warn" : "text-ok"}`}>{pctTxt(ecartPct(ref_[i]!.pu, l.pu))}</td>}</tr>)}</tbody>
      <tfoot><tr className="border-t bg-secondary/50 font-semibold"><td colSpan={4} className="px-3 py-1.5">Total</td><td className="px-3 text-right tabular-nums">{fmtEur(totalLignes(lignes))}</td>{ref_ && <td className="px-3 text-right text-xs tabular-nums text-warn">{pctTxt(ecartPct(totalLignes(ref_), totalLignes(lignes)))}</td>}</tr></tfoot>
    </table></div>
  );
}

function MailDialog({ open, onOpenChange, num, chantier, lot, fournisseur, contact, fichier, onSend }: { open: boolean; onOpenChange: (o: boolean) => void; num: string; chantier: string; lot: string; fournisseur: string; contact: string; fichier: string; onSend: () => void }) {
  const [to, setTo] = useState(""); const [sujet, setSujet] = useState(""); const [corps, setCorps] = useState("");
  useEffect(() => { if (!open) return; setTo(emailDe(fournisseur)); setSujet(`Bon de commande ${num} – ${chantier} – ${lot}`);
    setCorps(`Bonjour,\n\nVeuillez trouver en pièce jointe notre bon de commande ${num} pour le lot ${lot} du chantier ${chantier}.\n\nMerci de nous le renvoyer signé pour confirmation.\n\nBien à vous,\n${contact} – Derey`); }, [open, fournisseur, num, chantier, lot, contact]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle className="flex items-center gap-2"><Mail className="h-4 w-4 text-primary" />Envoyer au fournisseur</DialogTitle></DialogHeader>
        <div className="grid gap-3">
          <div className="grid gap-1.5"><Label htmlFor="m-to">Destinataire</Label><Input id="m-to" value={to} onChange={(e) => setTo(e.target.value)} placeholder="adresse@fournisseur.be" /></div>
          <div className="grid gap-1.5"><Label htmlFor="m-obj">Objet</Label><Input id="m-obj" value={sujet} onChange={(e) => setSujet(e.target.value)} /></div>
          <Textarea className="min-h-40 text-sm" value={corps} onChange={(e) => setCorps(e.target.value)} aria-label="Message" />
          <div><Badge variant="secondary"><Paperclip className="mr-1 h-3 w-3" />{fichier}</Badge></div>
        </div>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button><Button disabled={!to.trim()} onClick={onSend}><Send className="h-4 w-4" />Envoyer</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function ConfirmDialog({ open, onOpenChange, onConfirm }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: () => void }) {
  const [f, setF] = useState("");
  return (
    <Dialog open={open} onOpenChange={(o) => { onOpenChange(o); if (!o) setF(""); }}>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Marquer la commande confirmée</DialogTitle></DialogHeader>
        <label className="flex cursor-pointer flex-col items-center rounded-lg border border-dashed bg-surface px-4 py-6 text-center text-sm hover:border-primary">
          <FileUp className="mb-2 h-5 w-5 text-primary" /><span className="font-medium">Déposez l'exemplaire signé par le fournisseur</span><span className="text-xs text-muted-foreground">PDF ou image</span>
          <input type="file" className="hidden" aria-label="Exemplaire signé" onChange={(e) => setF(e.target.files?.[0]?.name ?? "")} />
          {f && <Badge variant="ok" className="mt-3">{f}</Badge>}
        </label>
        <DialogFooter><Button variant="outline" onClick={() => onOpenChange(false)}>Annuler</Button><Button disabled={!f} onClick={onConfirm}><CheckCircle2 className="h-4 w-4" />Marquer confirmée</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
