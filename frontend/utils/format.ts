type Bilingual = { nameTh: string; nameEn: string };

export const byLocale = (locale: string, th: string, en: string): string => (locale === "en" ? en : th);

export const nameOf = (item: Bilingual | null | undefined, locale: string): string =>
   item ? byLocale(locale, item.nameTh, item.nameEn) : "-";

export const subjectCode = (subject: { codeTh: string; codeEn: string }, locale: string): string =>
   byLocale(locale, subject.codeTh, subject.codeEn);

export const subjectLabel = (subject: { codeTh: string; codeEn: string; nameTh: string; nameEn: string }, locale: string): string =>
   `${subjectCode(subject, locale)} ${nameOf(subject, locale)}`;

export const creditsLabel = (subject: { credits: number; creditPattern: string }): string =>
   subject.creditPattern ? `${subject.credits} (${subject.creditPattern})` : String(subject.credits);

export const timeRange = (schedule: { startTime: string; endTime: string } | null | undefined): string =>
   schedule ? `${schedule.startTime}-${schedule.endTime}` : "-";

export const toMinutes = (time: string): number => {
   const [hours, minutes] = time.split(":").map(Number);
   return (hours ?? 0) * 60 + (minutes ?? 0);
};

export const fromMinutes = (minutes: number): string =>
   `${String(Math.floor(minutes / 60)).padStart(2, "0")}:${String(minutes % 60).padStart(2, "0")}`;

export const gradeLevelLabel = (level: number, locale: string): string =>
   byLocale(locale, `ชั้นปีที่ ${level}`, `Year ${level}`);

export const formatDateTime = (value: string | null | undefined, locale: string, withTime = true): string => {
   if (!value) return "-";
   const date = new Date(value);
   if (Number.isNaN(date.getTime())) return "-";
   return new Intl.DateTimeFormat(locale === "en" ? "en-GB" : "th-TH", {
      day: "numeric",
      month: "short",
      year: "numeric",
      ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}),
   }).format(date);
};

export const formatNumber = (value: number | null | undefined, digits = 2): string =>
   value === null || value === undefined ? "-" : Number(value).toFixed(digits).replace(/\.?0+$/, "") || "0";

export const initialsOf = (name: string | null | undefined): string =>
   (name ?? "")
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("") || "?";
