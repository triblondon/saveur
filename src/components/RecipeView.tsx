/** Recipe reader with serving controls, shopping checklist and cooking timers. */

"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { Recipe } from "@/lib/types";
import { getRecipeInstructions, scaleValue } from "@/lib/scaling";
import {
  clearShoppingChecklist,
  loadShoppingChecklist,
  saveShoppingChecklist
} from "@/lib/shopping-checklist";
import { RecipeHeaderCard } from "@/components/recipe-view/RecipeHeaderCard";
import { IngredientsCard } from "@/components/recipe-view/IngredientsCard";
import { PrepTasksCard } from "@/components/recipe-view/PrepTasksCard";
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
        quantity: (() => {
          if (
            ingredient.quantityValue !== null &&
            recipe.servingCount &&
            recipe.servingCount > 0
          ) {
            const scaled = scaleValue(
              ingredient.quantityValue,
              recipe.servingCount,
              servings,
              ingredient.isWholeItem
            );
            const unit = ingredient.unit ? ingredient.unit.toLowerCase() : "";
            return unit ? `${scaled} ${unit}` : `${scaled}`;
          }

          if (ingredient.quantityText) {
            return ingredient.quantityText;
          }

          return "—";
        })()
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

  const mainIngredients = useMemo(
    () => ingredientsWithQuantity.filter(({ ingredient }) => !ingredient.isPantryItem),
    [ingredientsWithQuantity]
  );

  const pantryIngredients = useMemo(
    () => ingredientsWithQuantity.filter(({ ingredient }) => ingredient.isPantryItem),
    [ingredientsWithQuantity]
  );

  const servingsOptions = useMemo(() => {
    const values = new Set<number>();
    for (let value = 1; value <= 10; value += 1) {
      values.add(value);
    }
    values.add(servings);
    if (recipe.servingCount && recipe.servingCount > 0) {
      values.add(recipe.servingCount);
    }

    return Array.from(values).sort((left, right) => left - right);
  }, [recipe.servingCount, servings]);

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
      {collection ? (
        <p className={`muted ${styles.collectionLabel}`}>
          Collection: <Link href={`/collections/${collection.id}`}>{collection.name}</Link>
        </p>
      ) : null}
      <RecipeHeaderCard
        recipe={recipe}
        sourceLabel={sourceLabel}
        createdLabel={createdLabel}
      />

      <IngredientsCard
        mainIngredients={mainIngredients}
        pantryIngredients={pantryIngredients}
        servings={servings}
        servingsOptions={servingsOptions}
        onServingsChange={setServings}
        checkedIngredientKeys={checkedIngredientSet}
        onToggleIngredient={onToggleIngredient}
        showShoppingNote={hasCheckedIngredients}
        onClearShoppingChecks={onClearShoppingChecks}
      />

      <PrepTasksCard prepTasks={prepTasks} />

      <CookStepsSection cookSteps={cookSteps} />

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
