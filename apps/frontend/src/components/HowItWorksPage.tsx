import { FlowerDecoration } from "./FlowerDecoration.js";
import { BeeDecoration } from "./BeeDecoration.js";

const STEPS = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10" />
      </svg>
    ),
    title: "You write",
    body: "Your secret never leaves your device in plain text.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z" />
      </svg>
    ),
    title: "We encrypt",
    body: "It's encrypted locally using AES-256-GCM. We never see it.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M7.217 10.907a2.25 2.25 0 100 2.186m0-2.186c.18.324.283.696.283 1.093s-.103.77-.283 1.093m0-2.186l9.566-5.314m-9.566 7.5l9.566 5.314m0 0a2.25 2.25 0 103.935 2.186 2.25 2.25 0 00-3.935-2.186zm0-12.814a2.25 2.25 0 103.933-2.185 2.25 2.25 0 00-3.933 2.185z" />
      </svg>
    ),
    title: "You share",
    body: "The key is embedded in the link fragment — invisible to us.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-7 h-7" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
      </svg>
    ),
    title: "They unlock",
    body: "Recipient decrypts it in their browser. We never know.",
  },
];

export function HowItWorksPage() {
  return (
    <div className="relative max-w-4xl mx-auto px-6 py-12">
      {/* Decorations */}
      <div className="pointer-events-none fixed bottom-0 right-0 anim-float" style={{ width: "200px", opacity: 0.5, zIndex: 0 }}>
        <FlowerDecoration />
      </div>

      <h1
        className="mb-2"
        style={{
          fontFamily: "var(--font-serif)",
          fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
          color: "var(--color-veil-ink)",
          lineHeight: 1.2,
        }}
      >
        How Veil protects your privacy
      </h1>
      <p className="text-base mb-12" style={{ color: "var(--color-veil-muted)" }}>
        Every secret you share is encrypted before it leaves your browser.
      </p>

      {/* 4-column steps */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-5 mb-10 relative z-10">
        {STEPS.map(({ icon, title, body }) => (
          <div
            key={title}
            className="veil-card p-5 flex flex-col gap-3 transition-transform duration-200 hover:-translate-y-0.5"
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-ember)" }}
            >
              {icon}
            </div>
            <p className="font-semibold text-sm" style={{ color: "var(--color-veil-ink)" }}>{title}</p>
            <p className="text-sm leading-relaxed" style={{ color: "var(--color-veil-muted)" }}>{body}</p>
          </div>
        ))}
      </div>

      {/* Zero knowledge highlight card */}
      <div
        className="veil-card p-8 relative overflow-hidden"
        style={{ backgroundColor: "var(--color-veil-subtle)" }}
      >
        {/* Bee */}
        <div className="absolute top-5 right-6">
          <BeeDecoration size={40} />
        </div>

        <h2
          className="mb-2"
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "1.6rem",
            color: "var(--color-veil-ink)",
          }}
        >
          Zero knowledge by design
        </h2>
        <p className="text-base leading-relaxed max-w-lg" style={{ color: "var(--color-veil-muted)" }}>
          We cannot read, store, or recover your secrets.
          That's the promise of Veil.
        </p>
      </div>
    </div>
  );
}
