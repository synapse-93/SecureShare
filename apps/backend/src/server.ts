import cors from "@fastify/cors";
import Fastify from "fastify";
import { env } from "./config/env.js";
import { capsuleRoutes } from "./routes/capsule.routes.js";
import { errorHandler } from "./plugins/errorHandler.js";
import { rateLimiter } from "./plugins/rateLimiter.js";

const app = Fastify({ logger: false });

// Allow the Vite dev server (and any configured frontend origin) to call the
// API without CORS errors. The allowed origin is narrowed by CORS_ORIGIN.
// In production, set CORS_ORIGIN to the exact frontend URL.
const allowedOrigin = process.env.CORS_ORIGIN ?? "http://localhost:5173";
await app.register(cors, {
  origin: allowedOrigin,
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"],
  credentials: false,
});

await rateLimiter(app);
await errorHandler(app);

await capsuleRoutes(app);

await app.listen({ host: "0.0.0.0", port: env.port });
