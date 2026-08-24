import { createFileRoute, Link } from "@tanstack/react-router";
import { NavBar, TeamsStrip } from "@/components/site-chrome";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Ranking de Equipes — Impacto Empresarial" },
      { name: "description", content: "Plataforma cinematográfica de ranking de equipes corporativas." },
    ],
  }),
});

function Index() {
  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="max-w-6xl mx-auto px-6 pt-16 pb-24">
        <section className="text-center max-w-3xl mx-auto animate-reveal-up">
          <p className="text-xs uppercase tracking-[0.4em] text-primary mb-6">Edição 2026</p>
          <h1 className="font-display text-5xl md:text-7xl leading-[1.05] bg-gradient-to-r from-primary via-primary-glow to-primary bg-clip-text text-transparent">
            IMPACTO EMPRESARIAL
          </h1>
          <p className="mt-8 text-lg text-muted-foreground leading-relaxed">
            Quatro equipes. Um pódio. Acompanhe a jornada de cada bandeira, registre conquistas e revele os resultados em uma apresentação digna do palco principal.
          </p>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <Link
              to="/apresentacao"
              className="px-7 py-3.5 rounded-full bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-medium shadow-elegant hover:scale-[1.02] transition-transform"
            >
              Iniciar apresentação
            </Link>
            <Link
              to="/apresentacao-completa"
              className="px-7 py-3.5 rounded-full bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-medium shadow-elegant hover:scale-[1.02] transition-transform"
            >
              Apresentação completa
            </Link>
            <Link
              to="/admin"
              className="px-7 py-3.5 rounded-full border border-border text-foreground font-medium hover:bg-secondary/60 transition-colors"
            >
              Painel admin
            </Link>
            <Link
              to="/ranking"
              className="px-7 py-3.5 rounded-full text-muted-foreground hover:text-foreground transition-colors"
            >
              Ver ranking →
            </Link>
          </div>
        </section>

        <section className="mt-24">
          <div className="flex items-end justify-between mb-8">
            <div>
              <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">As bandeiras</p>
              <h2 className="font-display text-3xl text-foreground mt-2">Quatro identidades em disputa</h2>
            </div>
          </div>
          <TeamsStrip />
        </section>
      </main>
      <footer className="border-t border-border py-10 text-center text-xs uppercase tracking-[0.3em] text-muted-foreground">
        Impacto Empresarial · 2026
      </footer>
    </div>
  );
}
