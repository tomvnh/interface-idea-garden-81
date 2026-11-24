import { create } from "zustand";
import { DOSSIERS, LOTS, METRE, type Dossier, type Etape, type Line } from "@/data/mock";
import { nowStr } from "@/lib/format";

export interface Change { id: string; summary: string; at: string; prev: Line[]; undone?: boolean }

const clone = (l: Line[]) => l.map((x) => ({ ...x, refs: [...x.refs] }));

interface State {
  dossiers: Dossier[];
  lines: Record<string, Line[]>;
  history: Record<string, Change[]>;
  moveDossier: (id: string, etape: Etape) => void;
  addDossier: (d: Omit<Dossier, "id" | "etape" | "offresAttendues" | "points" | "sansRef">) => string;
  patchDossier: (id: string, p: Partial<Dossier>) => void;
  getLines: (id: string) => Line[];
  updateLine: (id: string, lineId: string, p: Partial<Line>) => void;
  commit: (id: string, summary: string, fn: (l: Line[]) => Line[]) => string[];
  undo: (id: string, changeId: string) => void;
}

export const useStore = create<State>((set, get) => ({
  dossiers: DOSSIERS,
  lines: {},
  history: {},
  moveDossier: (id, etape) => set((s) => ({ dossiers: s.dossiers.map((d) => (d.id === id ? { ...d, etape } : d)) })),
  addDossier: (d) => {
    const id = d.nom.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-") + "-" + Date.now().toString(36);
    set((s) => ({ dossiers: [...s.dossiers, { ...d, id, etape: "Nouveau", offresAttendues: 0, points: 0, sansRef: 0, analysing: true }] }));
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
