import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { buildTaskTickets, demoAccounts } from "@/data/ticket-activity";

/** 示例状态：切换页面时保留，刷新后恢复。只在浏览器里修改，服务端始终是初始值。 */
type State = {
  accountId: string;
  /** `${账号}:${工单}` → 是否关注，覆盖示例初始值 */
  follows: Record<string, boolean>;
  /** 版本单计划启动日期；空字符串表示已清空 */
  plannedStarts: Record<string, string>;
};

const initial: State = { accountId: demoAccounts[0].id, follows: {}, plannedStarts: {} };
let state = initial;
let anchor: number | null = null;
const listeners = new Set<() => void>();

function update(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const setAccount = (accountId: string) => update({ accountId });
export const setFollow = (accountId: string, ticketId: string, followed: boolean) =>
  update({ follows: { ...state.follows, [`${accountId}:${ticketId}`]: followed } });
export const setPlannedStart = (ticketId: string, date: string) =>
  update({ plannedStarts: { ...state.plannedStarts, [ticketId]: date } });

export const useTaskState = () => useSyncExternalStore(subscribe, () => state, () => initial);

/** 当前时间：挂载后才有值，之后每 5 秒刷新，工单到点会自动置顶。 */
export function useNow() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 5000);
    return () => clearInterval(timer);
  }, []);
  return now;
}

/** 叠加了关注与改期的示例工单；首次渲染前返回空列表。 */
export function useTaskTickets(ready: boolean) {
  const { follows, plannedStarts } = useTaskState();
  return useMemo(() => {
    if (!ready) return [];
    anchor ??= Date.now();
    return buildTaskTickets(anchor).map((ticket) => {
      const followers = new Set(ticket.followerIds);
      for (const account of demoAccounts) {
        const override = follows[`${account.id}:${ticket.id}`];
        if (override === true) followers.add(account.id);
        if (override === false) followers.delete(account.id);
      }
      const plannedStart = plannedStarts[ticket.id] ?? ticket.plannedStart;
      return { ...ticket, followerIds: [...followers], ...(plannedStart === undefined ? {} : { plannedStart }) };
    });
  }, [ready, follows, plannedStarts]);
}
