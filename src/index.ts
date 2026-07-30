import { expressMiddleware } from "@as-integrations/express5";
import cors from "cors";
import express from "express";
import http from "http";
import { useServer } from "graphql-ws/use/ws";
import { WebSocketServer } from "ws";

import { createApiRouter } from "./routes/apiRoutes.js";
import { createApolloServer } from "./graphql/createApolloServer.js";
import { createSchema } from "./graphql/createSchema.js";
import { loadTypeDefs } from "./graphql/loadTypeDefs.js";

const isDevMode = process.argv.includes("-d");
const app = express();
// Создаём HTTP-сервер через Node.js, чтобы Express и WebSocket использовали один и тот же порт 4000.
const httpServer = http.createServer(app);
const typeDefs = loadTypeDefs();
const schema = createSchema(typeDefs);

const wsServer = new WebSocketServer({
  server: httpServer,
  path: "/graphql",
});
const serverCleanup = useServer({ schema }, wsServer);

const server = createApolloServer({
  httpServer,
  isDevMode,
  serverCleanup,
  schema,
});

await server.start();

app.use(cors());
app.use(express.json());
app.use("/api", createApiRouter());
app.use(
  "/graphql",
  cors<cors.CorsRequest>(),
  express.json(),
  expressMiddleware(server),
);

await new Promise<void>((resolve) => {
  httpServer.listen({ port: 4000 }, resolve);
});

console.log("Server ready at: http://localhost:4000/graphql");
console.log("REST API ready at: http://localhost:4000/api/hello");
console.log(`Developer mode (-d): ${isDevMode ? "enabled" : "disabled"}`);

