import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { loadScores, rankedTeams, ZERO_SCORES, type Scores } from "@/lib/teams";
import { NavBar } from "@/components/site-chrome";

export const Route = createFileRoute("/ranking")({
  component: RankingPage,
  head: () => ({ meta: [{ title: "Ranking Geral — Impacto Empresarial" }] }),
});

function RankingPage() {
  const [scores, setScores] = useState<Scores>(ZERO_SCORES);
  useEffect(() => { setScores(loadScores()); }, []);
  const ranked = rankedTeams(scores);
  const max = Math.max(...ranked.map((r) => r.points), 1);

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="max-w-5xl mx-auto px-6 py-16">
        <header className="mb-12 flex items-end justify-between flex-wrap gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-primary">Panorama Geral</p>
            <h1 className="font-display text-5xl text-foreground mt-3">Ranking</h1>
          </div>
          <Link
            to="/apresentacao"
            className="px-6 py-3 rounded-full bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-medium shadow-elegant hover:scale-[1.02] transition-transform"
          >
            Modo apresentação →
          </Link>
        </header>

        <ul className="space-y-3">
          {ranked.map((t, i) => (
            <li
              key={t.id}
              className="relative overflow-hidden rounded-2xl bg-card/70 border border-border backdrop-blur-sm animate-reveal-up"
              style={{ animationDelay: `${i * 80}ms` }}
            >
              <div
                className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary/30 to-primary/5"
                style={{ width: `${(t.points / max) * 100}%` }}
              />
              <div className="relative flex items-center gap-5 p-5">
                <div className="w-12 text-center">
                  <p className="font-display text-3xl text-primary">{i + 1}º</p>
                </div>
                <div className="w-14 h-14 flex items-center justify-center shrink-0">
                  <img src={t.flag} alt="" className="max-w-full max-h-full object-contain" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-display text-2xl text-foreground">{t.name}</p>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground mt-0.5">Equipe</p>
                </div>
                <div className="text-right">
                  <p className="font-display text-3xl text-foreground">{t.points.toLocaleString("pt-BR")}</p>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">pontos</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
