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
    },
  },
  User: {
    bio: (parent: Users) => bios.find((b) => b.userId === parent.id),
    profile: (parent: Users) => profiles.find((p) => p.userId === parent.id),
  },
  Bio: {
    user: (parent: Bios) => users.find((u) => u.id === parent.userId),
  },
  Profile: {
    user: (parent: Profiles) => users.find((u) => u.id === parent.userId),
  },
  Mutation: {
    createUser: (_: any, { username }: { username: string }): Users => {
      const pattern: RegExp = /^[a-zA-Z][a-zA-Z0-9_]{3,20}$/;
      if (!username || !pattern.test(username)) {
        throw new Error(
          "Invalid username. Use 3-20 characters, letters, numbers or underscores only.",
        );
      }

      const newId: string = String(users.length + 1);
      const bioId: string = `b${newId}`;
      const profileId: string = `p${newId}`;

      const newUser: Users = {
        id: newId,
        username,
        bio: bioId,
        profile: profileId,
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
      const pattern: RegExp = /^[a-zA-Z][a-zA-Z0-9_]{3,20}$/;
      if (data.username && !pattern.test(data.username)) {
        throw new Error(
          "Invalid username. Use 3-20 characters, letters, numbers or underscores only.",
        );
      }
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

      const bioIndex: number = bios.findIndex((bio) => bio.userId === id);
      bios.splice(bioIndex, 1);

      const profileIndex: number = profiles.findIndex(
        (profile) => profile.userId === id,
      );
      profiles.splice(profileIndex, 1);

      pubSub.publish("USER_DELETED", { userDeleted: deletedUser });

      return deletedUser;
    },

    updateBio: (_: any, args: { id: string; bio: string }): Bios | null => {
      const pattern: RegExp = /^[a-zA-Z]+/;
      if (args.bio && !pattern.test(args.bio)) {
        throw new Error("Invalid Bio.");
      }
      const index: number = bios.findIndex((bio) => bio.id === args.id);
      if (index === -1) return null;
      bios[index].bio = args.bio;

      const user: Users | undefined = users.find(
        (user) => user.id === bios[index].userId,
      );
      if (user) {
        pubSub.publish("USER_UPDATED", { userUpdated: user });
      }
      return bios[index];
    },

    updateProfile: (
      _: any,
      args: { id: string; avatarUrl: string },
    ): Profiles | null => {
      const pattern: RegExp = /^[a-zA-z]+:\/\/.*$/;
      if (args.avatarUrl && !pattern.test(args.avatarUrl)) {
        throw new Error("Invalid URL.");
      }
      const index: number = profiles.findIndex(
        (profile) => profile.id === args.id,
      );
      if (index === -1) return null;
      profiles[index].avatarUrl = args.avatarUrl;

      const user: Users | undefined = users.find(
        (user) => user.id === profiles[index].userId,
      );
      if (user) {
        pubSub.publish("USER_UPDATED", { userUpdated: user });
      }
      return profiles[index];
    },
  },
  Subscription: {
    userCreated: {
      subscribe: () => pubSub.asyncIterableIterator(["USER_CREATED"]),
    },
    userUpdated: {
      subscribe: () => pubSub.asyncIterableIterator(["USER_UPDATED"]),
    },
    userDeleted: {
      subscribe: () => pubSub.asyncIterableIterator(["USER_DELETED"]),
    },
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

app.use(cors());
app.use(express.json());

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

app.get("/api/bios/:id", (req, res) => {
  const { id }: { id: string } = req.params;
  const bio: Bios | undefined = bios.find((b) => b.id === id);
  if (!bio) return res.status(404).json({ error: "Bio not found" });
  res.json(bio);
});

app.get("/api/profiles/:id", (req, res) => {
  const { id }: { id: string } = req.params;
  const profile: Profiles | undefined = profiles.find((p) => p.id === id);
  if (!profile) return res.status(404).json({ error: "Profile not found" });
  res.json(profile);
});

app.post("/api/users", (req, res) => {
  const { username }: { username: string } = req.body;

  const pattern: RegExp = /^[a-zA-Z][a-zA-Z0-9_]{3,20}$/;
  if (!username || !pattern.test(username)) {
    return res.status(400).json({
      error:
        "Invalid username. Use 3-20 characters, letters, numbers or underscores only.",
    });
  }

  const newId: string = String(users.length + 1);
  const bioId: string = `b${newId}`;
  const profileId: string = `p${newId}`;

  const newUser = {
    id: (users.length + 1).toString(),
    username: username,
    bio: bioId,
    profile: profileId,
  };
  if (users.find((user) => user.username === username))
    throw new Error("Username already exists");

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
  res.json(newUser);
});

app.patch("/api/users/:id", (req, res) => {
  const { id } = req.params;

  const pattern: RegExp = /^[a-zA-Z][a-zA-Z0-9_]{3,20}$/;
  if (req.body.username && !pattern.test(req.body.username)) {
    return res
      .status(400)
      .json({
        error:
          "Invalid username. Use 3-20 characters, letters, numbers or underscores only.",
      });
  }

  const userIndex = users.findIndex((user) => user.id === id);

  if (userIndex > -1) {
    users[userIndex] = { ...users[userIndex], ...req.body };
    pubSub.publish("USER_UPDATED", { userUpdated: users[userIndex] });
    res.json(users[userIndex]);
  } else {
    res.status(404).json({ error: "User not found" });
  }
});

app.patch("/api/bios/:id", (req, res) => {
  const { bio: newText }: { bio: string } = req.body;
  const { id }: { id: string } = req.params;

  const pattern: RegExp = /^[a-zA-Z]+/;
  if (newText && !pattern.test(newText)) {
    return res.status(400).json({ error: "Invalid Bio." });
  }

  const bio: Bios | undefined = bios.find((b) => b.id === id);
  if (!bio) return res.status(404).json({ error: "Bio not found" });

  bio.bio = newText;

  const user: Users | undefined = users.find((u) => u.id === bio.userId);
  if (user) pubSub.publish("USER_UPDATED", { userUpdated: user });

  res.json(bio);
});

app.patch("/api/profiles/:id", (req, res) => {
  const { avatarUrl: newProfile }: { avatarUrl: string } = req.body;
  const { id }: { id: string } = req.params;

  const pattern: RegExp = /^[a-zA-z]+:\/\/.*$/;
  if (newProfile && !pattern.test(newProfile)) {
    return res.status(400).json({ error: "Invalid URL." });
  }

  const profile: Profiles | undefined = profiles.find((p) => p.id === id);
  if (!profile) return res.status(404).json({ error: "Profile not found" });

  profile.avatarUrl = newProfile;

  const user: Users | undefined = users.find((u) => u.id === profile.userId);
  if (user) pubSub.publish("USER_UPDATED", { userUpdated: user });

  res.json(profile);
});

app.delete("/api/users/:id", (req, res) => {
  const { id }: { id: string } = req.params;

  const userIndex: number = users.findIndex((user) => user.id === id);
  if (userIndex === -1)
    return res.status(404).json({ error: "User not found" });

  const deletedUser: Users = users[userIndex];
  users.splice(userIndex, 1);

  const bioIndex: number = bios.findIndex((bio) => bio.userId === id);
  bios.splice(bioIndex, 1);

  const profileIndex: number = profiles.findIndex(
    (profile) => profile.userId === id,
  );
  profiles.splice(profileIndex, 1);

  pubSub.publish("USER_DELETED", { userDeleted: deletedUser });

  res.json({ message: "User deleted successfully" });
});

app.use(
  "/graphql",
  cors<cors.CorsRequest>(),
  express.json(),
  expressMiddleware(server),
);

await new Promise<void>((resolve) => {
  httpServer.listen({ port: 4000 }, resolve);
});

console.log("🚀 Server ready at: http://localhost:4000/graphql");
console.log("🚀 REST API ready at: http://localhost:4000/api/hello");
console.log(`🛠️ Developer mode (-d): ${isDevMode ? "enabled" : "disabled"}`);
