CREATE TABLE public.team_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL UNIQUE CHECK (email = lower(btrim(email)) AND email ~ '^[^@[:space:]]+@[^@[:space:]]+$'),
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  created_at timestamptz NOT NULL DEFAULT now()
);
REVOKE ALL ON public.team_members FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.team_members TO authenticated;
GRANT ALL ON public.team_members TO service_role;
ALTER TABLE public.team_members ENABLE ROW LEVEL SECURITY;

-- The caller's own confirmed address; an unconfirmed sign-up never counts.
CREATE FUNCTION public.current_verified_email() RETURNS text
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT lower(u.email) FROM auth.users u
  WHERE u.id = (SELECT auth.uid()) AND u.email_confirmed_at IS NOT NULL
$$;

-- Both checks answer only for the caller, so accounts cannot probe each other.
CREATE FUNCTION public.is_team_member(_user_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT _user_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.team_members m WHERE m.email = public.current_verified_email()
  )
$$;
CREATE FUNCTION public.is_team_admin(_user_id uuid) RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT _user_id = (SELECT auth.uid()) AND EXISTS (
    SELECT 1 FROM public.team_members m WHERE m.email = public.current_verified_email() AND m.role = 'admin'
  )
$$;
REVOKE EXECUTE ON FUNCTION public.current_verified_email(), public.is_team_member(uuid), public.is_team_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.current_verified_email(), public.is_team_member(uuid), public.is_team_admin(uuid) TO authenticated, service_role;

CREATE POLICY "Members see themselves, admins see the team" ON public.team_members FOR SELECT TO authenticated
  USING (email = (SELECT public.current_verified_email()) OR (SELECT public.is_team_admin((SELECT auth.uid()))));
CREATE POLICY "Admins add team members" ON public.team_members FOR INSERT TO authenticated
  WITH CHECK ((SELECT public.is_team_admin((SELECT auth.uid()))));
CREATE POLICY "Admins remove other team members" ON public.team_members FOR DELETE TO authenticated
  USING ((SELECT public.is_team_admin((SELECT auth.uid()))) AND email <> (SELECT public.current_verified_email()));

-- First admin: the only registered account at the time of this migration.
INSERT INTO public.team_members (email, role)
SELECT lower(email), 'admin' FROM auth.users
WHERE id = '3e3d5be0-2303-4e67-8223-7617f840dbf4' AND email IS NOT NULL;

-- project_nodes
DROP POLICY "Public project nodes are readable" ON public.project_nodes;
DROP POLICY "Public project nodes are insertable" ON public.project_nodes;
DROP POLICY "Public project nodes are editable" ON public.project_nodes;
DROP POLICY "Public project nodes are deletable" ON public.project_nodes;
REVOKE ALL ON public.project_nodes FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_nodes TO authenticated;
CREATE POLICY "Team reads project nodes" ON public.project_nodes FOR SELECT TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team adds project nodes" ON public.project_nodes FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team edits project nodes" ON public.project_nodes FOR UPDATE TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team deletes project nodes" ON public.project_nodes FOR DELETE TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid()))));

-- project_node_marks
DROP POLICY "Public project node marks are readable" ON public.project_node_marks;
DROP POLICY "Public project node marks are insertable" ON public.project_node_marks;
DROP POLICY "Public project node marks are updatable" ON public.project_node_marks;
DROP POLICY "Public project node marks are deletable" ON public.project_node_marks;
REVOKE ALL ON public.project_node_marks FROM anon, authenticated;
GRANT SELECT, INSERT, DELETE ON public.project_node_marks TO authenticated;
CREATE POLICY "Team reads node marks" ON public.project_node_marks FOR SELECT TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team adds node marks" ON public.project_node_marks FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team removes node marks" ON public.project_node_marks FOR DELETE TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid()))));

-- project_node_changes: append-only history
DROP POLICY "Public project node changes are readable" ON public.project_node_changes;
DROP POLICY "Public project node changes are insertable" ON public.project_node_changes;
DROP POLICY "Public project node changes are updatable" ON public.project_node_changes;
DROP POLICY "Public project node changes are deletable" ON public.project_node_changes;
REVOKE ALL ON public.project_node_changes FROM anon, authenticated;
GRANT SELECT, INSERT ON public.project_node_changes TO authenticated;
CREATE POLICY "Team reads node changes" ON public.project_node_changes FOR SELECT TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team records node changes" ON public.project_node_changes FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_team_member((SELECT auth.uid()))));

-- USP tables: the product page is public to read, only the team writes
DROP POLICY "Public usp notes update" ON public.usp_version_notes;
DROP POLICY "Public usp notes delete" ON public.usp_version_notes;
DROP POLICY "Signed in users send usp tips" ON public.usp_version_notes;
REVOKE ALL ON public.usp_version_notes FROM anon, authenticated;
GRANT SELECT ON public.usp_version_notes TO anon, authenticated;
GRANT INSERT ON public.usp_version_notes TO authenticated;
CREATE POLICY "Team sends usp tips as themselves" ON public.usp_version_notes FOR INSERT TO authenticated
  WITH CHECK (author_id = (SELECT auth.uid()) AND (SELECT public.is_team_member((SELECT auth.uid()))));

DROP POLICY "Public usp members insert" ON public.usp_version_members;
DROP POLICY "Public usp members update" ON public.usp_version_members;
DROP POLICY "Public usp members delete" ON public.usp_version_members;
REVOKE ALL ON public.usp_version_members FROM anon, authenticated;
GRANT SELECT ON public.usp_version_members TO anon, authenticated;
GRANT INSERT, DELETE ON public.usp_version_members TO authenticated;
CREATE POLICY "Team adds usp members" ON public.usp_version_members FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team removes usp members" ON public.usp_version_members FOR DELETE TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid()))));

DROP POLICY "Public usp release insert" ON public.usp_version_release;
DROP POLICY "Public usp release update" ON public.usp_version_release;
DROP POLICY "Public usp release delete" ON public.usp_version_release;
REVOKE ALL ON public.usp_version_release FROM anon, authenticated;
GRANT SELECT ON public.usp_version_release TO anon, authenticated;
GRANT INSERT, UPDATE ON public.usp_version_release TO authenticated;
CREATE POLICY "Team adds usp release" ON public.usp_version_release FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team edits usp release" ON public.usp_version_release FOR UPDATE TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_team_member((SELECT auth.uid()))));

DROP POLICY "Public usp branches insert" ON public.usp_version_branches;
DROP POLICY "Public usp branches update" ON public.usp_version_branches;
DROP POLICY "Public usp branches delete" ON public.usp_version_branches;
REVOKE ALL ON public.usp_version_branches FROM anon, authenticated;
GRANT SELECT ON public.usp_version_branches TO anon, authenticated;
GRANT INSERT, UPDATE ON public.usp_version_branches TO authenticated;
CREATE POLICY "Team adds usp branches" ON public.usp_version_branches FOR INSERT TO authenticated WITH CHECK ((SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team edits usp branches" ON public.usp_version_branches FOR UPDATE TO authenticated USING ((SELECT public.is_team_member((SELECT auth.uid())))) WITH CHECK ((SELECT public.is_team_member((SELECT auth.uid()))));

-- project-files bucket
DROP POLICY "Public project files are readable" ON storage.objects;
DROP POLICY "Public project files are uploadable" ON storage.objects;
DROP POLICY "Public project files are editable" ON storage.objects;
DROP POLICY "Public project files are deletable" ON storage.objects;
CREATE POLICY "Team reads project files" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'project-files' AND (SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team uploads project files" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'project-files' AND (SELECT public.is_team_member((SELECT auth.uid()))));
CREATE POLICY "Team deletes project files" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'project-files' AND (SELECT public.is_team_member((SELECT auth.uid()))));