export const DAILY_TIME_ZONE = "Australia/Sydney";

export function getPromptDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    day: "2-digit",
    month: "2-digit",
    timeZone: DAILY_TIME_ZONE,
    year: "numeric",
  }).formatToParts(date);
  const dateParts = Object.fromEntries(
    parts
      .filter((part) => part.type !== "literal")
      .map((part) => [part.type, part.value]),
  );

  return `${dateParts.year}-${dateParts.month}-${dateParts.day}`;
}

export function getNextPromptDateOffset(dayOffset: number) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() + dayOffset);

  return getPromptDate(date);
}
