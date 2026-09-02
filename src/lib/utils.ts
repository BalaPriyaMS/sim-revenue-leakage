import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const inrShort = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e7) return `₹${(v / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `₹${(v / 1e5).toFixed(2)} L`;
  return `₹${Math.round(v).toLocaleString("en-IN")}`;
};

export const inr = (v: number) => `₹${Math.round(v).toLocaleString("en-IN")}`;
export const cnt = (v: number) => v.toLocaleString("en-IN");

export const CHART_PALETTE = [
  "#a8354a",
  "#c2691a",
  "#3f6f97",
  "#2f7f7a",
  "#6a5a91",
  "#5d7f4f",
  "#8a6a4f",
  "#9c4f6d",
  "#4a7ba7",
  "#7d8c3f",
  "#b5793a",
  "#5c6b7a",
] as const;

export const chartColor = (index: number, offset = 0) =>
  CHART_PALETTE[(index + offset) % CHART_PALETTE.length];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export const fmtDcDate = (iso: string) => {
  const [year, month, day] = iso.split("-").map(Number);
  if (!year || !month || !day) return "—";
  return `${day} ${MONTHS_SHORT[month - 1]} ${year}`;
};

export const triggerDownload = (
  filename: string,
  content: string,
  mime = "text/plain;charset=utf-8"
) => {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};
