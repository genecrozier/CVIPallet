import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { insertDeviceConfigSchema, insertCanMessageSchema, insertScopeSnapshotSchema } from "@shared/schema";
import { z } from "zod";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {

  // --- Device Configs ---
  app.get("/api/configs", async (_req, res) => {
    const configs = await storage.getDeviceConfigs();
    res.json(configs);
  });

  app.get("/api/configs/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const config = await storage.getDeviceConfig(id);
    if (!config) return res.status(404).json({ message: "Config not found" });
    res.json(config);
  });

  app.post("/api/configs", async (req, res) => {
    const parsed = insertDeviceConfigSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid config", errors: parsed.error.errors });
    const config = await storage.createDeviceConfig(parsed.data);
    res.status(201).json(config);
  });

  app.patch("/api/configs/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const partial = insertDeviceConfigSchema.partial().safeParse(req.body);
    if (!partial.success) return res.status(400).json({ message: "Invalid update", errors: partial.error.errors });
    const updated = await storage.updateDeviceConfig(id, partial.data);
    if (!updated) return res.status(404).json({ message: "Config not found" });
    res.json(updated);
  });

  app.delete("/api/configs/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const deleted = await storage.deleteDeviceConfig(id);
    if (!deleted) return res.status(404).json({ message: "Config not found" });
    res.status(204).send();
  });

  // --- CAN Messages ---
  app.get("/api/configs/:id/messages", async (req, res) => {
    const configId = parseInt(req.params.id);
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 200;
    const messages = await storage.getCanMessages(configId, limit);
    res.json(messages);
  });

  app.post("/api/configs/:id/messages", async (req, res) => {
    const configId = parseInt(req.params.id);
    const messagesSchema = z.array(insertCanMessageSchema.omit({ configId: true }));
    const parsed = messagesSchema.safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid messages", errors: parsed.error.errors });
    const withConfigId = parsed.data.map(m => ({ ...m, configId }));
    const created = await storage.createCanMessages(withConfigId);
    res.status(201).json(created);
  });

  app.delete("/api/configs/:id/messages", async (req, res) => {
    const configId = parseInt(req.params.id);
    await storage.clearCanMessages(configId);
    res.status(204).send();
  });

  // --- Scope Snapshots ---
  app.get("/api/configs/:id/snapshots", async (req, res) => {
    const configId = parseInt(req.params.id);
    const snapshots = await storage.getScopeSnapshots(configId);
    res.json(snapshots);
  });

  app.post("/api/configs/:id/snapshots", async (req, res) => {
    const configId = parseInt(req.params.id);
    const parsed = insertScopeSnapshotSchema.omit({ configId: true }).safeParse(req.body);
    if (!parsed.success) return res.status(400).json({ message: "Invalid snapshot", errors: parsed.error.errors });
    const snapshot = await storage.createScopeSnapshot({ ...parsed.data, configId });
    res.status(201).json(snapshot);
  });

  app.delete("/api/snapshots/:id", async (req, res) => {
    const id = parseInt(req.params.id);
    const deleted = await storage.deleteScopeSnapshot(id);
    if (!deleted) return res.status(404).json({ message: "Snapshot not found" });
    res.status(204).send();
  });

  return httpServer;
}
