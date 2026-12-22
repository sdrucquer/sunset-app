import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sunset",
    short_name: "Sunset",
    description: "Know when to leave to catch a good sunset nearby.",
    start_url: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#17111F",
    theme_color: "#17111F",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
