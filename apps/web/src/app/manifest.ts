import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "iinone",
    short_name: "iinone",
    description: "Certification lifecycle management for ISO/IEC 17021-1 certification bodies.",
    start_url: "/",
    display: "standalone",
    background_color: "#fbf9f4",
    theme_color: "#0b3b2f",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
