import { FlowerDecoration } from "./FlowerDecoration.js";
import { BeeDecoration } from "./BeeDecoration.js";

const FEATURES = [
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
      </svg>
    ),
    title: "Private by design",
    body: "End-to-end encrypted with zero knowledge.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9S9.515 3 12 3m0 0a8.997 8.997 0 017.843 4.582M12 3a8.997 8.997 0 00-7.843 4.582m15.686 0A11.953 11.953 0 0112 10.5c-2.998 0-5.74-1.1-7.843-2.918m15.686 0A8.959 8.959 0 0121 12c0 .778-.099 1.533-.284 2.253m0 0A17.919 17.919 0 0112 16.5c-3.162 0-6.133-.815-8.716-2.247m0 0A9.015 9.015 0 013 12c0-1.605.42-3.113 1.157-4.418" />
      </svg>
    ),
    title: "Open & transparent",
    body: "Built with open standards and audited crypto.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
      </svg>
    ),
    title: "No tracking",
    body: "We collect nothing. You share everything.",
  },
  {
    icon: (
      <svg viewBox="0 0 24 24" fill="none" className="w-6 h-6" stroke="currentColor" strokeWidth="1.5">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
      </svg>
    ),
    title: "Made with care",
    body: "Thoughtful design for a calmer digital world.",
  },
];

export function AboutPage() {
  return (
    <div className="relative max-w-3xl mx-auto px-6 py-12">
      {/* Decorations */}
      <div className="pointer-events-none fixed bottom-0 right-0 anim-float" style={{ width: "220px", opacity: 0.5, zIndex: 0 }}>
        <FlowerDecoration />
      </div>
      <div className="absolute top-10 right-0 pointer-events-none">
        <BeeDecoration size={44} />
      </div>

      <div className="relative z-10">
        <h1
          className="mb-3"
          style={{
            fontFamily: "var(--font-serif)",
            fontSize: "clamp(1.8rem, 4vw, 2.8rem)",
            color: "var(--color-veil-ink)",
          }}
        >
          About Veil
        </h1>
        <p className="text-base leading-relaxed mb-12 max-w-xl" style={{ color: "var(--color-veil-muted)" }}>
          Veil is built for people who value privacy, control, and simplicity.
          Share secrets that expire, leave no trace, and decrypt only for the intended recipient.
        </p>

        {/* Feature cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {FEATURES.map(({ icon, title, body }) => (
            <div
              key={title}
              className="veil-card p-5 flex gap-4 items-start transition-transform duration-200 hover:-translate-y-0.5"
            >
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-ember)" }}
              >
                {icon}
              </div>
              <div>
                <p className="font-semibold text-sm mb-1" style={{ color: "var(--color-veil-ink)" }}>{title}</p>
                <p className="text-sm leading-relaxed" style={{ color: "var(--color-veil-muted)" }}>{body}</p>
              </div>
            </div>
          ))}
        </div>

        {/* CTA */}
        <div className="mt-12 text-center">
          <a
            href="/create"
            className="btn-primary inline-flex focus-veil"
            style={{ paddingLeft: "2rem", paddingRight: "2rem", paddingTop: "0.8rem", paddingBottom: "0.8rem" }}
          >
            Get started — it's free
            <svg viewBox="0 0 14 14" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="2">
              <path strokeLinecap="round" strokeLinejoin="round" d="M2 7h10M7.5 3l4 4-4 4" />
            </svg>
          </a>
        </div>
      </div>
    </div>
  );
}
