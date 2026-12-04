import { createFileRoute, Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";
import { ChevronDown, ChevronUp, FileText, MessagesSquare } from "lucide-react";
import { PageShell } from "@/components/Shell";
import { Button } from "@/components/ui/button";
import { tickets } from "@/data/mock";

export const Route = createFileRoute("/ors")({
  head: () => ({ meta: [
    { title: "ORS 服务号 · 摇人吧" },
    { name: "description", content: "ORS 服务号产品版本、Release、工单、文档、参与人员与测试通知。" },
    { property: "og:title", content: "ORS 服务号 · 摇人吧" },
    { property: "og:description", content: "查看 ORS 服务号产品版本信息、关联工单与版本文档。" },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: OrsPage,
});

function OrsSection({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return <section className="surface-card overflow-hidden p-4">
    <div className="flex items-center justify-between gap-3 border-b border-border/70 pb-2.5">
      <h2 className="text-[14px] font-semibold">{title}</h2>{action}
    </div>
    <div className="mt-3">{children}</div>
  </section>;
}

function OrsPage() {
  const [collapsed, setCollapsed] = useState(true);
  const [kind, setKind] = useState<"需求" | "问题">("需求");
  const productTickets = tickets.filter((ticket) => ticket.project.includes("服务号"));
  const filtered = productTickets.filter((ticket) => kind === "需求" ? ticket.kind !== "问题" : ticket.kind === "问题");
  return <PageShell title="ORS 服务号" back>
    <div className="space-y-3">
      <section className="surface-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3">
          <MessagesSquare className="size-5 text-blue-2" />
          <div><div className="text-[11px] text-muted-foreground">当前查看版本</div><div className="text-[18px] font-bold">ORS 服务号</div></div>
        </div>
        <span className="rounded-full bg-blue-soft px-2 py-1 text-[11px] text-blue-2">版本待配置</span>
      </section>
      <OrsSection title="版本定制分支" action={<Button variant="ghost" size="icon" className="size-8" aria-label={collapsed ? "展开版本定制分支" : "折叠版本定制分支"} aria-expanded={!collapsed} onClick={() => setCollapsed((value) => !value)}>{collapsed ? <ChevronDown /> : <ChevronUp />}</Button>}>
        <div className="flex flex-wrap justify-between gap-2 text-[11.5px] text-muted-foreground"><span>base（公共版本）</span><span>暂无定制分支</span></div>
        {!collapsed && <div className="mt-2 rounded-lg bg-secondary/60 px-3 py-2 text-[12px] text-muted-foreground">暂无绑定项目与来源工单</div>}
      </OrsSection>
      <OrsSection title="Release 与版本 tip">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-lg border border-border/70 p-3"><h3 className="text-[12px] font-semibold">Release 说明</h3><p className="mt-2 text-[12px] text-muted-foreground">暂无 Release 说明</p></div>
          <div className="rounded-lg border border-border/70 p-3"><h3 className="text-[12px] font-semibold">版本 tip</h3><p className="mt-2 text-[12px] text-muted-foreground">暂无 tip</p></div>
        </div>
      </OrsSection>
      <OrsSection title="开发进度与工单">
        <div className="grid grid-cols-2 gap-1 rounded-lg bg-secondary/60 p-1">
          {(["需求", "问题"] as const).map((value) => <Button key={value} variant="ghost" size="sm" aria-pressed={kind === value} className={kind === value ? "bg-card text-blue-2 shadow-sm" : "text-muted-foreground"} onClick={() => setKind(value)}>{value === "问题" ? "Bug" : "需求"}单 {productTickets.filter((ticket) => value === "需求" ? ticket.kind !== "问题" : ticket.kind === "问题").length}</Button>)}
        </div>
        <ul className="mt-3 space-y-2">
          {filtered.map((ticket) => <li key={ticket.id}>
            <Link to="/tickets/$id" params={{ id: ticket.id }} className="block rounded-lg border border-blue-2/50 bg-card p-3 hover:bg-blue-soft/30">
              <div className="flex flex-wrap items-start justify-between gap-2 text-[12.5px]"><span className="min-w-0 flex-1 font-semibold"><span className="text-blue-2">{ticket.no}</span> {ticket.title}</span><span className="text-[11px] text-muted-foreground">{ticket.owner}</span></div>
              <div className="mt-2 flex flex-wrap justify-between gap-2 text-[11px] text-muted-foreground"><span>{ticket.project}</span><span>{ticket.status}</span></div>
            </Link>
          </li>)}
          {filtered.length === 0 && <li className="py-2 text-[12px] text-muted-foreground">暂无 Bug 工单</li>}
        </ul>
      </OrsSection>
      <OrsSection title="版本文档"><div className="space-y-2">{["产品文档", "技术方案文档", "Bug 记录文档"].map((title) => <div key={title} className="flex items-center justify-between gap-2 rounded-lg bg-secondary/60 px-3 py-2 text-[12px]"><span className="flex items-center gap-2"><FileText className="size-3.5 text-blue-2" />{title}</span><span className="text-muted-foreground">暂无文档</span></div>)}</div></OrsSection>
      <OrsSection title="功能拓扑图"><div className="flex min-h-24 items-center justify-center gap-2 rounded-lg border border-border/70 bg-secondary/40 text-[12px] text-muted-foreground"><MessagesSquare className="size-4" />暂无功能拓扑图</div></OrsSection>
      <OrsSection title="版本参与人员"><div className="space-y-2">{["负责人", "产品经理", "研发", "测试"].map((role) => <div key={role} className="flex gap-3 text-[12.5px]"><span className="w-16 text-muted-foreground">{role}</span><span className="text-muted-foreground">未配置</span></div>)}</div></OrsSection>
      <OrsSection title="自动化测试与通知"><div className="grid grid-cols-3 gap-2">{["通过", "失败", "跳过"].map((status) => <div key={status} className="rounded-lg bg-secondary/60 px-2 py-2 text-center"><div className="text-[15px] font-bold">—</div><div className="text-[10.5px] text-muted-foreground">AI 测试{status}</div></div>)}</div><p className="mt-3 text-[12px] text-muted-foreground">暂无打包、部署与测试通知</p></OrsSection>
    </div>
  </PageShell>;
}