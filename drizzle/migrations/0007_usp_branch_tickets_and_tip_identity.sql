ALTER TABLE public.usp_version_branches ADD COLUMN ticket_ids text[] NOT NULL DEFAULT '{}';
ALTER TABLE public.usp_version_notes ADD COLUMN author_id uuid;
CREATE FUNCTION public.set_usp_tip_identity() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NULL THEN RAISE EXCEPTION '请先登录后发送版本 tip'; END IF;
    NEW.author_id := auth.uid();
    NEW.author := COALESCE(NULLIF(btrim(auth.jwt()->'user_metadata'->>'full_name'), ''), NULLIF(btrim(auth.jwt()->'user_metadata'->>'name'), ''), NULLIF(btrim(auth.jwt()->>'email'), ''), '用户 ' || left(auth.uid()::text, 8));
  ELSIF NEW.author IS DISTINCT FROM OLD.author OR NEW.author_id IS DISTINCT FROM OLD.author_id THEN
    RAISE EXCEPTION '版本 tip 的发送人不可修改';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER usp_tip_identity BEFORE INSERT OR UPDATE ON public.usp_version_notes FOR EACH ROW EXECUTE FUNCTION public.set_usp_tip_identity();
DROP POLICY "Public usp notes insert" ON public.usp_version_notes;
CREATE POLICY "Signed in users send usp tips" ON public.usp_version_notes FOR INSERT TO authenticated WITH CHECK (author_id = (select auth.uid()));
REVOKE INSERT ON public.usp_version_notes FROM anon;
GRANT INSERT ON public.usp_version_notes TO authenticated;