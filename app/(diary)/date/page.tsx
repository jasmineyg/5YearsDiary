"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useApp } from "@/components/app-provider";
import { EmptyState } from "@/components/empty-state";
import { EntryCard } from "@/components/entry-card";
import { fetchEntriesForMonthDay } from "@/lib/data";
import {
  formatMonthDay,
  getFiveYearWindow,
  getLocalDateParts,
  parseDateInput,
  toDateInputValue
} from "@/lib/dates";
import type { DiaryEntry } from "@/lib/types";

function DateContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { activeGroup, user } = useApp();
  const today = useMemo(() => getLocalDateParts(), []);
  const month = Number(searchParams.get("month") || today.month);
  const day = Number(searchParams.get("day") || today.day);
  const years = useMemo(() => getFiveYearWindow(today.year), [today.year]);
  const [entries, setEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const inputDay = Math.min(day, new Date(today.year, month, 0).getDate());

  const load = useCallback(async () => {
    if (!activeGroup) {
      return;
    }

    setLoading(true);
    try {
      setEntries(await fetchEntriesForMonthDay(activeGroup.id, month, day, years));
    } finally {
      setLoading(false);
    }
  }, [activeGroup, day, month, years]);

  useEffect(() => {
    void load();
  }, [load]);

  const entriesByYear = useMemo(() => {
    const map = new Map<number, DiaryEntry[]>();
    for (const year of years) {
      map.set(year, entries.filter((entry) => entry.entry_year === year));
    }
    return map;
  }, [entries, years]);

  if (!activeGroup) {
    return <EmptyState title="还没有小组" body="创建或加入小组后可按日期浏览多年记录。" />;
  }

  return (
    <section className="space-y-4">
      <div>
        <p className="text-sm text-ink/55">{activeGroup.name}</p>
        <h2 className="text-xl font-semibold">{formatMonthDay(month, day)}</h2>
      </div>

      <input
        type="date"
        value={toDateInputValue(today.year, month, inputDay)}
        onChange={(event) => {
          const next = parseDateInput(event.target.value);
          router.push(`/date?month=${next.month}&day=${next.day}`);
        }}
        className="h-11 w-full rounded-lg border border-mist bg-white px-3 text-sm outline-none focus:border-leaf"
      />

      {loading ? <p className="py-5 text-center text-sm text-ink/55">加载多年记录...</p> : null}

      <div className="space-y-5">
        {years.map((year) => {
          const yearEntries = entriesByYear.get(year) || [];
          return (
            <section key={year} className="space-y-3">
              <h3 className="text-sm font-semibold text-ink/65">{year}</h3>
              {yearEntries.length > 0 ? (
                yearEntries.map((entry) => (
                  <EntryCard
                    key={entry.id}
                    entry={entry}
                    currentUserId={user.id}
                    onChanged={load}
                  />
                ))
              ) : (
                <div className="rounded-lg border border-mist bg-white p-4 text-sm text-ink/50">
                  这一天没有可见记录
                </div>
              )}
            </section>
          );
        })}
      </div>
    </section>
  );
}

export default function DatePage() {
  return (
    <Suspense fallback={<p className="py-8 text-center text-sm text-ink/55">加载中...</p>}>
      <DateContent />
    </Suspense>
  );
}
