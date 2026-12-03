import { CONDITIONS_DEREY, PILOTAGE_TODAY, type Chantier, type Commande, type DevisHist, type LigneCommande, type LotChantier, type OffreRetenue, type TypeCommande } from "@/data/mock";
import { fmtDate } from "@/lib/format";

export type Couleur = "vert" | "orange" | "rouge";
export type Periode = "3m" | "12m" | "ytd";
export type StatutLot = "Non commandé" | "En cours" | "Clôturé";

const pctFmt = (n: number) => n.toLocaleString("fr-BE", { maximumFractionDigits: 1 });
const DAY = 86400000;

/** Vert si la marge projetée ≥ marge prévue, orange jusqu'à 2 points perdus, rouge au-delà. */
export function couleurMarge(prevuePct: number, projeteePct: number): Couleur {
  const d = projeteePct - prevuePct;
  if (d >= -1e-9) return "vert";
  if (d >= -2 - 1e-9) return "orange";
  return "rouge";
}

export function lotCalc(chantierId: string, lot: LotChantier, commandes: Commande[]) {
  const cmds = commandes.filter((c) => c.chantierId === chantierId && c.lot === lot.nom && compteDansEngage(c));
  const engage = cmds.reduce((a, c) => a + montantCommande(c), 0);
  const reste = lot.cloture ? 0 : Math.max(lot.prevu - engage, 0);
  const projete = engage + reste;
  const statut: StatutLot = lot.cloture ? "Clôturé" : engage === 0 ? "Non commandé" : "En cours";
  return { ...lot, engage, reste, projete, ecart: projete - lot.prevu, pctEngage: lot.prevu ? (engage / lot.prevu) * 100 : 0, statut };
}
export type LotCalc = ReturnType<typeof lotCalc>;

export function chantierCalc(ch: Chantier, commandes: Commande[], today: Date = PILOTAGE_TODAY) {
  const lots = ch.lots.map((l) => lotCalc(ch.id, l, commandes));
  const sum = (k: "prevu" | "vente" | "engage" | "realise" | "reste" | "projete") => lots.reduce((a, l) => a + l[k], 0);
  const prevu = sum("prevu"), vente = sum("vente"), engage = sum("engage"), realise = sum("realise"), reste = sum("reste"), projete = sum("projete");
  const margePrevue = vente - prevu, margeProjetee = vente - projete;
  const margePrevuePct = vente ? (margePrevue / vente) * 100 : 0;
  const margeProjeteePct = vente ? (margeProjetee / vente) * 100 : 0;
  const alertes: string[] = [];
  for (const l of lots) {
    if (l.engage > l.prevu) alertes.push(`${l.nom} : commandes ${pctFmt((l.engage / l.prevu - 1) * 100)} % au-dessus du budget`);
    if (l.statut === "Non commandé" && (new Date(l.demarrage).getTime() - today.getTime()) / DAY < 30) alertes.push(`${l.nom} : rien commandé, démarrage prévu le ${fmtDate(l.demarrage)}`);
  }
  const deltaPts = margeProjeteePct - margePrevuePct;
  if (deltaPts < -2) alertes.push(`Marge projetée en baisse de ${pctFmt(-deltaPts)} points`);
  return { lots, prevu, vente, engage, realise, reste, projete, margePrevue, margeProjetee, margePrevuePct, margeProjeteePct, deltaPts, couleur: couleurMarge(margePrevuePct, margeProjeteePct), alertes };
}

export function debutPeriode(p: Periode, today: Date = PILOTAGE_TODAY) {
  if (p === "ytd") return new Date(Date.UTC(today.getUTCFullYear(), 0, 1));
  const d = new Date(today); d.setUTCMonth(d.getUTCMonth() - (p === "3m" ? 3 : 12)); return d;
}
export const dansPeriode = (iso: string, p: Periode, today: Date = PILOTAGE_TODAY) => { const t = new Date(iso).getTime(); return t >= debutPeriode(p, today).getTime() && t <= today.getTime(); };

export function tauxReussite(h: DevisHist[]) {
  const g = h.filter((x) => x.issue === "gagne");
  const tot = h.reduce((a, x) => a + x.montant, 0);
  return { remis: h.length, gagnes: g.length, perdus: h.length - g.length, nb: h.length ? (g.length / h.length) * 100 : 0, montant: tot ? (g.reduce((a, x) => a + x.montant, 0) / tot) * 100 : 0, montantGagne: g.reduce((a, x) => a + x.montant, 0) };
}

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
export function parMois(h: DevisHist[], today: Date = PILOTAGE_TODAY) {
  return Array.from({ length: 12 }, (_, i) => {
    const d = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - 11 + i, 1));
    const key = d.toISOString().slice(0, 7);
    const m = h.filter((x) => x.date.startsWith(key));
    const t = tauxReussite(m);
    return { mois: `${MOIS[d.getUTCMonth()]} ${String(d.getUTCFullYear()).slice(2)}`, gagnes: t.montantGagne, perdus: m.filter((x) => x.issue === "perdu").reduce((a, x) => a + x.montant, 0), taux: Math.round(t.nb) };
  });
}

/* ───────────── Commandes ───────────── */

export const totalLignes = (ls: LigneCommande[]) => Math.round(ls.reduce((a, l) => a + l.qte * l.pu, 0) * 100) / 100;
export const montantCommande = (c: Pick<Commande, "lignes">) => totalLignes(c.lignes);
/** Seules les commandes Envoyée et Confirmée comptent dans l'engagé. */
export const compteDansEngage = (c: Pick<Commande, "statut">) => c.statut !== "Brouillon";

/** Sous-traitance : TVA autoliquidée ; fournitures : TVA 21 %. */
export function tvaCommande(type: TypeCommande, ht: number) {
  return type === "Sous-traitance" ? { label: "TVA : autoliquidation", tva: 0, ttc: ht } : { label: "TVA 21 %", tva: Math.round(ht * 21) / 100, ttc: Math.round(ht * 121) / 100 };
}

export function finValidite(dateOffre: string, jours = CONDITIONS_DEREY.validiteOffre) {
  const d = new Date(dateOffre); d.setUTCDate(d.getUTCDate() + jours); return d;
}
export const offreExpiree = (dateOffre: string, today: Date = PILOTAGE_TODAY, jours = CONDITIONS_DEREY.validiteOffre) => finValidite(dateOffre, jours).getTime() < today.getTime();

export const ecartPct = (nouveau: number, ancien: number) => (ancien ? (nouveau / ancien - 1) * 100 : 0);
export const fmtEcart = (p: number) => `${p >= 0 ? "+" : "−"}${Math.abs(p).toLocaleString("fr-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;

/** Points à vérifier produits par l'agent « Commandes » : il signale, il ne corrige pas. */
export function pointsAVerifier(p: { offre: OffreRetenue | null; reconsultee: boolean; lignes: LigneCommande[]; paiement: string; today?: Date }) {
  const out: string[] = [];
  const { offre } = p;
  if (offre && !p.reconsultee && offreExpiree(offre.date, p.today)) out.push(`Offre du ${fmtDate(offre.date)} hors validité (${CONDITIONS_DEREY.validiteOffre} jours) : faire confirmer les prix par écrit`);
  if (offre && offre.acompte > CONDITIONS_DEREY.acompte) out.push(`L'offre prévoit un acompte de ${offre.acompte} % à la commande, alors que les conditions Derey n'en prévoient pas`);
  p.lignes.forEach((l, i) => { if (l.metreQte != null && l.metreQte !== l.qte) out.push(`Ligne ${i + 1} : quantité de l'offre (${l.qte}) différente du métré (${l.metreQte})`); });
  if (offre?.transportNonCompris) out.push("Transport non compris dans l'offre");
  if (p.paiement.trim() !== CONDITIONS_DEREY.paiement) out.push(`Conditions de paiement modifiées : « ${p.paiement} » au lieu de « ${CONDITIONS_DEREY.paiement} »`);
  if (p.lignes.some((l) => l.qte <= 0)) out.push("Une ligne a une quantité nulle");
  return out;
}
