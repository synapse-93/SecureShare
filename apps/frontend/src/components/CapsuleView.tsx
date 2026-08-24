import { useEffect, useRef, useState } from "react";
import { parseShareLink } from "@secureshare/shared";
import { decryptFromShare, decodeFragment, verifyFragmentPassword } from "../crypto/zero-knowledge.js";
import { consumeCapsule, ApiHttpError } from "../services/api.js";
import { API_BASE_URL } from "../config.js";
import { VeilMotif } from "./VeilMotif.js";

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
    if (body.includes("BURNED") || body.toLowerCase().includes("burned")) return "burned";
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
  | { kind: "success"; plaintext: string; burnAfterRead: boolean; recipe: string }
  | { kind: "not-found" }
  | { kind: "expired" }
  | { kind: "burned" }
  | { kind: "view-limit" }
  | { kind: "server-error"; capsuleId?: string; fragment?: string; password?: string }
  | { kind: "decryption-failed" }
  | { kind: "network-error"; message: string; capsuleId?: string; fragment?: string; password?: string };

// ---------------------------------------------------------------------------
// Sub-components
// ---------------------------------------------------------------------------

function Spinner({ label }: { label: string }) {
  return (
    <div className="flex flex-col items-center gap-5 py-16 anim-fade-in">
      <div
        className="w-10 h-10 rounded-full border-2 border-transparent anim-spin"
        style={{ borderTopColor: "var(--color-veil-ember)", borderRightColor: "var(--color-veil-ember-dim)" }}
      />
      <p className="text-sm" style={{ color: "var(--color-veil-muted)" }}>{label}</p>
    </div>
  );
}

type ErrorScreenConfig = { icon: string; title: string; body: string };

const ERROR_SCREENS: Partial<Record<Phase["kind"], ErrorScreenConfig>> = {
  "invalid-link":     { icon: "⤳", title: "Invalid link",         body: "This share link is malformed or missing required parts." },
  "not-found":        { icon: "◌", title: "Capsule not found",     body: "This Veil doesn't exist or has already been fully consumed." },
  "expired":          { icon: "◷", title: "Expired",               body: "This Veil has passed its expiry time and is no longer available." },
  "burned":           { icon: "◈", title: "Burned",                body: "This Nuclear Veil was destroyed the moment it was opened. It cannot be read again." },
  "view-limit":       { icon: "◎", title: "View limit reached",    body: "This Veil has reached the maximum number of allowed views." },
  "decryption-failed":{ icon: "⊘", title: "Decryption failed",    body: "The message could not be decrypted. The link may be corrupted or the key is wrong." },
  "server-error":     { icon: "◉", title: "Server error",          body: "Something went wrong on our end. Please try again in a moment." },
  "network-error":    { icon: "⤬", title: "Connection failed",     body: "Couldn't reach the Veil server. Check your connection and try again." },
};

// ---------------------------------------------------------------------------
// CapsuleView
// ---------------------------------------------------------------------------

export function CapsuleView() {
  const [phase, setPhase] = useState<Phase>({ kind: "parsing" });
  const [passwordInput, setPasswordInput] = useState("");
  const [showPwd, setShowPwd] = useState(false);
  const [secretVisible, setSecretVisible] = useState(true);
  const [copied, setCopied] = useState(false);
  const consumedRef = useRef(false);

  // ── Parse URL on mount ──────────────────────────────────────────────────
  useEffect(() => {
    const parts = parseHref();

    if (!parts) {
      setPhase({ kind: "invalid-link", reason: "This share link is invalid or malformed." });
      return;
    }

    let decoded;
    try {
      decoded = decodeFragment(parts.fragment);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Malformed share fragment.";
      setPhase({ kind: "invalid-link", reason: msg });
      return;
    }

    if (decoded.mode === "password") {
      setPhase({ kind: "needs-password", capsuleId: parts.capsuleId, fragment: parts.fragment });
    } else {
      setPhase({ kind: "consuming", capsuleId: parts.capsuleId, fragment: parts.fragment });
    }
  }, []);

  // ── Consume when entering consuming phase ───────────────────────────────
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
        setPhase({
          kind: "success",
          plaintext,
          burnAfterRead: response.metadata.burnAfterRead,
          recipe: response.metadata.recipe,
        });
      } catch (err) {
        if (err instanceof ApiHttpError) {
          const kind = classifyHttpError(err);
          setPhase({
            kind,
            ...(kind === "server-error" ? { capsuleId, fragment, password } : {}),
          });
        } else if (err instanceof Error && err.message === "Decryption failed.") {
          setPhase({ kind: "decryption-failed" });
        } else {
          const message = err instanceof Error ? err.message : "An unexpected error occurred.";
          setPhase({ kind: "network-error", message, capsuleId, fragment, password });
        }
      }
    })();
  }, [phase]);

  // ── Password submit ─────────────────────────────────────────────────────
  async function handlePasswordSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (phase.kind !== "needs-password") return;
    const pwd = passwordInput.trim();
    if (!pwd) return;

    const { capsuleId, fragment } = phase;
    // Set verifying state
    setPhase({ kind: "needs-password", capsuleId, fragment, verifying: true });

    // Pre-validate password client-side — no capsule view consumed on wrong password
    const valid = await verifyFragmentPassword(fragment, pwd);
    if (!valid) {
      setPhase({
        kind: "needs-password",
        capsuleId,
        fragment,
        error: "Incorrect password — please try again.",
      });
      return;
    }

    consumedRef.current = false;
    setPhase({ kind: "consuming", capsuleId, fragment, password: pwd });
  }

  async function handleCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => { setCopied(false); }, 2500);
    } catch { /* clipboard unavailable */ }
  }

  // ── Render ─────────────────────────────────────────────────────────────

  // Loading states
  if (phase.kind === "parsing" || phase.kind === "consuming") {
    return <Spinner label="Retrieving encrypted Veil…" />;
  }
  if (phase.kind === "decrypting") {
    return <Spinner label="Decrypting your message…" />;
  }

  // Password prompt
  if (phase.kind === "needs-password") {
    const { error, verifying } = phase;
    return (
      <div className="anim-scale-in">
        <div className="flex items-center gap-3 mb-7">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-ember)" }}
          >
            <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
            </svg>
          </div>
          <div>
            <h2
              className="font-serif text-xl"
              style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}
            >
              Password required
            </h2>
            <p className="text-sm" style={{ color: "var(--color-veil-muted)" }}>
              This Veil is protected. Enter the password to unlock it.
            </p>
          </div>
        </div>

        <form onSubmit={(e) => { void handlePasswordSubmit(e); }}>
          <div className="mb-4">
            <label htmlFor="view-password" className="sr-only">Password</label>
            <div className="relative">
              <input
                id="view-password"
                type={showPwd ? "text" : "password"}
                value={passwordInput}
                onChange={(e) => { setPasswordInput(e.target.value); }}
                placeholder="Enter the password"
                autoComplete="current-password"
                autoFocus
                className="veil-input focus-veil pr-12"
                aria-describedby={error ? "pwd-error" : undefined}
                aria-invalid={!!error}
              />
              <button
                type="button"
                onClick={() => { setShowPwd((v) => !v); }}
                className="absolute right-3 top-1/2 -translate-y-1/2 focus-veil rounded"
                aria-label={showPwd ? "Hide password" : "Show password"}
                style={{ color: "var(--color-veil-muted)" }}
              >
                {showPwd ? (
                  <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                ) : (
                  <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {error && (
            <p
              id="pwd-error"
              className="text-sm mb-4 anim-slide-down"
              role="alert"
              style={{ color: "var(--color-veil-danger)" }}
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={passwordInput.trim().length === 0 || verifying}
            className="btn-primary w-full py-3.5 focus-veil"
          >
            {verifying ? (
              <>
                <span className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white anim-spin" />
                Verifying…
              </>
            ) : (
              <>
                <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
                Unlock Veil
              </>
            )}
          </button>
        </form>

        <p className="mt-4 text-xs" style={{ color: "var(--color-veil-muted)" }}>
          The password is only used locally to unwrap the decryption key — it never leaves your browser.
        </p>
      </div>
    );
  }

  // Success
  if (phase.kind === "success") {
    return (
      <div className="anim-scale-in space-y-6">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: "var(--color-veil-success-dim)", color: "var(--color-veil-success)" }}
          >
            <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5l4 4 7-8" />
            </svg>
          </div>
          <div>
            <h2
              className="font-serif text-xl"
              style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}
            >
              Decrypted
            </h2>
            <p className="text-sm" style={{ color: "var(--color-veil-muted)" }}>
              {phase.burnAfterRead
                ? "This Nuclear Veil has been destroyed — it cannot be opened again."
                : "Your message was decrypted locally in your browser."}
            </p>
          </div>
        </div>

        {/* Secret card */}
        <div
          className="veil-card p-5 relative"
          role="region"
          aria-label="Decrypted secret"
        >
          <div className="flex items-center justify-between mb-3">
            <p
              className="text-[10px] font-semibold tracking-[0.16em] uppercase"
              style={{ color: "var(--color-veil-muted)" }}
            >
              Your secret
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => { setSecretVisible((v) => !v); }}
                className="btn-ghost py-1 px-2.5 text-xs focus-veil"
                aria-label={secretVisible ? "Hide secret" : "Show secret"}
              >
                {secretVisible ? "Hide" : "Reveal"}
              </button>
              <button
                type="button"
                onClick={() => { void handleCopy(phase.plaintext); }}
                className="btn-ghost py-1 px-2.5 text-xs focus-veil"
                aria-label="Copy secret"
              >
                {copied ? "Copied!" : "Copy"}
              </button>
            </div>
          </div>

          {secretVisible ? (
            <pre
              className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed"
              style={{ color: "var(--color-veil-ink)", fontFamily: "var(--font-sans)" }}
            >
              {phase.plaintext}
            </pre>
          ) : (
            <div
              className="h-16 rounded-lg flex items-center justify-center text-sm"
              style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-muted)" }}
            >
              Secret hidden — click Reveal to show
            </div>
          )}
        </div>

        {/* Burn notice */}
        {phase.burnAfterRead && (
          <div
            className="rounded-xl border px-4 py-3 text-sm anim-fade-in"
            style={{ borderColor: "var(--color-veil-danger)", backgroundColor: "var(--color-veil-danger-dim)", color: "var(--color-veil-danger)" }}
          >
            ☢ Nuclear Veil consumed. This message no longer exists on the server.
          </div>
        )}

        {/* Footer */}
        <div
          className="border-t pt-5 flex flex-col gap-3"
          style={{ borderColor: "var(--color-veil-border)" }}
        >
          <p className="text-xs" style={{ color: "var(--color-veil-muted)" }}>
            🔐 Zero-knowledge: decryption happened entirely in your browser.
          </p>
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

  // Error screens
  const cfg = ERROR_SCREENS[phase.kind] ??
    { icon: "◉", title: "Something went wrong", body: "An unexpected error occurred." };

  const dynamicBody =
    phase.kind === "invalid-link"  ? phase.reason :
    phase.kind === "network-error" ? phase.message :
    cfg.body;
  const retryable = phase.kind === "server-error" || phase.kind === "network-error";
  const retry = () => {
    if (phase.kind !== "server-error" && phase.kind !== "network-error") return;
    if (!phase.capsuleId || !phase.fragment) return;
    consumedRef.current = false;
    setPhase({
      kind: "consuming",
      capsuleId: phase.capsuleId,
      fragment: phase.fragment,
      password: phase.password,
    });
  };

  return (
    <div className="text-center py-10 anim-fade-in space-y-5">
      <div
        className="inline-flex w-16 h-16 items-center justify-center rounded-full text-3xl"
        style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-muted)" }}
        aria-hidden="true"
      >
        {cfg.icon}
      </div>
      <div>
        <h2
          className="font-serif text-2xl mb-2"
          style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}
        >
          {cfg.title}
        </h2>
        <p className="text-sm leading-relaxed max-w-sm mx-auto" style={{ color: "var(--color-veil-muted)" }}>
          {dynamicBody}
        </p>
      </div>
      {retryable && (
        <button
          type="button"
          onClick={retry}
          className="btn-primary px-5 py-2.5 focus-veil"
        >
          Try again
        </button>
      )}
      <div
        className="border-t pt-5"
        style={{ borderColor: "var(--color-veil-border)" }}
      >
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
