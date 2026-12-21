import type { Placement } from "@/data/mock";

const DAY = 86400000;
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Lundi de la semaine d'une date. */
export function lundi(d: Date): string {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  return iso(new Date(t.getTime() - ((t.getUTCDay() + 6) % 7) * DAY));
}
export const ajouterSemaines = (debut: string, n: number) => iso(new Date(new Date(debut).getTime() + n * 7 * DAY));
/** `n` lundis consécutifs à partir de `debut`. */
export const semainesDepuis = (debut: string, n: number) => Array.from({ length: n }, (_, i) => ajouterSemaines(debut, i));
/** Lundi qui suit la dernière semaine d'une offre placée. */
export const finPlacement = (p: Pick<Placement, "debut" | "semaines">) => ajouterSemaines(p.debut, p.semaines);

/** Prochaine date promettable : la semaine qui suit la dernière offre placée du deviseur, au plus tôt la semaine en cours. */
export function prochaineSemainePromettable(placements: Placement[], deviseur: string, semaineCourante: string): string {
  return placements.filter((p) => p.deviseur === deviseur).reduce((a, p) => (finPlacement(p) > a ? finPlacement(p) : a), semaineCourante);
}

/** Range les offres d'un deviseur sur des lignes, pour que deux offres de la même semaine ne se recouvrent pas. */
export function enCouloirs(placements: Placement[]): (Placement & { couloir: number })[] {
  const fins: string[] = [];
  return [...placements].sort((a, b) => a.debut.localeCompare(b.debut)).map((p) => {
    let c = fins.findIndex((f) => f <= p.debut);
    if (c < 0) c = fins.length;
    fins[c] = finPlacement(p);
    return { ...p, couloir: c };
  });
}
