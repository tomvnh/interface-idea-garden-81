import { createFileRoute, Link } from "@tanstack/react-router";
import { Bot } from "lucide-react";
import { toast } from "sonner";
import { PageHeader, VersionTag } from "@/components/AppShell";
import { MargesTable, ReglesCommunes } from "@/components/Rules";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AGENTS } from "@/data/mock";

export const Route = createFileRoute("/agents/")({
  head: () => ({ meta: [{ title: "Agents et règles · Chiffrage Derey" }, { name: "description", content: "Consignes des agents IA et règles de chiffrage communes." }, { property: "og:title", content: "Agents et règles · Chiffrage Derey" }, { property: "og:description", content: "Consignes des agents IA et règles de chiffrage communes." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Page,
});

const AGENT_VERSION: Record<string, "V1" | "V2" | "V3"> = { lecture: "V1", conversion: "V1", points: "V1", "sous-traitants": "V1", chiffrage: "V2", bible: "V2", commandes: "V3", avancements: "V3", "creation-email": "V1", nettoyage: "V2", contrats: "V3" };
const revision = (v: string) => `Révision ${v.split(".")[1] ?? v}`;

function Page() {
  return (
    <div>
      <PageHeader title="Agents et règles" subtitle="Ce que fait l'IA, et selon quelles règles" />
      <div className="space-y-8 px-8 py-6">
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{AGENTS.map((a) => (
          <Link key={a.id} to="/agents/$id" params={{ id: a.id }} className="rounded-lg border bg-background p-5 transition hover:border-primary/50">
            <div className="flex items-center justify-between"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent text-primary"><Bot className="h-5 w-5" /></div><div className="flex items-center gap-2">{AGENT_VERSION[a.id] && <VersionTag version={AGENT_VERSION[a.id]!} />}<Badge variant="secondary">{revision(a.version)}</Badge></div></div>
            <div className="mt-3 font-medium">{a.nom}</div><p className="mt-1 text-sm text-muted-foreground">{a.desc}</p>
            <div className="mt-3 text-xs text-muted-foreground">Modifié par {a.modifPar} le {a.modifLe}</div>
          </Link>))}</div>
        <div>
          <div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold">Règles communes</h2><p className="text-sm text-muted-foreground">Partagées par tous les agents</p></div><Button onClick={() => toast.success("Règles communes enregistrées")}>Enregistrer</Button></div>
          <div className="grid gap-4 md:grid-cols-2"><ReglesCommunes /><MargesTable /></div>
        </div>
      </div>
    </div>
  );
}
