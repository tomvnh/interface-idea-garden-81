import { DEMO_TODAY } from "@/data/mock";
const eur = new Intl.NumberFormat("fr-BE", { style: "currency", currency: "EUR", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const num = new Intl.NumberFormat("fr-BE", { maximumFractionDigits: 2 });
export const fmtEur = (n: number | null | undefined) => (n == null ? "" : eur.format(n));
export const fmtNum = (n: number | null | undefined) => (n == null ? "" : num.format(n));
export const fmtDate = (iso: string) => { const [y, m, d] = iso.split("-"); return `${d}/${m}/${y}`; };
export const daysUntil = (iso: string) => Math.round((new Date(iso).getTime() - DEMO_TODAY.getTime()) / 86400000);
export const monthsOld = (iso: string) => (DEMO_TODAY.getTime() - new Date(iso).getTime()) / (86400000 * 30.4);
export const nowStr = () => { const d = new Date(); return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };
