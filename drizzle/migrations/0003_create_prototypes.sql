CREATE TABLE public.prototypes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  prototype_name text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  configuration jsonb NOT NULL DEFAULT '{}'::jsonb,
  generated_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.prototypes TO authenticated;
GRANT ALL ON public.prototypes TO service_role;
ALTER TABLE public.prototypes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users read own prototypes" ON public.prototypes FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users insert own prototypes" ON public.prototypes FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users update own prototypes" ON public.prototypes FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users delete own prototypes" ON public.prototypes FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE UNIQUE INDEX prototypes_one_demo_per_user ON public.prototypes(user_id) WHERE is_demo = true;
CREATE INDEX prototypes_user_updated_at_idx ON public.prototypes(user_id, updated_at DESC);
CREATE TRIGGER prototypes_touch_updated_at BEFORE UPDATE ON public.prototypes FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();