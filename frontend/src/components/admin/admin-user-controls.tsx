import { setCommunityBanAction, setUserRoleAction } from "@/app/admin/users/actions";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { SubmitButton } from "@/components/ui/submit-button";
import { AdminUser } from "@/lib/types";

const ROLE_OPTIONS: { value: AdminUser["role"]; label: string }[] = [
  { value: "STUDENT", label: "Student" },
  { value: "INSTRUCTOR", label: "Instructor" },
  { value: "ADMIN", label: "Admin" },
];

const FIELD =
  "rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/40";
const GHOST_BUTTON =
  "inline-flex min-h-10 items-center justify-center rounded-md border border-border px-3 text-sm font-medium hover:bg-background focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:opacity-50";

/**
 * Role change + community ban for one user. Shared by the list drawer and
 * the full user page; `returnTo` is where the Server Action lands afterwards
 * (must be an /admin/users path).
 */
export function AdminUserAccountControls({
  user,
  isSelf,
  returnTo,
}: {
  user: Pick<AdminUser, "id" | "role" | "community_banned">;
  isSelf: boolean;
  returnTo: string;
}) {
  return (
    <div className="flex flex-col gap-4">
      <form action={setUserRoleAction.bind(null, user.id)} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="return_to" value={returnTo} />
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-xs font-medium text-muted">Role</span>
          <select name="role" defaultValue={user.role} disabled={isSelf} className={FIELD}>
            {ROLE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <SubmitButton className={GHOST_BUTTON} disabled={isSelf} pendingLabel="Saving...">
          Change role
        </SubmitButton>
        {isSelf && <p className="w-full text-xs text-muted">You can&apos;t change your own role.</p>}
      </form>

      <form
        action={setCommunityBanAction.bind(null, user.id)}
        className="flex flex-wrap items-center justify-between gap-2"
      >
        <input type="hidden" name="return_to" value={returnTo} />
        <input type="hidden" name="banned" value={user.community_banned ? "false" : "true"} />
        <div className="text-sm">
          <div className="font-medium">Community</div>
          <div className="text-xs text-muted">
            {user.community_banned
              ? "Banned: can read, but not post, reply, upvote or report."
              : "Can post, reply, upvote and report."}
          </div>
        </div>
        <SubmitButton className={GHOST_BUTTON} disabled={isSelf} pendingLabel="Saving...">
          {user.community_banned ? "Lift community ban" : "Ban from community"}
        </SubmitButton>
      </form>
    </div>
  );
}

/** Typed-email delete confirmation; hidden for the signed-in admin. */
export function AdminUserDangerZone({
  name,
  email,
  action,
  returnTo,
}: {
  name: string;
  email: string;
  action: (formData: FormData) => void | Promise<void>;
  returnTo?: string;
}) {
  return (
    <section
      aria-labelledby="user-danger-zone"
      className="flex flex-col gap-3 rounded-xl border border-red-300 bg-surface p-4 dark:border-red-500/40"
    >
      <h3 id="user-danger-zone" className="text-sm font-semibold text-red-700 dark:text-red-400">
        Danger zone
      </h3>
      <form action={action}>
        {returnTo && <input type="hidden" name="return_to" value={returnTo} />}
        <p className="mb-3 text-sm text-muted">
          Deleting is permanent. Users who still have enrollments, orders, certificates or authored content
          can&apos;t be deleted until those records are removed or reassigned.
        </p>
        <ConfirmSubmitButton
          title={`Delete ${name}?`}
          message="Their account is permanently removed. This cannot be undone."
          confirmText={email}
          confirmLabel="Delete user"
          pendingLabel="Deleting..."
        >
          Delete user
        </ConfirmSubmitButton>
      </form>
    </section>
  );
}
