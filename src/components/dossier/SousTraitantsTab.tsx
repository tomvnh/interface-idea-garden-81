import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Award, Mail, Paperclip, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { LOTS, OFFRES_LOT2, SOUS_TRAITANTS } from "@/data/mock";
import { useLines, useStore } from "@/lib/store";
import { fmtEur, nowStr } from "@/lib/format";
import { sleep } from "./bits";

const PJ = ["Extrait_metre_menuiseries.xlsx", "CSC_menuiseries.pdf", "Plans_chassis.pdf"];

export function SousTraitantsTab({ dossierId, nom }: { dossierId: string; nom: string }) {
  const lots = LOTS.filter((l) => l.sousTraite);
  return (
    <Accordion type="multiple" defaultValue={lots.map((l) => String(l.num))} className="space-y-3">
      {lots.map((lot) => (
        <AccordionItem key={lot.num} value={String(lot.num)} className="rounded-lg border bg-background px-4">
          <AccordionTrigger className="hover:no-underline"><span>Lot {lot.num} – {lot.nom}</span></AccordionTrigger>
          <AccordionContent><LotPanel dossierId={dossierId} nom={nom} lot={lot.num} lotNom={lot.nom} /></AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}

function LotPanel({ dossierId, nom, lot, lotNom }: { dossierId: string; nom: string; lot: number; lotNom: string }) {
  const carnet = SOUS_TRAITANTS.filter((s) => s.lot === lotNom);
  const [sel, setSel] = useState<string[]>(carnet.map((s) => s.id));
  const [loading, setLoading] = useState(false);
  const [drafts, setDrafts] = useState<{ id: string; to: string; email: string; sujet: string; corps: string; sent?: string }[]>([]);
  const lines = useLines(dossierId).filter((l) => l.lot === lot);
  const commit = useStore((s) => s.commit);
  const gagne = useStore((s) => s.dossiers.find((d) => d.id === dossierId)?.statut === "gagne");
  const offreChantier = useStore((s) => { const ch = s.chantiers.find((c) => c.dossierId === dossierId); return ch ? s.offres.find((o) => o.chantierId === ch.id && o.lot === lotNom)?.fournisseur : undefined; });
  const [retenu, setRetenu] = useState<string | null>(gagne && offreChantier && OFFRES_LOT2.some((o) => o.st === offreChantier) ? offreChantier : null);

  const prepare = async () => {
    setLoading(true); setDrafts([]); await sleep(1300);
    setDrafts(carnet.filter((s) => sel.includes(s.id)).map((s) => ({ id: s.id, to: s.nom, email: s.email, sujet: `Demande de prix – ${nom} – ${lotNom}`,
      corps: `Bonjour,\n\nNous remettons prix pour le chantier ${nom} (remise le 16/02/2027). Pourriez-vous nous transmettre votre offre pour le lot ${lotNom} ?\n\nVous trouverez en pièces jointes l'extrait du métré, les articles du cahier des charges (notamment l'art. 4.3 : triple vitrage imposé) et les plans des châssis.\n\nMerci de nous répondre pour le 11/02/2027.\n\nBien à vous,\nPerrine – Derey` })));
    setLoading(false);
  };

  const totals = OFFRES_LOT2.map((o) => lines.reduce((a, l) => a + (o.prix[l.id] ?? 0) * l.qte, 0));
  const retenir = (st: string) => {
    const o = OFFRES_LOT2.find((x) => x.st === st)!;
    commit(dossierId, `Offre ${st} retenue pour le lot ${lot} : prix reportés dans le bordereau.`, (ls) => ls.map((l) => {
      const p = o.prix[l.id]; if (l.lot !== lot || p == null) return l;
      return { ...l, pu: p, st: p, fourniture: 0, heures: 0, source: `Offre ${st}, 01/2027`, sourceDate: "01/2027", conf: "vert" };
    }));
    setRetenu(st); toast.success("Prix reportés dans le bordereau", { description: `Offre ${st} retenue pour le lot ${lot}` });
  };

  return (
    <div className="space-y-5 pt-1">
      <div>
        <div className="mb-2 text-sm font-medium">1. Sous-traitants du carnet</div>
        <div className="flex flex-wrap gap-2">{carnet.map((s) => <label key={s.id} className="flex cursor-pointer items-center gap-2 rounded-lg border px-3 py-2 text-sm"><Checkbox checked={sel.includes(s.id)} onCheckedChange={(c) => setSel((x) => (c ? [...x, s.id] : x.filter((y) => y !== s.id)))} />{s.nom}<span className="text-xs text-muted-foreground">{s.note}</span></label>)}</div>
        <Button className="mt-3" onClick={prepare} disabled={!sel.length || loading}><Sparkles className="h-4 w-4" />Préparer les demandes de prix</Button>
      </div>
      {loading && <div className="grid gap-3 md:grid-cols-3">{sel.map((s) => <div key={s} className="space-y-2 rounded-lg border p-4"><Skeleton className="h-4 w-1/2" /><Skeleton className="h-3 w-full" /><Skeleton className="h-24 w-full" /></div>)}</div>}
      {drafts.length > 0 && <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{drafts.map((d) => (
        <div key={d.id} className="space-y-2 rounded-lg border bg-surface p-4">
          <div className="flex items-center justify-between"><div className="flex items-center gap-2 text-sm font-medium"><Mail className="h-4 w-4 text-primary" />{d.to}</div>{d.sent && <Badge variant="ok">Envoyé le {d.sent}</Badge>}</div>
          <div className="text-xs text-muted-foreground">À : {d.email}</div>
          <Input className="h-8 bg-background text-sm" value={d.sujet} onChange={(e) => setDrafts((x) => x.map((y) => (y.id === d.id ? { ...y, sujet: e.target.value } : y)))} />
          <Textarea className="min-h-36 bg-background text-xs" value={d.corps} onChange={(e) => setDrafts((x) => x.map((y) => (y.id === d.id ? { ...y, corps: e.target.value } : y)))} />
          <div className="flex flex-wrap gap-1">{PJ.map((p) => <Badge key={p} variant="secondary"><Paperclip className="mr-1 h-3 w-3" />{p}</Badge>)}</div>
          <Button size="sm" className="w-full" disabled={!!d.sent} onClick={() => { setDrafts((x) => x.map((y) => (y.id === d.id ? { ...y, sent: nowStr() } : y))); toast.success(`Demande envoyée à ${d.to}`); }}><Send className="h-4 w-4" />{d.sent ? "Envoyé" : "Envoyer"}</Button>
        </div>))}</div>}
      <div>
        <div className="mb-2 text-sm font-medium">Comparatif des offres – Lot {lot} {lotNom}</div>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full text-sm">
            <thead className="bg-secondary text-xs"><tr><th className="px-3 py-2 text-left">Ligne du métré</th><th className="px-3 text-right">Qté</th>{OFFRES_LOT2.map((o) => <th key={o.st} className="px-3 py-2 text-right"><div>{o.st}</div><div className="mt-1 flex flex-wrap justify-end gap-1">{o.alertes.map((a) => <Badge key={a} variant={a === "Ligne non chiffrée" ? "bad" : "warn"}>{a}</Badge>)}</div></th>)}</tr></thead>
            <tbody>
              {lines.map((l) => { const ps = OFFRES_LOT2.map((o) => o.prix[l.id]).filter((x): x is number => x != null); const min = Math.min(...ps); return (
                <tr key={l.id} className="border-t"><td className="px-3 py-2">{l.id} {l.designation}</td><td className="px-3 text-right tabular-nums">{l.qte} {l.unite}</td>
                  {OFFRES_LOT2.map((o) => { const p = o.prix[l.id]; return <td key={o.st} className={`px-3 text-right tabular-nums ${p === min ? "bg-ok/10 font-medium" : ""}`}>{p == null ? <Badge variant="bad">Ligne non chiffrée</Badge> : <>{fmtEur(p)}{p !== min && <span className="ml-1.5 text-xs text-warn">+{(((p - min) / min) * 100).toFixed(1).replace(".", ",")} %</span>}</>}</td>; })}
                </tr>); })}
              <tr className="border-t bg-secondary/50 font-semibold"><td className="px-3 py-2" colSpan={2}>Total</td>{totals.map((t, i) => <td key={i} className="px-3 text-right tabular-nums">{fmtEur(t)}</td>)}</tr>
              <tr className="border-t text-xs"><td className="px-3 py-2 text-muted-foreground" colSpan={2}>Écart vs offre la moins chère</td>{totals.map((t, i) => { const m = Math.min(...totals); return <td key={i} className="px-3 text-right tabular-nums">{t === m ? <Badge variant="ok">Moins chère</Badge> : <span className="text-warn">+{(((t - m) / m) * 100).toFixed(1).replace(".", ",")} %</span>}</td>; })}</tr>
              <tr className="border-t"><td colSpan={2} />{OFFRES_LOT2.map((o) => <td key={o.st} className="px-3 py-2 text-right">{retenu === o.st ? <div className="flex flex-col items-end gap-1"><Badge variant="ok"><Award className="mr-1 h-3 w-3" />Offre retenue</Badge>{gagne
                ? <Link to="/dossiers/$id" params={{ id: dossierId }} search={{ tab: "commandes", lot: lotNom }} className="text-xs font-medium text-primary hover:underline">Préparer la commande</Link>
                : <span className="text-[11px] font-normal text-muted-foreground">Sera proposée à la commande si le chantier est gagné</span>}</div> : <Button size="sm" variant="outline" onClick={() => retenir(o.st)}>Retenir cette offre</Button>}</td>)}</tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
