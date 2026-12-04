CREATE TABLE public.usp_version_branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL,
  name text NOT NULL CHECK (length(trim(name)) > 0),
  project_code text NOT NULL CHECK (length(trim(project_code)) > 0),
  project_name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (version, name)
);
CREATE INDEX usp_version_branches_version_idx ON public.usp_version_branches (version, created_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.usp_version_branches TO anon, authenticated;
GRANT ALL ON public.usp_version_branches TO service_role;
ALTER TABLE public.usp_version_branches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public usp branches read" ON public.usp_version_branches FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public usp branches insert" ON public.usp_version_branches FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public usp branches update" ON public.usp_version_branches FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Public usp branches delete" ON public.usp_version_branches FOR DELETE TO anon, authenticated USING (true);