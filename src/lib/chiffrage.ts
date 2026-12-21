import { ECARTS_CSC, LINE_REASONS, LOTS, PHASES, PHASE_LIGNE, PRIX_CHANTIERS_REF, type Line } from "@/data/mock";
import { monthsOld } from "@/lib/format";

/** Heures arrondies au multiple de 4 h le plus proche (4 h au minimum dès qu'il y a de la main-d'œuvre). */
export const arrondi4h = (h: number) => (h <= 0 ? 0 : Math.max(4, Math.round(h / 4) * 4));
/** Heures retenues d'une ligne : la valeur saisie, sinon heures par unité × quantité, arrondies à 4 h. */
export const heuresRetenues = (l: Pick<Line, "heures" | "qte" | "heuresRetenues">) => l.heuresRetenues ?? arrondi4h((l.heures ?? 0) * l.qte);

export interface LignePhase { code: string; nom: string; heures: number; sousTraite: number; vente: number; marge: number; margePct: number }
/** Résumé par phase Derey : heures de main-d'œuvre, montant sous-traité, total vente et marge. */
export function resumeParPhase(lines: Line[]): LignePhase[] {
  return PHASES.map((p) => {
    const ls = lines.filter((l) => PHASE_LIGNE[l.id] === p.code);
    const vente = ls.reduce((a, l) => a + (l.pu ?? 0) * l.qte, 0);
    const marge = ls.reduce((a, l) => a + ((l.pu ?? 0) * l.qte * (LOTS.find((x) => x.num === l.lot)?.marge ?? 0)) / 100, 0);
    return { code: p.code, nom: p.nom, n: ls.length, heures: ls.reduce((a, l) => a + heuresRetenues(l), 0), sousTraite: ls.reduce((a, l) => a + (l.st ?? 0) * l.qte, 0), vente, marge, margePct: vente ? (marge / vente) * 100 : 0 };
  }).filter((p) => p.n > 0).map(({ n: _n, ...p }) => p);
}

/** Prix d'une ligne dans les chantiers de référence choisis : le premier chantier qui a un prix l'emporte, sinon null (prix général de la Bible). */
export function prixDeReference(ligne: string, chantiers: string[], prix: Record<string, Record<string, number>> = PRIX_CHANTIERS_REF): { chantier: string; prix: number } | null {
  for (const c of chantiers) { const p = prix[c]?.[ligne]; if (p != null) return { chantier: c, prix: p }; }
  return null;
}

/** Un prix de la Bible est « Ancien » au-delà de 12 mois. */
export const SEUIL_ANCIEN_MOIS = 12;
export const estAncien = (iso: string) => monthsOld(iso) > SEUIL_ANCIEN_MOIS;

/** Nom du fichier envoyé à l'architecte : « Devis Rue du Parc - Envoi 3.xlsx ». */
export const nomFichierEnvoi = (chantier: string, n: number) => `Devis ${chantier} - Envoi ${n}.xlsx`;

export type TypeAVerifier = "À vérifier" | "Sans référence" | "Écart avec le cahier des charges" | "Offre manquante";
export interface AVerifier { cle: string; ligne: string; type: TypeAVerifier; texte: string }
/** Ce que le deviseur doit contrôler : lignes orange et rouges, écarts avec le cahier des charges, offres manquantes. */
export function aVerifier(lines: Line[]): AVerifier[] {
  const de = (l: Line) => LINE_REASONS[l.id] ?? l.designation;
  return [
    ...lines.filter((l) => l.conf === "rouge").map((l): AVerifier => ({ cle: "r" + l.id, ligne: l.id, type: "Sans référence", texte: de(l) })),
    ...lines.filter((l) => l.conf === "orange").map((l): AVerifier => ({ cle: "o" + l.id, ligne: l.id, type: "À vérifier", texte: de(l) })),
    ...ECARTS_CSC.filter((e) => lines.some((l) => l.id === e.ligne)).map((e): AVerifier => ({ cle: "e" + e.ligne, ligne: e.ligne, type: "Écart avec le cahier des charges", texte: e.texte })),
    ...lines.filter((l) => l.conf === "gris").map((l): AVerifier => ({ cle: "g" + l.id, ligne: l.id, type: "Offre manquante", texte: de(l) })),
  ];
}
