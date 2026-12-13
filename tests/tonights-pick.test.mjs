/** Daily dinner selection and UK calendar boundaries. */

import test from "node:test";
import assert from "node:assert/strict";
import { getDinnerChoices, getRecipeDay, pickDinner } from "../src/lib/tonights-pick.ts";

const recipes = Array.from({ length: 12 }, (_, i) => ({
  id: String(i),
  collectionId: i < 9 ? "owned" : "shared",
  heroPhotoUrl: "/dish.jpg"
}));

test("only recipes with photos qualify, including dishes outside the previews", () => {
  const missing = [{ heroPhotoUrl: null }, { heroPhotoUrl: "  " }];
  const older = recipes[8];
  const choices = getDinnerChoices([...missing, older, recipes[10]]);
  assert.deepEqual(choices, [recipes[10], older]);
  assert.equal(pickDinner(getDinnerChoices(missing), 20), undefined);
  assert.equal(pickDinner(getDinnerChoices([older]), 21), older);
});

test("reordering collections or updating a title leaves the daily pick unchanged", () => {
  const choices = getDinnerChoices(recipes);
  const edited = getDinnerChoices([...recipes].reverse().map(recipe => ({ ...recipe, title: "New title" })));
  assert.equal(pickDinner(choices, 20101).id, pickDinner(edited, 20101).id);
});

test("each eligible dish can appear and consecutive days differ whenever possible", () => {
  for (const size of [2, 3, recipes.length]) {
    const choices = getDinnerChoices(recipes.slice(0, size));
    const picks = Array.from({ length: 365 }, (_, i) => pickDinner(choices, 20000 + i));
    assert.equal(new Set(picks).size, size);
    assert.ok(picks.every((pick, i) => pick !== picks[i - 1]));
  }
});

test("the day changes at UK midnight in winter and summer", () => {
  for (const midnight of ["2026-12-13T00:00:00Z", "2026-07-12T23:00:00Z"]) {
    const start = Date.parse(midnight);
    const day = getRecipeDay(new Date(start));
    assert.equal(getRecipeDay(new Date(start - 1)), day - 1);
    assert.equal(getRecipeDay(new Date(start + 86_399_999)), day);
  }
});
