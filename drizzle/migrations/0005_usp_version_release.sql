CREATE TABLE public.usp_version_release (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL UNIQUE,
  content text NOT NULL DEFAULT '',
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.usp_version_release TO anon, authenticated;
GRANT ALL ON public.usp_version_release TO service_role;
ALTER TABLE public.usp_version_release ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public usp release read" ON public.usp_version_release FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public usp release insert" ON public.usp_version_release FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public usp release update" ON public.usp_version_release FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Public usp release delete" ON public.usp_version_release FOR DELETE TO anon, authenticated USING (true);