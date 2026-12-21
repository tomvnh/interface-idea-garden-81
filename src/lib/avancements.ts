import { MOIS_COURANT, PILOTAGE_TODAY, TPL, scaleLignes, type Chantier, type EtatAvancement, type LigneAvancement, type StatutEtat } from "@/data/mock";

const r2 = (n: number) => Math.round(n * 100) / 100;

export const totalLigneAvancement = (l: Pick<LigneAvancement, "qteMois" | "puVente">) => r2(l.qteMois * l.puVente);
export const totalEtat = (e: Pick<EtatAvancement, "lignes">) => r2(e.lignes.reduce((a, l) => a + totalLigneAvancement(l), 0));

/** Une quantité cumulée supérieure au prévu peut donner lieu à un supplément. */
export const supplementPossible = (l: Pick<LigneAvancement, "qteAvant" | "qteMois" | "qtePrevue">) => l.qteAvant + l.qteMois > l.qtePrevue + 1e-9;

/** Un état compte dans le facturé une fois la facture envoyée (ou au décompte final). */
export const estFacture = (statut: StatutEtat) => statut === "Facture envoyée" || statut === "Décompte";

export function cumulFacture(etats: EtatAvancement[], chantierId: string, jusqua?: string) {
  return r2(etats.filter((e) => e.chantierId === chantierId && estFacture(e.statut) && (!jusqua || e.mois <= jusqua)).reduce((a, e) => a + totalEtat(e), 0));
}

export const venteChantier = (ch: Pick<Chantier, "lots">) => ch.lots.reduce((a, l) => a + l.vente, 0);

export function resteAFacturer(ch: Chantier, etats: EtatAvancement[], jusqua?: string) {
  return r2(venteChantier(ch) - cumulFacture(etats, ch.id, jusqua));
}

/** Part du prix de vente déjà facturée, en %. */
export function pctFacture(ch: Chantier, etats: EtatAvancement[]) {
  const vente = venteChantier(ch);
  return vente ? (cumulFacture(etats, ch.id) / vente) * 100 : 0;
}

export function caFactureParMois(etats: EtatAvancement[]) {
  const mois = Array.from(new Set(etats.filter((e) => estFacture(e.statut)).map((e) => e.mois))).sort();
  return mois.map((m) => {
    const rows = etats.filter((e) => e.mois === m && estFacture(e.statut));
    return { mois: m, montant: r2(rows.reduce((a, e) => a + totalEtat(e), 0)), etats: rows.length };
  });
}

/** Quantités proposées pour le mois en cours : rien pour un lot clôturé ou pas encore démarré. */
export function brouillonMois(ch: Chantier, etats: EtatAvancement[], today: Date = PILOTAGE_TODAY): LigneAvancement[] {
  const dernier = etats.filter((e) => e.chantierId === ch.id && e.mois < MOIS_COURANT).sort((a, b) => b.mois.localeCompare(a.mois))[0];
  const iso = today.toISOString().slice(0, 10);
  return ch.lots.flatMap((lot) => scaleLignes(TPL[lot.nom]!, lot.vente).map((l): LigneAvancement => {
    const avant = dernier?.lignes.find((x) => x.lot === lot.nom && x.designation === l.designation);
    const ratio = lot.cloture || lot.demarrage > iso || lot.nom === "Parachèvements" ? 0 : lot.nom === "Gros œuvre" ? 0.05 : 0.04;
    return { id: `${ch.id}-${MOIS_COURANT}-${l.ref}`, lot: lot.nom, designation: l.designation, unite: l.unite, qtePrevue: l.qte, qteAvant: avant ? r2(avant.qteAvant + avant.qteMois) : 0, qteMois: r2(l.qte * ratio), puVente: l.pu,
      origine: lot.nom === "Gros œuvre" ? "Derey" : "Sous-traitant", ...(lot.nom === "Gros œuvre" ? {} : { sousTraitant: avant?.sousTraitant ?? "Sous-traitant du lot", fichier: `Avancement_${lot.nom.replace(/ /g, "_")}_${MOIS_COURANT}.xlsx` }) };
  }));
}

/** Tous les états d'un chantier : les mois passés, puis le mois en cours avec son statut (aucune quantité si « Néant ce mois »). */
export function etatsDuChantier(ch: Chantier, etats: EtatAvancement[], statutCourant: StatutEtat, lignesCourantes?: LigneAvancement[]): EtatAvancement[] {
  const lignes = (lignesCourantes ?? brouillonMois(ch, etats)).map((l) => (statutCourant === "Néant ce mois" ? { ...l, qteMois: 0 } : l));
  return [...etats.filter((e) => e.chantierId === ch.id && e.mois < MOIS_COURANT), { id: `ea-${ch.id}-${MOIS_COURANT}`, chantierId: ch.id, mois: MOIS_COURANT, statut: statutCourant, lignes }];
}

/** Procédure Derey du mois : envoi à l'architecte, accord (à facturer), facture envoyée. Renvoie le nombre d'étapes faites. */
export function etapesFaites(statut: StatutEtat): 0 | 1 | 2 | 3 {
  return statut === "Envoyé archi" ? 1 : statut === "À facturer" ? 2 : estFacture(statut) ? 3 : 0;
}

export const nomMois = (mois: string) => {
  const d = new Date(`${mois}-01T00:00:00Z`);
  return new Intl.DateTimeFormat("fr-BE", { month: "long", year: "numeric", timeZone: "UTC" }).format(d);
};
