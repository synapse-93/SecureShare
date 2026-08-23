/**
 * Thrown when a requested capsule does not exist in the database.
 * The capsule may never have existed, may have already been deleted, or
 * may have been burned after read.
 */
export class CapsuleNotFoundError extends Error {
  readonly capsuleId: string;

  constructor(capsuleId: string) {
    super(`Capsule not found: ${capsuleId}`);
    this.name = "CapsuleNotFoundError";
    this.capsuleId = capsuleId;
  }
}

/**
 * Thrown when a capsule exists but its current lifecycle state prevents
 * consumption. The `reason` field maps directly to the blocking status so
 * the controller layer can return the correct HTTP status code without
 * touching Prisma internals.
 *
 * BURNED is included defensively; in practice a burned capsule is hard-deleted,
 * so callers usually receive CapsuleNotFoundError for that case.
 */
export class CapsuleNotConsumableError extends Error {
  readonly capsuleId: string;
  readonly reason: "EXPIRED" | "BURNED" | "VIEW_LIMIT_REACHED";

  constructor(
    capsuleId: string,
    reason: "EXPIRED" | "BURNED" | "VIEW_LIMIT_REACHED",
  ) {
    super(`Capsule ${capsuleId} cannot be consumed: ${reason}`);
    this.name = "CapsuleNotConsumableError";
    this.capsuleId = capsuleId;
    this.reason = reason;
  }
}

/**
 * Thrown when a Prisma/database operation fails unexpectedly.
 * The underlying Prisma error is available via the standard `cause` property.
 */
export class DatabaseError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "DatabaseError";
  }
}
