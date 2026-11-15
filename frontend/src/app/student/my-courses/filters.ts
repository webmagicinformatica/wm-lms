// Shared by the My Courses server page and its client toolbar.

export type CourseTab = "progress" | "completed" | "all";
export type CourseSort = "recent" | "progress" | "title";

export const COURSE_TABS: { key: CourseTab; label: string }[] = [
  { key: "progress", label: "In progress" },
  { key: "completed", label: "Completed" },
  { key: "all", label: "All" },
];

export const COURSE_SORTS: { key: CourseSort; label: string }[] = [
  { key: "recent", label: "Recently studied" },
  { key: "progress", label: "Progress" },
  { key: "title", label: "A–Z" },
];

export const tabId = (key: CourseTab) => `my-courses-tab-${key}`;
export const PANEL_ID = "my-courses-panel";

export function parseTab(value: string | undefined): CourseTab {
  return value === "completed" || value === "all" ? value : "progress";
}

export function parseSort(value: string | undefined): CourseSort {
  return value === "progress" || value === "title" ? value : "recent";
}
