import Fastify from "fastify";
import { env } from "./config/env.js";

const app = Fastify();

await app.listen({ host: "0.0.0.0", port: env.port });
