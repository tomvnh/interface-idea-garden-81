import { describe, expect, it } from "vitest";
import { CHANTIERS, ETATS_AVANCEMENT, type LigneAvancement } from "@/data/mock";
import { caFactureParMois, cumulFacture, resteAFacturer, supplementPossible, totalEtat } from "@/lib/avancements";

const ligne = (qtePrevue: number, qteAvant: number, qteMois: number): Pick<LigneAvancement, "qtePrevue" | "qteAvant" | "qteMois"> => ({ qtePrevue, qteAvant, qteMois });

describe("états d'avancement", () => {
  it("le total du mois utilise les quantités du mois aux prix de vente Derey", () => {
    const janvier = ETATS_AVANCEMENT.find((e) => e.mois === "2027-01")!;
    expect(totalEtat(janvier)).toBe(Math.round(janvier.lignes.reduce((a, l) => a + l.qteMois * l.puVente, 0) * 100) / 100);
    expect(totalEtat(janvier)).toBeGreaterThan(0);
  });
  it("une quantité cumulée au-delà du prévu signale un supplément possible", () => {
    expect(supplementPossible(ligne(100, 95, 10))).toBe(true);
    expect(supplementPossible(ligne(100, 95, 5))).toBe(false);
    const fevrier = ETATS_AVANCEMENT.find((e) => e.mois === "2027-02")!;
    expect(fevrier.lignes.some(supplementPossible)).toBe(true);
  });
  it("le reste à facturer retranche le cumul envoyé du prix de vente du chantier", () => {
    const ch = CHANTIERS.find((c) => c.id === "clos-des-erables")!;
    const vente = ch.lots.reduce((a, l) => a + l.vente, 0);
    expect(resteAFacturer(ch, ETATS_AVANCEMENT, "2027-02")).toBe(Math.round((vente - cumulFacture(ETATS_AVANCEMENT, ch.id)) * 100) / 100);
  });
  it("le reporting mensuel contient janvier et février 2027", () => {
    expect(caFactureParMois(ETATS_AVANCEMENT).map((m) => m.mois)).toEqual(["2027-01", "2027-02"]);
  });
});
