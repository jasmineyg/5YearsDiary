"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { useApp } from "@/components/app-provider";
import { EmptyState } from "@/components/empty-state";
import { fetchMarkedDates } from "@/lib/data";
import { getLocalDateParts, getMonthRange } from "@/lib/dates";

const weekdays = ["日", "一", "二", "三", "四", "五", "六"];

function pad(value: number) {
  return value.toString().padStart(2, "0");
}

export default function CalendarPage() {
  const { activeGroup } = useApp();
  const today = useMemo(() => getLocalDateParts(), []);
  const [year, setYear] = useState(today.year);
  const [month, setMonth] = useState(today.month);
  const [markedDates, setMarkedDates] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!activeGroup) {
      return;
    }

    setLoading(true);
    try {
      const range = getMonthRange(year, month);
      setMarkedDates(await fetchMarkedDates(activeGroup.id, range.start, range.end));
    } finally {
      setLoading(false);
    }
  }, [activeGroup, month, year]);

  useEffect(() => {
    void load();
  }, [load]);

  const cells = useMemo(() => {
    const firstWeekday = new Date(year, month - 1, 1).getDay();
    const { lastDay } = getMonthRange(year, month);
    return [
      ...Array.from({ length: firstWeekday }, () => null),
      ...Array.from({ length: lastDay }, (_, index) => index + 1)
    ];
  }, [month, year]);

  function moveMonth(delta: number) {
    const next = new Date(year, month - 1 + delta, 1);
    setYear(next.getFullYear());
    setMonth(next.getMonth() + 1);
  }

  if (!activeGroup) {
    return (
      <EmptyState
        title="还没有小组"
        body="创建或加入小组后，日历会标记有记录的日期。"
      />
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-ink/55">{activeGroup.name}</p>
          <h2 className="text-xl font-semibold">日历</h2>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            aria-label="上个月"
            onClick={() => moveMonth(-1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-mist bg-white"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="下个月"
            onClick={() => moveMonth(1)}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-mist bg-white"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="rounded-lg border border-mist bg-white p-3 shadow-soft">
        <div className="mb-3 text-center font-semibold">
          {year}年{month}月
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-xs text-ink/45">
          {weekdays.map((weekday) => (
            <div key={weekday} className="py-2">
              {weekday}
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7 gap-1">
          {cells.map((day, index) => {
            if (!day) {
              return <div key={`blank-${index}`} className="aspect-square" />;
            }

            const date = `${year}-${pad(month)}-${pad(day)}`;
            const marked = markedDates.includes(date);
            const isToday = date === today.date;
            return (
              <Link
                key={date}
                href={`/date?month=${month}&day=${day}`}
                className={`relative flex aspect-square items-center justify-center rounded-lg text-sm ${
                  isToday ? "bg-ink text-white" : "bg-paper text-ink"
                }`}
              >
                {day}
                {marked ? (
                  <span
                    className={`absolute bottom-1.5 h-1.5 w-1.5 rounded-full ${
                      isToday ? "bg-honey" : "bg-leaf"
                    }`}
                  />
                ) : null}
              </Link>
            );
          })}
        </div>
      </div>

      {loading ? <p className="text-center text-sm text-ink/50">更新标记...</p> : null}
    </section>
  );
}
