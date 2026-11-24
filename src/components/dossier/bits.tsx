import { Avatar } from "@/components/AppShell";
import type { Conf } from "@/data/mock";
export const AppShellAvatar = ({ i }: { i: string }) => <Avatar initials={i} size="sm" />;
export const CONF_LABEL: Record<Conf, string> = { vert: "Fiable", orange: "À vérifier", rouge: "Sans référence", gris: "Non chiffré" };
export const CONF_CELL: Record<Conf, string> = { vert: "bg-ok/10", orange: "bg-warn/15", rouge: "bg-bad/10", gris: "bg-none/10" };
export const CONF_DOT: Record<Conf, string> = { vert: "bg-ok", orange: "bg-warn", rouge: "bg-bad", gris: "bg-none" };
export const CONF_BORDER: Record<string, string> = { blue: "border-l-primary", vert: "border-l-ok", orange: "border-l-warn", rouge: "border-l-bad", gris: "border-l-none" };
export function sleep(ms: number) { return new Promise((r) => setTimeout(r, ms)); }
