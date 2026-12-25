import { requireRole } from "@/lib/dal";
import { apiFetch } from "@/lib/api-client";
import { Tool } from "@/lib/types";
import { createToolAction, deleteToolAction, updateToolAction } from "@/app/admin/tools/actions";
import { SubmitButton } from "@/components/ui/submit-button";
import { ConfirmSubmitButton } from "@/components/ui/confirm-submit-button";
import { FileUploadField } from "@/components/course-editor/file-upload-field";
import { ToolAvatar } from "@/components/ui/tool-icon";
import { AdminPageTabs, REFERENCE_DATA_TABS } from "@/components/admin/admin-page-tabs";

function ToolRow({ tool }: { tool: Tool }) {
  const iconInputId = `tool-icon-${tool.id}`;
  return (
    <li className="flex flex-col gap-2 rounded-md border border-border bg-surface p-4">
      <form
        action={updateToolAction.bind(null, tool.id)}
        className="flex flex-wrap items-center gap-3"
      >
        <ToolAvatar tool={tool} size={32} />
        <input
          name="name"
          defaultValue={tool.name}
          required
          className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
        />
        <input id={iconInputId} name="icon_url" type="hidden" defaultValue={tool.icon_url ?? ""} />
        {tool.kind === "CERT" && (
          <div className="flex w-full gap-2">
            <input
              name="exam_code"
              defaultValue={tool.exam_code ?? ""}
              placeholder="Exam code (e.g. AIF-C01)"
              aria-label={`Exam code for ${tool.name}`}
              maxLength={50}
              className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
            <input
              name="level"
              defaultValue={tool.level ?? ""}
              placeholder="Level (e.g. Foundational)"
              aria-label={`Level for ${tool.name}`}
              maxLength={50}
              className="min-w-0 flex-1 rounded-md border border-border bg-surface px-3 py-2 text-sm"
            />
          </div>
        )}
        <FileUploadField targetInputId={iconInputId} kind="TOOL_ICON" />
        <SubmitButton className="rounded-md border border-border px-3 py-1.5 text-xs hover:bg-background">
          Save
        </SubmitButton>
      </form>
      <form action={deleteToolAction.bind(null, tool.id)} className="self-end">
        <ConfirmSubmitButton
          className="text-xs text-danger"
          title={`Delete "${tool.name}"?`}
          message="This cannot be undone."
        >
          Delete
        </ConfirmSubmitButton>
      </form>
    </li>
  );
}

function ToolSection({ title, tools, empty }: { title: string; tools: Tool[]; empty: string }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-sm font-semibold uppercase tracking-wide text-muted">{title}</h2>
      {tools.length === 0 ? (
        <p className="text-sm text-muted">{empty}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {tools.map((tool) => (
            <ToolRow key={tool.id} tool={tool} />
          ))}
        </ul>
      )}
    </section>
  );
}

export default async function AdminToolsPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  await requireRole("ADMIN");
  const { error } = await searchParams;
  const tools = await apiFetch<Tool[]>("/api/admin/tools");
  const toolItems = tools.filter((t) => t.kind === "TOOL");
  const certItems = tools.filter((t) => t.kind === "CERT");
  const hiringPartners = tools.filter((t) => t.kind === "HIRING_PARTNER");
  const financingPartners = tools.filter((t) => t.kind === "FINANCING_PARTNER");

  return (
    <main className="flex flex-1 flex-col gap-6 p-8">
      <AdminPageTabs tabs={REFERENCE_DATA_TABS} />
      <div>
        <h1 className="text-xl font-semibold">Tools, Certs & Companies</h1>
        <p className="mt-1 text-sm text-muted">
          Tools and certifications typed into a course/event/classroom/learning
          path/certification&apos;s &quot;Tools taught&quot; and &quot;Certification prep&quot;
          fields resolve to entries here. Hiring/financing partner logos are attached to a
          classroom from its own Companies tab instead, and are added or edited here directly.
          Adding any of the four kinds below auto-matches an icon from Simple Icons where
          possible -- fix up a name or upload/replace an icon by hand for anything that
          didn&apos;t match. Upload the official logo as it is: the site measures each icon
          when it&apos;s saved and flips black logos in the dark theme and white or pale ones in
          the light theme by itself (logos that read on both are left alone).
        </p>
      </div>

      {error && (
        <div className="rounded border border-danger/40 bg-danger/10 p-3 text-sm text-danger">
          {error}
        </div>
      )}

      <form
        action={createToolAction}
        className="flex flex-wrap items-end gap-3 rounded-md border border-border bg-surface p-4"
      >
        <label className="flex flex-1 flex-col gap-1 text-sm">
          Name
          <input
            name="name"
            required
            placeholder="e.g. Figma"
            className="rounded-md border border-border bg-surface px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Kind
          <select name="kind" className="rounded-md border border-border bg-surface px-3 py-2">
            <option value="TOOL">Tool</option>
            <option value="CERT">Certification</option>
            <option value="HIRING_PARTNER">Hiring partner</option>
            <option value="FINANCING_PARTNER">Financing partner</option>
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm">
          Icon (optional)
          <input id="new-tool-icon-url" name="icon_url" type="hidden" />
          <FileUploadField targetInputId="new-tool-icon-url" kind="TOOL_ICON" />
        </label>
        <SubmitButton className="rounded-md bg-accent px-3 py-2 text-sm text-accent-foreground hover:bg-accent-hover">
          Add
        </SubmitButton>
      </form>

      <ToolSection title="Tools" tools={toolItems} empty="No tools yet." />
      <ToolSection title="Certifications" tools={certItems} empty="No certifications yet." />
      <ToolSection
        title="Hiring Partners"
        tools={hiringPartners}
        empty="No hiring partners yet."
      />
      <ToolSection
        title="Financing Partners"
        tools={financingPartners}
        empty="No financing partners yet."
      />
    </main>
  );
}
