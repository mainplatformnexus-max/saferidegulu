import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { formatDistanceToNow, format } from "date-fns";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatUGX(amount: number | null | undefined): string {
  if (amount == null) return "UGX 0";
  return new Intl.NumberFormat("en-UG", {
    style: "currency",
    currency: "UGX",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
    .format(amount)
    .replace("USh", "UGX");
}

/** Accepts ISO string, Unix-ms number, or null */
export function formatDateTime(value: string | number | null | undefined): string {
  if (value == null) return "N/A";
  const d = typeof value === "number" ? new Date(value) : new Date(value);
  if (isNaN(d.getTime())) return "N/A";
  return format(d, "MMM d, yyyy HH:mm");
}

/** Accepts ISO string, Unix-ms number, or null */
export function formatRelativeTime(value: string | number | null | undefined): string {
  if (value == null) return "N/A";
  const d = typeof value === "number" ? new Date(value) : new Date(value);
  if (isNaN(d.getTime())) return "N/A";
  return formatDistanceToNow(d, { addSuffix: true });
}

export const REQUEST_ACTIVE = new Set(["pending", "boda_found", "arriving", "onride", "ending"]);

export function requestStatusVariant(status: string) {
  if (status === "completed") return "done" as const;
  if (status === "cancelled") return "cancelled" as const;
  if (REQUEST_ACTIVE.has(status)) return "active" as const;
  return "outline" as const;
}

export function bodaStatusLabel(status: string) {
  if (status === "available") return "Online";
  if (status === "on_ride") return "On Ride";
  return "Offline";
}

export function initialsOf(name?: string | null) {
  return name?.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase() || "?";
}
