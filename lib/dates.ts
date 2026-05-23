export type LocalDateParts = {
  date: string;
  year: number;
  month: number;
  day: number;
};

function pad(value: number) {
  return value.toString().padStart(2, "0");
}

export function getLocalDateParts(date = new Date()): LocalDateParts {
  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  return {
    date: `${year}-${pad(month)}-${pad(day)}`,
    year,
    month,
    day
  };
}

export function formatMonthDay(month: number, day: number) {
  return `${month}月${day}日`;
}

export function formatDateLabel(dateString: string) {
  const date = new Date(`${dateString}T00:00:00`);
  return `${date.getFullYear()}年${date.getMonth() + 1}月${date.getDate()}日`;
}

export function getFiveYearWindow(baseYear = getLocalDateParts().year) {
  return Array.from({ length: 5 }, (_, index) => baseYear - index);
}

export function getMonthRange(year: number, month: number) {
  const start = `${year}-${pad(month)}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const end = `${year}-${pad(month)}-${pad(lastDay)}`;
  return { start, end, lastDay };
}

export function toDateInputValue(year: number, month: number, day: number) {
  return `${year}-${pad(month)}-${pad(day)}`;
}

export function parseDateInput(value: string) {
  const [year, month, day] = value.split("-").map(Number);
  return { year, month, day };
}
