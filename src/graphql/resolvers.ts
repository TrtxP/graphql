import { bios, profiles, users, Bios, Profiles, Users } from "../users.js";
import { pubSub, USER_EVENTS } from "./events.js";
import {
  createUser,
  deleteUser,
  findBioById,
  findProfileById,
  findUserById,
  updateBio,
  updateProfile,
  updateUser,
} from "../services/userService.js";

export const resolvers = {
  Query: {
    user(_: unknown, { id }: { id: string }): Users | undefined {
      return findUserById(id);
    },
    bio(_: unknown, { id }: { id: string }): Bios | undefined {
      return findBioById(id);
    },
    profile(_: unknown, { id }: { id: string }): Profiles | undefined {
      return findProfileById(id);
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
    bio: (parent: Users): Bios | undefined =>
      bios.find((bio) => bio.userId === parent.id),
    profile: (parent: Users): Profiles | undefined =>
      profiles.find((profile) => profile.userId === parent.id),
  },
  Bio: {
    user: (parent: Bios): Users | undefined => findUserById(parent.userId),
  },
  Profile: {
    user: (parent: Profiles): Users | undefined => findUserById(parent.userId),
  },
  Mutation: {
    createUser(_: unknown, { username }: { username: string }): Users {
      return createUser(username);
    },
    updateUser(
      _: unknown,
      { id, username }: { id: string; username?: string },
    ): Users {
      return updateUser(id, username);
    },
    deleteUser(_: unknown, { id }: { id: string }): Users {
      return deleteUser(id);
    },
    updateBio(
      _: unknown,
      { id, bio }: { id: string; bio: string },
    ): Bios | null {
      return updateBio(id, bio);
    },
    updateProfile(
      _: unknown,
      { id, avatarUrl }: { id: string; avatarUrl: string },
    ): Profiles | null {
      return updateProfile(id, avatarUrl);
    },
  },
  Subscription: {
    userCreated: {
      subscribe: () => pubSub.asyncIterableIterator([USER_EVENTS.created]),
    },
    userUpdated: {
      subscribe: () => pubSub.asyncIterableIterator([USER_EVENTS.updated]),
    },
    userDeleted: {
      subscribe: () => pubSub.asyncIterableIterator([USER_EVENTS.deleted]),
    },
  },
};

