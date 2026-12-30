import { UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuLabel, DropdownMenuRadioGroup, DropdownMenuRadioItem,
  DropdownMenuSeparator, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { demoAccounts, type DemoAccount } from "@/data/ticket-activity";

export function DemoAccountSwitcher({ account, onChange }: { account: DemoAccount; onChange: (id: string) => void }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost" className="gap-1 px-2 text-[12px]" aria-label={`示例账号：${account.name}，点击切换`}>
          <UserRound className="size-3.5" />{account.name}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuLabel className="text-[12px]">示例账号</DropdownMenuLabel>
        <p className="px-2 pb-1.5 text-[11px] leading-4 text-muted-foreground">用来查看不同权限的效果，与登录账号无关。</p>
        <DropdownMenuSeparator />
        <DropdownMenuRadioGroup value={account.id} onValueChange={onChange}>
          {demoAccounts.map((item) => (
            <DropdownMenuRadioItem key={item.id} value={item.id} className="min-h-10 text-[12.5px]">
              {item.name}<span className="ml-auto text-[11px] text-muted-foreground">{item.label}</span>
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
