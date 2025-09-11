import { 
  type CompressionJob, 
  type InsertCompressionJob,
  type UserSetting,
  type InsertUserSetting,
  type CompressionOptions
} from "@shared/schema";

export interface IStorage {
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

export class MemStorage implements IStorage {
  private compressionJobs: Map<number, CompressionJob>;
  private userSettings: Map<string, UserSetting>;
  private nextJobId: number;

  constructor() {
    this.compressionJobs = new Map();
    this.userSettings = new Map();
    this.nextJobId = 1;
  }

  async createCompressionJob(job: InsertCompressionJob): Promise<CompressionJob> {
    const id = this.nextJobId++;
    const createdAt = new Date();
    const compressionJob: CompressionJob = { 
      ...job, 
      id, 
      createdAt,
      compressedSize: job.compressedSize ?? null,
      compressionRatio: job.compressionRatio ?? null,
      error: job.error ?? null,
      compressionOptions: job.compressionOptions ?? null,
      originalFormat: job.originalFormat ?? null,
      wasConverted: job.wasConverted ?? null,
      status: job.status ?? "pending",
    };
    this.compressionJobs.set(id, compressionJob);
    return compressionJob;
  }

  async updateCompressionJob(id: number, updates: Partial<InsertCompressionJob>): Promise<CompressionJob | undefined> {
    const job = this.compressionJobs.get(id);
    if (!job) return undefined;
    
    const updatedJob = { ...job, ...updates };
    this.compressionJobs.set(id, updatedJob);
    return updatedJob;
  }

  async getCompressionJob(id: number): Promise<CompressionJob | undefined> {
    return this.compressionJobs.get(id);
  }

  async getCompressionJobsBySession(sessionId: string): Promise<CompressionJob[]> {
    return Array.from(this.compressionJobs.values()).filter(
      job => job.sessionId === sessionId
    );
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
    return this.userSettings.get(sessionId);
  }

  async saveUserSettings(settings: InsertUserSetting): Promise<UserSetting> {
    const id = Date.now(); // Simple ID for memory storage
    const updatedAt = new Date();
    const userSetting: UserSetting = { 
      ...settings, 
      id, 
      updatedAt,
      maxConcurrentJobs: settings.maxConcurrentJobs ?? null,
    };
    this.userSettings.set(settings.sessionId, userSetting);
    return userSetting;
  }

  async updateUserSettings(sessionId: string, updates: Partial<InsertUserSetting>): Promise<UserSetting | undefined> {
    const settings = this.userSettings.get(sessionId);
    if (!settings) return undefined;
    
    const updatedSettings = { ...settings, ...updates, updatedAt: new Date() };
    this.userSettings.set(sessionId, updatedSettings);
    return updatedSettings;
  }
}

export const storage = new MemStorage();
