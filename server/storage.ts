import {
  type DeviceConfig, type InsertDeviceConfig,
  type CanMessage, type InsertCanMessage,
  type ScopeSnapshot, type InsertScopeSnapshot,
  deviceConfigs, canMessages, scopeSnapshots
} from "@shared/schema";
import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import pg from "pg";

export interface IStorage {
  getDeviceConfigs(): Promise<DeviceConfig[]>;
  getDeviceConfig(id: number): Promise<DeviceConfig | undefined>;
  createDeviceConfig(config: InsertDeviceConfig): Promise<DeviceConfig>;
  updateDeviceConfig(id: number, config: Partial<InsertDeviceConfig>): Promise<DeviceConfig | undefined>;
  deleteDeviceConfig(id: number): Promise<boolean>;

  getCanMessages(configId: number, limit?: number): Promise<CanMessage[]>;
  createCanMessages(messages: InsertCanMessage[]): Promise<CanMessage[]>;
  clearCanMessages(configId: number): Promise<void>;

  getScopeSnapshots(configId: number): Promise<ScopeSnapshot[]>;
  createScopeSnapshot(snapshot: InsertScopeSnapshot): Promise<ScopeSnapshot>;
  deleteScopeSnapshot(id: number): Promise<boolean>;
}

const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL,
});

const db = drizzle(pool);

export class DatabaseStorage implements IStorage {
  async getDeviceConfigs(): Promise<DeviceConfig[]> {
    return db.select().from(deviceConfigs);
  }

  async getDeviceConfig(id: number): Promise<DeviceConfig | undefined> {
    const [config] = await db.select().from(deviceConfigs).where(eq(deviceConfigs.id, id));
    return config;
  }

  async createDeviceConfig(config: InsertDeviceConfig): Promise<DeviceConfig> {
    const [created] = await db.insert(deviceConfigs).values(config).returning();
    return created;
  }

  async updateDeviceConfig(id: number, config: Partial<InsertDeviceConfig>): Promise<DeviceConfig | undefined> {
    const [updated] = await db.update(deviceConfigs).set(config).where(eq(deviceConfigs.id, id)).returning();
    return updated;
  }

  async deleteDeviceConfig(id: number): Promise<boolean> {
    const result = await db.delete(deviceConfigs).where(eq(deviceConfigs.id, id)).returning();
    return result.length > 0;
  }

  async getCanMessages(configId: number, limit = 200): Promise<CanMessage[]> {
    return db.select().from(canMessages)
      .where(eq(canMessages.configId, configId))
      .orderBy(desc(canMessages.timestamp))
      .limit(limit);
  }

  async createCanMessages(messages: InsertCanMessage[]): Promise<CanMessage[]> {
    if (messages.length === 0) return [];
    return db.insert(canMessages).values(messages).returning();
  }

  async clearCanMessages(configId: number): Promise<void> {
    await db.delete(canMessages).where(eq(canMessages.configId, configId));
  }

  async getScopeSnapshots(configId: number): Promise<ScopeSnapshot[]> {
    return db.select().from(scopeSnapshots)
      .where(eq(scopeSnapshots.configId, configId))
      .orderBy(desc(scopeSnapshots.createdAt));
  }

  async createScopeSnapshot(snapshot: InsertScopeSnapshot): Promise<ScopeSnapshot> {
    const [created] = await db.insert(scopeSnapshots).values(snapshot).returning();
    return created;
  }

  async deleteScopeSnapshot(id: number): Promise<boolean> {
    const result = await db.delete(scopeSnapshots).where(eq(scopeSnapshots.id, id)).returning();
    return result.length > 0;
  }
}

export const storage = new DatabaseStorage();
