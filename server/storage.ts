import { 
  type CompressionJob, 
  type InsertCompressionJob,
  type UserSetting,
  type InsertUserSetting,
  type CompressionOptions,
  type User,
  type UpsertUser,
  compressionJobs,
  userSettings,
  users
} from "@shared/schema";
import { db } from "./db";
import { eq } from "drizzle-orm";

export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  upsertUser(user: UpsertUser): Promise<User>;
  
  // Compression jobs
  createCompressionJob(job: InsertCompressionJob): Promise<CompressionJob>;
  updateCompressionJob(id: number, updates: Partial<InsertCompressionJob>): Promise<CompressionJob | undefined>;
  getCompressionJob(id: number): Promise<CompressionJob | undefined>;
  getCompressionJobsBySession(sessionId: string): Promise<CompressionJob[]>;
  getCompressionStats(sessionId: string): Promise<{ totalFiles: number; spaceSaved: number; averageReduction: number }>;
  
  // User settings
  getUserSettings(sessionId: string): Promise<UserSetting | undefined>;
  saveUserSettings(settings: InsertUserSetting): Promise<UserSetting>;
  updateUserSettings(sessionId: string, updates: Partial<InsertUserSetting>): Promise<UserSetting | undefined>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(userData)
      .onConflictDoUpdate({
        target: users.id,
        set: {
          ...userData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return user;
  }

  async createCompressionJob(job: InsertCompressionJob): Promise<CompressionJob> {
    const [compressionJob] = await db.insert(compressionJobs).values(job).returning();
    return compressionJob;
  }

  async updateCompressionJob(id: number, updates: Partial<InsertCompressionJob>): Promise<CompressionJob | undefined> {
    const [job] = await db
      .update(compressionJobs)
      .set(updates)
      .where(eq(compressionJobs.id, id))
      .returning();
    return job;
  }

  async getCompressionJob(id: number): Promise<CompressionJob | undefined> {
    const [job] = await db.select().from(compressionJobs).where(eq(compressionJobs.id, id));
    return job;
  }

  async getCompressionJobsBySession(sessionId: string): Promise<CompressionJob[]> {
    return await db.select().from(compressionJobs).where(eq(compressionJobs.sessionId, sessionId));
  }

  async getCompressionStats(sessionId: string): Promise<{ totalFiles: number; spaceSaved: number; averageReduction: number }> {
    const jobs = await this.getCompressionJobsBySession(sessionId);
    const completedJobs = jobs.filter(job => job.status === 'completed' && job.compressedSize && job.originalSize);
    
    const totalFiles = completedJobs.length;
    const spaceSaved = completedJobs.reduce((total, job) => total + (job.originalSize - (job.compressedSize || 0)), 0);
    const averageReduction = totalFiles > 0 ? spaceSaved / totalFiles : 0;
    
    return { totalFiles, spaceSaved, averageReduction };
  }

  async getUserSettings(sessionId: string): Promise<UserSetting | undefined> {
    const [settings] = await db.select().from(userSettings).where(eq(userSettings.sessionId, sessionId));
    return settings;
  }

  async saveUserSettings(settings: InsertUserSetting): Promise<UserSetting> {
    const [userSetting] = await db.insert(userSettings).values(settings).returning();
    return userSetting;
  }

  async updateUserSettings(sessionId: string, updates: Partial<InsertUserSetting>): Promise<UserSetting | undefined> {
    const [settings] = await db
      .update(userSettings)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(userSettings.sessionId, sessionId))
      .returning();
    return settings;
  }
}

export const storage = new DatabaseStorage();
