export const moodOptions = [
  { score: 1, emoji: "😢", label: "难过" },
  { score: 2, emoji: "🙁", label: "低落" },
  { score: 3, emoji: "😐", label: "平静" },
  { score: 4, emoji: "🙂", label: "开心" },
  { score: 5, emoji: "🤩", label: "很棒" }
] as const;

export function getMood(score: number) {
  return moodOptions.find((item) => item.score === score) ?? moodOptions[2];
}
