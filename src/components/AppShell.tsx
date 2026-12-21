import { Link } from "@tanstack/react-router";
import { BarChart3, BookOpen, Bot, Building2, FolderKanban, HardHat, Users } from "lucide-react";
import type { ReactNode } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { USERS, VUES, type Vue } from "@/data/mock";
import { useStore } from "@/lib/store";

const VUE_LABEL: Record<Vue, string> = { BV: "Benoît · direction", MM: "Maxime · gestionnaire" };

const NAV = [
  { to: "/dossiers", label: "Dossiers", icon: FolderKanban, version: "V1" },
  { to: "/chantiers", label: "Chantiers", icon: Building2, version: "V3" },
  { to: "/bible", label: "Bible de prix", icon: BookOpen, version: "V2" },
  { to: "/sous-traitants", label: "Sous-traitants", icon: Users, version: "V1" },
  { to: "/agents", label: "Agents et règles", icon: Bot, version: "V1" },
  { to: "/pilotage", label: "Pilotage", icon: BarChart3, version: "V3" },
] as const;

export function VersionTag({ version }: { version: "V1" | "V2" | "V3" }) {
  const show = useStore((s) => s.showVersions);
  if (!show) return null;
  return <span className="ml-auto rounded border bg-background px-1 py-px font-mono text-[9px] font-medium leading-3 text-muted-foreground">{version === "V3" ? "V3 · à préciser" : version}</span>;
}

export function AppShell({ children }: { children: ReactNode }) {
  const show = useStore((s) => s.showVersions);
  const setShow = useStore((s) => s.setShowVersions);
  const vue = useStore((s) => s.vue);
  const setVue = useStore((s) => s.setVue);
  const moi = USERS.find((u) => u.id === vue);
  return (
    <div className="min-h-screen bg-surface">
      <aside className="fixed inset-y-0 left-0 z-20 flex w-60 flex-col border-r bg-sidebar">
        <div className="flex items-center gap-2 px-5 py-5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground"><HardHat className="h-4 w-4" /></div>
          <span className="font-semibold tracking-tight">Chiffrage Derey</span>
        </div>
        <nav className="flex-1 space-y-0.5 px-3">
          {NAV.map((n) => (
            <Link key={n.to} to={n.to} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-sidebar-accent hover:text-sidebar-accent-foreground" activeProps={{ className: "bg-sidebar-accent !text-sidebar-accent-foreground font-medium" }}>
              <n.icon className="h-4 w-4 shrink-0" /><span>{n.label}</span><VersionTag version={n.version} />
            </Link>
          ))}
        </nav>
        <div className="space-y-3 border-t px-5 py-4">
          <div className="flex items-center gap-3">
            <Avatar initials={vue} />
            <div className="min-w-0 text-sm leading-tight"><div className="truncate font-medium">{vue === "BV" ? "Benoît V." : moi?.nom}</div><div className="truncate text-xs text-muted-foreground">{moi?.role}</div></div>
          </div>
          <div className="grid gap-1">
            <span id="vue-label" className="text-[11px] font-medium uppercase tracking-wide text-muted-foreground">Voir en tant que</span>
            <Select value={vue} onValueChange={(v) => setVue(v as Vue)}><SelectTrigger aria-labelledby="vue-label" className="h-8 bg-background text-xs"><SelectValue>{VUE_LABEL[vue]}</SelectValue></SelectTrigger><SelectContent>{VUES.map((v) => <SelectItem key={v} value={v}>{VUE_LABEL[v]}</SelectItem>)}</SelectContent></Select>
          </div>
        </div>
      </aside>
      <main className="ml-60 min-w-0">
        <div className="sticky top-0 z-30 flex h-12 items-center justify-end border-b bg-background/95 px-8 backdrop-blur">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Afficher les versions</span><button type="button" role="switch" aria-checked={show} aria-label="Afficher les versions" onClick={() => setShow(!show)} className={`flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${show ? "justify-end bg-primary" : "justify-start bg-input"}`}><span className="h-4 w-4 rounded-full bg-background shadow-sm" /></button>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}

export function Avatar({ initials, size = "md" }: { initials: string; size?: "sm" | "md" }) {
  return <div className={`flex shrink-0 items-center justify-center rounded-full bg-accent font-semibold text-accent-foreground ${size === "sm" ? "h-6 w-6 text-[10px]" : "h-8 w-8 text-xs"}`}>{initials}</div>;
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 border-b bg-background px-8 py-6">
      <div><h1 className="text-2xl font-semibold tracking-tight">{title}</h1>{subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}</div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, text }: { icon: React.ComponentType<{ className?: string }>; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed bg-background px-6 py-12 text-center">
      <Icon className="h-8 w-8 text-none" /><div className="mt-3 font-medium">{title}</div><p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
