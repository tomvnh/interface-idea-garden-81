import { DEMO_TODAY, type Dossier, type Statut } from "@/data/mock";

/** Statuts d'une offre encore en cours (avant décision du client). */
export const STATUTS_EN_COURS: Statut[] = ["Dossier archi en cours", "Offre à faire", "Offre envoyée"];
export const enCours = (d: Pick<Dossier, "statut">) => STATUTS_EN_COURS.includes(d.statut);

/** Numéro d'offre : 2 chiffres de l'année + numéro d'ordre sur 3 chiffres (26052 → 26053). */
export function prochainNumero(numeros: string[], annee: number): string {
  const yy = String(annee % 100).padStart(2, "0");
  const max = numeros.filter((n) => n.startsWith(yy) && n.length === 5).reduce((a, n) => Math.max(a, Number(n.slice(2)) || 0), 0);
  return yy + String(max + 1).padStart(3, "0");
}

/** Total des montants des offres au statut « Offre envoyée ». */
export function totalOffresEnvoyees(dossiers: Pick<Dossier, "id" | "statut">[], montants: Record<string, number>): number {
  return dossiers.filter((d) => d.statut === "Offre envoyée").reduce((a, d) => a + (montants[d.id] ?? 0), 0);
}

/** 5 200 000 → « 5,2 M€ ». */
export const fmtMillions = (n: number) => `${(n / 1e6).toFixed(1).replace(".", ",")} M€`;

/** Date promise à moins de 7 jours pour une offre pas encore envoyée. */
export function datePromiseUrgente(d: Pick<Dossier, "remise" | "statut">, today: Date = DEMO_TODAY): boolean {
  if (d.statut !== "Dossier archi en cours" && d.statut !== "Offre à faire") return false;
  return Math.round((new Date(d.remise).getTime() - today.getTime()) / 86400000) < 7;
}
