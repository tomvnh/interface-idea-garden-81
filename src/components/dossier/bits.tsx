import { Avatar } from "@/components/AppShell";
import type { Conf } from "@/data/mock";
export const AppShellAvatar = ({ i }: { i: string }) => <Avatar initials={i} size="sm" />;
export const CONF_LABEL: Record<Conf, string> = { vert: "Fiable", orange: "À vérifier", rouge: "Sans référence", gris: "Non chiffré" };
export const CONF_CELL: Record<Conf, string> = { vert: "bg-ok/10", orange: "bg-warn/15", rouge: "bg-bad/10", gris: "bg-none/10" };
export const CONF_DOT: Record<Conf, string> = { vert: "bg-ok", orange: "bg-warn", rouge: "bg-bad", gris: "bg-none" };
export const CONF_BORDER: Record<string, string> = { blue: "border-l-primary", vert: "border-l-ok", orange: "border-l-warn", rouge: "border-l-bad", gris: "border-l-none" };
export function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }

/** Probabilité de 1 à 3 points ; cliquable quand onChange est fourni. */
export function Proba({ value, onChange }: { value: number; onChange?: (v: 1 | 2 | 3) => void }) {
  return <span className="inline-flex items-center gap-0.5" title={`Probabilité ${value} sur 3`} aria-label={onChange ? undefined : `Probabilité ${value} sur 3`}>{([1, 2, 3] as const).map((n) => onChange
    ? <button key={n} type="button" aria-label={`Probabilité ${n}`} aria-pressed={value === n} onClick={() => onChange(n)} className="p-0.5"><span className={`block h-2.5 w-2.5 rounded-full ${n <= value ? "bg-primary" : "bg-border"}`} /></button>
    : <span key={n} className={`h-1.5 w-1.5 rounded-full ${n <= value ? "bg-primary" : "bg-border"}`} />)}</span>;
}
