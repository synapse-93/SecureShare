import { type PrismaClient, Prisma } from "@prisma/client";
import type { Capsule as PrismaRecord } from "@prisma/client";
import type { SecurityRecipe } from "@secureshare/shared";

import { CapsuleNotFoundError, CapsuleNotConsumableError, DatabaseError } from "../errors.js";

// ---------------------------------------------------------------------------
// Domain types — server-side only, not exposed to the client
// ---------------------------------------------------------------------------

/**
 * Lifecycle status of a capsule.
 * Mirrors the Prisma CapsuleStatus enum.
 * NOT_FOUND is a response-layer concept and is never persisted.
 */
export type CapsuleStatus = "ACTIVE" | "VIEW_LIMIT_REACHED" | "EXPIRED" | "BURNED";

/**
 * Server-side domain representation of a persisted capsule.
 * Date fields are JavaScript Date objects; the service/controller layer
 * converts them to ISO strings when building HTTP responses.
 *
 * Security invariant: this type MUST NOT include plaintext, passwords,
 * DEKs, KEKs, wrapped keys, URL fragments, or any client decryption material.
 */
export type StoredCapsule = {
  id: string;
  ciphertext: string;
  nonce: string;
  algorithm: "AES-GCM-256";
  recipe: SecurityRecipe;
  createdAt: Date;
  expiresAt: Date;
  maxViews: number;
  currentViews: number;
  requiresPassword: boolean;
  burnAfterRead: boolean;
  status: CapsuleStatus;
};

/**
 * Input required to create a new capsule.
 *
 * Fields intentionally absent (set by Prisma defaults):
 *   id          — auto-generated UUID
 *   createdAt   — @default(now())
 *   currentViews — @default(0)
 *   status      — @default(ACTIVE)
 *
 * Security invariant: this type MUST NOT include plaintext, password,
 * DEK, KEK, wrapped key, URL fragment, or any other client secret material.
 */
export type CreateCapsuleData = {
  ciphertext: string;
  nonce: string;
  algorithm: "AES-GCM-256";
  recipe: SecurityRecipe;
  /** Pre-calculated expiry timestamp (createdAt + ttlSeconds). */
  expiresAt: Date;
  maxViews: number;
  requiresPassword: boolean;
  burnAfterRead: boolean;
};

// ---------------------------------------------------------------------------
// Repository interface
// ---------------------------------------------------------------------------

export interface CapsuleRepository {
  /**
   * Persist a new encrypted capsule.
   * Returns the created domain record including the auto-generated id.
   */
  create(data: CreateCapsuleData): Promise<StoredCapsule>;

  /**
   * Fetch a capsule by its ID.
   * Returns null if no record exists (the caller decides how to handle
   * expired or burned capsules based on the returned status field).
   */
  findById(id: string): Promise<StoredCapsule | null>;

  /**
   * Hard-delete a capsule record by ID.
   * Throws CapsuleNotFoundError if the record does not exist (Prisma P2025).
   * Throws DatabaseError for all other Prisma/connection failures.
   */
  delete(id: string): Promise<void>;

  /**
   * Mark every ACTIVE capsule whose expiresAt timestamp has elapsed as EXPIRED.
   *
   * Uses a single atomic UPDATE so that the predicate check and the status
   * transition are performed in one statement — no SELECT-then-UPDATE race.
   * clock_timestamp() (not NOW()) is used for consistency with consumeView:
   * it reflects wall-clock time at the moment of statement execution rather
   * than being pinned to the start of the surrounding transaction.
   *
   * Safe to call repeatedly: BURNED, EXPIRED, and VIEW_LIMIT_REACHED rows are
   * excluded by the WHERE clause and are never modified.
   *
   * Returns the number of capsules transitioned to EXPIRED in this call
   * (0 when there is nothing to expire).
   *
   * Throws DatabaseError on unexpected Prisma/PostgreSQL failure.
   */
  expireStale(): Promise<number>;

  /**
   * Atomically consume one view from an ACTIVE, non-expired capsule.
   *
   * Uses a single SQL UPDATE ... WHERE ... RETURNING * so that the condition
   * check and the row modification happen in one atomic statement, preventing
   * TOCTOU races where two concurrent requests both pass the guard and both
   * claim the same remaining view.
   *
   * The UPDATE runs inside a Prisma $transaction so that burnAfterRead
   * deletion is committed or rolled back together with the view increment.
   *
   * Returns the post-consumption domain snapshot.
   *
   * Throws:
   *   CapsuleNotFoundError        — capsule does not exist
   *   CapsuleNotConsumableError   — capsule is EXPIRED, BURNED, or VIEW_LIMIT_REACHED
   *   DatabaseError               — unexpected Prisma/PostgreSQL failure
   */
  consumeView(id: string): Promise<StoredCapsule>;
}

// ---------------------------------------------------------------------------
// Mapping — Prisma record → domain object
// ---------------------------------------------------------------------------

/**
 * Map a raw Prisma Capsule record to the backend domain type.
 *
 * The Prisma-generated SecurityRecipe and CapsuleStatus enum types are
 * structurally identical string unions to their shared/domain counterparts
 * (e.g., "QUICK" | "SECURE" | "NUCLEAR"), so no casts are required.
 */
function toDomain(record: PrismaRecord): StoredCapsule {
  if (record.algorithm !== "AES-GCM-256") {
    throw new DatabaseError(
      `Invalid persisted capsule algorithm: ${String(record.algorithm)}`,
    );
  }

  return {
    id: record.id,
    ciphertext: record.ciphertext,
    nonce: record.nonce,
    algorithm: record.algorithm,
    recipe: record.recipe,
    createdAt: record.createdAt,
    expiresAt: record.expiresAt,
    maxViews: record.maxViews,
    currentViews: record.currentViews,
    requiresPassword: record.requiresPassword,
    burnAfterRead: record.burnAfterRead,
    status: record.status,
  };
}

// ---------------------------------------------------------------------------
// Prisma-backed implementation
// ---------------------------------------------------------------------------

/**
 * Capsule repository backed by Prisma Client / PostgreSQL.
 *
 * Accepts a PrismaClient instance via constructor injection so that
 * tests can supply a mock without module-level patching.
 *
 * Application wiring (server.ts or DI bootstrap):
 *   import { prisma } from "../db/prisma.js";
 *   const capsuleRepository = new PrismaCapsuleRepository(prisma);
 */
export class PrismaCapsuleRepository implements CapsuleRepository {
  constructor(private readonly db: PrismaClient) {}

  async create(data: CreateCapsuleData): Promise<StoredCapsule> {
    try {
      const record = await this.db.capsule.create({
        data: {
          ciphertext: data.ciphertext,
          nonce: data.nonce,
          algorithm: data.algorithm,
          recipe: data.recipe,
          expiresAt: data.expiresAt,
          maxViews: data.maxViews,
          requiresPassword: data.requiresPassword,
          burnAfterRead: data.burnAfterRead,
        },
      });
      return toDomain(record);
    } catch (err) {
      throw new DatabaseError("Failed to create capsule.", { cause: err });
    }
  }

  async findById(id: string): Promise<StoredCapsule | null> {
    try {
      const record = await this.db.capsule.findUnique({ where: { id } });
      return record ? toDomain(record) : null;
    } catch (err) {
      throw new DatabaseError("Failed to find capsule.", { cause: err });
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await this.db.capsule.delete({ where: { id } });
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === "P2025"
      ) {
        throw new CapsuleNotFoundError(id);
      }
      throw new DatabaseError("Failed to delete capsule.", { cause: err });
    }
  }

  async expireStale(): Promise<number> {
    try {
      // Single atomic UPDATE.
      //
      // Only rows that are currently ACTIVE and whose TTL has elapsed are
      // touched; BURNED, EXPIRED, and VIEW_LIMIT_REACHED rows are skipped by
      // the WHERE clause, making this operation safe to run repeatedly.
      //
      // clock_timestamp() is used instead of NOW() so the comparison reflects
      // real wall-clock time at statement execution, consistent with the
      // expiry predicate in consumeView.
      //
      // $executeRaw returns the PostgreSQL rows-affected count, which is the
      // number of capsules newly transitioned to EXPIRED.
      const affected = await this.db.$executeRaw`
        UPDATE "Capsule"
        SET    "status"    = 'EXPIRED'::"CapsuleStatus"
        WHERE  "status"    = 'ACTIVE'::"CapsuleStatus"
          AND  "expiresAt" <= clock_timestamp()
      `;
      return affected;
    } catch (err) {
      throw new DatabaseError("Failed to expire stale capsules.", { cause: err });
    }
  }

  async consumeView(id: string): Promise<StoredCapsule> {
    try {
      return await this.db.$transaction(async (tx) => {
        // -----------------------------------------------------------------------
        // Atomic conditional UPDATE
        //
        // A single SQL statement both tests all preconditions and applies the
        // increment + status transition.  PostgreSQL locks the row during UPDATE
        // evaluation, serialising concurrent consumptions at the database level.
        //
        // The RETURNING clause gives us the post-update row without a second
        // round-trip, so we can return an accurate domain snapshot immediately.
        //
        // The CASE expression sets status to VIEW_LIMIT_REACHED when the newly
        // incremented currentViews equals maxViews, in the same statement.
        // -----------------------------------------------------------------------
        const updated = await tx.$queryRaw<PrismaRecord[]>`
          UPDATE "Capsule"
          SET
            "currentViews" = "currentViews" + 1,
            "status" = CASE
              WHEN ("currentViews" + 1) >= "maxViews"
                THEN 'VIEW_LIMIT_REACHED'::"CapsuleStatus"
              ELSE 'ACTIVE'::"CapsuleStatus"
            END
          WHERE "id"       = ${id}
            AND "status"   = 'ACTIVE'::"CapsuleStatus"
            AND "currentViews" < "maxViews"
            AND "expiresAt" > clock_timestamp()
          RETURNING *
        `;

        if (updated.length === 0) {
          // The UPDATE matched no row — diagnose why so we can throw the right error.
          // This secondary read runs inside the same transaction, seeing consistent data.
          const existing = await tx.capsule.findUnique({ where: { id } });

          if (!existing) {
            throw new CapsuleNotFoundError(id);
          }

          if (existing.status !== "ACTIVE") {
            // Already VIEW_LIMIT_REACHED, EXPIRED, or BURNED
            throw new CapsuleNotConsumableError(
              id,
              existing.status as "EXPIRED" | "BURNED" | "VIEW_LIMIT_REACHED",
            );
          }

          // status is still ACTIVE but the TTL may have lapsed (cleanup sweep has not run yet).
          // Use the database clock for this diagnostic check to be consistent with
          // the atomic UPDATE TTL predicate (which uses clock_timestamp()).
          // Let any DB errors bubble so the outer handler can wrap them as
          // DatabaseError — do NOT silently fall back to the application clock.
          const nowRows = await tx.$queryRaw<{ now: Date }[]>`SELECT clock_timestamp() AS now`;
          if (!Array.isArray(nowRows) || nowRows.length === 0) {
            // Missing or malformed result — treat as a DB failure.
            throw new Error("Failed to read database clock");
          }

          const firstRow = nowRows[0] as unknown as Record<string, unknown>;
          const maybeNow =
            (firstRow as { now?: unknown }).now ?? Object.values(firstRow)[0];
          const dbNow = new Date(String(maybeNow));

          if (existing.expiresAt <= dbNow) {
            throw new CapsuleNotConsumableError(id, "EXPIRED");
          }

          // ACTIVE + not expired + currentViews >= maxViews:
          // a concurrent consumer won the race and exhausted the capsule.
          throw new CapsuleNotConsumableError(id, "VIEW_LIMIT_REACHED");
        }

        // toDomain validates the algorithm field at the Prisma→domain boundary.
        const consumed = toDomain(updated[0]!);

        if (consumed.burnAfterRead) {
          // Hard-delete within the same transaction: the ciphertext is no longer
          // needed and must not be served again.  If the delete fails the whole
          // transaction rolls back and the view increment is also undone.
          await tx.capsule.delete({ where: { id } });
          return { ...consumed, status: "BURNED" as const };
        }

        return consumed;
      });
    } catch (err) {
      // Let domain errors pass through — only wrap unexpected DB errors.
      if (
        err instanceof CapsuleNotFoundError ||
        err instanceof CapsuleNotConsumableError
      ) {
        throw err;
      }
      throw new DatabaseError("Failed to consume capsule view.", { cause: err });
    }
  }
}
