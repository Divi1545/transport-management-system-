"use client";

import { signOut, useSession } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function Topbar({ title }: { title: string }) {
  const { data } = useSession();
  return (
    <header className="flex h-14 items-center justify-between border-b border-[#2A2A2A] bg-[#111111] px-6">
      <div>
        <h1 className="text-sm font-semibold tracking-tight text-[#F5F5F5]">{title}</h1>
        <p className="text-xs text-[#888888]">Sri Lanka · Asia/Colombo</p>
      </div>
      <div className="flex items-center gap-3">
        <div className="text-right">
          <div className="text-xs text-[#888888]">Signed in</div>
          <div className="font-mono text-xs text-[#F5F5F5]">{data?.user?.email}</div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => signOut({ callbackUrl: "/login" })}>
          Sign out
        </Button>
      </div>
    </header>
  );
}
