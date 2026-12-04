import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, RefreshCw, FolderKanban, Database, FileBarChart, MoreHorizontal, Cpu, Bell, LayoutGrid, MessagesSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/Shell";
import { Donut, Stat, Avatar, Legend } from "@/components/Bits";
import { MonthBars } from "@/components/MonthBars";
import { ticketStatusSegments, projectMonthly, projectYears, projects } from "@/data/mock";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "后台管理 · 工单与项目看板" },
      { name: "description", content: "工单状态监测与跨项目看板：总量、待处理、解决率与项目阶段分布一览。" },
      { property: "og:title", content: "后台管理 · 工单与项目看板" },
      { property: "og:description", content: "工单状态监测与跨项目看板：总量、待处理、解决率与项目阶段分布一览。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Admin,
});


function SectionTitle({ title, to, action }: { title: string; to?: string; action?: string }) {
  return (
    <div className="mb-2 mt-6 flex items-center gap-2 px-1">
      <span className="h-4 w-1 rounded-full bg-blue-3" />
      <h2 className="text-[14px] font-bold">{title}</h2>
      {to ? (
        <Link
          to={to}
          className="ml-auto flex items-center text-[12px] text-muted-foreground transition-colors hover:text-foreground"
        >
          {action ?? "查看明细"} <ChevronRight className="size-3.5" />
        </Link>
      ) : null}
    </div>
  );
}

function WelcomeHeader() {
  return (
    <section className="mb-2 flex items-center justify-between px-1">
      <div className="flex items-center gap-3">
        <Avatar name="管" tone="blue-3" className="size-11 text-[15px]" />
        <div>
          <div className="text-[13px] leading-tight text-muted-foreground">Hello,</div>
          <div className="text-[17px] font-bold leading-tight tracking-tight text-foreground">
            管理员
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          type="button"
          aria-label="通知"
          className="relative grid size-10 place-items-center rounded-full border border-border/70 bg-card text-muted-foreground transition-colors hover:text-foreground"
        >
          <Bell className="size-[18px]" />
          <span className="absolute right-2 top-2 size-2 rounded-full bg-blue-2" />
        </button>
        <button
          type="button"
          aria-label="菜单"
          className="grid size-10 place-items-center rounded-full border border-border/70 bg-card text-muted-foreground transition-colors hover:text-foreground"
        >
          <LayoutGrid className="size-[18px]" />
        </button>
      </div>
    </section>
  );
}

const ticketTotal = ticketStatusSegments.reduce((s, x) => s + x.value, 0);

function Admin() {
  return (
    <PageShell title="后台管理">
      <WelcomeHeader />
      <SectionTitle title="工单状态监测" to="/tasks" />
      <section className="surface-card p-4">
        <div className="flex items-center gap-4">
          <Donut
            segments={ticketStatusSegments.map((s) => ({ value: s.value, tone: s.tone }))}
            size={140}
            thickness={20}
            gap={3}
            centerValue={ticketTotal}
            centerLabel="工单总数"
          />
          <Legend
            items={ticketStatusSegments.map((s) => ({
              label: s.label,
              value: s.value,
              tone: s.tone,
              percent: Math.round((s.value / (ticketTotal || 1)) * 100),
            }))}
          />
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2 border-t border-border/70 pt-3">
          <Stat value={ticketTotal} label="总工单数" tone="blue-1" />
          <Stat value={24} label="待处理" tone="blue-2" />
          <Stat value={0} label="超时工单" tone="blue-3" />
          <Stat value="6%" label="解决率" tone="blue-4" />
        </div>
      </section>

      <SectionTitle title="跨项目看板" to="/projects" />
      <section className="surface-card p-4">
        <div className="flex items-center">
          <h3 className="text-[13px] font-semibold text-muted-foreground">调度项目看板</h3>
          <button className="ml-auto flex items-center gap-1 rounded-full bg-blue-soft px-3 py-1.5 text-[11.5px] font-medium text-blue-2">
            <RefreshCw className="size-3.5" /> 同步最新数据
          </button>
        </div>

        <MonthBars data={projectMonthly} years={projectYears} className="mt-3" />

        <div className="mt-4 grid grid-cols-4 gap-2 border-t border-border/70 pt-3">
          <Stat value={106} label="项目总数" tone="blue-1" />
          <Stat value={0} label="本月新增" tone="blue-2" />
          <Stat value={0} label="风险项目" tone="blue-3" />
          <Stat value={3} label="对接人缺省" tone="blue-4" />
        </div>

        <h3 className="mt-5 text-[13px] font-semibold text-muted-foreground">产品页面</h3>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Button asChild variant="secondary" className="h-auto min-h-20 min-w-0 flex-col gap-2 whitespace-normal bg-blue-soft px-2 py-3 text-center text-blue-2 hover:bg-blue-soft/70">
            <Link to="/usp"><Cpu className="size-5" /><span className="text-[12.5px]">USP 调度产品</span></Link>
          </Button>
          <Button asChild variant="secondary" className="h-auto min-h-20 min-w-0 flex-col gap-2 whitespace-normal bg-blue-soft px-2 py-3 text-center text-blue-2 hover:bg-blue-soft/70">
            <Link to="/ors"><MessagesSquare className="size-5" /><span className="text-[12.5px]">ORS 服务号</span></Link>
          </Button>
        </div>
      </section>

      <SectionTitle title="更多功能" />
      <section className="grid grid-cols-4 gap-2">
        {[
          { label: "项目管理", icon: FolderKanban, to: "/projects/auth/$id", params: { id: projects[0]?.code ?? "" }, tone: "blue-1" },
          { label: "数据管理", icon: Database, to: "/data", tone: "blue-2" },
          { label: "日报周报", icon: FileBarChart, to: "/reports", tone: "blue-3" },
          { label: "其他", icon: MoreHorizontal, to: "/other", tone: "blue-4" },
        ].map(({ label, icon: Icon, to, params, tone }) => (
          <Link key={label} to={to} params={params as never} className="surface-card flex flex-col items-center gap-2 py-4">
            <span
              className="grid size-10 place-items-center rounded-2xl"
              style={{
                background: `color-mix(in oklab, var(--${tone}) 12%, var(--card))`,
                color: `var(--${tone})`,
              }}
            >
              <Icon className="size-4.5" />
            </span>
            <span className="text-[11.5px] text-muted-foreground">{label}</span>
          </Link>
        ))}
      </section>
    </PageShell>
  );
}
