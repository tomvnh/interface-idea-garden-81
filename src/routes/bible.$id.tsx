import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, FileText } from "lucide-react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { PageHeader } from "@/components/AppShell";
import { Badge } from "@/components/ui/badge";
import { BIBLE, DOSSIERS } from "@/data/mock";
import { fmtDate, fmtEur, fmtNum, monthsOld } from "@/lib/format";

export const Route = createFileRoute("/bible/$id")({
  loader: ({ params }) => { const item = BIBLE.find((b) => b.id === params.id); if (!item) throw notFound(); return item; },
  head: ({ loaderData }) => ({ meta: [{ title: loaderData ? `${loaderData.code} · Bible de prix` : "Prix introuvable" }, { name: "description", content: "Fiche d'un prix de la Bible : évolution et utilisations." }, { property: "og:title", content: loaderData ? `${loaderData.code} · Bible de prix` : "Prix introuvable" }, { property: "og:description", content: "Fiche d'un prix de la Bible : évolution et utilisations." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: PrixPage,
});

function PrixPage() {
  const b = Route.useLoaderData();
  const pts = ["2023", "2024", "2025", "2026"].flatMap((y, i) => [{ d: `01/${y}`, p: b.vente * (0.86 + i * 0.045) }, { d: `07/${y}`, p: b.vente * (0.88 + i * 0.045) }]).map((x) => ({ ...x, p: Math.round(x.p * 100) / 100 }));
  pts[pts.length - 1]!.p = b.vente;
  const used = DOSSIERS.slice(2, 7);
  return (
    <div>
      <div className="bg-background px-8 pt-5"><Link to="/bible" className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"><ArrowLeft className="h-3.5 w-3.5" />Bible de prix</Link></div>
      <PageHeader title={`${b.code} – ${b.designation}`} subtitle={`${b.lot} · ${b.unite} · mis à jour le ${fmtDate(b.date)}`} actions={monthsOld(b.date) > 18 ? <Badge variant="warn">Ancien</Badge> : <Badge variant="ok">À jour</Badge>} />
      <div className="grid gap-6 px-8 py-6 lg:grid-cols-[1fr_340px]">
        <div className="space-y-6">
          <div className="grid grid-cols-5 gap-3">{[["Fourniture", fmtEur(b.fourniture)], ["Heures", fmtNum(b.heures) + " h"], ["Sous-traitance", fmtEur(b.st)], ["Prix de revient", fmtEur(b.revient)], ["Prix de vente", fmtEur(b.vente)]].map(([k, v]) => <div key={k} className="rounded-lg border bg-background p-3"><div className="text-xs text-muted-foreground">{k}</div><div className="mt-1 font-semibold tabular-nums">{v}</div></div>)}</div>
          <div className="rounded-lg border bg-background p-5">
            <div className="mb-4 text-sm font-medium">Évolution du prix de vente</div>
            <div className="h-64"><ResponsiveContainer><LineChart data={pts}><CartesianGrid stroke="var(--grid)" vertical={false} /><XAxis dataKey="d" tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" /><YAxis tick={{ fontSize: 11 }} stroke="var(--muted-foreground)" tickFormatter={(v) => fmtEur(v)} width={90} /><Tooltip formatter={(v: number) => fmtEur(v)} /><Line type="monotone" dataKey="p" name="Prix" stroke="var(--primary)" strokeWidth={2} dot={{ r: 3 }} /></LineChart></ResponsiveContainer></div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="rounded-lg border bg-background"><div className="border-b px-4 py-3 text-sm font-medium">Utilisé dans {b.utilisations} dossiers</div>{used.map((d) => <Link key={d.id} to="/dossiers/$id" params={{ id: d.id }} search={{ tab: d.id === "rue-du-parc" ? "conversion" : "bordereau" }} className="flex justify-between border-b px-4 py-2.5 text-sm last:border-b-0 hover:bg-accent/40"><span>{d.nom}</span><span className="text-muted-foreground">{d.architecte}</span></Link>)}</div>
          <div className="rounded-lg border bg-background p-4"><div className="text-sm font-medium">Document d'origine</div><div className="mt-2 flex items-center gap-2 text-sm"><FileText className="h-4 w-4 text-bad" />{b.source}.pdf</div></div>
        </div>
      </div>
    </div>
  );
}
