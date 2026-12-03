import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, FlaskConical, RotateCcw, Save, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { PageHeader } from "@/components/AppShell";
import { MargesTable, TauxTable } from "@/components/Rules";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { AGENTS, CONDITIONS_DEREY, DOSSIERS } from "@/data/mock";
import { sleep } from "@/components/dossier/bits";

export const Route = createFileRoute("/agents/$id")({
  loader: ({ params }) => { const a = AGENTS.find((x) => x.id === params.id); if (!a) throw notFound(); return a; },
  head: ({ loaderData }) => ({ meta: [{ title: loaderData ? `Agent ${loaderData.nom} · Chiffrage Derey` : "Agent introuvable" }, { name: "description", content: "Instructions, règles et versions d'un agent IA." }, { property: "og:title", content: loaderData ? `Agent ${loaderData.nom}` : "Agent introuvable" }, { property: "og:description", content: "Instructions, règles et versions d'un agent IA." }] }),
  component: Page,
});

function Page() {
  const a = Route.useLoaderData();
  const [txt, setTxt] = useState(a.instructions);
  const [vert, setVert] = useState([85]); const [orange, setOrange] = useState([60]);
  const [open, setOpen] = useState(false); const [dos, setDos] = useState("place-verte"); const [state, setState] = useState<"idle" | "run" | "done">("idle");
  const versions = [
    { v: a.version, date: a.modifLe, auteur: a.modifPar, resume: "Seuil d'âge des prix ramené à 18 mois" },
    { v: "v" + (parseFloat(a.version.slice(1)) - 0.1).toFixed(1), date: "12/12/2026", auteur: "BV", resume: "Ventilation fourniture / heures obligatoire" },
    { v: "v1.0", date: "03/10/2026", auteur: "MD", resume: "Première version" },
  ];
  const test = async () => { setState("run"); await sleep(1800); setState("done"); };
  return (
    <div>
      <div className="bg-background px-8 pt-5"><Link to="/agents" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Agents et règles</Link></div>
      <PageHeader title={`Agent ${a.nom}`} subtitle={`${a.version} · modifié par ${a.modifPar} le ${a.modifLe}`} actions={<>
        <Button variant="outline" onClick={() => { setState("idle"); setOpen(true); }}><FlaskConical className="h-4 w-4" />Tester sur un dossier</Button>
        <Button onClick={() => toast.success("Agent enregistré, nouvelle version créée")}><Save className="h-4 w-4" />Enregistrer</Button></>} />
      <div className="grid gap-6 px-8 py-6 lg:grid-cols-[1fr_400px]">
        <div className="space-y-6">
          <div className="rounded-lg border bg-background p-4"><div className="mb-2 text-sm font-medium">Instructions</div><Textarea className="min-h-[420px] text-sm leading-relaxed" value={txt} onChange={(e) => setTxt(e.target.value)} /></div>
          <div className="rounded-lg border bg-background"><div className="border-b px-4 py-3 text-sm font-medium">Historique des versions</div>
            {versions.map((v, i) => <div key={v.v} className="flex items-center gap-4 border-b px-4 py-3 text-sm last:border-b-0"><span className="w-12 font-mono text-xs">{v.v}</span><span className="w-24 text-muted-foreground">{v.date}</span><span className="w-8">{v.auteur}</span><span className="flex-1">{v.resume}</span>{i > 0 && <Button size="sm" variant="ghost" onClick={() => toast.success(`Version ${v.v} restaurée`)}><RotateCcw className="h-3.5 w-3.5" />Restaurer</Button>}</div>)}</div>
        </div>
        <div className="space-y-4">
          <div className="text-sm font-medium">Règles</div>
          {a.id === "commandes" ? (
            <div className="space-y-3 rounded-lg border bg-background p-4 text-sm">
              <div className="flex items-center justify-between gap-3"><span>Conditions de paiement par défaut</span><Input defaultValue={CONDITIONS_DEREY.paiement} className="h-8 w-48" /></div>
              <div className="flex items-center justify-between"><span>Durée de validité d'une offre</span><div className="flex items-center gap-1"><Input defaultValue={CONDITIONS_DEREY.validiteOffre} className="h-8 w-16 text-right" /><span className="text-muted-foreground">jours</span></div></div>
              <div className="flex items-center justify-between"><span>Retenue de garantie</span><div className="flex items-center gap-1"><Input defaultValue={CONDITIONS_DEREY.retenue} className="h-8 w-16 text-right" /><span className="text-muted-foreground">%</span></div></div>
              <div className="flex items-center justify-between"><span>Acompte accepté</span><div className="flex items-center gap-1"><Input defaultValue={CONDITIONS_DEREY.acompte} className="h-8 w-16 text-right" /><span className="text-muted-foreground">%</span></div></div>
            </div>
          ) : <>
          <MargesTable /><TauxTable />
          <div className="rounded-lg border bg-background p-4 text-sm"><div className="flex items-center justify-between"><span>Âge maximal d'un prix</span><div className="flex items-center gap-1"><Input defaultValue={18} className="h-8 w-16 text-right" /><span className="text-muted-foreground">mois</span></div></div></div>
          <div className="space-y-5 rounded-lg border bg-background p-4 text-sm">
            <div><div className="mb-2 flex justify-between"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-ok" />Seuil de confiance vert</span><b>{vert[0]} %</b></div><Slider value={vert} onValueChange={setVert} min={50} max={100} /></div>
            <div><div className="mb-2 flex justify-between"><span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full bg-warn" />Seuil de confiance orange</span><b>{orange[0]} %</b></div><Slider value={orange} onValueChange={setOrange} min={20} max={90} /></div>
          </div>
          </>}
        </div>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Tester sur un dossier terminé</DialogTitle></DialogHeader>
          <Select value={dos} onValueChange={setDos}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{DOSSIERS.filter((d) => ["Validation", "Envoyé"].includes(d.etape)).map((d) => <SelectItem key={d.id} value={d.id}>{d.nom} – {d.architecte}</SelectItem>)}</SelectContent></Select>
          {state === "run" && <div className="space-y-2"><div className="flex items-center gap-2 text-sm text-primary"><Sparkles className="h-4 w-4 animate-pulse" />Simulation en cours…</div><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-2/3" /></div>}
          {state === "done" && <div className="rounded-lg border bg-surface p-4 text-sm"><div className="font-medium">Résultat de la simulation</div><ul className="mt-2 space-y-1 text-muted-foreground"><li><span className="mr-2 inline-block h-2 w-2 rounded-full bg-ok" />12 lignes inchangées</li><li><span className="mr-2 inline-block h-2 w-2 rounded-full bg-warn" />2 prix modifiés (1.6 Isolation PUR +3,8 %, 3.4 Carrelage +2,1 %)</li><li><span className="mr-2 inline-block h-2 w-2 rounded-full bg-bad" />0 ligne sans référence en plus</li></ul></div>}
          <DialogFooter><Button variant="outline" onClick={() => setOpen(false)}>Fermer</Button><Button onClick={test} disabled={state === "run"}>Lancer le test</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
