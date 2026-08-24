import { useState } from "react";
import type { HistoryEntry } from "../hooks/useHistory.js";
import { VeilMotif } from "./VeilMotif.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function recipeLabel(recipe: string): string {
  if (recipe === "QUICK")   return "Normal";
  if (recipe === "SECURE")  return "Secure";
  if (recipe === "NUCLEAR") return "Nuclear";
  return recipe;
}

function isExpired(expiresAt: string): boolean {
  return new Date(expiresAt).getTime() < Date.now();
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}

function timeUntil(iso: string): string {
  const ms = new Date(iso).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const minutes = Math.floor(ms / 60000);
  const hours   = Math.floor(minutes / 60);
  const days    = Math.floor(hours / 24);
  if (days > 0)    return `${days}d remaining`;
  if (hours > 0)   return `${hours}h remaining`;
  return `${minutes}m remaining`;
}

// ---------------------------------------------------------------------------
// HistoryPage
// ---------------------------------------------------------------------------

type Props = {
  entries: HistoryEntry[];
  onClear: () => void;
};

export function HistoryPage({ entries, onClear }: Props) {
  const [confirming, setConfirming] = useState(false);

  function handleClear() {
    if (!confirming) { setConfirming(true); return; }
    onClear();
    setConfirming(false);
  }

  return (
    <div className="relative max-w-3xl mx-auto px-6 py-10">
      <div
        className="pointer-events-none absolute right-[-10px] top-4 w-[140px] opacity-[0.055]"
        style={{ color: "var(--color-veil-ink)" }}
      >
        <VeilMotif />
      </div>

      <div className="mb-8 flex items-start justify-between gap-4">
        <div>
          <h2
            className="font-serif text-3xl sm:text-4xl mb-1"
            style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}
          >
            Recent sealed capsules
          </h2>
          <p className="text-sm" style={{ color: "var(--color-veil-muted)" }}>
            Metadata only · secrets never stored · local browser history
          </p>
        </div>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={handleClear}
            className="shrink-0 text-sm font-medium focus-veil rounded underline underline-offset-4 transition-colors"
            style={{ color: confirming ? "var(--color-veil-danger)" : "var(--color-veil-muted)" }}
            aria-label={confirming ? "Confirm clear all history" : "Clear all history"}
          >
            {confirming ? "Confirm clear" : "Clear all"}
          </button>
        )}
      </div>

      {/* Empty state */}
      {entries.length === 0 && (
        <div
          className="veil-card flex flex-col items-center gap-4 py-16 text-center anim-fade-in"
        >
          <div
            className="w-20 h-20 opacity-10"
            style={{ color: "var(--color-veil-ink)" }}
          >
            <VeilMotif />
          </div>
          <p
            className="font-serif text-xl"
            style={{ fontFamily: "var(--font-serif)", color: "var(--color-veil-ink)" }}
          >
            No Veils yet
          </p>
          <p className="text-sm max-w-xs" style={{ color: "var(--color-veil-muted)" }}>
            Capsules you create will appear here. Metadata only — your secrets are never stored.
          </p>
          <a
            href="/create"
            className="btn-primary mt-2 text-sm px-6 py-2.5 focus-veil"
          >
            Create your first Veil
          </a>
        </div>
      )}

      {/* Entry list */}
      {entries.length > 0 && (
        <ul className="space-y-3" role="list">
          {entries.map((entry) => {
            const expired = isExpired(entry.expiresAt);
            const label   = recipeLabel(entry.recipe);

            const recipePalette =
              entry.recipe === "NUCLEAR" ? { bg: "var(--color-veil-danger-dim)", text: "var(--color-veil-danger)" } :
              entry.recipe === "SECURE"  ? { bg: "#F5F3FF", text: "#7C3AED" } :
              { bg: "var(--color-veil-ember-dim)", text: "var(--color-veil-ember)" };

            return (
              <li
                key={entry.id}
                className="veil-card p-5 transition-transform duration-200 hover:-translate-y-0.5"
              >
                <div className="flex items-start justify-between gap-3 mb-3">
                  {/* Recipe badge */}
                  <span
                    className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0"
                    style={{ backgroundColor: recipePalette.bg, color: recipePalette.text }}
                  >
                    {label}
                  </span>
                  {/* Status */}
                  <span
                    className="text-xs font-medium"
                    style={{ color: expired ? "var(--color-veil-danger)" : "var(--color-veil-success)" }}
                  >
                    {expired ? "Expired" : timeUntil(entry.expiresAt)}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-y-1 text-xs" style={{ color: "var(--color-veil-muted)" }}>
                  <span>Created</span>
                  <span style={{ color: "var(--color-veil-ink)" }}>{formatDate(entry.createdAt)}</span>
                  <span>Expires</span>
                  <span style={{ color: expired ? "var(--color-veil-danger)" : "var(--color-veil-ink)" }}>
                    {formatDate(entry.expiresAt)}
                  </span>
                  <span>Max views</span>
                  <span style={{ color: "var(--color-veil-ink)" }}>{entry.maxViews}</span>
                  <span>ID</span>
                  <span
                    className="font-mono truncate"
                    style={{ color: "var(--color-veil-ink)", fontSize: "0.7rem" }}
                  >
                    {entry.id}
                  </span>
                </div>

                {/* Indicators */}
                {(entry.requiresPassword || entry.burnAfterRead) && (
                  <div className="flex gap-2 mt-3 flex-wrap">
                    {entry.requiresPassword && (
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                        style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-muted)" }}
                      >
                        🔑 Password protected
                      </span>
                    )}
                    {entry.burnAfterRead && (
                      <span
                        className="text-[10px] px-2 py-0.5 rounded-full font-medium"
                        style={{ backgroundColor: "var(--color-veil-danger-dim)", color: "var(--color-veil-danger)" }}
                      >
                        🔥 Burns on read
                      </span>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {/* Privacy note */}
      <div
        className="mt-8 rounded-xl border px-4 py-3 text-xs"
        style={{ borderColor: "var(--color-veil-border)", color: "var(--color-veil-muted)" }}
      >
        <strong style={{ color: "var(--color-veil-ink)" }}>Privacy note:</strong> This history contains metadata only.
        Your secrets, passwords, and decryption keys are never stored here or anywhere on our servers.
      </div>
    </div>
  );
}
