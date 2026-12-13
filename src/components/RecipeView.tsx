/** Recipe reader with serving controls, shopping checklist and cooking timers. */

"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import type { Recipe } from "@/lib/types";
import { getRecipeInstructions, getIngredientQuantity } from "@/lib/scaling";
import {
  clearShoppingChecklist,
  loadShoppingChecklist,
  saveShoppingChecklist
} from "@/lib/shopping-checklist";
import { RecipeHeaderCard } from "@/components/recipe-view/RecipeHeaderCard";
import { IngredientsCard } from "@/components/recipe-view/IngredientsCard";
import { CookStepsSection } from "@/components/recipe-view/CookStepsSection";
import { RecipeActionsCard } from "@/components/recipe-view/RecipeActionsCard";
import styles from "@/components/styles/recipe-view.module.css";

const CREATED_DATE_FORMATTER = new Intl.DateTimeFormat("en-GB", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC"
});

interface RecipeViewProps {
  recipe: Recipe;
  latestImportWarnings: string[];
  collection: { id: string; name: string } | null;
  canEdit: boolean;
}

/** Render the recipe at the selected serving count. */
export function RecipeView({ recipe, latestImportWarnings, collection, canEdit }: RecipeViewProps) {
  const query = useSearchParams().get("find")?.trim().toLowerCase() ?? "";
  const [servings, setServings] = useState<number>(recipe.servingCount ?? 2);
  const [checkedIngredientKeys, setCheckedIngredientKeys] = useState<string[]>([]);
  const { prepTasks, cookSteps } = useMemo(
    () => getRecipeInstructions(recipe, servings),
    [recipe, servings]
  );
  const ingredientCheckKeys = useMemo(
    () => recipe.ingredients.map((ingredient, index) => `${index}:${ingredient.name.trim().toLowerCase()}`),
    [recipe.ingredients]
  );

  const ingredientsWithQuantity = useMemo(
    () =>
      recipe.ingredients.map((ingredient, index) => ({
        ingredient,
        checkKey: ingredientCheckKeys[index],
        quantity: getIngredientQuantity(ingredient, recipe.servingCount, servings) || ingredient.quantityText || "—"
      })),
    [ingredientCheckKeys, recipe.ingredients, recipe.servingCount, servings]
  );

  const checkableIngredientKeys = useMemo(
    () =>
      ingredientsWithQuantity
        .filter(({ ingredient }) => !ingredient.isPantryItem)
        .map(({ checkKey }) => checkKey),
    [ingredientsWithQuantity]
  );

  useEffect(() => {
    const validKeys = new Set(checkableIngredientKeys);
    const loaded = loadShoppingChecklist(recipe.id).filter((checkKey) => validKeys.has(checkKey));
    setCheckedIngredientKeys(loaded);
  }, [checkableIngredientKeys, recipe.id]);

  const checkedIngredientSet = useMemo(() => new Set(checkedIngredientKeys), [checkedIngredientKeys]);

  const hasCheckedIngredients = checkedIngredientKeys.length > 0;

  function onToggleIngredient(checkKey: string, checked: boolean) {
    setCheckedIngredientKeys((previous) => {
      const next = new Set(previous);
      if (checked) {
        next.add(checkKey);
      } else {
        next.delete(checkKey);
      }

      const serialized = Array.from(next);
      saveShoppingChecklist(recipe.id, serialized);
      return serialized;
    });
  }

  function onClearShoppingChecks() {
    setCheckedIngredientKeys([]);
    clearShoppingChecklist(recipe.id);
  }

  const filtered = ingredientsWithQuantity.filter(({ ingredient }) => ingredient.name.toLowerCase().includes(query));
  const mainIngredients = filtered.filter(({ ingredient }) => !ingredient.isPantryItem);
  const pantryIngredients = filtered.filter(({ ingredient }) => ingredient.isPantryItem);

  const sourceLabel = useMemo(() => {
    if (recipe.sourceType !== "URL") {
      return recipe.sourceType;
    }

    const raw = recipe.sourceRef?.trim();
    if (!raw) {
      return "URL";
    }

    try {
      const url = new URL(raw);
      return url.hostname.replace(/^www\./i, "");
    } catch {
      try {
        const url = new URL(`https://${raw}`);
        return url.hostname.replace(/^www\./i, "");
      } catch {
        return raw;
      }
    }
  }, [recipe.sourceRef, recipe.sourceType]);

  const createdLabel = useMemo(() => {
    const parsed = new Date(recipe.createdAt);
    if (Number.isNaN(parsed.getTime())) {
      return recipe.createdAt;
    }

    return CREATED_DATE_FORMATTER.format(parsed);
  }, [recipe.createdAt]);

  return (
    <section className={styles.section}>
      <RecipeHeaderCard
        recipe={recipe}
        collection={collection}
        sourceLabel={sourceLabel}
        createdLabel={createdLabel}
      />
      <div className={styles.work}>
        <IngredientsCard
          mainIngredients={mainIngredients}
          pantryIngredients={pantryIngredients}
          servings={servings}
          maxServings={Math.max(10, recipe.servingCount ?? 0)}
          onServingsChange={setServings}
          checkedIngredientKeys={checkedIngredientSet}
          onToggleIngredient={onToggleIngredient}
          showShoppingNote={hasCheckedIngredients}
          onClearShoppingChecks={onClearShoppingChecks}
        />
        <CookStepsSection
          prepTasks={prepTasks}
          cookSteps={cookSteps}
          ingredients={recipe.ingredients}
          query={query}
        />
      </div>
      <RecipeActionsCard
        recipe={{
          id: recipe.id,
          sourceType: recipe.sourceType,
          importPrompt: recipe.importPrompt
        }}
        latestImportWarnings={latestImportWarnings}
        canEdit={canEdit}
      />
    </section>
  );
}
