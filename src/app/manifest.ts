/** Installation settings for Saveur. */

import type { MetadataRoute } from "next";
import { background } from "@/lib/launch";

/** Open the home page in a standalone window. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Saveur",
    start_url: "/",
    display: "standalone",
    background_color: background,
    theme_color: background,
    icons: [
      { src: "/launch/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/saveur.png", sizes: "512x512", type: "image/png" },
      { src: "/saveur.png", sizes: "512x512", type: "image/png", purpose: "maskable" }
    ]
  };
}
