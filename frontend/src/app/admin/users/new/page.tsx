import { requireRole } from "@/lib/dal";
import { createUserAction } from "@/app/admin/users/actions";
import { PhoneNumberInput } from "@/components/auth/phone-number-input";
import { SubmitButton } from "@/components/ui/submit-button";

const ROLES = ["STUDENT", "INSTRUCTOR", "ADMIN"] as const;

export default async function NewUserPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 p-8">
      <h1 className="text-xl font-semibold">New User</h1>
      {error && (
        <div className="rounded border border-red-300 bg-red-50 p-3 text-sm text-red-800">{error}</div>
      )}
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
    </main>
  );
}
