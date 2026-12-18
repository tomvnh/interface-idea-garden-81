import { describe, expect, it } from "vitest";
import { DOSSIERS, EXERCICE_OFFRES, MONTANTS_DOSSIERS } from "@/data/mock";
import { datePromiseUrgente, fmtMillions, prochainNumero, totalOffresEnvoyees } from "@/lib/dossiers";

describe("Dossiers", () => {
  it("donne 26053 comme prochain numéro d'offre", () => {
    expect(prochainNumero(DOSSIERS.map((d) => d.numero), EXERCICE_OFFRES)).toBe("26053");
    expect(prochainNumero([], 2027)).toBe("27001");
  });
  it("additionne seulement les offres envoyées", () => {
    const ds = [{ id: "a", statut: "Offre envoyée" as const }, { id: "b", statut: "Offre à faire" as const }, { id: "c", statut: "Offre envoyée" as const }];
    expect(totalOffresEnvoyees(ds, { a: 3_000_000, b: 900_000, c: 2_200_000 })).toBe(5_200_000);
    expect(fmtMillions(5_200_000)).toBe("5,2 M€");
  });
  it("signale la date promise à moins de 7 jours, sauf offre envoyée", () => {
    const today = new Date("2027-02-13");
    expect(datePromiseUrgente({ remise: "2027-02-19", statut: "Offre à faire" }, today)).toBe(true);
    expect(datePromiseUrgente({ remise: "2027-02-20", statut: "Offre à faire" }, today)).toBe(false);
    expect(datePromiseUrgente({ remise: "2027-02-05", statut: "Offre envoyée" }, today)).toBe(false);
  });
});
