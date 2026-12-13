/** Ingredient references in the recipe reader. */

import test from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { getIngredientPattern, StepText } from "../src/components/recipe-view/StepText.tsx";

const pattern = getIngredientPattern({
  ingredients: [{ name: "Chicken breast strips" }, { name: "Oil" }],
  prepTasks: [{ preparationName: "Lemon dressing", sourceIngredients: ["Oil"] }],
  cookSteps: [{ instruction: "Add chicken", sourceIngredients: ["Chicken breast strips"] }]
});

// Matching only the last word of a longer name missed short names in cooking titles.
test("step headings recognise shortened ingredient names", () => {
  const html = renderToStaticMarkup(createElement(StepText, { pattern, text: "Add chicken", title: true }));
  assert.equal(html, "Add <span>chicken</span>");
});

test("prepared names and repeated ingredients are highlighted without changing URLs or partial words", () => {
  const text = "Boil. Stir in lemon dressing, oil and [oil](/oil).";
  const html = renderToStaticMarkup(createElement(StepText, { text, pattern }));
  assert.equal(html, '<p>Boil. Stir in <span>lemon dressing</span>, <span>oil</span> and <a href="/oil"><span>oil</span></a>.</p>');
});
