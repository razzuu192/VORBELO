import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vorbelo",
    short_name: "Vorbelo",
    description: "Learn without limits.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f5fb",
    theme_color: "#2438c9",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
