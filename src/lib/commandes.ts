import { CONDITIONS_DEREY, PILOTAGE_TODAY, type Chantier, type Commande, type LigneCommande, type OffreRetenue } from "@/data/mock";

const DAY = 86400000;

/** Seules les commandes envoyées ou confirmées engagent le chantier ; un brouillon ne compte pas. */
export const compteDansEngage = (c: Pick<Commande, "statut">) => c.statut === "Envoyée" || c.statut === "Confirmée";

export const totalLignes = (ls: Pick<LigneCommande, "total">[]) => Math.round(ls.reduce((a, l) => a + l.total, 0) * 100) / 100;
export const recalc = (l: LigneCommande): LigneCommande => ({ ...l, total: Math.round(l.qte * l.pu * 100) / 100 });

/** Une offre est valable `validiteJours` jours (90 par défaut) à partir de sa date. */
export function offreExpiree(o: Pick<OffreRetenue, "date" | "validiteJours">, today: Date = PILOTAGE_TODAY) {
  return today.getTime() > new Date(o.date).getTime() + (o.validiteJours ?? CONDITIONS_DEREY.validiteOffre) * DAY;
}

/** Écart en % d'un nouveau prix par rapport à l'offre de soumission. */
export const ecartPct = (ancien: number, nouveau: number) => (ancien ? ((nouveau - ancien) / ancien) * 100 : 0);

/** Lots du chantier sans aucune commande envoyée ou confirmée. */
export function lotsACommander(ch: Chantier, commandes: Commande[]) {
  return ch.lots.filter((l) => !commandes.some((c) => c.chantierId === ch.id && c.lot === l.nom && compteDansEngage(c)));
}
export const brouillons = (chId: string, commandes: Commande[]) => commandes.filter((c) => c.chantierId === chId && c.statut === "Brouillon");

/** Prochain numéro CMD-<année>-0xx, après le plus grand numéro existant. */
export function nextNum(commandes: Commande[], today: Date = PILOTAGE_TODAY) {
  const max = commandes.reduce((m, c) => Math.max(m, Number(c.num.split("-")[2]) || 0), 0);
  return `CMD-${today.getUTCFullYear()}-${String(max + 1).padStart(3, "0")}`;
}

/** Points à vérifier relevés par l'agent Commandes. */
export function pointsAVerifier(o: OffreRetenue | null, lignes: LigneCommande[], today: Date = PILOTAGE_TODAY) {
  const pts: string[] = [];
  if (o && offreExpiree(o, today)) pts.push(`Offre du ${o.date.split("-").reverse().join("/")} : validité de ${o.validiteJours} jours dépassée, prix à confirmer par le fournisseur`);
  if (o?.acompte) pts.push(`L'offre prévoit un acompte de ${o.acompte} % à la commande, alors que les conditions Derey n'en prévoient pas`);
  lignes.forEach((l, i) => { if (l.qteMetre != null && l.qteMetre !== l.qte) pts.push(`Ligne ${i + 1} : quantité de l'offre (${l.qte}) différente du métré (${l.qteMetre})`); });
  if (o && !o.transportInclus) pts.push("Transport non compris dans l'offre");
  if (!o) pts.push("Prix des articles internes : vérifier qu'ils sont toujours d'actualité chez ce fournisseur");
  return pts;
}
