export type UspModule = { name: string; group: string; version: string; desc: string };
export const uspModules: UspModule[] = [
  { name: "单车路径规划", group: "多车路径规划", version: "v1.2", desc: "为单台 AGV 计算从起点到目标点的最优可行路径。" },
  { name: "中心化多车路径规划", group: "多车路径规划", version: "v1.2", desc: "由调度中心统一规划多车路径，避免冲突与死锁。" },
  { name: "L-MAPF", group: "多车路径规划", version: "v1.2", desc: "终身多智能体路径规划，持续为新任务分配无冲突路径（开发中）。" },
  { name: "任务分配优先级", group: "行为学扩展", version: "v1.0", desc: "按业务紧急度配置任务分配的优先级规则。" },
  { name: "业务分配", group: "任务策略", version: "v1.2", desc: "将业务任务分配给最合适的车辆。" },
  { name: "充电策略", group: "任务策略", version: "v1.2", desc: "根据电量与任务负载安排充电时机。" },
  { name: "异常诊断", group: "异常处理", version: "v1.0", desc: "识别车辆与任务异常并给出原因。" },
  { name: "地图生成", group: "自动地图", version: "v1.0", desc: "根据现场数据自动生成调度地图。" },
  { name: "预处理流程", group: "预处理", version: "v1.0", desc: "地图与任务数据进入调度前的清洗与校验。" },
  { name: "跨楼层行为", group: "环境扩展", version: "v1.0", desc: "支持电梯与跨楼层任务的车辆行为。" },
];

export const uspRelease = [
  "新增 L-MAPF 终身路径规划灰度能力，默认关闭。",
  "优化中心化多车路径规划在窄通道的会车策略，平均等待下降 18%。",
  "修复充电策略在低电量阈值下重复下发充电任务的问题。",
  "异常诊断新增「目标点不可达」原因提示。",
];

export type UspTicket = {
  id: string; no: string; title: string; kind: "需求" | "Bug"; owner: string; module: string; progress: number;
  parentId?: string; dependsOn?: string[]; relatedIds?: string[];
};
export const uspTickets: UspTicket[] = [
  { id: "u1", module: "任务", no: "#901", title: "L-MAPF 灰度接入", kind: "需求", owner: "陈思远", progress: 60 },
  { id: "u2", module: "地图", no: "#902", title: "路径冲突检测重构", kind: "需求", owner: "王一鸣", progress: 100, parentId: "u1" },
  { id: "u3", module: "设置", no: "#903", title: "灰度开关配置", kind: "需求", owner: "李晓", progress: 40, parentId: "u1", dependsOn: ["u2"] },
  { id: "u4", module: "编排", no: "#904", title: "窄通道会车策略优化", kind: "需求", owner: "周航", progress: 80, relatedIds: ["u1"] },
  { id: "u5", module: "设备", no: "#951", title: "低电量重复下发充电任务", kind: "Bug", owner: "赵琳", progress: 100 },
  { id: "u6", module: "监控", no: "#952", title: "目标点不可达仍持续运动", kind: "Bug", owner: "孙杰", progress: 50, relatedIds: ["u5"] },
  { id: "u7", module: "PDA", no: "#953", title: "异常提示文案缺失", kind: "Bug", owner: "孙杰", progress: 20, dependsOn: ["u6"] },
];

export const uspDocs = [
  { group: "产品文档", items: ["USP 版本需求说明书", "L-MAPF 产品设计"] },
  { group: "技术方案文档", items: ["多车路径规划技术方案", "灰度发布方案"] },
  { group: "Bug 记录文档", items: ["本版本 Bug 汇总", "回归测试记录"] },
];

export const uspModules2 = ["首页","监控","任务","编排","设备","库位","地图","仿真","外设","数据","运维","设置","PDA","产品","服务器部署"] as const;
export const uspMemberRoles = ["负责人", "产品经理", "研发", "测试"] as const;

export const uspAutoTest = { passed: 312, failed: 4, skipped: 6 };
export const uspNotices = [
  { kind: "打包", status: "成功", text: "构建包 usp-algorithm 已生成", time: "今天 10:12" },
  { kind: "部署", status: "成功", text: "已部署到测试环境 TEST", time: "今天 10:30" },
  { kind: "测试", status: "失败", text: "AI 自动化测试 4 项失败：路径冲突用例", time: "今天 11:05" },
  { kind: "部署", status: "进行中", text: "STABLE 环境发布排队中", time: "今天 11:40" },
];
