import bandeiraExcelencia from "@/assets/bandeira-excelencia.png";
import bandeiraForca from "@/assets/bandeira-forca.png";
import bandeiraSucesso from "@/assets/bandeira-sucesso.png";
import bandeiraVitoria from "@/assets/bandeira-vitoria.png";
import { supabase } from "@/integrations/supabase/client";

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

const VALID_IDS: TeamId[] = ["excelencia", "forca", "sucesso", "vitoria"];

export async function fetchScores(): Promise<Scores> {
  const { data, error } = await supabase.from("team_scores").select("team_id, points");
  if (error) throw error;
  const next = { ...ZERO_SCORES };
  for (const row of data ?? []) {
    if (VALID_IDS.includes(row.team_id as TeamId)) {
      next[row.team_id as TeamId] = row.points;
    }
  }
  return next;
}

export async function fetchHistory(): Promise<History> {
  const { data, error } = await supabase
    .from("activity_log")
    .select("id, team_id, activity, points, created_at")
    .order("created_at", { ascending: false });
  if (error) throw error;
  const next: History = { excelencia: [], forca: [], sucesso: [], vitoria: [] };
  for (const row of data ?? []) {
    if (!VALID_IDS.includes(row.team_id as TeamId)) continue;
    next[row.team_id as TeamId].push({
      id: row.id,
      activity: row.activity,
      points: row.points,
      date: row.created_at,
    });
  }
  return next;
}

export async function setTeamScore(teamId: TeamId, points: number): Promise<void> {
  const { error } = await supabase
    .from("team_scores")
    .update({ points, updated_at: new Date().toISOString() })
    .eq("team_id", teamId);
  if (error) throw error;
}

export async function logActivity(entries: { teamId: TeamId; activity: string; points: number }[]): Promise<void> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) throw new Error("Usuário não autenticado");

  // Insert all entries
  const rows = entries.map((e) => ({
    team_id: e.teamId,
    activity: e.activity,
    points: e.points,
    created_by: userId,
  }));
  const { error: insErr } = await supabase.from("activity_log").insert(rows);
  if (insErr) throw insErr;

  // Update totals
  const grouped = new Map<TeamId, number>();
  for (const e of entries) {
    grouped.set(e.teamId, (grouped.get(e.teamId) ?? 0) + e.points);
  }
  for (const [teamId, delta] of grouped) {
    const { data: cur, error: selErr } = await supabase
      .from("team_scores").select("points").eq("team_id", teamId).single();
    if (selErr) throw selErr;
    const newPoints = (cur?.points ?? 0) + delta;
    const { error: updErr } = await supabase
      .from("team_scores")
      .update({ points: newPoints, updated_at: new Date().toISOString() })
      .eq("team_id", teamId);
    if (updErr) throw updErr;
  }
}

export async function deleteActivity(entryId: string, teamId: TeamId, points: number): Promise<void> {
  const { error: delErr } = await supabase.from("activity_log").delete().eq("id", entryId);
  if (delErr) throw delErr;
  const { data: cur, error: selErr } = await supabase
    .from("team_scores").select("points").eq("team_id", teamId).single();
  if (selErr) throw selErr;
  const newPoints = (cur?.points ?? 0) - points;
  const { error: updErr } = await supabase
    .from("team_scores")
    .update({ points: newPoints, updated_at: new Date().toISOString() })
    .eq("team_id", teamId);
  if (updErr) throw updErr;
}

export async function resetAll(): Promise<void> {
  const { error: delErr } = await supabase.from("activity_log").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (delErr) throw delErr;
  for (const id of VALID_IDS) {
    const { error } = await supabase
      .from("team_scores")
      .update({ points: 0, updated_at: new Date().toISOString() })
      .eq("team_id", id);
    if (error) throw error;
  }
}

export function rankedTeams(scores: Scores) {
  return TEAMS.map((t) => ({ ...t, points: scores[t.id] })).sort(
    (a, b) => b.points - a.points,
  );
}

// Subscribe to realtime changes on both tables; callback fires after any change.
export function subscribeToChanges(onChange: () => void) {
  const channel = supabase
    .channel("ranking-changes")
    .on("postgres_changes", { event: "*", schema: "public", table: "team_scores" }, onChange)
    .on("postgres_changes", { event: "*", schema: "public", table: "activity_log" }, onChange)
    .subscribe();
  return () => {
    supabase.removeChannel(channel);
  };
}

// JSON backup helpers
export interface BackupBundle {
  version: 1;
  exportedAt: string;
  scores: Scores;
  history: History;
}

export async function exportBackup(): Promise<BackupBundle> {
  const [scores, history] = await Promise.all([fetchScores(), fetchHistory()]);
  return { version: 1, exportedAt: new Date().toISOString(), scores, history };
}

export async function importBackup(bundle: BackupBundle): Promise<void> {
  const { data: userData } = await supabase.auth.getUser();
  const userId = userData.user?.id;
  if (!userId) throw new Error("Usuário não autenticado");

  // Wipe current activity log
  const { error: delErr } = await supabase.from("activity_log").delete().neq("id", "00000000-0000-0000-0000-000000000000");
  if (delErr) throw delErr;

  // Reinsert history
  const rows: { team_id: string; activity: string; points: number; created_by: string; created_at: string }[] = [];
  for (const id of VALID_IDS) {
    for (const e of bundle.history[id] ?? []) {
      rows.push({
        team_id: id, activity: e.activity, points: e.points,
        created_by: userId, created_at: e.date,
      });
    }
  }
  if (rows.length > 0) {
    const { error } = await supabase.from("activity_log").insert(rows);
    if (error) throw error;
  }

  // Set totals
  for (const id of VALID_IDS) {
    const { error } = await supabase
      .from("team_scores")
      .update({ points: bundle.scores[id] ?? 0, updated_at: new Date().toISOString() })
      .eq("team_id", id);
    if (error) throw error;
  }
}
