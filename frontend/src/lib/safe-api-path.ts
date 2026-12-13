/**
 * Guards a backend path built from client-supplied ids (Server Action
 * arguments) before it is fetched with the admin's token: only letters,
 * digits, "-", "_" and "/" segments, and never "." or ".." segments, so an
 * id can't walk to another endpoint.
 */
export function safeApiPath(path: string): string {
  if (!/^[A-Za-z0-9/_-]*$/.test(path) || path.split("/").some((seg) => seg === "." || seg === "..")) {
    throw new Error("Bad id in request path");
  }
  return path;
}
