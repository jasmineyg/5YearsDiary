"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { EmptyState } from "@/components/empty-state";
import { fetchGroupMembers } from "@/lib/data";
import type { GroupMember } from "@/lib/types";

export default function MembersPage() {
  const { activeGroup } = useApp();
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!activeGroup) {
      return;
    }

    setLoading(true);
    try {
      setMembers(await fetchGroupMembers(activeGroup.id));
    } finally {
      setLoading(false);
    }
  }, [activeGroup]);

  useEffect(() => {
    void load();
  }, [load]);

  if (!activeGroup) {
    return <EmptyState title="还没有小组" body="创建或加入小组后，这里会显示成员列表。" />;
  }

  return (
    <section className="space-y-4">
      <div>
        <p className="text-sm text-ink/55">{activeGroup.name}</p>
        <h2 className="text-xl font-semibold">成员</h2>
      </div>

      {loading ? <p className="py-6 text-center text-sm text-ink/55">加载成员...</p> : null}

      <div className="space-y-2">
        {members.map((member) => (
          <Link
            key={member.id}
            href={`/members/${member.user_id}`}
            className="flex items-center gap-3 rounded-lg border border-mist bg-white p-4"
          >
            <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-paper text-2xl">
              {member.profile?.emoji_icon ?? "🙂"}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {member.profile?.nickname ?? "成员"}
              </p>
              <p className="text-sm text-ink/50">
                {member.role === "owner" ? "组长" : "成员"} ·{" "}
                {member.status === "active" ? "活跃" : "已退出"}
              </p>
            </div>
            <ChevronRight size={18} className="text-ink/35" aria-hidden="true" />
          </Link>
        ))}
      </div>
    </section>
  );
}
