export type Conf = "vert" | "orange" | "rouge" | "gris";
/** Statuts du fichier « Récapitulatif des projets » de Derey. */
export type Statut = "Dossier archi en cours" | "Offre à faire" | "Offre envoyée" | "Chantier en cours" | "Offre refusée" | "Dossier non suivi" | "Chantier en garantie" | "Chantier archivé";
export const STATUTS: Statut[] = ["Dossier archi en cours", "Offre à faire", "Offre envoyée", "Chantier en cours", "Offre refusée", "Dossier non suivi", "Chantier en garantie", "Chantier archivé"];
/** Avancement de l'offre : où en est le travail, affiché seulement pour le statut « Offre à faire ». */
export type Etape = "À lancer" | "Conversion" | "Points d'attention" | "Sous-traitants" | "Chiffrage" | "Prêt à envoyer";
export const ETAPES: Etape[] = ["À lancer", "Conversion", "Points d'attention", "Sous-traitants", "Chiffrage", "Prêt à envoyer"];
export const DEVISEURS = ["BV", "VD"];
export const NATURES = ["construction neuve", "construction neuve et rénovation", "rénovation", "rénovation intérieure", "extension", "extension - rénovation", "transformation", "aménagement des abords", "isolation des façades"];
export const RAISONS_REFUS = ["Projet abandonné", "Surévaluation archi", "Trop cher - entreprise déloyale", "Trop cher - entreprise loyale", "Sans nouvelle"];
export const CONCURRENTS = ["Bâti-Hainaut", "Constructions Delforge", "Entreprise Marchal", "Lixon & Fils", "Batimons", "Maisons Dujardin", "Thiry Construct", "Rénov'Borinage", "Entreprises Wathelet", "Socobat", "Groupe Leclercq", "Bouvy Bâtiment", "Constructions du Centre", "Hennuyère de Travaux", "Atelier Gillain", "Cobelba Sud", "Entreprise Preudhomme", "Sambre Construct", "Bâtiments Lejeune", "Derkenne Frères"];
/** Exercice des numéros d'offre : 2 chiffres de l'année + numéro d'ordre. */
export const EXERCICE_OFFRES = 2026;

export const USERS = [
  { id: "BV", nom: "Benoît", role: "Directeur commercial" },
  { id: "VD", nom: "Vincent", role: "Deviseur" },
  { id: "PS", nom: "Perrine", role: "Acheteuse" },
  { id: "MD", nom: "Marc", role: "Direction" },
  { id: "OB", nom: "Olivier", role: "Achats et entrepôts" },
  { id: "MG", nom: "Martin Glesner", role: "Gestionnaire de chantier" },
  { id: "MM", nom: "Maxime Mahy", role: "Gestionnaire de chantier" },
  { id: "AM", nom: "Alexandre Meas", role: "Gestionnaire de chantier" },
  { id: "ME", nom: "Martin Erman", role: "Gestionnaire de chantier" },
  { id: "SD", nom: "Sammy Dutranoit", role: "Gestionnaire de chantier" },
  { id: "CC", nom: "Camille", role: "Comptabilité" },
  { id: "CH", nom: "Charles", role: "Référent IA" },
];
/** Gestionnaires de chantier (identifiants de USERS). */
export const GESTIONNAIRES_IDS = ["MG", "MM", "AM", "ME", "SD"];
/** Profils proposés par « Voir en tant que ». */
export const VUES = ["BV", "MM"] as const;
export type Vue = (typeof VUES)[number];

/** Date fictive « aujourd'hui » de la démo. */
export const DEMO_TODAY = new Date("2027-02-13");

export interface Dossier {
  id: string; nom: string; numero: string; architecte: string;
  /** Date promise par Derey. */
  remise: string;
  /** Deviseur. */
  resp: string; statut: Statut; etape: Etape; proba: 1 | 2 | 3; points: number; analysing?: boolean;
  /** Dossier sans métré détaillé dans la démo : l'en-tête affiche les chiffres figés du chantier. */
  sansMetre?: boolean;
  adresse?: string; client?: string; nature?: string; recuLe?: string; souhaitee?: string; demarrageSouhaite?: string;
  concurrents?: string[]; commentaire?: string; raisonRefus?: string;
}

const dz = (id: string, nom: string, numero: string, architecte: string, remise: string, resp: string, statut: Statut, etape: Etape, proba: 1 | 2 | 3, points = 0): Dossier => ({ id, nom, numero, architecte, remise, resp, statut, etape, proba, points });

export const DOSSIERS: Dossier[] = [
  dz("rue-haute", "Rue Haute", "26051", "Atelier Lignes", "2027-02-26", "VD", "Dossier archi en cours", "À lancer", 2),
  dz("dreve-des-chenes", "Drève des Chênes", "26043", "Atelier Nord", "2027-03-19", "BV", "Dossier archi en cours", "À lancer", 1),
  dz("clos-fleuri", "Clos Fleuri", "26050", "Bureau Ardoise", "2027-03-05", "BV", "Offre à faire", "Points d'attention", 2, 5),
  dz("rue-neuve", "Rue Neuve", "26048", "Atelier Lignes", "2027-02-19", "VD", "Offre à faire", "Sous-traitants", 3, 2),
  dz("rue-du-parc", "Rue du Parc", "26052", "Studio Charpente", "2027-02-16", "VD", "Offre à faire", "Chiffrage", 3, 3),
  dz("rue-basse", "Rue Basse", "26049", "Bureau Ardoise", "2027-03-12", "BV", "Offre à faire", "Chiffrage", 1, 1),
  dz("place-verte", "Place Verte", "26047", "Atelier Nord", "2027-02-10", "BV", "Offre à faire", "Prêt à envoyer", 2),
  dz("rue-des-ecoles", "Rue des Écoles", "26045", "Atelier Nord", "2027-02-05", "VD", "Offre envoyée", "Prêt à envoyer", 3),
  dz("residence-du-lac", "Résidence du Lac", "26038", "Studio Charpente", "2027-01-15", "BV", "Offre envoyée", "Prêt à envoyer", 2),
  dz("rue-de-la-fontaine", "Rue de la Fontaine", "26042", "Bureau Ardoise", "2027-01-22", "VD", "Offre envoyée", "Prêt à envoyer", 1),
  dz("avenue-brassine", "Avenue Brassine", "26044", "Atelier Lignes", "2027-01-29", "BV", "Offre envoyée", "Prêt à envoyer", 3),
  dz("chaussee-de-mons", "Chaussée de Mons", "26046", "Atelier Nord", "2027-02-08", "VD", "Offre envoyée", "Prêt à envoyer", 2),
  { ...dz("rue-longue", "Rue Longue", "26033", "Studio Charpente", "2027-01-29", "VD", "Chantier en cours", "Prêt à envoyer", 3) },
  { ...dz("avenue-des-tilleuls", "Avenue des Tilleuls", "26006", "Atelier Lignes", "2026-03-20", "BV", "Chantier en cours", "Prêt à envoyer", 3), sansMetre: true },
  { ...dz("chemin-du-moulin", "Chemin du Moulin", "26014", "Bureau Ardoise", "2026-08-12", "VD", "Chantier en cours", "Prêt à envoyer", 2), sansMetre: true },
  { ...dz("rue-de-la-station", "Rue de la Station", "26022", "Studio Charpente", "2026-10-28", "BV", "Chantier en cours", "Prêt à envoyer", 3), sansMetre: true },
  { ...dz("clos-des-erables", "Clos des Érables", "26027", "Atelier Nord", "2026-11-24", "BV", "Chantier en cours", "Prêt à envoyer", 2), sansMetre: true },
  { ...dz("rue-des-carmes", "Rue des Carmes", "26029", "Atelier Lignes", "2026-11-30", "VD", "Offre refusée", "Prêt à envoyer", 2), raisonRefus: "Trop cher - entreprise loyale" },
  { ...dz("quai-des-brasseurs", "Quai des Brasseurs", "26036", "Bureau Ardoise", "2026-12-18", "BV", "Offre refusée", "Prêt à envoyer", 1), raisonRefus: "Projet abandonné" },
  dz("rue-du-viaduc", "Rue du Viaduc", "26031", "Studio Charpente", "2026-12-04", "BV", "Dossier non suivi", "À lancer", 1),
  dz("clos-saint-martin", "Clos Saint-Martin", "26040", "Atelier Nord", "2027-01-08", "VD", "Dossier non suivi", "À lancer", 1),
];

export const PROGRESS: Record<string, number> = { "rue-haute": 0, "clos-fleuri": 15, "rue-neuve": 35, "rue-du-parc": 80, "rue-basse": 62, "place-verte": 100, "rue-longue": 100, "rue-des-ecoles": 100, "residence-du-lac": 100, "rue-de-la-fontaine": 100, "avenue-brassine": 100, "chaussee-de-mons": 100, "rue-des-carmes": 100, "quai-des-brasseurs": 100, "avenue-des-tilleuls": 100, "chemin-du-moulin": 100, "rue-de-la-station": 100, "clos-des-erables": 100 };

export interface Lot { num: number; nom: string; sousTraite: boolean; marge: number }
export const LOTS: Lot[] = [
  { num: 1, nom: "Gros œuvre", sousTraite: false, marge: 12 },
  { num: 2, nom: "Menuiseries extérieures", sousTraite: true, marge: 8 },
  { num: 3, nom: "Parachèvements", sousTraite: false, marge: 15 },
];

export interface Ref { label: string; prix: number }
export interface Line {
  id: string; lot: number; designation: string; unite: string; qte: number;
  pu: number | null; fourniture: number | null; heures: number | null; st: number | null;
  commentaire?: string; heuresRetenues?: number | null;
  source: string; sourceDate: string; conf: Conf; refs: Ref[]; valide: boolean;
}

export const RATE = 52;
function mk(id: string, designation: string, unite: string, qte: number, pu: number | null, conf: Conf, source: string, sourceDate: string, refs: Ref[], sousTraite = false): Line {
  const lot = Number(id.split(".")[0]);
  let fourniture: number | null = null, heures: number | null = null, st: number | null = null;
  if (pu != null) {
    if (sousTraite) { st = pu; fourniture = 0; heures = 0; }
    else { fourniture = Math.round(pu * 0.42 * 100) / 100; heures = Math.round(((pu * 0.58) / RATE) * 100) / 100; st = 0; }
  }
  return { id, lot, designation, unite, qte, pu, fourniture, heures, st, source, sourceDate, conf, refs, valide: false };
}

export const METRE: Line[] = [
  mk("1.1", "Terrassement en déblai", "m³", 85, 32, "vert", "Bible, poste TER-002", "03/2026", [{ label: "TER-002 Déblai mécanique", prix: 32 }, { label: "Devis Rue des Saules 2025", prix: 30.5 }, { label: "TER-004 Déblai en tranchée", prix: 38 }]),
  mk("1.2", "Béton de propreté", "m³", 6, 145, "vert", "Bible, poste BET-001", "01/2026", [{ label: "BET-001 Béton maigre", prix: 145 }, { label: "Devis Avenue Fonsny 2025", prix: 139 }, { label: "BET-003 Béton C16/20", prix: 152 }]),
  mk("1.3", "Semelles de fondation en béton armé", "m³", 18, 290, "vert", "Bible, poste BET-008", "02/2026", [{ label: "BET-008 Semelles BA", prix: 290 }, { label: "BET-009 Poutres de fondation", prix: 315 }, { label: "Devis Rue des Saules 2025", prix: 282 }]),
  mk("1.4", "Maçonnerie en blocs béton 14 cm", "m²", 210, 62, "vert", "Bible, poste MAC-014", "03/2026", [{ label: "MAC-014 Blocs béton 14 cm", prix: 62 }, { label: "MAC-019 Blocs béton 19 cm", prix: 71 }, { label: "MAC-009 Blocs béton 9 cm", prix: 54 }]),
  mk("1.5", "Dalle de sol en béton armé 15 cm", "m²", 120, 78, "vert", "Bible, poste BET-015", "11/2025", [{ label: "BET-015 Dalle BA 15 cm", prix: 78 }, { label: "BET-012 Dalle BA 12 cm", prix: 69 }, { label: "Devis Clos des Lilas 2025", prix: 81 }]),
  mk("1.6", "Isolation PUR sous chape 8 cm", "m²", 120, 24, "orange", "Bible, poste ISO-008", "05/2023", [{ label: "ISO-008 PUR 8 cm", prix: 24 }, { label: "ISO-006 PUR 6 cm", prix: 21 }, { label: "ISO-010 PUR 10 cm (2024)", prix: 29.5 }]),
  mk("2.1", "Châssis aluminium double vitrage", "m²", 32, 640, "orange", "Offre Alu Concept", "01/2027", [{ label: "Offre Alu Concept 01/2027", prix: 640 }, { label: "MEN-021 Châssis alu (2025)", prix: 598 }, { label: "Offre Châssis Delvaux 2026", prix: 668 }], true),
  mk("2.2", "Porte d'entrée aluminium", "pc", 1, null, "gris", "Offre attendue", "—", [], true),
  mk("2.3", "Seuils en pierre bleue", "m", 14, 95, "vert", "Bible, poste PIE-003", "06/2025", [{ label: "PIE-003 Seuil pierre bleue", prix: 95 }, { label: "PIE-004 Appui pierre bleue", prix: 88 }, { label: "Devis Rue des Saules 2025", prix: 92 }]),
  mk("3.1", "Plafonnage des murs", "m²", 380, 19.5, "vert", "Bible, poste PLA-001", "09/2025", [{ label: "PLA-001 Plafonnage murs", prix: 19.5 }, { label: "Offre Plafonnage Mertens 2025", prix: 18.9 }, { label: "PLA-002 Plafonnage plafonds", prix: 22 }]),
  mk("3.2", "Faux plafond acoustique en plaques de plâtre", "m²", 45, null, "rouge", "Aucune référence", "—", [{ label: "PLA-010 Faux plafond standard", prix: 42 }, { label: "PLA-012 Plaques hydrofuges", prix: 47 }, { label: "—", prix: 0 }]),
  mk("3.3", "Chape 6 cm", "m²", 120, 21, "vert", "Bible, poste CHA-006", "04/2026", [{ label: "CHA-006 Chape 6 cm", prix: 21 }, { label: "CHA-008 Chape 8 cm", prix: 25 }, { label: "Devis Avenue Fonsny 2025", prix: 20 }]),
  mk("3.4", "Carrelage de sol 60 × 60", "m²", 95, 58, "orange", "Bible, poste CAR-060", "10/2024", [{ label: "CAR-060 Carrelage 60×60", prix: 58 }, { label: "Offre Carrelages du Brabant 2026", prix: 63 }, { label: "CAR-045 Carrelage 45×45", prix: 49 }]),
  mk("3.5", "Peinture des murs, deux couches", "m²", 380, 11, "vert", "Bible, poste PEI-002", "02/2026", [{ label: "PEI-002 Peinture murs 2 c.", prix: 11 }, { label: "PEI-003 Peinture plafonds", prix: 12.5 }, { label: "Devis Rue des Saules 2025", prix: 10.8 }]),
  mk("3.6", "Plinthes en carrelage", "m", 110, 14, "vert", "Bible, poste CAR-090", "08/2025", [{ label: "CAR-090 Plinthes carrelage", prix: 14 }, { label: "CAR-091 Plinthes bois", prix: 12 }, { label: "Devis Clos des Lilas 2025", prix: 15 }]),
];

export const LINE_REASONS: Record<string, string> = {
  "1.6": "Isolation PUR : prix de 2023",
  "2.1": "Châssis aluminium : offre approchée, dimensions différentes du métré",
  "3.4": "Carrelage : prix de plus de 12 mois, format du CSC à confirmer",
  "3.2": "Faux plafond acoustique : aucun poste comparable dans la Bible, à chiffrer manuellement",
  "2.2": "Porte d'entrée : offre attendue",
};

/** Phases du devis Derey (codes de l'onglet « Rentabilité chantier »). */
export const PHASES = [
  { code: "TERR", nom: "Terrassements" }, { code: "GO", nom: "Gros œuvre" }, { code: "BETON", nom: "Béton" }, { code: "MENEX", nom: "Menuiseries extérieures" },
  { code: "TOIT", nom: "Toiture" }, { code: "ELECT", nom: "Électricité" }, { code: "SANI", nom: "Sanitaire" }, { code: "CHAUFF", nom: "Chauffage" },
  { code: "PLAF", nom: "Plafonnage" }, { code: "CARR", nom: "Chapes et carrelages" }, { code: "PEINT", nom: "Peinture" },
];
/** Phase Derey de chaque ligne du métré. */
export const PHASE_LIGNE: Record<string, string> = { "1.1": "TERR", "1.2": "BETON", "1.3": "BETON", "1.4": "GO", "1.5": "BETON", "1.6": "GO", "2.1": "MENEX", "2.2": "MENEX", "2.3": "MENEX", "3.1": "PLAF", "3.2": "PLAF", "3.3": "CARR", "3.4": "CARR", "3.5": "PEINT", "3.6": "CARR" };
/** Chantiers de référence proposés au deviseur, et leurs prix par ligne du métré. */
export const CHANTIERS_REFERENCE = ["Brassine 72 · 2025", "Molière 64 · 2025", "Luthéal · 2025", "Saules 18 · 2025", "Clos des Lilas · 2024"];
export const PRIX_CHANTIERS_REF: Record<string, Record<string, number>> = {
  "Brassine 72 · 2025": { "1.6": 27.8, "3.4": 61.5 },
  "Molière 64 · 2025": { "1.6": 27.2, "3.2": 68 },
  "Luthéal · 2025": { "3.4": 60, "3.1": 19.9 },
  "Saules 18 · 2025": { "1.1": 30.5, "3.5": 10.8 },
  "Clos des Lilas · 2024": { "1.5": 81, "3.6": 15 },
};
/** Écarts relevés entre le bordereau et le cahier des charges. */
export const ECARTS_CSC = [{ ligne: "2.1", texte: "Art. 4.3 : triple vitrage imposé, vérifier le prix des châssis" }];
/** Envois du devis à l'architecte, rangés dans « 04 Envois architecte ». */
export interface Envoi { n: number; date: string; resume: string }
export const ENVOIS_INITIAUX: Envoi[] = [
  { n: 1, date: "05/02/2027", resume: "Première remise de prix." },
  { n: 2, date: "09/02/2027", resume: "Gros œuvre : marge revue et deux quantités de terrassement corrigées, total en baisse de 1 240,00 €." },
  { n: 3, date: "12/02/2027", resume: "Menuiseries : offre Alu Concept intégrée, châssis passés de 598,00 à 640,00 €/m². Triple vitrage suite à la révision B du cahier des charges." },
];
export const emailArchitecte = (architecte: string) => `contact@${architecte.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "")}.exemple.be`;
/** Dix derniers devis compilés par l'IA pour constituer la Bible. */
export const DEVIS_COMPILES = [
  ["Brassine 72", "2026-11-20"], ["Molière 64", "2026-10-08"], ["Luthéal", "2026-09-15"], ["Saules 18", "2026-07-02"], ["Fonsny 41", "2026-05-27"],
  ["Clos des Lilas", "2026-04-14"], ["Rue Royale 210", "2026-02-19"], ["Avenue Albert 9", "2025-12-03"], ["Drève du Duc", "2025-10-22"], ["Chaussée de Binche 88", "2025-09-05"],
].map(([chantier, date]) => ({ chantier: chantier ?? "", date: date ?? "", statut: "Importé" }));

export type PointType = "Lacune" | "Point flou" | "Question à l'architecte";
export const POINTS: { id: string; type: PointType; ref: string; texte: string; ligne?: string }[] = [
  { id: "p1", type: "Question à l'architecte", ref: "CSC art. 4.3, p. 34", texte: "Le cahier impose un triple vitrage, le métré parle de double vitrage.", ligne: "2.1" },
  { id: "p2", type: "Lacune", ref: "CSC art. 4.7, p. 37", texte: "Aucune quantité pour les appuis de fenêtre." },
  { id: "p3", type: "Point flou", ref: "CSC art. 5.2, p. 41", texte: "Classe de climat intérieur non précisée pour le pare-vapeur." },
  { id: "p4", type: "Question à l'architecte", ref: "CSC art. 6.1, p. 48", texte: "Performance acoustique du faux plafond non chiffrée (αw attendu ?).", ligne: "3.2" },
];

export const SOUS_TRAITANTS = [
  { id: "s1", code: "ALU", travaux: "Châssis et portes aluminium, murs-rideaux", responsable: "Maxime Mahy", tva: "BE 0456.781.203", paiement: "30 jours fin de mois", convention: "Signée le 14/01/2026", nom: "Alu Concept", lot: "Menuiseries extérieures", email: "offres@aluconcept.exemple.be", tel: "+32 2 345 67 10", note: "Réactif, prix serrés", dernier: "12/01/2027" },
  { id: "s2", code: "DELV", travaux: "Châssis PVC et aluminium, vitrerie", responsable: "Martin Glesner", tva: "BE 0478.112.964", paiement: "30 jours date de facture", convention: "Signée le 02/03/2025", nom: "Châssis Delvaux", lot: "Menuiseries extérieures", email: "devis@delvaux.exemple.be", tel: "+32 10 45 22 18", note: "Très bonne finition", dernier: "08/12/2026" },
  { id: "s3", code: "LAMB", travaux: "Menuiseries bois et alu, portes intérieures", responsable: "Alexandre Meas", tva: "BE 0432.650.117", paiement: "45 jours fin de mois", convention: "À renouveler", nom: "Menuiserie Lambert", lot: "Menuiseries extérieures", email: "info@lambert.exemple.be", tel: "+32 81 22 90 41", note: "Délais parfois longs", dernier: "20/11/2026" },
  { id: "s4", code: "MERT", travaux: "Plafonnage, cloisons, faux plafonds", responsable: "Martin Erman", tva: "BE 0501.334.872", paiement: "30 jours fin de mois", convention: "Signée le 20/09/2025", nom: "Plafonnage Mertens", lot: "Parachèvements", email: "contact@mertens.exemple.be", tel: "+32 16 20 30 40", note: "Partenaire historique", dernier: "15/01/2027" },
  { id: "s5", code: "CARB", travaux: "Carrelage, chapes, faïences", responsable: "Sammy Dutranoit", tva: "BE 0467.905.431", paiement: "30 jours date de facture", convention: "Signée le 11/06/2026", nom: "Carrelages du Brabant", lot: "Parachèvements", email: "devis@carrelagesbrabant.exemple.be", tel: "+32 2 657 11 02", note: "Large stock", dernier: "03/01/2027" },
  { id: "s6", code: "DUBO", travaux: "Peinture intérieure et extérieure", responsable: "Maxime Mahy", tva: "BE 0419.277.658", paiement: "30 jours fin de mois", convention: "Non signée", nom: "Peinture Dubois & Fils", lot: "Parachèvements", email: "dubois@exemple.be", tel: "+32 67 33 44 55", note: "", dernier: "18/10/2026" },
  { id: "s7", code: "TOIH", travaux: "Couverture, zinguerie, étanchéité", responsable: "Martin Glesner", tva: "BE 0488.640.325", paiement: "30 jours fin de mois", convention: "Signée le 05/02/2026", nom: "Toitures Hainaut", lot: "Toiture", email: "offres@toitureshainaut.exemple.be", tel: "+32 65 31 77 20", note: "Couvreur agréé", dernier: "02/12/2026" },
  { id: "s8", code: "LEMA", travaux: "Électricité, domotique, réception AREI", responsable: "Alexandre Meas", tva: "BE 0523.118.790", paiement: "30 jours date de facture", convention: "Signée le 18/11/2025", nom: "Électricité Lemaire", lot: "Techniques", email: "lemaire@exemple.be", tel: "+32 4 222 18 90", note: "Certifié AREI", dernier: "10/01/2027" },
  { id: "s9", code: "WAUT", travaux: "Chauffage, pompes à chaleur, ventilation", responsable: "Martin Erman", tva: "BE 0445.862.019", paiement: "45 jours fin de mois", convention: "Signée le 27/04/2026", nom: "Chauffage Wauters", lot: "Techniques", email: "bureau@wauters.exemple.be", tel: "+32 9 233 45 61", note: "Pompes à chaleur", dernier: "22/12/2026" },
  { id: "s10", code: "COLL", travaux: "Terrassements, égouttage, abords", responsable: "Sammy Dutranoit", tva: "BE 0409.573.246", paiement: "30 jours fin de mois", convention: "À renouveler", nom: "Terrassements Collard", lot: "Gros œuvre", email: "collard@exemple.be", tel: "+32 71 45 80 12", note: "Matériel lourd", dernier: "05/11/2026" },
];

/** Gestionnaires de chantier : ce sont eux qui écrivent les retours d'expérience. */
export const GESTIONNAIRES = ["Maxime Mahy", "Martin Glesner", "Alexandre Meas"];
export interface RetourST { auteur: string; chantier: string; date: string; texte: string }
const rx = (auteur: string, chantier: string, date: string, texte: string): RetourST => ({ auteur, chantier, date, texte });
export const RETOURS_ST: Record<string, RetourST[]> = {
  s1: [rx("Maxime Mahy", "Clos des Érables", "14/01/2027", "Châssis posés dans les temps, réglages soignés. Aucune remarque à la réception."), rx("Alexandre Meas", "Avenue des Tilleuls", "22/06/2026", "Réactif sur un châssis abîmé à la livraison, remplacé en dix jours sans supplément."), rx("Martin Glesner", "Chemin du Moulin", "06/11/2026", "Bonne qualité, mais le décompte final est arrivé avec trois semaines de retard.")],
  s2: [rx("Martin Glesner", "Chemin du Moulin", "18/12/2026", "Finition très propre des joints et des seuils. Une semaine de retard sur la pose des coulissants."), rx("Maxime Mahy", "Rue de la Station", "09/02/2027", "Suppléments annoncés avant exécution et bien justifiés.")],
  s3: [rx("Alexandre Meas", "Avenue des Tilleuls", "03/09/2026", "Délai de fabrication de neuf semaines au lieu de six : le planning a glissé pour les plafonneurs."), rx("Martin Glesner", "Clos des Érables", "21/01/2027", "Menuiseries bois de belle qualité. Prévoir une marge sur les délais annoncés.")],
  s4: [rx("Maxime Mahy", "Rue de la Station", "28/01/2027", "Équipe fidèle, planning tenu à la semaine près. Plafonds parfaitement plans."), rx("Alexandre Meas", "Chemin du Moulin", "15/12/2026", "Deux suppléments discutés pour des retombées non prévues au métré, prix corrects.")],
  s5: [rx("Martin Glesner", "Avenue des Tilleuls", "12/10/2026", "Carrelage livré depuis leur stock, pas d'attente. Quelques coupes à reprendre dans les salles d'eau."), rx("Maxime Mahy", "Clos des Érables", "02/02/2027", "Chape coulée à la date prévue, séchage respecté avant la pose.")],
  s6: [rx("Alexandre Meas", "Chemin du Moulin", "20/11/2026", "Peinture correcte, mais l'équipe a changé en cours de chantier et il a fallu réexpliquer les teintes.")],
  s7: [rx("Martin Glesner", "Avenue des Tilleuls", "30/07/2026", "Couverture terminée avec quatre jours d'avance. Zinguerie soignée."), rx("Maxime Mahy", "Rue de la Station", "19/01/2027", "Supplément demandé pour l'étanchéité de la plateforme : justifié, mais annoncé tard.")],
  s8: [rx("Alexandre Meas", "Clos des Érables", "05/02/2027", "Réception AREI obtenue au premier passage. Présent à toutes les réunions de chantier."), rx("Martin Glesner", "Chemin du Moulin", "24/11/2026", "Bon travail, plusieurs suppléments pour des prises ajoutées par le client.")],
  s9: [rx("Maxime Mahy", "Avenue des Tilleuls", "17/08/2026", "Pompe à chaleur mise en service en retard de deux semaines, livraison du fabricant."), rx("Alexandre Meas", "Rue de la Station", "11/02/2027", "Ventilation bien réglée, dossier technique remis complet.")],
  s10: [rx("Martin Glesner", "Rue de la Station", "14/12/2026", "Terrassement rapide, machines adaptées. Supplément pour l'évacuation de terres polluées, négocié à la baisse."), rx("Maxime Mahy", "Clos des Érables", "20/01/2027", "Égouttage conforme, planning tenu malgré le gel.")],
};
/** Listes de sous-traitants validées par le deviseur, que Perrine doit encore envoyer. */
export interface ListeValidee { dossierId: string; lot: string }
export const LISTES_A_ENVOYER: ListeValidee[] = [{ dossierId: "rue-neuve", lot: "Menuiseries extérieures" }, { dossierId: "rue-basse", lot: "Menuiseries extérieures" }];

export type StatutDemande = "Offre reçue" | "En attente" | "Relancé" | "Décliné";
export interface DemandePrix { id: string; dossier: string; lot: string; st: string; envoi: string; relance: string | null; statut: StatutDemande; montant: number | null; retenue: boolean }
/** Suivi de toutes les demandes de prix envoyées aux sous-traitants. */
export const DEMANDES_PRIX: DemandePrix[] = [
  { id: "dp1", dossier: "Rue du Parc", lot: "Menuiseries extérieures", st: "Alu Concept", envoi: "2027-02-03", relance: null, statut: "Offre reçue", montant: 96840, retenue: false },
  { id: "dp2", dossier: "Rue du Parc", lot: "Menuiseries extérieures", st: "Châssis Delvaux", envoi: "2027-02-03", relance: "2027-02-09", statut: "Offre reçue", montant: 101220, retenue: false },
  { id: "dp3", dossier: "Rue du Parc", lot: "Menuiseries extérieures", st: "Menuiserie Lambert", envoi: "2027-02-03", relance: "2027-02-10", statut: "Relancé", montant: null, retenue: false },
  { id: "dp4", dossier: "Rue Neuve", lot: "Toiture", st: "Toitures Hainaut", envoi: "2027-02-05", relance: null, statut: "En attente", montant: null, retenue: false },
  { id: "dp5", dossier: "Rue Neuve", lot: "Techniques", st: "Électricité Lemaire", envoi: "2027-02-05", relance: "2027-02-11", statut: "Relancé", montant: null, retenue: false },
  { id: "dp6", dossier: "Rue Neuve", lot: "Techniques", st: "Chauffage Wauters", envoi: "2027-02-05", relance: null, statut: "Offre reçue", montant: 48350, retenue: false },
  { id: "dp7", dossier: "Rue Neuve", lot: "Parachèvements", st: "Plafonnage Mertens", envoi: "2027-02-05", relance: null, statut: "En attente", montant: null, retenue: false },
  { id: "dp8", dossier: "Rue Basse", lot: "Parachèvements", st: "Carrelages du Brabant", envoi: "2027-01-28", relance: null, statut: "Offre reçue", montant: 37900, retenue: true },
  { id: "dp9", dossier: "Rue Basse", lot: "Parachèvements", st: "Peinture Dubois & Fils", envoi: "2027-01-28", relance: "2027-02-04", statut: "Décliné", montant: null, retenue: false },
  { id: "dp10", dossier: "Place Verte", lot: "Menuiseries extérieures", st: "Menuiserie Lambert", envoi: "2027-01-18", relance: null, statut: "Offre reçue", montant: 118400, retenue: true },
  { id: "dp11", dossier: "Place Verte", lot: "Menuiseries extérieures", st: "Alu Concept", envoi: "2027-01-18", relance: null, statut: "Offre reçue", montant: 124750, retenue: false },
  { id: "dp12", dossier: "Place Verte", lot: "Gros œuvre", st: "Terrassements Collard", envoi: "2027-01-18", relance: "2027-01-25", statut: "Offre reçue", montant: 64200, retenue: true },
  { id: "dp13", dossier: "Rue des Écoles", lot: "Toiture", st: "Toitures Hainaut", envoi: "2027-01-12", relance: null, statut: "Offre reçue", montant: 82600, retenue: true },
  { id: "dp14", dossier: "Rue des Écoles", lot: "Techniques", st: "Électricité Lemaire", envoi: "2027-01-12", relance: null, statut: "Offre reçue", montant: 54100, retenue: true },
  { id: "dp15", dossier: "Clos Fleuri", lot: "Menuiseries extérieures", st: "Châssis Delvaux", envoi: "2027-02-11", relance: null, statut: "En attente", montant: null, retenue: false },
];

/** Offres comparées pour le lot 2 (Rue du Parc). null = ligne non chiffrée. */
export const OFFRES_LOT2 = [
  { st: "Alu Concept", prix: { "2.1": 640, "2.2": 2850, "2.3": 92 } as Record<string, number | null>, alertes: ["Variante proposée"], recue: true },
  { st: "Châssis Delvaux", prix: { "2.1": 668, "2.2": 3120, "2.3": null } as Record<string, number | null>, alertes: ["Ligne non chiffrée"], recue: true },
  { st: "Menuiserie Lambert", prix: { "2.1": 612, "2.2": 2690, "2.3": 98 } as Record<string, number | null>, alertes: ["Pose non incluse"], recue: true },
];

export interface BibleItem {
  id: string; lot: string; code: string; designation: string; unite: string;
  fourniture: number; heures: number; st: number; revient: number; vente: number;
  source: string; date: string; utilisations: number;
  /** Code de phase Derey. */
  phase: string;
}
const PHASE_CODE: Record<string, string> = { TER: "TERR", BET: "BETON", MAC: "GO", ISO: "GO", MEN: "MENEX", PIE: "MENEX", PLA: "PLAF", CHA: "CARR", CAR: "CARR", PEI: "PEINT", ELE: "ELECT", CHF: "CHAUFF" };
export interface PrixChantier { chantier: string; date: string; pu: number; heures: number; materiaux: number }
const CH_BIBLE = ["Brassine 72", "Molière 64", "Luthéal", "Saules 18", "Fonsny 41", "Clos des Lilas", "Rue Royale 210"];
/** Prix relevés par chantier pour un poste de la Bible (5 au plus, du plus récent au plus ancien). */
export function prixParChantier(b: BibleItem): PrixChantier[] {
  const seed = b.code.charCodeAt(0) + b.code.charCodeAt(b.code.length - 1);
  const r = (n: number) => Math.round(n * 100) / 100;
  return Array.from({ length: Math.min(5, b.utilisations) }, (_, i) => {
    const k = 1 - i * 0.025 + (((seed + i * 7) % 5) - 2) * 0.006;
    const d = new Date(b.date); d.setUTCMonth(d.getUTCMonth() - i * 5);
    return { chantier: CH_BIBLE[(seed + i) % CH_BIBLE.length] ?? "", date: d.toISOString().slice(0, 10), pu: r(b.vente * k), heures: r(b.heures * k), materiaux: r(b.fourniture * k) };
  });
}
const B = (lot: string, code: string, designation: string, unite: string, vente: number, date: string, source: string, util: number, stShare = 0): BibleItem => {
  const revient = Math.round((vente / 1.13) * 100) / 100;
  const st = Math.round(revient * stShare * 100) / 100;
  const rest = revient - st;
  return { id: code.toLowerCase(), lot, code, designation, unite, fourniture: Math.round(rest * 0.45 * 100) / 100, heures: Math.round(((rest * 0.55) / 52) * 100) / 100, st, revient, vente, source, date, utilisations: util, phase: PHASE_CODE[code.slice(0, 3)] ?? "GO" };
};
export const BIBLE: BibleItem[] = [
  B("Gros œuvre", "TER-002", "Déblai mécanique", "m³", 32, "2026-03-10", "Analyse prix de revient", 24),
  B("Gros œuvre", "TER-004", "Déblai en tranchée", "m³", 38, "2025-06-02", "Devis Rue des Saules 2025", 11),
  B("Gros œuvre", "BET-001", "Béton maigre de propreté", "m³", 145, "2026-01-15", "Analyse prix de revient", 31),
  B("Gros œuvre", "BET-003", "Béton C16/20", "m³", 152, "2025-04-20", "Devis Avenue Fonsny 2025", 9),
  B("Gros œuvre", "BET-008", "Semelles de fondation BA", "m³", 290, "2026-02-03", "Analyse prix de revient", 27),
  B("Gros œuvre", "BET-009", "Poutres de fondation BA", "m³", 315, "2024-09-12", "Devis Clos des Lilas 2024", 8),
  B("Gros œuvre", "BET-012", "Dalle BA 12 cm", "m²", 69, "2025-10-01", "Analyse prix de revient", 14),
  B("Gros œuvre", "BET-015", "Dalle BA 15 cm", "m²", 78, "2025-11-18", "Devis Rue des Saules 2025", 19),
  B("Gros œuvre", "MAC-009", "Blocs béton 9 cm", "m²", 54, "2025-12-05", "Analyse prix de revient", 16),
  B("Gros œuvre", "MAC-014", "Blocs béton 14 cm", "m²", 62, "2026-03-22", "Analyse prix de revient", 42),
  B("Gros œuvre", "MAC-019", "Blocs béton 19 cm", "m²", 71, "2026-03-22", "Analyse prix de revient", 22),
  B("Gros œuvre", "ISO-006", "Isolation PUR 6 cm", "m²", 21, "2023-05-10", "Devis Rue Royale 2023", 7),
  B("Gros œuvre", "ISO-008", "Isolation PUR 8 cm", "m²", 24, "2023-05-10", "Devis Rue Royale 2023", 12),
  B("Gros œuvre", "ISO-010", "Isolation PUR 10 cm", "m²", 29.5, "2024-02-14", "Offre sous-traitant", 6),
  B("Menuiseries", "MEN-021", "Châssis aluminium double vitrage", "m²", 598, "2025-03-08", "Offre Alu Concept", 9, 1),
  B("Menuiseries", "MEN-024", "Châssis PVC double vitrage", "m²", 420, "2024-06-30", "Offre Menuiserie Lambert", 5, 1),
  B("Menuiseries", "MEN-030", "Porte d'entrée aluminium", "pc", 2750, "2024-11-12", "Offre Châssis Delvaux", 4, 1),
  B("Menuiseries", "PIE-003", "Seuil en pierre bleue", "m", 95, "2025-06-17", "Devis Rue des Saules 2025", 13),
  B("Menuiseries", "PIE-004", "Appui de fenêtre pierre bleue", "m", 88, "2025-06-17", "Devis Rue des Saules 2025", 10),
  B("Parachèvements", "PLA-001", "Plafonnage des murs", "m²", 19.5, "2025-09-04", "Offre Plafonnage Mertens", 35, 1),
  B("Parachèvements", "PLA-002", "Plafonnage des plafonds", "m²", 22, "2025-09-04", "Offre Plafonnage Mertens", 28, 1),
  B("Parachèvements", "PLA-010", "Faux plafond plaques de plâtre", "m²", 42, "2024-05-21", "Analyse prix de revient", 8),
  B("Parachèvements", "PLA-012", "Plaques de plâtre hydrofuges", "m²", 47, "2024-05-21", "Analyse prix de revient", 5),
  B("Parachèvements", "CHA-006", "Chape 6 cm", "m²", 21, "2026-04-09", "Analyse prix de revient", 26),
  B("Parachèvements", "CHA-008", "Chape 8 cm", "m²", 25, "2026-04-09", "Analyse prix de revient", 12),
  B("Parachèvements", "CAR-045", "Carrelage de sol 45 × 45", "m²", 49, "2024-10-02", "Offre Carrelages du Brabant", 15, 1),
  B("Parachèvements", "CAR-060", "Carrelage de sol 60 × 60", "m²", 58, "2024-10-02", "Offre Carrelages du Brabant", 18, 1),
  B("Parachèvements", "CAR-090", "Plinthes en carrelage", "m", 14, "2025-08-11", "Devis Clos des Lilas 2025", 20),
  B("Parachèvements", "PEI-002", "Peinture murs deux couches", "m²", 11, "2026-02-26", "Offre Peinture Dubois & Fils", 33, 1),
  B("Parachèvements", "PEI-003", "Peinture plafonds deux couches", "m²", 12.5, "2026-02-26", "Offre Peinture Dubois & Fils", 21, 1),
  B("Techniques", "ELE-001", "Point lumineux", "pc", 115, "2023-11-03", "Offre Électricité Lemaire", 14, 1),
  B("Techniques", "CHF-010", "Radiateur acier panneau", "pc", 480, "2024-01-25", "Offre Chauffage Wauters", 6, 1),
];

export const COUVERTURE = [
  { lot: "Gros œuvre", pct: 72 }, { lot: "Parachèvements", pct: 48 }, { lot: "Menuiseries", pct: 35 }, { lot: "Techniques", pct: 20 },
];

export const PROPOSITIONS = [
  { id: "pr1", type: "Prix modifié", code: "MAC-014", designation: "Blocs béton 14 cm", ancien: "62,00 € / m²", nouveau: "64,50 € / m²", dossier: "Place Verte" },
  { id: "pr2", type: "Nouveau poste", code: "PLA-015", designation: "Faux plafond acoustique plaques perforées", ancien: "—", nouveau: "68,00 € / m²", dossier: "Rue Longue" },
  { id: "pr3", type: "Prix modifié", code: "ISO-008", designation: "Isolation PUR 8 cm", ancien: "24,00 € / m²", nouveau: "27,80 € / m²", dossier: "Rue Longue" },
  { id: "pr4", type: "Doublon possible", code: "CAR-061", designation: "Carrelage sol 60x60 rectifié", ancien: "CAR-060 : 58,00 € / m²", nouveau: "61,00 € / m²", dossier: "Place Verte" },
  { id: "pr5", type: "Nouveau poste", code: "MEN-035", designation: "Châssis alu triple vitrage", ancien: "—", nouveau: "742,00 € / m²", dossier: "Place Verte" },
  { id: "pr6", type: "Prix modifié", code: "CHA-006", designation: "Chape 6 cm", ancien: "21,00 € / m²", nouveau: "22,40 € / m²", dossier: "Rue Longue" },
];

export const AGENTS = [
  { id: "lecture", nom: "Lecture du dossier", desc: "Lit le métré, le cahier des charges et les plans, et structure le dossier.", version: "v1.4", modifPar: "BV", modifLe: "28/01/2027",
    instructions: "Tu lis chaque document déposé dans le dossier.\n\n1. Identifie le métré de l'architecte, même si ses colonnes sont nommées différemment (N°, Poste, Désignation, Unité, Qté…).\n2. Repère les lots et rattache chaque ligne à son lot.\n3. Dans le cahier des charges, relève pour chaque lot les articles qui imposent un matériau, une performance ou une marque.\n4. Ne modifie jamais les lignes de l'architecte : tu ajoutes des colonnes, tu n'en retires pas.\n5. Résume le dossier en cinq phrases maximum." },
  { id: "points", nom: "Points d'attention", desc: "Repère les lacunes, les points flous et les questions à poser à l'architecte.", version: "v1.2", modifPar: "VD", modifLe: "20/01/2027",
    instructions: "Compare le métré et le cahier des charges ligne par ligne.\n\n- Lacune : un élément décrit dans le cahier sans quantité dans le métré.\n- Point flou : une prescription incomplète ou ambiguë.\n- Question à l'architecte : une contradiction entre deux documents.\n\nCite toujours l'article et la page du cahier des charges. Une phrase d'explication par point, sans jargon." },
  { id: "chiffrage", nom: "Chiffrage", desc: "Écrit les prix dans l'Excel à partir de la Bible et des offres reçues.", version: "v2.3", modifPar: "BV", modifLe: "09/02/2027",
    instructions: "Pour chaque ligne du métré :\n\n1. Cherche les postes les plus proches dans la Bible de prix (désignation, unité, dimensions).\n2. Préfère les prix de moins de 12 mois. Si le seul prix disponible est plus ancien, utilise-le mais marque la ligne en orange.\n3. Ventile le prix en fourniture, heures et sous-traitance selon le poste de référence.\n4. Pour un lot sous-traité, utilise l'offre retenue ; à défaut, l'offre la plus proche, en orange.\n5. Ne jamais inventer un prix sans référence : laisse la cellule vide et marque la ligne en rouge.\n6. Signale tout écart avec le cahier des charges (matériau, performance, épaisseur).\n7. Indique toujours ta source et la date du prix." },
  { id: "sous-traitants", nom: "Demandes de prix et comparatif", desc: "Prépare les demandes de prix et compare les offres reçues.", version: "v1.1", modifPar: "PS", modifLe: "15/01/2027",
    instructions: "Pour chaque lot sous-traité, propose trois sous-traitants du carnet ayant déjà travaillé sur ce lot.\n\nRédige une demande de prix courte et polie, avec l'extrait du métré, les articles du cahier des charges et les plans utiles.\n\nDans le comparatif, aligne les offres sur les lignes du métré et signale les lignes non chiffrées, les variantes et la pose non incluse." },
  { id: "bible", nom: "Bible de prix", desc: "Propose les nouveaux prix à verser dans la Bible à la fin d'un dossier.", version: "v1.0", modifPar: "BV", modifLe: "05/01/2027",
    instructions: "À la fin d'un dossier, compare les prix utilisés avec ceux de la Bible.\n\n- Nouveau poste : aucun poste comparable n'existe.\n- Prix modifié : l'écart dépasse 3 %.\n- Doublon possible : un poste très proche existe déjà.\n\nChaque proposition est soumise à la validation de Benoît. Ne modifie jamais la Bible directement." },
];

AGENTS.push({ id: "commandes", nom: "Commandes", desc: "Remplit le bon de commande à partir de l'offre retenue et signale les clauses contraires aux conditions Derey", version: "v1.2", modifPar: "PS", modifLe: "08/03/2027",
  instructions: "Quand un lot est à commander sur un chantier gagné :\n\n1. Pars de l'offre retenue en soumission, ou de la nouvelle offre si le lot a été reconsulté.\n2. Recopie les lignes, les quantités et les prix unitaires sans les modifier.\n3. Préremplis les conditions Derey : paiement, contact, adresse du chantier, date de démarrage du lot.\n4. Signale dans « Points à vérifier » : un acompte, un transport non compris, une offre dont la validité est dépassée, une quantité différente du métré.\n5. Tu ne choisis jamais le fournisseur et tu n'envoies rien : un humain relit et envoie le bon." });

AGENTS.push(
  { id: "conversion", nom: "Conversion du bordereau", desc: "Reprend le bordereau de l'architecte dans le modèle Excel Derey, sans perdre de ligne.", version: "v1.0", modifPar: "BV", modifLe: "12/03/2027",
    instructions: "Tu convertis le bordereau de l'architecte dans le modèle Excel Derey.\n\n1. Identifie les colonnes N°, Désignation, Unité et Quantité, quel que soit leur nom.\n2. Conserve chaque ligne et chaque titre de lot, sans modifier les quantités.\n3. Propose une correspondance colonne par colonne avec une confiance explicite.\n4. Place dans « Lignes non placées » tout ce que tu ne sais pas rattacher.\n5. Ne crée le fichier Derey qu'après validation humaine de la conversion." },
  { id: "avancements", nom: "États d'avancement", desc: "Reprend les quantités des sous-traitants et les facture aux prix de vente Derey.", version: "v1.0", modifPar: "MD", modifLe: "15/03/2027",
    instructions: "Chaque mois, lis les états d'avancement reçus des sous-traitants.\n\n1. Rattache chaque quantité extraite à la bonne ligne du bordereau Derey.\n2. Applique le prix de vente Derey, jamais le prix d'achat du sous-traitant.\n3. Signale « Supplément possible » dès que le cumul dépasse la quantité prévue.\n4. Pour les lots en propre, laisse le gestionnaire saisir le pourcentage ou la quantité réalisée.\n5. Ne génère et n'envoie l'état au client qu'après contrôle humain." },
);

export const TAUX = [
  { type: "Ouvrier qualifié", taux: 52 }, { type: "Chef d'équipe", taux: 61 }, { type: "Manœuvre", taux: 44 }, { type: "Conducteur d'engin", taux: 58 },
];

/* ───────────── Pilotage ───────────── */

/** Date fictive « aujourd'hui » pour l'espace Pilotage (après la signature de Rue Longue). */
export const PILOTAGE_TODAY = new Date("2027-03-17");
export const IMPORT_COMPTA = "2027-03-01";

/** Montant estimé (HTVA) des devis en cours, par dossier. */
export const MONTANTS_DOSSIERS: Record<string, number> = { "rue-haute": 540000, "clos-fleuri": 720000, "rue-neuve": 410000, "rue-du-parc": 865000, "rue-basse": 630000, "place-verte": 980000, "rue-longue": 390000, "rue-des-ecoles": 560000, "residence-du-lac": 1850000, "rue-de-la-fontaine": 1240000, "avenue-brassine": 940000, "chaussee-de-mons": 610000, "dreve-des-chenes": 480000, "rue-des-carmes": 690000, "quai-des-brasseurs": 1120000 };

export interface LotChantier { nom: string; prevu: number; vente: number; realise: number; demarrage: string; cloture?: boolean }
export interface Chantier { id: string; nom: string; /** N° de chantier. */ numero: string; architecte: string; gestionnaire: string; demarrage: string; /** Date de fin prévue. */ fin: string; figeLe: string; adresse: string; dossierId?: string; lots: LotChantier[] }
export type StatutCommande = "Brouillon" | "Envoyée" | "Confirmée";
export type TypeCommande = "Sous-traitance" | "Fourniture";
export interface LigneCommande { ref: string; designation: string; unite: string; qte: number; pu: number; total: number; /** Quantité du métré quand l'offre en diffère. */ qteMetre?: number }
export interface Commande {
  id: string; chantierId: string; num: string; date: string; fournisseur: string; lot: string;
  /** Total HTVA = somme des lignes. */
  montant: number; statut: StatutCommande; type: TypeCommande; lignes: LigneCommande[];
  delai: string; demarrageLe: string; paiement: string; contact: string; adresse: string; alertes: string[]; fichier: string; chemin: string;
}
export interface OffreRetenue { chantierId: string; lot: string; fournisseur: string; date: string; validiteJours: number; lignes: LigneCommande[]; acompte?: number | undefined; transportInclus: boolean }
export interface Article { ref: string; designation: string; unite: string; pu: number }
export interface DevisHist { id: string; nom: string; architecte: string; resp: string; date: string; montant: number; issue: "gagne" | "perdu" }

const L = (nom: string, prevu: number, vente: number, realise: number, demarrage: string, cloture = false): LotChantier => ({ nom, prevu, vente, realise, demarrage, cloture });
const GO = "Gros œuvre", TO = "Toiture", ME = "Menuiseries extérieures", TE = "Techniques", PA = "Parachèvements";

export const CHANTIERS: Chantier[] = [
  { id: "avenue-des-tilleuls", nom: "Avenue des Tilleuls", numero: "C26-01", architecte: "Atelier Lignes", gestionnaire: "MM", demarrage: "2026-05-04", fin: "2027-07-30", figeLe: "2026-04-10", adresse: "Avenue des Tilleuls 24, 7000 Mons", dossierId: "avenue-des-tilleuls", lots: [
    L(GO, 260000, 296000, 248000, "2026-05-04", true), L(TO, 70000, 79500, 60000, "2026-09-14"), L(ME, 120000, 136000, 80000, "2026-10-05"), L(TE, 150000, 170500, 30000, "2026-11-16"), L(PA, 121600, 138000, 0, "2027-05-03")] },
  { id: "chemin-du-moulin", nom: "Chemin du Moulin", numero: "C26-02", architecte: "Bureau Ardoise", gestionnaire: "MG", demarrage: "2026-10-12", fin: "2027-08-27", figeLe: "2026-09-02", adresse: "Chemin du Moulin 7, 1300 Wavre", dossierId: "chemin-du-moulin", lots: [
    L(GO, 160000, 178000, 120000, "2026-10-12"), L(TO, 45000, 50000, 20000, "2027-02-15"), L(ME, 75000, 83000, 0, "2027-03-22"), L(TE, 82000, 91000, 0, "2027-05-17"), L(PA, 70000, 78000, 0, "2027-07-05")] },
  { id: "rue-de-la-station", nom: "Rue de la Station", numero: "C26-03", architecte: "Studio Charpente", gestionnaire: "AM", demarrage: "2026-12-07", fin: "2027-10-15", figeLe: "2026-11-18", adresse: "Rue de la Station 112, 6000 Charleroi", dossierId: "rue-de-la-station", lots: [
    L(GO, 200000, 228000, 190000, "2026-12-07", true), L(TO, 55000, 63000, 41000, "2027-02-01"), L(ME, 95000, 109000, 30000, "2027-02-22"), L(TE, 130000, 150000, 52000, "2027-03-01"), L(PA, 85500, 100000, 0, "2027-06-07")] },
  { id: "clos-des-erables", nom: "Clos des Érables", numero: "C26-04", architecte: "Atelier Nord", gestionnaire: "MM", demarrage: "2027-01-11", fin: "2027-11-26", figeLe: "2026-12-15", adresse: "Clos des Érables 3, 1410 Waterloo", dossierId: "clos-des-erables", lots: [
    L(GO, 380000, 440000, 210000, "2027-01-11"), L(TO, 95000, 110000, 15000, "2027-03-08"), L(ME, 210000, 245000, 40000, "2027-03-29"), L(TE, 170000, 198000, 12000, "2027-04-19"), L(PA, 134000, 157000, 0, "2027-06-14")] },
  { id: "rue-longue", nom: "Rue Longue", numero: "C27-01", architecte: "Studio Charpente", gestionnaire: "ME", demarrage: "2027-03-29", fin: "2027-12-17", figeLe: "2027-03-05", adresse: "Rue Longue 58, 7500 Tournai", dossierId: "rue-longue", lots: [
    L(GO, 120000, 135000, 0, "2027-03-29"), L(TO, 32000, 36000, 0, "2027-04-14"), L(ME, 60000, 67000, 0, "2027-05-03"), L(TE, 75000, 84000, 0, "2027-05-24"), L(PA, 60100, 68000, 0, "2027-07-12")] },
];

/** Conditions générales d'achat de Derey (fictives). */
export const CONDITIONS_DEREY = {
  paiement: "Paiement à 30 jours fin de mois, sans acompte. Retenue de garantie de 5 % jusqu'à la réception provisoire.",
  delaiPaiement: "30 jours fin de mois", acompte: 0, retenue: 5, validiteOffre: 90,
};

/** Articles internes de Derey, pour les commandes de fournitures. */
export const ARTICLES: Article[] = [
  { ref: "ART-0101", designation: "Blocs béton 14 cm", unite: "pc", pu: 1.85 },
  { ref: "ART-0102", designation: "Blocs béton 19 cm", unite: "pc", pu: 2.4 },
  { ref: "ART-0110", designation: "Mortier de maçonnerie, sac 25 kg", unite: "sac", pu: 6.2 },
  { ref: "ART-0111", designation: "Ciment CEM II, sac 25 kg", unite: "sac", pu: 7.4 },
  { ref: "ART-0112", designation: "Sable de rivière", unite: "t", pu: 32 },
  { ref: "ART-0113", designation: "Gravier 2/8", unite: "t", pu: 29 },
  { ref: "ART-0120", designation: "Treillis soudé 150x150 Ø8", unite: "pc", pu: 38.5 },
  { ref: "ART-0121", designation: "Barres d'armature HA 12", unite: "t", pu: 980 },
  { ref: "ART-0130", designation: "Briques de parement rouge-brun", unite: "pc", pu: 0.92 },
  { ref: "ART-0131", designation: "Mortier de jointoiement, sac 25 kg", unite: "sac", pu: 9.8 },
  { ref: "ART-0140", designation: "Plaques de plâtre 12,5 mm", unite: "m²", pu: 4.6 },
  { ref: "ART-0141", designation: "Rails et montants métalliques", unite: "mct", pu: 2.1 },
  { ref: "ART-0150", designation: "Laine minérale 120 mm", unite: "m²", pu: 7.8 },
  { ref: "ART-0151", designation: "Panneaux PIR 100 mm", unite: "m²", pu: 14.2 },
  { ref: "ART-0160", designation: "Béton prêt à l'emploi C25/30", unite: "m³", pu: 118 },
  { ref: "ART-0161", designation: "Béton prêt à l'emploi C30/37", unite: "m³", pu: 129 },
  { ref: "ART-0170", designation: "Membrane d'étanchéité EPDM", unite: "m²", pu: 11.5 },
  { ref: "ART-0171", designation: "Film polyéthylène 0,2 mm", unite: "m²", pu: 0.65 },
  { ref: "ART-0180", designation: "Hourdis béton précontraint", unite: "m²", pu: 42 },
  { ref: "ART-0190", designation: "Linteaux béton préfabriqués", unite: "mct", pu: 24 },
];

type Tpl = [ref: string, designation: string, unite: string, qte: number, base: number][];
/** Modèles de lignes par lot (la dernière ligne, au forfait, absorbe l'arrondi). */
export const TPL: Record<string, Tpl> = {
  [GO]: [["TER-01", "Déblai en pleine masse", "m³", 420, 18], ["TER-02", "Évacuation des terres", "m³", 380, 22], ["TER-03", "Remblai compacté", "m³", 120, 26], ["TER-04", "Drainage périphérique", "mct", 60, 38], ["TER-05", "Installation et repli de chantier", "fft", 1, 2400]],
  [TO]: [["TO-01", "Ardoises naturelles 40x25", "m²", 320, 78], ["TO-02", "Sous-toiture HPV", "m²", 340, 9], ["TO-03", "Lattage et contre-lattage", "m²", 340, 14], ["TO-04", "Isolation PIR 160 mm", "m²", 320, 32], ["TO-05", "Gouttières en zinc", "mct", 64, 62], ["TO-06", "Fenêtres de toit 78x118", "pc", 4, 980], ["TO-07", "Échafaudage et sécurité", "fft", 1, 3200]],
  [ME]: [["ME-01", "Châssis alu triple vitrage", "m²", 96, 640], ["ME-02", "Porte d'entrée alu", "pc", 1, 2850], ["ME-03", "Porte de garage sectionnelle", "pc", 1, 2200], ["ME-04", "Seuils en pierre bleue", "mct", 18, 92], ["ME-05", "Tablettes alu", "mct", 42, 48], ["ME-06", "Moustiquaires", "pc", 12, 140], ["ME-07", "Pose et calfeutrement", "fft", 1, 6500]],
  [TE]: [["TE-01", "Tableau électrique", "pc", 1, 3400], ["TE-02", "Points lumineux", "pc", 64, 95], ["TE-03", "Prises de courant", "pc", 92, 78], ["TE-04", "Pompe à chaleur air-eau 10 kW", "pc", 1, 14500], ["TE-05", "Chauffage par le sol", "m²", 210, 48], ["TE-06", "Ventilation double flux", "pc", 1, 7800], ["TE-07", "Réseaux d'évacuation", "mct", 85, 42], ["TE-08", "Mise en service et réception", "fft", 1, 2500]],
  [PA]: [["PA-01", "Plafonnage des murs", "m²", 620, 21], ["PA-02", "Chape 6 cm", "m²", 240, 22], ["PA-03", "Carrelage sol 60x60", "m²", 180, 61], ["PA-04", "Faïence murale", "m²", 64, 68], ["PA-05", "Peinture murs et plafonds", "m²", 620, 14], ["PA-06", "Plinthes", "mct", 210, 16], ["PA-07", "Nettoyage de fin de chantier", "fft", 1, 1800]],
};
const art = (ref: string, qte: number): Tpl[number] => { const a = ARTICLES.find((x) => x.ref === ref)!; return [a.ref, a.designation, a.unite, qte, a.pu]; };
const TPL_FOURNITURE: Tpl = [art("ART-0160", 640), art("ART-0120", 420), art("ART-0101", 9800), art("ART-0110", 380), art("ART-0130", 18000), art("ART-0121", 14), ["TRP", "Transport et livraison", "fft", 1, 1800]];

const r2 = (n: number) => Math.round(n * 100) / 100;
/** Lignes du modèle mises à l'échelle pour totaliser exactement `montant`. */
export function scaleLignes(tpl: Tpl, montant: number): LigneCommande[] {
  const base = tpl.reduce((a, [, , , q, b]) => a + q * b, 0);
  const f = montant / base;
  const ls = tpl.slice(0, -1).map(([ref, designation, unite, qte, b]) => { const pu = r2(b * f); return { ref, designation, unite, qte, pu, total: r2(qte * pu) }; });
  const [ref, designation, unite] = tpl[tpl.length - 1]!;
  const reste = r2(montant - ls.reduce((a, l) => a + l.total, 0));
  return [...ls, { ref, designation, unite, qte: 1, pu: reste, total: reste }];
}

const slug = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\(.*?\)/g, "").trim().replace(/[^A-Za-z0-9]+/g, "_").replace(/_+$/, "");
export const nomFichierBC = (chantier: string, lot: string, fournisseur: string) => `BC_${slug(chantier)}_${slug(lot)}_${slug(fournisseur)}.xlsx`;
export const cheminCommandes = (chantier: string) => `Chantiers/${chantier}/05 Commandes/`;
const isoMinus = (iso: string, days: number) => new Date(new Date(iso).getTime() - days * 86400000).toISOString().slice(0, 10);

/** Fournisseur de l'offre retenue en soumission, par lot. */
const OFFRANT: Record<string, string> = { [TO]: "Toitures Hainaut", [ME]: "Alu Concept", [TE]: "Électricité Lemaire", [PA]: "Plafonnage Mertens" };

/** Offre retenue en soumission pour chaque lot sous-traité (le gros œuvre est fait en propre). */
export function offresPour(ch: Pick<Chantier, "id" | "figeLe" | "lots">): OffreRetenue[] {
  return ch.lots.filter((l) => l.nom !== GO && TPL[l.nom]).map((l) => {
    const lignes = scaleLignes(TPL[l.nom]!, Math.round(l.prevu * 0.97));
    if (lignes[2]) lignes[2] = { ...lignes[2], qteMetre: lignes[2].qte + 2 };
    const fournisseur = ch.id === "chemin-du-moulin" && l.nom === ME ? "Châssis Delvaux" : OFFRANT[l.nom] ?? "Fournisseur à préciser";
    return { chantierId: ch.id, lot: l.nom, fournisseur, date: isoMinus(ch.figeLe, 21), validiteJours: 90, lignes, acompte: l.nom === TO ? 30 : undefined, transportInclus: l.nom !== ME };
  });
}
export const OFFRES_RETENUES: OffreRetenue[] = CHANTIERS.flatMap(offresPour);

let cn = 0;
const C = (chantierId: string, date: string, fournisseur: string, lot: string, montant: number, statut: StatutCommande = "Confirmée"): Commande => {
  cn++;
  const ch = CHANTIERS.find((c) => c.id === chantierId)!;
  const l = ch.lots.find((x) => x.nom === lot)!;
  const type: TypeCommande = fournisseur.includes("(fournisseur)") ? "Fourniture" : "Sous-traitance";
  const lignes = scaleLignes(type === "Fourniture" ? TPL_FOURNITURE : TPL[lot]!, montant);
  return { id: "c" + cn, chantierId, num: `CMD-${date.slice(0, 4)}-0${String(10 + cn)}`, date, fournisseur, lot, montant: r2(lignes.reduce((a, x) => a + x.total, 0)), statut, type, lignes,
    delai: type === "Fourniture" ? "Livraison sous 5 jours ouvrables" : "Intervention sous 3 semaines", demarrageLe: l.demarrage, paiement: CONDITIONS_DEREY.paiement,
    contact: USERS.find((u) => u.id === ch.gestionnaire)?.nom ?? ch.gestionnaire, adresse: ch.adresse, alertes: [], fichier: nomFichierBC(ch.nom, lot, fournisseur), chemin: cheminCommandes(ch.nom) };
};

/** Avenue des Tilleuls garde la Toiture et les Parachèvements sans commande pour la démo. */
export const COMMANDES: Commande[] = [
  C("avenue-des-tilleuls", "2026-04-20", "Terrassements Collard", GO, 42000), C("avenue-des-tilleuls", "2026-04-24", "Béton Hainaut (fournisseur)", GO, 210000),
  C("avenue-des-tilleuls", "2026-08-03", "Alu Concept", ME, 118000),
  C("avenue-des-tilleuls", "2026-10-12", "Électricité Lemaire", TE, 52000), C("avenue-des-tilleuls", "2026-10-19", "Chauffage Wauters", TE, 38000, "Envoyée"),
  C("chemin-du-moulin", "2026-09-21", "Terrassements Collard", GO, 30000), C("chemin-du-moulin", "2026-09-28", "Béton Hainaut (fournisseur)", GO, 125000),
  C("chemin-du-moulin", "2027-01-11", "Toitures Hainaut", TO, 44000), C("chemin-du-moulin", "2027-02-08", "Châssis Delvaux", ME, 72000, "Envoyée"),
  C("chemin-du-moulin", "2027-03-12", "Électricité Lemaire", TE, 79800, "Brouillon"),
  C("rue-de-la-station", "2026-11-25", "Terrassements Collard", GO, 38000), C("rue-de-la-station", "2026-11-30", "Béton Hainaut (fournisseur)", GO, 160000),
  C("rue-de-la-station", "2027-01-04", "Toitures Hainaut", TO, 54000), C("rue-de-la-station", "2027-01-18", "Alu Concept", ME, 93000),
  C("rue-de-la-station", "2027-02-08", "Électricité Lemaire", TE, 64560), C("rue-de-la-station", "2027-02-15", "Chauffage Wauters", TE, 73500),
  C("rue-de-la-station", "2027-03-15", "Plafonnage Mertens", PA, 52000, "Brouillon"),
  C("clos-des-erables", "2026-12-21", "Terrassements Collard", GO, 58000), C("clos-des-erables", "2027-01-25", "Toitures Hainaut", TO, 95000),
  C("clos-des-erables", "2027-02-01", "Alu Concept", ME, 198000), C("clos-des-erables", "2027-02-22", "Châssis Delvaux", ME, 38000, "Envoyée"),
  C("clos-des-erables", "2027-02-10", "Électricité Lemaire", TE, 78000), C("clos-des-erables", "2027-02-17", "Chauffage Wauters", TE, 90000),
  C("clos-des-erables", "2027-03-01", "Plafonnage Mertens", PA, 86000), C("clos-des-erables", "2027-03-08", "Carrelages du Brabant", PA, 68000, "Envoyée"),
  C("rue-longue", "2027-03-16", "Béton Hainaut (fournisseur)", GO, 58000, "Brouillon"),
];

const RUES = ["Rue des Champs", "Avenue Royale", "Rue du Moulin", "Place du Marché", "Rue de l'Église", "Chaussée de Mons", "Rue des Prés", "Clos des Saules", "Rue Haute-Voie", "Avenue des Lilas", "Rue du Pont", "Rue de Namur"];
const ARCHIS = ["Atelier Lignes", "Bureau Ardoise", "Studio Charpente", "Atelier Nord"];
const RESPS = ["BV", "VD", "PS"];

/** Historique fictif de 12 mois de devis remis (avril 2026 à mars 2027), environ 30 % gagnés. */
export const DEVIS_HIST: DevisHist[] = [
  ...Array.from({ length: 35 }, (_, i): DevisHist => {
    const m = i % 12; const y = m < 9 ? 2026 : 2027; const mm = ((m + 3) % 12) + 1;
    return { id: "h" + i, nom: `${RUES[i % RUES.length]} ${(i % 7) + 2}`, architecte: ARCHIS[(i * 3 + Math.floor(i / 4)) % 4]!, resp: RESPS[(i + Math.floor(i / 3)) % 3]!,
      date: `${y}-${String(mm).padStart(2, "0")}-${String(1 + ((i * 5) % 14)).padStart(2, "0")}`, montant: 320000 + ((i * 137) % 9) * 95000, issue: i % 5 === 0 ? "gagne" : "perdu" };
  }),
  ...CHANTIERS.map((c): DevisHist => ({ id: "w-" + c.id, nom: c.nom, architecte: c.architecte, resp: DOSSIERS.find((d) => d.id === c.dossierId)?.resp ?? "BV", date: c.figeLe, montant: c.lots.reduce((a, l) => a + l.vente, 0), issue: "gagne" })),
];
export const ARCHIS_LIST = ARCHIS;

/** Fournisseurs de matériaux pour les commandes de fournitures. */
export const FOURNISSEURS = [
  { nom: "Béton Hainaut (fournisseur)", email: "commandes@betonhainaut.exemple.be" },
  { nom: "Matériaux Dumont (fournisseur)", email: "achats@dumont-materiaux.exemple.be" },
  { nom: "Négoce Lambrechts (fournisseur)", email: "vente@lambrechts.exemple.be" },
];

/* ───────────── États d'avancement ───────────── */

export interface LigneAvancement {
  id: string; lot: string; designation: string; unite: string;
  qtePrevue: number; qteAvant: number; qteMois: number; puVente: number;
  origine: "Sous-traitant" | "Derey"; sousTraitant?: string; fichier?: string;
}
export type StatutEtat = "Prêt" | "Envoyé archi" | "À finaliser" | "À facturer" | "Facture envoyée" | "Continuer dans l'E.A." | "Néant ce mois" | "Décompte";
export const STATUTS_ETAT: StatutEtat[] = ["Prêt", "Envoyé archi", "À finaliser", "À facturer", "Facture envoyée", "Continuer dans l'E.A.", "Néant ce mois", "Décompte"];
export interface EtatAvancement {
  id: string; chantierId: string; mois: string; statut: StatutEtat;
  lignes: LigneAvancement[];
}

/** Mois en cours de l'espace Chantiers. */
export const MOIS_COURANT = "2027-03";
/** Statut de l'état d'avancement du mois en cours, par chantier. */
export const STATUT_MOIS_COURANT: Record<string, StatutEtat> = { "avenue-des-tilleuls": "Prêt", "chemin-du-moulin": "Envoyé archi", "rue-de-la-station": "À facturer", "clos-des-erables": "À finaliser", "rue-longue": "Néant ce mois" };

type PlanMois = [mois: string, ratios: [number, number, number, number, number], statut?: StatutEtat];
/** Part de chaque lot (gros œuvre, toiture, menuiseries, techniques, parachèvements) réalisée chaque mois. */
const PLAN_ETATS: Record<string, PlanMois[]> = {
  "avenue-des-tilleuls": [["2026-05", [0.15, 0, 0, 0, 0]], ["2026-06", [0.2, 0, 0, 0, 0]], ["2026-07", [0.2, 0, 0, 0, 0]], ["2026-08", [0, 0, 0, 0, 0], "Néant ce mois"], ["2026-09", [0.2, 0.3, 0, 0, 0]], ["2026-10", [0.15, 0.3, 0.2, 0, 0]], ["2026-11", [0.1, 0.2, 0.2, 0.1, 0]], ["2026-12", [0, 0, 0.2, 0.05, 0]], ["2027-01", [0, 0, 0, 0, 0], "Continuer dans l'E.A."], ["2027-02", [0, 0, 0.1, 0.1, 0]]],
  "chemin-du-moulin": [["2026-10", [0.2, 0, 0, 0, 0]], ["2026-11", [0.25, 0, 0, 0, 0]], ["2026-12", [0.15, 0, 0, 0, 0]], ["2027-01", [0.15, 0, 0, 0, 0]], ["2027-02", [0.1, 0.3, 0, 0, 0]]],
  "rue-de-la-station": [["2026-12", [0.3, 0, 0, 0, 0]], ["2027-01", [0.4, 0, 0, 0, 0]], ["2027-02", [0.3, 0.5, 0.2, 0, 0]]],
  "clos-des-erables": [["2027-01", [0.35, 0.1, 0.1, 0.05, 0]], ["2027-02", [0.15, 0.1, 0.1, 0.05, 0]]],
};

/** États des mois passés, cohérents avec les lots et les prix de vente de chaque chantier. */
export const ETATS_AVANCEMENT: EtatAvancement[] = Object.entries(PLAN_ETATS).flatMap(([chantierId, plan]) => {
  const ch = CHANTIERS.find((c) => c.id === chantierId)!;
  return plan.map(([mois, ratios, statut], mi): EtatAvancement => {
    const lignes = ch.lots.flatMap((lot, li) => {
      const ratio = ratios[li] ?? 0;
      const avantRatio = plan.slice(0, mi).reduce((a, m) => a + (m[1][li] ?? 0), 0);
      return scaleLignes(TPL[lot.nom]!, lot.vente).map((l, i): LigneAvancement => ({
        id: `${chantierId}-${mois}-${l.ref}`, lot: lot.nom, designation: l.designation, unite: l.unite,
        qtePrevue: l.qte, qteAvant: r2(l.qte * avantRatio), qteMois: r2(l.qte * ratio), puVente: l.pu,
        origine: lot.nom === GO ? "Derey" : "Sous-traitant",
        ...(lot.nom === GO ? {} : { sousTraitant: OFFRANT[lot.nom], fichier: `Avancement_${slug(lot.nom)}_${mois}.xlsx` }),
        ...(chantierId === "clos-des-erables" && mois === "2027-02" && lot.nom === TO && i === 1 ? { qteAvant: r2(l.qte * 0.95), qteMois: r2(l.qte * 0.1) } : {}),
      }));
    });
    return { id: `ea-${chantierId}-${mois}`, chantierId, mois, statut: statut ?? "Facture envoyée", lignes };
  });
});

/* ───────────── Contrats sous-traitants ───────────── */

export type StatutContrat = "Demandé" | "Préparé par l'agent, en relecture par Camille" | "Envoyé à la signature" | "Signé";
export const STATUTS_CONTRAT: StatutContrat[] = ["Demandé", "Préparé par l'agent, en relecture par Camille", "Envoyé à la signature", "Signé"];
/** Contrats déjà demandés à Camille ; les deux commandes les plus récentes de Clos des Érables restent à demander. */
export const CONTRATS_INITIAUX: Record<string, StatutContrat> = Object.fromEntries(COMMANDES.filter((c) => c.type === "Sous-traitance" && c.statut !== "Brouillon" && !(c.statut === "Envoyée" && c.date >= "2027-02-20"))
  .map((c): [string, StatutContrat] => [c.id, c.statut === "Envoyée" ? "Préparé par l'agent, en relecture par Camille" : c.date >= "2027-02-10" ? "Envoyé à la signature" : "Signé"]));

/* ───────────── Planning des deviseurs ───────────── */

/** Offre placée à la main dans le planning : `debut` est le lundi de la première semaine. */
export interface Placement { id: string; dossierId: string; deviseur: string; debut: string; semaines: number }
export const PLANNING_INITIAL: Placement[] = [
  { id: "p1", dossierId: "rue-du-parc", deviseur: "VD", debut: "2027-02-08", semaines: 2 },
  { id: "p2", dossierId: "rue-neuve", deviseur: "VD", debut: "2027-02-08", semaines: 2 },
  { id: "p3", dossierId: "rue-haute", deviseur: "VD", debut: "2027-02-22", semaines: 1 },
  { id: "p4", dossierId: "clos-fleuri", deviseur: "BV", debut: "2027-02-15", semaines: 3 },
  { id: "p5", dossierId: "rue-basse", deviseur: "BV", debut: "2027-03-01", semaines: 2 },
  { id: "p6", dossierId: "dreve-des-chenes", deviseur: "BV", debut: "2027-03-15", semaines: 1 },
];

/* ───────────── Statistiques des offres (récapitulatif Derey) ───────────── */

export type IssueOffre = "Acceptée" | "Refusée" | "Non suivie";
export interface OffreRecap { annee: number; deviseur: string; architecte: string; montant: number; issue: IssueOffre }
const ARCHIS_RECAP = [...ARCHIS, "Agence Pierre & Bois", "Bureau Quatre Façades"];
const POIDS_ARCHIS = [0, 0, 0, 1, 1, 2, 2, 2, 2, 3, 4, 5];
/** Trois années fictives d'offres, à la manière du fichier « Récapitulatif des projets ». */
export const RECAP_OFFRES: OffreRecap[] = [2024, 2025, 2026].flatMap((annee, y) => Array.from({ length: 44 + y * 4 }, (_, i): OffreRecap => ({
  annee, deviseur: i % 5 < 3 ? "BV" : "VD", architecte: ARCHIS_RECAP[POIDS_ARCHIS[(i * 5 + y) % POIDS_ARCHIS.length]!]!,
  montant: 180000 + ((i * 173 + y * 61) % 11) * 85000, issue: i % 4 === 0 ? "Acceptée" : i % 7 === 3 ? "Non suivie" : "Refusée",
})));

/* ───────────── Règles communes ───────────── */

export const REGLES_COMMUNES = {
  tauxHoraire: 47.5, feeSousTraitance: 10, arrondiHeures: 4, ageMaxPrixMois: 12,
  colonnesRetirees: ["Commentaire interne", "Outil de calcul", "Rentabilité", "Colonnes IA (Confiance IA, Commentaire IA, Source du prix)", "États d'avancement"],
};

AGENTS.push(
  { id: "creation-email", nom: "Création de dossier depuis un email", desc: "Lit l'email de l'architecte et préremplit le nouveau dossier.", version: "v1.0", modifPar: "CH", modifLe: "16/12/2026",
    instructions: "Quand un email de demande de prix est déposé :\n\n1. Relève le nom du chantier, l'adresse, le client, l'architecte et la nature des travaux.\n2. Relève la date de réception, la date de remise souhaitée et le démarrage souhaité.\n3. Propose le prochain numéro d'offre, sans le réserver.\n4. Classe les pièces jointes dans « 01 Dossier reçu pour appel d'offres ».\n5. Laisse vide tout champ que l'email ne donne pas : un humain complète et crée le dossier." },
  { id: "nettoyage", nom: "Nettoyage de la version architecte", desc: "Retire du devis les colonnes internes avant l'envoi à l'architecte.", version: "v1.0", modifPar: "CH", modifLe: "16/12/2026",
    instructions: "Avant chaque envoi à l'architecte :\n\n1. Pars du fichier de travail du devis, sans le modifier.\n2. Retire les colonnes internes : commentaire interne, outil de calcul, rentabilité, colonnes IA, états d'avancement.\n3. Vérifie que les totaux par lot et le total général sont identiques au fichier de travail.\n4. Nomme le fichier « Devis <chantier> - Envoi <n>.xlsx » et range-le dans « 04 Envois architecte ».\n5. Tu n'envoies rien : l'email part depuis Outlook, après relecture." },
  { id: "contrats", nom: "Contrats sous-traitants", desc: "Prépare le contrat de sous-traitance à partir de la demande, pour relecture par Camille.", version: "v1.0", modifPar: "CC", modifLe: "16/12/2026",
    instructions: "Quand une demande de contrat arrive pour une commande de sous-traitance :\n\n1. Reprends le sous-traitant, son n° de TVA, le chantier et son n° de chantier.\n2. Reprends les dates de début et de fin, le n° et la date du devis du sous-traitant.\n3. Compare le montant du devis du sous-traitant au montant de notre devis et signale l'écart.\n4. Reprends les conditions de paiement du carnet des sous-traitants.\n5. Remplis le modèle de contrat Derey et soumets-le à Camille : elle relit avant tout envoi à la signature." },
);
