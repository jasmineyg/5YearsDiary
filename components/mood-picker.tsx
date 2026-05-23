"use client";

import { moodOptions } from "@/lib/mood";

export function MoodPicker({
  value,
  onChange
}: {
  value: number;
  onChange: (score: number) => void;
}) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {moodOptions.map((mood) => {
        const active = mood.score === value;
        return (
          <button
            key={mood.score}
            type="button"
            onClick={() => onChange(mood.score)}
            className={`flex h-16 flex-col items-center justify-center rounded-lg border text-sm transition ${
              active
                ? "border-leaf bg-leaf text-white"
                : "border-mist bg-white text-ink"
            }`}
          >
            <span className="text-2xl leading-none">{mood.emoji}</span>
            <span className="mt-1 text-xs">{mood.label}</span>
          </button>
        );
      })}
    </div>
  );
}
