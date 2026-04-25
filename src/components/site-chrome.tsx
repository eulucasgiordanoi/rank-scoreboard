import { Link } from "@tanstack/react-router";
import { TEAMS } from "@/lib/teams";

export function NavBar() {
  return (
    <header className="sticky top-0 z-50 backdrop-blur-xl bg-background/70 border-b border-border">
      <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3 group">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center shadow-elegant">
            <span className="font-display text-lg text-primary-foreground">I</span>
          </div>
          <div className="leading-tight">
            <p className="font-display text-base text-foreground">Impacto Empresarial</p>
            <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">Ranking de Equipes</p>
          </div>
        </Link>
        <nav className="hidden md:flex items-center gap-1">
          <NavLink to="/">Início</NavLink>
          <NavLink to="/admin">Admin</NavLink>
          <NavLink to="/ranking">Ranking</NavLink>
          <NavLink to="/relatorio-geral">Relatório</NavLink>
          <NavLink to="/apresentacao">Apresentação</NavLink>
        </nav>
      </div>
    </header>
  );
}

function NavLink({ to, children }: { to: string; children: React.ReactNode }) {
  return (
    <Link
      to={to}
      className="px-4 py-2 text-sm font-medium text-muted-foreground rounded-md hover:text-foreground hover:bg-secondary/60 transition-colors"
      activeProps={{ className: "px-4 py-2 text-sm font-medium text-foreground rounded-md bg-secondary" }}
      activeOptions={{ exact: to === "/" }}
    >
      {children}
    </Link>
  );
}

export function TeamsStrip() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {TEAMS.map((t) => (
        <div key={t.id} className="rounded-xl bg-card/60 border border-border p-5 flex flex-col items-center gap-3 backdrop-blur-sm">
          <div className="w-20 h-20 flex items-center justify-center">
            <img src={t.flag} alt={`Bandeira ${t.name}`} className="max-w-full max-h-full object-contain opacity-95" />
          </div>
          <p className="font-display text-lg text-foreground tracking-wide">{t.name}</p>
        </div>
      ))}
    </div>
  );
}
