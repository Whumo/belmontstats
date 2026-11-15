import type { MetadataRoute } from "next";
import { schoolConfig } from "@/config/school.config";

/** Home-screen install metadata: the logo is the app icon on phones. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${schoolConfig.name} Stats`,
    short_name: `${schoolConfig.name} Stats`,
    start_url: "/",
    display: "standalone",
    background_color: "#0b1220",
    theme_color: "#28559b",
    icons: [
      { src: "/images/app-icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/images/app-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
