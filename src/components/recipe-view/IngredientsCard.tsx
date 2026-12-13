/** Shopping checklist and serving controls. */

import { mdiMinus, mdiPlus } from "@mdi/js";
import type { Ingredient } from "@/lib/types";
import styles from "@/components/styles/recipe-view.module.css";

interface IngredientRow {
  ingredient: Ingredient;
  checkKey: string;
  quantity: string;
}

interface IngredientsCardProps {
  mainIngredients: IngredientRow[];
  pantryIngredients: IngredientRow[];
  servings: number;
  maxServings: number;
  onServingsChange: (next: number) => void;
  checkedIngredientKeys: Set<string>;
  onToggleIngredient: (checkKey: string, checked: boolean) => void;
  showShoppingNote: boolean;
  onClearShoppingChecks: () => void;
}

/** Keep pantry items separate from the shopping list. */
export function IngredientsCard(props: IngredientsCardProps) {
  const {
    mainIngredients,
    pantryIngredients,
    servings,
    maxServings,
    onServingsChange,
    checkedIngredientKeys,
    onToggleIngredient,
    showShoppingNote,
    onClearShoppingChecks
  } = props;

  return (
    <aside>
      <div className={styles.ingredientsHeader}>
        <h3 className={styles.ingredientsTitle}>Ingredients</h3>
        <div className={styles.counter}>
          <button aria-label="Fewer servings" disabled={servings <= 1} onClick={() => onServingsChange(servings - 1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d={mdiMinus} />
            </svg>
          </button>
          <output>Serves {servings}</output>
          <button aria-label="More servings" disabled={servings >= maxServings} onClick={() => onServingsChange(servings + 1)}>
            <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="currentColor" d={mdiPlus} />
            </svg>
          </button>
        </div>
      </div>
      {mainIngredients.length > 0 ? (
        <table className={styles.ingredientsTable}>
          <tbody>
            {mainIngredients.map(({ ingredient, checkKey, quantity }) => (
              <tr key={checkKey}>
                <td className={styles.ingredientNameCell}>
                  <label className={styles.ingredientToggleLabel}>
                    <input
                      type="checkbox"
                      className={styles.ingredientCheckbox}
                      checked={checkedIngredientKeys.has(checkKey)}
                      onChange={(event) => onToggleIngredient(checkKey, event.target.checked)}
                    />
                    <span>{ingredient.name}</span>
                  </label>
                </td>
                <td className={styles.ingredientQtyCell}>{quantity}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : null}
      {mainIngredients.length + pantryIngredients.length === 0 ? <p className="muted">No ingredients listed.</p> : null}
      {pantryIngredients.length > 0 ? (
        <p className={`muted ${styles.pantryLine}`}>
          <span className="eyebrow">From the pantry</span> {pantryIngredients.map(({ ingredient }) => ingredient.name).join(", ")}
        </p>
      ) : null}
      {showShoppingNote ? (
        <p className={`muted ${styles.shoppingNotice}`}>
          Shopping checkmarks are cleared after a week.{" "}
          <button type="button" className={styles.inlineLink} onClick={onClearShoppingChecks}>
            Clear now
          </button>
        </p>
      ) : null}
    </aside>
  );
}
