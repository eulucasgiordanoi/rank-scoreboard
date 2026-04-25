import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  TEAMS, loadHistory, loadScores, saveHistory,
  type ActivityEntry, type History, type TeamId,
} from "@/lib/teams";
import { NavBar } from "@/components/site-chrome";

const VALID_IDS: TeamId[] = ["excelencia", "forca", "sucesso", "vitoria"];

export const Route = createFileRoute("/relatorio/$teamId")({
  component: ReportPage,
  beforeLoad: ({ params }) => {
    if (!VALID_IDS.includes(params.teamId as TeamId)) throw notFound();
  },
  head: ({ params }) => {
    const team = TEAMS.find((t) => t.id === params.teamId);
    return { meta: [{ title: `Relatório — ${team?.name ?? "Equipe"}` }] };
  },
  notFoundComponent: () => (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h1 className="font-display text-4xl text-foreground">Equipe não encontrada</h1>
        <Link to="/admin" className="mt-4 inline-block text-primary hover:underline">← Voltar ao painel</Link>
      </div>
    </div>
  ),
});

function ReportPage() {
  const { teamId } = Route.useParams();
  const team = TEAMS.find((t) => t.id === teamId)!;

  const [history, setHistory] = useState<History>({
    excelencia: [], forca: [], sucesso: [], vitoria: [],
  });
  const [total, setTotal] = useState(0);

  useEffect(() => {
    setHistory(loadHistory());
    setTotal(loadScores()[teamId as TeamId]);
  }, [teamId]);

  const entries = useMemo(() => {
    const list = [...(history[teamId as TeamId] ?? [])];
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [history, teamId]);

  const positives = entries.filter((e) => e.points > 0).reduce((s, e) => s + e.points, 0);
  const negatives = entries.filter((e) => e.points < 0).reduce((s, e) => s + e.points, 0);

  const handleDelete = (entry: ActivityEntry) => {
    if (!confirm(`Remover lançamento "${entry.activity}" (${entry.points > 0 ? "+" : ""}${entry.points} pts)?`)) return;
    const nextList = (history[teamId as TeamId] ?? []).filter((e) => e.id !== entry.id);
    const nextHistory: History = { ...history, [teamId as TeamId]: nextList };
    setHistory(nextHistory);
    saveHistory(nextHistory);
    // Note: total score is not auto-adjusted; admin can edit manually if needed.
  };

  const exportCsv = () => {
    const rows = [
      ["Data", "Atividade", "Pontos"],
      ...entries.map((e) => [
        new Date(e.date).toLocaleString("pt-BR"),
        e.activity.replace(/"/g, '""'),
        String(e.points),
      ]),
    ];
    const csv = rows.map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `relatorio-${team.id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="max-w-4xl mx-auto px-6 py-16">
        <Link to="/admin" className="text-xs uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground transition-colors">
          ← Voltar ao painel
        </Link>

        <header className="mt-6 flex items-center gap-6 mb-12">
          <div className="w-24 h-24 flex items-center justify-center shrink-0">
            <img src={team.flag} alt={`Bandeira ${team.name}`} className="max-w-full max-h-full object-contain" />
          </div>
          <div className="flex-1">
            <p className="text-xs uppercase tracking-[0.4em] text-primary">Relatório individual</p>
            <h1 className="font-display text-5xl text-foreground mt-2">{team.name}</h1>
          </div>
          <button
            onClick={exportCsv}
            className="px-5 py-2.5 rounded-full border border-border text-sm text-foreground hover:bg-secondary/60 transition-colors"
          >
            Exportar CSV
          </button>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-10">
          <StatCard label="Total atual" value={total} accent="text-primary" />
          <StatCard label="Pontos ganhos" value={positives} accent="text-foreground" prefix="+" />
          <StatCard label="Pontos perdidos" value={negatives} accent="text-destructive" />
        </section>

        <section className="rounded-2xl bg-card/70 border border-border backdrop-blur-sm shadow-card overflow-hidden">
          <div className="p-6 border-b border-border flex items-center justify-between">
            <h2 className="font-display text-2xl text-foreground">Histórico de atividades</h2>
            <span className="text-xs uppercase tracking-widest text-muted-foreground">
              {entries.length} {entries.length === 1 ? "lançamento" : "lançamentos"}
            </span>
          </div>
          {entries.length === 0 ? (
            <div className="p-12 text-center text-muted-foreground">
              Nenhuma atividade registrada ainda.
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {entries.map((e) => (
                <li key={e.id} className="flex items-center gap-4 p-5 hover:bg-secondary/20 transition-colors">
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-lg text-foreground truncate">{e.activity}</p>
                    <p className="text-xs uppercase tracking-widest text-muted-foreground mt-0.5">
                      {new Date(e.date).toLocaleString("pt-BR")}
                    </p>
                  </div>
                  <div className={`font-display text-2xl ${e.points >= 0 ? "text-foreground" : "text-destructive"}`}>
                    {e.points > 0 ? "+" : ""}{e.points}
                  </div>
                  <button
                    onClick={() => handleDelete(e)}
                    className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                    aria-label="Remover lançamento"
                  >
                    Remover
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

function StatCard({ label, value, accent, prefix = "" }: { label: string; value: number; accent: string; prefix?: string }) {
  return (
    <div className="rounded-2xl bg-card/70 border border-border p-6 backdrop-blur-sm shadow-card">
      <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{label}</p>
      <p className={`font-display text-4xl mt-2 ${accent}`}>
        {prefix}{value.toLocaleString("pt-BR")}
      </p>
    </div>
  );
}
