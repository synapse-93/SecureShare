import { useState } from "react";
import type { SecurityRecipe } from "@secureshare/shared";
import { encryptForShare } from "../crypto/zero-knowledge.js";
import { createCapsule } from "../services/api.js";
import { API_BASE_URL } from "../config.js";
import type { HistoryEntry } from "../hooks/useHistory.js";
import { VeilMotif } from "./VeilMotif.js";

// ---------------------------------------------------------------------------
// Preset definitions — all values within backend policy limits
// ---------------------------------------------------------------------------

type PresetId = "NORMAL" | "SECURE" | "NUCLEAR" | "CUSTOM";

type Preset = {
  id: PresetId;
  recipe: SecurityRecipe;
  label: string;
  description: string;
  ttlSeconds: number;
  maxViews: number;
  requiresPassword: boolean;
  burnAfterRead: boolean;
  badge: string;
  accent: string;
  accentDim: string;
};

const PRESETS: Preset[] = [
  {
    id: "NORMAL",
    recipe: "QUICK",
    label: "Normal",
    description: "7 days · up to 5 views",
    ttlSeconds: 604800,
    maxViews: 5,
    requiresPassword: false,
    burnAfterRead: false,
    badge: "◎",
    accent: "var(--color-veil-ember)",
    accentDim: "var(--color-veil-ember-dim)",
  },
  {
    id: "SECURE",
    recipe: "SECURE",
    label: "Secure",
    description: "24 hours · up to 3 views",
    ttlSeconds: 86400,
    maxViews: 3,
    requiresPassword: false,
    burnAfterRead: false,
    badge: "◈",
    accent: "#7C3AED",
    accentDim: "#F5F3FF",
  },
  {
    id: "NUCLEAR",
    recipe: "NUCLEAR",
    label: "Nuclear",
    description: "15 min · 1 view · password · burns",
    ttlSeconds: 900,
    maxViews: 1,
    requiresPassword: true,
    burnAfterRead: true,
    badge: "◉",
    accent: "#B91C1C",
    accentDim: "#FEF2F2",
  },
  {
    id: "CUSTOM",
    recipe: "QUICK",
    label: "Custom",
    description: "Your rules",
    ttlSeconds: 86400,
    maxViews: 3,
    requiresPassword: false,
    burnAfterRead: false,
    badge: "◇",
    accent: "#0369A1",
    accentDim: "#F0F9FF",
  },
];

const TTL_OPTIONS: { label: string; value: number }[] = [
  { label: "1 hour",   value: 3600 },
  { label: "6 hours",  value: 21600 },
  { label: "12 hours", value: 43200 },
  { label: "1 day",    value: 86400 },
  { label: "3 days",   value: 259200 },
  { label: "7 days",   value: 604800 },
];

// ---------------------------------------------------------------------------
// State types
// ---------------------------------------------------------------------------

type Phase =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "success"; shareUrl: string; expiresAt: string; maxViews: number; burnAfterRead: boolean; requiresPassword: boolean; recipe: SecurityRecipe }
  | { kind: "error"; message: string };

// ---------------------------------------------------------------------------
// Props
// ---------------------------------------------------------------------------

type Props = {
  addToHistory: (entry: HistoryEntry) => void;
};

// ---------------------------------------------------------------------------
// Helper — build share URL without forcing HTTPS (dev-safe)
// ---------------------------------------------------------------------------

function buildShareUrl(id: string, fragment: string): string {
  const url = new URL(`/share/${encodeURIComponent(id)}`, window.location.origin);
  url.hash = fragment; // fragment is already base64url — no extra encoding needed
  return url.toString();
}

// ---------------------------------------------------------------------------
// CreatePage
// ---------------------------------------------------------------------------

export function CreatePage({ addToHistory }: Props) {
  const [plaintext, setPlaintext] = useState("");
  const [selectedId, setSelectedId] = useState<PresetId>("NORMAL");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [customTtl, setCustomTtl] = useState(86400);
  const [customViews, setCustomViews] = useState(3);
  const [customPwd, setCustomPwd] = useState(false);
  const [phase, setPhase] = useState<Phase>({ kind: "idle" });
  const [copied, setCopied] = useState(false);

  const preset = PRESETS.find((p) => p.id === selectedId) ?? PRESETS[0];
  const isCustom = selectedId === "CUSTOM";
  const needsPassword = preset.requiresPassword || (isCustom && customPwd);
  const isEmpty = plaintext.trim().length === 0;

  // Effective capsule parameters
  function effectiveParams() {
    if (isCustom) {
      return {
        recipe: "QUICK" as SecurityRecipe,
        ttlSeconds: customTtl,
        maxViews: Math.max(1, Math.min(10, customViews)),
        requiresPassword: customPwd,
        burnAfterRead: false,
      };
    }
    return {
      recipe: preset.recipe,
      ttlSeconds: preset.ttlSeconds,
      maxViews: preset.maxViews,
      requiresPassword: preset.requiresPassword,
      burnAfterRead: preset.burnAfterRead,
    };
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (isEmpty) return;
    if (needsPassword && password.trim().length === 0) {
      setPhase({ kind: "error", message: "A password is required for this security level." });
      return;
    }

    setPhase({ kind: "loading" });

    try {
      const passwordArg = needsPassword ? password : undefined;
      const { serverPayload, fragment } = await encryptForShare(plaintext, passwordArg);
      const params = effectiveParams();

      const response = await createCapsule(
        {
          encryptedPayload: serverPayload,
          recipe: params.recipe,
          ttlSeconds: params.ttlSeconds,
          maxViews: params.maxViews,
          requiresPassword: params.requiresPassword,
          burnAfterRead: params.burnAfterRead,
        },
        { baseUrl: API_BASE_URL },
      );

      const shareUrl = buildShareUrl(response.metadata.id, fragment);

      // Store metadata in local history — never store plaintext/password/fragment
      addToHistory({
        id: response.metadata.id,
        recipe: response.metadata.recipe,
        createdAt: response.metadata.createdAt,
        expiresAt: response.metadata.expiresAt,
        maxViews: response.metadata.maxViews,
        requiresPassword: response.metadata.requiresPassword,
        burnAfterRead: response.metadata.burnAfterRead,
      });

      setPhase({
        kind: "success",
        shareUrl,
        expiresAt: response.metadata.expiresAt,
        maxViews: response.metadata.maxViews,
        burnAfterRead: response.metadata.burnAfterRead,
        requiresPassword: response.metadata.requiresPassword,
        recipe: response.metadata.recipe,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Something went wrong. Please try again.";
      setPhase({ kind: "error", message });
    }
  }

  async function handleCopy(text: string, setLocal: (v: boolean) => void) {
    try {
      await navigator.clipboard.writeText(text);
      setLocal(true);
      setTimeout(() => { setLocal(false); }, 2500);
    } catch { /* clipboard unavailable */ }
  }

  async function handleNativeShare(url: string) {
    if (navigator.share) {
      try {
        await navigator.share({ title: "Veil secret", url });
      } catch { /* cancelled or unavailable */ }
    }
  }

  function handleReset() {
    setPlaintext("");
    setPassword("");
    setSelectedId("NORMAL");
    setCustomPwd(false);
    setCustomViews(3);
    setCustomTtl(86400);
    setPhase({ kind: "idle" });
    setCopied(false);
  }

  // ── Success ────────────────────────────────────────────────────────────────
  if (phase.kind === "success") {
    const expiry = new Date(phase.expiresAt).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
    const recipeLabel = phase.recipe === "QUICK" ? "Normal" : phase.recipe === "SECURE" ? "Secure" : "Nuclear";
    const expiryLabel =
      phase.recipe === "NUCLEAR" ? "15 minutes" :
      phase.recipe === "SECURE"  ? "24 hours" :
      "7 days";

    return (
      <div className="relative max-w-2xl mx-auto px-6 py-12 anim-scale-in">
        {/* Subtle motif */}
        <div
          className="pointer-events-none absolute right-0 top-4 w-[120px] opacity-[0.06]"
          style={{ color: "var(--color-veil-ink)" }}
        >
          <VeilMotif />
        </div>

        {/* Success header */}
        <div className="flex items-center gap-3 mb-8">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: "var(--color-veil-success-dim)", color: "var(--color-veil-success)" }}
          >
            <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5l4 4 7-8" />
            </svg>
          </div>
          <div>
            <h2 className="font-serif text-2xl" style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}>
              Your Veil is ready
            </h2>
            <p className="text-sm" style={{ color: "var(--color-veil-muted)" }}>
              Copy the link and share it privately with the recipient.
            </p>
          </div>
        </div>

        {/* Share URL card */}
        <div
          className="veil-card p-5 mb-6"
          role="region"
          aria-label="Share link"
        >
          <p
            className="text-[10px] font-semibold tracking-[0.16em] uppercase mb-3"
            style={{ color: "var(--color-veil-muted)" }}
          >
            Share link
          </p>
          <div
            className="rounded-lg px-3 py-2.5 text-sm font-mono break-all mb-4 select-all"
            style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-ink)", fontSize: "0.78rem" }}
          >
            {phase.shareUrl}
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => { void handleCopy(phase.shareUrl, setCopied); }}
              className="btn-primary py-2.5 px-5 text-sm focus-veil"
              aria-label="Copy share link"
            >
              {copied ? (
                <>
                  <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="2">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2 8l4 4 8-8" />
                  </svg>
                  Copied!
                </>
              ) : (
                <>
                  <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
                    <rect x="5" y="5" width="8" height="10" rx="1.5" strokeLinejoin="round" />
                    <path d="M11 5V4a1 1 0 00-1-1H3a1 1 0 00-1 1v9a1 1 0 001 1h1" strokeLinejoin="round" />
                  </svg>
                  Copy link
                </>
              )}
            </button>
            {typeof navigator !== "undefined" && "share" in navigator && (
              <button
                type="button"
                onClick={() => { void handleNativeShare(phase.shareUrl); }}
                className="btn-ghost focus-veil"
                aria-label="Share via system share sheet"
              >
                <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M11 2l3 3-3 3M2 8v2a3 3 0 003 3h9M8 5H5a3 3 0 00-3 3" />
                </svg>
                Share
              </button>
            )}
          </div>
        </div>

        {/* Metadata pills */}
        <div className="flex flex-wrap gap-2 mb-8">
          {[
            { label: `Expires in ${expiryLabel}`, sub: expiry },
            { label: `${phase.maxViews} ${phase.maxViews === 1 ? "view" : "views"}` },
            { label: recipeLabel },
            ...(phase.requiresPassword ? [{ label: "Password protected", warn: true }] : []),
            ...(phase.burnAfterRead    ? [{ label: "Burns on read",       warn: true }] : []),
          ].map(({ label, sub, warn }) => (
            <span
              key={label}
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium"
              style={{
                backgroundColor: warn ? "var(--color-veil-danger-dim)" : "var(--color-veil-subtle)",
                color: warn ? "var(--color-veil-danger)" : "var(--color-veil-muted)",
              }}
            >
              {label}
              {sub && <span className="opacity-60 ml-0.5">· {sub}</span>}
            </span>
          ))}
        </div>

        {/* Guidance */}
        <div
          className="rounded-xl border p-5 mb-8 text-sm space-y-2"
          style={{ borderColor: "var(--color-veil-border)", color: "var(--color-veil-muted)" }}
        >
          <p>
            <strong style={{ color: "var(--color-veil-ink)" }}>How to share:</strong>{" "}
            Copy the link above and send it to the intended recipient through any channel.
          </p>
          <p style={{ color: "var(--color-veil-danger)" }}>
            ⚠ Anyone with this link can access the secret.
          </p>
          {phase.requiresPassword && (
            <p>
              <strong style={{ color: "var(--color-veil-ink)" }}>Password:</strong>{" "}
              Send the password <em>separately</em> from the link — do not include it in the same message.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="text-sm font-medium underline underline-offset-4 focus-veil"
          style={{ color: "var(--color-veil-muted)" }}
        >
          Create another Veil
        </button>
      </div>
    );
  }

  // ── Loading ────────────────────────────────────────────────────────────────
  if (phase.kind === "loading") {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-5 anim-fade-in">
        <div
          className="w-12 h-12 rounded-full border-2 border-transparent anim-spin"
          style={{ borderTopColor: "var(--color-veil-ember)", borderRightColor: "var(--color-veil-ember-dim)" }}
        />
        <p className="text-sm" style={{ color: "var(--color-veil-muted)" }}>
          Encrypting &amp; creating your Veil…
        </p>
      </div>
    );
  }

  // ── Form ──────────────────────────────────────────────────────────────────
  return (
    <div className="relative max-w-5xl mx-auto px-6 py-10">
      <div
        className="pointer-events-none absolute right-[-20px] top-[-10px] w-[170px] opacity-[0.06]"
        style={{ color: "var(--color-veil-ink)" }}
      >
        <VeilMotif />
      </div>

      <div className="veil-card overflow-hidden p-4 sm:p-5 lg:p-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <button type="button" className="btn-ghost text-xs px-3 py-2" onClick={() => window.history.back()}>
            ← Back
          </button>
          <div className="flex flex-wrap items-center justify-center gap-2 text-[10px] font-medium uppercase tracking-[0.12em]" style={{ color: "var(--color-veil-muted)" }}>
            {[
              "Create",
              "Encrypt",
              "Share",
              "Done",
            ].map((step, index) => (
              <div key={step} className="flex items-center gap-2">
                <span className={`inline-flex items-center justify-center rounded-full border px-2.5 py-1 ${index === 0 ? "border-transparent" : ""}`} style={{ borderColor: index === 0 ? "var(--color-veil-ember)" : "var(--color-veil-border)", backgroundColor: index === 0 ? "var(--color-veil-ember-dim)" : "transparent", color: index === 0 ? "var(--color-veil-ember)" : "var(--color-veil-muted)" }}>
                  {index + 1}. {step}
                </span>
                {index < 3 && <span className="opacity-40">→</span>}
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-5 xl:grid-cols-[1.3fr_0.7fr]">
          <form onSubmit={(e) => { void handleSubmit(e); }} noValidate className="rounded-2xl border p-4 sm:p-5" style={{ borderColor: "var(--color-veil-border)", backgroundColor: "rgba(255,255,255,0.18)" }}>
            <h2
              className="font-serif text-3xl mb-1"
              style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}
            >
              Create your secret
            </h2>
            <p className="text-sm mb-6" style={{ color: "var(--color-veil-muted)" }}>
              It will be encrypted in your browser before leaving your device.
            </p>

            <div className="mb-6">
              <label htmlFor="veil-secret" className="sr-only">Secret message</label>
              <textarea
                id="veil-secret"
                rows={7}
                value={plaintext}
                onChange={(e) => { setPlaintext(e.target.value); }}
                placeholder="Write something private…"
                className="veil-textarea focus-veil"
                disabled={false}
                aria-required="true"
                aria-describedby={isEmpty ? "empty-hint" : undefined}
              />
              {isEmpty && (
                <p id="empty-hint" className="mt-1.5 text-xs" style={{ color: "var(--color-veil-muted)" }}>
                  Your message is encrypted locally and never sent in the clear.
                </p>
              )}
            </div>

            <div className="mb-6 flex flex-wrap items-center gap-3">
              <div className="flex flex-1 min-w-[180px] items-center justify-between gap-3 rounded-xl border px-3 py-2.5" style={{ borderColor: "var(--color-veil-border)", backgroundColor: "var(--color-veil-subtle)" }}>
                <span className="text-[10px] uppercase tracking-[0.12em]" style={{ color: "var(--color-veil-muted)" }}>Expires</span>
                <select value={customTtl} onChange={(e) => { setCustomTtl(Number(e.target.value)); }} className="bg-transparent text-sm focus:outline-none" style={{ color: "var(--color-veil-ink)" }}>
                  {TTL_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                </select>
              </div>
              <button type="submit" className="btn-primary text-sm px-5 py-3" disabled={isEmpty}>
                Encrypt & Generate Link
              </button>
            </div>

            <fieldset className="mb-5">
              <legend className="text-[10px] font-semibold tracking-[0.14em] uppercase mb-3" style={{ color: "var(--color-veil-muted)" }}>
                Security level
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {PRESETS.map((p) => {
                  const active = selectedId === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setSelectedId(p.id);
                        if (!p.requiresPassword && p.id !== "CUSTOM") setPassword("");
                      }}
                      aria-pressed={active}
                      className="relative flex flex-col items-start gap-1 rounded-xl border px-3 py-2.5 text-left transition-all duration-200 focus-veil"
                      style={{
                        borderColor: active ? p.accent : "var(--color-veil-border)",
                        backgroundColor: active ? p.accentDim : "var(--color-veil-surface)",
                        boxShadow: active ? `0 0 0 1px ${p.accent}` : "none",
                      }}
                    >
                      <span className="text-lg leading-none" aria-hidden="true" style={{ color: active ? p.accent : "var(--color-veil-muted)" }}>
                        {p.badge}
                      </span>
                      <span className="text-sm font-semibold" style={{ color: "var(--color-veil-ink)" }}>
                        {p.label}
                      </span>
                      <span className="text-[10px] leading-tight" style={{ color: active ? p.accent : "var(--color-veil-muted)", opacity: 0.85 }}>
                        {p.description}
                      </span>
                    </button>
                  );
                })}
              </div>
            </fieldset>

            {isCustom && (
              <div className="mb-5 grid grid-cols-1 sm:grid-cols-2 gap-3 anim-slide-down">
                <div>
                  <label htmlFor="custom-views" className="block text-[10px] font-semibold tracking-[0.12em] uppercase mb-2" style={{ color: "var(--color-veil-muted)" }}>
                    Max views
                  </label>
                  <input
                    id="custom-views"
                    type="number"
                    min={1}
                    max={10}
                    value={customViews}
                    onChange={(e) => { setCustomViews(Number(e.target.value)); }}
                    className="veil-input focus-veil"
                  />
                </div>
                <label className="flex items-center gap-3 cursor-pointer select-none rounded-xl border px-3 py-3" style={{ borderColor: "var(--color-veil-border)", backgroundColor: "var(--color-veil-subtle)" }}>
                  <input
                    type="checkbox"
                    checked={customPwd}
                    onChange={(e) => {
                      setCustomPwd(e.target.checked);
                      if (!e.target.checked) setPassword("");
                    }}
                    className="w-4 h-4 rounded accent-veil-ember"
                  />
                  <span className="text-sm" style={{ color: "var(--color-veil-ink)" }}>Password</span>
                </label>
              </div>
            )}

            {needsPassword && (
              <div className="mb-4">
                <label htmlFor="password" className="block text-[10px] font-semibold tracking-[0.12em] uppercase mb-2" style={{ color: "var(--color-veil-muted)" }}>
                  Password
                </label>
                <input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); }}
                  placeholder="Add a separate password"
                  className="veil-input focus-veil"
                />
              </div>
            )}

            {phase.kind === "error" && (
              <p className="mt-2 text-sm" style={{ color: "var(--color-veil-danger)" }}>{phase.message}</p>
            )}
          </form>

          <aside className="rounded-2xl border p-4 sm:p-5" style={{ borderColor: "var(--color-veil-border)", backgroundColor: "var(--color-veil-subtle)" }}>
            <div className="mb-4 flex items-center justify-between">
              <span className="text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: "var(--color-veil-muted)" }}>Security profile</span>
              <span className="inline-flex items-center rounded-full border px-2 py-1 text-[10px] font-medium" style={{ borderColor: "var(--color-veil-border)", color: "var(--color-veil-ember)" }}>Zero-knowledge</span>
            </div>

            <div className="space-y-2">
              {PRESETS.map((p) => {
                const active = selectedId === p.id;
                return (
                  <button key={p.id} type="button" onClick={() => setSelectedId(p.id)} className="w-full rounded-xl border p-3 text-left transition-all duration-200" style={{ borderColor: active ? p.accent : "var(--color-veil-border)", backgroundColor: active ? p.accentDim : "rgba(255,255,255,0.12)" }}>
                    <div className="flex items-center justify-between gap-3">
                      <strong className="text-sm" style={{ color: "var(--color-veil-ink)" }}>{p.label}</strong>
                      <span className="text-lg" style={{ color: active ? p.accent : "var(--color-veil-muted)" }}>{p.badge}</span>
                    </div>
                    <div className="mt-1 text-[11px]" style={{ color: active ? p.accent : "var(--color-veil-muted)" }}>{p.description}</div>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 rounded-xl border p-3 text-sm" style={{ borderColor: "var(--color-veil-border)", backgroundColor: "rgba(255,255,255,0.14)" }}>
              <div className="flex items-center justify-between gap-3">
                <span style={{ color: "var(--color-veil-muted)" }}>Password</span>
                <span className="inline-flex h-5 w-9 items-center rounded-full border" style={{ borderColor: "var(--color-veil-border)", backgroundColor: needsPassword ? "var(--color-veil-ember-dim)" : "transparent" }}>
                  <span className={`ml-0.5 h-3.5 w-3.5 rounded-full ${needsPassword ? "bg-veil-ember" : "bg-slate-400"}`} style={{ backgroundColor: needsPassword ? "var(--color-veil-ember)" : "#b8b0a5", marginLeft: needsPassword ? "14px" : "2px" }} />
                </span>
              </div>
              <div className="mt-3 text-[11px] uppercase tracking-[0.12em]" style={{ color: "var(--color-veil-muted)" }}>
                {needsPassword ? "Enabled" : "Not required"}
              </div>
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
