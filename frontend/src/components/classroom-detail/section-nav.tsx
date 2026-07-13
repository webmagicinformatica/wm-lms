const SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "learning-path", label: "Learning Path" },
  { id: "skills-tools", label: "Skills & Tools" },
  { id: "career-support", label: "Career Support" },
  { id: "reviews", label: "Reviews" },
  { id: "pricing", label: "Pricing" },
  { id: "faqs", label: "FAQs" },
];

/** Anchor-link jump nav, sticky just below the site header -- mirrors the
 * tab strip on course-marketing landing pages (Overview / Learning Path /
 * ... / FAQs). Native `<a href="#id">` + `scroll-mt-*` on each section's id
 * target, no JS/scrollspy -- active-tab highlighting would need a scroll
 * listener this page doesn't otherwise need. */
export function SectionNav({ availableIds }: { availableIds: Set<string> }) {
  const items = SECTIONS.filter((s) => availableIds.has(s.id));
  if (items.length === 0) return null;

  return (
    <nav className="sticky top-16 z-30 border-b border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
      <div className="mx-auto flex w-full max-w-7xl gap-1 overflow-x-auto px-6">
        {items.map((item) => (
          <a
            key={item.id}
            href={`#${item.id}`}
            className="shrink-0 whitespace-nowrap border-b-2 border-transparent px-3 py-3 text-sm font-medium text-muted transition-colors hover:border-accent hover:text-foreground"
          >
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
