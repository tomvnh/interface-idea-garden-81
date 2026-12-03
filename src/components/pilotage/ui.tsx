import type { ReactNode } from "react";
import type { Couleur } from "@/lib/pilotage";

export const DOT: Record<Couleur, string> = { vert: "bg-ok", orange: "bg-warn", rouge: "bg-bad" };
export const TXT: Record<Couleur, string> = { vert: "text-ok", orange: "text-warn", rouge: "text-bad" };
export const pct = (n: number, d = 1) => `${n.toLocaleString("fr-BE", { minimumFractionDigits: d, maximumFractionDigits: d })} %`;
export const pts = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(n).toLocaleString("fr-BE", { maximumFractionDigits: 1 })} pt`;
export const kEur = (n: number) => `${Math.round(n / 1000).toLocaleString("fr-BE")} k€`;

export function Kpi({ label, value, sub }: { label: string; value: ReactNode; sub?: ReactNode }) {
  return (
    <div className="rounded-lg border bg-card p-4">
      <div className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className="mt-1.5 text-2xl font-semibold tracking-tight tabular-nums">{value}</div>
      {sub && <div className="mt-1 text-xs text-muted-foreground">{sub}</div>}
    </div>
  );
}

export function Bar({ value }: { value: number }) {
  const over = value > 100;
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-12 rounded-full bg-secondary"><div className={`h-1.5 rounded-full ${over ? "bg-bad" : "bg-primary"}`} style={{ width: `${Math.min(value, 100)}%` }} /></div>
      <span className={`w-9 text-right text-xs tabular-nums ${over ? "font-medium text-bad" : "text-muted-foreground"}`}>{Math.round(value)} %</span>
    </div>
  );
}

export function Section({ title, right, children }: { title: string; right?: ReactNode; children: ReactNode }) {
  return (
    <section className="rounded-lg border bg-card">
      <div className="flex items-center justify-between border-b px-4 py-3"><h2 className="text-sm font-semibold">{title}</h2>{right}</div>
      {children}
    </section>
  );
}

export const TH = "px-3 py-2 text-left text-xs font-medium text-muted-foreground";
export const THR = "whitespace-nowrap px-3 py-2 text-right text-xs font-medium text-muted-foreground";
export const TD = "px-3 py-2.5";
export const TDR = "whitespace-nowrap px-3 py-2.5 text-right tabular-nums";

export const CMD_VARIANT: Record<"Brouillon" | "Envoyée" | "Confirmée", "secondary" | "warn" | "ok"> = { Brouillon: "secondary", Envoyée: "warn", Confirmée: "ok" };
