/** Serving adjustments in recipe instructions. */

import test from "node:test";
import assert from "node:assert/strict";
import { getRecipeInstructions } from "../src/lib/scaling.ts";

const recipe = {
  servingCount: 4,
  ingredients: [
    { name: "Hot water", quantityValue: 300, unit: "ML", isPantryItem: true },
    { name: "Beef stock cube", quantityValue: 1, unit: "UNIT", isWholeItem: true },
    { name: "Water", quantityValue: 2, unit: "TBSP" },
    { name: "Oil", quantityValue: 1, unit: "TBSP" }
  ],
  prepTasks: [{
    preparationName: "Stock",
    sourceIngredients: ["Beef stock cube", "Hot water"],
    detail: "Dissolve the **beef stock cube** in the **hot water**."
  }],
  cookSteps: [{
    instruction: "Heat oil",
    sourceIngredients: ["Oil", "Stock", "Water"],
    detail: "Heat **oil**. Add stock and water. Heat oil again. Stir in more water."
  }]
};

test("prep mentions scale from the original ingredients on every serving change", () => {
  assert.equal(getRecipeInstructions(recipe, 8).prepTasks[0].detail,
    "Dissolve **beef stock cube × 2** in **600ml hot water**.");
  assert.equal(getRecipeInstructions(recipe, 4).prepTasks[0].detail,
    "Dissolve **1 beef stock cube** in **300ml hot water**.");
});

test("cook instructions include repeated raw ingredients and leave prepared names alone", () => {
  const [step] = getRecipeInstructions(recipe, 4).cookSteps;
  assert.equal(step.instruction, "Heat oil (1 tbsp)");
  assert.equal(step.detail, "Heat **1 tbsp oil**. Add stock and 2 tbsp water. Heat 1 tbsp oil again. Stir in more water.");
});

test("existing amounts, split portions and unrelated words are left alone", () => {
  const detail = "Add 1 tbsp **oil**, half the water and boil. Add remaining water.";
  const cookSteps = [{ instruction: "Boil", detail, sourceIngredients: ["Oil", "Water"] }];
  assert.equal(getRecipeInstructions({ ...recipe, cookSteps }, 4).cookSteps[0].detail, detail);
});

test("longer names win over raw ingredients inside them even without references", () => {
  const prepTasks = [{ preparationName: "Oil dressing", detail: null, sourceIngredients: ["Oil"] }];
  const detail = "Add oil dressing, **hot water** and [oil](/oil).";
  const cookSteps = [{ instruction: "Combine", detail, sourceIngredients: [] }];
  assert.equal(getRecipeInstructions({ ...recipe, prepTasks, cookSteps }, 4).cookSteps[0].detail,
    "Add oil dressing, **300ml hot water** and [1 tbsp oil](/oil).");
});
