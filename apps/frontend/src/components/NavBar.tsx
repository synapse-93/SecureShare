type Page = "home" | "create" | "secrets" | "howItWorks" | "about";

type Props = {
  page: Page;
  navigate: (to: Page) => void;
  dark: boolean;
  onToggleDark: () => void;
};

/** Veil sun/sparkle logo mark */
function VeilMark() {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="w-7 h-7"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="mark-grad" cx="40%" cy="35%" r="60%">
          <stop offset="0%" stopColor="#E8A050" />
          <stop offset="100%" stopColor="#C06020" />
        </radialGradient>
      </defs>
      {/* 6 petals */}
      {[0, 60, 120, 180, 240, 300].map((r) => (
        <g key={r} transform={`rotate(${r},14,14)`}>
          <ellipse cx="14" cy="7" rx="3" ry="5.5" fill="url(#mark-grad)" opacity="0.85" />
        </g>
      ))}
      {/* Centre */}
      <circle cx="14" cy="14" r="4.5" fill="url(#mark-grad)" />
    </svg>
  );
}

const NAV_LINKS: { id: Page; label: string }[] = [
  { id: "create",      label: "Create" },
  { id: "secrets",     label: "Secrets" },
  { id: "howItWorks",  label: "How it works" },
  { id: "about",       label: "About" },
];

export function NavBar({ page, navigate, dark, onToggleDark }: Props) {
  return (
    <header
      className="sticky top-0 z-50"
      style={{
        backgroundColor: "color-mix(in srgb, var(--color-veil-bg) 92%, transparent)",
        backdropFilter: "blur(12px)",
        WebkitBackdropFilter: "blur(12px)",
        borderBottom: "1px solid var(--color-veil-border)",
        height: "60px",
      }}
    >
      <div
        className="h-full flex items-center justify-between"
        style={{ padding: "0 2rem", maxWidth: "none" }}
      >
        {/* Logo */}
        <button
          type="button"
          onClick={() => { navigate("home"); }}
          className="flex items-center gap-2 focus-veil rounded"
          aria-label="Veil home"
        >
          <VeilMark />
          <span
            className="font-semibold tracking-tight"
            style={{ fontFamily: "var(--font-serif)", fontSize: "1.1rem", color: "var(--color-veil-ink)", letterSpacing: "-0.01em" }}
          >
            VEIL
          </span>
        </button>

        {/* Nav links */}
        <nav className="flex items-center gap-6" role="navigation" aria-label="Main navigation">
          {NAV_LINKS.map(({ id, label }) => {
            const active = page === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => { navigate(id); }}
                className="text-sm focus-veil rounded transition-colors duration-150"
                style={{
                  fontWeight: active ? "600" : "400",
                  color: active ? "var(--color-veil-ember)" : "var(--color-veil-muted)",
                  position: "relative",
                  paddingBottom: "2px",
                  borderBottom: active ? "1.5px solid var(--color-veil-ember)" : "1.5px solid transparent",
                }}
                aria-current={active ? "page" : undefined}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Right: Get Started + dark toggle */}
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => { navigate("create"); }}
            className="btn-primary focus-veil"
            style={{ fontSize: "0.875rem", padding: "0.45rem 1.1rem" }}
          >
            Get Started
          </button>

          {/* Dark mode toggle */}
          <button
            type="button"
            onClick={onToggleDark}
            className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors focus-veil"
            style={{ color: "var(--color-veil-muted)" }}
            aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
          >
            {dark ? (
              <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
              </svg>
            ) : (
              <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M17.293 13.293A8 8 0 016.707 2.707a8.001 8.001 0 1010.586 10.586z" />
              </svg>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
