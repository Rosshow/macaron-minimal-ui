import { projectTickets, tickets, type Ticket } from "@/data/mock";
import { relationTickets } from "@/data/task-relations";
import { uspTickets } from "@/data/usp";

export const branchTickets: Ticket[] = [...new Map([
  ...tickets,
  ...projectTickets,
  ...relationTickets,
  ...uspTickets.map((ticket): Ticket => ({
    id: ticket.id, no: ticket.no, title: ticket.title,
    kind: ticket.kind === "Bug" ? "问题" : "需求",
    priority: "中", status: ticket.progress === 100 ? "已解决" : "处理中",
    project: "USP 调度产品", desc: `${ticket.module} · ${ticket.title} · 进度 ${ticket.progress}%`,
    owner: ticket.owner, reporter: "—", participants: [], date: "",
    ...(ticket.parentId ? { parentId: ticket.parentId } : {}),
    ...(ticket.dependsOn ? { dependsOn: ticket.dependsOn } : {}),
  })),
].map((ticket) => [ticket.id, ticket] as const)).values()];

export function normalizeBranchTicketIds(ids: string[]): string[] {
  const available = new Set(branchTickets.map((ticket) => ticket.id));
  return [...new Set(ids)].filter((id) => available.has(id));
}

export function tipInsertPayload(input: { version: string; content: string; module: string }) {
  return { version: input.version, content: input.content.trim(), module: input.module };
}

export function tipSenderName(user: { id: string; email?: string; user_metadata: Record<string, unknown> }): string {
  const candidates = [user.user_metadata["full_name"], user.user_metadata["name"], user.email];
  for (const value of candidates) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return `用户 ${user.id.slice(0, 8)}`;
}