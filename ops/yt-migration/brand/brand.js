// WebMagic Informatica branding for the old dabeer.ai lessons (P8-27).
// Loaded right after the source repo's assets/logo.js: every scene that drew the dabeer.ai logo (LOGO_DB) now draws
// the WebMagic lockup our renderer uses (cloud mark + "WebMagic" in yellow, "Informatica" in the ink colour), and the
// outro handles line (Instagram + YouTube @dabeer.ai) becomes the site address.
(function () {
  const cloud = `<path d="M31 64 H92 A19 19 0 1 0 83.7 27.9 A24 24 0 0 0 36 30.8 A17 17 0 1 0 31 64 Z" stroke="#F8B304" stroke-width="6.5" stroke-linejoin="round" fill="none"/>
<path d="M45 51 L56 40 L64 47 L79 32" stroke="#F3F5FA" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`;
  // Same 630 x 325 box as the logo it replaces, so every layout keeps its size and position.
  window.LOGO_DB = (ink = "#FFFFFF", w = 300) => `<svg width="${w}" height="${Math.round((w * 325) / 630)}" viewBox="0 0 630 325" style="display:block">
<g transform="translate(14,84) scale(1.95) translate(-9,-3)">${cloud.replace(/#F3F5FA/g, ink)}</g>
<text x="240" y="154" font-family="Outfit" font-weight="600" font-size="74" letter-spacing="-1" fill="#F8B304">WebMagic</text>
<text x="240" y="240" font-family="Outfit" font-weight="600" font-size="74" letter-spacing="-1" fill="${ink}">Informatica</text></svg>`;
  window.LOGO = window.LOGO_DB;
  window.HANDLES = `<span style="display:inline-flex;align-items:center;gap:14px">webmagicinformatica.com</span>`;
})();
