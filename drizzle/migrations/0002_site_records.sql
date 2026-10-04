CREATE TABLE public.site_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id uuid NOT NULL,
  collection text NOT NULL,
  data jsonb NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX site_records_project_idx ON public.site_records(project_id, collection, created_at DESC);
GRANT SELECT, DELETE ON public.site_records TO authenticated;
GRANT ALL ON public.site_records TO service_role;
ALTER TABLE public.site_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Owners read their site records" ON public.site_records FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Owners delete their site records" ON public.site_records FOR DELETE TO authenticated USING (auth.uid() = user_id);