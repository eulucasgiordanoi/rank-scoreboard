import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { TEAMS, ZERO_SCORES, loadScores, saveScores, type Scores, type TeamId } from "@/lib/teams";
import { NavBar } from "@/components/site-chrome";

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () => ({ meta: [{ title: "Painel Admin — Ranking" }] }),
});

function AdminPage() {
  const [scores, setScores] = useState<Scores>(ZERO_SCORES);
  const [draft, setDraft] = useState<Record<TeamId, string>>({
    excelencia: "", forca: "", sucesso: "", vitoria: "",
  });
  const [activity, setActivity] = useState("");
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => { setScores(loadScores()); }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2200);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const next = { ...scores };
    let added = 0;
    (Object.keys(draft) as TeamId[]).forEach((id) => {
      const v = parseInt(draft[id], 10);
      if (!isNaN(v)) { next[id] += v; added += v; }
    });
    setScores(next);
    saveScores(next);
    setDraft({ excelencia: "", forca: "", sucesso: "", vitoria: "" });
    setActivity("");
    showToast(added > 0 ? `+${added} pontos distribuídos` : "Nenhum ponto adicionado");
  };

  const handleSet = (id: TeamId, value: string) => {
    const v = parseInt(value, 10);
    const next = { ...scores, [id]: isNaN(v) ? 0 : Math.max(0, v) };
    setScores(next);
    saveScores(next);
  };

  const handleReset = () => {
    if (!confirm("Zerar todas as pontuações?")) return;
    setScores(ZERO_SCORES);
    saveScores(ZERO_SCORES);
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
            Adicione pontos por atividade ou ajuste os totais manualmente. As pontuações começam zeradas.
          </p>
        </header>

        <section className="rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card">
          <h2 className="font-display text-2xl text-foreground">Pontuação atual</h2>
          <p className="text-sm text-muted-foreground mt-1">Edite o total de cada equipe diretamente.</p>
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            {TEAMS.map((t) => (
              <div key={t.id} className="flex items-center gap-4 p-4 rounded-xl bg-secondary/40 border border-border">
                <div className="w-14 h-14 flex items-center justify-center shrink-0">
                  <img src={t.flag} alt="" className="max-w-full max-h-full object-contain" />
                </div>
                <div className="flex-1">
                  <p className="font-display text-lg text-foreground">{t.name}</p>
                  <p className="text-xs uppercase tracking-widest text-muted-foreground">Pontos</p>
                </div>
                <input
                  type="number"
                  min={0}
                  value={scores[t.id]}
                  onChange={(e) => handleSet(t.id, e.target.value)}
                  className="w-24 text-right text-xl font-display bg-background/60 border border-border rounded-lg px-3 py-2 text-foreground focus:outline-none focus:border-primary transition-colors"
                />
              </div>
            ))}
          </div>
          <button
            onClick={handleReset}
            className="mt-6 text-sm text-muted-foreground hover:text-destructive transition-colors"
          >
            Zerar todas as pontuações
          </button>
        </section>

        <section className="mt-10 rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card">
          <h2 className="font-display text-2xl text-foreground">Registrar atividade</h2>
          <p className="text-sm text-muted-foreground mt-1">Os valores serão somados aos totais atuais.</p>
          <form onSubmit={handleAdd} className="mt-6 space-y-5">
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
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {TEAMS.map((t) => (
                <div key={t.id}>
                  <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">{t.name}</label>
                  <input
                    type="number"
                    min={0}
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
              Adicionar pontos
            </button>
          </form>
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
