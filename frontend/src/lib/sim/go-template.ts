/**
 * A small subset of Go's text/template, enough for the `--format` strings
 * the Docker labs teach: `{{.A.B}}`, `{{json .X}}`, `{{range .X}}...{{end}}`
 * (over arrays and maps, map keys in sorted order like Go), `{{println}}`,
 * `{{.}}` and `\t` / `\n` escapes as Docker's CLI expands them.
 *
 * Errors come back in Docker's shape: `template parsing error: ...`.
 */

type Node =
  | { kind: "text"; text: string }
  | { kind: "field"; path: string[]; json: boolean; raw: string; col: number }
  | { kind: "println" }
  | { kind: "range"; path: string[]; body: Node[] };

export class TemplateError extends Error {}

function parsePath(expr: string): string[] | null {
  if (expr === ".") return [];
  if (!/^(\.[A-Za-z_][\w]*)+$/.test(expr)) return null;
  return expr.slice(1).split(".");
}

function parse(tpl: string): Node[] {
  const root: Node[] = [];
  const stack: Node[][] = [root];
  const re = /\{\{-?\s*(.*?)\s*-?\}\}/g;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(tpl))) {
    const cur = stack[stack.length - 1];
    if (m.index > last) cur.push({ kind: "text", text: tpl.slice(last, m.index) });
    last = re.lastIndex;
    const action = m[1].trim();
    const col = m.index + 2;
    if (action === "println") cur.push({ kind: "println" });
    else if (action === "end") {
      if (stack.length === 1) throw new TemplateError(`template: :1: unexpected {{end}}`);
      stack.pop();
    } else if (action.startsWith("range ")) {
      const path = parsePath(action.slice(6).trim());
      if (!path) throw new TemplateError(`template: :1: unsupported range "${action.slice(6).trim()}" in this lab`);
      const node: Node = { kind: "range", path, body: [] };
      cur.push(node);
      stack.push(node.body);
    } else if (action.startsWith("json ")) {
      const path = parsePath(action.slice(5).trim());
      if (!path) throw new TemplateError(`template: :1: function "${action.split(" ")[0]}" not defined`);
      cur.push({ kind: "field", path, json: true, raw: action.slice(5).trim(), col });
    } else {
      const path = parsePath(action);
      if (!path) {
        const fn = action.split(/\s+/)[0];
        throw new TemplateError(
          fn.startsWith(".") ? `template: :1: bad character in "${action}"` : `template: :1: function "${fn}" not defined`,
        );
      }
      cur.push({ kind: "field", path, json: false, raw: action, col });
    }
  }
  if (stack.length > 1) throw new TemplateError("template: :1: unexpected EOF");
  if (last < tpl.length) stack[0].push({ kind: "text", text: tpl.slice(last) });
  return root;
}

function lookup(value: unknown, path: string[], raw: string, col: number): unknown {
  let v = value;
  let at = col;
  for (const key of path) {
    if (v && typeof v === "object" && !Array.isArray(v)) {
      const obj = v as Record<string, unknown>;
      if (!(key in obj)) {
        throw new TemplateError(`template: :1:${at}: executing "" at <${raw}>: map has no entry for key "${key}"`);
      }
      v = obj[key];
    } else {
      throw new TemplateError(`template: :1:${at}: executing "" at <${raw}>: can't evaluate field ${key}`);
    }
    at += key.length + 1;
  }
  return v;
}

function show(v: unknown): string {
  if (v === null || v === undefined) return "<no value>";
  if (Array.isArray(v)) return `[${v.map(show).join(" ")}]`;
  if (typeof v === "object") {
    const entries = Object.keys(v as object)
      .sort()
      .map((k) => `${k}:${show((v as Record<string, unknown>)[k])}`);
    return `map[${entries.join(" ")}]`;
  }
  return String(v);
}

function run(nodes: Node[], dot: unknown): string {
  let out = "";
  for (const n of nodes) {
    if (n.kind === "text") out += n.text;
    else if (n.kind === "println") out += "\n";
    else if (n.kind === "field") {
      const v = lookup(dot, n.path, n.raw, n.col);
      out += n.json ? JSON.stringify(v ?? null) : show(v);
    } else {
      const v = lookup(dot, n.path, ".", 0);
      if (Array.isArray(v)) for (const item of v) out += run(n.body, item);
      else if (v && typeof v === "object") {
        for (const k of Object.keys(v).sort()) out += run(n.body, (v as Record<string, unknown>)[k]);
      }
    }
  }
  return out;
}

/** Renders `tpl` against `data`. Throws TemplateError with Docker's message. */
export function renderTemplate(tpl: string, data: unknown): string {
  const text = tpl.replace(/\\t/g, "\t").replace(/\\n/g, "\n");
  try {
    return run(parse(text), data);
  } catch (e) {
    if (e instanceof TemplateError) throw new TemplateError(`template parsing error: ${e.message}`);
    throw e;
  }
}
