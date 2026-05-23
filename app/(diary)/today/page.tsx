"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { PenLine } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { EmptyState } from "@/components/empty-state";
import { EntryCard } from "@/components/entry-card";
import { fetchEntriesForDate, fetchGroupMembers } from "@/lib/data";
import { formatDateLabel, getLocalDateParts } from "@/lib/dates";
import type { DiaryEntry, GroupMember } from "@/lib/types";

export default function TodayPage() {
  const { activeGroup, user } = useApp();
  const today = useMemo(() => getLocalDateParts(), []);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!activeGroup) {
      return;
    }

    setLoading(true);
    setError("");
    try {
      const [nextMembers, nextEntries] = await Promise.all([
        fetchGroupMembers(activeGroup.id),
        fetchEntriesForDate(activeGroup.id, today.date)
      ]);
      setMembers(nextMembers);
      setEntries(nextEntries);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "加载失败");
    } finally {
      setLoading(false);
    }
  }, [activeGroup, today.date]);

  useEffect(() => {
    void load();
  }, [load]);

  const rows = useMemo(() => {
    const activeMembers = members.filter((member) => member.status === "active");
    const entryByAuthor = new Map(entries.map((entry) => [entry.author_id, entry]));
    const written = activeMembers
      .map((member) => ({ member, entry: entryByAuthor.get(member.user_id) }))
      .filter((row): row is { member: GroupMember; entry: DiaryEntry } =>
        Boolean(row.entry)
      )
      .sort(
        (a, b) =>
          Date.parse(b.entry.updated_at) - Date.parse(a.entry.updated_at)
      );
    const unwritten = activeMembers
      .filter((member) => !entryByAuthor.has(member.user_id))
      .map((member) => ({ member, entry: null }));

    return [...written, ...unwritten];
  }, [entries, members]);

  const myEntry = entries.find((entry) => entry.author_id === user.id);

  if (!activeGroup) {
    return (
      <EmptyState
        title="还没有小组"
        body="创建一个小组后，就可以开始写共享五年日记。"
        action={
          <Link
            href="/settings"
            className="inline-flex h-10 items-center justify-center rounded-lg bg-ink px-4 text-sm font-medium text-white"
          >
            创建小组
          </Link>
        }
      />
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-sm text-ink/55">{formatDateLabel(today.date)}</p>
          <h2 className="text-xl font-semibold">今天</h2>
        </div>
        <Link
          href={myEntry ? `/write/${myEntry.id}` : "/write"}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-ink px-4 text-sm font-medium text-white"
        >
          <PenLine size={17} aria-hidden="true" />
          {myEntry ? "编辑" : "写日记"}
        </Link>
      </div>

      {error ? <p className="rounded-lg bg-coral/10 p-3 text-sm text-coral">{error}</p> : null}
      {loading ? <p className="py-6 text-center text-sm text-ink/55">加载今天...</p> : null}

      <div className="space-y-3">
        {rows.map((row) =>
          row.entry ? (
            <EntryCard
              key={row.entry.id}
              entry={row.entry}
              currentUserId={user.id}
              onChanged={load}
              defaultCompact
            />
          ) : (
            <div
              key={row.member.id}
              className="flex items-center gap-3 rounded-lg border border-mist bg-white p-4"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-lg bg-paper text-2xl">
                {row.member.profile?.emoji_icon ?? "🙂"}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {row.member.profile?.nickname ?? "成员"}
                </p>
                <p className="text-sm text-ink/50">今天还没写</p>
              </div>
              {row.member.user_id === user.id ? (
                <Link
                  href="/write"
                  className="h-9 rounded-lg border border-mist px-3 text-sm leading-9 text-leaf"
                >
                  去写
                </Link>
              ) : null}
            </div>
          )
        )}
      </div>

      {!loading && rows.length === 0 ? (
        <EmptyState title="小组里还没有成员" body="邀请链接在设置页生成和复制。" />
      ) : null}
    </section>
  );
}
