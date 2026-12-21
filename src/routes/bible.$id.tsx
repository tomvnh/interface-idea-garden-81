import { createFileRoute, redirect } from "@tanstack/react-router";

/** L'ancienne fiche d'un prix est remplacée par le dépliant de la liste : on renvoie vers la Bible. */
export const Route = createFileRoute("/bible/$id")({
  beforeLoad: () => { throw redirect({ to: "/bible", statusCode: 301 }); },
});
