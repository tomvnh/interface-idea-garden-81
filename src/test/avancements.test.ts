import { describe, expect, it } from "vitest";
import { CHANTIERS, ETATS_AVANCEMENT, STATUTS_ETAT, type LigneAvancement } from "@/data/mock";
import { caFactureParMois, cumulFacture, estFacture, etapesFaites, etatsDuChantier, pctFacture, resteAFacturer, supplementPossible, totalEtat } from "@/lib/avancements";

const ligne = (qtePrevue: number, qteAvant: number, qteMois: number): Pick<LigneAvancement, "qtePrevue" | "qteAvant" | "qteMois"> => ({ qtePrevue, qteAvant, qteMois });

describe("états d'avancement", () => {
  it("le total du mois utilise les quantités du mois aux prix de vente Derey", () => {
    const janvier = ETATS_AVANCEMENT.find((e) => e.chantierId === "clos-des-erables" && e.mois === "2027-01")!;
    expect(totalEtat(janvier)).toBe(199400.01);
    expect(totalEtat(janvier)).toBeGreaterThan(0);
  });
  it("une quantité cumulée au-delà du prévu signale un supplément possible", () => {
    expect(supplementPossible(ligne(100, 95, 10))).toBe(true);
    expect(supplementPossible(ligne(100, 95, 5))).toBe(false);
    const fevrier = ETATS_AVANCEMENT.find((e) => e.chantierId === "clos-des-erables" && e.mois === "2027-02")!;
    expect(fevrier.lignes.some(supplementPossible)).toBe(true);
  });
  it("le reste à facturer retranche le cumul envoyé du prix de vente du chantier", () => {
    const ch = CHANTIERS.find((c) => c.id === "clos-des-erables")!;
    const vente = ch.lots.reduce((a, l) => a + l.vente, 0);
    expect(resteAFacturer(ch, ETATS_AVANCEMENT, "2027-02")).toBe(Math.round((vente - cumulFacture(ETATS_AVANCEMENT, ch.id)) * 100) / 100);
  });
  it("le reporting mensuel ne compte que les mois facturés", () => {
    const mois = caFactureParMois(ETATS_AVANCEMENT).map((m) => m.mois);
    expect(mois[0]).toBe("2026-05");
    expect(mois[mois.length - 1]).toBe("2027-02");
    expect(mois).not.toContain("2026-08");
  });
  it("seuls « Facture envoyée » et « Décompte » comptent dans le facturé", () => {
    expect(STATUTS_ETAT.filter(estFacture)).toEqual(["Facture envoyée", "Décompte"]);
  });
  it("le mois en cours n'entre dans le % facturé qu'une fois la facture envoyée", () => {
    const ch = CHANTIERS.find((c) => c.id === "clos-des-erables")!;
    const avant = pctFacture(ch, etatsDuChantier(ch, ETATS_AVANCEMENT, "À facturer"));
    const apres = pctFacture(ch, etatsDuChantier(ch, ETATS_AVANCEMENT, "Facture envoyée"));
    expect(avant).toBeCloseTo((cumulFacture(ETATS_AVANCEMENT, ch.id) / 1150000) * 100, 6);
    expect(apres).toBeGreaterThan(avant);
  });
  it("« Néant ce mois » ne donne aucun montant à facturer", () => {
    const ch = CHANTIERS.find((c) => c.id === "clos-des-erables")!;
    const etats = etatsDuChantier(ch, ETATS_AVANCEMENT, "Néant ce mois");
    expect(totalEtat(etats[etats.length - 1]!)).toBe(0);
  });
  it("la procédure du mois suit l'ordre Derey", () => {
    expect([etapesFaites("Prêt"), etapesFaites("À finaliser"), etapesFaites("Envoyé archi"), etapesFaites("À facturer"), etapesFaites("Facture envoyée")]).toEqual([0, 0, 1, 2, 3]);
  });
});
