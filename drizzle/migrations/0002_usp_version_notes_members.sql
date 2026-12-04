CREATE TABLE public.usp_version_notes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL,
  content text NOT NULL DEFAULT '',
  author text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE public.usp_version_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  version text NOT NULL,
  role text NOT NULL,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX usp_version_notes_version_idx ON public.usp_version_notes (version, created_at DESC);
CREATE INDEX usp_version_members_version_idx ON public.usp_version_members (version);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.usp_version_notes TO anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.usp_version_members TO anon, authenticated;
GRANT ALL ON public.usp_version_notes TO service_role;
GRANT ALL ON public.usp_version_members TO service_role;
ALTER TABLE public.usp_version_notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.usp_version_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public usp notes read" ON public.usp_version_notes FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public usp notes insert" ON public.usp_version_notes FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public usp notes update" ON public.usp_version_notes FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Public usp notes delete" ON public.usp_version_notes FOR DELETE TO anon, authenticated USING (true);
CREATE POLICY "Public usp members read" ON public.usp_version_members FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY "Public usp members insert" ON public.usp_version_members FOR INSERT TO anon, authenticated WITH CHECK (true);
CREATE POLICY "Public usp members update" ON public.usp_version_members FOR UPDATE TO anon, authenticated USING (true) WITH CHECK (true);
CREATE POLICY "Public usp members delete" ON public.usp_version_members FOR DELETE TO anon, authenticated USING (true);