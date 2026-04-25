import bandeiraExcelencia from "@/assets/bandeira-excelencia.png";
import bandeiraForca from "@/assets/bandeira-forca.png";
import bandeiraSucesso from "@/assets/bandeira-sucesso.png";
import bandeiraVitoria from "@/assets/bandeira-vitoria.png";

export type TeamId = "excelencia" | "forca" | "sucesso" | "vitoria";

export interface Team {
  id: TeamId;
  name: string;
  flag: string;
}

export const TEAMS: Team[] = [
  { id: "excelencia", name: "EXCELÊNCIA(LUCAS)", flag: bandeiraExcelencia },
  { id: "forca", name: "FORÇA(MARCOS)", flag: bandeiraForca },
  { id: "sucesso", name: "SUCESSO(HIGOR)", flag: bandeiraSucesso },
  { id: "vitoria", name: "VITÓRIA(IVAN)", flag: bandeiraVitoria },
];

const STORAGE_KEY = "ranking_scores_v1";
const HISTORY_KEY = "ranking_history_v1";

export type Scores = Record<TeamId, number>;

export interface ActivityEntry {
  id: string;
  activity: string;
  points: number;
  date: string; // ISO
}

export type History = Record<TeamId, ActivityEntry[]>;

export const ZERO_SCORES: Scores = {
  excelencia: 0,
  forca: 0,
  sucesso: 0,
  vitoria: 0,
};

export const EMPTY_HISTORY: History = {
  excelencia: [],
  forca: [],
  sucesso: [],
  vitoria: [],
};

export function loadScores(): Scores {
  if (typeof window === "undefined") return { ...ZERO_SCORES };
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...ZERO_SCORES };
    const parsed = JSON.parse(raw) as Partial<Scores>;
    return { ...ZERO_SCORES, ...parsed };
  } catch {
    return { ...ZERO_SCORES };
  }
}

export function saveScores(scores: Scores) {
  if (typeof window === "undefined") return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(scores));
}

export function loadHistory(): History {
  if (typeof window === "undefined") return { ...EMPTY_HISTORY };
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return { excelencia: [], forca: [], sucesso: [], vitoria: [] };
    const parsed = JSON.parse(raw) as Partial<History>;
    return {
      excelencia: parsed.excelencia ?? [],
      forca: parsed.forca ?? [],
      sucesso: parsed.sucesso ?? [],
      vitoria: parsed.vitoria ?? [],
    };
  } catch {
    return { excelencia: [], forca: [], sucesso: [], vitoria: [] };
  }
}

export function saveHistory(history: History) {
  if (typeof window === "undefined") return;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export function rankedTeams(scores: Scores) {
  return TEAMS.map((t) => ({ ...t, points: scores[t.id] })).sort(
    (a, b) => b.points - a.points,
  );
}
