import { test } from "node:test";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

// 以未登录访客身份直接访问线上数据接口。写入只指向不存在的记录或会被拒绝的空内容，不改动真实数据。
const url = process.env["VITE_SUPABASE_URL"];
const key = process.env["VITE_SUPABASE_PUBLISHABLE_KEY"];
assert.ok(url && key, "缺少云端连接配置");
const visitor = createClient(url, key, { auth: { persistSession: false } });
const nobody = "00000000-0000-0000-0000-000000000000";
const DENIED = "42501";

const teamOnly = ["project_nodes", "project_node_marks", "project_node_changes", "team_members", "usp_version_notes", "usp_version_members"];
const publicRead = ["usp_version_release", "usp_version_branches"];

test("未登录访客不能查看项目信息、版本 tip 和人员名单", async () => {
  await Promise.all(teamOnly.map(async (table) => {
    const { error } = await visitor.from(table).select("id").limit(1);
    assert.equal(error?.code, DENIED, table);
  }));
});

test("未登录访客可以查看 USP 公共页面数据", async () => {
  await Promise.all(publicRead.map(async (table) => {
    const { error } = await visitor.from(table).select("id").limit(1);
    assert.equal(error, null, table);
  }));
});

test("未登录访客不能新增、修改或删除任何数据", async () => {
  await Promise.all([...teamOnly, ...publicRead].map(async (table) => {
    assert.equal((await visitor.from(table).insert({ id: nobody })).error?.code, DENIED, `${table} 新增`);
    assert.equal((await visitor.from(table).update({ id: nobody }).eq("id", nobody)).error?.code, DENIED, `${table} 修改`);
    assert.equal((await visitor.from(table).delete().eq("id", nobody)).error?.code, DENIED, `${table} 删除`);
  }));
});

test("未登录访客不能上传项目附件", async () => {
  const { error } = await visitor.storage.from("project-files").upload("access-check/denied.txt", new Blob(["x"]));
  assert.ok(error);
});
