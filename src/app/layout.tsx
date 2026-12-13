/** Page metadata and shared navigation for Saveur. */

import type { Metadata, Viewport } from "next";
import { background, startupImages } from "@/lib/launch";
import "./globals.css";
import styles from "@/app/styles/layout.module.css";
import { SiteHeader } from "@/components/SiteHeader";
import { getCurrentUser } from "@/lib/auth/current-user";

export const viewport: Viewport = { themeColor: background };

export const metadata: Metadata = {
  title: "Saveur",
  description: "Save and cook recipes without noise",
  icons: {
    icon: "/launch/icon-32.png",
    apple: "/launch/icon-180.png"
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    startupImage: startupImages.map(({ url, media }) => ({ url, media }))
  }
};

/** Show navigation for signed-in cooks. */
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
