import type { MetadataRoute } from "next";

/** Lets visitors install the site as an app ("Add to Home Screen"). On
 * iPhone/iPad that's also what makes push notifications possible. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "WebMagic Informatica",
    short_name: "WebMagic",
    description: "Free, hands-on courses in Cloud, DevOps and AI.",
    start_url: "/student/my-courses",
    scope: "/",
    display: "standalone",
    background_color: "#0b1020",
    theme_color: "#0b1020",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
