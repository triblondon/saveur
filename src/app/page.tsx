/** Welcome screen and collection previews for the signed-in cook. */

import Link from "next/link";
import { HomeRecipes } from "@/components/HomeRecipes";
import { AppLogo } from "@/components/AppLogo";
import { getCurrentUser } from "@/lib/auth/current-user";
import { getHomeRecipes } from "@/lib/store";
import { getDinnerChoices, getRecipeDay } from "@/lib/tonights-pick";
import styles from "@/app/styles/home.module.css";

interface HomeProps {
  searchParams: Promise<{ q?: string }>;
}

/** Load search results or recent recipes for each collection. */
export default async function Home({ searchParams }: HomeProps) {
  const user = await getCurrentUser();
  const params = await searchParams;
  const query = params.q?.trim() ?? "";

  if (!user) {
    return (
      <section className={styles.loggedOutShell}>
        <article className={styles.loggedOutHero}>
          <AppLogo className={styles.loggedOutWordmark} />
          <p className={`muted ${styles.loggedOutLead}`}>
            Collect your recipes, share cookbooks and cook together.
          </p>
          <Link href="/auth" className={styles.cta}>
            Sign in or register
          </Link>
        </article>
      </section>
    );
  }

  const groups = await getHomeRecipes(user.id, query);
  const day = getRecipeDay(new Date());

  return (
    <section className={styles.page}>
      {query && <h2>Results for “{query}” <Link className="eyebrow" href="/">Clear ×</Link></h2>}
      {!groups.some(group => group.recipes.length) ? (
        <p>{query ? "No matching recipes." : "No recipes yet."} <Link href="/collections">View collections ↗</Link></p>
      ) : (
        <HomeRecipes
          key={day}
          initialDay={day}
          groups={groups.map(({ collection, recipes }) => ({ collection, recipes: recipes.slice(0, 6) }))}
          choices={query ? [] : getDinnerChoices(groups.flatMap(group => group.recipes))}
        />
      )}
    </section>
  );
}
