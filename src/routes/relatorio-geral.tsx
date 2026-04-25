import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  TEAMS, loadHistory, loadScores, ZERO_SCORES,
  type History, type Scores, type TeamId,
} from "@/lib/teams";
import { NavBar } from "@/components/site-chrome";

export const Route = createFileRoute("/relatorio-geral")({
  component: GeneralReportPage,
  head: () => ({ meta: [{ title: "Relatório Geral — Comparativo de Equipes" }] }),
});

interface ActivityRow {
  activity: string;
  firstDate: string;
  points: Record<TeamId, number>;
  total: number;
}

function GeneralReportPage() {
  const [history, setHistory] = useState<History>({
    excelencia: [], forca: [], sucesso: [], vitoria: [],
  });
  const [scores, setScores] = useState<Scores>(ZERO_SCORES);

  useEffect(() => {
    setHistory(loadHistory());
    setScores(loadScores());
  }, []);

  const rows = useMemo<ActivityRow[]>(() => {
    const map = new Map<string, ActivityRow>();
    (Object.keys(history) as TeamId[]).forEach((teamId) => {
      history[teamId].forEach((entry) => {
        const key = entry.activity.trim().toLowerCase();
        if (!map.has(key)) {
          map.set(key, {
            activity: entry.activity,
            firstDate: entry.date,
            points: { excelencia: 0, forca: 0, sucesso: 0, vitoria: 0 },
            total: 0,
          });
        }
        const row = map.get(key)!;
        row.points[teamId] += entry.points;
        row.total += entry.points;
        if (entry.date < row.firstDate) row.firstDate = entry.date;
      });
    });
    return Array.from(map.values()).sort((a, b) => a.firstDate.localeCompare(b.firstDate));
  }, [history]);

  const totalsByTeam = useMemo(() => {
    const t: Record<TeamId, number> = { excelencia: 0, forca: 0, sucesso: 0, vitoria: 0 };
    rows.forEach((r) => {
      (Object.keys(r.points) as TeamId[]).forEach((id) => { t[id] += r.points[id]; });
    });
    return t;
  }, [rows]);

  const exportCsv = () => {
    const header = ["Atividade", "Data", ...TEAMS.map((t) => t.name), "Total"];
    const body = rows.map((r) => [
      r.activity.replace(/"/g, '""'),
      new Date(r.firstDate).toLocaleString("pt-BR"),
      ...TEAMS.map((t) => String(r.points[t.id])),
      String(r.total),
    ]);
    const totalRow = ["TOTAL", "", ...TEAMS.map((t) => String(totalsByTeam[t.id])), String(
      Object.values(totalsByTeam).reduce((s, v) => s + v, 0),
    )];
    const csv = [header, ...body, totalRow]
      .map((r) => r.map((c) => `"${c}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "relatorio-geral.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const cellClass = (v: number) => {
    if (v > 0) return "text-foreground";
    if (v < 0) return "text-destructive";
    return "text-muted-foreground/50";
  };

  return (
    <div className="min-h-screen">
      <div className="no-print">
        <NavBar />
      </div>
      <main className="max-w-6xl mx-auto px-6 py-16 print-area">
        <Link to="/admin" className="no-print text-xs uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground transition-colors">
          ← Voltar ao painel
        </Link>

        <header className="mt-6 flex items-end justify-between flex-wrap gap-6 mb-10">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-primary">Comparativo</p>
            <h1 className="font-display text-5xl text-foreground mt-3">Relatório geral</h1>
            <p className="text-muted-foreground mt-3 max-w-2xl">
              Pontuação de cada equipe por atividade registrada.
            </p>
          </div>
          <div className="no-print flex gap-2">
            <button
              onClick={() => window.print()}
              className="px-5 py-2.5 rounded-full bg-primary text-primary-foreground text-sm hover:opacity-90 transition-opacity"
            >
              Imprimir / Salvar PDF
            </button>
            <button
              onClick={exportCsv}
              className="px-5 py-2.5 rounded-full border border-border text-sm text-foreground hover:bg-secondary/60 transition-colors"
            >
              Exportar CSV
            </button>
          </div>
        </header>

        <section className="rounded-2xl bg-card/70 border border-border backdrop-blur-sm shadow-card overflow-hidden">
          {rows.length === 0 ? (
            <div className="p-16 text-center text-muted-foreground">
              Nenhuma atividade registrada ainda.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-secondary/40 border-b border-border">
                  <tr>
                    <th className="text-left p-4 font-medium text-xs uppercase tracking-widest text-muted-foreground">Atividade</th>
                    {TEAMS.map((t) => (
                      <th key={t.id} className="p-4 font-medium text-xs uppercase tracking-widest text-muted-foreground">
                        <div className="flex flex-col items-center gap-2">
                          <div className="w-8 h-8 flex items-center justify-center">
                            <img src={t.flag} alt="" className="max-w-full max-h-full object-contain" />
                          </div>
                          <span>{t.name}</span>
                        </div>
                      </th>
                    ))}
                    <th className="p-4 font-medium text-xs uppercase tracking-widest text-muted-foreground text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((r, i) => (
                    <tr key={`${r.activity}-${i}`} className="hover:bg-secondary/20 transition-colors">
                      <td className="p-4">
                        <p className="font-display text-base text-foreground">{r.activity}</p>
                        <p className="text-[10px] uppercase tracking-widest text-muted-foreground mt-0.5">
                          {new Date(r.firstDate).toLocaleDateString("pt-BR")}
                        </p>
                      </td>
                      {TEAMS.map((t) => (
                        <td key={t.id} className={`p-4 text-center font-display text-xl ${cellClass(r.points[t.id])}`}>
                          {r.points[t.id] > 0 ? "+" : ""}{r.points[t.id]}
                        </td>
                      ))}
                      <td className={`p-4 text-right font-display text-xl ${cellClass(r.total)}`}>
                        {r.total > 0 ? "+" : ""}{r.total}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="bg-secondary/40 border-t-2 border-border">
                  <tr>
                    <td className="p-4 font-display text-base text-foreground uppercase tracking-widest text-xs">Total acumulado</td>
                    {TEAMS.map((t) => (
                      <td key={t.id} className="p-4 text-center font-display text-2xl text-primary">
                        {totalsByTeam[t.id].toLocaleString("pt-BR")}
                      </td>
                    ))}
                    <td className="p-4 text-right font-display text-2xl text-primary">
                      {Object.values(totalsByTeam).reduce((s, v) => s + v, 0).toLocaleString("pt-BR")}
                    </td>
                  </tr>
                  <tr className="border-t border-border">
                    <td className="p-4 font-display text-xs text-muted-foreground uppercase tracking-widest">Pontuação atual</td>
                    {TEAMS.map((t) => (
                      <td key={t.id} className="p-4 text-center font-display text-lg text-foreground">
                        {scores[t.id].toLocaleString("pt-BR")}
                      </td>
                    ))}
                    <td className="p-4" />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
