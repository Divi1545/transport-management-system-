"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Truck,
  Bell,
  LineChart,
  ScrollText,
  Settings,
} from "lucide-react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/vehicles", label: "Vehicles", icon: Truck },
  { href: "/alerts", label: "Alerts", icon: Bell },
  { href: "/analytics", label: "Analytics", icon: LineChart },
  { href: "/sync-logs", label: "Sync logs", icon: ScrollText },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  return (
    <aside className="flex h-full w-56 flex-col border-r border-[#2A2A2A] bg-[#111111]">
      <div className="border-b border-[#2A2A2A] px-4 py-5">
        <div className="text-xs font-medium uppercase tracking-widest text-[#888888]">
          Wedage &amp; Co.
        </div>
        <div className="mt-1 font-mono text-sm text-[#F5F5F5]">Fleet control</div>
      </div>
      <nav className="flex flex-1 flex-col gap-1 p-3">
        {nav.map((item) => {
          const Icon = item.icon;
          const active =
            pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors",
                active
                  ? "bg-[#1A1A1A] text-[#F5F5F5] border border-[#2A2A2A]"
                  : "text-[#888888] hover:bg-[#151515] hover:text-[#F5F5F5]"
              )}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-[#2A2A2A] p-3 text-[10px] font-mono text-[#666666]">
        Wialon + Telegram
      </div>
    </aside>
  );
}
