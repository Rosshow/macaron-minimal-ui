import { test } from "node:test";
import assert from "node:assert/strict";
import { buildTaskTickets, demoAccounts, type DemoAccount, type TaskTicket } from "@/data/ticket-activity";
import { DAY, periodRange } from "./business-period";
import {
  canSeeAll, effectiveView, isOverdue, paginateGroups, parseTaskSearch, pinOverdueGroups, queryTickets, type TaskSearch,
} from "./ticket-query";

// 2026-12-30（周三）14:00 北京时间
const now = Date.parse("2026-12-30T14:00:00+08:00");
const all = buildTaskTickets(now);
const [me, admin, allProjects, former] = demoAccounts as unknown as [DemoAccount, DemoAccount, DemoAccount, DemoAccount];
const ids = (search: TaskSearch, account = me, tickets: TaskTicket[] = all, at = now) =>
  queryTickets(tickets, account, search, at).items.map((t) => t.id);
const patch = (id: string, change: Partial<TaskTicket>) => all.map((t) => (t.id === id ? { ...t, ...change } : t));

test("到期单在完整结果中始终领先，两组内部都按所选排序排列，范围不变", () => {
  const expected = new Set(ids({}));
  for (const sort of ["priority", "created", "updated"] as const) {
    for (const dir of [undefined, "asc"] as const) {
      const { items, overdue } = queryTickets(all, me, { sort, ...(dir ? { dir } : {}) }, now);
      assert.ok(overdue.size >= 3);
      const flags = items.map((t) => overdue.has(t.id));
      assert.equal(flags.lastIndexOf(true), flags.filter(Boolean).length - 1);
      if (sort !== "priority") {
        const key = sort === "created" ? "createdAt" : "updatedAt";
        for (const group of [items.filter((t) => overdue.has(t.id)), items.filter((t) => !overdue.has(t.id))]) {
          const values = group.map((t) => t[key]);
          assert.deepEqual(values, [...values].sort((a, b) => (dir ? a - b : b - a)));
        }
      }
      assert.deepEqual(new Set(items.map((t) => t.id)), expected);
    }
  }
});

test("到点即到期；以当前阶段最近一次有效截止时间为准；没有截止时间不置顶；其他视图不置顶", () => {
  const base = all.find((t) => t.id === "336")!;
  const deadline = base.deadlines[0]!.at;
  assert.equal(isOverdue(base, deadline - 1), false);
  assert.equal(isOverdue(base, deadline), true);
  assert.equal(isOverdue(all.find((t) => t.id === "329")!, now), false);
  assert.equal(isOverdue(all.find((t) => t.id === "r410")!, now), false);
  assert.equal(isOverdue({ ...base, deadlines: [] }, now), false);
  assert.equal(queryTickets(all, admin, { view: "all" }, now).overdue.size, 0);
});

test("待我审核并入待我处理：收到邀请且未提交意见的未办结工单，每张只出现一次", () => {
  const list = ids({});
  assert.ok(list.includes("v1008") && list.includes("v1009"));
  assert.equal(new Set(list).size, list.length);
  assert.ok(!ids({}, me, patch("v1009", { reviews: [{ userId: me.id, submitted: true }] })).includes("v1009"));
});

test("我处理过的：被转派并由他人办结、受邀评审未提交都命中；仅普通评论不命中", () => {
  const handled = ids({ view: "involved" });
  assert.ok(handled.includes("v1003") && handled.includes("v1008"));
  assert.ok(!handled.includes("v1010"));
  assert.ok(ids({ view: "involved", tag: "commented" }).includes("v1010"));
});

test("同名的人不算我，系统消息不算评论", () => {
  assert.ok(!ids({ view: "involved", tag: "created" }).includes("v1012"));
  assert.ok(!ids({ view: "involved", tag: "commented" }).includes("v1012"));
  assert.ok(ids({ view: "involved", tag: "project" }).includes("v1012"));
});

test("取消关注后不再命中我关注的", () => {
  assert.ok(ids({ view: "involved", tag: "followed" }).includes("338"));
  assert.ok(!ids({ view: "involved", tag: "followed" }, me, patch("338", { followerIds: [] })).includes("338"));
});

test("曾指派或评审但已无权查看的工单不出现", () => {
  assert.ok(!ids({ view: "involved" }, former).includes("v1011"));
  assert.ok(!ids({ view: "involved" }).includes("v1011"));
  assert.ok(ids({ view: "all" }, admin).includes("v1011"));
});

test("仅管理员或仅全部项目权限可看全部；普通用户改网址也拿不到全量", () => {
  for (const account of [admin, allProjects]) {
    assert.ok(canSeeAll(account));
    assert.equal(ids({ view: "all" }, account).length, all.length);
  }
  assert.equal(effectiveView({ view: "all" }, me), "pending");
  assert.deepEqual(ids({ view: "all" }), ids({}));
});

test("周期按北京时间划分，周一零时起，不含下一周期起点", () => {
  const at = (text: string) => Date.parse(`${text}+08:00`);
  assert.deepEqual(periodRange("week", at("2026-12-28T00:00:00")), { start: at("2026-12-28T00:00:00"), end: at("2027-01-04T00:00:00") });
  assert.deepEqual(periodRange("week", at("2026-12-27T23:59:59")), { start: at("2026-12-21T00:00:00"), end: at("2026-12-28T00:00:00") });
  assert.deepEqual(periodRange("month", now), { start: at("2026-12-01T00:00:00"), end: at("2027-01-01T00:00:00") });
  assert.deepEqual(periodRange("year", now), { start: at("2026-01-01T00:00:00"), end: at("2027-01-01T00:00:00") });
});

test("项目工作归属首次实际协商所在周，后续协商不改变", () => {
  const week = (at: number) => ids({ view: "all", period: "week" }, admin, all, at);
  assert.ok(week(now).includes("v1007"));
  const again = patch("v1007", { negotiations: [...all.find((t) => t.id === "v1007")!.negotiations, { at: now + 7 * DAY }] });
  assert.ok(!ids({ view: "all", period: "week" }, admin, again, now + 7 * DAY).includes("v1007"));
  assert.ok(!week(now - 7 * DAY).includes("v1007"));
});

test("版本单及其需求、Bug 跟随计划启动日期，改期后立即更新", () => {
  const search = { view: "all", period: "week" } as const;
  const group = ["v1001", "v1002", "v1003"];
  assert.ok(group.every((id) => ids(search, admin).includes(id)));
  const moved = patch("v1001", { plannedStart: "2027-01-05" });
  assert.ok(group.every((id) => !ids(search, admin, moved).includes(id)));
});

test("缺少周期依据的工单只在不限中出现", () => {
  for (const id of ["v1006", "v1013", "r100"]) {
    assert.ok(ids({ view: "all" }, admin).includes(id));
    assert.ok(!ids({ view: "all", period: "year" }, admin).includes(id));
  }
});

test("Bug 单包含缺陷和基线缺陷；项目工作是其余普通工单", () => {
  const bugs = ids({ view: "all", work: "product", sub: "bug" }, admin);
  assert.deepEqual(new Set(bugs), new Set(["v1003", "v1004"]));
  const kinds = new Set(queryTickets(all, admin, { view: "all", work: "project" }, now).items.map((t) => t.kind));
  assert.deepEqual(kinds, new Set(["问题", "功能", "支持"]));
});

test("搜索与筛选共同生效，日期截止当天计入", () => {
  assert.deepEqual(ids({ q: "#338" }), ["338"]);
  assert.deepEqual(ids({ q: "#338", status: ["已解决"] }), []);
  assert.ok(ids({ createdFrom: "2026-08-07", createdTo: "2026-08-07" }).includes("338"));
});

test("关系列表含到期工单的整组前移，分页不拆开一组", () => {
  const { items, overdue } = queryTickets(all, me, {}, now);
  const pinned = pinOverdueGroups(items, overdue).map((t) => t.id);
  assert.deepEqual(new Set(pinned), new Set(items.map((t) => t.id)));
  assert.ok(pinned.indexOf("r100") < pinned.indexOf("337"));
  assert.deepEqual(paginateGroups([[1, 2], [3, 4], [5]], 3), [[1, 2], [3, 4].slice(0, 2).concat(5)]);
});

test("网址参数保留有效条件，忽略不认识的值", () => {
  const search = parseTaskSearch({ q: 338, view: "nope", period: "week", status: ["处理中", "x"], page: "2", createdFrom: "abc" });
  assert.deepEqual(search, { q: "338", period: "week", status: ["处理中"], page: 2 });
});
