/** ShopKart files on the learner's machine in the practice labs (from the
 * course repo, github.com/webmagicinformatica/docker-shopkart). */

import { SEED_SQL } from "@/lib/sim/services";

export const SHOPKART_INDEX_HTML = "<!doctype html>\n<html lang=\"en\">\n<head>\n  <meta charset=\"utf-8\">\n  <meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n  <title>ShopKart</title>\n  <link rel=\"stylesheet\" href=\"style.css\">\n</head>\n<body>\n  <header>\n    <h1>Shop<span>Kart</span></h1>\n    <p id=\"status\">Connecting to the API\u2026</p>\n  </header>\n  <p id=\"banner\" hidden></p>\n  <main>\n    <section>\n      <h2>Products</h2>\n      <ul id=\"products\" class=\"grid\"></ul>\n    </section>\n    <aside>\n      <h2>Your cart</h2>\n      <ul id=\"cart\"></ul>\n      <p class=\"total\">Total: <strong id=\"total\">\u20b90</strong></p>\n      <button id=\"clear\" type=\"button\">Empty cart</button>\n    </aside>\n  </main>\n  <footer id=\"info\"></footer>\n  <script src=\"app.js\"></script>\n</body>\n</html>\n";

export const SHOPKART_NGINX_CONF = "# ShopKart web: static files + /api proxied to the API container (DNS name \"api\").\nserver {\n    listen 80;\n    server_name _;\n    root /usr/share/nginx/html;\n    index index.html;\n\n    location /api/ {\n        proxy_pass http://api:8000;\n        proxy_set_header Host $host;\n        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;\n    }\n\n    location = /health {\n        proxy_pass http://api:8000/health;\n    }\n\n    location / {\n        try_files $uri $uri/ /index.html;\n    }\n}\n";

/** app/ of the repo: the files the labs mount into containers. */
export const SHOPKART_APP_FILES: Record<string, string> = {
  "app/web/index.html": SHOPKART_INDEX_HTML,
  "app/web/app.js": "// ShopKart front end: plain JavaScript, talks to the API under /api.\n",
  "app/web/style.css": "/* ShopKart styles */\n",
  "app/nginx/default.conf": SHOPKART_NGINX_CONF,
  "app/api/seed.sql": SEED_SQL,
};
