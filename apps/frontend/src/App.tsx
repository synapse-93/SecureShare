import "./index.css";
import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { useDarkMode } from "./hooks/useDarkMode.js";
import { useHistory } from "./hooks/useHistory.js";
import { HomePage } from "./components/HomePage.js";
import { CreatePage } from "./components/CreatePage.js";
import { CapsuleView } from "./components/CapsuleView.js";
import { HistoryPage } from "./components/HistoryPage.js";
import { VeilMotif } from "./components/VeilMotif.js";

// ---------------------------------------------------------------------------
// Routing
// ---------------------------------------------------------------------------

type Page = "home" | "create" | "history" | "share";

const SHARE_RE = /^\/share\/[^/?#]+\/?$/i;

function detectPage(): Page {
  const path = window.location.pathname;
  if (SHARE_RE.test(path))        return "share";
  if (/^\/create\/?$/i.test(path)) return "create";
  if (/^\/history\/?$/i.test(path)) return "history";
  return "home";
}

function useRouter(): { page: Page; navigate: (to: Page) => void } {
  const [page, setPage] = useState<Page>(detectPage);

  useEffect(() => {
    const handler = () => { setPage(detectPage()); };
    window.addEventListener("popstate", handler);
    return () => { window.removeEventListener("popstate", handler); };
  }, []);

  function navigate(to: Page): void {
    const paths: Record<Page, string> = {
      home: "/",
      create: "/create",
      history: "/history",
      share: window.location.pathname,
    };
    window.history.pushState({}, "", paths[to]);
    setPage(to);
  }

  return { page, navigate };
}

// ---------------------------------------------------------------------------
// Nav
// ---------------------------------------------------------------------------

type NavProps = {
  page: Page;
  navigate: (to: Page) => void;
  dark: boolean;
  onToggleDark: () => void;
};

function Nav({ page, navigate, dark, onToggleDark }: NavProps) {
  const tabs: { id: Page; label: string }[] = [
    { id: "home",    label: "Home" },
    { id: "create",  label: "Create" },
    { id: "history", label: "History" },
  ];

  return (
    <header
      className="sticky top-0 z-50 backdrop-blur-sm"
      style={{ backgroundColor: "color-mix(in srgb, var(--color-veil-bg) 90%, transparent)", borderBottom: "1px solid var(--color-veil-border)" }}
    >
      <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
        {/* Logo */}
        <button
          type="button"
          onClick={() => { navigate("home"); }}
          className="font-serif text-xl font-semibold tracking-tight focus-veil rounded"
          style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)", letterSpacing: "-0.02em" }}
          aria-label="Veil home"
        >
          Veil
        </button>

        {/* Tabs */}
        <nav className="flex items-center gap-0.5" role="navigation" aria-label="Main navigation">
          {tabs.map(({ id, label }) => {
            const active = page === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => { navigate(id); }}
                className="px-3.5 py-1.5 rounded-lg text-sm font-medium transition-all duration-150 focus-veil"
                style={{
                  backgroundColor: active ? "var(--color-veil-subtle)" : "transparent",
                  color: active ? "var(--color-veil-ink)" : "var(--color-veil-muted)",
                }}
                aria-current={active ? "page" : undefined}
              >
                {label}
              </button>
            );
          })}
        </nav>

        {/* Dark mode toggle */}
        <button
          type="button"
          onClick={onToggleDark}
          className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors focus-veil"
          style={{ color: "var(--color-veil-muted)", backgroundColor: "transparent" }}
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
    </header>
  );
}

// ---------------------------------------------------------------------------
// Share layout — used for /share/:id (no nav, minimal)
// ---------------------------------------------------------------------------

function ShareLayout({ dark, onToggleDark }: { dark: boolean; onToggleDark: () => void }) {
  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--color-veil-bg)" }}>
      {/* Minimal header */}
      <header
        className="sticky top-0 z-50 backdrop-blur-sm"
        style={{ backgroundColor: "color-mix(in srgb, var(--color-veil-bg) 88%, transparent)", borderBottom: "1px solid var(--color-veil-border)" }}
      >
        <div className="max-w-5xl mx-auto px-6 h-14 flex items-center justify-between">
          <a
            href="/"
            className="font-serif text-xl font-semibold tracking-tight focus-veil rounded"
            style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}
          >
            Veil
          </a>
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
      </header>

      {/* Recipient card */}
      <main className="max-w-lg mx-auto px-5 py-10">
        <p className="text-xs font-semibold tracking-[0.16em] uppercase mb-2 text-center" style={{ color: "var(--color-veil-ember)" }}>
          Someone sent you a Veil
        </p>
        <h1 className="font-serif text-2xl text-center mb-8" style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}>
          Open your secret message
        </h1>

        {/* Motif */}
        <div
          className="flex justify-center mb-6 opacity-[0.08]"
          style={{ color: "var(--color-veil-ink)" }}
        >
          <VeilMotif className="w-20 h-20" />
        </div>

        <div className="veil-card p-6 sm:p-8">
          <CapsuleView />
        </div>

        <p className="mt-6 text-center text-xs" style={{ color: "var(--color-veil-muted)" }}>
          🔐 Decryption happens in your browser — Veil never sees your message.
        </p>
      </main>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Footer
// ---------------------------------------------------------------------------

function Footer() {
  return (
    <footer
      className="border-t mt-16 px-6 py-8 text-center text-xs"
      style={{ borderColor: "var(--color-veil-border)", color: "var(--color-veil-muted)" }}
    >
      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <span style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)", fontSize: "0.9rem" }}>Veil</span>
        <span className="hidden sm:inline opacity-30">·</span>
        <span>All encryption happens in your browser.</span>
        <span className="hidden sm:inline opacity-30">·</span>
        <span>The server never sees your plaintext.</span>
      </div>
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

  if (page === "share") {
    return <ShareLayout dark={dark} onToggleDark={toggleDark} />;
  }

  return (
    <div className="min-h-screen" style={{ backgroundColor: "var(--color-veil-bg)" }}>
      <Nav page={page} navigate={navigate} dark={dark} onToggleDark={toggleDark} />

      <main id="main-content">
        {page === "home" && (
          <HomePage onNavigate={navigate} />
        )}
        {page === "create" && (
          <CreatePage addToHistory={addEntry} />
        )}
        {page === "history" && (
          <HistoryPage entries={entries} onClear={clearHistory} />
        )}
      </main>

      {page !== "home" && <Footer />}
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
