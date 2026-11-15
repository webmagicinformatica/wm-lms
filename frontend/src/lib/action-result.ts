/**
 * What an admin Server Action returns instead of throwing. Next.js strips
 * thrown error messages in production builds ("An error occurred in the
 * Server Components render"), so an action that wants the client to show
 * the backend's actual reason (e.g. "Cannot delete a form that already has
 * submissions") has to return it as data. Pair with handleActionError
 * (lib/action-error.ts) on the server and useToast().fromResult on the client.
 */
export type ActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

/** Outcome of a bulk action that settles each item independently. */
export type BulkActionResult = { succeeded: number; failed: number };
