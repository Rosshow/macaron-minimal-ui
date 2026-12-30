<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Ticket relationships (parentId / dependsOn) are derived in src/lib/task-graph.ts, never from card position — keeps list layouts and tests in sync.
- USP branch ticket bindings use the shared ticket catalogue in src/lib/usp-customization.ts, including detail-page lookup, so every selectable ticket opens correctly.
- Version tip sender identity is assigned by a database trigger from verified auth claims and is immutable on updates; browser payloads omit identity fields to prevent impersonation.
- ORS has a separate product route and uses service-account tickets only; unconfigured version sections stay empty rather than reusing USP cloud records.
- Shared data is authorised by the `team_members` allowlist through `is_team_member(auth.uid())` in RLS (and in server functions that spend credits); never add `USING (true)` write policies or treat "signed in" as authorised, because sign-up is open to anyone.
