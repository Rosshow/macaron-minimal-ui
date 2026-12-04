// @ts-nocheck -- bun:test types are not installed in this project
import { describe, expect, test } from "bun:test";
import { listVersions, versionForDate } from "./usp-version";

describe("USP 版本号", () => {
  test("2026-12-04 为 2.11.0", () => expect(versionForDate(new Date(2026, 11, 4))).toBe("2.11.0"));
  test("每周递增第三位", () => expect(versionForDate(new Date(2026, 11, 15))).toBe("2.11.2"));
  test("基准年 1 月 1 日为 0.0.0", () => expect(versionForDate(new Date(2024, 0, 1))).toBe("0.0.0"));
  test("可选到未来一个月", () => {
    const list = listVersions(new Date(2026, 11, 4));
    expect(list[0]?.version).toBe("3.0.0");
    expect(list[0]?.status).toBe("计划中");
    expect(list.find((v) => v.status === "当前")?.version).toBe("2.11.0");
    expect(list.at(-1)?.version).toBe("0.0.0");
  });
});
