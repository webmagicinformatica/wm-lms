"use client";

import { useRouter } from "next/navigation";

export function InstructorSelect({
  instructors,
  selectedId,
  basePath,
}: {
  instructors: { id: string; name: string; email: string }[];
  selectedId: string | undefined;
  basePath: string;
}) {
  const router = useRouter();

  function handleChange(e: React.ChangeEvent<HTMLSelectElement>) {
    const value = e.target.value;
    router.push(value ? `${basePath}?instructor_id=${value}` : basePath);
  }

  return (
    <label className="flex min-w-[260px] flex-col gap-1 text-sm">
      Instructor
      <select
        defaultValue={selectedId ?? ""}
        onChange={handleChange}
        className="rounded-md border border-border bg-surface px-3 py-2"
      >
        <option value="">Select an instructor</option>
        {instructors.map((instructor) => (
          <option key={instructor.id} value={instructor.id}>
            {instructor.name} ({instructor.email})
          </option>
        ))}
      </select>
    </label>
  );
}
