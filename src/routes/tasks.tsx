import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDownWideNarrow, ArrowUpNarrowWide, Search } from "lucide-react";
import { PageShell } from "@/components/Shell";
import { DemoAccountSwitcher } from "@/components/tasks/DemoAccountSwitcher";
import { RelationList, TicketCard } from "@/components/tasks/TaskCard";
import { clearFilters, TaskFilters, type SearchPatch } from "@/components/tasks/TaskFilters";
import { Button } from "@/components/ui/button";
import { demoAccounts } from "@/data/ticket-activity";
import { buildFlatRefs, buildRelationRows, parentIds, type RelationRow } from "@/lib/task-graph";
import { setAccount, setFollow, useNow, useTaskState, useTaskTickets } from "@/lib/task-store";
import {
  awaitsMyReview, canSeeAll, FILTER_KEYS, INVOLVED_TAGS, matchesTag, isPendingForMe, paginateGroups, parseTaskSearch,
  pinOverdueGroups, queryTickets, SORTS, VIEWS, type InvolvedTag, type SortKey, type TaskSearch, type View,
} from "@/lib/ticket-query";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/tasks")({
  validateSearch: (raw: Record<string, unknown>): TaskSearch => parseTaskSearch(raw),
  head: () => ({
    meta: [
      { title: "系统任务 · 摇人吧工单台" },
      { name: "description", content: "查看待我处理与我参与过的工单，按业务周期、工作分类和多种条件筛选排序。" },
      { property: "og:title", content: "系统任务 · 摇人吧工单台" },
      { property: "og:description", content: "查看待我处理与我参与过的工单，按业务周期、工作分类和多种条件筛选排序。" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Tasks,
});

function SearchBox({ value, onSearch }: { value: string; onSearch: (q: string) => void }) {
  const [text, setText] = useState(value);
  const sent = useRef(value);
  const submit = useRef(onSearch);
  submit.current = onSearch;

  // 外部改动（返回、清空）才回填，避免覆盖正在输入的内容
  useEffect(() => {
    if (value !== sent.current) setText(value);
    sent.current = value;
  }, [value]);
  useEffect(() => {
    if (text === sent.current) return;
    const timer = setTimeout(() => {
      sent.current = text;
      submit.current(text);
    }, 250);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <div className="surface-card flex items-center gap-2 px-4 py-3">
      <Search className="size-4 text-muted-foreground" />
      <input
        type="search"
        aria-label="搜索工单"
        placeholder="搜索工单号、标题或项目…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        className="w-full bg-transparent text-[13px] outline-none placeholder:text-muted-foreground"
      />
    </div>
  );
}

const toggleIn = (set: Set<string>, id: string) => {
  const next = new Set(set);
  if (!next.delete(id)) next.add(id);
  return next;
};

function Tasks() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const now = useNow();
  const tickets = useTaskTickets(now !== null);
  const { accountId } = useTaskState();
  const account = demoAccounts.find((item) => item.id === accountId) ?? demoAccounts[0];
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());

  const change = (patch: SearchPatch) =>
    void navigate({
      search: (prev) => parseTaskSearch({ ...prev, page: undefined, ...patch }),
      replace: true,
      resetScroll: false,
    });

  const { visible, view, tag, items, overdue } = useMemo(
    () => queryTickets(tickets, account, search, now ?? 0),
    [tickets, account, search, now],
  );
  const layout = search.layout ?? (view === "pending" ? "flat" : "relation");
  const awaitingReview = useMemo(
    () => new Set(view === "pending" ? items.filter((t) => awaitsMyReview(t, account.id)).map((t) => t.id) : []),
    [items, view, account],
  );

  const pages = useMemo(() => {
    if (layout === "flat") return paginateGroups(items.map((t) => [t]));
    const groups: RelationRow[][] = [];
    for (const row of buildRelationRows(visible, pinOverdueGroups(items, overdue), new Set())) {
      if (row.depth === 0) groups.push([]);
      groups[groups.length - 1]?.push(row);
    }
    const byId = new Map(items.map((t) => [t.id, t]));
    return paginateGroups(groups.map((group) => group.flatMap((row) => byId.get(row.ticket.id) ?? [])));
  }, [items, visible, overdue, layout]);
  const page = Math.min(search.page ?? 1, Math.max(1, pages.length));
  const pageItems = pages[page - 1] ?? [];
  const refs = useMemo(() => buildFlatRefs(visible, items), [visible, items]);
  const rows = layout === "relation" ? buildRelationRows(visible, pageItems, collapsed, items) : [];

  const followed = new Set(visible.filter((t) => t.followerIds.includes(account.id)).map((t) => t.id));
  const onFollow = (id: string) => setFollow(account.id, id, !followed.has(id));
  const viewCounts: Partial<Record<View, number>> = {
    pending: visible.filter((t) => isPendingForMe(t, account.id)).length,
    all: visible.length,
  };
  const views = (Object.keys(VIEWS) as View[]).filter((key) => key !== "all" || canSeeAll(account));
  const hasConditions = Boolean(search.q) || FILTER_KEYS.some((key) => search[key] !== undefined);
  const turnPage = (next: number) => {
    void navigate({ search: (prev) => parseTaskSearch({ ...prev, page: next }), resetScroll: false });
    window.scrollTo({ top: 0 });
  };

  return (
    <PageShell title="系统任务" right={<DemoAccountSwitcher account={account} onChange={(id) => { setAccount(id); change({}); }} />}>
      <SearchBox value={search.q ?? ""} onSearch={(q) => change({ q: q || undefined })} />

      <div role="group" aria-label="排序" className="mt-3 flex flex-wrap items-center gap-1.5">
        <span className="text-[12px] text-muted-foreground">排序</span>
        {(Object.entries(SORTS) as [SortKey, string][]).map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={(search.sort ?? "priority") === key}
            onClick={() => change({ sort: key })}
            className={cn(
              "min-h-8 rounded-full px-2.5 text-[12px] font-medium transition-colors",
              (search.sort ?? "priority") === key ? "bg-gray-soft text-foreground" : "bg-card text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
        <button
          type="button"
          aria-label={search.dir === "asc" ? "当前升序，切换为降序" : "当前降序，切换为升序"}
          onClick={() => change({ dir: search.dir === "asc" ? undefined : "asc" })}
          className="flex min-h-8 items-center gap-1 rounded-full bg-card px-2.5 text-[12px] font-medium text-muted-foreground"
        >
          {search.dir === "asc" ? <ArrowUpNarrowWide className="size-3.5" /> : <ArrowDownWideNarrow className="size-3.5" />}
          {search.dir === "asc" ? "升序" : "降序"}
        </button>
      </div>

      <div role="group" aria-label="视图" className="mt-3 flex flex-wrap gap-2">
        {views.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={view === key}
            onClick={() => change({ view: key === "pending" ? undefined : key, layout: undefined })}
            className={cn(
              "flex min-h-9 items-center gap-1.5 rounded-full px-3.5 text-[12.5px] font-medium transition-colors",
              view === key ? "bg-black text-white" : "bg-card text-muted-foreground",
            )}
          >
            {VIEWS[key]}
            {viewCounts[key] ? (
              <span className="rounded-full bg-primary px-1.5 text-[10px] font-bold leading-4 text-primary-foreground">{viewCounts[key]}</span>
            ) : null}
          </button>
        ))}
      </div>

      {view === "involved" ? (
        <div role="group" aria-label="参与关系" className="mt-2 flex flex-wrap gap-1.5">
          {(Object.entries(INVOLVED_TAGS) as [InvolvedTag, string][]).map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={tag === key}
              onClick={() => change({ tag: key === "handled" ? undefined : key })}
              className={cn(
                "min-h-8 rounded-full border px-2.5 text-[12px] font-medium transition-colors",
                tag === key ? "border-blue-2 bg-blue-soft text-blue-2" : "border-transparent bg-card text-muted-foreground",
              )}
            >
              {label} {visible.filter((t) => matchesTag(t, key, account)).length}
            </button>
          ))}
        </div>
      ) : null}

      <TaskFilters search={search} view={view} visible={visible} onChange={change} />

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <div className="inline-flex rounded-full bg-card p-0.5" role="group" aria-label="列表视图">
          {([["flat", "普通列表"], ["relation", "关系列表"]] as const).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={layout === value}
              onClick={() => change({ layout: value })}
              className={cn(
                "min-h-8 rounded-full px-3 text-[12px] font-medium transition-colors",
                layout === value ? "bg-gray-soft text-foreground" : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        {layout === "relation" ? (
          <div className="ml-auto flex gap-1">
            <button type="button" onClick={() => setCollapsed(new Set())} className="min-h-8 rounded-full bg-card px-3 text-[12px] text-muted-foreground">
              全部展开
            </button>
            <button type="button" onClick={() => setCollapsed(parentIds(visible))} className="min-h-8 rounded-full bg-card px-3 text-[12px] text-muted-foreground">
              全部折叠
            </button>
          </div>
        ) : null}
      </div>

      <p className="mt-2 text-[11.5px] text-muted-foreground" aria-live="polite">
        {now === null ? "正在加载工单…" : `共 ${items.length} 张工单`}
        {layout === "relation" ? "。按工单关系组织：缩进表示归属，↓ 表示前置 → 后置。" : ""}
      </p>

      {now !== null && items.length === 0 ? (
        <div className="surface-card mt-3 px-4 py-10 text-center text-[12.5px] text-muted-foreground">
          <p>没有符合条件的工单</p>
          {hasConditions ? (
            <Button size="sm" variant="outline" className="mt-3" onClick={() => change({ ...clearFilters, q: undefined })}>清除搜索和筛选</Button>
          ) : null}
        </div>
      ) : layout === "relation" ? (
        <RelationList
          rows={rows}
          collapsed={collapsed}
          onToggle={(id) => setCollapsed((current) => toggleIn(current, id))}
          followed={followed}
          onFollow={onFollow}
          overdue={overdue}
          awaitingReview={awaitingReview}
        />
      ) : (
        <div className="mt-4 space-y-4">
          {pageItems.map((t) => (
            <TicketCard
              key={t.id}
              t={t}
              dep={refs.get(t.id)}
              followed={followed.has(t.id)}
              onFollow={() => onFollow(t.id)}
              overdue={overdue.has(t.id)}
              awaitingReview={awaitingReview.has(t.id)}
            />
          ))}
        </div>
      )}

      {pages.length > 1 ? (
        <nav aria-label="分页" className="mt-4 flex items-center justify-center gap-3 text-[12px]">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => turnPage(page - 1)}>上一页</Button>
          <span className="tabular-nums text-muted-foreground">第 {page} / {pages.length} 页</span>
          <Button size="sm" variant="outline" disabled={page >= pages.length} onClick={() => turnPage(page + 1)}>下一页</Button>
        </nav>
      ) : null}
    </PageShell>
  );
}
