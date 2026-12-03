import { describe, expect, it } from "vitest";
import { CHANTIERS, COMMANDES, DEVIS_HIST, offreRetenue, type Commande } from "@/data/mock";
import { chantierCalc, couleurMarge, lotCalc, offreExpiree, pointsAVerifier, tauxReussite, tvaCommande } from "@/lib/pilotage";

const cmd = (montant: number, statut: Commande["statut"] = "Confirmée"): Commande => ({ id: "x", chantierId: "c", num: "n", date: "2027-01-01", type: "Sous-traitance", fournisseur: "f", lot: "Toiture",
  lignes: [{ ref: "r", designation: "d", unite: "ff", qte: 1, pu: montant }], delai: "", demarrage: "", paiement: "", contact: "", adresse: "", statut, alertes: [], fichier: "", chemin: "" });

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

  it("un brouillon ne compte pas dans l'engagé", () => {
    const l = { nom: "Toiture", prevu: 100, vente: 120, realise: 0, demarrage: "2027-06-01" };
    expect(lotCalc("c", l, [cmd(30), cmd(50, "Brouillon"), cmd(10, "Envoyée")]).engage).toBe(40);
  });
  it("une offre est valable 90 jours", () => {
    expect(offreExpiree("2026-12-05", new Date("2027-03-17"))).toBe(true);
    expect(offreExpiree("2027-01-12", new Date("2027-03-17"))).toBe(false);
  });
  it("TVA : autoliquidation en sous-traitance, 21 % sur les fournitures", () => {
    expect(tvaCommande("Sous-traitance", 1000).tva).toBe(0);
    expect(tvaCommande("Fourniture", 1000).ttc).toBe(1210);
  });
  it("Avenue des Tilleuls : deux lots sans commande, dont un avec une offre hors validité", () => {
    const ch = CHANTIERS.find((c) => c.id === "avenue-des-tilleuls")!;
    const sans = ch.lots.filter((l) => !COMMANDES.some((c) => c.chantierId === ch.id && c.lot === l.nom));
    expect(sans.length).toBeGreaterThanOrEqual(2);
    expect(sans.some((l) => { const o = offreRetenue(ch, l.nom); return o != null && offreExpiree(o.date); })).toBe(true);
  });
  it("l'agent signale un acompte contraire aux conditions Derey et un écart de quantité", () => {
    const ch = CHANTIERS.find((c) => c.id === "avenue-des-tilleuls")!;
    const o = offreRetenue(ch, "Toiture")!;
    const pts = pointsAVerifier({ offre: o, reconsultee: false, lignes: o.lignes, paiement: "30 jours fin de mois" });
    expect(pts).toContain("L'offre prévoit un acompte de 30 % à la commande, alors que les conditions Derey n'en prévoient pas");
    expect(pts).toContain("Ligne 3 : quantité de l'offre (14) différente du métré (16)");
  });
});
