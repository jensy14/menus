import { createServer } from "./app.js";

const port = Number(process.env.API_PORT ?? 4000);

const server = createServer();

const start = async () => {
  await server.listen({ port, host: "0.0.0.0" });
};

start().catch((error) => {
  server.log.error(error);
  process.exit(1);
});
