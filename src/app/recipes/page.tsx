import Link from "next/link";
import { RecipeGrid } from "@/components/RecipeGrid";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listRecipeSummariesForUser } from "@/lib/store";
import styles from "@/app/styles/home.module.css";

interface RecipesPageProps {
  searchParams: Promise<{ q?: string }>;
}

export default async function RecipesPage({ searchParams }: RecipesPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth?next=/recipes");
  }

  const params = await searchParams;
  const query = params.q?.trim() ?? "";
  const recipes = await listRecipeSummariesForUser(user.id, query || undefined);

  return (
    <section className={styles.page}>
      <h2>
        {query ? <>Results for “{query}” <Link className="eyebrow" href="/recipes">Clear ×</Link></> : "Recipes"}
      </h2>
      {recipes.length ? <RecipeGrid recipes={recipes} /> : <p>No recipes found.</p>}
    </section>
  );
}
