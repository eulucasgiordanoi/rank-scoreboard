import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import {
  TEAMS, type TeamId,
  setTeamScore, logActivity, resetAll, exportBackup, importBackup,
  type BackupBundle,
} from "@/lib/teams";
import { NavBar } from "@/components/site-chrome";
import { useAuth } from "@/hooks/use-auth";
import { DEFAULT_CRITERIA } from "@/lib/criteria";
import { useLiveData } from "@/hooks/use-live-data";
import { pdfToActivityLines } from "@/lib/pdf-lines";
import { supabase } from "@/integrations/supabase/client";

const ACTIVITY_LIST_KEY = "ranking:criterios";

// Cada linha da lista é "Nome" ou "Nome;multiplicador" (aceita tabulação, ao colar do Excel).
function parseActivityLine(line: string) {
  const [name = "", mult = ""] = line.split(/[;\t]/).map((p) => p.trim().replace(/^"(.*)"$/, "$1"));
  const value = parseFloat(mult.replace(/x$/i, "").replace(",", "."));
  return { name, multiplier: Number.isFinite(value) && value !== 0 ? String(value) : "1" };
}

export const Route = createFileRoute("/admin")({
  component: AdminPage,
  head: () => ({ meta: [{ title: "Painel Admin — Ranking" }] }),
});

function AdminPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { scores, history, refresh } = useLiveData();

  const [draft, setDraft] = useState<Record<TeamId, string>>({
    excelencia: "", forca: "", sucesso: "", vitoria: "",
  });
  const [activity, setActivity] = useState("");
  const [multiplier, setMultiplier] = useState("1");
  const [toast, setToast] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [options, setOptions] = useState<string[]>(DEFAULT_CRITERIA);
  const [editingList, setEditingList] = useState(false);
  const [listDraft, setListDraft] = useState("");

  useEffect(() => {
    try {
      const saved: unknown = JSON.parse(localStorage.getItem(ACTIVITY_LIST_KEY) ?? "null");
      if (Array.isArray(saved)) setOptions(saved.filter((o) => typeof o === "string"));
    } catch {
      // lista salva ilegível: mantém os critérios oficiais
    }
  }, []);

  useEffect(() => {
    if (!authLoading && !user) navigate({ to: "/auth" });
  }, [authLoading, user, navigate]);

  if (authLoading || !user) {
    return (
      <div className="min-h-screen">
        <NavBar />
        <main className="max-w-5xl mx-auto px-6 py-16 text-muted-foreground">Verificando acesso...</main>
      </div>
    );
  }

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  // atividade escolhida na lista e que já tem valor definido
  const fixedValue = options
    .filter((l) => /[;\t]/.test(l))
    .map(parseActivityLine)
    .some((o) => o.name === activity);

  const openListEditor = () => {
    setListDraft(options.join("\n"));
    setEditingList(true);
  };

  const handleListFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const bytes = await file.arrayBuffer();
    if (/\.pdf$/i.test(file.name)) {
      try {
        const lines = await pdfToActivityLines(bytes);
        if (!lines) {
          showToast("PDF sem texto (é imagem ou digitalização)");
          return;
        }
        setListDraft(lines);
        showToast("PDF carregado. Confira e salve a lista");
      } catch {
        showToast("Não foi possível ler o PDF");
      }
      return;
    }
    let text: string;
    try {
      text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    } catch {
      text = new TextDecoder("windows-1252").decode(bytes); // CSV salvo pelo Excel
    }
    if (text.startsWith("PK") || text.includes("\0")) {
      showToast("Envie um arquivo .pdf, .csv ou .txt");
      return;
    }
    setListDraft(text.replace(/\r/g, ""));
    showToast("Arquivo carregado. Confira e salve a lista");
  };

  const saveList = () => {
    const next = [...new Set(listDraft.split("\n").map((l) => l.trim()).filter(Boolean))];
    try {
      localStorage.setItem(ACTIVITY_LIST_KEY, JSON.stringify(next));
    } catch {
      showToast("Não foi possível salvar a lista");
      return;
    }
    setOptions(next);
    if (!next.some((l) => parseActivityLine(l).name === activity)) setActivity("");
    setEditingList(false);
    showToast("Lista salva");
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const activityName = activity.trim() || "Atividade sem nome";
      const mult = parseFloat(multiplier.replace(",", "."));
      const safeMult = isNaN(mult) || mult === 0 ? 1 : mult;
      const entries: { teamId: TeamId; activity: string; points: number }[] = [];
      let added = 0;
      (Object.keys(draft) as TeamId[]).forEach((id) => {
        const raw = parseFloat(draft[id].replace(",", "."));
        if (!isNaN(raw) && raw !== 0) {
          const v = Math.round(raw * safeMult);
          if (v === 0) return;
          entries.push({ teamId: id, activity: activityName, points: v });
          added += v;
        }
      });
      if (entries.length === 0) {
        showToast("Nenhum ponto adicionado");
        return;
      }
      await logActivity(entries);
      setDraft({ excelencia: "", forca: "", sucesso: "", vitoria: "" });
      setActivity("");
      setMultiplier("1");
      showToast(`${added >= 0 ? "+" : ""}${added} pontos registrados`);
      refresh();
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : "Erro ao registrar");
    } finally {
      setBusy(false);
    }
  };

  const handleSet = async (id: TeamId, value: string) => {
    const v = parseInt(value, 10);
    try {
      await setTeamScore(id, isNaN(v) ? 0 : v);
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : "Erro");
    }
  };

  const handleReset = async () => {
    if (!confirm("Zerar todas as pontuações e histórico?")) return;
    setBusy(true);
    try {
      await resetAll();
      showToast("Pontuações zeradas");
      refresh();
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : "Erro");
    } finally {
      setBusy(false);
    }
  };

  const handleExport = async () => {
    try {
      const bundle = await exportBackup();
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `ranking-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("Backup exportado");
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : "Erro ao exportar");
    }
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!confirm("Substituir TODAS as pontuações e histórico atuais pelo conteúdo do arquivo?")) return;
    setBusy(true);
    try {
      const text = await file.text();
      const bundle = JSON.parse(text) as BackupBundle;
      if (bundle.version !== 1 || !bundle.scores || !bundle.history) {
        throw new Error("Arquivo de backup inválido");
      }
      await importBackup(bundle);
      showToast("Backup importado");
      refresh();
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : "Erro ao importar");
    } finally {
      setBusy(false);
    }
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    navigate({ to: "/auth" });
  };

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="max-w-5xl mx-auto px-6 py-16">
        <header className="mb-12 flex flex-wrap items-start justify-between gap-6">
          <div>
            <p className="text-xs uppercase tracking-[0.4em] text-primary">Controle</p>
            <h1 className="font-display text-5xl text-foreground mt-3">Painel administrativo</h1>
            <p className="text-muted-foreground mt-3 max-w-2xl">
              Adicione (ou subtraia) pontos por atividade. Os dados ficam salvos na nuvem e atualizam em todos os dispositivos em tempo real.
            </p>
            <Link
              to="/relatorio-geral"
              className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 rounded-full border border-primary/40 text-sm text-primary hover:bg-primary/10 transition-colors"
            >
              Ver relatório geral comparativo →
            </Link>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Conectado como</p>
            <p className="text-sm text-foreground mt-1">{user.email}</p>
            <button
              onClick={handleLogout}
              className="mt-2 text-xs uppercase tracking-widest text-muted-foreground hover:text-destructive transition-colors"
            >
              Sair
            </button>
          </div>
        </header>

        <section className="rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <h2 className="font-display text-2xl text-foreground">Pontuação atual</h2>
            <div className="flex flex-wrap gap-2">
              <button
                onClick={handleExport}
                className="px-4 py-2 rounded-full border border-border text-xs uppercase tracking-widest text-foreground hover:bg-secondary/60 transition-colors"
              >
                Exportar backup (JSON)
              </button>
              <label className="px-4 py-2 rounded-full border border-border text-xs uppercase tracking-widest text-foreground hover:bg-secondary/60 transition-colors cursor-pointer">
                Importar backup
                <input type="file" accept="application/json" onChange={handleImport} className="hidden" />
              </label>
            </div>
          </div>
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
            disabled={busy}
            className="mt-6 text-sm text-muted-foreground hover:text-destructive transition-colors disabled:opacity-50"
          >
            Zerar pontuações e histórico
          </button>
        </section>

        <section className="mt-10 rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card">
          <h2 className="font-display text-2xl text-foreground">Registrar atividade</h2>
          <p className="text-sm text-muted-foreground mt-1">Use valores positivos ou negativos. Cada lançamento entra no relatório da equipe.</p>
          <form onSubmit={handleAdd} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-[1fr_auto] items-start gap-4">
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">Nome da atividade</label>
                {options.length > 0 ? (
                  <select
                    value={activity}
                    onChange={(e) => {
                      setActivity(e.target.value);
                      const found = options
                        .map(parseActivityLine)
                        .find((o) => o.name === e.target.value);
                      setMultiplier(found?.multiplier ?? "1");
                    }}
                    required
                    className="w-full bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground focus:outline-none focus:border-primary [&>option]:bg-card"
                  >
                    <option value="">Selecione a atividade</option>
                    {options.map(parseActivityLine).map((o, i) => (
                      <option key={i} value={o.name}>
                        {o.name}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={activity}
                    onChange={(e) => setActivity(e.target.value)}
                    placeholder="Ex: Desafio de Criatividade"
                    className="w-full bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary"
                  />
                )}
                <button
                  type="button"
                  onClick={editingList ? () => setEditingList(false) : openListEditor}
                  className="mt-2 text-xs uppercase tracking-widest text-primary hover:underline"
                >
                  {editingList ? "Cancelar" : "Configurar lista"}
                </button>
                {editingList && (
                  <div className="mt-3 space-y-3">
                    <label className="inline-block px-4 py-2 rounded-full border border-border text-xs uppercase tracking-widest text-foreground hover:bg-secondary/60 transition-colors cursor-pointer">
                      Enviar arquivo (.pdf, .csv ou .txt)
                      <input
                        type="file"
                        accept=".pdf,.csv,.txt"
                        onChange={handleListFile}
                        className="hidden"
                      />
                    </label>
                    <textarea
                      value={listDraft}
                      onChange={(e) => setListDraft(e.target.value)}
                      rows={8}
                      aria-label="Lista de atividades"
                      placeholder={"Uma por linha: Nome;multiplicador\nDesafio de Criatividade;2"}
                      className="w-full bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary"
                    />
                    <button
                      type="button"
                      onClick={saveList}
                      className="px-4 py-2 rounded-full border border-primary/40 text-sm text-primary hover:bg-primary/10 transition-colors"
                    >
                      Salvar lista
                    </button>
                  </div>
                )}
              </div>
              <div>
                <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">
                  {fixedValue ? "Pontos por unidade" : "Multiplicador"}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.5"
                    value={multiplier}
                    onChange={(e) => setMultiplier(e.target.value)}
                    placeholder="1"
                    className="w-28 bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:border-primary text-center font-display text-lg"
                  />
                  <div className={fixedValue ? "hidden" : "flex gap-1"}>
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
            {fixedValue && (
              <p className="text-sm text-muted-foreground">
                Digite a quantidade em cada equipe: os pontos são calculados automaticamente (
                {multiplier} por unidade).
              </p>
            )}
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
              disabled={busy}
              className="px-6 py-3 rounded-full bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-medium shadow-elegant hover:scale-[1.02] transition-transform disabled:opacity-60"
            >
              {busy ? "Salvando..." : "Registrar pontos"}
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
          <div className="fixed bottom-8 left-1/2 -translate-x-1/2 px-5 py-3 rounded-full bg-primary text-primary-foreground text-sm shadow-elegant animate-reveal-up z-50">
            {toast}
          </div>
        )}
      </main>
    </div>
  );
}
