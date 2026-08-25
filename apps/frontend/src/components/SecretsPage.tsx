import { useState } from "react";
import type { HistoryEntry } from "../hooks/useHistory.js";
import { FlowerDecoration } from "./FlowerDecoration.js";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function recipeLabel(r: string): string {
  return r === "QUICK" ? "Normal" : r === "SECURE" ? "Secure" : r === "NUCLEAR" ? "Nuclear" : r;
}

function isExpired(expiresAt: string) {
  return new Date(expiresAt).getTime() < Date.now();
}

function timeLeft(expiresAt: string): string {
  const ms = new Date(expiresAt).getTime() - Date.now();
  if (ms <= 0) return "Expired";
  const m = Math.floor(ms / 60000);
  const h = Math.floor(m / 60);
  const d = Math.floor(h / 24);
  if (d > 0) return `${d}d ${h % 24}h`;
  if (h > 0) return `${h}h ${m % 60}m`;
  return `${m}m`;
}

function formatRelative(iso: string): string {
  const d = new Date(iso);
  const diff = Date.now() - d.getTime();
  const h = Math.floor(diff / 3600000);
  const day = Math.floor(h / 24);
  if (day > 1) return `${day} days ago`;
  if (day === 1) return "Yesterday";
  if (h > 0) return `${h} hour${h > 1 ? "s" : ""} ago`;
  return "Just now";
}

function friendlyExpiry(entry: HistoryEntry): string {
  const expired = isExpired(entry.expiresAt);
  if (expired) return "Expired";
  const d = new Date(entry.expiresAt);
  const diffMs = d.getTime() - Date.now();
  const h = Math.floor(diffMs / 3600000);
  const days = Math.floor(h / 24);
  if (days >= 3) return `Expires in ${days} days`;
  if (days >= 1) return `Expires tomorrow`;
  return `Expires in ${h} hours`;
}

// ---------------------------------------------------------------------------
// ThreeDotMenu
// ---------------------------------------------------------------------------

function ThreeDotMenu({ onRemove }: { onRemove: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => { setOpen((v) => !v); }}
        className="w-7 h-7 flex items-center justify-center rounded-md focus-veil"
        style={{ color: "var(--color-veil-muted)" }}
        aria-label="Options"
        aria-expanded={open}
      >
        <svg viewBox="0 0 16 16" fill="currentColor" className="w-4 h-4">
          <circle cx="8" cy="3" r="1.2" />
          <circle cx="8" cy="8" r="1.2" />
          <circle cx="8" cy="13" r="1.2" />
        </svg>
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => { setOpen(false); }} aria-hidden="true" />
          <div
            className="absolute right-0 top-8 z-20 rounded-xl overflow-hidden"
            style={{
              backgroundColor: "var(--color-veil-surface)",
              border: "1px solid var(--color-veil-border)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.12)",
              minWidth: "148px",
            }}
          >
            <button
              type="button"
              onClick={() => { setOpen(false); onRemove(); }}
              className="w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 transition-colors hover:bg-red-50"
              style={{ color: "var(--color-veil-danger)" }}
            >
              <svg viewBox="0 0 16 16" fill="none" className="w-4 h-4" stroke="currentColor" strokeWidth="1.5">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 4h10M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1m2 0l-.5 9.5a1.5 1.5 0 01-1.5 1.5h-5A1.5 1.5 0 014.5 13.5L4 4" />
              </svg>
              Remove from history
            </button>
          </div>
        </>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// SecretsPage
// ---------------------------------------------------------------------------

type Props = {
  entries: HistoryEntry[];
  onClear: () => void;
  onRemove?: (id: string) => void;
};

export function SecretsPage({ entries, onClear, onRemove }: Props) {
  const [confirmClear, setConfirmClear] = useState(false);

  return (
    <div className="relative max-w-3xl mx-auto px-6 py-10">
      {/* Flower decoration */}
      <div
        className="pointer-events-none fixed bottom-0 right-0 anim-float"
        style={{ width: "220px", opacity: 0.5, zIndex: 0 }}
      >
        <FlowerDecoration />
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-2 relative z-10">
        <div>
          <h1
            style={{
              fontFamily: "var(--font-serif)",
              fontSize: "2.25rem",
              color: "var(--color-veil-ink)",
              lineHeight: 1.15,
            }}
          >
            Your secrets
          </h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--color-veil-muted)" }}>
            Metadata only • never stored
          </p>
        </div>

        <div className="flex flex-col items-end gap-1">
          <p className="text-xs" style={{ color: "var(--color-veil-muted)" }}>
            Only visible to you on this device.
          </p>
          {entries.length > 0 && (
            <button
              type="button"
              onClick={() => {
                if (!confirmClear) { setConfirmClear(true); return; }
                onClear();
                setConfirmClear(false);
              }}
              className="text-xs font-medium underline underline-offset-2 focus-veil rounded"
              style={{ color: confirmClear ? "var(--color-veil-danger)" : "var(--color-veil-muted)" }}
            >
              {confirmClear ? "Confirm clear all" : "Clear all"}
            </button>
          )}
        </div>
      </div>

      {/* Empty state */}
      {entries.length === 0 && (
        <div
          className="veil-card flex flex-col items-center gap-4 py-20 text-center mt-8 anim-fade-in relative z-10"
        >
          <div style={{ width: "72px", opacity: 0.12, color: "var(--color-veil-ink)" }}>
            <FlowerDecoration />
          </div>
          <p
            style={{ fontFamily: "var(--font-serif)", fontSize: "1.4rem", color: "var(--color-veil-ink)" }}
          >
            No secrets yet
          </p>
          <p className="text-sm max-w-xs" style={{ color: "var(--color-veil-muted)" }}>
            Capsules you create appear here. Metadata only — your secrets are never stored.
          </p>
          <a href="/create" className="btn-primary mt-2 text-sm px-6 focus-veil">
            Create your first secret
          </a>
        </div>
      )}

      {/* List */}
      {entries.length > 0 && (
        <div className="relative z-10">
          <div
            className="veil-card overflow-hidden mt-6"
            style={{ padding: 0 }}
          >
            {entries.map((entry, i) => {
              const expired  = isExpired(entry.expiresAt);
              const left     = timeLeft(entry.expiresAt);
              const label    = recipeLabel(entry.recipe);
              const friendly = friendlyExpiry(entry);

              return (
                <div
                  key={entry.id}
                  className="flex items-center gap-4 px-5 py-4 transition-colors"
                  style={{
                    borderTop: i > 0 ? `1px solid var(--color-veil-border)` : "none",
                    backgroundColor: "transparent",
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.backgroundColor = "var(--color-veil-subtle)"; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.backgroundColor = "transparent"; }}
                >
                  {/* Status circle */}
                  <div
                    className="w-5 h-5 rounded-full border-2 flex-shrink-0"
                    style={{
                      borderColor: expired ? "var(--color-veil-border)" : "var(--color-veil-ember)",
                      backgroundColor: expired ? "var(--color-veil-subtle)" : "transparent",
                    }}
                    aria-label={expired ? "Expired" : "Active"}
                  />

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <p
                        className="text-sm font-semibold truncate"
                        style={{ color: "var(--color-veil-ink)" }}
                      >
                        {label} capsule
                      </p>
                      {entry.requiresPassword && (
                        <span
                          className="text-[10px] px-1.5 py-0.5 rounded font-medium"
                          style={{ backgroundColor: "var(--color-veil-subtle)", color: "var(--color-veil-muted)" }}
                        >
                          🔑
                        </span>
                      )}
                      {entry.burnAfterRead && (
                        <span
                          className="text-[10px] px-1.5 py-0.5 rounded font-medium"
                          style={{ backgroundColor: "var(--color-veil-danger-dim)", color: "var(--color-veil-danger)" }}
                        >
                          🔥
                        </span>
                      )}
                    </div>
                    <p className="text-xs" style={{ color: "var(--color-veil-muted)" }}>
                      {friendly} • up to {entry.maxViews} {entry.maxViews === 1 ? "view" : "views"}
                    </p>
                    <p className="text-[10px] font-mono mt-0.5" style={{ color: "var(--color-veil-border)" }}>
                      Created {formatRelative(entry.createdAt)}
                    </p>
                  </div>

                  {/* Time left */}
                  <div className="text-right flex-shrink-0">
                    <p
                      className="text-sm font-semibold"
                      style={{ color: expired ? "var(--color-veil-muted)" : "var(--color-veil-ember)" }}
                    >
                      {expired ? "" : "Expires in"}
                    </p>
                    <p
                      className="text-sm font-semibold"
                      style={{ color: expired ? "var(--color-veil-muted)" : "var(--color-veil-ember)" }}
                    >
                      {left}
                    </p>
                  </div>

                  {/* Menu */}
                  {onRemove && (
                    <ThreeDotMenu onRemove={() => { onRemove(entry.id); }} />
                  )}
                  {!onRemove && <ThreeDotMenu onRemove={() => { /* no-op */ }} />}
                </div>
              );
            })}
          </div>

          {/* Footer note */}
          <div
            className="flex items-start gap-2.5 mt-4 px-2 text-xs"
            style={{ color: "var(--color-veil-muted)" }}
          >
            <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5 shrink-0 mt-0.5" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
            </svg>
            We never store your secrets, passwords, or keys.
            Your history stays private on your device.
          </div>
        </div>
      )}
    </div>
  );
}
