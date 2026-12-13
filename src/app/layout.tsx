import type { Metadata } from "next";
import "./globals.css";
import styles from "@/app/styles/layout.module.css";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUser } from "@/lib/auth/current-user";

export const metadata: Metadata = {
  title: "Saveur",
  description: "Save and cook recipes without noise"
};

export default async function RootLayout({
  children
}: Readonly<{ children: React.ReactNode }>) {
  const user = await getCurrentUser();

  return (
    <html lang="en">
      <body>
        {user ? <SiteHeader user={user} /> : null}
        <main className={styles.pageMain}>
          {children}
        </main>
      </body>
    </html>
  );
}
