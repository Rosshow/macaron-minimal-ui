import { test } from "node:test";
import assert from "node:assert/strict";
import { normalizeBranchTicketIds, tipInsertPayload, tipSenderName } from "./usp-customization";

test("定制分支可绑定多张来源工单，去重且不绑定不存在的工单", () => {
  assert.deepEqual(normalizeBranchTicketIds(["u1", "789", "u1", "missing"]), ["u1", "789"]);
});

test("版本 tip 不提交调用者指定的发送人，交由当前登录身份决定", () => {
  const input = { version: "2.11.0", content: " tip ", module: "地图", author: "冒用发送人", author_id: "other" };
  assert.deepEqual(tipInsertPayload(input), { version: "2.11.0", content: "tip", module: "地图" });
  assert.equal(tipSenderName({ id: "12345678-1234", email: "person@example.com", user_metadata: { full_name: "当前操作人" } }), "当前操作人");
});