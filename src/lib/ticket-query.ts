import type { DemoAccount, TaskTicket } from "@/data/ticket-activity";
import { DAY, dateStart, periodRange, type Period } from "@/lib/business-period";

export const VIEWS = { pending: "待我处理", involved: "我参与过", all: "全部" } as const;
export type View = keyof typeof VIEWS;
export const INVOLVED_TAGS = {
  created: "我创建的", handled: "我处理过的", commented: "我评论的", followed: "我关注的", project: "我项目的",
} as const;
export type InvolvedTag = keyof typeof INVOLVED_TAGS;
export const SORTS = { priority: "紧急优先", created: "创建时间", updated: "更新时间" } as const;
export type SortKey = keyof typeof SORTS;
export const PERIODS = { week: "本周", month: "本月", year: "本年" } as const;
export const WORKS = { product: "产品工作", project: "项目工作" } as const;
export const PRODUCT_KINDS = { version: "版本单", demand: "需求单", bug: "Bug 单" } as const;
export const RELEVANCE = { project: "项目相关", me: "与我相关" } as const;
export const STATUSES: TaskTicket["status"][] = ["新建", "待处理", "处理中", "进行中", "已解决", "已关闭", "已取消"];
export const KINDS: TaskTicket["kind"][] = ["版本", "需求", "缺陷", "基线缺陷", "问题", "功能", "支持"];
export const PRIORITIES: TaskTicket["priority"][] = ["紧急", "高", "中", "低"];
export const PAGE_SIZE = 10;

/** 保存在网址里的列表状态；默认值一律省略。 */
export type TaskSearch = {
  q?: string;
  view?: View;
  tag?: InvolvedTag;
  sort?: SortKey;
  dir?: "asc";
  layout?: "flat" | "relation";
  page?: number;
  period?: Period;
  work?: keyof typeof WORKS;
  sub?: keyof typeof PRODUCT_KINDS;
  rel?: keyof typeof RELEVANCE;
  status?: string[];
  kind?: string[];
  priority?: string[];
  project?: string;
  owner?: string;
  creator?: string;
  createdFrom?: string;
  createdTo?: string;
  resolvedFrom?: string;
  resolvedTo?: string;
  closedFrom?: string;
  closedTo?: string;
};

const TEXT_KEYS = ["project", "owner", "creator"] as const;
export const DATE_KEYS = ["createdFrom", "createdTo", "resolvedFrom", "resolvedTo", "closedFrom", "closedTo"] as const;
export const FILTER_KEYS = ["period", "work", "sub", "rel", "status", "kind", "priority", ...TEXT_KEYS, ...DATE_KEYS] as const;

/** 解析网址参数：不认识的值直接忽略，旧链接不会报错。 */
export function parseTaskSearch(raw: Record<string, unknown>): TaskSearch {
  const out: Record<string, unknown> = {};
  const oneOf = (key: string, options: object) => {
    const value = raw[key];
    if (typeof value === "string" && Object.hasOwn(options, value)) out[key] = value;
  };
  const listOf = (key: string, options: readonly string[]) => {
    const value = raw[key];
    if (!Array.isArray(value)) return;
    const list = options.filter((option) => value.includes(option));
    if (list.length) out[key] = list;
  };
  // 网址解析会把纯数字的搜索词变成数字
  if (typeof raw["q"] === "string" || typeof raw["q"] === "number") if (String(raw["q"])) out["q"] = String(raw["q"]);
  oneOf("view", VIEWS);
  oneOf("tag", INVOLVED_TAGS);
  oneOf("sort", SORTS);
  oneOf("dir", { asc: 1 });
  oneOf("layout", { flat: 1, relation: 1 });
  oneOf("period", PERIODS);
  oneOf("work", WORKS);
  if (out["work"] === "product") oneOf("sub", PRODUCT_KINDS);
  oneOf("rel", RELEVANCE);
  listOf("status", STATUSES);
  listOf("kind", KINDS);
  listOf("priority", PRIORITIES);
  for (const key of TEXT_KEYS) if (typeof raw[key] === "string" && raw[key]) out[key] = raw[key];
  for (const key of DATE_KEYS) {
    const value = raw[key];
    if (typeof value === "string" && dateStart(value) !== null) out[key] = value;
  }
  const page = Number(raw["page"]);
  if (Number.isInteger(page) && page > 1) out["page"] = page;
  return out as TaskSearch;
}

const DONE: TaskTicket["status"][] = ["已解决", "已关闭", "已取消"];
const isDone = (t: TaskTicket) => DONE.includes(t.status);

export const canSeeAll = (account: DemoAccount) => account.isAdmin || account.allProjects;
/** 参与过某工单不代表有权查看，这里只认权限。 */
export const canView = (t: TaskTicket, account: DemoAccount) =>
  canSeeAll(account) || account.viewProjects.includes(t.project);

export const awaitsMyReview = (t: TaskTicket, userId: string) =>
  !isDone(t) && t.reviews.some((review) => review.userId === userId && !review.submitted);
export const isPendingForMe = (t: TaskTicket, userId: string) => t.ownerId === userId || awaitsMyReview(t, userId);

/** 当前阶段最近一次设置的有效截止时间 */
export function currentDeadline(t: TaskTicket): number | null {
  const latest = t.deadlines
    .filter((deadline) => deadline.stage === t.stage && deadline.valid !== false)
    .sort((a, b) => b.setAt - a.setAt)[0];
  return latest?.at ?? null;
}
/** 办结后没有进行中的阶段，不再提醒到期。 */
export function isOverdue(t: TaskTicket, now: number) {
  const deadline = currentDeadline(t);
  return deadline !== null && !isDone(t) && now >= deadline;
}

export function matchesTag(t: TaskTicket, tag: InvolvedTag, account: DemoAccount): boolean {
  switch (tag) {
    case "created": return t.reporterId === account.id;
    case "handled":
      return t.ownerId === account.id || t.assignedIds.includes(account.id) || t.reviews.some((r) => r.userId === account.id);
    case "commented": return t.comments.some((c) => c.userId === account.id && !c.system);
    case "followed": return t.followerIds.includes(account.id);
    case "project": return account.memberProjects.includes(t.project);
  }
}

export const isBug = (t: TaskTicket) => t.kind === "缺陷" || t.kind === "基线缺陷";
export const isProductWork = (t: TaskTicket) => t.kind === "版本" || t.kind === "需求" || isBug(t);

/** 工单归属的业务时间；没有可核验依据时返回 null，不用创建时间代替。 */
export function businessTime(t: TaskTicket, byId: Map<string, TaskTicket>): number | null {
  if (!isProductWork(t)) {
    const actual = t.negotiations.filter((n) => !n.prefilled).map((n) => n.at);
    return actual.length ? Math.min(...actual) : null;
  }
  const version = t.kind === "版本" ? t : t.versionId ? byId.get(t.versionId) : undefined;
  return version?.kind === "版本" && version.plannedStart ? dateStart(version.plannedStart) : null;
}

function inDates(value: number | undefined, from?: string, to?: string) {
  if (!from && !to) return true;
  if (value === undefined) return false;
  const start = from ? dateStart(from) : null;
  const end = to ? dateStart(to) : null;
  return (start === null || value >= start) && (end === null || value < end + DAY);
}

const RANK: Record<TaskTicket["priority"], number> = { 紧急: 3, 高: 2, 中: 1, 低: 0 };

export function effectiveView(search: TaskSearch, account: DemoAccount): View {
  const view = search.view ?? "pending";
  return view === "all" && !canSeeAll(account) ? "pending" : view;
}

/** 可见性 → 视图 → 搜索与筛选 → 到期分组与排序。分页由调用方按列表形式切分。 */
export function queryTickets(all: TaskTicket[], account: DemoAccount, search: TaskSearch, now: number) {
  const byId = new Map(all.map((t) => [t.id, t]));
  const visible = all.filter((t) => canView(t, account));
  const view = effectiveView(search, account);
  const tag = search.tag ?? "handled";
  const inView = (t: TaskTicket) =>
    view === "all" || (view === "pending" ? isPendingForMe(t, account.id) : matchesTag(t, tag, account));

  const q = search.q?.trim().toLowerCase() ?? "";
  const range = search.period ? periodRange(search.period, now) : null;
  const matches = (t: TaskTicket) => {
    if (q && !`${t.no} ${t.title} ${t.project}`.toLowerCase().includes(q)) return false;
    if (range) {
      const time = businessTime(t, byId);
      if (time === null || time < range.start || time >= range.end) return false;
    }
    if (search.work && (search.work === "product") !== isProductWork(t)) return false;
    if (search.work === "product" && search.sub) {
      if (search.sub === "bug" ? !isBug(t) : t.kind !== (search.sub === "version" ? "版本" : "需求")) return false;
    }
    if (view === "all" && search.rel === "project" && !matchesTag(t, "project", account)) return false;
    if (view === "all" && search.rel === "me") {
      if (!(["created", "handled", "commented", "followed"] as const).some((key) => matchesTag(t, key, account))) return false;
    }
    return (
      (!search.status || search.status.includes(t.status)) &&
      (!search.kind || search.kind.includes(t.kind)) &&
      (!search.priority || search.priority.includes(t.priority)) &&
      (!search.project || t.project === search.project) &&
      (!search.owner || t.ownerId === search.owner) &&
      (!search.creator || t.reporterId === search.creator) &&
      inDates(t.createdAt, search.createdFrom, search.createdTo) &&
      inDates(t.resolvedAt, search.resolvedFrom, search.resolvedTo) &&
      inDates(t.closedAt, search.closedFrom, search.closedTo)
    );
  };

  const sort = search.sort ?? "priority";
  const value = (t: TaskTicket) => (sort === "priority" ? RANK[t.priority] : sort === "created" ? t.createdAt : t.updatedAt);
  const sign = search.dir === "asc" ? 1 : -1;
  const overdue = new Set(view === "pending" ? visible.filter((t) => isOverdue(t, now)).map((t) => t.id) : []);
  const items = visible
    .filter((t) => inView(t) && matches(t))
    .sort((a, b) => Number(overdue.has(b.id)) - Number(overdue.has(a.id)) || sign * (value(a) - value(b)));
  return { visible, view, tag, items, overdue };
}

/** 关系列表：含到期工单的父子组整组前移，组间与组内顺序不变。 */
export function pinOverdueGroups(items: TaskTicket[], overdue: Set<string>): TaskTicket[] {
  const byId = new Map(items.map((t) => [t.id, t]));
  const rootOf = (t: TaskTicket) => {
    let root = t;
    for (let guard = 0; guard < 20; guard += 1) {
      const parent = root.parentId ? byId.get(root.parentId) : undefined;
      if (!parent) break;
      root = parent;
    }
    return root.id;
  };
  const pinned = new Set(items.filter((t) => overdue.has(t.id)).map(rootOf));
  return [...items.filter((t) => pinned.has(rootOf(t))), ...items.filter((t) => !pinned.has(rootOf(t)))];
}

/** 按不可拆开的组分页；单组超过一页时独占一页。 */
export function paginateGroups<T>(groups: T[][], size = PAGE_SIZE): T[][] {
  const pages: T[][] = [];
  let current: T[] = [];
  for (const group of groups) {
    if (current.length && current.length + group.length > size) {
      pages.push(current);
      current = [];
    }
    current = [...current, ...group];
  }
  if (current.length) pages.push(current);
  return pages;
}
