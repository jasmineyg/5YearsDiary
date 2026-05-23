"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Home,
  PenLine,
  Settings,
  Users
} from "lucide-react";
import { useApp } from "@/components/app-provider";

const navItems = [
  { href: "/today", label: "今天", icon: Home },
  { href: "/calendar", label: "日历", icon: CalendarDays },
  { href: "/members", label: "成员", icon: Users },
  { href: "/settings", label: "设置", icon: Settings }
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { groups, activeGroup, activeGroupId, setActiveGroupId } = useApp();

  return (
    <div className="min-h-dvh bg-paper">
      <header className="sticky top-0 z-20 border-b border-mist/80 bg-paper/95 px-4 py-3 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3">
          <Link href="/today" className="min-w-0 flex-1">
            <p className="text-xs font-medium text-leaf">五年日记</p>
            <h1 className="truncate text-lg font-semibold">
              {activeGroup?.name ?? "还没有小组"}
            </h1>
          </Link>
          <select
            aria-label="切换小组"
            value={activeGroupId ?? ""}
            onChange={(event) => setActiveGroupId(event.target.value)}
            disabled={groups.length === 0}
            className="h-10 max-w-[9rem] rounded-lg border border-mist bg-white px-3 text-sm outline-none focus:border-leaf"
          >
            {groups.length === 0 ? (
              <option value="">无小组</option>
            ) : (
              groups.map((group) => (
                <option key={group.id} value={group.id}>
                  {group.name}
                </option>
              ))
            )}
          </select>
        </div>
      </header>

      <main className="mx-auto w-full max-w-md px-4 pb-28 pt-4">{children}</main>

      <nav className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-mist bg-white/95 backdrop-blur">
        <div className="mx-auto grid max-w-md grid-cols-5 items-center px-2 py-2">
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex h-12 flex-col items-center justify-center gap-1 rounded-lg text-xs ${
                  active ? "bg-mist text-leaf" : "text-ink/60"
                }`}
              >
                <Icon size={19} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}

          <Link
            href="/write"
            aria-label="写日记"
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white shadow-soft"
          >
            <PenLine size={22} aria-hidden="true" />
          </Link>

          {navItems.slice(2).map((item) => {
            const Icon = item.icon;
            const active = pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex h-12 flex-col items-center justify-center gap-1 rounded-lg text-xs ${
                  active ? "bg-mist text-leaf" : "text-ink/60"
                }`}
              >
                <Icon size={19} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
