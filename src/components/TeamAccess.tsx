import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { TEAM_ACCESS_KEY, useTeamAccess } from "@/hooks/use-team-access";
import { lovable } from "@/integrations/lovable";
import { supabase } from "@/integrations/supabase/client";

/** 登录 / 无权限提示；成员身份确认后由调用方显示正常内容。 */
export function TeamAccessNotice({ message }: { message: string }) {
  const access = useTeamAccess();
  const queryClient = useQueryClient();
  const signIn = useMutation({
    mutationFn: async (provider: "google" | "lovable") => {
      const result = await lovable.auth.signInWithOAuth(provider, {
        redirect_uri: `${window.location.origin}${window.location.pathname}`,
      });
      if (result.error) throw new Error("登录失败，请重试");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: TEAM_ACCESS_KEY }),
  });

  if (access.isPending) return <p className="py-3 text-[12px] text-muted-foreground">正在确认登录状态…</p>;
  if (access.isError) {
    return (
      <div className="space-y-2 py-2 text-[12px]">
        <p className="text-rose">登录状态确认失败，请重试</p>
        <Button size="sm" variant="outline" onClick={() => void access.refetch()}>重新确认</Button>
      </div>
    );
  }
  if (access.user) {
    return (
      <div className="space-y-2 py-2 text-[12px] leading-5">
        <p className="break-words text-muted-foreground">
          当前账号 <span className="break-all text-foreground">{access.user.email ?? access.name}</span> 不在团队成员名单中，请联系管理员添加。
        </p>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="outline" onClick={() => void access.refetch()}>重新确认</Button>
          <Button size="sm" variant="ghost" onClick={() => void supabase.auth.signOut()}>换个账号</Button>
        </div>
      </div>
    );
  }
  return (
    <div className="space-y-2 py-2">
      <p className="text-[12px] leading-5 text-muted-foreground">{message}</p>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="outline" disabled={signIn.isPending} onClick={() => signIn.mutate("lovable")}>
          <LovableMark />使用 Lovable 继续
        </Button>
        <Button size="sm" variant="outline" disabled={signIn.isPending} onClick={() => signIn.mutate("google")}>
          <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
          使用 Google 继续
        </Button>
      </div>
      {signIn.isError && <p className="text-[11px] text-rose">登录失败，请重试</p>}
    </div>
  );
}

/** 公开页面上的编辑入口：成员直接执行，其他人先看到登录提示。 */
export function useEditGate() {
  const access = useTeamAccess();
  const [open, setOpen] = useState(false);
  return {
    access,
    run: (action: () => void) => (access.canEdit ? action() : setOpen(true)),
    dialog: (
      <Dialog open={open && !access.canEdit} onOpenChange={setOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader className="text-left">
            <DialogTitle className="text-[15px]">需要团队成员权限</DialogTitle>
            <DialogDescription className="text-[12px]">只有团队成员可以编辑这里的内容。</DialogDescription>
          </DialogHeader>
          <TeamAccessNotice message="请先登录团队成员账号。" />
        </DialogContent>
      </Dialog>
    ),
  };
}
