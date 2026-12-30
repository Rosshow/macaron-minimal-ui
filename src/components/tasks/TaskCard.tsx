import { Link } from "@tanstack/react-router";
import { ArrowDown, ArrowRight, Calendar, Minus, Plus, Star } from "lucide-react";
import { Avatar, AvatarStack } from "@/components/Bits";
import type { Ticket } from "@/data/mock";
import type { DepRef, RelationRow } from "@/lib/task-graph";
import { cn } from "@/lib/utils";

/** 状态文字色：唯一保留色彩的文本 */
const statusText: Record<Ticket["status"], string> = {
  新建: "text-blue-3",
  待处理: "text-blue-3",
  处理中: "text-blue-2",
  进行中: "text-blue-2",
  已解决: "text-blue-1",
  已关闭: "text-muted-foreground",
  已取消: "text-muted-foreground",
};

function DepRefLine({ t, dep }: { t: Ticket; dep: DepRef }) {
  const link = (x: Ticket) => (
    <Link
      to="/tickets/$id"
      params={{ id: x.id }}
      onClick={(e) => e.stopPropagation()}
      aria-label={`打开工单 ${x.no} ${x.title}`}
      className="relative z-10 -my-1 px-0.5 py-1 font-semibold text-primary hover:underline"
    >
      {x.no}
    </Link>
  );
  const dim = "text-muted-foreground/70";
  return (
    <span
      className="flex min-w-0 items-center gap-0.5 overflow-hidden whitespace-nowrap text-[11px] tabular-nums"
      aria-label="依赖关系"
    >
      {dep.prevMore ? <span className={dim}>…</span> : null}
      {dep.prev ? link(dep.prev) : null}
      {dep.prev || dep.prevMore ? <span className={dim}>→</span> : null}
      <span className="font-medium text-muted-foreground">{t.no}</span>
      {dep.next || dep.nextMore ? <span className={dim}>→</span> : null}
      {dep.next ? link(dep.next) : null}
      {dep.nextMore ? <span className={dim}>…</span> : null}
    </span>
  );
}

export type CardProps = {
  t: Ticket;
  dep?: DepRef | null | undefined;
  followed: boolean;
  onFollow: () => void;
  toggle?: { expanded: boolean; onToggle: () => void } | undefined;
  childSummary?: { done: number; total: number } | undefined;
  /** 仅「待我处理」：到期闪红光、待我审核标记 */
  overdue?: boolean | undefined;
  awaitingReview?: boolean | undefined;
};

export function TicketCard({ t, dep, followed, onFollow, toggle, childSummary, overdue, awaitingReview }: CardProps) {
  const priorityClasses: Record<Ticket["priority"], string> = {
    紧急: "bg-blue-1 text-white",
    高: "bg-blue-2 text-white",
    中: "bg-blue-3 text-foreground",
    低: "bg-blue-5 text-foreground",
  };

  return (
    <article className={cn("surface-card @container relative p-4 transition-transform duration-300 active:scale-[0.99]", overdue && "overdue-card")}>
      {overdue || awaitingReview ? (
        <div className="pointer-events-none absolute -top-2.5 left-4 z-10 flex gap-1.5 text-[10.5px] font-semibold leading-none">
          {overdue ? <span className="rounded-full bg-overdue px-2 py-1 text-white">已到期</span> : null}
          {awaitingReview ? <span className="rounded-full bg-blue-2 px-2 py-1 text-white">待我审核</span> : null}
        </div>
      ) : null}
      <div className="mb-2 grid grid-cols-2 items-center gap-x-2 gap-y-1 @min-[380px]:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
        <div className="order-1 flex items-center gap-2">
        {toggle ? (
          <button
            type="button"
            aria-expanded={toggle.expanded}
            aria-label={toggle.expanded ? `收起 ${t.no} 的子工单` : `展开 ${t.no} 的子工单`}
            onClick={(e) => {
              e.stopPropagation();
              toggle.onToggle();
            }}
            className="relative z-10 grid size-6 shrink-0 place-items-center rounded-md border border-border bg-card text-muted-foreground"
          >
            {toggle.expanded ? <Minus className="size-3.5" /> : <Plus className="size-3.5" />}
          </button>
        ) : null}
        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-full bg-secondary px-2.5 py-1 text-[11.5px] font-semibold",
            statusText[t.status],
          )}
        >
          {t.status}
        </span>
        <span
          className={cn(
            "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11.5px] font-medium",
            priorityClasses[t.priority],
          )}
        >
          {t.priority}
        </span>
        </div>
        <div className="order-3 col-span-2 flex min-w-0 justify-center @min-[380px]:order-2 @min-[380px]:col-span-1">
          {dep ? <DepRefLine t={t} dep={dep} /> : null}
        </div>
        <div className="order-2 flex min-w-0 items-center justify-end gap-2 @min-[380px]:order-3">
          <span className={cn("shrink-0 text-[11.5px] text-muted-foreground", dep && "hidden sm:inline")}>
            {t.kind}
          </span>
          <button
            type="button"
            aria-pressed={followed}
            aria-label={followed ? `取消关注 ${t.no}` : `关注 ${t.no}`}
            onClick={(e) => {
              e.stopPropagation();
              onFollow();
            }}
            className="relative z-10 -m-1 shrink-0 p-1 text-muted-foreground"
          >
            <Star className={cn("size-4", followed && "fill-current text-blue-2")} />
          </button>
        </div>
      </div>

      <h3 className="text-[19px] font-bold leading-tight tracking-tight text-foreground">
        <Link
          to="/tickets/$id"
          params={{ id: t.id }}
          className="after:absolute after:inset-0 after:rounded-[inherit] focus-visible:outline-none"
        >
          {t.title}
        </Link>
      </h3>

      <div className="mt-3 flex items-center gap-2">
        <Avatar name={t.reporter} plain size="md" className="bg-gray-light text-white" />
        <span className="text-[12px] font-medium text-foreground">{t.reporter}</span>

        <div className="mx-auto flex items-center gap-1.5">
          <AvatarStack names={t.participants} avatarClassName="bg-gray-soft text-muted-foreground ring-2 ring-card" />
          <ArrowRight className="size-3.5 text-muted-foreground" />
        </div>

        <span className="text-[12px] font-medium text-foreground">{t.owner}</span>
        <Avatar name={t.owner} plain size="md" className="bg-gray-light text-white" />
      </div>

      <div className="mt-3 flex items-center gap-2 border-t border-border/70 pt-2.5 text-[11px] text-muted-foreground">
        <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">{t.no}</span>
        <span className="truncate">{t.project}</span>
        {childSummary ? (
          <span className="shrink-0">
            子工单 {childSummary.done}/{childSummary.total} 已完成
          </span>
        ) : null}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          <Calendar className="size-3" />
          {t.date}
        </span>
      </div>
    </article>
  );
}

export function RelationList({
  rows,
  collapsed,
  onToggle,
  followed,
  onFollow,
  overdue,
  awaitingReview,
}: {
  rows: RelationRow[];
  collapsed: Set<string>;
  onToggle: (id: string) => void;
  followed: Set<string>;
  onFollow: (id: string) => void;
  overdue: Set<string>;
  awaitingReview: Set<string>;
}) {
  return (
    <div className="mt-1">
      {rows.map((r) => {
        const depth = Math.min(r.depth, 4);
        return (
          <div
            key={r.ticket.id}
            style={{ "--d": depth } as React.CSSProperties}
            className="pl-[calc(var(--d)*24px)] animate-in fade-in duration-200 motion-reduce:animate-none md:pl-[calc(var(--d)*36px)]"
          >
            {r.arrowFromPrev ? (
              <div className="flex h-5 items-center justify-center" aria-label="前置工单 → 后置工单">
                <ArrowDown className="size-3.5 text-muted-foreground/70" />
              </div>
            ) : (
              <div className="h-3" />
            )}
            <TicketCard
              t={r.ticket}
              dep={r.ref}
              followed={followed.has(r.ticket.id)}
              onFollow={() => onFollow(r.ticket.id)}
              overdue={overdue.has(r.ticket.id)}
              awaitingReview={awaitingReview.has(r.ticket.id)}
              toggle={
                r.childCount
                  ? { expanded: !collapsed.has(r.ticket.id), onToggle: () => onToggle(r.ticket.id) }
                  : undefined
              }
              childSummary={r.childCount ? { done: r.childDone, total: r.childCount } : undefined}
            />
          </div>
        );
      })}
    </div>
  );
}
