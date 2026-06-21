import { createServer } from "./app.js";

const port = Number(process.env.API_PORT ?? 4000);

const server = createServer();

server.listen({ port, host: "0.0.0.0" }).catch((error) => {
  server.log.error(error);
  process.exit(1);
});

