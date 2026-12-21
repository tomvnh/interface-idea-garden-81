import { PILOTAGE_TODAY, type Chantier, type Commande, type DevisHist, type Dossier, type IssueOffre, type LotChantier, type OffreRecap } from "@/data/mock";
import { fmtDate } from "@/lib/format";
import { compteDansEngage } from "@/lib/commandes";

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
  const engage = cmds.reduce((a, c) => a + c.montant, 0);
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

/** Délai du chantier en jours : écoulé depuis le démarrage, sur la durée totale jusqu'à la date de fin. */
export function delaiCalc(ch: Pick<Chantier, "demarrage" | "fin">, today: Date = PILOTAGE_TODAY) {
  const total = Math.max(Math.round((new Date(ch.fin).getTime() - new Date(ch.demarrage).getTime()) / DAY), 0);
  const ecoules = Math.min(Math.max(Math.round((today.getTime() - new Date(ch.demarrage).getTime()) / DAY), 0), total);
  return { ecoules, total, pct: total ? (ecoules / total) * 100 : 0 };
}

export interface CompteOffres { nb: number; montant: number }
export type StatsOffres = Record<IssueOffre, CompteOffres> & { total: CompteOffres };
/** Nombre et montant des offres acceptées, refusées et non suivies. */
export function statsOffres(rows: Pick<OffreRecap, "issue" | "montant">[]): StatsOffres {
  const c = (issue?: IssueOffre): CompteOffres => { const r = rows.filter((x) => !issue || x.issue === issue); return { nb: r.length, montant: r.reduce((a, x) => a + x.montant, 0) }; };
  return { "Acceptée": c("Acceptée"), "Refusée": c("Refusée"), "Non suivie": c("Non suivie"), total: c() };
}
/** Statistiques groupées (par année, par deviseur, par architecte), dans l'ordre d'apparition des clés. */
export function statsOffresPar<K extends "annee" | "deviseur" | "architecte">(rows: OffreRecap[], cle: K) {
  return Array.from(new Set(rows.map((r) => r[cle]))).map((v) => ({ cle: v, ...statsOffres(rows.filter((r) => r[cle] === v)) }));
}
/** Architectes avec qui Derey travaille le plus : d'abord le nombre d'offres acceptées, puis le nombre d'offres. */
export const architectesPrincipaux = (rows: OffreRecap[]) => statsOffresPar(rows, "architecte").sort((a, b) => b["Acceptée"].nb - a["Acceptée"].nb || b.total.nb - a.total.nb);
/** Répartition des offres par probabilité (1, 2, 3). */
export function parProbabilite(dossiers: Pick<Dossier, "id" | "proba">[], montants: Record<string, number>) {
  return ([1, 2, 3] as const).map((proba) => { const d = dossiers.filter((x) => x.proba === proba); return { proba, nb: d.length, montant: d.reduce((a, x) => a + (montants[x.id] ?? 0), 0) }; });
}
