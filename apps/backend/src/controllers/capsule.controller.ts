import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { validateCapsuleCreationRequest, capsuleResponseSchema } from "@secureshare/shared";
import type { CapsuleService } from "../services/capsule.service.js";
import { CapsuleNotFoundError, CapsuleNotConsumableError, DatabaseError } from "../errors.js";

export function registerCapsuleControllers(app: FastifyInstance, service: CapsuleService) {
  app.post("/capsules", async (request: FastifyRequest, reply: FastifyReply) => {
    const parsed = validateCapsuleCreationRequest((request as any).body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Invalid request", details: parsed.error.issues });
    }

    const body = parsed.data;

    try {
      const stored = await service.createCapsule({
        ciphertext: body.encryptedPayload.ciphertext,
        nonce: body.encryptedPayload.nonce,
        algorithm: body.encryptedPayload.algorithm,
        recipe: body.recipe,
        ttlSeconds: body.ttlSeconds,
        maxViews: body.maxViews,
        requiresPassword: body.requiresPassword,
        burnAfterRead: body.burnAfterRead,
      });

      const response = {
        metadata: {
          id: stored.id,
          recipe: stored.recipe,
          createdAt: stored.createdAt.toISOString(),
          expiresAt: stored.expiresAt.toISOString(),
          maxViews: stored.maxViews,
          currentViews: stored.currentViews,
          requiresPassword: stored.requiresPassword,
          burnAfterRead: stored.burnAfterRead,
        },
        encryptedPayload: {
          ciphertext: stored.ciphertext,
          nonce: stored.nonce,
          algorithm: stored.algorithm,
        },
      };

      // Validate response shape before sending
      const valid = capsuleResponseSchema.safeParse(response);
      if (!valid.success) {
        // Should never happen if repository respects invariants
        return reply.status(500).send({ error: "Internal validation error" });
      }

      return reply.status(201).send(response);
    } catch (err) {
      if (err instanceof DatabaseError) {
        return reply.status(500).send({ error: "Database error" });
      }
      return reply.status(500).send({ error: "Unexpected error" });
    }
  });

  app.post("/capsules/:id/consume", async (request: FastifyRequest, reply: FastifyReply) => {
    const id = (request.params as any).id;
    if (typeof id !== "string") return reply.status(400).send({ error: "Invalid capsule id" });
    const tid = id.trim();
    // Reject empty, excessively long, or suspicious IDs to avoid resource abuse.
    if (tid.length === 0 || tid.length > 128 || !/^[A-Za-z0-9_-]+$/.test(tid)) {
      return reply.status(400).send({ error: "Invalid capsule id" });
    }

    try {
      const consumed = await service.consumeCapsule(tid);

      const response = {
        metadata: {
          id: consumed.id,
          recipe: consumed.recipe,
          createdAt: consumed.createdAt.toISOString(),
          expiresAt: consumed.expiresAt.toISOString(),
          maxViews: consumed.maxViews,
          currentViews: consumed.currentViews,
          requiresPassword: consumed.requiresPassword,
          burnAfterRead: consumed.burnAfterRead,
        },
        encryptedPayload: {
          ciphertext: consumed.ciphertext,
          nonce: consumed.nonce,
          algorithm: consumed.algorithm,
        },
      };

      const valid = capsuleResponseSchema.safeParse(response);
      if (!valid.success) return reply.status(500).send({ error: "Internal validation error" });

      return reply.send(response);
    } catch (err) {
      if (err instanceof CapsuleNotFoundError) return reply.status(404).send({ error: "Not found" });
      if (err instanceof CapsuleNotConsumableError) {
        if (err.reason === "VIEW_LIMIT_REACHED") return reply.status(429).send({ error: err.message });
        return reply.status(410).send({ error: err.message });
      }
      if (err instanceof DatabaseError) return reply.status(500).send({ error: "Database error" });
      return reply.status(500).send({ error: "Unexpected error" });
    }
  });
}
