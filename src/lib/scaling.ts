/** Serving adjustments for the ingredient list and mentions in recipe instructions. */

import type { BaseRecipe, Ingredient } from "@/lib/types";

/** Scale a measurement, rounding indivisible items to whole units. */
export function scaleValue(
  original: number,
  baseServings: number,
  targetServings: number,
  wholeItem: boolean
): number {
  const raw = (original / baseServings) * targetServings;
  return wholeItem ? Math.max(1, Math.round(raw)) : Math.round(raw * 10) / 10;
}

/** Format a quantity for use before an ingredient name. */
export function getIngredientQuantity(ingredient: Ingredient, base: number | null, servings: number) {
  const { quantityValue, quantityText, unit, isWholeItem } = ingredient;
  if (quantityValue === null) {
    return quantityText && /^\d/.test(quantityText) ? quantityText : "";
  }
  const value = base ? scaleValue(quantityValue, base, servings, isWholeItem) : quantityValue;
  if (unit === "ML") return value + "ml";
  if (unit === "GRAM") return value + "g";
  if (unit === "KG") return value + "kg";
  if (!unit || unit === "UNIT" || unit === "UNKNOWN") return String(value);
  return value + " " + unit.toLowerCase();
}

/** Show each amount at first use, working through prep before cooking. */
export function getRecipeInstructions(recipe: BaseRecipe, servings: number) {
  const remaining = new Map(recipe.ingredients.map(ingredient => {
    const amount = getIngredientQuantity(ingredient, recipe.servingCount, servings);
    const changesCount = ingredient.unit === "UNIT" && amount !== String(ingredient.quantityValue);
    return [ingredient.name.toLowerCase(), { amount, changesCount }];
  }));

  // Match longer names first so a prepared ingredient such as onion sauce hides onion.
  const names = [...remaining.keys(), ...recipe.prepTasks.map(task => task.preparationName)]
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(name => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
  if (!names.length) return { prepTasks: recipe.prepTasks, cookSteps: recipe.cookSteps };

  const mentions = new RegExp(
    `(?<![\\p{L}\\p{N}])(?:the )?(\\*\\*)?(${names.join("|")})\\1(?![\\p{L}\\p{N}])`, "giu"
  );

  /** Use the step's ingredient references when available. */
  function formatText(text: string, references: string[], isTitle = false) {
    const sources = new Set(references.map(name => name.toLowerCase()));
    return text.replace(mentions, (match, bold: string | undefined, name: string, offset: number) => {
      const key = name.toLowerCase();
      const quantity = remaining.get(key);
      if (!quantity?.amount || (sources.size && !sources.has(key))) return match;

      // Skip Markdown link destinations.
      const before = text.slice(0, offset);
      if (/\]\([^)]*$/.test(before)) return match;

      // Older imports and manual recipes may already specify a measure or a portion.
      remaining.delete(key);
      if (/\d\s*[a-z]+\s+of\s+[a-z-]+\s+$/i.test(before)) return match;
      if (/(?:[\d¼½¾](?:\s*[a-z]+)?|\b(?:half|remaining|rest|more|some|of|extra|reserved))\s+$/i.test(before)) {
        return match;
      }

      // Suffixes keep titles readable and avoid changing singular and plural ingredient names.
      if (isTitle) return match + " (" + quantity.amount + ")";
      const label = quantity.changesCount ? name + " × " + quantity.amount : quantity.amount + " " + name;
      return bold ? "**" + label + "**" : label;
    });
  }

  return {
    prepTasks: recipe.prepTasks.map(task => ({
      ...task,
      detail: task.detail && formatText(task.detail, task.sourceIngredients)
    })),

    // Prefer the action in the detail, falling back to the heading for brief steps.
    cookSteps: recipe.cookSteps.map(step => ({
      ...step,
      detail: step.detail && formatText(step.detail, step.sourceIngredients),
      instruction: formatText(step.instruction, step.sourceIngredients, true)
    }))
  };
}
