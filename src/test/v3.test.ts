import { describe, expect, it } from "vitest";
import { CHANTIERS, COMMANDES, DOSSIERS, MONTANTS_DOSSIERS, type Commande, type OffreRecap, type Placement } from "@/data/mock";
import { commandeAuPlusTard, commandeEnRetard, contratSuivant, montantNotreDevis } from "@/lib/commandes";
import { delaiCalc, parProbabilite, statsOffres, architectesPrincipaux } from "@/lib/pilotage";
import { enCouloirs, lundi, prochaineSemainePromettable } from "@/lib/planning";

describe("chantiers V3", () => {
  it("délai écoulé en jours : 122 j / 322 j", () => {
    expect(delaiCalc({ demarrage: "2027-01-01", fin: "2027-11-19" }, new Date("2027-05-03"))).toMatchObject({ ecoules: 122, total: 322 });
  });
  it("le délai écoulé reste entre 0 et la durée totale", () => {
    expect(delaiCalc({ demarrage: "2027-06-01", fin: "2027-07-01" }, new Date("2027-05-01")).ecoules).toBe(0);
    expect(delaiCalc({ demarrage: "2027-01-01", fin: "2027-01-31" }, new Date("2027-05-01")).pct).toBe(100);
  });
  it("chaque chantier est attribué à un gestionnaire", () => {
    expect(CHANTIERS.every((c) => ["MG", "MM", "AM", "ME", "SD"].includes(c.gestionnaire))).toBe(true);
  });
});

describe("commandes et contrats", () => {
  it("date de commande au plus tard : 6 semaines avant l'exécution pour un sous-traitant, 2 pour des fournitures", () => {
    expect(commandeAuPlusTard({ demarrageLe: "2027-05-03", type: "Sous-traitance" })).toBe("2027-03-22");
    expect(commandeAuPlusTard({ demarrageLe: "2027-05-03", type: "Fourniture" })).toBe("2027-04-19");
  });
  it("seul un brouillon peut être en retard de commande", () => {
    const today = new Date("2027-03-17");
    expect(commandeEnRetard({ demarrageLe: "2027-04-01", type: "Sous-traitance", statut: "Brouillon" }, today)).toBe(true);
    expect(commandeEnRetard({ demarrageLe: "2027-04-01", type: "Sous-traitance", statut: "Envoyée" }, today)).toBe(false);
  });
  it("montant dans notre devis : budget du lot, réparti quand le lot a plusieurs commandes", () => {
    const ch = { lots: [{ nom: "Techniques", prevu: 150000, vente: 170000, realise: 0, demarrage: "2027-01-01" }] };
    const c = (id: string, montant: number) => ({ id, chantierId: "x", lot: "Techniques", montant }) as Commande;
    expect(montantNotreDevis(c("a", 60000), ch, [c("a", 60000)])).toBe(150000);
    expect(montantNotreDevis(c("a", 60000), ch, [c("a", 60000), c("b", 40000)])).toBe(90000);
  });
  it("le contrat avance de Demandé à Signé", () => {
    expect(contratSuivant("Demandé")).toBe("Préparé par l'agent, en relecture par Camille");
    expect(contratSuivant("Envoyé à la signature")).toBe("Signé");
    expect(contratSuivant("Signé")).toBeNull();
  });
  it("les commandes fictives restent rattachées à un chantier", () => {
    expect(COMMANDES.every((c) => CHANTIERS.some((ch) => ch.id === c.chantierId))).toBe(true);
  });
});

describe("planning des deviseurs", () => {
  const p = (deviseur: string, debut: string, semaines: number): Placement => ({ id: deviseur + debut, dossierId: "d", deviseur, debut, semaines });
  it("le lundi de la semaine", () => {
    expect(lundi(new Date("2027-02-13"))).toBe("2027-02-08");
    expect(lundi(new Date("2027-02-08"))).toBe("2027-02-08");
  });
  it("prochaine date promettable : la semaine qui suit la dernière offre placée", () => {
    const pl = [p("VD", "2027-02-08", 2), p("VD", "2027-02-22", 1), p("BV", "2027-03-15", 1)];
    expect(prochaineSemainePromettable(pl, "VD", "2027-02-08")).toBe("2027-03-01");
    expect(prochaineSemainePromettable(pl, "BV", "2027-02-08")).toBe("2027-03-22");
    expect(prochaineSemainePromettable([], "BV", "2027-02-08")).toBe("2027-02-08");
  });
  it("deux offres de la même semaine sont sur deux lignes", () => {
    expect(enCouloirs([p("VD", "2027-02-08", 2), p("VD", "2027-02-15", 1), p("VD", "2027-02-22", 1)]).map((x) => x.couloir)).toEqual([0, 1, 0]);
  });
});

describe("statistiques des offres", () => {
  const r = (issue: OffreRecap["issue"], montant: number, architecte = "A"): OffreRecap => ({ annee: 2026, deviseur: "BV", architecte, montant, issue });
  it("nombre et montant par issue", () => {
    const s = statsOffres([r("Acceptée", 100), r("Refusée", 200), r("Refusée", 50), r("Non suivie", 10)]);
    expect(s["Acceptée"]).toEqual({ nb: 1, montant: 100 });
    expect(s["Refusée"]).toEqual({ nb: 2, montant: 250 });
    expect(s["Non suivie"]).toEqual({ nb: 1, montant: 10 });
    expect(s.total).toEqual({ nb: 4, montant: 360 });
  });
  it("les architectes sont classés par offres acceptées", () => {
    expect(architectesPrincipaux([r("Refusée", 1, "A"), r("Acceptée", 1, "B"), r("Acceptée", 1, "B"), r("Acceptée", 1, "A")]).map((x) => x.cle)).toEqual(["B", "A"]);
  });
  it("répartition par probabilité 1, 2, 3", () => {
    const rep = parProbabilite(DOSSIERS, MONTANTS_DOSSIERS);
    expect(rep.map((x) => x.proba)).toEqual([1, 2, 3]);
    expect(rep.reduce((a, x) => a + x.nb, 0)).toBe(DOSSIERS.length);
  });
});
