/**
 * What the programs inside the practice containers say: ShopKart's seed
 * data, a tiny `psql` that understands the SQL the labs use on the
 * products table, and psql's table layout.
 */

export type Product = { id: number; name: string; category: string; price_inr: number; stock: number };

/** app/api/seed.sql in the course repo (docker-shopkart). */
export const SEED_PRODUCTS: Product[] = [
  { id: 1, name: "Cotton Kurta", category: "Clothing", price_inr: 899, stock: 40 },
  { id: 2, name: "Running Shoes", category: "Footwear", price_inr: 2499, stock: 25 },
  { id: 3, name: "Steel Water Bottle", category: "Home", price_inr: 549, stock: 120 },
  { id: 4, name: "Wireless Earbuds", category: "Electronics", price_inr: 1799, stock: 60 },
  { id: 5, name: "Masala Chai Tin", category: "Grocery", price_inr: 299, stock: 200 },
  { id: 6, name: "Laptop Backpack", category: "Bags", price_inr: 1499, stock: 35 },
  { id: 7, name: "LED Desk Lamp", category: "Home", price_inr: 999, stock: 50 },
  { id: 8, name: "Yoga Mat", category: "Fitness", price_inr: 749, stock: 80 },
];

export const SEED_SQL = `-- ShopKart seed data. Works on PostgreSQL (in a container) and on SQLite (local run).
CREATE TABLE IF NOT EXISTS products (
    id        INTEGER PRIMARY KEY,
    name      TEXT    NOT NULL,
    category  TEXT    NOT NULL,
    price_inr INTEGER NOT NULL,
    stock     INTEGER NOT NULL DEFAULT 0
);

INSERT INTO products (id, name, category, price_inr, stock) VALUES
    (1, 'Cotton Kurta',          'Clothing',    899,  40),
    (2, 'Running Shoes',         'Footwear',   2499,  25),
    (3, 'Steel Water Bottle',    'Home',        549, 120),
    (4, 'Wireless Earbuds',      'Electronics',1799,  60),
    (5, 'Masala Chai Tin',       'Grocery',     299, 200),
    (6, 'Laptop Backpack',       'Bags',       1499,  35),
    (7, 'LED Desk Lamp',         'Home',        999,  50),
    (8, 'Yoga Mat',              'Fitness',     749,  80)
ON CONFLICT (id) DO NOTHING;`;

const COLUMNS: (keyof Product)[] = ["id", "name", "category", "price_inr", "stock"];
const NUMERIC = new Set(["id", "price_inr", "stock", "count"]);

/** psql's aligned output: centred headers, numbers right, text left. */
export function psqlTable(cols: string[], rows: (string | number)[][]): string {
  const widths = cols.map((c, i) => Math.max(c.length, ...rows.map((r) => String(r[i]).length)));
  const centre = (s: string, w: number) => {
    const left = Math.floor((w - s.length) / 2);
    return " ".repeat(left) + s + " ".repeat(w - s.length - left);
  };
  const head = cols.map((c, i) => ` ${centre(c, widths[i])} `).join("|");
  const rule = widths.map((w) => "-".repeat(w + 2)).join("+");
  const body = rows.map((r) =>
    r
      .map((v, i) => {
        const s = String(v);
        const cell = NUMERIC.has(cols[i]) ? s.padStart(widths[i]) : s.padEnd(widths[i]);
        return i === r.length - 1 && !NUMERIC.has(cols[i]) ? ` ${cell.trimEnd()}` : ` ${cell} `;
      })
      .join("|")
      .replace(/\s+$/, (m) => (NUMERIC.has(cols[cols.length - 1]) ? "" : m)),
  );
  return [head, rule, ...body, `(${rows.length} row${rows.length === 1 ? "" : "s"})`, ""].join("\n");
}

function parseValues(list: string): (string | number)[] | null {
  const out: (string | number)[] = [];
  const re = /\s*(?:'((?:[^']|'')*)'|(-?\d+))\s*(?:,|$)/y;
  let m: RegExpExecArray | null;
  re.lastIndex = 0;
  while (re.lastIndex < list.length && (m = re.exec(list))) {
    out.push(m[1] !== undefined ? m[1].replace(/''/g, "'") : Number(m[2]));
  }
  return re.lastIndex >= list.length || out.length === 5 ? out : null;
}

/**
 * Runs one SQL statement against the products table (null = the table
 * doesn't exist yet). Returns psql's output and whether it succeeded.
 */
export function runSql(
  sql: string,
  products: Product[] | null,
): { out: string; ok: boolean; products: Product[] | null } {
  const s = sql.trim().replace(/;\s*$/, "").trim();
  const noTable = (word: string) => {
    const at = s.toLowerCase().indexOf("products");
    return {
      out: `ERROR:  relation "products" does not exist\nLINE 1: ${s};\n${" ".repeat(Math.max(0, at + 8))}^`,
      ok: false,
      products,
    };
    void word;
  };
  if (/^select\s+1(\s+as\s+\w+)?$/i.test(s)) return { out: psqlTable(["?column?"], [[1]]), ok: true, products };

  let m = s.match(/^select\s+count\(\*\)\s+from\s+products$/i);
  if (m) {
    if (!products) return noTable("count");
    return { out: psqlTable(["count"], [[products.length]]), ok: true, products };
  }

  m = s.match(/^select\s+(.+?)\s+from\s+products(?:\s+where\s+id\s*=\s*(\d+))?(?:\s+order\s+by\s+id)?(?:\s+limit\s+(\d+))?$/i);
  if (m) {
    if (!products) return noTable("select");
    const cols = m[1].trim() === "*" ? COLUMNS : (m[1].split(",").map((c) => c.trim().toLowerCase()) as (keyof Product)[]);
    const bad = cols.find((c) => !COLUMNS.includes(c));
    if (bad) return { out: `ERROR:  column "${bad}" does not exist`, ok: false, products };
    let rows = [...products].sort((a, b) => a.id - b.id);
    if (m[2]) rows = rows.filter((p) => p.id === Number(m![2]));
    if (m[3]) rows = rows.slice(0, Number(m[3]));
    return { out: psqlTable(cols, rows.map((p) => cols.map((c) => p[c]))), ok: true, products };
  }

  m = s.match(/^insert\s+into\s+products\s*(?:\(([^)]*)\))?\s*values\s*\((.*)\)$/i);
  if (m) {
    if (!products) return noTable("insert");
    const cols = m[1] ? (m[1].split(",").map((c) => c.trim().toLowerCase()) as (keyof Product)[]) : COLUMNS;
    const vals = parseValues(m[2]);
    if (!vals || vals.length !== cols.length) return { out: `ERROR:  INSERT has more target columns than expressions`, ok: false, products };
    const row: Product = { id: 0, name: "", category: "", price_inr: 0, stock: 0 };
    cols.forEach((c, i) => ((row as Record<string, unknown>)[c] = vals[i]));
    if (products.some((p) => p.id === row.id)) {
      return {
        out: `ERROR:  duplicate key value violates unique constraint "products_pkey"\nDETAIL:  Key (id)=(${row.id}) already exists.`,
        ok: false,
        products,
      };
    }
    return { out: "INSERT 0 1", ok: true, products: [...products, row] };
  }

  m = s.match(/^delete\s+from\s+products\s+where\s+id\s*=\s*(\d+)$/i);
  if (m) {
    if (!products) return noTable("delete");
    const left = products.filter((p) => p.id !== Number(m![1]));
    return { out: `DELETE ${products.length - left.length}`, ok: true, products: left };
  }

  if (/^\\dt$/.test(s)) {
    if (!products) return { out: "Did not find any relations.", ok: true, products };
    return {
      out: "          List of tables\n Schema |   Name   | Type  |  Owner   \n--------+----------+-------+----------\n public | products | table | shopkart\n(1 row)\n",
      ok: true,
      products,
    };
  }

  return {
    out: `(This lab's psql understands SELECT, INSERT and DELETE on the products table, e.g.\n psql -U shopkart -c 'SELECT count(*) FROM products;')`,
    ok: false,
    products,
  };
}
