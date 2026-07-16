import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import Fastify from "fastify";
import cors from "@fastify/cors";
import fastifyMultipart from "@fastify/multipart";
import fastifyStatic from "@fastify/static";
import fs from "node:fs";
import { registerAdminRoutes } from "./routes/admin.js";
import { registerPublicRoutes } from "./routes/public.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.resolve(__dirname, "../uploads");

// Ensure the uploads directory exists so fastify-static doesn't crash on startup
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const _require = createRequire(import.meta.url);

export function createServer() {
  const app = Fastify({
    logger: true,
    bodyLimit: 50 * 1024 * 1024
  });

  app.register(cors, {
    origin: true
  });

  // Archivos estáticos: /uploads/items/:filename
  app.register(fastifyStatic, {
    root: uploadsDir,
    prefix: "/uploads/",
    decorateReply: false
  });

  // Soporte para subida de archivos (multipart/form-data)
  app.register(fastifyMultipart, {
    limits: {
      fileSize: 50 * 1024 * 1024 // 50 MB máximo por archivo
    }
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
