import Fastify from "fastify";
import cors from "@fastify/cors";
import { registerAdminRoutes } from "./routes/admin.js";
import { registerPublicRoutes } from "./routes/public.js";

export function createServer() {
  const app = Fastify({
    logger: true
  });

  app.register(cors, {
    origin: true
  });

  app.get("/health", async () => ({
    success: true,
    data: {
      service: "menus-api",
      status: "ok"
    }
  }));

  app.register(registerPublicRoutes);
  app.register(registerAdminRoutes);

  return app;
}
