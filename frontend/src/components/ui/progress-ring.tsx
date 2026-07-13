export function ProgressRing({ percent }: { percent: number }) {
  const clamped = Math.max(0, Math.min(100, percent));
  return (
    <div
      className="relative flex h-24 w-24 shrink-0 items-center justify-center rounded-full"
      style={{
        background: `conic-gradient(var(--accent) ${clamped * 3.6}deg, var(--border-color) 0deg)`,
      }}
    >
      <div className="flex h-[4.5rem] w-[4.5rem] items-center justify-center rounded-full bg-surface">
        <span className="text-lg font-bold text-foreground">{clamped}%</span>
      </div>
    </div>
  );
}
