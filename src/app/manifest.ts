
import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Gustta Truco",
    short_name: "Gustta Truco",
    description: "O marcador oficial do Gustta.",
    start_url: "/",
    display: "standalone",
    background_color: "#071d16",
    theme_color: "#071d16",
    orientation: "portrait",
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
