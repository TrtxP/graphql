import { ApolloServer } from "@apollo/server";
import { expressMiddleware } from "@as-integrations/express5";
import { ApolloServerPluginLandingPageLocalDefault } from "@apollo/server/plugin/landingPage/default";
import { ApolloServerPluginLandingPageDisabled } from "@apollo/server/plugin/disabled";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import { makeExecutableSchema } from "@graphql-tools/schema";
import { useServer } from "graphql-ws/use/ws";
import { WebSocketServer } from "ws";
import { PubSub } from "graphql-subscriptions";
import fs from "fs";
import path from "path";
import process from "process";
import express from "express";
import http from "http";
import cors from "cors";
import { users, bios, profiles, Users, Bios, Profiles } from "./users.js";

const rootDir: string = process.cwd();

const isDevMode: boolean = process.argv.includes("-d");
const pubSub: PubSub = new PubSub();
const app: express.Application = express();
const httpServer: http.Server = http.createServer(app);

const typeDefs: string = fs.readFileSync(
  path.join(rootDir, "src", "schema.graphql"),
  { encoding: "utf-8" },
);

const resolvers = {
  Query: {
    user(_: any, { id }: { id: string }): Users | undefined {
      return users.find((user) => user.id === id);
    },
    bio(_: any, { id }: { id: string }): Bios | undefined {
      return bios.find((bio) => bio.id === id);
    },
    profile(_: any, { id }: { id: string }): Profiles | undefined {
      return profiles.find((profile) => profile.id === id);
    },
    me: (): Users | null => {
      return users.length > 1 ? users[0] : null;
    },
    myBio: (): Bios | null => {
      return bios.length > 1 ? bios[0] : null;
    },
    myProfile: (): Profiles | null => {
      return profiles.length > 1 ? profiles[0] : null;
    },
    recommendations: (): Users[] => {
      return users.length > 1 ? users.slice(1, 50) : [];
    },
    connections: (): Users[] => {
      return users.length > 1 ? users.slice(0, 100) : [];
    }
  },
  User: {
    bioId: (parent: Users) => bios.find((b) => b.id === parent.bioId),
    profileId: (parent: Users) =>
      profiles.find((p) => p.id === parent.profileId),
  },
  Bio: {
    user: (parent: Bios) => users.find((u) => u.id === parent.userId),
  },
  Profile: {
    user: (parent: Profiles) => users.find((u) => u.id === parent.userId),
  },
  Mutation: {
    createUser: (_: any, { username }: { username: string }): Users => {
      const newId = String(users.length + 1);
      const bioId = `b${newId}`;
      const profileId = `p${newId}`;

      const newUser: Users = {
        id: newId,
        username,
        bioId: bioId,
        profileId: profileId,
      };
      if (users.find((user) => user.username === username)) {
        throw new Error("Username already exists");
      }
      users.push(newUser);
      bios.push({
        id: bioId,
        bio: `New bio for ${username}`,
        userId: newId,
      });
      profiles.push({
        id: profileId,
        avatarUrl: "https://default.com/avatar.png",
        userId: newId,
      });

      pubSub.publish("USER_CREATED", { userCreated: newUser });

      return newUser;
    },

    updateUser: (_: any, args: { id: string; username?: string }): Users => {
      const { id, ...data } = args;
      const userIndex: number = users.findIndex((user) => user.id === id);
      if (userIndex > -1) {
        users[userIndex] = { ...users[userIndex], ...data };
        pubSub.publish("USER_UPDATED", { userUpdated: users[userIndex] });
        return users[userIndex];
      } else {
        throw new Error("User not found");
      }
    },

    deleteUser: (_: any, { id }: { id: string }): Users => {
      const userIndex: number = users.findIndex((user) => user.id === id);
      if (userIndex === -1) throw new Error("User for deletion not found");

      const deletedUser: Users = users[userIndex];
      users.splice(userIndex, 1);

      pubSub.publish("USER_DELETED", { userDeleted: deletedUser });

      return deletedUser;
    },
  },
  Subscription: {
    userCreated: {
      subscribe: () => pubSub.asyncIterableIterator(["USER_CREATED"])
    },
    userUpdated: {
      subscribe: () => pubSub.asyncIterableIterator(["USER_UPDATED"])
    },
    userDeleted: {
      subscribe: () => pubSub.asyncIterableIterator(["USER_DELETED"])
    }
  },
};

const schema: any = makeExecutableSchema({
  typeDefs,
  resolvers,
});

const wsServer: WebSocketServer = new WebSocketServer({
  server: httpServer,
  path: "/graphql",
});

const serverCleanup = useServer({ schema }, wsServer);

const server: ApolloServer = new ApolloServer({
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

await server.start();

app.use(
  "/graphql",
  cors<cors.CorsRequest>(),
  express.json(),
  expressMiddleware(server),
);

app.get("/api/hello", (req, res) => {
  res.json({ message: "This is a message from REST API!" });
});

app.get("/api/users", (req, res) => res.json(users));

app.get("/api/users/:id", (req, res) => {
  const { id } = req.params;
  const user = users.find((user) => user.id === id);

  if (user) {
    res.json(user);
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

app.post("/api/users", (req, res) => {
  const newUser = {
    id: (users.length + 1).toString(),
    username: req.body.username,
    bioId: null,
    profileId: null,
  };

  users.push(newUser);
  res.json(newUser);
});

app.patch("/api/users/:id", (req, res) => {
  const { id } = req.params;

  const userIndex = users.findIndex((user) => user.id === id);

  if (userIndex > -1) {
    users[userIndex] = { ...users[userIndex], ...req.body };
    res.json(users[userIndex]);
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

app.delete("/api/users/:id", (req, res) => {
  const { id } = req.params;

  const userIndex = users.findIndex((user) => user.id === id);
  if (userIndex > -1) {
    users.splice(userIndex, 1);
  }

  res.json({ message: "User deleted successfully" });
});

await new Promise<void>((resolve) => {
  httpServer.listen({ port: 4000 }, resolve);
});

console.log("🚀 Server ready at: http://localhost:4000/graphql");
console.log("🚀 REST API ready at: http://localhost:4000/api/hello");
console.log(`🛠️ Developer mode (-d): ${isDevMode ? "enabled" : "disabled"}`);
