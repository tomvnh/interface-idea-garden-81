import { describe, expect, it } from "vitest";
import { CHANTIERS, COMMANDES, DEVIS_HIST, OFFRES_RETENUES, type Commande } from "@/data/mock";
import { lotsACommander, offreExpiree } from "@/lib/commandes";
import { chantierCalc, couleurMarge, lotCalc, tauxReussite } from "@/lib/pilotage";

const cmd = (montant: number, statut: Commande["statut"] = "Confirmée"): Commande => ({ id: "x", chantierId: "c", num: "n", date: "2027-01-01", fournisseur: "f", lot: "Toiture", montant, statut, type: "Sous-traitance",
  lignes: [{ ref: "r", designation: "d", unite: "fft", qte: 1, pu: montant, total: montant }], delai: "", demarrageLe: "2027-06-01", paiement: "", contact: "", adresse: "", alertes: [], fichier: "", chemin: "" });

describe("règles du pilotage", () => {
  it("engagé = somme des commandes du lot", () => {
    expect(lotCalc("c", { nom: "Toiture", prevu: 100, vente: 120, realise: 0, demarrage: "2027-06-01" }, [cmd(30), cmd(20)]).engage).toBe(50);
  });
  it("reste à engager = max(prévu − engagé, 0) si non clôturé", () => {
    const l = { nom: "Toiture", prevu: 100, vente: 120, realise: 0, demarrage: "2027-06-01" };
    expect(lotCalc("c", l, [cmd(30)]).reste).toBe(70);
    expect(lotCalc("c", l, [cmd(130)]).reste).toBe(0);
  });
  it("reste à engager = 0 si le lot est clôturé", () => {
    const r = lotCalc("c", { nom: "Toiture", prevu: 100, vente: 120, realise: 0, demarrage: "2027-06-01", cloture: true }, [cmd(80)]);
    expect(r.reste).toBe(0); expect(r.projete).toBe(80);
  });
  it("couleurs : vert ≥ prévue, orange jusqu'à 2 points perdus, rouge au-delà", () => {
    expect(couleurMarge(12, 12)).toBe("vert");
    expect(couleurMarge(12, 10)).toBe("orange");
    expect(couleurMarge(12, 9.9)).toBe("rouge");
  });
  it("les données fictives donnent 2 verts, 1 orange, 1 rouge à −4 points", () => {
    const c = Object.fromEntries(CHANTIERS.map((ch) => [ch.id, chantierCalc(ch, COMMANDES)]));
    expect(c["avenue-des-tilleuls"]!.couleur).toBe("vert");
    expect(c["chemin-du-moulin"]!.couleur).toBe("vert");
    expect(c["rue-de-la-station"]!.couleur).toBe("orange");
    expect(c["rue-de-la-station"]!.alertes).toContain("Techniques : commandes 6,2 % au-dessus du budget");
    expect(c["clos-des-erables"]!.couleur).toBe("rouge");
    expect(Math.round(c["clos-des-erables"]!.deltaPts)).toBe(-4);
    expect(c["rue-longue"]!.alertes).toContain("Toiture : rien commandé, démarrage prévu le 14/04/2027");
  });
  it("taux de réussite global autour de 30 %", () => {
    expect(Math.round(tauxReussite(DEVIS_HIST).nb)).toBe(30);
  });
});

describe("règles des commandes", () => {
  const lot = { nom: "Toiture", prevu: 100, vente: 120, realise: 0, demarrage: "2027-06-01" };
  it("un brouillon ne compte pas dans l'engagé, une commande envoyée oui", () => {
    expect(lotCalc("c", lot, [cmd(30, "Brouillon")]).engage).toBe(0);
    expect(lotCalc("c", lot, [cmd(30, "Envoyée"), cmd(20, "Brouillon")]).engage).toBe(30);
  });
  it("le montant d'une commande est le total de ses lignes", () => {
    for (const c of COMMANDES) expect(Math.round(c.lignes.reduce((a, l) => a + l.total, 0) * 100) / 100).toBe(c.montant);
  });
  it("une offre est valable 90 jours", () => {
    expect(offreExpiree({ date: "2027-01-01", validiteJours: 90 }, new Date("2027-03-31"))).toBe(false);
    expect(offreExpiree({ date: "2027-01-01", validiteJours: 90 }, new Date("2027-04-02"))).toBe(true);
    expect(OFFRES_RETENUES.some((o) => o.chantierId === "avenue-des-tilleuls" && offreExpiree(o))).toBe(true);
  });
  it("Avenue des Tilleuls garde au moins deux lots à commander ; le gros œuvre n'a pas d'offre", () => {
    expect(lotsACommander(CHANTIERS[0]!, COMMANDES).length).toBeGreaterThanOrEqual(2);
    expect(OFFRES_RETENUES.some((o) => o.lot === "Gros œuvre")).toBe(false);
  });
});
