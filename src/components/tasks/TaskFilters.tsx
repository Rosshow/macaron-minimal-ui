import { useState } from "react";
import { ChevronDown, ChevronUp, SlidersHorizontal, X } from "lucide-react";
import type { TaskTicket } from "@/data/ticket-activity";
import {
  FILTER_KEYS, KINDS, PERIODS, PRIORITIES, PRODUCT_KINDS, RELEVANCE, STATUSES, WORKS, type TaskSearch, type View,
} from "@/lib/ticket-query";
import { cn } from "@/lib/utils";

export type SearchPatch = { [K in keyof TaskSearch]?: TaskSearch[K] | undefined };
type Option = readonly [value: string | undefined, label: string];
type Props = { search: TaskSearch; view: View; visible: TaskTicket[]; onChange: (patch: SearchPatch) => void };

const options = (map: Record<string, string>, anyLabel: string): Option[] => [[undefined, anyLabel], ...Object.entries(map)];

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "min-h-8 rounded-full px-3 py-1 text-[12px] font-medium transition-colors",
        active ? "bg-blue-soft text-blue-2" : "bg-card text-muted-foreground",
      )}
    >
      {children}
    </button>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div role="group" aria-label={label} className="flex items-start gap-2">
      <span className="w-14 shrink-0 pt-2 text-[11.5px] text-muted-foreground">{label}</span>
      <div className="flex min-w-0 flex-1 flex-wrap gap-1.5">{children}</div>
    </div>
  );
}

const fieldClass = "h-9 w-full min-w-0 rounded-lg border border-border bg-card px-2 text-[12px] outline-none focus:border-primary";

function peopleOptions(tickets: TaskTicket[], pick: (t: TaskTicket) => readonly [string, string]): [string, string][] {
  const byId = new Map(tickets.map(pick));
  const names = [...byId.values()];
  // 同名账号带上编号区分
  return [...byId].map(([id, name]) => [id, names.filter((n) => n === name).length > 1 ? `${name}（${id.slice(2)}）` : name]);
}

const ownerOptions = (tickets: TaskTicket[]) => peopleOptions(tickets, (t) => [t.ownerId, t.owner]);
const creatorOptions = (tickets: TaskTicket[]) => peopleOptions(tickets, (t) => [t.reporterId, t.reporter]);

const DATE_ROWS = [
  ["创建时间", "createdFrom", "createdTo"],
  ["解决时间", "resolvedFrom", "resolvedTo"],
  ["关单时间", "closedFrom", "closedTo"],
] as const;

function activeConditions({ search, view, visible }: Omit<Props, "onChange">): { label: string; clear: SearchPatch }[] {
  const out: { label: string; clear: SearchPatch }[] = [];
  if (search.period) out.push({ label: `业务周期：${PERIODS[search.period]}`, clear: { period: undefined } });
  if (search.work) out.push({ label: `工作分类：${WORKS[search.work]}`, clear: { work: undefined, sub: undefined } });
  if (search.sub) out.push({ label: PRODUCT_KINDS[search.sub], clear: { sub: undefined } });
  if (search.rel && view === "all") out.push({ label: RELEVANCE[search.rel], clear: { rel: undefined } });
  for (const [key, name] of [["status", "状态"], ["kind", "类型"], ["priority", "优先级"]] as const) {
    const list = search[key];
    for (const value of list ?? []) {
      const rest = list?.filter((item) => item !== value);
      out.push({ label: `${name}：${value}`, clear: { [key]: rest?.length ? rest : undefined } });
    }
  }
  if (search.project) out.push({ label: `项目：${search.project}`, clear: { project: undefined } });
  const nameOf = (list: [string, string][], id: string) => list.find(([value]) => value === id)?.[1] ?? "无匹配人员";
  if (search.owner) out.push({ label: `处理人：${nameOf(ownerOptions(visible), search.owner)}`, clear: { owner: undefined } });
  if (search.creator) out.push({ label: `创建人：${nameOf(creatorOptions(visible), search.creator)}`, clear: { creator: undefined } });
  for (const [name, from, to] of DATE_ROWS) {
    if (search[from] || search[to]) {
      out.push({ label: `${name}：${search[from] ?? "不限"} 至 ${search[to] ?? "不限"}`, clear: { [from]: undefined, [to]: undefined } });
    }
  }
  return out;
}

export const clearFilters: SearchPatch = Object.fromEntries(FILTER_KEYS.map((key) => [key, undefined]));

export function TaskFilters({ search, view, visible, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const active = activeConditions({ search, view, visible });
  const toggle = (key: "status" | "kind" | "priority", value: string) => {
    const current = search[key] ?? [];
    const next = current.includes(value) ? current.filter((item) => item !== value) : [...current, value];
    onChange({ [key]: next.length ? next : undefined });
  };
  const select = (label: string, key: "project" | "owner" | "creator", list: [string, string][]) => (
    <label className="min-w-0 space-y-1 text-[11.5px] text-muted-foreground">
      <span>{label}</span>
      <select className={cn(fieldClass, "text-foreground")} value={search[key] ?? ""} onChange={(e) => onChange({ [key]: e.target.value || undefined })}>
        <option value="">不限</option>
        {list.map(([value, name]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label>
  );

  return (
    <section aria-label="筛选" className="mt-3 space-y-2">
      <Row label="业务周期">
        {options(PERIODS, "不限").map(([value, label]) => (
          <Chip key={label} active={search.period === value} onClick={() => onChange({ period: value as TaskSearch["period"] })}>{label}</Chip>
        ))}
      </Row>
      <Row label="工作分类">
        {options(WORKS, "全部").map(([value, label]) => (
          <Chip key={label} active={search.work === value} onClick={() => onChange({ work: value as TaskSearch["work"], sub: undefined })}>{label}</Chip>
        ))}
      </Row>
      {search.work === "product" ? (
        <Row label="工单分类">
          {options(PRODUCT_KINDS, "全部").map(([value, label]) => (
            <Chip key={label} active={search.sub === value} onClick={() => onChange({ sub: value as TaskSearch["sub"] })}>{label}</Chip>
          ))}
        </Row>
      ) : null}

      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-9 items-center gap-1 rounded-full bg-card px-3 text-[12px] font-medium text-muted-foreground"
      >
        <SlidersHorizontal className="size-3.5" />{open ? "收起全量筛选" : "全量筛选"}
        {open ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
      </button>

      {open ? (
        <div className="surface-card space-y-3 p-3">
          {view === "all" ? (
            <Row label="相关性">
              {options(RELEVANCE, "不限").map(([value, label]) => (
                <Chip key={label} active={search.rel === value} onClick={() => onChange({ rel: value as TaskSearch["rel"] })}>{label}</Chip>
              ))}
            </Row>
          ) : null}
          <Row label="状态">{STATUSES.map((s) => <Chip key={s} active={search.status?.includes(s) ?? false} onClick={() => toggle("status", s)}>{s}</Chip>)}</Row>
          <Row label="工单类型">{KINDS.map((k) => <Chip key={k} active={search.kind?.includes(k) ?? false} onClick={() => toggle("kind", k)}>{k}</Chip>)}</Row>
          <Row label="优先级">{PRIORITIES.map((p) => <Chip key={p} active={search.priority?.includes(p) ?? false} onClick={() => toggle("priority", p)}>{p}</Chip>)}</Row>
          <div className="grid gap-2 sm:grid-cols-3">
            {select("项目", "project", [...new Set(visible.map((t) => t.project))].map((name) => [name, name]))}
            {select("处理人", "owner", ownerOptions(visible))}
            {select("创建人", "creator", creatorOptions(visible))}
          </div>
          {DATE_ROWS.map(([label, from, to]) => (
            <fieldset key={label} className="min-w-0">
              <legend className="mb-1 text-[11.5px] text-muted-foreground">{label}</legend>
              <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 text-[12px] text-muted-foreground">
                <input type="date" aria-label={`${label}起`} max={search[to]} value={search[from] ?? ""} onChange={(e) => onChange({ [from]: e.target.value || undefined })} className={fieldClass} />
                至
                <input type="date" aria-label={`${label}止`} min={search[from]} value={search[to] ?? ""} onChange={(e) => onChange({ [to]: e.target.value || undefined })} className={fieldClass} />
              </div>
            </fieldset>
          ))}
        </div>
      ) : null}

      {active.length ? (
        <div role="group" aria-label="已生效条件" className="flex flex-wrap items-center gap-1.5">
          {active.map(({ label, clear }) => (
            <button key={label} type="button" aria-label={`清除 ${label}`} onClick={() => onChange(clear)} className="inline-flex min-h-8 max-w-full items-center gap-1 rounded-full border border-blue-2/40 bg-card px-2.5 text-[11.5px] text-blue-2">
              <span className="truncate">{label}</span><X className="size-3 shrink-0" />
            </button>
          ))}
          <button type="button" onClick={() => onChange(clearFilters)} className="min-h-8 px-2 text-[11.5px] text-muted-foreground underline-offset-2 hover:underline">清除全部</button>
        </div>
      ) : null}
    </section>
  );
}
