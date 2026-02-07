import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, serial, timestamp, jsonb, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const deviceConfigs = pgTable("device_configs", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  nodeId: integer("node_id").notNull().default(1),
  baudRate: integer("baud_rate").notNull().default(1000),
  isActive: boolean("is_active").notNull().default(false),
});

export const insertDeviceConfigSchema = createInsertSchema(deviceConfigs).omit({ id: true });
export type InsertDeviceConfig = z.infer<typeof insertDeviceConfigSchema>;
export type DeviceConfig = typeof deviceConfigs.$inferSelect;

export const canMessages = pgTable("can_messages", {
  id: serial("id").primaryKey(),
  configId: integer("config_id").notNull(),
  timestamp: timestamp("timestamp").notNull().defaultNow(),
  cobId: text("cob_id").notNull(),
  dlc: integer("dlc").notNull(),
  data: text("data").array().notNull(),
  direction: text("direction").notNull(), // TX or RX
});

export const insertCanMessageSchema = createInsertSchema(canMessages).omit({ id: true, timestamp: true });
export type InsertCanMessage = z.infer<typeof insertCanMessageSchema>;
export type CanMessage = typeof canMessages.$inferSelect;

export const scopeSnapshots = pgTable("scope_snapshots", {
  id: serial("id").primaryKey(),
  configId: integer("config_id").notNull(),
  name: text("name").notNull(),
  data: jsonb("data").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertScopeSnapshotSchema = createInsertSchema(scopeSnapshots).omit({ id: true, createdAt: true });
export type InsertScopeSnapshot = z.infer<typeof insertScopeSnapshotSchema>;
export type ScopeSnapshot = typeof scopeSnapshots.$inferSelect;
