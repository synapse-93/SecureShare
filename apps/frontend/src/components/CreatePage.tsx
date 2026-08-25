import { useEffect, useRef, useState } from "react";
import type { SecurityRecipe } from "@secureshare/shared";
import { encryptForShare } from "../crypto/zero-knowledge.js";
import { createCapsule } from "../services/api.js";
import { API_BASE_URL } from "../config.js";
import type { HistoryEntry } from "../hooks/useHistory.js";
import { FlowerDecoration } from "./FlowerDecoration.js";
import { BeeDecoration } from "./BeeDecoration.js";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Step = 1 | 2 | 3 | 4;

type SecurityProfile = {
  id: "NORMAL" | "SECURE" | "NUCLEAR" | "CUSTOM";
  recipe: SecurityRecipe;
  label: string;
  detail: string;
  defaultTtl: number;
  defaultViews: number;
  maxViews: number;
  lockTtl?: number;
  lockViews?: number;
  requiresPassword: boolean;
  burnAfterRead: boolean;
};

const PROFILES: SecurityProfile[] = [
  {
    id: "NORMAL", recipe: "QUICK",
    label: "Normal", detail: "7 days • up to 5 views",
    defaultTtl: 604800, defaultViews: 5, maxViews: 5,
    requiresPassword: false, burnAfterRead: false,
  },
  {
    id: "SECURE", recipe: "SECURE",
    label: "Secure", detail: "24 hours • up to 3 views",
    defaultTtl: 86400, defaultViews: 3, maxViews: 3,
    requiresPassword: false, burnAfterRead: false,
  },
  {
    id: "NUCLEAR", recipe: "NUCLEAR",
    label: "Nuclear", detail: "15 min • 1 view • burns",
    defaultTtl: 900, defaultViews: 1, maxViews: 1,
    lockTtl: 900, lockViews: 1,
    requiresPassword: true, burnAfterRead: true,
  },
  {
    id: "CUSTOM", recipe: "QUICK",
    label: "Custom", detail: "Set your own rules",
    defaultTtl: 3600, defaultViews: 1, maxViews: 10,
    requiresPassword: false, burnAfterRead: false,
  },
];

const TTL_OPTIONS = [
  { label: "1 hour",   v: 3600 },
  { label: "6 hours",  v: 21600 },
  { label: "12 hours", v: 43200 },
  { label: "1 day",    v: 86400 },
  { label: "3 days",   v: 259200 },
  { label: "7 days",   v: 604800 },
];

type Props = {
  addToHistory: (e: HistoryEntry) => void;
  onNavigate: (page: "home" | "secrets") => void;
};

// ---------------------------------------------------------------------------
// Step indicator
// ---------------------------------------------------------------------------

function StepIndicator({ current }: { current: Step }) {
  const steps: { n: Step; label: string }[] = [
    { n: 1, label: "Create" },
    { n: 2, label: "Encrypt" },
    { n: 3, label: "Share" },
    { n: 4, label: "Done" },
  ];

  return (
    <div className="step-indicator">
      {steps.map(({ n, label }, i) => {
        const isDone   = current > n;
        const isActive = current === n;
        return (
          <div key={n} className="flex items-center">
            <div className={`step-item ${isActive ? "active" : isDone ? "" : "done"}`}>
              <div className="step-circle">
                {isDone ? (
                  <svg viewBox="0 0 12 12" fill="none" className="w-3 h-3" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2 6l3 3 5-5" />
                  </svg>
                ) : n}
              </div>
              <span>{label}</span>
            </div>
            {i < steps.length - 1 && <div className="step-sep" />}
          </div>
        );
      })}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

export function CreatePage({ addToHistory, onNavigate }: Props) {
  const [step, setStep]             = useState<Step>(1);
  const [plaintext, setPlaintext]   = useState("");
  const [profile, setProfile]       = useState<SecurityProfile>(PROFILES[0]);
  const [ttl, setTtl]               = useState(PROFILES[0].defaultTtl);
  const [views, setViews]           = useState(PROFILES[0].defaultViews);
  const [pwdOn, setPwdOn]           = useState(false);
  const [password, setPassword]     = useState("");
  const [showPwd, setShowPwd]       = useState(false);
  const [progress, setProgress]     = useState(0);
  const [shareUrl, setShareUrl]     = useState("");
  const [expiresAt, setExpiresAt]   = useState("");
  const [error, setError]           = useState("");
  const [copied, setCopied]         = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const charCount = plaintext.length;
  const MAX_CHARS = 10000;
  const isEmpty   = plaintext.trim().length === 0;
  const needsPwd  = profile.requiresPassword || pwdOn;

  // Switch profile — update defaults
  function selectProfile(p: SecurityProfile) {
    setProfile(p);
    setTtl(p.lockTtl ?? p.defaultTtl);
    setViews(p.lockViews ?? p.defaultViews);
    if (!p.requiresPassword && p.id !== "CUSTOM") {
      setPwdOn(false);
      setPassword("");
    }
  }

  // Cleanup timer on unmount
  useEffect(() => () => { if (timerRef.current) clearInterval(timerRef.current); }, []);

  async function handleEncrypt() {
    if (isEmpty) { setError("Please write a secret first."); return; }
    if (needsPwd && !password.trim()) { setError("A password is required."); return; }
    setError("");
    setStep(2);
    setProgress(0);

    // Animate progress bar
    let p = 0;
    timerRef.current = setInterval(() => {
      p = Math.min(p + (p < 70 ? 8 : 2), 88);
      setProgress(p);
    }, 180);

    try {
      const passwordArg = needsPwd ? password : undefined;
      const { serverPayload, fragment } = await encryptForShare(plaintext, passwordArg);

      const response = await createCapsule(
        {
          encryptedPayload: serverPayload,
          recipe: profile.recipe,
          ttlSeconds: profile.lockTtl ?? ttl,
          maxViews: profile.lockViews ?? views,
          requiresPassword: profile.requiresPassword || pwdOn,
          burnAfterRead: profile.burnAfterRead,
          ...((profile.requiresPassword || pwdOn) ? { passwordVerifier: "password-protected" } : {}),
        },
        { baseUrl: API_BASE_URL },
      );

      if (timerRef.current) clearInterval(timerRef.current);
      setProgress(100);

      const url = new URL(
        `/share/${encodeURIComponent(response.metadata.id)}`,
        window.location.origin,
      );
      url.hash = fragment;
      setShareUrl(url.toString());
      setExpiresAt(response.metadata.expiresAt);

      addToHistory({
        id: response.metadata.id,
        recipe: response.metadata.recipe,
        createdAt: response.metadata.createdAt,
        expiresAt: response.metadata.expiresAt,
        maxViews: response.metadata.maxViews,
        requiresPassword: response.metadata.requiresPassword,
        burnAfterRead: response.metadata.burnAfterRead,
      });

      setTimeout(() => { setStep(3); }, 400);
    } catch (err) {
      if (timerRef.current) clearInterval(timerRef.current);
      setProgress(0);
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setStep(1);
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => { setCopied(false); }, 2500);
    } catch { /* clipboard unavailable */ }
  }

  async function handleNativeShare() {
    if (navigator.share) {
      try { await navigator.share({ title: "Veil secret", url: shareUrl }); }
      catch { /* cancelled */ }
    }
  }

  function handleReset() {
    setStep(1);
    setPlaintext("");
    setPassword("");
    setPwdOn(false);
    setShareUrl("");
    setExpiresAt("");
    setError("");
    setProgress(0);
    setCopied(false);
    setProfile(PROFILES[0]);
    setTtl(PROFILES[0].defaultTtl);
    setViews(PROFILES[0].defaultViews);
  }

  // ── Step 2: Encrypting ──────────────────────────────────────────────────

  if (step === 2) {
    return (
      <div className="relative min-h-[calc(100vh-60px)] flex flex-col">
        <div className="px-8 py-5" style={{ borderBottom: "1px solid var(--color-veil-border)" }}>
          <StepIndicator current={2} />
        </div>

        <div className="flex-1 flex items-center justify-center px-6 py-12 relative overflow-hidden">
          {/* Bee */}
          <div className="absolute top-10 right-16">
            <BeeDecoration size={52} />
          </div>

          <div className="text-center anim-scale-in" style={{ maxWidth: "400px" }}>
            {/* Lock circle */}
            <div
              className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
              style={{ border: "2px solid var(--color-veil-ember)", backgroundColor: "var(--color-veil-ember-dim)" }}
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-9 h-9" stroke="currentColor" strokeWidth="1.5"
                style={{ color: "var(--color-veil-ember)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>

            <h2
              className="mb-2"
              style={{ fontFamily: "var(--font-serif)", fontSize: "1.6rem", color: "var(--color-veil-ink)" }}
            >
              Encrypting your secret
            </h2>
            <p className="text-sm mb-8" style={{ color: "var(--color-veil-muted)" }}>
              This happens on your device.
              <br />We never see your content.
            </p>

            {/* Progress */}
            <div className="progress-track">
              <div
                className="progress-fill"
                style={{ width: `${progress}%`, transition: "width 0.3s ease" }}
              />
            </div>
            <p className="mt-2 text-xs" style={{ color: "var(--color-veil-muted)" }}>{progress}%</p>
          </div>
        </div>
      </div>
    );
  }

  // ── Step 3: Share ───────────────────────────────────────────────────────

  if (step === 3) {
    const expiryStr = new Date(expiresAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    return (
      <div className="relative min-h-[calc(100vh-60px)] flex flex-col">
        <div className="px-8 py-5" style={{ borderBottom: "1px solid var(--color-veil-border)" }}>
          <StepIndicator current={3} />
        </div>

        <div className="flex-1 flex items-start justify-center px-6 py-12 relative overflow-hidden">
          {/* Flower */}
          <div className="absolute bottom-0 right-0 pointer-events-none anim-float" style={{ width: "200px" }}>
            <FlowerDecoration opacity={0.7} />
          </div>
          {/* Bee */}
          <div className="absolute top-10 right-20 pointer-events-none">
            <BeeDecoration size={44} />
          </div>

          <div className="anim-scale-in" style={{ width: "100%", maxWidth: "520px" }}>
            <h2
              className="mb-1"
              style={{ fontFamily: "var(--font-serif)", fontSize: "1.8rem", color: "var(--color-veil-ink)" }}
            >
              Your secret is ready
            </h2>
            <p className="text-sm mb-7" style={{ color: "var(--color-veil-muted)" }}>
              Share the link. The key stays in the link.
            </p>

            {/* Share link card */}
            <div className="veil-card p-5 mb-5">
              <p
                className="text-xs font-semibold uppercase tracking-widest mb-3"
                style={{ color: "var(--color-veil-muted)" }}
              >
                Share this link
              </p>
              <div
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 mb-4"
                style={{ backgroundColor: "var(--color-veil-subtle)", border: "1px solid var(--color-veil-border)" }}
              >
                <p
                  className="flex-1 text-sm font-mono truncate"
                  style={{ color: "var(--color-veil-ink)", fontSize: "0.8rem" }}
                >
                  {shareUrl}
                </p>
                <button
                  type="button"
                  onClick={() => { void handleCopy(); }}
                  className="btn-primary shrink-0 focus-veil"
                  style={{ fontSize: "0.8125rem", padding: "0.4rem 1rem" }}
                >
                  {copied ? "Copied!" : "Copy"}
                </button>
              </div>

              <div className="flex gap-2">
                {typeof navigator !== "undefined" && "share" in navigator && (
                  <button
                    type="button"
                    onClick={() => { void handleNativeShare(); }}
                    className="btn-ghost text-sm focus-veil"
                    style={{ flex: 1, justifyContent: "center" }}
                  >
                    <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M11 2l3 3-3 3M2 8v2a3 3 0 003 3h9M8 5H5a3 3 0 00-3 3" />
                    </svg>
                    Share
                  </button>
                )}
                <button
                  type="button"
                  className="btn-ghost text-sm focus-veil"
                  style={{ flex: 1, justifyContent: "center" }}
                  aria-label="QR code (coming soon)"
                  title="QR code"
                  disabled
                >
                  <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
                    <rect x="1" y="1" width="5" height="5" rx="1" />
                    <rect x="10" y="1" width="5" height="5" rx="1" />
                    <rect x="1" y="10" width="5" height="5" rx="1" />
                    <path d="M10 10h1M13 10h2M10 12h2M14 12v3M12 14h2" strokeLinecap="round" />
                  </svg>
                  QR Code
                </button>
              </div>
            </div>

            {/* Expiry info row */}
            <div className="flex items-center gap-4 mb-5">
              <div className="flex items-center gap-1.5">
                <span className="text-sm" style={{ color: "var(--color-veil-muted)" }}>Expires in</span>
                <span
                  className="px-2.5 py-1 rounded-full text-xs font-semibold"
                  style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-ink)" }}
                >
                  {profile.id === "NUCLEAR" ? "15 min" : expiryStr}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-sm" style={{ color: "var(--color-veil-muted)" }}>Max views</span>
                <span
                  className="px-2.5 py-1 rounded-full text-xs font-semibold"
                  style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-ink)" }}
                >
                  {views} {views === 1 ? "read" : "reads"}
                </span>
              </div>
            </div>

            {/* Security note */}
            <div
              className="flex items-start gap-2.5 rounded-xl p-4 text-sm"
              style={{ backgroundColor: "var(--color-veil-subtle)", border: "1px solid var(--color-veil-border)" }}
            >
              <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4 shrink-0 mt-0.5" stroke="currentColor" strokeWidth="1.5"
                style={{ color: "var(--color-veil-muted)" }}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
              <p style={{ color: "var(--color-veil-muted)" }}>
                Share the link. Not the password (if any). Veil can't recover your secret.
              </p>
            </div>

            <button
              type="button"
              onClick={() => { setStep(4); }}
              className="mt-5 text-sm font-medium underline underline-offset-4 focus-veil rounded"
              style={{ color: "var(--color-veil-muted)" }}
            >
              Mark as done →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Step 4: Done ────────────────────────────────────────────────────────

  if (step === 4) {
    return (
      <div className="relative min-h-[calc(100vh-60px)] flex flex-col">
        <div className="px-8 py-5" style={{ borderBottom: "1px solid var(--color-veil-border)" }}>
          <StepIndicator current={4} />
        </div>

        <div className="flex-1 flex items-center justify-center px-6 py-12 relative overflow-hidden">
          <div className="absolute top-10 right-12 pointer-events-none">
            <BeeDecoration size={44} />
          </div>

          <div className="text-center anim-scale-in" style={{ maxWidth: "360px" }}>
            {/* Checkmark */}
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-6"
              style={{ backgroundColor: "var(--color-veil-success-dim)", color: "var(--color-veil-success)" }}
            >
              <svg viewBox="0 0 24 24" fill="none" className="w-8 h-8" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
              </svg>
            </div>

            <h2
              className="mb-2"
              style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", color: "var(--color-veil-ink)" }}
            >
              All set!
            </h2>
            <p className="text-sm mb-10" style={{ color: "var(--color-veil-muted)" }}>
              Your secret is secure and ready to be shared.
            </p>

            <button
              type="button"
              onClick={handleReset}
              className="btn-primary w-full mb-4 focus-veil"
              style={{ justifyContent: "center", paddingTop: "0.75rem", paddingBottom: "0.75rem" }}
            >
              Create another secret
              <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8h10M9 4l4 4-4 4" />
              </svg>
            </button>
            <button
              type="button"
              onClick={() => { onNavigate("secrets"); }}
              className="text-sm font-medium focus-veil rounded underline underline-offset-4"
              style={{ color: "var(--color-veil-muted)" }}
            >
              View my secrets →
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Step 1: Create form ─────────────────────────────────────────────────

  return (
    <div className="relative min-h-[calc(100vh-60px)] flex flex-col">
      {/* Top bar */}
      <div
        className="flex items-center justify-between px-8 py-5"
        style={{ borderBottom: "1px solid var(--color-veil-border)" }}
      >
        <button
          type="button"
          onClick={() => { onNavigate("home"); }}
          className="flex items-center gap-1.5 text-sm font-medium focus-veil rounded"
          style={{ color: "var(--color-veil-muted)" }}
        >
          <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="2">
            <path strokeLinecap="round" strokeLinejoin="round" d="M13 8H3M7 4l-4 4 4 4" />
          </svg>
          Back
        </button>
        <StepIndicator current={1} />
      </div>

      {/* Body — 2 column */}
      <div className="flex-1 grid" style={{ gridTemplateColumns: "1fr 340px" }}>

        {/* LEFT: main create area */}
        <div
          className="px-10 py-10 flex flex-col"
          style={{ borderRight: "1px solid var(--color-veil-border)" }}
        >
          <h2
            className="mb-1"
            style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", color: "var(--color-veil-ink)" }}
          >
            Create your secret
          </h2>
          <p className="text-sm mb-6" style={{ color: "var(--color-veil-muted)" }}>
            It's encrypted in your browser before it's sent.
          </p>

          {/* Secret textarea */}
          <div
            className="veil-card flex-1 flex flex-col mb-4"
            style={{ padding: "1rem", minHeight: "200px" }}
          >
            <label
              htmlFor="secret-text"
              className="text-xs font-semibold uppercase tracking-wider mb-2"
              style={{ color: "var(--color-veil-muted)" }}
            >
              Your secret
            </label>
            <textarea
              id="secret-text"
              className="veil-textarea flex-1"
              value={plaintext}
              onChange={(e) => {
                if (e.target.value.length <= MAX_CHARS) setPlaintext(e.target.value);
              }}
              placeholder="Write something private..."
              rows={8}
              aria-required="true"
              aria-describedby={error ? "create-error" : undefined}
            />
            <div className="flex justify-end mt-1">
              <span className="text-xs" style={{ color: charCount > MAX_CHARS * 0.9 ? "var(--color-veil-danger)" : "var(--color-veil-muted)" }}>
                {charCount.toLocaleString()} / {MAX_CHARS.toLocaleString()}
              </span>
            </div>
          </div>

          {/* Bottom row: TTL + Views */}
          <div className="flex items-center gap-5 mb-5">
            <div className="flex items-center gap-2">
              <label htmlFor="ttl-sel" className="text-sm" style={{ color: "var(--color-veil-muted)" }}>Expires in</label>
              <select
                id="ttl-sel"
                className="veil-select"
                value={ttl}
                onChange={(e) => { setTtl(Number(e.target.value)); }}
                disabled={profile.lockTtl !== undefined}
              >
                {TTL_OPTIONS.filter((o) => {
                  if (profile.id === "SECURE") return o.v <= 86400;
                  if (profile.id === "NUCLEAR") return o.v === 900;
                  return true;
                }).map((o) => (
                  <option key={o.v} value={o.v}>{o.label}</option>
                ))}
                {profile.id === "NUCLEAR" && (
                  <option value={900}>15 minutes</option>
                )}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="views-sel" className="text-sm" style={{ color: "var(--color-veil-muted)" }}>Max views</label>
              <select
                id="views-sel"
                className="veil-select"
                value={views}
                onChange={(e) => { setViews(Number(e.target.value)); }}
                disabled={profile.lockViews !== undefined}
              >
                {Array.from({ length: profile.maxViews }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>{n} {n === 1 ? "read" : "reads"}</option>
                ))}
              </select>
              <button
                type="button"
                className="focus-veil rounded"
                aria-label="View limit info"
                title="The secret is deleted after this many views"
                style={{ color: "var(--color-veil-muted)" }}
              >
                <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
                  <circle cx="8" cy="8" r="7" />
                  <path strokeLinecap="round" d="M8 7v5M8 5v.5" />
                </svg>
              </button>
            </div>
          </div>

          {/* Password field — shown when needed */}
          {needsPwd && (
            <div className="mb-5 anim-slide-down">
              <label htmlFor="create-pwd" className="block text-sm mb-1.5" style={{ color: "var(--color-veil-muted)" }}>
                Password {profile.requiresPassword && <span style={{ color: "var(--color-veil-danger)" }}>*</span>}
              </label>
              <div className="relative">
                <input
                  id="create-pwd"
                  type={showPwd ? "text" : "password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); }}
                  placeholder="Choose a password"
                  autoComplete="new-password"
                  className="veil-input focus-veil pr-10"
                />
                <button
                  type="button"
                  onClick={() => { setShowPwd((v) => !v); }}
                  className="absolute right-3 top-1/2 -translate-y-1/2 focus-veil rounded"
                  aria-label={showPwd ? "Hide password" : "Show password"}
                  style={{ color: "var(--color-veil-muted)" }}
                >
                  <svg viewBox="0 0 20 20" fill="none" className="w-4.5 h-4.5" stroke="currentColor" strokeWidth="1.5">
                    {showPwd ? (
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                    ) : (
                      <>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                        <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      </>
                    )}
                  </svg>
                </button>
              </div>
            </div>
          )}

          {/* Error */}
          {error && (
            <div
              id="create-error"
              role="alert"
              className="flex items-start gap-2 rounded-lg px-4 py-3 mb-4 text-sm anim-slide-down"
              style={{ backgroundColor: "var(--color-veil-danger-dim)", color: "var(--color-veil-danger)", border: "1px solid var(--color-veil-danger)" }}
            >
              <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4 shrink-0 mt-0.5" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 6v3M8 11v.5m7-2.5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
              {error}
            </div>
          )}

          {/* CTA */}
          <button
            type="button"
            onClick={() => { void handleEncrypt(); }}
            disabled={isEmpty}
            className="btn-primary focus-veil"
            style={{ alignSelf: "stretch", justifyContent: "center", paddingTop: "0.8rem", paddingBottom: "0.8rem", fontSize: "0.9375rem" }}
          >
            <svg viewBox="0 0 20 20" fill="none" className="w-4.5 h-4.5" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
            </svg>
            Encrypt &amp; Generate Link
            <svg viewBox="0 0 14 14" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 7h10M7.5 3l4 4-4 4" />
            </svg>
          </button>
        </div>

        {/* RIGHT: security profile panel */}
        <div
          className="relative px-6 py-10 overflow-hidden"
          style={{ backgroundColor: "var(--color-veil-surface)" }}
        >
          {/* Bee decoration */}
          <div className="absolute top-6 right-4 pointer-events-none">
            <BeeDecoration size={40} />
          </div>

          <h3
            className="text-sm font-semibold mb-4"
            style={{ color: "var(--color-veil-ink)" }}
          >
            Security profile
          </h3>

          <div className="space-y-1 mb-6">
            {PROFILES.map((p) => (
              <label
                key={p.id}
                className={`profile-row ${profile.id === p.id ? "selected" : ""}`}
                onClick={() => { selectProfile(p); }}
              >
                <div className="profile-dot" aria-hidden="true" />
                <div className="flex-1 min-w-0">
                  <p
                    className="text-sm font-semibold"
                    style={{ color: profile.id === p.id ? "var(--color-veil-ember)" : "var(--color-veil-ink)" }}
                  >
                    {p.label}
                  </p>
                  <p className="text-xs" style={{ color: "var(--color-veil-muted)" }}>{p.detail}</p>
                </div>
                <input type="radio" name="profile" value={p.id} checked={profile.id === p.id} onChange={() => { selectProfile(p); }} className="sr-only" />
              </label>
            ))}
          </div>

          {/* Divider */}
          <div style={{ borderTop: "1px solid var(--color-veil-border)", marginBottom: "1rem" }} />

          {/* Password toggle */}
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium" style={{ color: "var(--color-veil-ink)" }}>Password</p>
              <p className="text-xs" style={{ color: "var(--color-veil-muted)" }}>
                {needsPwd ? "Required" : "Not required"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (profile.requiresPassword) return; // Nuclear: locked
                setPwdOn((v) => !v);
                if (pwdOn) setPassword("");
              }}
              className={`toggle-track focus-veil ${needsPwd ? "on" : ""}`}
              aria-pressed={needsPwd}
              aria-label="Toggle password protection"
              disabled={profile.requiresPassword}
            >
              <div className="toggle-thumb" />
            </button>
          </div>

          {/* Nuclear warning */}
          {profile.id === "NUCLEAR" && (
            <div
              className="mt-5 rounded-lg px-3 py-2.5 text-xs anim-slide-down"
              style={{ backgroundColor: "var(--color-veil-danger-dim)", color: "var(--color-veil-danger)" }}
            >
              ⚠ Nuclear capsules burn after a single read. This is irreversible.
            </div>
          )}

          {/* Flower bottom */}
          <div
            className="absolute bottom-0 right-0 pointer-events-none anim-float"
            style={{ width: "130px", opacity: 0.35 }}
          >
            <FlowerDecoration />
          </div>
        </div>
      </div>
    </div>
  );
}
