import { CONDITIONS_DEREY, LOTS, TAUX } from "@/data/mock";
import { Input } from "@/components/ui/input";
export function MargesTable() {
  return (<div className="rounded-lg border bg-background"><div className="border-b px-4 py-3 text-sm font-medium">Marges par lot</div>
    {[...LOTS.map((l) => ({ n: l.nom, m: l.marge })), { n: "Techniques", m: 10 }].map((l) => <div key={l.n} className="flex items-center justify-between border-b px-4 py-2 text-sm last:border-b-0"><span>{l.n}</span><div className="flex items-center gap-1"><Input defaultValue={l.m} className="h-8 w-16 text-right" /><span className="text-muted-foreground">%</span></div></div>)}</div>);
}
export function TauxTable() {
  return (<div className="rounded-lg border bg-background"><div className="border-b px-4 py-3 text-sm font-medium">Taux horaires</div>
    {TAUX.map((t) => <div key={t.type} className="flex items-center justify-between border-b px-4 py-2 text-sm last:border-b-0"><span>{t.type}</span><div className="flex items-center gap-1"><Input defaultValue={t.taux} className="h-8 w-16 text-right" /><span className="text-muted-foreground">€/h</span></div></div>)}</div>);
}
export function CommandesRules() {
  return (<div className="rounded-lg border bg-background"><div className="border-b px-4 py-3 text-sm font-medium">Règles des commandes</div>
    <div className="grid gap-1.5 border-b px-4 py-3 text-sm"><span>Conditions de paiement par défaut</span><Input defaultValue={CONDITIONS_DEREY.delaiPaiement + ", sans acompte"} className="h-8" /></div>
    <div className="flex items-center justify-between border-b px-4 py-2 text-sm"><span>Durée de validité d'une offre</span><div className="flex items-center gap-1"><Input defaultValue={CONDITIONS_DEREY.validiteOffre} className="h-8 w-16 text-right" /><span className="text-muted-foreground">jours</span></div></div>
    <div className="flex items-center justify-between px-4 py-2 text-sm"><span>Retenue de garantie</span><div className="flex items-center gap-1"><Input defaultValue={CONDITIONS_DEREY.retenue} className="h-8 w-16 text-right" /><span className="text-muted-foreground">%</span></div></div></div>);
}
