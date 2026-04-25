-- Team scores: one row per team, identified by stable text id
CREATE TABLE public.team_scores (
  team_id TEXT PRIMARY KEY,
  points INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Seed the four teams
INSERT INTO public.team_scores (team_id, points) VALUES
  ('excelencia', 0),
  ('forca', 0),
  ('sucesso', 0),
  ('vitoria', 0);

-- Activity log: append-only history of point changes
CREATE TABLE public.activity_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id TEXT NOT NULL REFERENCES public.team_scores(team_id) ON DELETE CASCADE,
  activity TEXT NOT NULL,
  points INTEGER NOT NULL,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX activity_log_team_id_created_at_idx
  ON public.activity_log (team_id, created_at DESC);

-- Enable RLS
ALTER TABLE public.team_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_log ENABLE ROW LEVEL SECURITY;

-- team_scores: public read, authenticated write
CREATE POLICY "Anyone can view team scores"
  ON public.team_scores FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can update team scores"
  ON public.team_scores FOR UPDATE
  TO authenticated
  USING (true) WITH CHECK (true);

CREATE POLICY "Authenticated users can insert team scores"
  ON public.team_scores FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- activity_log: public read, authenticated write
CREATE POLICY "Anyone can view activity log"
  ON public.activity_log FOR SELECT
  USING (true);

CREATE POLICY "Authenticated users can insert activities"
  ON public.activity_log FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = created_by);

CREATE POLICY "Authenticated users can delete activities"
  ON public.activity_log FOR DELETE
  TO authenticated
  USING (true);

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.team_scores;
ALTER PUBLICATION supabase_realtime ADD TABLE public.activity_log;
ALTER TABLE public.team_scores REPLICA IDENTITY FULL;
ALTER TABLE public.activity_log REPLICA IDENTITY FULL;