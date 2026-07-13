# Marketing images

This folder is mounted from the host as a Docker volume (see `docker-compose.yml`),
so real images can be dropped in here and picked up immediately — no code change,
no rebuild, just restart the frontend container (or nothing at all, since Next.js
serves `public/` files straight off disk).

Recognized files (the homepage checks for these and falls back to a built-in
illustration if a file isn't present):

- `hero.jpg` / `hero.png` / `hero.webp` — the hero section's right-side image
  (currently a placeholder SVG architecture-diagram illustration is shown
  instead, since no real photo has been supplied yet).
- `blog-hero.jpg` / `blog-hero.png` / `blog-hero.webp` — full-bleed banner
  image behind the "Blog" heading at the top of /blog. Falls back to a plain
  text banner (no image) if not present.

Recommended size: at least 1200x900px, landscape/4:3-ish, since it renders at
roughly that aspect ratio next to the hero text. For `blog-hero`, a wide
landscape image (at least 1600x400px) works best since it spans the full
page width at a shorter height.
