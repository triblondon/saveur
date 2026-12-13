import Link from "next/link";
import { RecipeGrid } from "@/components/RecipeGrid";
import { notFound } from "next/navigation";
import { CollectionOwnerControls } from "@/components/CollectionOwnerControls";
import { getCurrentUser } from "@/lib/auth/current-user";
import {
  getCollectionDetailForUser,
  listWritableCollectionsForUser
} from "@/lib/store";
import styles from "@/app/styles/collections.module.css";

interface CollectionPageProps {
  params: Promise<{ id: string }>;
}

export default async function CollectionPage({ params }: CollectionPageProps) {
  const { id } = await params;
  const user = await getCurrentUser();
  const collection = await getCollectionDetailForUser(id, user?.id ?? null);

  if (!collection) {
    notFound();
  }

  const writableCollections =
    user && collection.role === "OWNER" ? await listWritableCollectionsForUser(user.id) : [];
  const roleLabel =
    collection.role === "OWNER"
      ? "Owned by you"
      : collection.role === "COLLABORATOR"
        ? "Collaborator access"
        : "Viewer access";

  return (
    <section className={styles.page}>
      <header className={styles.collectionHero}>
        <div className={styles.collectionHeroIntro}>
          <h2 className={styles.collectionHeroTitle}>{collection.name}</h2>
          <p className={`muted ${styles.collectionMeta}`}>
            {collection.visibility === "public" ? "Public (direct-link only)" : "Private"} · {roleLabel}
          </p>
          {collection.description ? (
            <p className={styles.collectionDescription}>{collection.description}</p>
          ) : null}
        </div>
        <div className={styles.collectionActionButtons}>
          {user ? (
            <>
              <Link
                href={`/new?collectionId=${collection.id}` as never}
                className={styles.collectionActionButton}
              >
                Add recipe
              </Link>
              <Link
                href={`/import?collectionId=${collection.id}` as never}
                className={styles.collectionActionButton}
              >
                Import recipe
              </Link>
            </>
          ) : null}
        </div>
      </header>

      {collection.recipes.length === 0 ? (
        <article className="card">
          <p className="muted">No recipes in this collection yet.</p>
          {user ? (
            <Link href={`/import?collectionId=${collection.id}` as never}>Import the first recipe</Link>
          ) : null}
        </article>
      ) : (
        <RecipeGrid recipes={collection.recipes} />
      )}

      {user && collection.role === "OWNER" ? (
        <CollectionOwnerControls collection={collection} writableCollections={writableCollections} />
      ) : null}
    </section>
  );
}
