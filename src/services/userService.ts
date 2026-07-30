import { bios, profiles, users, Bios, Profiles, Users } from "../users.js";
import { pubSub, USER_EVENTS } from "../graphql/events.js";

const USERNAME_PATTERN = /^[a-zA-Z][a-zA-Z0-9_]{3,20}$/;
const BIO_PATTERN = /^[a-zA-Z]+/;
const URL_PATTERN = /^[a-zA-z]+:\/\/.*$/;

function validateUsername(username: string): void {
  if (!username || !USERNAME_PATTERN.test(username)) {
    throw new Error(
      "Invalid username. Use 3-20 characters, letters, numbers or underscores only.",
    );
  }
}

function validateBio(bio: string): void {
  if (bio && !BIO_PATTERN.test(bio)) {
    throw new Error("Invalid Bio.");
  }
}

function validateAvatarUrl(avatarUrl: string): void {
  if (avatarUrl && !URL_PATTERN.test(avatarUrl)) {
    throw new Error("Invalid URL.");
  }
}

function publishUserUpdated(userId: string): void {
  const user = findUserById(userId);
  if (user) {
    pubSub.publish(USER_EVENTS.updated, { userUpdated: user });
  }
}

export function findUserById(id: string): Users | undefined {
  return users.find((user) => user.id === id);
}

export function findBioById(id: string): Bios | undefined {
  return bios.find((bio) => bio.id === id);
}

export function findProfileById(id: string): Profiles | undefined {
  return profiles.find((profile) => profile.id === id);
}

export function createUser(username: string): Users {
  validateUsername(username);

  if (users.find((user) => user.username === username)) {
    throw new Error("Username already exists");
  }

  const newId = String(users.length + 1);
  const bioId = `b${newId}`;
  const profileId = `p${newId}`;

  const newUser: Users = {
    id: newId,
    username,
    bio: bioId,
    profile: profileId,
  };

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

  pubSub.publish(USER_EVENTS.created, { userCreated: newUser });

  return newUser;
}

export function updateUser(id: string, username?: string): Users {
  if (username) {
    validateUsername(username);
  }

  const userIndex = users.findIndex((user) => user.id === id);
  if (userIndex === -1) {
    throw new Error("User not found");
  }

  users[userIndex] = {
    ...users[userIndex],
    ...(username ? { username } : {}),
  };
  pubSub.publish(USER_EVENTS.updated, { userUpdated: users[userIndex] });

  return users[userIndex];
}

export function deleteUser(id: string): Users {
  const userIndex = users.findIndex((user) => user.id === id);
  if (userIndex === -1) {
    throw new Error("User not found");
  }

  const deletedUser = users[userIndex];
  users.splice(userIndex, 1);

  const bioIndex = bios.findIndex((bio) => bio.userId === id);
  if (bioIndex > -1) {
    bios.splice(bioIndex, 1);
  }

  const profileIndex = profiles.findIndex((profile) => profile.userId === id);
  if (profileIndex > -1) {
    profiles.splice(profileIndex, 1);
  }

  pubSub.publish(USER_EVENTS.deleted, { userDeleted: deletedUser });

  return deletedUser;
}

export function updateBio(id: string, bioText: string): Bios | null {
  validateBio(bioText);

  const bio = findBioById(id);
  if (!bio) {
    return null;
  }

  bio.bio = bioText;
  publishUserUpdated(bio.userId);

  return bio;
}

export function updateProfile(
  id: string,
  avatarUrl: string,
): Profiles | null {
  validateAvatarUrl(avatarUrl);

  const profile = findProfileById(id);
  if (!profile) {
    return null;
  }

  profile.avatarUrl = avatarUrl;
  publishUserUpdated(profile.userId);

  return profile;
}

