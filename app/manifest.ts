import type { MetadataRoute } from "next";

// Makes the app installable (v1.0). Replace the files in public/icons with your own art, same names.
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Verity Chat",
    short_name: "Verity",
    description: "A joke fan-made chat app with Verity. Unofficial fan parody.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#ffd21f",
    theme_color: "#ffd21f",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
