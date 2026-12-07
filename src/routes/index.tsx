import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/")({
  beforeLoad: () => { throw redirect({ to: "/dossiers" }); },
  head: () => ({ meta: [{ title: "Chiffrage Derey" }, { name: "description", content: "Chiffrage assisté des demandes de prix Derey." }, { property: "og:title", content: "Chiffrage Derey" }, { property: "og:description", content: "Chiffrage assisté des demandes de prix Derey." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
});
