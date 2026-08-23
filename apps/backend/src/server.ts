import Fastify from "fastify";
import { env } from "./config/env.js";
import { capsuleRoutes } from "./routes/capsule.routes.js";
import { errorHandler } from "./plugins/errorHandler.js";
import { rateLimiter } from "./plugins/rateLimiter.js";

const app = Fastify({ logger: false });

await rateLimiter(app);
await errorHandler(app);

await capsuleRoutes(app);

await app.listen({ host: "0.0.0.0", port: env.port });
