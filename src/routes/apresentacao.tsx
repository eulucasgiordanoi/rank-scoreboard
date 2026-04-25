import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { loadScores, rankedTeams, ZERO_SCORES, type Scores } from "@/lib/teams";
import mountainBg from "@/assets/mountain-bg.jpg";

const cleanName = (name: string) => name.replace(/\s*\(.*?\)\s*/g, "").trim();

export const Route = createFileRoute("/apresentacao")({
  component: PresentationPage,
  head: () => ({ meta: [{ title: "Apresentação — Ranking de Equipes" }] }),
});

type Stage = "intro" | "team" | "panorama";
type SubStage = "position" | "points" | "team";

function PresentationPage() {
  const [scores, setScores] = useState<Scores>(ZERO_SCORES);
  useEffect(() => { setScores(loadScores()); }, []);

  const ranked = useMemo(() => rankedTeams(scores), [scores]);
  // Reveal order: from last place to 1st (drama).
  // Reveal only top 3 (skip last place), from 3rd to 1st.
  const reveals = useMemo(() => ranked.slice(0, 3).reverse(), [ranked]);

  const [stage, setStage] = useState<Stage>("intro");
  const [teamIdx, setTeamIdx] = useState(0); // index into reveals
  const [sub, setSub] = useState<SubStage>("position");

  const next = () => {
    if (stage === "intro") { setStage("team"); setTeamIdx(0); setSub("position"); return; }
    if (stage === "team") {
      if (sub === "position") return setSub("points");
      if (sub === "points") return setSub("team");
      // sub === "team": move on
      if (teamIdx + 1 < reveals.length) {
        setTeamIdx(teamIdx + 1); setSub("position"); return;
      }
      setStage("panorama"); return;
    }
    if (stage === "panorama") { restart(); return; }
  };

  const back = () => {
    if (stage === "panorama") { setStage("team"); setTeamIdx(reveals.length - 1); setSub("team"); return; }
    if (stage === "team") {
      if (sub === "team") return setSub("points");
      if (sub === "points") return setSub("position");
      if (teamIdx > 0) { setTeamIdx(teamIdx - 1); setSub("team"); return; }
      setStage("intro"); return;
    }
  };

  const restart = () => { setStage("intro"); setTeamIdx(0); setSub("position"); };

  // Keyboard nav
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " " || e.key === "Enter") { e.preventDefault(); next(); }
      if (e.key === "ArrowLeft") { e.preventDefault(); back(); }
      if (e.key === "Escape") restart();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const currentTeam = reveals[teamIdx];
  const position = currentTeam ? ranked.findIndex((r) => r.id === currentTeam.id) + 1 : 0;

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col">
      <BackdropDecor />

      <div className="absolute top-6 left-6 z-20">
        <Link to="/" className="text-xs uppercase tracking-[0.3em] text-muted-foreground hover:text-foreground transition-colors">
          ← Sair
        </Link>
      </div>
      <div className="absolute top-6 right-6 z-20 text-xs uppercase tracking-[0.3em] text-muted-foreground">
        {stage === "team" && currentTeam && (
          <span>Revelação {teamIdx + 1} de {reveals.length}</span>
        )}
        {stage === "panorama" && <span>Panorama Geral</span>}
        {stage === "intro" && <span>Apresentação</span>}
      </div>

      <main className="flex-1 flex items-center justify-center px-6 py-20 relative z-10">
        {stage === "intro" && <IntroStage />}
        {stage === "team" && currentTeam && (
          <TeamStage
            key={`${currentTeam.id}-${sub}`}
            team={currentTeam}
            position={position}
            total={ranked.length}
            sub={sub}
          />
        )}
        {stage === "panorama" && <PanoramaStage ranked={ranked} />}
      </main>

      <footer className="relative z-20 pb-8 px-6 flex items-center justify-center gap-3">
        <button
          onClick={back}
          disabled={stage === "intro"}
          className="px-5 py-2.5 rounded-full border border-border text-foreground text-sm font-medium hover:bg-secondary/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
        >
          ← Voltar
        </button>
        <button
          onClick={next}
          className="px-7 py-2.5 rounded-full bg-gradient-to-r from-primary to-primary-glow text-primary-foreground text-sm font-medium shadow-elegant hover:scale-[1.02] transition-transform"
        >
          {stage === "intro" ? "Iniciar revelação" : stage === "panorama" ? "Reiniciar" : "Próximo →"}
        </button>
        <button
          onClick={restart}
          className="px-5 py-2.5 rounded-full text-muted-foreground text-sm hover:text-foreground transition-colors"
        >
          Reiniciar
        </button>
      </footer>
      <p className="text-center text-[10px] uppercase tracking-[0.3em] text-muted-foreground/60 pb-4">
        Use ← → ou espaço para navegar
      </p>
    </div>
  );
}

function BackdropDecor() {
  return (
    <>
      <div
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${mountainBg})`, opacity: 0.18 }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-background/70 via-background/80 to-background" />
      <div className="absolute -top-1/3 left-1/2 -translate-x-1/2 w-[900px] h-[900px] rounded-full bg-primary/10 blur-[160px]" />
      <div className="absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full bg-primary-glow/5 blur-[120px]" />
    </>
  );
}

function IntroStage() {
  return (
    <div className="text-center max-w-3xl animate-reveal-scale">
      <p className="text-xs uppercase tracking-[0.5em] text-primary mb-8">{"\n\n\n"}</p>
      <h1 className="font-display text-6xl md:text-8xl text-foreground leading-[1.05]">
        Ranking<br /><span className="text-primary">de Pontuação</span>.
      </h1>
      <p className="mt-10 text-lg text-muted-foreground whitespace-pre-wrap">
        {"\n"}
      </p>
    </div>
  );
}

function TeamStage({
  team, position, total, sub,
}: {
  team: { id: string; name: string; flag: string; points: number };
  position: number;
  total: number;
  sub: SubStage;
}) {
  const positionLabel = position === 1 ? "1º Lugar" : position === 2 ? "2º Lugar" : position === 3 ? "3º Lugar" : `${position}º Lugar`;
  const accent = position === 1 ? "text-gold" : position === 2 ? "text-silver" : position === 3 ? "text-bronze" : "text-primary";

  return (
    <div className="w-full max-w-5xl">
      {/* Stepper */}
      <div className="flex items-center justify-center gap-3 mb-12">
        {(["position","points","team"] as SubStage[]).map((s, i) => {
          const order: Record<SubStage, number> = { position: 0, points: 1, team: 2 };
          const active = order[s] <= order[sub];
          const labels = ["Posição", "Pontuação", "Equipe"];
          return (
            <div key={s} className="flex items-center gap-3">
              <div className={`w-2 h-2 rounded-full transition-all ${active ? "bg-primary scale-125" : "bg-border"}`} />
              <span className={`text-[10px] uppercase tracking-[0.3em] transition-colors ${active ? "text-foreground" : "text-muted-foreground/60"}`}>
                {labels[i]}
              </span>
              {i < 2 && <div className={`w-12 h-px ${active ? "bg-primary/50" : "bg-border"}`} />}
            </div>
          );
        })}
      </div>

      <div className="rounded-3xl bg-card/50 border border-border backdrop-blur-md shadow-card p-12 md:p-20 min-h-[420px] flex items-center justify-center">
        {sub === "position" && (
          <div className="text-center animate-reveal-scale">
            <p className="text-xs uppercase tracking-[0.5em] text-muted-foreground mb-6">Posição revelada</p>
            <p className={`font-display text-[10rem] md:text-[14rem] leading-none ${accent} animate-count-glow`}>
              {position}º
            </p>
            <p className="mt-4 font-display text-2xl text-foreground tracking-wide">{positionLabel}</p>
            <p className="mt-2 text-xs uppercase tracking-[0.3em] text-muted-foreground">de {total} equipes</p>
          </div>
        )}
        {sub === "points" && (
          <div className="text-center animate-reveal-scale">
            <p className={`text-xs uppercase tracking-[0.5em] mb-6 ${accent}`}>{positionLabel}</p>
            <p className="text-xs uppercase tracking-[0.5em] text-muted-foreground mb-2">Pontuação conquistada</p>
            <p className="font-display text-[8rem] md:text-[12rem] leading-none text-foreground animate-count-glow">
              {team.points.toLocaleString("pt-BR")}
            </p>
            <p className="mt-4 text-sm uppercase tracking-[0.4em] text-muted-foreground">pontos</p>
          </div>
        )}
        {sub === "team" && (
          <div className="text-center animate-reveal-scale flex flex-col items-center">
            <p className={`text-xs uppercase tracking-[0.5em] mb-2 ${accent}`}>{positionLabel} · {team.points.toLocaleString("pt-BR")} pts</p>
            <p className="text-xs uppercase tracking-[0.5em] text-muted-foreground mb-8">A equipe é</p>
            <div className="w-72 h-72 md:w-[28rem] md:h-[28rem] flex items-center justify-center animate-float-slow">
              <img src={team.flag} alt={`Bandeira ${cleanName(team.name)}`} className="max-w-full max-h-full object-contain drop-shadow-[0_10px_40px_rgba(0,0,0,0.5)]" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function PanoramaStage({ ranked }: { ranked: ReturnType<typeof rankedTeams> }) {
  const max = Math.max(...ranked.map((r) => r.points), 1);
  return (
    <div className="w-full max-w-6xl animate-reveal-up">
      <div className="text-center mb-20">
        <p className="text-sm uppercase tracking-[0.5em] text-primary">Pontuação Geral</p>
      </div>

      {/* Podium */}
      <div className="hidden md:flex items-end justify-center gap-6 mb-12 min-h-[26rem]">
        {[1, 0, 2].map((rIdx) => {
          const t = ranked[rIdx];
          if (!t) return null;
          const heights = [1, 0, 2].map((i) => (ranked[i]?.points ?? 0));
          const localMax = Math.max(...heights, 1);
          const h = 80 + (t.points / localMax) * 180;
          const place = ranked.findIndex(r => r.id === t.id) + 1;
          const tone = place === 1 ? "from-gold/80 to-gold/40" : place === 2 ? "from-silver/70 to-silver/30" : "from-bronze/80 to-bronze/40";
          return (
            <div key={t.id} className="flex flex-col items-center gap-3 w-44">
              <div className="w-16 h-16 flex items-center justify-center">
                <img src={t.flag} alt="" className="max-w-full max-h-full object-contain" />
              </div>
              <p className="font-display text-xl text-foreground">{cleanName(t.name)}</p>
              <p className="font-display text-2xl text-foreground">{t.points.toLocaleString("pt-BR")}</p>
              <div
                className={`w-full rounded-t-2xl bg-gradient-to-b ${tone} border border-border border-b-0 flex items-start justify-center pt-4`}
                style={{ height: `${h}px` }}
              >
                <span className="font-display text-3xl text-foreground">{place}º</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Full list */}
      <ul className="space-y-3 max-w-3xl mx-auto">
        {ranked.map((t, i) => (
          <li
            key={t.id}
            className="relative overflow-hidden rounded-2xl bg-card/60 border border-border backdrop-blur-sm animate-reveal-up"
            style={{ animationDelay: `${i * 100}ms` }}
          >
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-primary/25 to-transparent"
              style={{ width: `${(t.points / max) * 100}%` }}
            />
            <div className="relative flex items-center gap-5 p-4">
              <div className="w-10 text-center font-display text-2xl text-primary">{i + 1}º</div>
              <div className="w-12 h-12 flex items-center justify-center shrink-0">
                <img src={t.flag} alt="" className="max-w-full max-h-full object-contain" />
              </div>
              <p className="flex-1 font-display text-xl text-foreground">{cleanName(t.name)}</p>
              <div className="text-right">
                <p className="font-display text-2xl text-foreground">{t.points.toLocaleString("pt-BR")}</p>
                <p className="text-[10px] uppercase tracking-widest text-muted-foreground">pontos</p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
