export type Conf = "vert" | "orange" | "rouge" | "gris";
export type Etape = "Nouveau" | "Analyse" | "Prix demandés" | "Chiffrage" | "Validation" | "Envoyé";
export const ETAPES: Etape[] = ["Nouveau", "Analyse", "Prix demandés", "Chiffrage", "Validation", "Envoyé"];

export const USERS = [
  { id: "BV", nom: "Benoît", role: "Directeur commercial" },
  { id: "VD", nom: "Vincent", role: "Deviseur" },
  { id: "PS", nom: "Perrine", role: "Acheteuse" },
  { id: "MD", nom: "Marc", role: "Direction" },
];

/** Date fictive « aujourd'hui » de la démo. */
export const DEMO_TODAY = new Date("2027-02-13");

export interface Dossier {
  id: string; nom: string; architecte: string; remise: string; resp: string; etape: Etape;
  offresAttendues: number; points: number; sansRef: number; analysing?: boolean;
  /** Issue du devis : un dossier gagné ou perdu quitte le Kanban. */
  statut?: "gagne" | "perdu";
}

export const DOSSIERS: Dossier[] = [
  { id: "rue-haute", nom: "Rue Haute", architecte: "Atelier Lignes", remise: "2027-02-26", resp: "VD", etape: "Nouveau", offresAttendues: 0, points: 0, sansRef: 0 },
  { id: "clos-fleuri", nom: "Clos Fleuri", architecte: "Bureau Ardoise", remise: "2027-03-05", resp: "BV", etape: "Analyse", offresAttendues: 0, points: 5, sansRef: 0 },
  { id: "rue-neuve", nom: "Rue Neuve", architecte: "Atelier Lignes", remise: "2027-02-19", resp: "PS", etape: "Prix demandés", offresAttendues: 4, points: 2, sansRef: 0 },
  { id: "rue-du-parc", nom: "Rue du Parc", architecte: "Studio Charpente", remise: "2027-02-16", resp: "VD", etape: "Chiffrage", offresAttendues: 2, points: 3, sansRef: 1 },
  { id: "rue-basse", nom: "Rue Basse", architecte: "Bureau Ardoise", remise: "2027-03-12", resp: "BV", etape: "Chiffrage", offresAttendues: 1, points: 1, sansRef: 2 },
  { id: "place-verte", nom: "Place Verte", architecte: "Atelier Nord", remise: "2027-02-10", resp: "BV", etape: "Validation", offresAttendues: 0, points: 0, sansRef: 0 },
  { id: "rue-longue", nom: "Rue Longue", architecte: "Studio Charpente", remise: "2027-01-29", resp: "VD", etape: "Envoyé", offresAttendues: 0, points: 0, sansRef: 0, statut: "gagne" },
  { id: "rue-des-ecoles", nom: "Rue des Écoles", architecte: "Atelier Nord", remise: "2027-02-05", resp: "PS", etape: "Envoyé", offresAttendues: 0, points: 0, sansRef: 0 },
];

export const PROGRESS: Record<string, number> = { "rue-haute": 0, "clos-fleuri": 0, "rue-neuve": 35, "rue-du-parc": 80, "rue-basse": 62, "place-verte": 100, "rue-longue": 100, "rue-des-ecoles": 100 };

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
  source: string; sourceDate: string; conf: Conf; refs: Ref[]; valide: boolean;
}

const RATE = 52;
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
  "3.4": "Carrelage : prix de plus de 18 mois, format du CSC à confirmer",
  "3.2": "Faux plafond acoustique : aucun poste comparable dans la Bible, à chiffrer manuellement",
  "2.2": "Porte d'entrée : offre attendue",
};

export const DOCUMENTS = [
  { id: "d1", nom: "Metre_Rue_du_Parc.xlsx", type: "excel", taille: "84 Ko", date: "02/02/2027" },
  { id: "d2", nom: "CSC_Rue_du_Parc.pdf", type: "pdf", taille: "3,2 Mo", date: "02/02/2027" },
  { id: "d3", nom: "Plans_RDC_Etage.pdf", type: "plan", taille: "12,8 Mo", date: "02/02/2027" },
  { id: "d4", nom: "Plans_chassis.pdf", type: "plan", taille: "1,1 Mo", date: "04/02/2027" },
];

export type PointType = "Lacune" | "Point flou" | "Question à l'architecte";
export const POINTS: { id: string; type: PointType; ref: string; texte: string; ligne?: string }[] = [
  { id: "p1", type: "Question à l'architecte", ref: "CSC art. 4.3, p. 34", texte: "Le cahier impose un triple vitrage, le métré parle de double vitrage.", ligne: "2.1" },
  { id: "p2", type: "Lacune", ref: "CSC art. 4.7, p. 37", texte: "Aucune quantité pour les appuis de fenêtre." },
  { id: "p3", type: "Point flou", ref: "CSC art. 5.2, p. 41", texte: "Classe de climat intérieur non précisée pour le pare-vapeur." },
  { id: "p4", type: "Question à l'architecte", ref: "CSC art. 6.1, p. 48", texte: "Performance acoustique du faux plafond non chiffrée (αw attendu ?).", ligne: "3.2" },
];

export const SOUS_TRAITANTS = [
  { id: "s1", nom: "Alu Concept", lot: "Menuiseries extérieures", email: "offres@aluconcept.exemple.be", tel: "+32 2 345 67 10", note: "Réactif, prix serrés", dernier: "12/01/2027" },
  { id: "s2", nom: "Châssis Delvaux", lot: "Menuiseries extérieures", email: "devis@delvaux.exemple.be", tel: "+32 10 45 22 18", note: "Très bonne finition", dernier: "08/12/2026" },
  { id: "s3", nom: "Menuiserie Lambert", lot: "Menuiseries extérieures", email: "info@lambert.exemple.be", tel: "+32 81 22 90 41", note: "Délais parfois longs", dernier: "20/11/2026" },
  { id: "s4", nom: "Plafonnage Mertens", lot: "Parachèvements", email: "contact@mertens.exemple.be", tel: "+32 16 20 30 40", note: "Partenaire historique", dernier: "15/01/2027" },
  { id: "s5", nom: "Carrelages du Brabant", lot: "Parachèvements", email: "devis@carrelagesbrabant.exemple.be", tel: "+32 2 657 11 02", note: "Large stock", dernier: "03/01/2027" },
  { id: "s6", nom: "Peinture Dubois & Fils", lot: "Parachèvements", email: "dubois@exemple.be", tel: "+32 67 33 44 55", note: "", dernier: "18/10/2026" },
  { id: "s7", nom: "Toitures Hainaut", lot: "Toiture", email: "offres@toitureshainaut.exemple.be", tel: "+32 65 31 77 20", note: "Couvreur agréé", dernier: "02/12/2026" },
  { id: "s8", nom: "Électricité Lemaire", lot: "Techniques", email: "lemaire@exemple.be", tel: "+32 4 222 18 90", note: "Certifié AREI", dernier: "10/01/2027" },
  { id: "s9", nom: "Chauffage Wauters", lot: "Techniques", email: "bureau@wauters.exemple.be", tel: "+32 9 233 45 61", note: "Pompes à chaleur", dernier: "22/12/2026" },
  { id: "s10", nom: "Terrassements Collard", lot: "Gros œuvre", email: "collard@exemple.be", tel: "+32 71 45 80 12", note: "Matériel lourd", dernier: "05/11/2026" },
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
}
const B = (lot: string, code: string, designation: string, unite: string, vente: number, date: string, source: string, util: number, stShare = 0): BibleItem => {
  const revient = Math.round((vente / 1.13) * 100) / 100;
  const st = Math.round(revient * stShare * 100) / 100;
  const rest = revient - st;
  return { id: code.toLowerCase(), lot, code, designation, unite, fourniture: Math.round(rest * 0.45 * 100) / 100, heures: Math.round(((rest * 0.55) / 52) * 100) / 100, st, revient, vente, source, date, utilisations: util };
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
    instructions: "Pour chaque ligne du métré :\n\n1. Cherche les postes les plus proches dans la Bible de prix (désignation, unité, dimensions).\n2. Préfère les prix de moins de 18 mois. Si le seul prix disponible est plus ancien, utilise-le mais marque la ligne en orange.\n3. Ventile le prix en fourniture, heures et sous-traitance selon le poste de référence.\n4. Pour un lot sous-traité, utilise l'offre retenue ; à défaut, l'offre la plus proche, en orange.\n5. Ne jamais inventer un prix sans référence : laisse la cellule vide et marque la ligne en rouge.\n6. Signale tout écart avec le cahier des charges (matériau, performance, épaisseur).\n7. Indique toujours ta source et la date du prix." },
  { id: "sous-traitants", nom: "Sous-traitants", desc: "Prépare les demandes de prix et compare les offres reçues.", version: "v1.1", modifPar: "PS", modifLe: "15/01/2027",
    instructions: "Pour chaque lot sous-traité, propose trois sous-traitants du carnet ayant déjà travaillé sur ce lot.\n\nRédige une demande de prix courte et polie, avec l'extrait du métré, les articles du cahier des charges et les plans utiles.\n\nDans le comparatif, aligne les offres sur les lignes du métré et signale les lignes non chiffrées, les variantes et la pose non incluse." },
  { id: "bible", nom: "Bible de prix", desc: "Propose les nouveaux prix à verser dans la Bible à la fin d'un dossier.", version: "v1.0", modifPar: "BV", modifLe: "05/01/2027",
    instructions: "À la fin d'un dossier, compare les prix utilisés avec ceux de la Bible.\n\n- Nouveau poste : aucun poste comparable n'existe.\n- Prix modifié : l'écart dépasse 3 %.\n- Doublon possible : un poste très proche existe déjà.\n\nChaque proposition est soumise à la validation de Benoît. Ne modifie jamais la Bible directement." },
  { id: "commandes", nom: "Commandes", desc: "Remplit le bon de commande à partir de l'offre retenue et signale les clauses contraires aux conditions Derey", version: "v1.2", modifPar: "PS", modifLe: "11/03/2027",
    instructions: "Pour un lot sous-traité, pars de l'offre retenue en soumission, ou de la nouvelle offre si le lot a été reconsulté.\nPour des fournitures, pars des articles internes de Derey.\n\n1. Recopie les lignes de l'offre sans en changer les prix.\n2. Compare chaque quantité avec le métré et signale les écarts.\n3. Signale toute clause contraire aux conditions Derey : acompte, délai de paiement, retenue de garantie, transport ou pose non compris.\n4. Signale une offre dont la validité est dépassée.\n5. Tu ne choisis ni le fournisseur ni les prix, et tu n'envoies jamais un bon : la personne relit et envoie." },
];

export const TAUX = [
  { type: "Ouvrier qualifié", taux: 52 }, { type: "Chef d'équipe", taux: 61 }, { type: "Manœuvre", taux: 44 }, { type: "Conducteur d'engin", taux: 58 },
];

/* ───────────── Pilotage ───────────── */

/** Date fictive « aujourd'hui » pour l'espace Pilotage (après la signature de Rue Longue). */
export const PILOTAGE_TODAY = new Date("2027-03-17");
export const IMPORT_COMPTA = "2027-03-01";

/** Montant estimé (HTVA) des devis en cours, par dossier. */
export const MONTANTS_DOSSIERS: Record<string, number> = { "rue-haute": 540000, "clos-fleuri": 720000, "rue-neuve": 410000, "rue-du-parc": 865000, "rue-basse": 630000, "place-verte": 980000, "rue-longue": 390000, "rue-des-ecoles": 560000 };

export interface LotChantier { nom: string; prevu: number; vente: number; realise: number; demarrage: string; cloture?: boolean }
export interface Chantier { id: string; nom: string; architecte: string; gestionnaire: string; demarrage: string; figeLe: string; dossierId?: string; lots: LotChantier[] }
export type TypeCommande = "Sous-traitance" | "Fourniture";
export type StatutCommande = "Brouillon" | "Envoyée" | "Confirmée";
export interface LigneCommande { ref: string; designation: string; unite: string; qte: number; pu: number; metreQte?: number }
export interface Commande {
  id: string; chantierId: string; num: string; date: string; type: TypeCommande; fournisseur: string; lot: string; lignes: LigneCommande[];
  delai: string; demarrage: string; paiement: string; contact: string; adresse: string; statut: StatutCommande; alertes: string[]; fichier: string; chemin: string;
}
export interface DevisHist { id: string; nom: string; architecte: string; resp: string; date: string; montant: number; issue: "gagne" | "perdu" }

const L = (nom: string, prevu: number, vente: number, realise: number, demarrage: string, cloture = false): LotChantier => ({ nom, prevu, vente, realise, demarrage, cloture });
const GO = "Gros œuvre", TO = "Toiture", ME = "Menuiseries extérieures", TE = "Techniques", PA = "Parachèvements";

export const CHANTIERS: Chantier[] = [
  { id: "avenue-des-tilleuls", nom: "Avenue des Tilleuls", architecte: "Atelier Lignes", gestionnaire: "BV", demarrage: "2026-05-04", figeLe: "2026-04-10", lots: [
    L(GO, 260000, 296000, 248000, "2026-05-04", true), L(TO, 70000, 79500, 0, "2027-04-26"), L(ME, 120000, 136000, 80000, "2026-10-05"), L(TE, 150000, 170500, 30000, "2026-11-16"), L(PA, 121600, 138000, 0, "2027-05-03")] },
  { id: "chemin-du-moulin", nom: "Chemin du Moulin", architecte: "Bureau Ardoise", gestionnaire: "VD", demarrage: "2026-10-12", figeLe: "2026-09-02", lots: [
    L(GO, 160000, 178000, 120000, "2026-10-12"), L(TO, 45000, 50000, 20000, "2027-02-15"), L(ME, 75000, 83000, 0, "2027-03-22"), L(TE, 82000, 91000, 0, "2027-05-17"), L(PA, 70000, 78000, 0, "2027-07-05")] },
  { id: "rue-de-la-station", nom: "Rue de la Station", architecte: "Studio Charpente", gestionnaire: "PS", demarrage: "2026-12-07", figeLe: "2026-11-18", lots: [
    L(GO, 200000, 228000, 190000, "2026-12-07", true), L(TO, 55000, 63000, 41000, "2027-02-01"), L(ME, 95000, 109000, 30000, "2027-02-22"), L(TE, 130000, 150000, 52000, "2027-03-01"), L(PA, 85500, 100000, 0, "2027-06-07")] },
  { id: "clos-des-erables", nom: "Clos des Érables", architecte: "Atelier Nord", gestionnaire: "BV", demarrage: "2027-01-11", figeLe: "2026-12-15", lots: [
    L(GO, 380000, 440000, 210000, "2027-01-11"), L(TO, 95000, 110000, 15000, "2027-03-08"), L(ME, 210000, 245000, 40000, "2027-03-29"), L(TE, 170000, 198000, 12000, "2027-04-19"), L(PA, 134000, 157000, 0, "2027-06-14")] },
  { id: "rue-longue", nom: "Rue Longue", architecte: "Studio Charpente", gestionnaire: "VD", demarrage: "2027-03-29", figeLe: "2027-03-05", dossierId: "rue-longue", lots: [
    L(GO, 120000, 135000, 0, "2027-03-29"), L(TO, 32000, 36000, 0, "2027-04-14"), L(ME, 60000, 67000, 0, "2027-05-03"), L(TE, 75000, 84000, 0, "2027-05-24"), L(PA, 60100, 68000, 0, "2027-07-12")] },
];

/* ───────────── Commandes ───────────── */

/** Conditions générales d'achat de Derey (fictives). */
export const CONDITIONS_DEREY = { paiement: "30 jours fin de mois", acompte: 0, retenue: 5, validiteOffre: 90 };
export const CONDITIONS_TEXTE = `Paiement à ${CONDITIONS_DEREY.paiement}, sans acompte. Retenue de garantie de ${CONDITIONS_DEREY.retenue} % jusqu'à la réception provisoire.`;

/** Lots confiés à un sous-traitant sur les chantiers ; le gros œuvre est réalisé par Derey (commandes de fournitures). */
export const LOT_SOUS_TRAITE: Record<string, boolean> = { [GO]: false, [TO]: true, [ME]: true, [TE]: true, [PA]: true };

export const ADRESSES: Record<string, string> = {
  "avenue-des-tilleuls": "Avenue des Tilleuls 24, 1300 Wavre", "chemin-du-moulin": "Chemin du Moulin 7, 1340 Ottignies",
  "rue-de-la-station": "Rue de la Station 112, 1400 Nivelles", "clos-des-erables": "Clos des Érables 3, 7000 Mons", "rue-longue": "Rue Longue 58, 1420 Braine-l'Alleud",
};

/** Fournisseurs de matériaux (en plus du carnet de sous-traitants). */
export const FOURNISSEURS = [
  { nom: "Béton Hainaut", email: "commandes@betonhainaut.exemple.be" },
  { nom: "Négoce Lambotte Matériaux", email: "ventes@lambotte.exemple.be" },
  { nom: "Briqueterie de Ploegsteert", email: "commercial@briqueterie.exemple.be" },
  { nom: "Gyproc Center Wavre", email: "wavre@gyproccenter.exemple.be" },
];

export interface Article { ref: string; designation: string; unite: string; pu: number }
export const ARTICLES: Article[] = [
  { ref: "ART-0101", designation: "Blocs béton 14 cm (39 × 19 × 14)", unite: "pc", pu: 1.42 },
  { ref: "ART-0102", designation: "Blocs béton 19 cm (39 × 19 × 19)", unite: "pc", pu: 1.78 },
  { ref: "ART-0103", designation: "Blocs béton cellulaire 15 cm", unite: "m²", pu: 21.5 },
  { ref: "ART-0110", designation: "Mortier de maçonnerie (sac 25 kg)", unite: "sac", pu: 5.9 },
  { ref: "ART-0111", designation: "Ciment Portland CEM II (sac 25 kg)", unite: "sac", pu: 7.4 },
  { ref: "ART-0112", designation: "Sable de rivière lavé 0/2", unite: "t", pu: 31 },
  { ref: "ART-0113", designation: "Gravier 4/14", unite: "t", pu: 34 },
  { ref: "ART-0120", designation: "Béton prêt à l'emploi C25/30", unite: "m³", pu: 118 },
  { ref: "ART-0121", designation: "Béton prêt à l'emploi C30/37", unite: "m³", pu: 129 },
  { ref: "ART-0130", designation: "Treillis soudé 150 × 150 × 8 mm", unite: "pc", pu: 38.5 },
  { ref: "ART-0131", designation: "Acier à béton BE500 Ø 12", unite: "kg", pu: 1.15 },
  { ref: "ART-0140", designation: "Briques de parement rouge-brun", unite: "1000 pc", pu: 640 },
  { ref: "ART-0141", designation: "Briques de parement gris nuancé", unite: "1000 pc", pu: 695 },
  { ref: "ART-0150", designation: "Plaques de plâtre 12,5 mm (120 × 260)", unite: "pc", pu: 9.8 },
  { ref: "ART-0151", designation: "Plaques de plâtre hydrofuges 12,5 mm", unite: "pc", pu: 14.2 },
  { ref: "ART-0152", designation: "Rails et montants métalliques 48 mm", unite: "m", pu: 2.35 },
  { ref: "ART-0160", designation: "Membrane d'étanchéité DPC 30 cm", unite: "rl", pu: 26 },
  { ref: "ART-0161", designation: "Isolant PIR 120 mm", unite: "m²", pu: 19.6 },
  { ref: "ART-0170", designation: "Coffrage bois (panneaux 3 plis)", unite: "m²", pu: 17.5 },
  { ref: "ART-0180", designation: "Linteaux béton précontraint 150 cm", unite: "pc", pu: 24.8 },
];

/** Modèles de lignes d'offre par lot. La dernière ligne (forfait) absorbe l'arrondi. */
const T = (ref: string, designation: string, unite: string, qte: number, pu: number, metreQte?: number): LigneCommande => (metreQte == null ? { ref, designation, unite, qte, pu } : { ref, designation, unite, qte, pu, metreQte });
const MODELES: Record<string, LigneCommande[]> = {
  [GO]: [T("GO-01", "Terrassement en déblai", "m³", 640, 14), T("GO-02", "Évacuation des terres", "m³", 520, 22), T("GO-03", "Remblai drainant", "m³", 85, 38), T("GO-04", "Égouttage PVC Ø 110", "m", 120, 31), T("GO-99", "Installation et repli de chantier", "ff", 1, 0)],
  [TO]: [T("TO-01", "Échafaudage de façade", "m²", 420, 9.5), T("TO-02", "Charpente fermettes sapin traité", "m²", 185, 42), T("TO-03", "Fenêtres de toit 78 × 118", "pc", 14, 690, 16), T("TO-04", "Sous-toiture HPV", "m²", 185, 6.8), T("TO-05", "Isolation PIR 160 mm", "m²", 185, 24.5), T("TO-06", "Tuiles terre cuite rouge", "m²", 185, 38), T("TO-07", "Gouttières zinc", "m", 48, 46), T("TO-99", "Installation et repli de chantier", "ff", 1, 0)],
  [ME]: [T("ME-01", "Châssis alu fixe 120 × 150", "pc", 12, 640), T("ME-02", "Châssis alu oscillo-battant 100 × 140", "pc", 18, 820), T("ME-03", "Porte d'entrée alu", "pc", 2, 2850), T("ME-04", "Porte-fenêtre coulissante 240 × 220", "pc", 4, 3400), T("ME-05", "Appuis de fenêtre alu", "m", 46, 92), T("ME-99", "Pose et calfeutrement", "ff", 1, 0)],
  [TE]: [T("TE-01", "Tableau électrique et raccordement", "pc", 2, 1850), T("TE-02", "Points lumineux", "pc", 96, 78), T("TE-03", "Prises de courant", "pc", 140, 62), T("TE-04", "Pompe à chaleur air-eau 8 kW", "pc", 2, 9400), T("TE-05", "Chauffage sol (circuits)", "m²", 310, 46), T("TE-06", "Ventilation double flux", "pc", 2, 5200), T("TE-99", "Mise en service et dossier AREI", "ff", 1, 0)],
  [PA]: [T("PA-01", "Plafonnage des murs", "m²", 980, 18.5), T("PA-02", "Plafonnage des plafonds", "m²", 420, 21), T("PA-03", "Chape flottante 7 cm", "m²", 360, 26), T("PA-04", "Carrelage sol 60 × 60", "m²", 210, 48, 225), T("PA-05", "Faïence murale salle de bain", "m²", 85, 52), T("PA-06", "Peinture murs et plafonds", "m²", 1400, 9.5), T("PA-99", "Protection et nettoyage", "ff", 1, 0)],
};
const MODELE_FOURNITURE = ["ART-0101", "ART-0110", "ART-0120", "ART-0130", "ART-0131"].map((r) => { const a = ARTICLES.find((x) => x.ref === r)!; return T(a.ref, a.designation, a.unite, 1, a.pu); });
const QTE_FOURNITURE = [3200, 220, 95, 60, 2400];

/** Met un modèle à l'échelle pour totaliser exactement `total` HTVA. */
export function lignesPour(lot: string, total: number, fourniture = false): LigneCommande[] {
  const base = fourniture ? [...MODELE_FOURNITURE.map((l, i) => ({ ...l, qte: QTE_FOURNITURE[i] ?? 1 })), T("ART-0900", "Transport et livraison sur chantier", "ff", 1, 0)] : (MODELES[lot] ?? MODELES[GO]!);
  const sub = base.reduce((a, l) => a + l.qte * l.pu, 0);
  const k = sub ? (total * 0.96) / sub : 0;
  const ls = base.map((l) => ({ ...l, pu: Math.round(l.pu * k * 100) / 100 }));
  const rest = Math.round((total - ls.slice(0, -1).reduce((a, l) => a + l.qte * l.pu, 0)) * 100) / 100;
  ls[ls.length - 1]!.pu = rest;
  return ls;
}

export const fichierCommande = (chantier: string, lot: string, fournisseur: string) => `BC_${[chantier, lot, fournisseur].map((x) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "")).join("_")}.xlsx`;
export const cheminCommandes = (chantier: string) => `Chantiers/${chantier}/05 Commandes/`;

export interface OffreRetenue { fournisseur: string; date: string; lignes: LigneCommande[]; acompte: number; transportNonCompris: boolean }
const OFFRES_EXPLICITES: Record<string, Omit<OffreRetenue, "lignes"> & { total: number }> = {
  "avenue-des-tilleuls|Toiture": { fournisseur: "Toitures Hainaut", date: "2026-12-05", total: 68400, acompte: 30, transportNonCompris: false },
  "avenue-des-tilleuls|Parachèvements": { fournisseur: "Plafonnage Mertens", date: "2027-02-24", total: 117300, acompte: 0, transportNonCompris: true },
};

/** Offre retenue en soumission pour un lot sous-traité (validité : 90 jours). */
export function offreRetenue(ch: Chantier, lot: string): OffreRetenue | null {
  if (!LOT_SOUS_TRAITE[lot]) return null;
  const e = OFFRES_EXPLICITES[`${ch.id}|${lot}`];
  if (e) return { fournisseur: e.fournisseur, date: e.date, acompte: e.acompte, transportNonCompris: e.transportNonCompris, lignes: lignesPour(lot, e.total) };
  const prevu = ch.lots.find((l) => l.nom === lot)?.prevu ?? 0;
  const st = SOUS_TRAITANTS.find((s) => s.lot === lot);
  const d = new Date(ch.figeLe); d.setUTCDate(d.getUTCDate() - 15);
  return { fournisseur: st?.nom ?? "Sous-traitant", date: d.toISOString().slice(0, 10), acompte: 0, transportNonCompris: false, lignes: lignesPour(lot, Math.round(prevu * 0.97)) };
}

let cn = 0;
const perYear: Record<string, number> = {};
const C = (chantierId: string, date: string, fournisseur: string, lot: string, montant: number, statut: StatutCommande = "Confirmée"): Commande => {
  cn++; const y = date.slice(0, 4); perYear[y] = (perYear[y] ?? 0) + 1;
  const type: TypeCommande = FOURNISSEURS.some((f) => f.nom === fournisseur) ? "Fourniture" : "Sous-traitance";
  const ch = CHANTIERS.find((c) => c.id === chantierId);
  const nom = ch?.nom ?? chantierId;
  return { id: "c" + cn, chantierId, num: `CMD-${y}-${String(perYear[y]).padStart(3, "0")}`, date, type, fournisseur, lot, lignes: lignesPour(lot, montant, type === "Fourniture"),
    delai: "Selon planning du chantier", demarrage: ch?.lots.find((l) => l.nom === lot)?.demarrage ?? date, paiement: CONDITIONS_DEREY.paiement, contact: USERS.find((u) => u.id === ch?.gestionnaire)?.nom ?? "", adresse: ADRESSES[chantierId] ?? "",
    statut, alertes: [], fichier: fichierCommande(nom, lot, fournisseur), chemin: cheminCommandes(nom) };
};

export const COMMANDES: Commande[] = [
  C("avenue-des-tilleuls", "2026-04-20", "Terrassements Collard", GO, 42000), C("avenue-des-tilleuls", "2026-04-24", "Béton Hainaut", GO, 210000),
  C("avenue-des-tilleuls", "2026-08-03", "Alu Concept", ME, 118000),
  C("avenue-des-tilleuls", "2026-10-12", "Électricité Lemaire", TE, 52000), C("avenue-des-tilleuls", "2026-10-19", "Chauffage Wauters", TE, 38000, "Envoyée"),
  C("chemin-du-moulin", "2026-09-21", "Terrassements Collard", GO, 30000), C("chemin-du-moulin", "2026-09-28", "Béton Hainaut", GO, 125000),
  C("chemin-du-moulin", "2027-01-11", "Toitures Hainaut", TO, 44000), C("chemin-du-moulin", "2027-02-08", "Châssis Delvaux", ME, 72000, "Envoyée"),
  C("rue-de-la-station", "2026-11-25", "Terrassements Collard", GO, 38000), C("rue-de-la-station", "2026-11-30", "Béton Hainaut", GO, 160000),
  C("rue-de-la-station", "2027-01-04", "Toitures Hainaut", TO, 54000), C("rue-de-la-station", "2027-01-18", "Alu Concept", ME, 93000),
  C("rue-de-la-station", "2027-02-08", "Électricité Lemaire", TE, 64560), C("rue-de-la-station", "2027-02-15", "Chauffage Wauters", TE, 73500),
  C("clos-des-erables", "2026-12-21", "Terrassements Collard", GO, 58000), C("clos-des-erables", "2027-01-25", "Toitures Hainaut", TO, 95000),
  C("clos-des-erables", "2027-02-01", "Alu Concept", ME, 198000), C("clos-des-erables", "2027-02-22", "Châssis Delvaux", ME, 38000, "Envoyée"),
  C("clos-des-erables", "2027-02-10", "Électricité Lemaire", TE, 78000), C("clos-des-erables", "2027-02-17", "Chauffage Wauters", TE, 90000),
  C("clos-des-erables", "2027-03-01", "Plafonnage Mertens", PA, 86000), C("clos-des-erables", "2027-03-08", "Carrelages du Brabant", PA, 68000, "Envoyée"),
  C("chemin-du-moulin", "2027-03-12", "Électricité Lemaire", TE, 79400, "Brouillon"),
  C("rue-longue", "2027-03-15", "Béton Hainaut", GO, 46800, "Brouillon"),
  C("rue-de-la-station", "2027-03-16", "Plafonnage Mertens", PA, 82000, "Brouillon"),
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
  ...CHANTIERS.map((c): DevisHist => ({ id: "w-" + c.id, nom: c.nom, architecte: c.architecte, resp: c.gestionnaire, date: c.figeLe, montant: c.lots.reduce((a, l) => a + l.vente, 0), issue: "gagne" })),
];
export const ARCHIS_LIST = ARCHIS;
