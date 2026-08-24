import { VeilMotif } from "./VeilMotif.js";

type Props = {
  onNavigate: (page: "create" | "history") => void;
};

const FEATURES = [
  {
    icon: (
      <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
      </svg>
    ),
    title: "Zero-knowledge encryption",
    body: "Your message is encrypted in your browser before anything touches our servers. We never see your secret — ever.",
  },
  {
    icon: (
      <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
    title: "Expiring, view-limited links",
    body: "Set your secret to expire in 15 minutes or 7 days. Limit it to one view or many. Links become useless after the limit is reached.",
  },
  {
    icon: (
      <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.864 4.243A7.5 7.5 0 0119.5 10.5c0 2.92-.556 5.709-1.568 8.268M5.742 6.364A7.465 7.465 0 004.5 10.5a7.464 7.464 0 01-1.15 3.993m1.989 3.559A11.209 11.209 0 008.25 10.5a3.75 3.75 0 117.5 0c0 .527-.021 1.049-.064 1.565M12 10.5a14.94 14.94 0 01-3.6 9.75m6.633-4.596a18.666 18.666 0 01-2.485 5.33" />
      </svg>
    ),
    title: "Password protection",
    body: "Add an extra layer with a password. The key stays in the link fragment — never on our servers. Send the password separately.",
  },
  {
    icon: (
      <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
    title: "Nuclear — burn after reading",
    body: "For the most sensitive content. One view, one chance. The capsule is destroyed the moment it's opened.",
  },
  {
    icon: (
      <svg viewBox="0 0 20 20" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 9.776c.112-.017.227-.026.344-.026h15.812a.75.75 0 01.696 1.025l-2.625 6.5A2.25 2.25 0 0115.875 18.75H4.125a2.25 2.25 0 01-2.082-1.387L.657 10.876a.75.75 0 01.617-1.1zM3.375 9H18M4 3.5h12M6 6.5h8" />
      </svg>
    ),
    title: "Private local history",
    body: "Your capsule metadata is stored locally in your browser — never synced. Plaintext and keys never touch storage.",
  },
];

export function HomePage({ onNavigate }: Props) {
  return (
    <div className="relative overflow-hidden">
      <section className="relative max-w-5xl mx-auto px-6 pt-16 pb-16">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_1.2fr]">
          <div className="relative z-10">
            <p
              className="anim-fade-up mb-6 text-[11px] font-semibold tracking-[0.2em] uppercase"
              style={{ color: "var(--color-veil-ember)" }}
            >
              Private by design · Calm by nature
            </p>

            <h1
              className="anim-fade-up delay-100 max-w-[520px] font-serif text-5xl sm:text-6xl lg:text-[5.1rem] leading-[0.92] tracking-[-0.05em]"
              style={{ color: "var(--color-veil-ink)", fontFamily: "var(--font-serif)" }}
            >
              Private by <span style={{ color: "var(--color-veil-ember)" }}>design.</span>
              <br />
              Calm by <span style={{ fontStyle: "italic", color: "var(--color-veil-ember)" }}>nature.</span>
            </h1>

            <p
              className="anim-fade-up delay-200 mt-6 max-w-[440px] text-base sm:text-lg leading-relaxed"
              style={{ color: "var(--color-veil-muted)" }}
            >
              End-to-end encrypted sharing with zero knowledge. Your key, your control.
            </p>

            <div className="anim-fade-up delay-300 mt-8 flex flex-col sm:flex-row gap-3 items-start">
              <button
                type="button"
                onClick={() => { onNavigate("create"); }}
                className="btn-primary text-base px-7 py-3.5 focus-veil"
              >
                Create a secret
                <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="2">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M3 8h10M9 4l4 4-4 4" />
                </svg>
              </button>
              <button
                type="button"
                onClick={() => { onNavigate("history"); }}
                className="btn-ghost focus-veil"
              >
                Learn more →
              </button>
            </div>

            <div
              className="anim-fade-up delay-500 mt-8 flex items-center gap-3 text-sm"
              style={{ color: "var(--color-veil-muted)" }}
            >
              <span
                className="flex h-8 w-8 items-center justify-center rounded-md border"
                style={{ borderColor: "var(--color-veil-border)", backgroundColor: "rgba(255,255,255,0.18)" }}
              >
                🔒
              </span>
              <span>
                Zero knowledge encryption.
                <span className="block sm:inline"> Your data never leaves your devices.</span>
              </span>
            </div>
          </div>

          <div className="relative z-10 mx-auto w-full max-w-[560px]">
            <div className="veil-card anim-fade-up delay-200 p-4 sm:p-5 lg:p-6 relative overflow-hidden">
              <div
                className="pointer-events-none absolute right-[-40px] bottom-[-40px] w-[190px] opacity-[0.1]"
                style={{ color: "var(--color-veil-ink)" }}
              >
                <VeilMotif />
              </div>

              <div className="mb-4 flex items-center justify-between text-[10px] font-medium uppercase tracking-[0.14em]" style={{ color: "var(--color-veil-muted)" }}>
                <span>Write your secret</span>
                <span>Private</span>
              </div>

              <div className="rounded-2xl border px-4 py-4 text-sm" style={{ borderColor: "var(--color-veil-border)", backgroundColor: "rgba(255,255,255,0.22)" }}>
                <span style={{ color: "var(--color-veil-muted)" }}>Just between us...</span>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <div className="flex min-w-[150px] flex-1 items-center justify-between gap-3 rounded-xl border px-3 py-2" style={{ borderColor: "var(--color-veil-border)", backgroundColor: "var(--color-veil-subtle)" }}>
                  <span className="text-[11px] uppercase tracking-[0.1em]" style={{ color: "var(--color-veil-muted)" }}>Expires in</span>
                  <span className="text-sm" style={{ color: "var(--color-veil-ink)" }}>1 hour</span>
                </div>
                <button type="button" className="btn-primary text-sm px-5 py-2.5" onClick={() => { onNavigate("create"); }}>
                  Create Link
                </button>
              </div>

              <div className="mt-5 flex flex-wrap gap-2">
                {[
                  "End-to-end encrypted",
                  "Zero knowledge",
                  "Auto-delete",
                ].map((label) => (
                  <span key={label} className="inline-flex items-center rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-[0.08em]" style={{ borderColor: "var(--color-veil-border)", color: "var(--color-veil-muted)", backgroundColor: "rgba(255,255,255,0.18)" }}>
                    {label}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div
          className="pointer-events-none absolute right-[-50px] top-[-20px] w-[320px] opacity-[0.08] anim-float"
          style={{ color: "var(--color-veil-ink)" }}
        >
          <VeilMotif />
        </div>
        <div
          className="pointer-events-none absolute left-[-60px] bottom-[20px] w-[220px] opacity-[0.06] text-veil-ink"
          style={{ color: "var(--color-veil-ink)" }}
        >
          <VeilMotif className="scale-x-[-1]" />
        </div>
      </section>

      {/* ── Zero-knowledge explainer ──────────────────────────────────────── */}
      <section
        className="px-6 pb-16 max-w-4xl mx-auto"
        aria-labelledby="how-it-works-heading"
      >
        <div
          className="veil-card p-8 sm:p-12 relative overflow-hidden anim-fade-up"
        >
          {/* Corner motif */}
          <div
            className="pointer-events-none absolute right-[-20px] bottom-[-30px] w-[160px] opacity-[0.06]"
            style={{ color: "var(--color-veil-ink)" }}
          >
            <VeilMotif />
          </div>

          <h2
            id="how-it-works-heading"
            className="font-serif text-2xl sm:text-3xl mb-2"
            style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}
          >
            Your secret never leaves your browser.
          </h2>
          <p className="text-sm mb-10" style={{ color: "var(--color-veil-muted)" }}>
            Veil's zero-knowledge architecture means we mathematically cannot read your message.
          </p>

          {/* Steps */}
          <ol className="grid grid-cols-1 sm:grid-cols-2 gap-6">
            {[
              { n: "01", title: "You write your secret", body: "Your message stays in your browser. It is never sent in plain text." },
              { n: "02", title: "Veil encrypts it locally", body: "AES-GCM-256 encryption runs in your browser. Only the ciphertext leaves your device." },
              { n: "03", title: "The key lives in the link", body: "The decryption key is embedded in the URL fragment — invisible to our servers." },
              { n: "04", title: "Recipient decrypts locally", body: "When they open the link, their browser decrypts the message. We never see the plaintext." },
            ].map(({ n, title, body }) => (
              <li key={n} className="flex gap-4">
                <span
                  className="font-serif text-3xl leading-none select-none"
                  style={{ color: "var(--color-veil-ember)", fontFamily: "var(--font-serif)", opacity: 0.5 }}
                >
                  {n}
                </span>
                <div>
                  <p className="font-semibold text-sm mb-1" style={{ color: "var(--color-veil-ink)" }}>{title}</p>
                  <p className="text-sm leading-relaxed" style={{ color: "var(--color-veil-muted)" }}>{body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Feature card ─────────────────────────────────────────────────── */}
      <section
        className="px-6 pb-24 max-w-5xl mx-auto"
        aria-labelledby="features-heading"
      >
        <div className="veil-card relative overflow-hidden p-6 sm:p-8 lg:p-10 anim-fade-up">
          <div
            className="pointer-events-none absolute right-[-32px] bottom-[-36px] w-[180px] opacity-[0.06]"
            style={{ color: "var(--color-veil-ink)" }}
          >
            <VeilMotif />
          </div>

          <p
            className="mb-4 text-xs font-semibold tracking-[0.18em] uppercase"
            style={{ color: "var(--color-veil-ember)" }}
          >
            What Veil gives you
          </p>
          <h2
            id="features-heading"
            className="font-serif text-2xl sm:text-3xl mb-8"
            style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}
          >
            Built for genuine privacy.
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
            {FEATURES.map(({ icon, title, body }) => (
              <div
                key={title}
                className="rounded-2xl border p-4 transition-transform duration-200 hover:-translate-y-0.5"
                style={{ borderColor: "var(--color-veil-border)", backgroundColor: "var(--color-veil-subtle)" }}
              >
                <div
                  className="mb-3 flex h-9 w-9 items-center justify-center rounded-full"
                  style={{ backgroundColor: "var(--color-veil-ember-dim)", color: "var(--color-veil-ember)" }}
                >
                  {icon}
                </div>
                <p className="mb-2 font-semibold text-sm" style={{ color: "var(--color-veil-ink)" }}>{title}</p>
                <p className="text-sm leading-relaxed" style={{ color: "var(--color-veil-muted)" }}>{body}</p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex justify-center">
            <button
              type="button"
              onClick={() => { onNavigate("create"); }}
              className="btn-primary px-10 py-4 text-base focus-veil"
            >
              Create your first Veil
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
