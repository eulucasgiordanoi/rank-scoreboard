import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  TEAMS, ZERO_SCORES, loadScores, saveScores,
  loadHistory, saveHistory,
  type Scores, type TeamId, type History,
} from "@/lib/teams";
import { NavBar } from "@/components/site-chrome";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () => ({ meta: [{ title: "Painel Admin — Ranking" }] }),
});

function AdminPage() {
  const [scores, setScores] = useState<Scores>(ZERO_SCORES);
  const [history, setHistory] = useState<History>({
    excelencia: [], forca: [], sucesso: [], vitoria: [],
  });
  const [draft, setDraft] = useState<Record<TeamId, string>>({
    excelencia: "", forca: "", sucesso: "", vitoria: "",
  });
  const [activity, setActivity] = useState("");
  const [multiplier, setMultiplier] = useState("1");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    setScores(loadScores());
    setHistory(loadHistory());
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const next = { ...scores };
    const nextHistory: History = {
      excelencia: [...history.excelencia],
      forca: [...history.forca],
      sucesso: [...history.sucesso],
      vitoria: [...history.vitoria],
    };
    let added = 0;
    let touched = 0;
    const date = new Date().toISOString();
    const activityName = activity.trim() || "Atividade sem nome";
    const mult = parseFloat(multiplier.replace(",", "."));
    const safeMult = isNaN(mult) || mult === 0 ? 1 : mult;
    (Object.keys(draft) as TeamId[]).forEach((id) => {
      const raw = parseFloat(draft[id].replace(",", "."));
      if (!isNaN(raw) && raw !== 0) {
        const v = Math.round(raw * safeMult);
        if (v === 0) return;
        next[id] += v;
        added += v;
        touched++;
        nextHistory[id].push({
          id: `${Date.now()}-${id}-${Math.random().toString(36).slice(2, 7)}`,
          activity: activityName,
          points: v,
          date,
        });
      }
    });
    setScores(next);
    saveScores(next);
    setHistory(nextHistory);
    saveHistory(nextHistory);
    setDraft({ excelencia: "", forca: "", sucesso: "", vitoria: "" });
    setActivity("");
    setMultiplier("1");
    showToast(touched > 0 ? `${added >= 0 ? "+" : ""}${added} pontos registrados` : "Nenhum ponto adicionado");
  };

  const handleSet = (id: TeamId, value: string) => {
    const v = parseInt(value, 10);
    const next = { ...scores, [id]: isNaN(v) ? 0 : v };
    setScores(next);
    saveScores(next);
  };

  const handleReset = () => {
    if (!confirm("Zerar todas as pontuações e histórico?")) return;
    setScores(ZERO_SCORES);
    saveScores(ZERO_SCORES);
    const empty: History = { excelencia: [], forca: [], sucesso: [], vitoria: [] };
    setHistory(empty);
    saveHistory(empty);
    showToast("Pontuações zeradas");
  };

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="max-w-5xl mx-auto px-6 py-16">
        <header className="mb-12">
          <p className="text-xs uppercase tracking-[0.4em] text-primary">Controle</p>
          <h1 className="font-display text-5xl text-foreground mt-3">Painel administrativo</h1>
          <p className="text-muted-foreground mt-3 max-w-2xl">
            Adicione (ou subtraia) pontos por atividade. Cada lançamento gera um relatório individual por equipe.
          </p>
          <Link
            to="/relatorio-geral"
            className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-primary/40 text-sm text-primary hover:bg-primary/10 transition-colors"
          >
            Ver relatório geral comparativo →
          </Link>
        </header>

        <section className="rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card">
          <h2 className="font-display text-2xl text-foreground">Pontuação atual</h2>
          <p className="text-sm text-muted-foreground mt-1">Edite o total de cada equipe diretamente. Valores negativos são permitidos.</p>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {TEAMS.map((t) => (
              <div key={t.id} className="flex items-center gap-4 p-4 rounded-xl bg-secondary/40 border border-border">
                <div className="w-14 h-14 flex items-center justify-center shrink-0">
                  <img src={t.flag} alt="" className="max-w-full max-h-full object-contain" />
                </div>
                <div className="flex-1">
                  <p className="font-display text-lg text-foreground">{t.name}</p>
                  <Link
                    to="/relatorio/$teamId"
                    params={{ teamId: t.id }}
                    className="text-xs uppercase tracking-widest text-primary hover:underline"
                  >
                    Ver relatório →
                  </Link>
                </div>
                <input
                  type="number"
                  value={scores[t.id]}
                  onChange={(e) => handleSet(t.id, e.target.value)}
                  className="w-28 text-right text-xl font-display bg-background/60 border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            ))}
          </div>
          <button
            onClick={handleReset}
            className="mt-6 text-sm text-muted-foreground hover:text-destructive transition-colors"
          >
            Zerar pontuações e histórico
          </button>
        </section>

        <section className="mt-10 rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card">
          <h2 className="font-display text-2xl text-foreground">Registrar atividade</h2>
          <p className="text-sm text-muted-foreground mt-1">Use valores positivos ou negativos. Cada lançamento entra no relatório da equipe.</p>
          <form onSubmit={handleAdd} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] gap-4">
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">Nome da atividade</label>
                <input
                  type="text"
                  value={activity}
                  onChange={(e) => setActivity(e.target.value)}
                  placeholder="Ex: Desafio de Criatividade"
                  className="w-full bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary"
                />
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">Multiplicador</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    value={multiplier}
                    onChange={(e) => setMultiplier(e.target.value)}
                    placeholder="1"
                    className="w-28 bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary text-center font-display text-lg"
                  />
                  <div className="flex gap-1">
                    {["1", "2", "3", "5"].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setMultiplier(m)}
                        className={`px-3 py-2 rounded-lg text-xs font-display border transition-colors ${
                          multiplier === m
                            ? "bg-primary text-primary-foreground border-primary"
                            : "border-border text-muted-foreground hover:border-primary hover:text-primary"
                        }`}
                      >
                        {m}x
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {TEAMS.map((t) => (
                <div key={t.id}>
                  <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">{t.name}</label>
                  <input
                    type="number"
                    value={draft[t.id]}
                    onChange={(e) => setDraft({ ...draft, [t.id]: e.target.value })}
                    placeholder="0"
                    className="w-full bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground/40 focus:outline-none focus:border-primary"
                  />
                </div>
              ))}
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-full bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-medium shadow-elegant hover:scale-[1.02] transition-transform"
            >
              Registrar pontos
            </button>
          </form>
        </section>

        <section className="mt-10 rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card">
          <h2 className="font-display text-2xl text-foreground">Relatórios por equipe</h2>
          <p className="text-sm text-muted-foreground mt-1">Acesse o histórico individual de atividades.</p>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-3">
            {TEAMS.map((t) => {
              const count = history[t.id]?.length ?? 0;
              return (
                <Link
                  key={t.id}
                  to="/relatorio/$teamId"
                  params={{ teamId: t.id }}
                  className="flex items-center gap-4 p-4 rounded-xl bg-secondary/30 border border-border hover:border-primary transition-colors"
                >
                  <div className="w-12 h-12 flex items-center justify-center shrink-0">
                    <img src={t.flag} alt="" className="max-w-full max-h-full object-contain" />
                  </div>
                  <div className="flex-1">
                    <p className="font-display text-lg text-foreground">{t.name}</p>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground">
                      {count} {count === 1 ? "lançamento" : "lançamentos"} · {scores[t.id]} pts
                    </p>
                  </div>
                  <span className="text-primary text-sm">→</span>
                </Link>
              );
            })}
          </div>
        </section>

        {toast && (
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 px-5 py-3 rounded-full bg-primary text-primary-foreground text-sm shadow-elegant animate-reveal-up">
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}
