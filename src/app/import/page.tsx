import { redirect } from "next/navigation";
import { ImportRecipeForm } from "@/components/ImportRecipeForm";
import { getCurrentUser } from "@/lib/auth/current-user";
import { listWritableCollectionsForUser } from "@/lib/store";
import styles from "@/app/styles/page.module.css";

interface ImportPageProps {
  searchParams: Promise<{ collectionId?: string }>;
}

export default async function ImportPage({ searchParams }: ImportPageProps) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/auth?next=/import");
  }
  const collections = await listWritableCollectionsForUser(user.id);
  if (collections.length === 0) {
    redirect("/collections");
  }
  const params = await searchParams;

  return (
    <section className={styles.page}>
      <h2 className={styles.heading}>Import recipe</h2>
      <ImportRecipeForm
        collections={collections}
        initialCollectionId={params.collectionId && collections.some((entry) => entry.id === params.collectionId) ? params.collectionId : collections[0]?.id ?? ""}
      />
    </section>
  );
}
