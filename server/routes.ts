import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertCompressionJobSchema, insertUserSettingSchema } from "@shared/schema";
import { setupAuth, isAuthenticated } from "./replitAuth";

export async function registerRoutes(app: Express): Promise<Server> {
  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Compression jobs routes
  app.post("/api/compression-jobs", async (req, res) => {
    try {
      const validatedJob = insertCompressionJobSchema.parse(req.body);
      const job = await storage.createCompressionJob(validatedJob);
      res.json(job);
    } catch (error) {
      console.error("Error creating compression job:", error);
      res.status(400).json({ error: "Invalid job data" });
    }
  });

  app.put("/api/compression-jobs/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      const updates = req.body;
      const job = await storage.updateCompressionJob(id, updates);
      if (!job) {
        return res.status(404).json({ error: "Job not found" });
      }
      res.json(job);
    } catch (error) {
      console.error("Error updating compression job:", error);
      res.status(400).json({ error: "Invalid update data" });
    }
  });

  app.get("/api/compression-jobs/session/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const jobs = await storage.getCompressionJobsBySession(sessionId);
      res.json(jobs);
    } catch (error) {
      console.error("Error fetching compression jobs:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.get("/api/compression-stats/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const stats = await storage.getCompressionStats(sessionId);
      res.json(stats);
    } catch (error) {
      console.error("Error fetching compression stats:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // User settings routes
  app.get("/api/settings/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const settings = await storage.getUserSettings(sessionId);
      if (!settings) {
        return res.status(404).json({ error: "Settings not found" });
      }
      res.json(settings);
    } catch (error) {
      console.error("Error fetching user settings:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  app.post("/api/settings", async (req, res) => {
    try {
      const validatedSettings = insertUserSettingSchema.parse(req.body);
      const settings = await storage.saveUserSettings(validatedSettings);
      res.json(settings);
    } catch (error) {
      console.error("Error saving user settings:", error);
      res.status(400).json({ error: "Invalid settings data" });
    }
  });

  app.put("/api/settings/:sessionId", async (req, res) => {
    try {
      const sessionId = req.params.sessionId;
      const updates = req.body;
      const settings = await storage.updateUserSettings(sessionId, updates);
      if (!settings) {
        return res.status(404).json({ error: "Settings not found" });
      }
      res.json(settings);
    } catch (error) {
      console.error("Error updating user settings:", error);
      res.status(400).json({ error: "Invalid update data" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
