import { requireRole } from "@/lib/dal";
import { createUserAction } from "@/app/admin/users/actions";
import { PhoneNumberInput } from "@/components/auth/phone-number-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { AdminPage } from "@/components/admin/admin-page";
import { AdminNotice } from "@/components/admin/admin-notice";

const ROLES = ["STUDENT", "INSTRUCTOR", "ADMIN"] as const;

export default async function NewUserPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;

  return (
    <AdminPage title="New user" width="form">
      {error && <AdminNotice tone="error">{error}</AdminNotice>}
      <form action={createUserAction} className="flex flex-col gap-4">
        <label className="flex flex-col gap-1 text-sm">
          Name
          <input
            name="name"
            required
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Email
          <input
            name="email"
            type="email"
            required
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Password
          <input
            name="password"
            type="password"
            required
            minLength={8}
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <PhoneNumberInput name="phone_number" label="Phone number" required />
        <label className="flex flex-col gap-1 text-sm">
          Role
          <select name="role" defaultValue="STUDENT" className="rounded-md border border-border bg-surface px-3 py-2">
            {ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </label>
        <SubmitButton className="mt-2 rounded-md bg-accent px-4 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Create User
        </SubmitButton>
      </form>
    </AdminPage>
  );
}
