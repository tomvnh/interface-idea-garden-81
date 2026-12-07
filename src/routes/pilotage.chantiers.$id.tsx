import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/pilotage/chantiers/$id")({
  beforeLoad: ({ params }) => { throw redirect({ to: "/chantiers/$id", params: { id: params.id }, search: { tab: "budget" } }); },
  head: () => ({ meta: [{ title: "Budget du chantier · Chiffrage Derey" }, { name: "description", content: "Le suivi du chantier se trouve désormais dans sa fiche." }, { property: "og:title", content: "Budget du chantier · Chiffrage Derey" }, { property: "og:description", content: "Le suivi du chantier se trouve désormais dans sa fiche." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});
