/** Recipe photos, captions and timing shared by browsing and reading views. */

import Image from "next/image";
import Link from "next/link";
import { mdiClockOutline } from "@mdi/js";
import type { RecipeSummary } from "@/lib/types";
import { HeroImagePlaceholder } from "./HeroImagePlaceholder";
import styles from "@/app/styles/home.module.css";

/** Fill the available photo area, including when the recipe has no image. */
export function RecipePhoto({ recipe }: { recipe: RecipeSummary }) {
  return recipe.heroPhotoUrl ? (
    <Image src={recipe.heroPhotoUrl} alt="" width={1200} height={680} className={styles.photo} />
  ) : <HeroImagePlaceholder className={styles.photo} />;
}

/** Display the available time and serving information. */
export function RecipeTime({ recipe, showServings = true }: { recipe: RecipeSummary; showServings?: boolean }) {
  return (
    <span className={styles.time}>
      <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true">
        <path fill="currentColor" d={mdiClockOutline} />
      </svg>
      {recipe.timeRequiredMinutes ? `${recipe.timeRequiredMinutes} min` : "Time unknown"}
      {showServings && recipe.servingCount ? ` · Serves ${recipe.servingCount}` : null}
    </span>
  );
}

/** Link each photo and caption to its recipe. */
export function RecipeGrid({ recipes }: { recipes: RecipeSummary[] }) {
  return (
    <div className={styles.recipeList}>
      {recipes.map(recipe => (
        <Link key={recipe.id} className={styles.tile} href={`/recipes/${recipe.id}`}>
          <RecipePhoto recipe={recipe} />
          <div>
            <h3>{recipe.title}</h3>
            <RecipeTime recipe={recipe} />
          </div>
        </Link>
      ))}
    </div>
  );
}
