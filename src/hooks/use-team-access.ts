import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { tipSenderName } from "@/lib/usp-customization";

export const TEAM_ACCESS_KEY = ["team-access"] as const;

/** 当前登录账号与团队身份。这里只决定界面显示，真正的权限由数据库规则强制。 */
export function useTeamAccess() {
  const query = useQuery({
    queryKey: TEAM_ACCESS_KEY,
    queryFn: async () => {
      const { data: session } = await supabase.auth.getSession();
      if (!session.session) return { user: null, role: null };
      const { data } = await supabase.auth.getUser();
      const user = data.user;
      if (!user) return { user: null, role: null };
      const { data: row, error } = await supabase
        .from("team_members")
        .select("role")
        .eq("email", user.email?.toLowerCase() ?? "")
        .maybeSingle();
      if (error) throw error;
      return { user, role: row?.role ?? null };
    },
    retry: 1,
    staleTime: 60_000,
  });
  const user = query.data?.user ?? null;
  const role = query.data?.role ?? null;
  return {
    isPending: query.isPending,
    isError: query.isError,
    refetch: query.refetch,
    user,
    name: user ? tipSenderName(user) : "未登录",
    canEdit: role === "member" || role === "admin",
    isAdmin: role === "admin",
  };
}
