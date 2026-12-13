/** Date-seeded dinner suggestions for the home page. */

import type { RecipeSummary } from "@/lib/types";

const calendar = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/London" });

/** Count calendar days independently of the server clock and daylight saving. */
export function getRecipeDay(date: Date) {
  return Date.parse(calendar.format(date)) / 86_400_000;
}

/** Mix the day number into a repeatable random index using the MurmurHash3 finalizer. */
function dailyIndex(day: number, length: number) {
  let value = Math.imul(day ^ (day >>> 16), 0x85ebca6b);
  value = Math.imul(value ^ (value >>> 13), 0xc2b2ae35);
  return ((value ^ (value >>> 16)) >>> 0) % length;
}

/** Stable order keeps edits and collection ranking from changing the daily pick. */
export function getDinnerChoices(recipes: RecipeSummary[]) {
  return recipes
    .filter(recipe => recipe.heroPhotoUrl?.trim())
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

/** Select a daily suggestion without repeating yesterday's dish. */
export function pickDinner(choices: RecipeSummary[], day: number): RecipeSummary | undefined {
  if (choices.length < 2) return choices[0];
  if (choices.length === 2) return choices[day % 2];

  // Even days draw freely. Odd days exclude the picks on both neighbouring days.
  if (day % 2 === 0) return choices[dailyIndex(day, choices.length)];
  const yesterday = dailyIndex(day - 1, choices.length);
  const tomorrow = dailyIndex(day + 1, choices.length);
  const eligible = choices.filter((_, i) => i !== yesterday && i !== tomorrow);
  return eligible[dailyIndex(day, eligible.length)];
}
