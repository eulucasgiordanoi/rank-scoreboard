import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { NavBar } from "@/components/site-chrome";

export const Route = createFileRoute("/reset-password")({
  component: ResetPasswordPage,
  head: () => ({
    meta: [
      { title: "Definir nova senha — Impacto Empresarial" },
      {
        name: "description",
        content:
          "Defina uma nova senha para acessar o painel de pontuação do Impacto Empresarial.",
      },
      { property: "og:title", content: "Definir nova senha — Impacto Empresarial" },
      {
        property: "og:description",
        content: "Defina uma nova senha para acessar o painel de pontuação.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
});

function ResetPasswordPage() {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    const hash = window.location.hash || "";
    const isRecovery = hash.includes("type=recovery");

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (isRecovery && session) {
        setReady(true);
        return;
      }
      // Sem link de recuperação válido: não deixar a página abrir sozinha.
      setErr(
        isRecovery
          ? "Não foi possível validar o link. Peça um novo em \"Esqueci minha senha\"."
          : "Use o link que enviamos para o seu e-mail para criar uma nova senha.",
      );
    });
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setErr(null);
    setMsg(null);

    if (password.length < 6) {
      setErr("A nova senha precisa ter pelo menos 6 caracteres.");
      return;
    }
    if (password !== confirm) {
      setErr("As duas senhas precisam ser iguais.");
      return;
    }

    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setMsg("Senha atualizada! Você já pode entrar.");
      setPassword("");
      setConfirm("");
      setTimeout(() => navigate({ to: "/auth" }), 1800);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Erro desconhecido");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="max-w-md mx-auto px-6 py-20">
        <header className="mb-10 text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-primary">Recuperação de acesso</p>
          <h1 className="font-display text-4xl text-foreground mt-3">Nova senha</h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Escolha uma senha nova para entrar no painel.
          </p>
        </header>

        {ready ? (
          <form
            onSubmit={handleSubmit}
            className="space-y-5 rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card"
          >
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">
                Nova senha
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground focus:outline-none focus:border-primary"
              />
            </div>
            <div>
              <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">
                Repetir nova senha
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="w-full bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground focus:outline-none focus:border-primary"
              />
            </div>

            {err && <p className="text-sm text-destructive">{err}</p>}
            {msg && <p className="text-sm text-primary">{msg}</p>}

            <button
              type="submit"
              disabled={loading}
              className="w-full px-6 py-3 rounded-full bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-medium shadow-elegant disabled:opacity-60 hover:scale-[1.01] transition-transform"
            >
              {loading ? "Aguarde..." : "Salvar nova senha"}
            </button>
          </form>
        ) : (
          <div className="rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card text-center space-y-4">
            {!err && <p className="text-sm text-muted-foreground">Validando o link...</p>}
            {err && <p className="text-sm text-destructive">{err}</p>}
            <Link
              to="/auth"
              className="inline-block text-sm text-primary hover:underline"
            >
              Voltar para o login
            </Link>
          </div>
        )}

        <Link
          to="/"
          className="mt-6 block text-center text-xs uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground"
        >
          ← Voltar ao início
        </Link>
      </main>
    </div>
  );
}
