import { DEMO_TODAY, type DemandePrix, type Dossier, type Etape, type ListeValidee, type Statut } from "@/data/mock";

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

/** Libellé d'avancement d'une carte « Offre à faire » : « Chiffrage · 80 % », ou « À lancer » tant que rien n'a commencé. */
export const libelleAvancement = (etape: Etape, pct: number) => (etape === "À lancer" ? "À lancer" : `${etape} · ${pct} %`);

export interface TachePerrine { id: string; nom: string; n: number }
/** À faire pour Perrine : listes validées à envoyer, et demandes envoyées restées sans réponse ni relance. */
export function aFairePerrine(listes: ListeValidee[], demandes: Pick<DemandePrix, "dossier" | "statut">[], dossiers: Pick<Dossier, "id" | "nom">[]) {
  const grouper = (ids: string[]): TachePerrine[] => {
    const out: TachePerrine[] = [];
    for (const id of ids) { const d = dossiers.find((x) => x.id === id); if (!d) continue; const t = out.find((x) => x.id === id); if (t) t.n++; else out.push({ id, nom: d.nom, n: 1 }); }
    return out;
  };
  const aEnvoyer = grouper(listes.map((l) => l.dossierId));
  const aRelancer = grouper(demandes.filter((d) => d.statut === "En attente").map((d) => dossiers.find((x) => x.nom === d.dossier)?.id ?? ""));
  const total = (t: TachePerrine[]) => t.reduce((a, x) => a + x.n, 0);
  return { aEnvoyer, aRelancer, nbListes: total(aEnvoyer), nbRelances: total(aRelancer) };
}
