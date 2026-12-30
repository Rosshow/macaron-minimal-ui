import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { PageShell } from "@/components/Shell";
import { TeamAccessNotice } from "@/components/TeamAccess";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useTeamAccess } from "@/hooks/use-team-access";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/team")({
  head: () => ({
    meta: [
      { title: "团队成员 · 摇人吧" },
      { name: "description", content: "管理可以查看项目信息、编辑项目与 USP 数据的团队成员账号。" },
      { property: "og:title", content: "团队成员 · 摇人吧" },
      { property: "og:description", content: "管理可以查看项目信息、编辑项目与 USP 数据的团队成员账号。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TeamPage,
});

const roleNames: Record<string, string> = { admin: "管理员", member: "成员" };

function TeamPage() {
  const access = useTeamAccess();
  return (
    <PageShell title="团队成员" back>
      <div className="space-y-3">
        {access.canEdit ? (
          <section className="surface-card flex items-center justify-between gap-3 p-4">
            <div className="min-w-0 text-[12.5px]">
              <div className="text-muted-foreground">当前账号</div>
              <div className="break-all font-semibold">{access.user?.email ?? access.name}（{access.isAdmin ? "管理员" : "成员"}）</div>
            </div>
            <Button size="sm" variant="outline" className="shrink-0" onClick={() => void supabase.auth.signOut()}>退出登录</Button>
          </section>
        ) : (
          <section className="surface-card p-4"><TeamAccessNotice message="请先登录管理员账号。" /></section>
        )}
        {access.isAdmin ? <MemberList ownEmail={access.user?.email?.toLowerCase() ?? ""} /> : null}
        {access.canEdit && !access.isAdmin ? (
          <p className="surface-card p-4 text-[12px] text-muted-foreground">只有管理员可以添加或移除成员。</p>
        ) : null}
      </div>
    </PageShell>
  );
}

function MemberList({ ownEmail }: { ownEmail: string }) {
  const queryClient = useQueryClient();
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("member");
  const members = useQuery({
    queryKey: ["team-members"],
    queryFn: async () => {
      const { data, error } = await supabase.from("team_members").select("id, email, role").order("created_at").order("id").limit(500);
      if (error) throw error;
      return data;
    },
  });
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["team-members"] });
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("team_members").insert({ email: email.trim().toLowerCase(), role });
      if (error) throw new Error(error.code === "23505" ? "该邮箱已在名单中" : "添加失败，请检查邮箱后重试");
    },
    onSuccess: () => { setEmail(""); setRole("member"); void refresh(); },
    onError: (error) => toast.error(error.message),
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { data, error } = await supabase.from("team_members").delete().eq("id", id).select("id");
      if (error || data.length === 0) throw new Error("移除失败，请重试");
    },
    onSuccess: refresh,
    onError: (error) => toast.error(error.message),
  });

  return (
    <section className="surface-card p-4">
      <h2 className="border-b border-border/70 pb-2.5 text-[14px] font-semibold">成员名单</h2>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={(event) => { event.preventDefault(); add.mutate(); }}>
        <Input type="email" required aria-label="成员邮箱" placeholder="成员的登录邮箱" value={email} onChange={(event) => setEmail(event.target.value)} className="min-w-48 flex-1" />
        <select aria-label="成员角色" value={role} onChange={(event) => setRole(event.target.value)} className="h-9 rounded-lg border border-border bg-card px-2 text-[12.5px]">
          <option value="member">成员</option>
          <option value="admin">管理员</option>
        </select>
        <Button type="submit" className="h-9" disabled={!email.trim() || add.isPending}>添加</Button>
      </form>
      <p className="mt-2 text-[11px] leading-5 text-muted-foreground">对方用这个邮箱登录后即可查看和编辑，管理员还可以管理这份名单。</p>
      {members.isPending ? <p className="mt-3 text-[12px] text-muted-foreground">正在加载名单…</p> : null}
      {members.isError ? <p className="mt-3 text-[12px] text-rose">名单加载失败，请刷新后重试</p> : null}
      <ul className="mt-3 space-y-2">
        {(members.data ?? []).map((member) => (
          <li key={member.id} className="flex min-h-11 items-center gap-2 rounded-lg bg-secondary/60 px-3 py-1.5 text-[12.5px]">
            <span className="min-w-0 flex-1 break-all">{member.email}</span>
            <span className="shrink-0 text-muted-foreground">{roleNames[member.role] ?? member.role}</span>
            {member.email === ownEmail ? null : (
              <Button size="sm" variant="ghost" className="shrink-0 text-destructive" aria-label={`移除${member.email}`} disabled={remove.isPending}
                onClick={() => { if (window.confirm(`移除“${member.email}”？对方将无法再查看项目信息或编辑。`)) remove.mutate(member.id); }}>
                移除
              </Button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
