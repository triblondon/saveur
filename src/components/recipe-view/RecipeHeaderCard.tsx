/** Recipe photo, collection link, description and provenance. */

import Link from "next/link";
import type { Recipe } from "@/lib/types";
import { RecipePhoto, RecipeTime } from "@/components/RecipeGrid";
import styles from "@/components/styles/recipe-view.module.css";

interface RecipeHeaderCardProps {
  recipe: Recipe;
  collection: { id: string; name: string } | null;
  sourceLabel: string;
  createdLabel: string;
}

/** Show the saved source alongside the cooking time. */
export function RecipeHeaderCard({ recipe, collection, sourceLabel, createdLabel }: RecipeHeaderCardProps) {
  return (
    <header className={styles.headerTop}>
      <RecipePhoto recipe={recipe} />
      <div className={styles.headerMeta}>
        {collection && (
          <Link className="eyebrow" href={`/collections/${collection.id}`}>✳　{collection.name}</Link>
        )}
        <h2 className={styles.title}>{recipe.title}</h2>
        {recipe.description && <p className={styles.description}>{recipe.description}</p>}
        <div className={styles.meta}>
          <RecipeTime recipe={recipe} showServings={false} />
          {recipe.sourceType === "URL" && recipe.sourceRef.trim() ? (
            <a href={recipe.sourceRef.trim()} target="_blank" rel="noopener noreferrer">{sourceLabel} ↗</a>
          ) : sourceLabel}
          <time dateTime={recipe.createdAt}>{createdLabel}</time>
        </div>
        {recipe.tags.length > 0 && (
          <ul className="inline-list">
            {recipe.tags.map(tag => <li className="tag" key={tag}>{tag}</li>)}
          </ul>
        )}
      </div>
    </header>
  );
}
