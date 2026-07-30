import { ApolloServer } from "@apollo/server";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import { ApolloServerPluginLandingPageDisabled } from "@apollo/server/plugin/disabled";
import { ApolloServerPluginLandingPageLocalDefault } from "@apollo/server/plugin/landingPage/default";
import http from "http";

import { resolvers } from "./resolvers.js";

type CreateApolloServerOptions = {
  httpServer: http.Server;
  isDevMode: boolean;
  serverCleanup: {
    dispose(): void | Promise<void>;
  };
  typeDefs: string;
};

export function createApolloServer({
  httpServer,
  isDevMode,
  serverCleanup,
  typeDefs,
}: CreateApolloServerOptions): ApolloServer {
  return new ApolloServer({
    typeDefs,
    resolvers,
    introspection: isDevMode,
    plugins: [
      ApolloServerPluginDrainHttpServer({ httpServer }),
      {
        async serverWillStart() {
          return {
            async drainServer() {
              await serverCleanup.dispose();
            },
          };
        },
      },
      isDevMode
        ? ApolloServerPluginLandingPageLocalDefault()
        : ApolloServerPluginLandingPageDisabled(),
    ],
  });
}
