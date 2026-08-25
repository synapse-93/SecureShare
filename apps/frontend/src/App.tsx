import "./index.css";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { useDarkMode } from "./hooks/useDarkMode.js";
import { useHistory } from "./hooks/useHistory.js";
import { NavBar } from "./components/NavBar.js";
import { HomePage } from "./components/HomePage.js";
import { CreatePage } from "./components/CreatePage.js";
import { SecretsPage } from "./components/SecretsPage.js";
import { HowItWorksPage } from "./components/HowItWorksPage.js";
import { AboutPage } from "./components/AboutPage.js";
import { CapsuleView } from "./components/CapsuleView.js";
import { FlowerDecoration } from "./components/FlowerDecoration.js";
import { BeeDecoration } from "./components/BeeDecoration.js";

// ---------------------------------------------------------------------------
// Routing
// ---------------------------------------------------------------------------

type Page = "home" | "create" | "secrets" | "howItWorks" | "about" | "share";

const SHARE_RE = /^\/share\/[^/?#]+\/?$/i;

function detectPage(): Page {
  const path = window.location.pathname;
  if (SHARE_RE.test(path))                return "share";
  if (/^\/create\/?$/i.test(path))        return "create";
  if (/^\/secrets\/?$/i.test(path))       return "secrets";
  if (/^\/history\/?$/i.test(path))       return "secrets"; // backward compat
  if (/^\/how-?it-?works\/?$/i.test(path)) return "howItWorks";
  if (/^\/about\/?$/i.test(path))         return "about";
  return "home";
}

function pageToPath(p: Page): string {
  switch (p) {
    case "create":     return "/create";
    case "secrets":    return "/secrets";
    case "howItWorks": return "/how-it-works";
    case "about":      return "/about";
    case "share":      return window.location.pathname;
    default:           return "/";
  }
}

function useRouter() {
  const [page, setPage] = useState<Page>(detectPage);

  useEffect(() => {
    const handler = () => { setPage(detectPage()); };
    window.addEventListener("popstate", handler);
    return () => { window.removeEventListener("popstate", handler); };
  }, []);

  function navigate(to: Page): void {
    window.history.pushState({}, "", pageToPath(to));
    setPage(to);
  }

  return { page, navigate };
}

// ---------------------------------------------------------------------------
// Share / recipient layout
// ---------------------------------------------------------------------------

function ShareLayout({ dark, onToggleDark }: { dark: boolean; onToggleDark: () => void }) {
  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "var(--color-veil-bg)" }}
    >
      {/* Minimal header */}
      <header
        className="sticky top-0 z-50 flex items-center justify-between px-8"
        style={{
          height: "60px",
          borderBottom: "1px solid var(--color-veil-border)",
          backgroundColor: "color-mix(in srgb, var(--color-veil-bg) 92%, transparent)",
          backdropFilter: "blur(12px)",
        }}
      >
        <a
          href="/"
          className="flex items-center gap-2 focus-veil rounded"
          aria-label="Veil home"
        >
          <svg viewBox="0 0 28 28" fill="none" className="w-7 h-7" aria-hidden="true">
            <defs>
              <radialGradient id="sl-grad" cx="40%" cy="35%" r="60%">
                <stop offset="0%" stopColor="#E8A050" />
                <stop offset="100%" stopColor="#C06020" />
              </radialGradient>
            </defs>
            {[0, 60, 120, 180, 240, 300].map((r) => (
              <g key={r} transform={`rotate(${r},14,14)`}>
                <ellipse cx="14" cy="7" rx="3" ry="5.5" fill="url(#sl-grad)" opacity="0.85" />
              </g>
            ))}
            <circle cx="14" cy="14" r="4.5" fill="url(#sl-grad)" />
          </svg>
          <span
            className="font-semibold"
            style={{ fontFamily: "var(--font-serif)", fontSize: "1.1rem", color: "var(--color-veil-ink)" }}
          >
            VEIL
          </span>
        </a>

        <button
          type="button"
          onClick={onToggleDark}
          className="w-8 h-8 flex items-center justify-center rounded-lg focus-veil"
          style={{ color: "var(--color-veil-muted)" }}
          aria-label={dark ? "Light mode" : "Dark mode"}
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
      </header>

      <main className="flex-1 flex items-center justify-center px-5 py-10 relative overflow-hidden">
        {/* Flower bottom-right */}
        <div
          className="absolute bottom-0 right-0 pointer-events-none anim-float"
          style={{ width: "200px", opacity: dark ? 0.3 : 0.55 }}
        >
          <FlowerDecoration />
        </div>
        {/* Bee top-right */}
        <div className="absolute top-8 right-16 pointer-events-none">
          <BeeDecoration size={44} />
        </div>

        {/* Card */}
        <div
          className="glass-card anim-scale-in relative z-10"
          style={{ width: "100%", maxWidth: "420px", padding: "2rem" }}
        >
          {/* Header */}
          <div className="text-center mb-7">
            <p
              className="text-xs font-semibold uppercase tracking-widest mb-2"
              style={{ color: "var(--color-veil-ember)" }}
            >
              Someone shared a Veil with you
            </p>
            <h1
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "1.5rem",
                color: "var(--color-veil-ink)",
              }}
            >
              Open your secret
            </h1>
          </div>

          <CapsuleView />
        </div>
      </main>

      <footer
        className="py-4 text-center text-xs"
        style={{ color: "var(--color-veil-muted)", borderTop: "1px solid var(--color-veil-border)" }}
      >
        🔐 Decryption happens in your browser — Veil never sees your message.
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------------------
// App footer
// ---------------------------------------------------------------------------

function AppFooter() {
  return (
    <footer
      className="mt-12 px-8 py-6 text-xs text-center"
      style={{ borderTop: "1px solid var(--color-veil-border)", color: "var(--color-veil-muted)" }}
    >
      Veil · All encryption happens in your browser · The server never sees your plaintext
    </footer>
  );
}

// ---------------------------------------------------------------------------
// App
// ---------------------------------------------------------------------------

function App() {
  const { page, navigate } = useRouter();
  const { dark, toggle: toggleDark } = useDarkMode();
  const { entries, addEntry, clearHistory } = useHistory();

  // Remove by ID helper — not in original hook but useful for UX
  function removeById(id: string) {
    const filtered = entries.filter((e) => e.id !== id);
    clearHistory();
    filtered.forEach((e) => { addEntry(e); });
  }

  if (page === "share") {
    return <ShareLayout dark={dark} onToggleDark={toggleDark} />;
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--color-veil-bg)" }}>
      <NavBar
        page={page}
        navigate={(to) => { navigate(to as Page); }}
        dark={dark}
        onToggleDark={toggleDark}
      />

      <main id="main-content">
        {page === "home" && (
          <HomePage
            onNavigate={(to) => { navigate(to as Page); }}
          />
        )}
        {page === "create" && (
          <CreatePage
            addToHistory={addEntry}
            onNavigate={(to) => { navigate(to as Page); }}
          />
        )}
        {page === "secrets" && (
          <SecretsPage
            entries={entries}
            onClear={clearHistory}
            onRemove={(id) => { removeById(id); }}
          />
        )}
        {page === "howItWorks" && <HowItWorksPage />}
        {page === "about" && <AboutPage />}
      </main>

      {page !== "home" && page !== "create" && <AppFooter />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Mount
// ---------------------------------------------------------------------------

const root = document.getElementById("root");
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

export default App;
