import Fastify from "fastify";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { registerAdminRoutes } from "./routes/admin.js";
import { registerAuthRoutes } from "./routes/auth.js";
import { registerPublicRoutes } from "./routes/public.js";

const uploadsRoot = fileURLToPath(new URL("../uploads", import.meta.url));

function mediaTypeFromPath(filePath: string) {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".jpg" || extension === ".jpeg") return "image/jpeg";
  if (extension === ".png") return "image/png";
  if (extension === ".webp") return "image/webp";
  if (extension === ".gif") return "image/gif";
  if (extension === ".mp4") return "video/mp4";
  if (extension === ".webm") return "video/webm";
  if (extension === ".mov") return "video/quicktime";
  return "application/octet-stream";
}

export function createServer() {
  const app = Fastify({
    logger: true,
    bodyLimit: 25 * 1024 * 1024
  });

  app.register(cors, {
    origin: true
  });

  app.register(multipart, {
    limits: {
      fileSize: 20 * 1024 * 1024,
      files: 10
    }
  });

  app.get("/health", async () => ({
    success: true,
    data: {
      service: "menus-api",
      status: "ok"
    }
  }));

  app.get("/uploads/*", async (request, reply) => {
    const filePath = (request.params as { "*": string | undefined })["*"];
    if (!filePath || filePath.includes("..")) {
      return reply.code(400).send({ success: false, error: "Invalid media path" });
    }

    const absolutePath = path.join(uploadsRoot, filePath);
    try {
      const file = await fs.readFile(absolutePath);
      return reply.type(mediaTypeFromPath(absolutePath)).send(file);
    } catch {
      return reply.code(404).send({ success: false, error: "Media not found" });
    }
  });

  app.register(registerPublicRoutes);
  app.register(registerAuthRoutes);
  app.register(registerAdminRoutes);

  return app;
}
