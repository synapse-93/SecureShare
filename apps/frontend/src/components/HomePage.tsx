import { useState } from "react";
import { FlowerDecoration } from "./FlowerDecoration.js";
import { BeeDecoration } from "./BeeDecoration.js";

type Props = {
  onNavigate: (page: "create" | "secrets" | "howItWorks" | "about") => void;
};

const TTL_OPTIONS = [
  { label: "1 hour",   value: "3600" },
  { label: "6 hours",  value: "21600" },
  { label: "12 hours", value: "43200" },
  { label: "1 day",    value: "86400" },
  { label: "3 days",   value: "259200" },
  { label: "7 days",   value: "604800" },
];

export function HomePage({ onNavigate }: Props) {
  const [draft, setDraft] = useState("");

  return (
    <div className="relative" style={{ minHeight: "calc(100vh - 60px)" }}>

      {/* ── Hero ─────────────────────────────────────────────────────────── */}
      <div
        className="grid min-h-[calc(100vh-60px)]"
        style={{ gridTemplateColumns: "1fr 1fr" }}
      >
        {/* Left — headline + CTAs */}
        <div
          className="flex flex-col justify-center px-12 lg:px-20 py-16"
          style={{ maxWidth: "580px" }}
        >
          <div className="anim-fade-up">
            <h1
              className="leading-[1.08] tracking-tight mb-6"
              style={{
                fontFamily: "var(--font-serif)",
                fontSize: "clamp(2.6rem, 5vw, 4.2rem)",
                color: "var(--color-veil-ink)",
              }}
            >
              Private by design.
              <br />
              Calm by{" "}
              <em
                style={{
                  color: "var(--color-veil-ember)",
                  fontStyle: "italic",
                  fontFamily: "var(--font-serif)",
                }}
              >
                nature.
              </em>
            </h1>

            <p
              className="mb-8 leading-relaxed"
              style={{ color: "var(--color-veil-muted)", fontSize: "1.0625rem", maxWidth: "380px" }}
            >
              End-to-end encrypted sharing with zero knowledge.
              Your key. Your control.
            </p>

            <div className="flex items-center gap-3 mb-10">
              <button
                type="button"
                onClick={() => { onNavigate("create"); }}
                className="btn-primary focus-veil"
                style={{ paddingLeft: "1.4rem", paddingRight: "1.4rem" }}
              >
                Create a secret
                <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4 ml-0.5" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => { onNavigate("howItWorks"); }}
                className="btn-ghost focus-veil"
              >
                Learn more
                <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5" stroke="currentColor" strokeWidth="1.8">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </button>
            </div>

            <div className="flex items-start gap-2.5" style={{ color: "var(--color-veil-muted)" }}>
              <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4 mt-0.5 shrink-0" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
              <div>
                <p className="text-sm font-medium" style={{ color: "var(--color-veil-ink)" }}>Zero knowledge encryption</p>
                <p className="text-xs">Your data never touches our servers.</p>
              </div>
            </div>
          </div>

          {/* Scroll hint */}
          <div
            className="mt-auto pt-12 flex flex-col items-start gap-1 anim-fade-up delay-400 text-xs"
            style={{ color: "var(--color-veil-muted)" }}
          >
            <span>Scroll to explore</span>
            <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5"
              style={{ animation: "veil-float 2s ease-in-out infinite" }}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8 3v10M4 10l4 4 4-4" />
            </svg>
          </div>
        </div>

        {/* Right — floating card + decorations */}
        <div className="relative flex items-center justify-center py-8 overflow-hidden">
          {/* Warm bokeh background */}
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                "radial-gradient(ellipse at 60% 35%, rgba(210,140,80,0.13) 0%, transparent 55%), " +
                "radial-gradient(ellipse at 80% 65%, rgba(220,160,100,0.09) 0%, transparent 45%)",
            }}
          />

          {/* Quick-create card */}
          <div
            className="glass-card anim-fade-up delay-200 relative z-10"
            style={{ width: "min(380px, 90%)", padding: "24px" }}
          >
            <p
              className="text-xs font-semibold uppercase tracking-widest mb-3"
              style={{ color: "var(--color-veil-muted)" }}
            >
              Write your secret
            </p>
            <div
              className="rounded-lg mb-4"
              style={{
                backgroundColor: "var(--color-veil-subtle)",
                border: "1px solid var(--color-veil-border)",
                padding: "10px 12px",
                minHeight: "96px",
              }}
            >
              <textarea
                value={draft}
                onChange={(e) => { setDraft(e.target.value); }}
                className="glass-textarea"
                placeholder="Just between us..."
                rows={4}
                style={{ minHeight: "76px" }}
                aria-label="Quick secret draft"
              />
            </div>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <span className="text-xs" style={{ color: "var(--color-veil-muted)" }}>Expires in</span>
                <select className="veil-select text-xs" defaultValue="3600" style={{ fontSize: "0.8125rem" }}>
                  {TTL_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <button
                type="button"
                onClick={() => { onNavigate("create"); }}
                className="btn-primary focus-veil"
                style={{ fontSize: "0.875rem", padding: "0.5rem 1.1rem" }}
              >
                Create Link
                <svg viewBox="0 0 14 14" fill="none" className="w-3.5 h-3.5" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M2 7h10M7.5 3l4 4-4 4" />
                </svg>
              </button>
            </div>

            {/* Feature badges */}
            <div
              className="mt-5 pt-4 grid grid-cols-3 gap-3"
              style={{ borderTop: "1px solid var(--color-veil-border)" }}
            >
              {[
                { icon: "🔒", label: "End-to-end encrypted" },
                { icon: "⊗",  label: "Zero knowledge by design" },
                { icon: "⏱", label: "Auto-delete after expiry" },
              ].map(({ icon, label }) => (
                <div key={label} className="flex flex-col items-center gap-1 text-center">
                  <span style={{ fontSize: "1rem" }}>{icon}</span>
                  <span style={{ fontSize: "0.65rem", color: "var(--color-veil-muted)", lineHeight: 1.3 }}>{label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Bee — above the card, floating */}
          <div className="absolute z-20" style={{ top: "18%", right: "12%" }}>
            <BeeDecoration size={48} />
          </div>

          {/* Flower — bottom right, large */}
          <div
            className="absolute bottom-0 right-0 pointer-events-none anim-float"
            style={{ width: "220px", transform: "translateX(30px)" }}
          >
            <FlowerDecoration opacity={0.88} />
          </div>
        </div>
      </div>

      {/* ── Features row — below fold ─────────────────────────────────────── */}
      <div
        className="px-12 lg:px-20 py-16"
        style={{ borderTop: "1px solid var(--color-veil-border)" }}
      >
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-8 max-w-4xl">
          {[
            {
              icon: (
                <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
                </svg>
              ),
              title: "End-to-end encrypted",
              body: "Your message is encrypted on your device using AES-256-GCM.",
            },
            {
              icon: (
                <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
                </svg>
              ),
              title: "Zero knowledge",
              body: "We never see your content or keys. Ever.",
            },
            {
              icon: (
                <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              ),
              title: "Auto-delete",
              body: "Secrets disappear after they're read or expire.",
            },
            {
              icon: (
                <svg viewBox="0 0 20 20" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.5">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
                </svg>
              ),
              title: "Simple & fast",
              body: "No sign-ups. No clutter. Just secure sharing.",
            },
          ].map(({ icon, title, body }) => (
            <div key={title}>
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center mb-3"
                style={{ backgroundColor: "var(--color-veil-ember-dim)", color: "var(--color-veil-ember)" }}
              >
                {icon}
              </div>
              <p className="font-semibold text-sm mb-1" style={{ color: "var(--color-veil-ink)" }}>{title}</p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--color-veil-muted)" }}>{body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
