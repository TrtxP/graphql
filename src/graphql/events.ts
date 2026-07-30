import { PubSub } from "graphql-subscriptions";

export const pubSub = new PubSub();

export const USER_EVENTS = {
  created: "USER_CREATED",
  updated: "USER_UPDATED",
  deleted: "USER_DELETED",
} as const;

