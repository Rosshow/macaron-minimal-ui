DROP POLICY "Public usp notes read" ON public.usp_version_notes;
DROP POLICY "Public usp members read" ON public.usp_version_members;
REVOKE ALL ON public.usp_version_notes, public.usp_version_members FROM anon;
CREATE POLICY "Team reads usp tips" ON public.usp_version_notes FOR SELECT TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team reads usp members" ON public.usp_version_members FOR SELECT TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid()))));