import express from "express";

import { users } from "../users.js";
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

export function createApiRouter(): express.Router {
  const router = express.Router();

  router.get("/hello", (_req, res) => {
    res.json({ message: "This is a message from REST API!" });
  });

  router.get("/users", (_req, res) => res.json(users));

  router.get("/users/:id", (req, res) => {
    const user = findUserById(req.params.id);

    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    res.json(user);
  });

  router.get("/bios/:id", (req, res) => {
    const bio = findBioById(req.params.id);

    if (!bio) {
      return res.status(404).json({ error: "Bio not found" });
    }

    res.json(bio);
  });

  router.get("/profiles/:id", (req, res) => {
    const profile = findProfileById(req.params.id);

    if (!profile) {
      return res.status(404).json({ error: "Profile not found" });
    }

    res.json(profile);
  });

  router.post("/users", (req, res) => {
    const { username }: { username: string } = req.body;

    try {
      const newUser = createUser(username);
      res.json(newUser);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  });

  router.patch("/users/:id", (req, res) => {
    const { username }: { username?: string } = req.body;

    try {
      const user = updateUser(req.params.id, username);
      res.json(user);
    } catch (error) {
      const status = (error as Error).message === "User not found" ? 404 : 400;
      res.status(status).json({ error: (error as Error).message });
    }
  });

  router.patch("/bios/:id", (req, res) => {
    const { bio }: { bio: string } = req.body;

    try {
      const updatedBio = updateBio(req.params.id, bio);
      if (!updatedBio) {
        return res.status(404).json({ error: "Bio not found" });
      }

      res.json(updatedBio);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  });

  router.patch("/profiles/:id", (req, res) => {
    const { avatarUrl }: { avatarUrl: string } = req.body;

    try {
      const updatedProfile = updateProfile(req.params.id, avatarUrl);
      if (!updatedProfile) {
        return res.status(404).json({ error: "Profile not found" });
      }

      res.json(updatedProfile);
    } catch (error) {
      res.status(400).json({ error: (error as Error).message });
    }
  });

  router.delete("/users/:id", (req, res) => {
    try {
      deleteUser(req.params.id);
      res.json({ message: "User deleted successfully" });
    } catch {
      res.status(404).json({ error: "User not found" });
    }
  });

  return router;
}
