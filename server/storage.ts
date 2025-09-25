import { 
  type CompressionJob, 
  type InsertCompressionJob,
  type UserSetting,
  type InsertUserSetting,
  type CompressionOptions,
  type User,
  type UpsertUser,
  type Subscription,
  type InsertSubscription,
  type UsageStats,
  compressionJobs,
  userSettings,
  users,
  subscriptions
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lt, desc, count, sum, countDistinct } from "drizzle-orm";

export interface IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.
  getUser(id: string): Promise<User | undefined>;
  getUsersByStripeCustomerId(stripeCustomerId: string): Promise<User[]>;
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
  
  // Subscription management
  getSubscription(userId: string): Promise<Subscription | undefined>;
  upsertSubscription(subscription: InsertSubscription): Promise<Subscription>;
  updateSubscription(userId: string, updates: Partial<InsertSubscription>): Promise<Subscription | undefined>;
  isPremiumUser(userId: string): Promise<boolean>;
  
  // Usage tracking and quota enforcement
  getUserUsageToday(userId: string): Promise<number>;
  getUserUsageStats(userId: string): Promise<UsageStats>;
  canUserCompress(userId: string, fileSize: number, batchSize: number): Promise<{ allowed: boolean; reason?: string }>;
  getCompressionJobsByUser(userId: string): Promise<CompressionJob[]>;
  
  // Analytics and reporting
  getDailyStats(startDate: Date, endDate: Date): Promise<{ totalJobs: number; totalSizeSaved: number; totalOriginalSize: number; totalCompressedSize: number; activeUsers: number }>;
  getWeeklyStats(startDate: Date, endDate: Date): Promise<{ totalJobs: number; totalSizeSaved: number; totalOriginalSize: number; totalCompressedSize: number; activeUsers: number; newSubscriptions: number }>;
}

export class DatabaseStorage implements IStorage {
  // User operations
  // (IMPORTANT) these user operations are mandatory for Replit Auth.

  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUsersByStripeCustomerId(stripeCustomerId: string): Promise<User[]> {
    return await db.select().from(users).where(eq(users.stripeCustomerId, stripeCustomerId));
  }

  async upsertUser(userData: UpsertUser): Promise<User> {
    try {
      // First, try to find existing user by ID or email
      let existingUser;
      if (userData.id) {
        existingUser = await db.select().from(users).where(eq(users.id, userData.id)).limit(1);
      } else if (userData.email) {
        existingUser = await db.select().from(users).where(eq(users.email, userData.email)).limit(1);
      }

      if (existingUser && existingUser.length > 0) {
        // Update existing user
        const [user] = await db
          .update(users)
          .set({
            ...userData,
            updatedAt: new Date(),
          })
          .where(eq(users.id, existingUser[0].id))
          .returning();
        return user;
      } else {
        // Insert new user
        const [user] = await db
          .insert(users)
          .values(userData)
          .returning();
        return user;
      }
    } catch (error: any) {
      console.error("Error upserting user:", error);
      // If it's a constraint violation, try to update instead
      if (error.code === '23505' || error.message.includes('unique constraint')) {
        console.log("Unique constraint violation, attempting to update existing user");
        
        // Try to find and update the user by email or ID
        const whereClause = userData.id 
          ? eq(users.id, userData.id) 
          : eq(users.email, userData.email || '');
          
        const [user] = await db
          .update(users)
          .set({
            ...userData,
            updatedAt: new Date(),
          })
          .where(whereClause)
          .returning();
        return user;
      }
      throw error;
    }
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

  // Subscription management methods
  async getSubscription(userId: string): Promise<Subscription | undefined> {
    const [subscription] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId));
    return subscription;
  }

  async upsertSubscription(subscriptionData: InsertSubscription): Promise<Subscription> {
    const [subscription] = await db
      .insert(subscriptions)
      .values(subscriptionData)
      .onConflictDoUpdate({
        target: subscriptions.userId,
        set: {
          ...subscriptionData,
          updatedAt: new Date(),
        },
      })
      .returning();
    return subscription;
  }

  async updateSubscription(userId: string, updates: Partial<InsertSubscription>): Promise<Subscription | undefined> {
    const [subscription] = await db
      .update(subscriptions)
      .set({ ...updates, updatedAt: new Date() })
      .where(eq(subscriptions.userId, userId))
      .returning();
    return subscription;
  }

  async isPremiumUser(userId: string): Promise<boolean> {
    const subscription = await this.getSubscription(userId);
    return subscription?.plan === 'premium' && subscription?.status === 'active' && 
           (!subscription.currentPeriodEnd || subscription.currentPeriodEnd > new Date());
  }

  // Usage tracking and quota enforcement
  async getUserUsageToday(userId: string): Promise<number> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const result = await db
      .select({ count: count() })
      .from(compressionJobs)
      .where(
        and(
          eq(compressionJobs.userId, userId),
          gte(compressionJobs.createdAt, today),
          eq(compressionJobs.status, 'completed')
        )
      );
    
    return result[0]?.count || 0;
  }

  async getCompressionJobsByUser(userId: string): Promise<CompressionJob[]> {
    return await db.select().from(compressionJobs).where(eq(compressionJobs.userId, userId)).orderBy(desc(compressionJobs.createdAt));
  }

  async getUserUsageStats(userId: string): Promise<UsageStats> {
    const isPremium = await this.isPremiumUser(userId);
    const usageToday = await this.getUserUsageToday(userId);
    const jobs = await this.getCompressionJobsByUser(userId);
    const completedJobs = jobs.filter(job => job.status === 'completed');
    
    const totalImagesCompressed = completedJobs.length;
    const totalSpaceSaved = completedJobs.reduce((total, job) => total + (job.originalSize - (job.compressedSize || 0)), 0);
    
    // Free tier limits
    const FREE_DAILY_LIMIT = 50;
    const isOverLimit = !isPremium && usageToday >= FREE_DAILY_LIMIT;
    
    // Calculate days until reset (always 1 for daily limits)
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    const msUntilReset = tomorrow.getTime() - now.getTime();
    const daysUntilReset = Math.ceil(msUntilReset / (1000 * 60 * 60 * 24));

    return {
      imagesCompressedToday: usageToday,
      totalImagesCompressed,
      totalSpaceSaved,
      currentPlan: isPremium ? 'premium' : 'free',
      isOverLimit,
      daysUntilReset: isOverLimit ? daysUntilReset : undefined,
    };
  }

  async canUserCompress(userId: string, fileSize: number, batchSize: number): Promise<{ allowed: boolean; reason?: string }> {
    const isPremium = await this.isPremiumUser(userId);
    const usageToday = await this.getUserUsageToday(userId);
    
    // Define limits based on plan
    const limits = isPremium ? {
      maxImagesPerDay: Infinity,
      maxFileSize: 50 * 1024 * 1024, // 50MB
      maxBatchSize: 100,
    } : {
      maxImagesPerDay: 50,
      maxFileSize: 10 * 1024 * 1024, // 10MB
      maxBatchSize: 10,
    };

    // Check daily limit
    if (usageToday + batchSize > limits.maxImagesPerDay) {
      return {
        allowed: false,
        reason: `Daily limit exceeded. ${isPremium ? 'Premium users' : 'Free users'} can compress ${limits.maxImagesPerDay === Infinity ? 'unlimited' : limits.maxImagesPerDay} images per day.`
      };
    }

    // Check file size limit
    if (fileSize > limits.maxFileSize) {
      return {
        allowed: false,
        reason: `File size too large. ${isPremium ? 'Premium users' : 'Free users'} can compress files up to ${Math.round(limits.maxFileSize / (1024 * 1024))}MB.`
      };
    }

    // Check batch size limit
    if (batchSize > limits.maxBatchSize) {
      return {
        allowed: false,
        reason: `Batch size too large. ${isPremium ? 'Premium users' : 'Free users'} can compress up to ${limits.maxBatchSize} files at once.`
      };
    }

    return { allowed: true };
  }

  async getDailyStats(startDate: Date, endDate: Date): Promise<{ totalJobs: number; totalSizeSaved: number; totalOriginalSize: number; totalCompressedSize: number; activeUsers: number }> {
    try {
      // Use SQL aggregates for efficient computation
      const [statsResult] = await db.select({
        totalJobs: count(compressionJobs.id),
        totalOriginalSize: sum(compressionJobs.originalSize),
        totalCompressedSize: sum(compressionJobs.compressedSize),
        activeUsers: countDistinct(compressionJobs.userId)
      }).from(compressionJobs)
      .where(and(
        gte(compressionJobs.createdAt, startDate),
        lt(compressionJobs.createdAt, endDate)
      ));

      const totalOriginalSize = Number(statsResult.totalOriginalSize) || 0;
      const totalCompressedSize = Number(statsResult.totalCompressedSize) || 0;
      const totalSizeSaved = totalOriginalSize - totalCompressedSize;

      return {
        totalJobs: Number(statsResult.totalJobs) || 0,
        totalSizeSaved,
        totalOriginalSize,
        totalCompressedSize,
        activeUsers: Number(statsResult.activeUsers) || 0
      };
    } catch (error) {
      console.error("Error getting daily stats:", error);
      return {
        totalJobs: 0,
        totalSizeSaved: 0,
        totalOriginalSize: 0,
        totalCompressedSize: 0,
        activeUsers: 0
      };
    }
  }

  async getWeeklyStats(startDate: Date, endDate: Date): Promise<{ totalJobs: number; totalSizeSaved: number; totalOriginalSize: number; totalCompressedSize: number; activeUsers: number; newSubscriptions: number }> {
    try {
      // Get daily stats first
      const dailyStats = await this.getDailyStats(startDate, endDate);

      // Get new subscriptions count within date range using SQL aggregate
      const [subscriptionResult] = await db.select({
        newSubscriptions: count(subscriptions.id)
      }).from(subscriptions)
      .where(and(
        gte(subscriptions.currentPeriodStart, startDate),
        lt(subscriptions.currentPeriodStart, endDate),
        eq(subscriptions.plan, 'premium')
      ));

      return {
        ...dailyStats,
        newSubscriptions: Number(subscriptionResult.newSubscriptions) || 0
      };
    } catch (error) {
      console.error("Error getting weekly stats:", error);
      return {
        totalJobs: 0,
        totalSizeSaved: 0,
        totalOriginalSize: 0,
        totalCompressedSize: 0,
        activeUsers: 0,
        newSubscriptions: 0
      };
    }
  }
}

export const storage = new DatabaseStorage();
