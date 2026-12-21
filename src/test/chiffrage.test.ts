import { describe, expect, it } from "vitest";
import { METRE } from "@/data/mock";
import { arrondi4h, aVerifier, estAncien, heuresRetenues, nomFichierEnvoi, prixDeReference, resumeParPhase } from "@/lib/chiffrage";

describe("Chiffrage (V2)", () => {
  it("arrondit les heures retenues à 4 h", () => {
    expect(arrondi4h(57.2)).toBe(56);
    expect(arrondi4h(58.5)).toBe(60);
    expect(arrondi4h(1)).toBe(4);
    expect(arrondi4h(0)).toBe(0);
    expect(heuresRetenues({ heures: 0.69, qte: 210, heuresRetenues: null })).toBe(144);
    expect(heuresRetenues({ heures: 0.69, qte: 210, heuresRetenues: 150 })).toBe(150);
  });
  it("prend d'abord le prix des chantiers de référence, sinon le prix général", () => {
    const prix = { A: { "1.1": 30 }, B: { "1.1": 28, "1.2": 140 } };
    expect(prixDeReference("1.1", ["A", "B"], prix)).toEqual({ chantier: "A", prix: 30 });
    expect(prixDeReference("1.2", ["A", "B"], prix)).toEqual({ chantier: "B", prix: 140 });
    expect(prixDeReference("1.3", ["A", "B"], prix)).toBeNull();
    expect(prixDeReference("1.1", [], prix)).toBeNull();
  });
  it("résume le bordereau par phase Derey, sans perdre de montant", () => {
    const r = resumeParPhase(METRE);
    expect(r.map((p) => p.code)).toEqual(["TERR", "GO", "BETON", "MENEX", "PLAF", "CARR", "PEINT"]);
    expect(r.reduce((a, p) => a + p.vente, 0)).toBeCloseTo(METRE.reduce((a, l) => a + (l.pu ?? 0) * l.qte, 0), 2);
    const menex = r.find((p) => p.code === "MENEX");
    expect(menex?.sousTraite).toBe(32 * 640);
    expect(r.find((p) => p.code === "TERR")?.margePct).toBeCloseTo(12, 5);
  });
  it("marque « Ancien » un prix de plus de 12 mois", () => {
    expect(estAncien("2026-01-15")).toBe(true);
    expect(estAncien("2026-03-10")).toBe(false);
  });
  it("nomme le fichier envoyé à l'architecte", () => {
    expect(nomFichierEnvoi("Rue du Parc", 3)).toBe("Devis Rue du Parc - Envoi 3.xlsx");
  });
  it("liste les lignes orange et rouges, les écarts et les offres manquantes", () => {
    const r = aVerifier(METRE);
    expect(r.filter((x) => x.type === "À vérifier").map((x) => x.ligne)).toEqual(["1.6", "2.1", "3.4"]);
    expect(r.filter((x) => x.type === "Sans référence").map((x) => x.ligne)).toEqual(["3.2"]);
    expect(r.filter((x) => x.type === "Écart avec le cahier des charges").map((x) => x.ligne)).toEqual(["2.1"]);
    expect(r.filter((x) => x.type === "Offre manquante").map((x) => x.ligne)).toEqual(["2.2"]);
  });
});
