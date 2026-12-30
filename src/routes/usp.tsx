import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ChevronDown, ChevronUp, FileText, GitBranch, Minus, Pencil, Plus, RotateCcw, Sparkles } from "lucide-react";
import { PageShell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { branchTickets, normalizeBranchTicketIds, tipInsertPayload, tipSenderName } from "@/lib/usp-customization";
import topology from "@/assets/usp-topology.png.asset.json";
import { listVersions } from "@/lib/usp-version";
import { projectDetail, projects } from "@/data/mock";
import {
  uspAutoTest, uspDocs, uspMemberRoles, uspModules, uspNotices, uspRelease, uspTickets, uspModules2,
  type UspModule, type UspTicket,
} from "@/data/usp";

export const Route = createFileRoute("/usp")({
  head: () => ({
    meta: [
      { title: "USP 调度产品 · 摇人吧" },
      { name: "description", content: "USP 调度产品功能拓扑、版本发布、开发进度、文档与自动化测试通知。" },
      { property: "og:title", content: "USP 调度产品 · 摇人吧" },
      { property: "og:description", content: "USP 调度产品功能拓扑、版本发布、开发进度、文档与自动化测试通知。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: UspPage,
});

function Card({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="surface-card overflow-hidden p-4">
      <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-2.5">
        <h2 className="text-[14px] font-semibold">{title}</h2>
        {action}
      </div>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function UspPage() {
  const versions = useMemo(() => listVersions(new Date()), []);
  const current = versions.find((v) => v.status === "当前")?.version ?? versions[0]?.version ?? "0.0.0";
  const [version, setVersion] = useState(current);
  const status = versions.find((v) => v.version === version)?.status;
  const total = Math.round(uspTickets.reduce((s, t) => s + t.progress, 0) / uspTickets.length);

  return (
    <PageShell title="USP 调度产品" back>
      <div className="space-y-3">
        <section className="surface-card relative isolate overflow-hidden">
          {status === "当前" && (
            <div
              role="progressbar"
              aria-label="当前版本开发进度"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={total}
              className="pointer-events-none absolute inset-y-0 left-0 -z-10 bg-primary/20"
              style={{ width: `${total}%` }}
            />
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="shrink-0">
            <div className="text-[11px] text-muted-foreground">当前查看版本</div>
            <div className="flex items-baseline gap-3">
              <span className="text-[18px] font-bold tabular-nums">v{version}</span>
              {status === "当前" && <span className="text-[12px] font-semibold text-blue-1 tabular-nums">开发进度 {total}%</span>}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {status && (
              <span className="rounded-full bg-blue-soft px-2 py-0.5 text-[11px] font-semibold text-blue-2">{status}</span>
            )}
            <select
              aria-label="选择版本"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="h-9 rounded-lg border border-border bg-card px-2 text-[12.5px]"
            >
              {versions.map((v) => (
                <option key={v.version} value={v.version}>
                  v{v.version}{v.status !== "历史" ? `（${v.status}）` : ""}
                </option>
              ))}
            </select>
          </div>
          </div>
        </section>
        <VersionBranches key={version} version={version} />
        <ReleaseCard key={`release-${version}`} version={version} />
        <ProgressCard />
        <Card title="版本文档">
          <div className="space-y-3">
            {uspDocs.map((g) => (
              <div key={g.group}>
                <div className="text-[12px] font-semibold">{g.group}</div>
                <div className="mt-1.5 space-y-1.5">
                  {g.items.map((d) => (
                    <div key={d} className="flex items-center gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-[12.5px]">
                      <FileText className="size-3.5 text-blue-2" />{d}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
        <TopologyCard />
        <Card title="自动化测试与通知">
          <div className="grid grid-cols-3 gap-2">
            {([["通过", uspAutoTest.passed], ["失败", uspAutoTest.failed], ["跳过", uspAutoTest.skipped]] as const).map(([l, n]) => (
              <div key={l} className="rounded-lg bg-secondary/60 px-2 py-2 text-center">
                <div className="text-[15px] font-bold tabular-nums">{n}</div>
                <div className="text-[10.5px] text-muted-foreground">AI 测试{l}</div>
              </div>
            ))}
          </div>
          <ul className="mt-3 space-y-2">
            {uspNotices.map((n, i) => (
              <li key={i} className="flex items-start gap-2 rounded-xl border border-border/70 p-2.5 text-[12px]">
                <span className="shrink-0 rounded-md bg-blue-soft px-1.5 py-0.5 text-[11px] font-semibold text-blue-2">{n.kind}</span>
                <div className="min-w-0 flex-1">
                  <div>{n.text}</div>
                  <div className="mt-0.5 text-[11px] text-muted-foreground">{n.time} · {n.status}</div>
                </div>
              </li>
            ))}
          </ul>
        </Card>
        <MembersCard version={version} />
      </div>
    </PageShell>
  );
}

function TopologyCard() {
  const [zoom, setZoom] = useState(1);
  const [mod, setMod] = useState<UspModule | null>(null);
  return (
    <Card
      title="功能拓扑图"
      action={
        <div className="flex items-center gap-1">
          <Button size="icon" variant="secondary" className="size-7" aria-label="缩小" onClick={() => setZoom((z) => Math.max(0.5, z - 0.1))}><Minus className="size-3.5" /></Button>
          <span className="w-10 text-center text-[11px] tabular-nums">{Math.round(zoom * 100)}%</span>
          <Button size="icon" variant="secondary" className="size-7" aria-label="放大" onClick={() => setZoom((z) => Math.min(2, z + 0.1))}><Plus className="size-3.5" /></Button>
          <Button size="icon" variant="secondary" className="size-7" aria-label="复位" onClick={() => setZoom(1)}><RotateCcw className="size-3.5" /></Button>
        </div>
      }
    >
      <div className="overflow-auto rounded-xl border border-border/70 bg-secondary/40">
        <img src={topology.url} alt="USP 功能拓扑图" style={{ width: `${zoom * 100}%`, maxWidth: "none" }} />
      </div>
      <div className="mt-3 text-[11px] text-muted-foreground">点击模块查看功能描述</div>
      <div className="mt-1.5 flex flex-wrap gap-1.5">
        {uspModules.map((m) => (
          <button key={m.name} onClick={() => setMod(m)} className="rounded-lg border border-blue-2/40 bg-card px-2 py-1 text-[11.5px] text-blue-2">
            {m.name}
          </button>
        ))}
      </div>
      <Sheet open={!!mod} onOpenChange={(o) => !o && setMod(null)}>
        <SheetContent side="bottom" className="rounded-t-2xl">
          <SheetHeader><SheetTitle>{mod?.name}</SheetTitle></SheetHeader>
          <div className="space-y-2 px-4 pb-6 text-[13px]">
            <div className="text-muted-foreground">所属分组：{mod?.group} · 版本 {mod?.version}</div>
            <p className="leading-6">{mod?.desc}</p>
          </div>
        </SheetContent>
      </Sheet>
    </Card>
  );
}

type UspVersionBranch = {
  id: string;
  version: string;
  name: string;
  project_code: string;
  project_name: string;
  ticket_ids: string[];
};

const BRANCHES_COLLAPSE_KEY = "usp:branches-collapsed";

const branchProjects = [
  ...projects,
  ...(projects.some((p) => p.code === projectDetail.code) ? [] : [{ name: projectDetail.name, code: projectDetail.code }]),
];

function TicketBindingPicker({ ids, onChange }: { ids: string[]; onChange: (ids: string[]) => void }) {
  const [search, setSearch] = useState("");
  const matches = branchTickets.filter((ticket) => `${ticket.no} ${ticket.title} ${ticket.project}`.toLowerCase().includes(search.toLowerCase().trim()));
  return (
    <fieldset className="mt-3 min-w-0">
      <legend className="text-[12px] font-medium">绑定来源工单（{ids.length}）</legend>
      <input aria-label="搜索来源工单" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索工单号、标题或项目" className="mt-2 h-9 w-full min-w-0 rounded-lg border border-border bg-card px-2 text-[12px]" />
      <div className="mt-2 max-h-48 space-y-1 overflow-y-auto">
        {matches.map((ticket) => (
          <label key={ticket.id} className="flex cursor-pointer items-start gap-2 rounded-lg bg-secondary/40 px-2 py-2 text-[12px]">
            <input type="checkbox" checked={ids.includes(ticket.id)} onChange={(event) => onChange(event.target.checked ? [...ids, ticket.id] : ids.filter((id) => id !== ticket.id))} className="mt-1 shrink-0 accent-primary" />
            <span className="min-w-0 break-words"><span className="font-medium text-blue-2">{ticket.no}</span> {ticket.title}<span className="block text-[11px] text-muted-foreground">{ticket.project}</span></span>
          </label>
        ))}
        {matches.length === 0 && <p className="py-2 text-[12px] text-muted-foreground">没有匹配的工单</p>}
      </div>
    </fieldset>
  );
}

function VersionBranches({ version }: { version: string }) {
  const qc = useQueryClient();
  const [branchId, setBranchId] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [projectCode, setProjectCode] = useState("");
  const [collapsed, setCollapsed] = useState(true);
  const [ticketIds, setTicketIds] = useState<string[]>([]);
  const [editingBindings, setEditingBindings] = useState(false);
  const [bindingIds, setBindingIds] = useState<string[]>([]);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(BRANCHES_COLLAPSE_KEY);
      if (stored !== null) setCollapsed(stored === "1");
    } catch {
      /* 读不到本地记录时保持默认折叠 */
    }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(BRANCHES_COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      /* 本地存储不可用时只影响下次打开的默认状态 */
    }
  }, [collapsed]);

  const branches = useQuery({
    queryKey: ["usp_version_branches", version],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("usp_version_branches")
        .select("id, version, name, project_code, project_name, ticket_ids")
        .eq("version", version)
        .order("created_at")
        .limit(100);
      if (error) throw error;
      return data as UspVersionBranch[];
    },
  });
  const selected = (branches.data ?? []).find((branch) => branch.id === branchId);
  const count = (branches.data ?? []).length;
  const create = useMutation({
    mutationFn: async () => {
      const project = branchProjects.find((item) => item.code === projectCode);
      if (!project || !name.trim()) throw new Error("请填写分支名称并选择绑定项目");
      const { data, error } = await supabase
        .from("usp_version_branches")
        .insert({
          version,
          name: name.trim(),
          project_code: project.code,
          project_name: project.name,
          ticket_ids: normalizeBranchTicketIds(ticketIds),
        })
        .select("id")
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: (data) => {
      setBranchId(data.id);
      setName("");
      setProjectCode("");
      setTicketIds([]);
      setAdding(false);
      qc.invalidateQueries({ queryKey: ["usp_version_branches", version] });
    },
  });
  const saveBindings = useMutation({
    mutationFn: async () => {
      if (!selected) throw new Error("请选择分支");
      const { data, error } = await supabase.from("usp_version_branches")
        .update({ ticket_ids: normalizeBranchTicketIds(bindingIds) })
        .eq("id", selected.id).eq("version", version).select("id").single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => { setEditingBindings(false); qc.invalidateQueries({ queryKey: ["usp_version_branches", version] }); },
  });

  return (
    <Card
      title="版本定制分支"
      action={
        <div className="flex items-center gap-1">
          {!adding && (
            <Button
              size="sm"
              variant="secondary"
              className="gap-1.5"
              onClick={() => { setCollapsed(false); setAdding(true); create.reset(); }}
            >
              <Plus className="size-3.5" />新增分支
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            className="size-8 px-0"
            onClick={() => setCollapsed((v) => !v)}
            aria-label={collapsed ? "展开版本定制分支" : "折叠版本定制分支"}
            aria-expanded={!collapsed}
          >
            {collapsed ? <ChevronDown className="size-4" /> : <ChevronUp className="size-4" />}
          </Button>
        </div>
      }
    >
      {collapsed ? (
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
          <span className="text-muted-foreground">固定版本 <span className="font-semibold text-foreground">v{version}</span></span>
          <span className="text-muted-foreground">
            {count > 0 ? `定制分支 ${count}` : "暂无定制分支"} · 当前 {selected ? selected.name : "base（公共版本）"}
          </span>
        </div>
      ) : (
        <>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
        <span className="text-muted-foreground">固定版本 <span className="font-semibold text-foreground">v{version}</span></span>
        <span className="rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">不合入 base</span>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <GitBranch className="size-4 shrink-0 text-blue-2" />
        <select
          aria-label="选择版本分支"
          value={branchId}
          onChange={(event) => { setBranchId(event.target.value); setEditingBindings(false); saveBindings.reset(); }}
          className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-card px-2 text-[12.5px]"
        >
          <option value="">base（公共版本）</option>
          {(branches.data ?? []).map((branch) => (
            <option key={branch.id} value={branch.id}>{branch.name} · {branch.project_name}</option>
          ))}
        </select>
      </div>
      {branches.isError && <div className="mt-2 text-[11px] text-rose">分支加载失败，请刷新后重试</div>}
      {selected ? (
        <div className="mt-2 rounded-xl border border-blue-2/30 bg-blue-soft/40 p-3 text-[12px]">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-blue-2">{selected.name}</span>
            <span className="rounded-full bg-card px-2 py-0.5 text-[10.5px] text-muted-foreground">项目定制</span>
          </div>
          <div className="mt-1.5 flex items-start gap-2">
            <span className="shrink-0 text-muted-foreground">绑定项目</span>
            <Link to="/projects/$id" params={{ id: selected.project_code }} className="min-w-0 font-medium text-blue-2 underline-offset-2 hover:underline">
              {selected.project_name}（{selected.project_code}）
            </Link>
          </div>
          <div className="mt-3 flex items-center justify-between gap-2">
            <span className="text-muted-foreground">来源工单（{selected.ticket_ids.length}）</span>
            {!editingBindings && <Button size="sm" variant="ghost" className="h-7 gap-1 px-2" onClick={() => { setBindingIds(selected.ticket_ids); setEditingBindings(true); saveBindings.reset(); }}><Pencil className="size-3" />绑定工单</Button>}
          </div>
          {editingBindings ? (
            <>
              <TicketBindingPicker ids={bindingIds} onChange={setBindingIds} />
              {saveBindings.isError && <p className="mt-2 text-[11px] text-rose">保存失败，请重试</p>}
              <div className="mt-2 flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setEditingBindings(false)}>取消</Button>
                <Button size="sm" disabled={saveBindings.isPending} onClick={() => saveBindings.mutate()}>保存绑定</Button>
              </div>
            </>
          ) : (
            <div className="mt-1 space-y-1">
              {selected.ticket_ids.map((id) => {
                const ticket = branchTickets.find((item) => item.id === id);
                return ticket ? <Link key={id} to="/tickets/$id" params={{ id }} className="block break-words text-blue-2 hover:underline">{ticket.no} {ticket.title}</Link> : <span key={id} className="block text-muted-foreground">工单已不可用</span>;
              })}
              {selected.ticket_ids.length === 0 && <span className="text-[11px] text-muted-foreground">暂无绑定工单</span>}
            </div>
          )}
        </div>
      ) : (
        <div className="mt-2 rounded-lg bg-secondary/60 px-3 py-2 text-[11.5px] text-muted-foreground">
          当前为公共 base，所有定制分支都不会修改或合入这里。
        </div>
      )}
      {adding && (
        <div className="mt-3 rounded-xl border border-border/70 p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              aria-label="分支名称"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="分支名称，如：华东现场定制"
              className="h-9 min-w-0 rounded-lg border border-border bg-card px-2 text-[12.5px]"
            />
            <select
              aria-label="绑定项目"
              value={projectCode}
              onChange={(event) => setProjectCode(event.target.value)}
              className="h-9 min-w-0 rounded-lg border border-border bg-card px-2 text-[12.5px]"
            >
              <option value="">请选择绑定项目</option>
              {branchProjects.map((project) => <option key={project.code} value={project.code}>{project.name}（{project.code}）</option>)}
            </select>
          </div>
          <TicketBindingPicker ids={ticketIds} onChange={setTicketIds} />
          {create.isError && <div className="mt-2 text-[11px] text-rose">创建失败，请检查名称是否重复后重试</div>}
          <div className="mt-2 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => { setAdding(false); create.reset(); }}>取消</Button>
            <Button size="sm" disabled={!name.trim() || !projectCode || create.isPending} onClick={() => create.mutate()}>
              {create.isPending ? "创建中…" : "创建分支"}
            </Button>
          </div>
        </div>
      )}
      <p className="mt-2 text-[11px] leading-5 text-muted-foreground">
        分支关联项目与来源工单，不合入 base；Release、版本 tip、开发进度、文档和人员仍显示该固定版本的公共内容。
      </p>
        </>
      )}
    </Card>
  );
}

function useVersionRows<T>(table: "usp_version_notes" | "usp_version_members", version: string) {
  return useQuery({
    queryKey: [table, version],
    queryFn: async () => {
      const { data, error } = await supabase.from(table).select("*").eq("version", version).order("created_at").limit(200);
      if (error) throw error;
      return data as T[];
    },
  });
}

function ReleaseCard({ version }: { version: string }) {
  const qc = useQueryClient();
  const currentUser = useQuery({
    queryKey: ["usp-tip-current-user"],
    queryFn: async () => {
      const { data } = await supabase.auth.getUser();
      return data.user;
    },
    retry: false,
    staleTime: 0,
  });
  const author = currentUser.data ? tipSenderName(currentUser.data) : "未登录";
  const signIn = useMutation({
    mutationFn: async (provider: "google" | "lovable") => {
      const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: `${window.location.origin}/usp` });
      if (result.error) throw new Error("登录失败，请重试");
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["usp-tip-current-user"] }),
  });
  const notes = useVersionRows<{ id: string; content: string; author: string; module: string }>("usp_version_notes", version);
  const release = useQuery({
    queryKey: ["usp_version_release", version],
    queryFn: async () => {
      const { data, error } = await supabase.from("usp_version_release").select("*").eq("version", version).maybeSingle();
      if (error) throw error;
      return data as { content: string } | null;
    },
  });
  const saved = release.data?.content ?? null;
  const lines = (saved ?? uspRelease.join("\n")).split("\n").map((s) => s.trim()).filter(Boolean);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const save = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("usp_version_release").upsert(
        { version, content: draft.trim(), updated_at: new Date().toISOString() },
        { onConflict: "version" },
      );
      if (error) throw error;
    },
    onSuccess: () => {
      setEditing(false);
      qc.invalidateQueries({ queryKey: ["usp_version_release", version] });
    },
  });
  const startEdit = () => { setDraft((saved ?? uspRelease.join("\n")).trim()); setEditing(true); save.reset(); };
  const [text, setText] = useState("");
  const [tipModule, setTipModule] = useState<string>(uspModules2[0]);
  const add = useMutation({
    mutationFn: async () => {
      const { data: identity } = await supabase.auth.getUser();
      if (!identity.user) throw new Error("请先登录后发送版本 tip");
      const { error } = await supabase.from("usp_version_notes").insert(tipInsertPayload({ version, content: text, module: tipModule }));
      if (error) throw error;
    },
    onSuccess: () => { setText(""); qc.invalidateQueries({ queryKey: ["usp_version_notes", version] }); },
  });
  return (
    <Card title="Release 与版本 tip">
      <div className="grid gap-3 md:grid-cols-2">
        <div className="rounded-xl border border-border/70 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[12px] font-semibold">
              <Sparkles className="size-3.5 text-blue-2" />Release 说明
              {!release.isPending && (
                <span className={`rounded px-1.5 text-[10.5px] ${saved === null ? "bg-blue-soft text-blue-2" : "bg-secondary text-muted-foreground"}`}>{saved === null ? "AI 生成" : "已编辑"}</span>
              )}
            </div>
            {!editing && (
              <Button size="sm" variant="ghost" className="h-7 gap-1 px-2 text-[12px]" onClick={startEdit}>
                <Pencil className="size-3.5" />编辑
              </Button>
            )}
          </div>
          {editing ? (
            <div className="mt-2">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                rows={6}
                placeholder="每行一条 Release 说明…"
                className="w-full rounded-lg border border-border bg-card p-2 text-[12.5px] leading-5 outline-none focus:border-primary"
              />
              {save.isError && <div className="mt-1 text-[11px] text-rose">保存失败，请重试</div>}
              <div className="mt-2 flex justify-end gap-2">
                <Button size="sm" variant="ghost" onClick={() => setEditing(false)}>取消</Button>
                <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>保存</Button>
              </div>
            </div>
          ) : (
            <ul className="mt-2 list-disc space-y-1 pl-4 text-[12px] leading-5">
              {lines.map((r, i) => <li key={`${i}-${r}`}>{r}</li>)}
              {lines.length === 0 && <li className="list-none text-muted-foreground">暂无 Release 说明</li>}
            </ul>
          )}
        </div>
        <div className="rounded-xl border border-border/70 p-3">
          <div className="text-[12px] font-semibold">版本 tip</div>
          <ul className="mt-2 space-y-1.5 text-[12px] leading-5">
            {(notes.data ?? []).map((n) => <li key={n.id} className="rounded-lg bg-secondary/60 px-2 py-1.5">
                <div>{n.content}</div>
                <div className="mt-1 flex items-center gap-1 text-[11px] text-muted-foreground">
                  {n.module && <span className="rounded bg-card px-1.5 py-0.5 text-[10.5px] text-foreground">{n.module}</span>}
                  <span>{n.author || "未署名"}</span>
                </div>
              </li>)}
            {notes.data?.length === 0 && <li className="text-muted-foreground">暂无 tip</li>}
          </ul>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select aria-label="负责模块" value={tipModule} onChange={(e) => setTipModule(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-2 text-[12.5px]">
              {uspModules2.map((m) => <option key={m}>{m}</option>)}
            </select>
            <span className="min-w-0 break-all text-[12px] text-muted-foreground">发送人：<span aria-label="当前 tip 发送人" className="text-foreground">{currentUser.isPending ? "确认中…" : author}</span></span>
          </div>
          {!currentUser.isPending && !currentUser.data && (
            <div className="mt-2 flex flex-wrap gap-2">
              <Button size="sm" variant="outline" disabled={signIn.isPending} onClick={() => signIn.mutate("lovable")}><LovableMark />使用 Lovable 继续</Button>
              <Button size="sm" variant="outline" disabled={signIn.isPending} onClick={() => signIn.mutate("google")}>
                <svg aria-hidden="true" className="size-[18px]" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>
                使用 Google 继续
              </Button>
            </div>
          )}
          {signIn.isError && <p className="mt-2 text-[11px] text-rose">登录失败，请重试</p>}
          {add.isError && <p className="mt-2 text-[11px] text-rose">发送失败，请确认已登录后重试</p>}
          <div className="mt-2 flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} placeholder="写一条版本 tip…" className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-card px-2 text-[12.5px]" />
            <Button size="sm" disabled={!text.trim() || !currentUser.data || add.isPending} onClick={() => add.mutate()}>添加</Button>
          </div>
        </div>
      </div>
    </Card>
  );
}

function ProgressCard() {
  const [kind, setKind] = useState<UspTicket["kind"]>("需求");
  const list = uspTickets.filter((t) => t.kind === kind);
  const byId = new Map(uspTickets.map((t) => [t.id, t]));
  const depth = (t: UspTicket): number => (t.parentId && byId.get(t.parentId) ? 1 + depth(byId.get(t.parentId)!) : 0);
  return (
    <Card title="开发进度与工单">
      <div className="grid grid-cols-2 gap-1 rounded-lg bg-secondary/60 p-1">
        {(["需求", "Bug"] as const).map((k) => (
          <button key={k} onClick={() => setKind(k)} className={`rounded-md py-1.5 text-[12px] font-semibold ${kind === k ? "bg-card text-blue-2 shadow-sm" : "text-muted-foreground"}`}>
            {k}单 {uspTickets.filter((t) => t.kind === k).length}
          </button>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-lilac" />父子</span>
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-apricot" />前置</span>
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-mint" />后置</span>
        <span className="inline-flex items-center gap-1"><span className="size-2 rounded-full bg-sky" />关联</span>
      </div>
      <ul className="mt-2 space-y-2">
        {list.map((t) => {
          const refs: { label: string; cls: string }[] = [
            ...(t.parentId && byId.get(t.parentId) ? [{ label: `父 ${byId.get(t.parentId)!.no}`, cls: "bg-lilac-soft text-lilac" }] : []),
            ...(t.dependsOn ?? []).map((d) => ({ label: `← 前置 ${byId.get(d)?.no}`, cls: "bg-apricot-soft text-apricot" })),
            ...uspTickets.filter((o) => o.dependsOn?.includes(t.id)).map((o) => ({ label: `后置 ${o.no} →`, cls: "bg-mint-soft text-mint" })),
            ...(t.relatedIds ?? []).map((r) => ({ label: `↔ 关联 ${byId.get(r)?.no}`, cls: "bg-sky-soft text-sky" })),
          ];
          const d = depth(t);
          const done = t.progress >= 100;
          return (
            <li key={t.id} style={{ paddingLeft: d * 24 }} className="relative">
              {d > 0 && <span aria-hidden className="absolute top-0 bottom-0 w-0.5 rounded bg-lilac/50" style={{ left: d * 24 - 12 }} />}
              <div className={`rounded-xl border bg-card p-3 shadow-xs ${t.kind === "Bug" ? "border-rose/60" : "border-blue-2/50"}`}>
                {refs.length > 0 && (
                  <div className="mb-1.5 flex flex-wrap justify-center gap-1">
                    {refs.map((r) => <span key={r.label} className={`rounded-full px-2 py-0.5 text-[10.5px] font-medium ${r.cls}`}>{r.label}</span>)}
                  </div>
                )}
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-[12.5px]">
                  <span className="min-w-0 font-semibold"><span className="text-blue-2">{t.no}</span> {t.title}</span>
                  <span className="shrink-0 text-[11px] text-muted-foreground"><span className="mr-1 rounded bg-secondary px-1.5 py-0.5 text-[10.5px] text-foreground">{t.module}</span>{t.owner}</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Progress value={t.progress} className="h-1.5 flex-1" />
                  <span className={`w-9 text-right text-[11px] tabular-nums ${done ? "font-semibold text-mint" : ""}`}>{t.progress}%</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function MembersCard({ version }: { version: string }) {
  const qc = useQueryClient();
  const members = useVersionRows<{ id: string; role: string; name: string; module: string }>("usp_version_members", version);
  const [editing, setEditing] = useState(false);
  const [role, setRole] = useState<string>(uspMemberRoles[0]);
  const [name, setName] = useState("");
  const [module, setModule] = useState<string>(uspModules2[0]);
  const refresh = () => qc.invalidateQueries({ queryKey: ["usp_version_members", version] });
  const add = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("usp_version_members").insert({ version, role, name: name.trim(), module });
      if (error) throw error;
    },
    onSuccess: () => { setName(""); refresh(); },
  });
  const remove = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("usp_version_members").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: refresh,
  });
  return (
    <Card
      title="版本参与人员"
      action={<Button size="sm" variant="secondary" className="gap-1.5" onClick={() => setEditing((e) => !e)}><Pencil className="size-3.5" />{editing ? "完成" : "编辑"}</Button>}
    >
      <div className="space-y-2">
        {uspMemberRoles.map((r) => {
          const people = (members.data ?? []).filter((m) => m.role === r);
          return (
            <div key={r} className="flex items-start gap-3 text-[12.5px]">
              <span className="w-16 shrink-0 text-muted-foreground">{r}</span>
              <div className="flex flex-wrap gap-1.5">
                {people.length === 0 && <span className="text-muted-foreground">未配置</span>}
                {people.map((p) => (
                  <span key={p.id} className="inline-flex items-center gap-1 rounded-full bg-blue-soft px-2 py-0.5 text-blue-2">
                    {p.module && <span className="rounded bg-card px-1 text-[10.5px] text-muted-foreground">{p.module}</span>}
                    {p.name}
                    {editing && <button aria-label={`移除${p.name}`} onClick={() => remove.mutate(p.id)}>×</button>}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
      {editing && (
        <div className="mt-3 flex flex-wrap gap-2">
          <select aria-label="角色" value={role} onChange={(e) => setRole(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-2 text-[12.5px]">
            {uspMemberRoles.map((r) => <option key={r}>{r}</option>)}
          </select>
          <select aria-label="开发模块" value={module} onChange={(e) => setModule(e.target.value)} className="h-9 rounded-lg border border-border bg-card px-2 text-[12.5px]">
            {uspModules2.map((m) => <option key={m}>{m}</option>)}
          </select>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="姓名" className="h-9 min-w-0 flex-1 rounded-lg border border-border bg-card px-2 text-[12.5px]" />
          <Button size="sm" disabled={!name.trim() || add.isPending} onClick={() => add.mutate()}>添加</Button>
        </div>
      )}
    </Card>
  );
}
