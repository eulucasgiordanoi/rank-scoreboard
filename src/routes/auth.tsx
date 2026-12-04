import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { NavBar } from "@/components/site-chrome";

export const Route = createFileRoute("/auth")({
  component: AuthPage,
  head: () => ({ meta: [{ title: "Entrar — Painel Admin" }] }),
});

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) navigate({ to: "/admin" });
    });
  }, [navigate]);

  const handleForgot = async () => {
    setErr(null); setMsg(null);
    if (!email.trim()) {
      setErr("Digite seu e-mail acima para receber o link de nova senha.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: `${window.location.origin}/reset-password`,
      });
      if (error) throw error;
      setMsg("Enviamos um link para o seu e-mail. Abra-o para criar uma nova senha.");
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : "Erro desconhecido";
      setErr(m);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null); setMsg(null); setLoading(true);
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        navigate({ to: "/admin" });
      } else {
        const { error } = await supabase.auth.signUp({
          email, password,
          options: { emailRedirectTo: `${window.location.origin}/admin` },
        });
        if (error) throw error;
        setMsg("Conta criada! Você já pode entrar.");
        setMode("login");
      }
    } catch (e: unknown) {
      const m = e instanceof Error ? e.message : "Erro desconhecido";
      setErr(m);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen">
      <NavBar />
      <main className="max-w-md mx-auto px-6 py-20">
        <header className="mb-10 text-center">
          <p className="text-xs uppercase tracking-[0.4em] text-primary">Acesso restrito</p>
          <h1 className="font-display text-4xl text-foreground mt-3">
            {mode === "login" ? "\n" : "Criar conta"}
          </h1>
          <p className="text-muted-foreground mt-2 text-sm">
            Apenas usuários autenticados podem registrar pontos.
          </p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl bg-card/70 border border-border p-8 backdrop-blur-sm shadow-card">
          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">E-mail</label>
            <input
              type="email" required value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground focus:outline-none focus:border-primary"
            />
          </div>
          <div>
            <label className="block text-xs uppercase tracking-widest text-muted-foreground mb-2">Senha</label>
            <input
              type="password" required minLength={6} value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-background/60 border border-border rounded-lg px-4 py-3 text-foreground focus:outline-none focus:border-primary"
            />
          </div>

          {err && <p className="text-sm text-destructive">{err}</p>}
          {msg && <p className="text-sm text-primary">{msg}</p>}

          {mode === "login" && (
            <button
              type="button"
              onClick={handleForgot}
              disabled={loading}
              className="block text-xs uppercase tracking-[0.2em] text-primary hover:underline disabled:opacity-60"
            >
              Esqueci minha senha
            </button>
          )}

          <button
            type="submit" disabled={loading}
            className="w-full px-6 py-3 rounded-full bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-medium shadow-elegant disabled:opacity-60 hover:scale-[1.01] transition-transform"
          >
            {loading ? "Aguarde..." : mode === "login" ? "Entrar" : "Criar conta"}
          </button>

          <button
            type="button"
            onClick={() => { setMode(mode === "login" ? "signup" : "login"); setErr(null); setMsg(null); }}
            className="w-full text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            {mode === "login" ? "Não tem conta? Criar uma" : "Já tem conta? Entrar"}
          </button>
        </form>

        <Link to="/" className="mt-6 block text-center text-xs uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground">
          ← Voltar ao início
        </Link>
      </main>
    </div>
  );
}
