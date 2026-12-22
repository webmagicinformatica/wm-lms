/** Icons for the video player controls (24px grid, currentColor). */

type P = { className?: string };
const base = "h-5 w-5";

function Svg({ className = base, children, fill = false }: P & { children: React.ReactNode; fill?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill={fill ? "currentColor" : "none"}
      stroke={fill ? "none" : "currentColor"}
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  );
}

export function PlayIcon({ className }: P) {
  return (
    <Svg className={className} fill>
      <path d="M8 5.14v13.72a1 1 0 0 0 1.5.86l11.04-6.86a1 1 0 0 0 0-1.72L9.5 4.28A1 1 0 0 0 8 5.14Z" />
    </Svg>
  );
}

export function PauseIcon({ className }: P) {
  return (
    <Svg className={className} fill>
      <rect x="6" y="4.5" width="4" height="15" rx="1.2" />
      <rect x="14" y="4.5" width="4" height="15" rx="1.2" />
    </Svg>
  );
}

function SkipArrow({ className, forward }: P & { forward: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className ?? base} fill="none" aria-hidden="true" focusable="false">
      <g stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" transform={forward ? "translate(24 0) scale(-1 1)" : undefined}>
        <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
        <path d="M3.5 3.5v4.6h4.6" />
      </g>
      <text x="12" y="15.6" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="currentColor" fontFamily="system-ui, sans-serif">
        10
      </text>
    </svg>
  );
}

export function Back10Icon({ className }: P) {
  return <SkipArrow className={className} forward={false} />;
}

export function Forward10Icon({ className }: P) {
  return <SkipArrow className={className} forward />;
}

export function VolumeIcon({ className, level }: P & { level: "mute" | "low" | "high" }) {
  return (
    <Svg className={className}>
      <path d="M11 5 6.5 9H3.5v6h3L11 19V5Z" fill="currentColor" />
      {level === "mute" ? (
        <>
          <path d="m16 9.5 5 5" />
          <path d="m21 9.5-5 5" />
        </>
      ) : (
        <>
          <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
          {level === "high" && <path d="M18.4 6.3a8 8 0 0 1 0 11.4" />}
        </>
      )}
    </Svg>
  );
}

export function CaptionsIcon({ className, on }: P & { on: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={className ?? base} aria-hidden="true" focusable="false">
      <rect
        x="2.5"
        y="5"
        width="19"
        height="14"
        rx="3"
        fill={on ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth={2}
      />
      <text
        x="12"
        y="15.3"
        textAnchor="middle"
        fontSize="7.5"
        fontWeight="800"
        fontFamily="system-ui, sans-serif"
        fill={on ? "#0b1120" : "currentColor"}
      >
        CC
      </text>
    </svg>
  );
}

export function ChaptersIcon({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M9 6h11" />
      <path d="M9 12h11" />
      <path d="M9 18h11" />
      <circle cx="4.5" cy="6" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="12" r="1.2" fill="currentColor" stroke="none" />
      <circle cx="4.5" cy="18" r="1.2" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function PipIcon({ className }: P) {
  return (
    <Svg className={className}>
      <rect x="2.5" y="4.5" width="19" height="15" rx="2.5" />
      <rect x="12" y="11.5" width="7" height="5" rx="1" fill="currentColor" stroke="none" />
    </Svg>
  );
}

export function FullscreenIcon({ className, exit }: P & { exit: boolean }) {
  return (
    <Svg className={className}>
      {exit ? (
        <>
          <path d="M9 4v5H4" />
          <path d="M15 4v5h5" />
          <path d="M9 20v-5H4" />
          <path d="M15 20v-5h5" />
        </>
      ) : (
        <>
          <path d="M4 9V4h5" />
          <path d="M20 9V4h-5" />
          <path d="M4 15v5h5" />
          <path d="M20 15v5h-5" />
        </>
      )}
    </Svg>
  );
}

export function CheckIcon({ className }: P) {
  return (
    <Svg className={className}>
      <path d="m5 12.5 4.5 4.5L19 7.5" />
    </Svg>
  );
}

export function ReplayIcon({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M3.5 12a8.5 8.5 0 1 0 2.6-6.1" />
      <path d="M3.5 3.5v4.6h4.6" />
    </Svg>
  );
}

/** Next item: a play triangle against a bar (the usual "skip to next"). */
export function NextIcon({ className }: P) {
  return (
    <Svg className={className} fill>
      <path d="M5 6.07v11.86a1 1 0 0 0 1.52.85l9.1-5.93a1 1 0 0 0 0-1.7l-9.1-5.93A1 1 0 0 0 5 6.07Z" />
      <rect x="17" y="5" width="2.6" height="14" rx="1.1" />
    </Svg>
  );
}

export function LockSmallIcon({ className }: P) {
  return (
    <Svg className={className}>
      <rect x="5" y="11" width="14" height="9.5" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </Svg>
  );
}

export function CloseIcon({ className }: P) {
  return (
    <Svg className={className}>
      <path d="M6 6l12 12" />
      <path d="M18 6 6 18" />
    </Svg>
  );
}
