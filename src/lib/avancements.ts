import type { Chantier, EtatAvancement, LigneAvancement } from "@/data/mock";

export const totalLigneAvancement = (l: Pick<LigneAvancement, "qteMois" | "puVente">) => Math.round(l.qteMois * l.puVente * 100) / 100;
export const totalEtat = (e: Pick<EtatAvancement, "lignes">) => Math.round(e.lignes.reduce((a, l) => a + totalLigneAvancement(l), 0) * 100) / 100;

/** Une quantité cumulée supérieure au prévu peut donner lieu à un supplément. */
export const supplementPossible = (l: Pick<LigneAvancement, "qteAvant" | "qteMois" | "qtePrevue">) => l.qteAvant + l.qteMois > l.qtePrevue + 1e-9;

export function cumulFacture(etats: EtatAvancement[], chantierId: string, jusqua?: string) {
  return Math.round(etats.filter((e) => e.chantierId === chantierId && e.statut === "Envoyé" && (!jusqua || e.mois <= jusqua)).reduce((a, e) => a + totalEtat(e), 0) * 100) / 100;
}

export function resteAFacturer(ch: Chantier, etats: EtatAvancement[], jusqua?: string) {
  const vente = ch.lots.reduce((a, l) => a + l.vente, 0);
  return Math.round((vente - cumulFacture(etats, ch.id, jusqua)) * 100) / 100;
}

export function caFactureParMois(etats: EtatAvancement[]) {
  const mois = Array.from(new Set(etats.filter((e) => e.statut === "Envoyé").map((e) => e.mois))).sort();
  return mois.map((m) => {
    const rows = etats.filter((e) => e.mois === m && e.statut === "Envoyé");
    return { mois: m, montant: Math.round(rows.reduce((a, e) => a + totalEtat(e), 0) * 100) / 100, etats: rows.length };
  });
}

export const nomMois = (mois: string) => {
  const d = new Date(`${mois}-01T00:00:00Z`);
  return new Intl.DateTimeFormat("fr-BE", { month: "long", year: "numeric", timeZone: "UTC" }).format(d);
};
