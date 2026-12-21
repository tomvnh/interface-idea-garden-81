import { create } from "zustand";
import { CHANTIERS, COMMANDES, CONTRATS_INITIAUX, PLANNING_INITIAL, STATUT_MOIS_COURANT, type Placement, type StatutContrat, type StatutEtat, type Vue, DEVIS_HIST, DOSSIERS, LISTES_A_ENVOYER, LOTS, METRE, MONTANTS_DOSSIERS, OFFRES_RETENUES, PILOTAGE_TODAY, offresPour, type Chantier, type Commande, type OffreRetenue, type StatutCommande, type DevisHist, type Dossier, type Envoi, type Line, type ListeValidee, type Statut } from "@/data/mock";
import { nowStr } from "@/lib/format";
import { prochainNumero } from "@/lib/dossiers";
import { EXERCICE_OFFRES } from "@/data/mock";

export interface Change { id: string; summary: string; at: string; prev: Line[]; undone?: boolean }

const clone = (l: Line[]) => l.map((x) => ({ ...x, refs: [...x.refs] }));

interface State {
  dossiers: Dossier[];
  lines: Record<string, Line[]>;
  history: Record<string, Change[]>;
  moveDossier: (id: string, statut: Statut) => void;
  /** Colonnes du Kanban repliées, gardées pendant la session. */
  colonnesRepliees: Statut[];
  toggleColonne: (statut: Statut) => void;
  /** Listes de sous-traitants validées, en attente d'envoi par Perrine. */
  listesAEnvoyer: ListeValidee[];
  setListeAEnvoyer: (dossierId: string, lot: string, aEnvoyer: boolean) => void;
  /** Crée le dossier avec le prochain numéro d'offre, renvoie son id. */
  addDossier: (d: Omit<Dossier, "id" | "numero" | "etape" | "points">) => string;
  /** Envois à l'architecte par dossier, une fois qu'un nouvel envoi a été fait. */
  envois: Record<string, Envoi[]>;
  setEnvois: (id: string, envois: Envoi[]) => void;
  /** Points d'attention marqués « Traité », par dossier. */
  pointsTraites: Record<string, string[]>;
  togglePointTraite: (id: string, pointId: string) => void;
  patchDossier: (id: string, p: Partial<Dossier>) => void;
  getLines: (id: string) => Line[];
  updateLine: (id: string, lineId: string, p: Partial<Line>) => void;
  commit: (id: string, summary: string, fn: (l: Line[]) => Line[]) => string[];
  undo: (id: string, changeId: string) => void;
  chantiers: Chantier[];
  commandes: Commande[];
  devisHist: DevisHist[];
  offres: OffreRetenue[];
  conversions: Record<string, { path: string; date: string }>;
  showVersions: boolean;
  validateConversion: (id: string, path: string) => void;
  setShowVersions: (show: boolean) => void;
  /** Crée ou met à jour un bon de commande. */
  saveCommande: (c: Commande) => void;
  setStatutCommande: (id: string, statut: StatutCommande) => void;
  /** Marque un devis gagné : crée le chantier avec ses prix figés, renvoie son id. */
  markWon: (id: string) => string | null;
  /** Offre refusée, avec la raison du refus. */
  markLost: (id: string, raison: string) => void;
  /** Profil choisi dans « Voir en tant que ». */
  vue: Vue;
  setVue: (v: Vue) => void;
  /** Statut de l'état d'avancement du mois en cours, par chantier. */
  statutsMois: Record<string, StatutEtat>;
  setStatutMois: (chantierId: string, statut: StatutEtat) => void;
  /** Statut du contrat de sous-traitance, par commande. */
  contrats: Record<string, StatutContrat>;
  setContrat: (commandeId: string, statut: StatutContrat) => void;
  /** Offres placées à la main dans le planning des deviseurs. */
  planning: Placement[];
  placerOffre: (p: Omit<Placement, "id">) => void;
}

const isoPlus = (days: number) => new Date(PILOTAGE_TODAY.getTime() + days * 86400000).toISOString().slice(0, 10);

export const useStore = create<State>((set, get) => ({
  dossiers: DOSSIERS,
  vue: "BV",
  setVue: (vue) => set({ vue }),
  statutsMois: STATUT_MOIS_COURANT,
  setStatutMois: (chantierId, statut) => set((s) => ({ statutsMois: { ...s.statutsMois, [chantierId]: statut } })),
  contrats: CONTRATS_INITIAUX,
  setContrat: (commandeId, statut) => set((s) => ({ contrats: { ...s.contrats, [commandeId]: statut } })),
  planning: PLANNING_INITIAL,
  placerOffre: (p) => set((s) => ({ planning: [...s.planning, { ...p, id: "p" + (s.planning.length + 1) + "-" + p.dossierId }] })),
  lines: {},
  history: {},
  moveDossier: (id, statut) => set((s) => ({ dossiers: s.dossiers.map((d) => (d.id === id ? { ...d, statut } : d)) })),
  colonnesRepliees: ["Offre refusée", "Dossier non suivi", "Chantier en garantie", "Chantier archivé"],
  toggleColonne: (statut) => set((s) => ({ colonnesRepliees: s.colonnesRepliees.includes(statut) ? s.colonnesRepliees.filter((x) => x !== statut) : [...s.colonnesRepliees, statut] })),
  listesAEnvoyer: LISTES_A_ENVOYER,
  setListeAEnvoyer: (dossierId, lot, aEnvoyer) => set((s) => { const reste = s.listesAEnvoyer.filter((l) => !(l.dossierId === dossierId && l.lot === lot)); return { listesAEnvoyer: aEnvoyer ? [...reste, { dossierId, lot }] : reste }; }),
  envois: {},
  setEnvois: (id, envois) => set((s) => ({ envois: { ...s.envois, [id]: envois } })),
  pointsTraites: {},
  togglePointTraite: (id, pointId) => set((s) => { const cur = s.pointsTraites[id] ?? []; return { pointsTraites: { ...s.pointsTraites, [id]: cur.includes(pointId) ? cur.filter((x) => x !== pointId) : [...cur, pointId] } }; }),
  addDossier: (d) => {
    const id = d.nom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString(36);
    set((s) => ({ dossiers: [...s.dossiers, { ...d, id, numero: prochainNumero(s.dossiers.map((x) => x.numero), EXERCICE_OFFRES), etape: "À lancer", points: 0, analysing: true }] }));
    return id;
  },
  patchDossier: (id, p) => set((s) => ({ dossiers: s.dossiers.map((d) => (d.id === id ? { ...d, ...p } : d)) })),
  getLines: (id) => get().lines[id] ?? METRE,
  updateLine: (id, lineId, p) => set((s) => ({ lines: { ...s.lines, [id]: (s.lines[id] ?? clone(METRE)).map((l) => (l.id === lineId ? { ...l, ...p } : l)) } })),
  commit: (id, summary, fn) => {
    const prev = clone(get().getLines(id));
    const next = fn(clone(prev));
    const changed = next.filter((n, i) => JSON.stringify(n) !== JSON.stringify(prev[i])).map((n) => n.id);
    const ch: Change = { id: Math.random().toString(36).slice(2), summary, at: nowStr(), prev };
    set((s) => ({ lines: { ...s.lines, [id]: next }, history: { ...s.history, [id]: [ch, ...(s.history[id] ?? [])] } }));
    return changed;
  },
  undo: (id, changeId) => {
    const ch = (get().history[id] ?? []).find((c) => c.id === changeId);
    if (!ch) return;
    set((s) => ({ lines: { ...s.lines, [id]: ch.prev }, history: { ...s.history, [id]: (s.history[id] ?? []).map((c) => (c.id === changeId ? { ...c, undone: true } : c)) } }));
  },
  chantiers: CHANTIERS,
  commandes: COMMANDES,
  devisHist: DEVIS_HIST,
  offres: OFFRES_RETENUES,
  conversions: Object.fromEntries(DOSSIERS.filter((d) => d.id !== "rue-du-parc").map((d) => [d.id, { path: `Offres/${d.nom}/03 Bordereau/Bordereau_Derey_${d.nom.replace(/ /g, "_")}.xlsx`, date: "02/02/2027" }])),
  showVersions: false,
  validateConversion: (id, path) => set((s) => ({ conversions: { ...s.conversions, [id]: { path, date: nowStr() } } })),
  setShowVersions: (show) => set({ showVersions: show }),
  saveCommande: (c) => set((s) => ({ commandes: s.commandes.some((x) => x.id === c.id) ? s.commandes.map((x) => (x.id === c.id ? c : x)) : [...s.commandes, c] })),
  setStatutCommande: (id, statut) => set((s) => ({ commandes: s.commandes.map((c) => (c.id === id ? { ...c, statut } : c)) })),
  markWon: (id) => {
    const d = get().dossiers.find((x) => x.id === id);
    if (!d) return null;
    const lines = get().getLines(id);
    const lots = LOTS.map((l) => {
      const prevu = Math.round(lines.filter((x) => x.lot === l.num).reduce((a, x) => a + (x.pu ?? 0) * x.qte, 0));
      return { nom: l.nom, prevu, vente: Math.round(prevu / (1 - l.marge / 100)), realise: 0, demarrage: isoPlus(45 + l.num * 21) };
    }).filter((l) => l.prevu > 0);
    const chId = "ch-" + d.id;
    const today = PILOTAGE_TODAY.toISOString().slice(0, 10);
    const ch: Chantier = { id: chId, nom: d.nom, numero: `C27-${String(get().chantiers.filter((c) => c.numero.startsWith("C27-")).length + 1).padStart(2, "0")}`, architecte: d.architecte, gestionnaire: "SD", demarrage: isoPlus(66), fin: isoPlus(66 + 280), figeLe: today, adresse: `${d.nom} 1, 7000 Mons`, dossierId: d.id, lots };
    set((s) => ({
      dossiers: s.dossiers.map((x) => (x.id === id ? { ...x, statut: "Chantier en cours" } : x)),
      chantiers: [...s.chantiers.filter((c) => c.id !== chId), ch],
      offres: [...s.offres.filter((o) => o.chantierId !== chId), ...offresPour(ch)],
      devisHist: [...s.devisHist, { id: "w-" + d.id, nom: d.nom, architecte: d.architecte, resp: d.resp, date: today, montant: lots.reduce((a, l) => a + l.vente, 0), issue: "gagne" }],
    }));
    return chId;
  },
  markLost: (id, raison) => {
    const d = get().dossiers.find((x) => x.id === id);
    if (!d) return;
    set((s) => ({
      dossiers: s.dossiers.map((x) => (x.id === id ? { ...x, statut: "Offre refusée", raisonRefus: raison } : x)),
      devisHist: [...s.devisHist, { id: "l-" + d.id, nom: d.nom, architecte: d.architecte, resp: d.resp, date: PILOTAGE_TODAY.toISOString().slice(0, 10), montant: MONTANTS_DOSSIERS[d.id] ?? 0, issue: "perdu" }],
    }));
  },
}));

export function useLines(id: string) {
  return useStore((s) => s.lines[id] ?? METRE);
}

export function stats(lines: Line[]) {
  const total = lines.reduce((a, l) => a + (l.pu ?? 0) * l.qte, 0);
  let margeW = 0;
  for (const l of lines) margeW += (l.pu ?? 0) * l.qte * (LOTS.find((x) => x.num === l.lot)?.marge ?? 0);
  const chiffrees = lines.filter((l) => l.pu != null).length;
  const count = { vert: 0, orange: 0, rouge: 0, gris: 0 };
  lines.forEach((l) => count[l.conf]++);
  return { total, marge: total ? margeW / total : 0, chiffrees, n: lines.length, valides: lines.filter((l) => l.valide).length, count };
}
