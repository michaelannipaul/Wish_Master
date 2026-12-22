export interface IstScheduleParts {
  dateStr: string; // YYYY-MM-DD
  hour12: string; // "01" .. "12"
  minute: string; // "00" .. "59"
  ampm: "AM" | "PM";
}

export function isValidDate(d: unknown): d is Date {
  return d instanceof Date && !Number.isNaN(d.getTime());
}

function to24Hour(hour12: string, ampm: "AM" | "PM"): number | null {
  const h = Number.parseInt(hour12, 10);
  if (Number.isNaN(h) || h < 1 || h > 12) return null;
  if (ampm === "AM") return h === 12 ? 0 : h;
  return h === 12 ? 12 : h + 12;
}

export function parseIstInput(
  dateStr: string,
  hour12: string,
  minute: string,
  ampm: "AM" | "PM"
): Date | null {
  try {
    if (!dateStr || typeof dateStr !== "string") return null;
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
    if (!match) return null;

    const year = Number.parseInt(match[1], 10);
    const month = Number.parseInt(match[2], 10);
    const day = Number.parseInt(match[3], 10);
    if (year < 1900 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
      return null;
    }

    const hour24 = to24Hour(hour12, ampm);
    const min = Number.parseInt(minute, 10);
    if (hour24 === null || Number.isNaN(min) || min < 0 || min > 59) {
      return null;
    }

    const hh = String(hour24).padStart(2, "0");
    const mm = String(min).padStart(2, "0");
    const iso = `${match[1]}-${match[2]}-${match[3]}T${hh}:${mm}:00+05:30`;
    const parsed = new Date(iso);
    if (!isValidDate(parsed)) return null;

    // Verify no calendar rollover (e.g. Feb 30 -> Mar 2)
    const parts = getIstDateParts(parsed);
    if (parts.dateStr !== `${match[1]}-${match[2]}-${match[3]}`) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function toIstIsoString(
  dateStr: string,
  hour12: string,
  minute: string,
  ampm: "AM" | "PM"
): string | null {
  const parsed = parseIstInput(dateStr, hour12, minute, ampm);
  if (!parsed) return null;
  const hour24 = to24Hour(hour12, ampm);
  if (hour24 === null) return null;
  const hh = String(hour24).padStart(2, "0");
  const mm = String(Number.parseInt(minute, 10)).padStart(2, "0");
  return `${dateStr.trim()}T${hh}:${mm}:00+05:30`;
}

export function getIstDateParts(sourceDate: Date = new Date()): IstScheduleParts {
  const safeDate = isValidDate(sourceDate) ? sourceDate : new Date();
  try {
    const formatter = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Kolkata",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    });
    const map: Record<string, string> = {};
    for (const part of formatter.formatToParts(safeDate)) {
      map[part.type] = part.value;
    }
    const rawHour = Number.parseInt(map.hour || "0", 10) % 24;
    const ampm: "AM" | "PM" = rawHour >= 12 ? "PM" : "AM";
    const h12 = rawHour % 12 === 0 ? 12 : rawHour % 12;
    return {
      dateStr: `${map.year}-${map.month}-${map.day}`,
      hour12: String(h12).padStart(2, "0"),
      minute: (map.minute || "00").padStart(2, "0"),
      ampm,
    };
  } catch {
    return {
      dateStr: "2026-01-01",
      hour12: "12",
      minute: "00",
      ampm: "AM",
    };
  }
}

export function formatIstDateTime(input: string | Date | null | undefined): string {
  if (!input) return "";
  try {
    const d = input instanceof Date ? input : new Date(input);
    if (!isValidDate(d)) return "";
    return new Intl.DateTimeFormat("en-IN", {
      timeZone: "Asia/Kolkata",
      dateStyle: "medium",
      timeStyle: "short",
    }).format(d) + " IST";
  } catch {
    return "";
  }
}
