import { tickets, type Ticket } from "@/data/mock";
import { relationTickets } from "@/data/task-relations";
import { DAY, periodRange, toDate } from "@/lib/business-period";

/** 系统任务页的示例数据：身份、指派、评审、评论、协商、截止时间与版本归属。时间单位均为毫秒。 */
export type TicketActivity = {
  ownerId: string;
  reporterId: string;
  createdAt: number;
  updatedAt: number;
  resolvedAt?: number;
  closedAt?: number;
  stage: string;
  /** 每次设置截止时间追加一条，当前阶段以最近一次有效设置为准 */
  deadlines: { stage: string; at: number; setAt: number; valid?: boolean }[];
  /** 曾经正式指派过的人（含当前处理人） */
  assignedIds: string[];
  reviews: { userId: string; submitted: boolean }[];
  comments: { userId: string; system?: boolean }[];
  followerIds: string[];
  /** prefilled：创建时预填的协商节点，不算实际发起 */
  negotiations: { at: number; prefilled?: boolean }[];
  versionId?: string;
  /** 仅版本单：计划启动日期 YYYY-MM-DD */
  plannedStart?: string;
};
export type TaskTicket = Ticket & TicketActivity;

const people: { id: string; name: string }[] = [
  { id: "p-zhangjl", name: "张俊磊" },
  { id: "p-luohao", name: "罗昊" },
  { id: "p-zhangwx", name: "张文星" },
  { id: "p-wanghb", name: "中力-汪海波" },
  { id: "p-hujn", name: "胡健楠" },
  { id: "p-jiashuang", name: "贾爽" },
  { id: "p-guanww", name: "官伟文" },
  { id: "p-wujx", name: "吴佳秀" },
  { id: "p-maomq", name: "毛梦晴" },
  { id: "p-donghl", name: "董华来" },
];
/** 同名的另一个人，用来验证匹配只认账号、不认姓名 */
const NAMESAKE = "p-zhangjl-2";

const idOf = (name: string) => people.find((person) => person.name === name)?.id ?? `p-${name}`;

export type DemoAccount = {
  id: string;
  name: string;
  label: string;
  isAdmin: boolean;
  allProjects: boolean;
  /** 关联的项目（「我项目的」） */
  memberProjects: string[];
  /** 有权查看的项目 */
  viewProjects: string[];
};

export const demoAccounts: [DemoAccount, ...DemoAccount[]] = [
  {
    id: "p-zhangjl", name: "张俊磊", label: "普通用户", isAdmin: false, allProjects: false,
    memberProjects: ["摇人吧服务号", "上线项目A", "数据中台"],
    viewProjects: ["摇人吧服务号", "上线项目A", "数据中台", "摇人吧服务号提单", "运维中心", "发布中心", "USP 调度产品"],
  },
  { id: "p-wujx", name: "吴佳秀", label: "仅管理员权限", isAdmin: true, allProjects: false, memberProjects: ["USP 调度产品"], viewProjects: ["USP 调度产品"] },
  { id: "p-maomq", name: "毛梦晴", label: "仅全部项目权限", isAdmin: false, allProjects: true, memberProjects: ["上线项目A"], viewProjects: ["上线项目A"] },
  { id: "p-donghl", name: "董华来", label: "已失去部分查看权限", isAdmin: false, allProjects: false, memberProjects: ["运维中心"], viewProjects: ["运维中心"] },
];

type Extra = Partial<TicketActivity>;

/** 以 now 为基准生成示例工单，让「本周」「已到期」随时都能演示。 */
export function buildTaskTickets(now: number): TaskTicket[] {
  const week = periodRange("week", now).start;
  const lastWeek = week - 3 * DAY;
  const hour = 3600_000;
  const due = (at: number): Extra => ({ deadlines: [{ stage: "当前阶段", at, setAt: now - 5 * DAY }] });
  const me = "p-zhangjl";

  const extras: Record<string, Extra> = {
    "338": { ...due(now - 2 * hour), versionId: "v1001", followerIds: [me] },
    "337": { ...due(now + 3 * DAY), versionId: "v1005" },
    "336": { ...due(now + 10 * 60_000), comments: [{ userId: me }] },
    // 旧截止时间已过，但最近一次改到了 5 天后，以最近一次为准
    "329": {
      deadlines: [
        { stage: "当前阶段", at: now - 4 * DAY, setAt: now - 9 * DAY },
        { stage: "当前阶段", at: now + 5 * DAY, setAt: now - 3 * DAY },
      ],
    },
    "333": { reviews: [{ userId: me, submitted: true }], negotiations: [] },
    r307: due(now - DAY),
    r500: { ...due(now - 5 * hour), negotiations: [{ at: week }] },
    // 只有上一阶段的截止时间，当前阶段没有
    r410: { deadlines: [{ stage: "上一阶段", at: now - DAY, setAt: now - 6 * DAY }] },
  };

  const enrich = (ticket: Ticket, index: number, extra: Extra = {}): TaskTicket => {
    const createdAt = extra.createdAt ?? Date.parse(`${ticket.date}T18:07:00+08:00`);
    const updatedAt = extra.updatedAt ?? createdAt + (((index * 7) % 11) + 1) * 5 * hour;
    const ownerId = idOf(ticket.owner);
    const closed = ticket.status === "已关闭" || ticket.status === "已取消";
    const productWork = ticket.kind === "需求" || ticket.kind === "缺陷" || ticket.kind === "基线缺陷" || ticket.kind === "版本";
    return {
      ...ticket,
      ownerId,
      reporterId: idOf(ticket.reporter),
      createdAt,
      updatedAt,
      stage: "当前阶段",
      deadlines: [],
      reviews: [],
      comments: [],
      followerIds: [],
      negotiations: productWork ? [] : [{ at: createdAt + DAY }],
      ...(ticket.status === "已解决" || closed ? { resolvedAt: updatedAt } : {}),
      ...(closed ? { closedAt: updatedAt } : {}),
      ...extra,
      assignedIds: [...new Set([ownerId, ...(extra.assignedIds ?? [])])],
    };
  };

  const added = (
    id: string, title: string, kind: Ticket["kind"], status: Ticket["status"], project: string,
    owner: string, reporter: string, createdAt: number, extra: Extra & Partial<Pick<Ticket, "priority">> = {},
  ): TaskTicket => {
    const { priority = "中", ...activity } = extra;
    return enrich({
      id, no: `#${id.slice(1)}`, title, kind, status, project, owner, reporter, priority,
      desc: `${title}（示例工单）`, participants: [], date: toDate(createdAt),
    }, 0, { createdAt, updatedAt: Math.min(now, createdAt + DAY), ...activity });
  };

  return [
    ...[...relationTickets, ...tickets].map((ticket, index) => enrich(ticket, index, extras[ticket.id])),
    added("v1001", "USP v2.11.1 版本发布", "版本", "待处理", "USP 调度产品", "吴佳秀", "毛梦晴", week - 20 * DAY, { priority: "高", plannedStart: toDate(week) }),
    added("v1002", "路径平滑参数支持按车型配置", "需求", "待处理", "USP 调度产品", "张俊磊", "吴佳秀", lastWeek, { versionId: "v1001" }),
    // 指派给我后被转派，由他人办结
    added("v1003", "低电量车辆被重复派单", "缺陷", "已关闭", "USP 调度产品", "贾爽", "官伟文", lastWeek, { versionId: "v1001", assignedIds: [me], priority: "高" }),
    added("v1004", "旧版地图校验误报", "基线缺陷", "处理中", "USP 调度产品", "贾爽", "张俊磊", lastWeek, { versionId: "v1005" }),
    added("v1005", "USP v2.12.0 版本发布", "版本", "新建", "USP 调度产品", "吴佳秀", "毛梦晴", week - 10 * DAY, { plannedStart: toDate(week + 7 * DAY) }),
    added("v1006", "USP v2.13.0 版本规划", "版本", "新建", "USP 调度产品", "吴佳秀", "毛梦晴", lastWeek),
    // 上周创建、本周首次协商，之后再次协商不改变归属
    added("v1007", "客户现场网络切换协助", "支持", "处理中", "摇人吧服务号", "张俊磊", "罗昊", lastWeek, { negotiations: [{ at: lastWeek, prefilled: true }, { at: week }, { at: now }] }),
    added("v1008", "充电桩通信异常处理方案评审", "问题", "处理中", "发布中心", "贾爽", "官伟文", lastWeek, { ...due(now - hour), priority: "高", reviews: [{ userId: me, submitted: false }] }),
    added("v1009", "工单消息模板调整评审", "需求", "处理中", "摇人吧服务号", "张文星", "罗昊", lastWeek, { reviews: [{ userId: me, submitted: false }] }),
    added("v1010", "巡检照片上传较慢", "问题", "处理中", "运维中心", "罗昊", "胡健楠", lastWeek, { comments: [{ userId: me }] }),
    added("v1011", "历史车辆数据核对", "支持", "已解决", "浙江湖州中力安吉北区调度升级项目", "中力-汪海波", "胡健楠", lastWeek, { assignedIds: ["p-donghl", me], reviews: [{ userId: "p-donghl", submitted: true }] }),
    // 提单人与“张俊磊”同名但不是同一个账号；系统消息不算评论
    added("v1012", "现场培训资料整理", "支持", "待处理", "上线项目A", "罗昊", "张俊磊", lastWeek, { reporterId: NAMESAKE, comments: [{ userId: me, system: true }] }),
    added("v1013", "新仓库网络勘察", "支持", "待处理", "上线项目A", "张俊磊", "罗昊", lastWeek, { negotiations: [{ at: lastWeek, prefilled: true }] }),
  ];
}
