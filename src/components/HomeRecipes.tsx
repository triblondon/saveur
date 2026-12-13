/** Collection previews and a dinner suggestion from all accessible collections. */

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { pickDinner, getRecipeDay } from "@/lib/tonights-pick";
import { mdiShuffle } from "@mdi/js";
import type { CollectionSummary, RecipeSummary } from "@/lib/types";
import { RecipeGrid, RecipePhoto, RecipeTime } from "./RecipeGrid";
import styles from "@/app/styles/home.module.css";

interface HomeRecipesProps {
  groups: { collection: Pick<CollectionSummary, "id" | "name" | "role" | "recipeCount">; recipes: RecipeSummary[] }[];
  choices: RecipeSummary[];
  initialDay: number;
}

/** Keep the featured recipe out of the collection rows. */
export function HomeRecipes({ groups, choices, initialDay }: HomeRecipesProps) {
  const [day, setDay] = useState(initialDay);
  const [selectedId, setSelectedId] = useState<string>();
  const featured = choices.find(recipe => recipe.id === selectedId) ?? pickDinner(choices, day);

  // Update a tab left open overnight, including after the device wakes.
  useEffect(() => {
    function checkDay() {
      const today = getRecipeDay(new Date());
      if (today !== day) {
        setDay(today);
        setSelectedId(undefined);
      }
    }
    checkDay();
    const interval = window.setInterval(checkDay, 60_000);
    document.addEventListener("visibilitychange", checkDay);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", checkDay);
    };
  }, [day]);

  /** Draw from the other preview recipes so each shuffle changes the suggestion. */
  function shuffle() {
    const others = choices.filter(recipe => recipe.id !== featured?.id);
    setSelectedId(others[Math.floor(Math.random() * others.length)].id);
  }

  return (
    <div className={styles.page}>
      {featured && (
        <section className={styles.feature}>
          <Link href={`/recipes/${featured.id}`} aria-label={featured.title}>
            <RecipePhoto recipe={featured} />
          </Link>
          <div>
            <span className="eyebrow">✳　Tonight’s pick</span>
            <h2 aria-live="polite">{featured.title}</h2>
            <RecipeTime recipe={featured} />
            <div className={styles.actions}>
              <Link className={styles.cta} href={`/recipes/${featured.id}`}>View recipe ↗</Link>
              {choices.length > 1 && (
                <button
                  className={styles.shuffle}
                  aria-label="Another suggestion"
                  onClick={shuffle}
                >
                  <svg width="19" height="19" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="currentColor" d={mdiShuffle} />
                  </svg>
                </button>
              )}
            </div>
          </div>
        </section>
      )}
      {groups.map(({ collection, recipes }) => (
        <section key={collection.id}>
          <div className={styles.collectionHeader}>
            <h2><Link href={`/collections/${collection.id}`}>{collection.name}</Link></h2>
            <Link className="eyebrow" href={`/collections/${collection.id}`}>
              {collection.role === "OWNER" ? "" : collection.role === "COLLABORATOR" ? "Collaborator · " : "Viewer · "}
              {collection.recipeCount} {collection.recipeCount === 1 ? "recipe" : "recipes"} ↗
            </Link>
          </div>
          <RecipeGrid recipes={recipes.filter(recipe => recipe.id !== featured?.id)} />
        </section>
      ))}
    </div>
  );
}
