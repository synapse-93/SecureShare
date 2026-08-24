/**
 * SecureShare frontend API client.
 *
 * Zero-knowledge contract:
 *   - Only the encrypted payload (ciphertext + nonce + algorithm) and
 *     recipe metadata are ever sent to the server.
 *   - URL fragments, decryption keys (DEK/KEK), wrapped keys, PBKDF2 salts,
 *     KDF parameters, and plaintext MUST NOT be included in any request.
 *   - The server never receives the data needed to decrypt the ciphertext.
 */

import { capsuleResponseSchema } from "@secureshare/shared";
import type { CapsuleCreationRequest, CapsuleResponse } from "@secureshare/shared";

// ---------------------------------------------------------------------------
// Error types
// ---------------------------------------------------------------------------

/** Base class for all API errors. */
export class ApiError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = "ApiError";
  }
}

/**
 * Thrown when the server responds with a non-2xx status code.
 * `status` is the HTTP status; `responseBody` is the parsed response (if any).
 */
export class ApiHttpError extends ApiError {
  readonly status: number;
  readonly responseBody: unknown;

  constructor(status: number, responseBody: unknown) {
    super(`Server returned HTTP ${status}`);
    this.name = "ApiHttpError";
    this.status = status;
    this.responseBody = responseBody;
  }
}

/**
 * Thrown when the server's response body does not match the expected schema.
 * `issues` contains the Zod validation issues for debugging.
 */
export class ApiValidationError extends ApiError {
  readonly issues: unknown;

  constructor(message: string, issues: unknown) {
    super(message);
    this.name = "ApiValidationError";
    this.issues = issues;
  }
}

// ---------------------------------------------------------------------------
// Client options — enables fetch injection for tests
// ---------------------------------------------------------------------------

export type ClientOptions = {
  /**
   * Override the API origin (e.g. "https://api.example.com").
   * Defaults to "" (same-origin). Useful in tests to avoid real network calls.
   */
  baseUrl?: string;
  /**
   * Custom fetch implementation.
   * Defaults to globalThis.fetch. Inject a mock in unit tests.
   */
  fetch?: typeof globalThis.fetch;
};

// ---------------------------------------------------------------------------
// Internal fetch helper
// ---------------------------------------------------------------------------

async function apiFetch(
  path: string,
  init: RequestInit,
  options: ClientOptions,
): Promise<unknown> {
  const fetchFn = options.fetch ?? globalThis.fetch;
  const base = options.baseUrl ?? "";

  let response: Response;
  try {
    response = await fetchFn(`${base}${path}`, init);
  } catch (err) {
    throw new ApiError("Network request failed.", { cause: err });
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    body = null;
  }

  if (!response.ok) {
    throw new ApiHttpError(response.status, body);
  }

  return body;
}

// ---------------------------------------------------------------------------
// Public API functions
// ---------------------------------------------------------------------------

/**
 * POST /capsules
 *
 * Creates a new encrypted capsule on the server.
 *
 * @param params - The encrypted payload and recipe settings.
 *   `params.encryptedPayload` must contain only `ciphertext`, `nonce`,
 *   and `algorithm`. Fragment/key material must be kept client-side.
 * @param options - Optional client configuration.
 * @returns The server response including capsule metadata and the
 *   encrypted payload (for share-link construction).
 *
 * @throws ApiError on network failure
 * @throws ApiHttpError on non-2xx responses
 * @throws ApiValidationError if the response does not match the schema
 */
export async function createCapsule(
  params: CapsuleCreationRequest,
  options: ClientOptions = {},
): Promise<CapsuleResponse> {
  const rawBody = await apiFetch(
    "/capsules",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(params),
    },
    options,
  );

  const parsed = capsuleResponseSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new ApiValidationError(
      "Server returned an invalid create-capsule response.",
      parsed.error.issues,
    );
  }

  return parsed.data;
}

/**
 * POST /capsules/:id/consume
 *
 * Consumes one view of the capsule with the given ID.
 * The server atomically increments the view counter and returns
 * the encrypted payload so the browser can decrypt it locally.
 *
 * @param id - The capsule UUID obtained from the share link path.
 * @param options - Optional client configuration.
 * @returns The consumed capsule including its encrypted payload.
 *
 * @throws ApiError on network failure
 * @throws ApiHttpError(404) if the capsule was not found / already burned
 * @throws ApiHttpError(410) if the capsule is expired or burned
 * @throws ApiHttpError(429) if the view limit has been reached
 * @throws ApiValidationError if the response does not match the schema
 */
export async function consumeCapsule(
  id: string,
  options: ClientOptions = {},
): Promise<CapsuleResponse> {
  const rawBody = await apiFetch(
    `/capsules/${encodeURIComponent(id)}/consume`,
    { method: "POST" },
    options,
  );

  const parsed = capsuleResponseSchema.safeParse(rawBody);
  if (!parsed.success) {
    throw new ApiValidationError(
      "Server returned an invalid consume-capsule response.",
      parsed.error.issues,
    );
  }

  return parsed.data;
}
