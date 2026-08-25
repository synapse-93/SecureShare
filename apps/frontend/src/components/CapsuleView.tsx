import { useEffect, useRef, useState } from "react";
import { parseShareLink } from "@secureshare/shared";
import { decryptFromShare, decodeFragment, verifyFragmentPassword } from "../crypto/zero-knowledge.js";
import { consumeCapsule, ApiHttpError } from "../services/api.js";
import { API_BASE_URL } from "../config.js";
import { FlowerDecoration } from "./FlowerDecoration.js";
import { BeeDecoration } from "./BeeDecoration.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function parseHref(): { capsuleId: string; fragment: string } | null {
  try {
    const parts = parseShareLink(window.location.href);
    return { capsuleId: parts.capsuleId, fragment: parts.decryptionKey };
  } catch {
    return null;
  }
}

function classifyHttpError(
  err: ApiHttpError,
): "not-found" | "expired" | "burned" | "view-limit" | "server-error" {
  if (err.status === 404) return "not-found";
  if (err.status === 429) return "view-limit";
  if (err.status === 410) {
    const body =
      typeof err.responseBody === "object" && err.responseBody !== null
        ? JSON.stringify(err.responseBody)
        : String(err.responseBody ?? "");
    if (body.toLowerCase().includes("burned")) return "burned";
    return "expired";
  }
  return "server-error";
}

// ---------------------------------------------------------------------------
// Phase state machine
// ---------------------------------------------------------------------------

type Phase =
  | { kind: "parsing" }
  | { kind: "invalid-link"; reason: string }
  | { kind: "needs-password"; capsuleId: string; fragment: string; error?: string; verifying?: boolean }
  | { kind: "consuming"; capsuleId: string; fragment: string; password?: string }
  | { kind: "decrypting" }
  | { kind: "success"; plaintext: string; burnAfterRead: boolean }
  | { kind: "not-found" }
  | { kind: "expired" }
  | { kind: "burned" }
  | { kind: "view-limit" }
  | { kind: "server-error" }
  | { kind: "decryption-failed" }
  | { kind: "network-error"; message: string };

// ---------------------------------------------------------------------------
// Loading spinner
// ---------------------------------------------------------------------------

function Spinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-5 py-10 anim-fade-in">
      <div
        className="w-16 h-16 rounded-full flex items-center justify-center"
        style={{ border: "2px solid var(--color-veil-ember)", backgroundColor: "var(--color-veil-ember-dim)" }}
      >
        <div
          className="w-7 h-7 rounded-full border-2 border-transparent anim-spin"
          style={{ borderTopColor: "var(--color-veil-ember)" }}
        />
      </div>
      <p className="text-sm" style={{ color: "var(--color-veil-muted)" }}>{label}</p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// CapsuleView — the recipient experience
// ---------------------------------------------------------------------------

export function CapsuleView() {
  const [phase, setPhase]       = useState<Phase>({ kind: "parsing" });
  const [pwdInput, setPwdInput] = useState("");
  const [showPwd, setShowPwd]   = useState(false);
  const [revealed, setRevealed] = useState(true);
  const [copied, setCopied]     = useState(false);
  const consumedRef = useRef(false);

  // ── Mount: parse URL ────────────────────────────────────────────────────
  useEffect(() => {
    const parts = parseHref();
    if (!parts) {
      setPhase({ kind: "invalid-link", reason: "This share link is invalid or malformed." });
      return;
    }
    let decoded;
    try { decoded = decodeFragment(parts.fragment); }
    catch (err) {
      setPhase({ kind: "invalid-link", reason: err instanceof Error ? err.message : "Malformed fragment." });
      return;
    }
    if (decoded.mode === "password") {
      setPhase({ kind: "needs-password", capsuleId: parts.capsuleId, fragment: parts.fragment });
    } else {
      setPhase({ kind: "consuming", capsuleId: parts.capsuleId, fragment: parts.fragment });
    }
  }, []);

  // ── Trigger consume ─────────────────────────────────────────────────────
  useEffect(() => {
    if (phase.kind !== "consuming") return;
    if (consumedRef.current) return;
    consumedRef.current = true;
    const { capsuleId, fragment, password } = phase;
    void (async () => {
      try {
        const response = await consumeCapsule(capsuleId, { baseUrl: API_BASE_URL });
        setPhase({ kind: "decrypting" });
        const plaintext = await decryptFromShare(response.encryptedPayload, fragment, password);
        setPhase({ kind: "success", plaintext, burnAfterRead: response.metadata.burnAfterRead });
      } catch (err) {
        if (err instanceof ApiHttpError) {
          setPhase({ kind: classifyHttpError(err) });
        } else if (err instanceof Error && err.message === "Decryption failed.") {
          setPhase({ kind: "decryption-failed" });
        } else {
          setPhase({ kind: "network-error", message: err instanceof Error ? err.message : "Unexpected error." });
        }
      }
    })();
  }, [phase]);

  // ── Password submit ─────────────────────────────────────────────────────
  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (phase.kind !== "needs-password") return;
    const pwd = pwdInput.trim();
    if (!pwd) return;
    const { capsuleId, fragment } = phase;
    setPhase({ kind: "needs-password", capsuleId, fragment, verifying: true });
    const valid = await verifyFragmentPassword(fragment, pwd);
    if (!valid) {
      setPhase({ kind: "needs-password", capsuleId, fragment, error: "Incorrect password — please try again." });
      return;
    }
    consumedRef.current = false;
    setPhase({ kind: "consuming", capsuleId, fragment, password: pwd });
  }

  async function handleCopy(text: string) {
    try { await navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => { setCopied(false); }, 2500); }
    catch { /* unavailable */ }
  }

  // ── Render ──────────────────────────────────────────────────────────────

  if (phase.kind === "parsing" || phase.kind === "consuming") {
    return <Spinner label="Retrieving your secret…" />;
  }
  if (phase.kind === "decrypting") {
    return <Spinner label="Decrypting your message…" />;
  }

  // Password prompt
  if (phase.kind === "needs-password") {
    const { error, verifying } = phase;
    return (
      <div className="anim-scale-in">
        {/* Lock icon */}
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center mx-auto mb-5"
          style={{ border: "1.5px solid var(--color-veil-border)", backgroundColor: "var(--color-veil-subtle)" }}
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke="currentColor" strokeWidth="1.5"
            style={{ color: "var(--color-veil-ember)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
          </svg>
        </div>

        <h2
          className="text-center mb-1"
          style={{ fontFamily: "var(--font-serif)", fontSize: "1.4rem", color: "var(--color-veil-ink)" }}
        >
          Enter password
        </h2>
        <p className="text-sm text-center mb-6" style={{ color: "var(--color-veil-muted)" }}>
          Password (if set)
        </p>

        <form onSubmit={(e) => { void handlePasswordSubmit(e); }}>
          <div className="relative mb-4">
            <input
              id="view-pwd"
              type={showPwd ? "text" : "password"}
              value={pwdInput}
              onChange={(e) => { setPwdInput(e.target.value); }}
              placeholder="Password (if set)"
              autoComplete="current-password"
              autoFocus
              className="veil-input focus-veil pr-10"
              aria-invalid={!!error}
            />
            <button
              type="button"
              onClick={() => { setShowPwd((v) => !v); }}
              className="absolute right-3 top-1/2 -translate-y-1/2 focus-veil rounded"
              style={{ color: "var(--color-veil-muted)" }}
              aria-label={showPwd ? "Hide" : "Show"}
            >
              <svg viewBox="0 0 20 20" fill="none" className="w-4.5 h-4.5" stroke="currentColor" strokeWidth="1.5">
                {showPwd
                  ? <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  : <>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </>
                }
              </svg>
            </button>
          </div>

          {error && (
            <p className="text-sm mb-4 text-center anim-slide-down" role="alert" style={{ color: "var(--color-veil-danger)" }}>
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={!pwdInput.trim() || verifying}
            className="btn-primary w-full focus-veil"
            style={{ justifyContent: "center", paddingTop: "0.75rem", paddingBottom: "0.75rem" }}
          >
            {verifying
              ? <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white anim-spin" />
              : <>
                  Unlock Secret
                  <svg viewBox="0 0 14 14" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2 7h10M7.5 3l4 4-4 4" />
                  </svg>
                </>
            }
          </button>
        </form>

        <button
          type="button"
          className="mt-4 text-xs text-center w-full focus-veil rounded underline underline-offset-2"
          style={{ color: "var(--color-veil-muted)" }}
        >
          Need help?
        </button>
      </div>
    );
  }

  // Success — revealed secret
  if (phase.kind === "success") {
    return (
      <div className="anim-scale-in space-y-5">
        {/* Success icon */}
        <div
          className="w-14 h-14 rounded-full flex items-center justify-center mx-auto"
          style={{ border: "1.5px solid var(--color-veil-success)", backgroundColor: "var(--color-veil-success-dim)" }}
        >
          <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke="currentColor" strokeWidth="2"
            style={{ color: "var(--color-veil-success)" }}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
          </svg>
        </div>

        <div className="text-center">
          <h2
            style={{ fontFamily: "var(--font-serif)", fontSize: "1.4rem", color: "var(--color-veil-ink)" }}
          >
            Your secret is unlocked
          </h2>
          <p className="text-sm mt-1" style={{ color: "var(--color-veil-muted)" }}>
            {phase.burnAfterRead
              ? "This capsule has been destroyed — it cannot be opened again."
              : "Decrypted locally in your browser."}
          </p>
        </div>

        {/* Secret card */}
        <div
          className="veil-card p-4 relative"
          role="region"
          aria-label="Decrypted secret"
        >
          <div className="flex items-center justify-between mb-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--color-veil-muted)" }}>
              Secret message
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setRevealed((v) => !v); }}
                className="btn-ghost py-1 px-2.5 text-xs focus-veil"
              >
                {revealed ? "Hide" : "Reveal"}
              </button>
              <button
                type="button"
                onClick={() => { void handleCopy(phase.plaintext); }}
                className="btn-ghost py-1 px-2.5 text-xs focus-veil"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          {revealed ? (
            <pre
              className="whitespace-pre-wrap break-words text-sm leading-relaxed"
              style={{ color: "var(--color-veil-ink)", fontFamily: "var(--font-sans)" }}
            >
              {phase.plaintext}
            </pre>
          ) : (
            <div
              className="h-14 rounded-lg flex items-center justify-center text-sm"
              style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-muted)" }}
            >
              Click Reveal to show
            </div>
          )}
        </div>

        {/* Burn notice */}
        {phase.burnAfterRead && (
          <div
            className="rounded-xl px-4 py-3 text-sm"
            style={{ backgroundColor: "var(--color-veil-danger-dim)", color: "var(--color-veil-danger)", border: "1px solid var(--color-veil-danger)" }}
          >
            ☢ Nuclear capsule consumed. This secret no longer exists on the server.
          </div>
        )}

        <div className="pt-2" style={{ borderTop: "1px solid var(--color-veil-border)" }}>
          <a
            href="/create"
            className="text-sm font-medium underline underline-offset-4 focus-veil rounded"
            style={{ color: "var(--color-veil-ember)" }}
          >
            Create your own Veil →
          </a>
        </div>
      </div>
    );
  }

  // Error states
  const ERRORS: Partial<Record<Phase["kind"], { icon: string; title: string; body: string }>> = {
    "invalid-link":     { icon: "⤳", title: "Invalid link",         body: phase.kind === "invalid-link" ? phase.reason : "This link is malformed." },
    "not-found":        { icon: "◌", title: "Not found",             body: "This capsule doesn't exist or has already been consumed." },
    "expired":          { icon: "◷", title: "Expired",               body: "This capsule has passed its expiry time." },
    "burned":           { icon: "◈", title: "Already opened",        body: "This Nuclear capsule was destroyed the moment it was first opened." },
    "view-limit":       { icon: "◎", title: "View limit reached",    body: "This capsule has reached its maximum number of views." },
    "decryption-failed":{ icon: "⊘", title: "Decryption failed",    body: "The message could not be decrypted. The link may be corrupted." },
    "server-error":     { icon: "◉", title: "Server error",          body: "Something went wrong. Please try again." },
    "network-error":    { icon: "⤬", title: "Connection failed",     body: phase.kind === "network-error" ? phase.message : "Check your connection and retry." },
  };

  const cfg = ERRORS[phase.kind];
  if (!cfg) return null;

  return (
    <div className="text-center py-6 anim-fade-in space-y-4">
      <div
        className="inline-flex w-14 h-14 items-center justify-center rounded-full text-2xl"
        style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-muted)" }}
      >
        {cfg.icon}
      </div>
      <div>
        <h2
          className="mb-1"
          style={{ fontFamily: "var(--font-serif)", fontSize: "1.4rem", color: "var(--color-veil-ink)" }}
        >
          {cfg.title}
        </h2>
        <p className="text-sm max-w-xs mx-auto leading-relaxed" style={{ color: "var(--color-veil-muted)" }}>
          {cfg.body}
        </p>
      </div>
      <div style={{ borderTop: "1px solid var(--color-veil-border)", paddingTop: "1rem" }}>
        <a
          href="/create"
          className="text-sm font-medium underline underline-offset-4 focus-veil rounded"
          style={{ color: "var(--color-veil-ember)" }}
        >
          Create a new Veil →
        </a>
      </div>
    </div>
  );
}
