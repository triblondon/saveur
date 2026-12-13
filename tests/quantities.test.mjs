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

// The formatter added the full amount even after the ingredient was in the pan.
test("cook instructions show amounts at first use and leave prepared names alone", () => {
  const [step] = getRecipeInstructions(recipe, 4).cookSteps;
  assert.equal(step.instruction, "Heat oil");
  assert.equal(step.detail, "Heat **1 tbsp oil**. Add stock and 2 tbsp water. Heat oil again. Stir in more water.");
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

// Repeated references used to reintroduce quantities in doneness checks and serving steps.
test("a new ingredient still gets its amount alongside food already cooking", () => {
  const ingredients = [
    { name: "Rice", quantityValue: 100, unit: "GRAM" },
    { name: "Fish", quantityValue: 200, unit: "GRAM" }
  ];
  const cookSteps = [
    { instruction: "Add rice", detail: null, sourceIngredients: ["Rice"] },
    { instruction: "Steam fish", detail: "Once **rice** is cooked, lay **fish** over the **rice**.", sourceIngredients: ["Rice", "Fish"] },
    { instruction: "Flake fish", detail: "Flake **fish** and fluff **rice**.", sourceIngredients: [] }
  ];
  const steps = getRecipeInstructions({ ...recipe, ingredients, cookSteps }, 8).cookSteps;
  assert.equal(steps[0].instruction, "Add rice (200g)");
  assert.equal(steps[1].detail, "Once **rice** is cooked, lay **400g fish** over the **rice**.");
  assert.deepEqual(steps[2], cookSteps[2]);
});

// The amount measured for prep also appeared in unrelated cooking water.
test("explicit measures in prep count as a use", () => {
  const prepTasks = [{ preparationName: "Jug", sourceIngredients: ["Water"], detail: "Measure 2 tbsp of cold **water**." }];
  const cookSteps = [{ instruction: "Cool", detail: "Cool in running **water**.", sourceIngredients: ["Water"] }];
  const result = getRecipeInstructions({ ...recipe, prepTasks, cookSteps }, 4);
  assert.deepEqual(result, { prepTasks, cookSteps });
});
