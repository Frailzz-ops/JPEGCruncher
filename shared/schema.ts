import { z } from "zod";
import { serial, text, integer, boolean, timestamp, varchar, json } from "drizzle-orm/pg-core";
import { pgTable } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";

export const compressionOptionsSchema = z.object({
  quality: z.number().min(10).max(100),
  progressive: z.boolean().default(false),
  removeMetadata: z.boolean().default(true),
  optimizeHuffman: z.boolean().default(true),
});

export type CompressionOptions = z.infer<typeof compressionOptionsSchema>;

export const compressedImageSchema = z.object({
  id: z.string(),
  name: z.string(),
  originalSize: z.number(),
  compressedSize: z.number().optional(),
  compressionRatio: z.number().optional(),
  status: z.enum(['pending', 'compressing', 'completed', 'error']),
  error: z.string().optional(),
  originalFile: z.any(), // File object
  compressedBlob: z.any().optional(), // Blob object
  thumbnailUrl: z.string().optional(),
  compressionOptions: compressionOptionsSchema.optional(),
  originalFormat: z.enum(['jpeg', 'png', 'webp']).optional(),
  wasConverted: z.boolean().default(false),
});

export type CompressedImage = z.infer<typeof compressedImageSchema>;

export const compressionStatsSchema = z.object({
  totalFiles: z.number(),
  spaceSaved: z.number(),
  averageReduction: z.number(),
});

export type CompressionStats = z.infer<typeof compressionStatsSchema>;

// Database Tables
export const compressionJobs = pgTable("compression_jobs", {
  id: serial("id").primaryKey(),
  sessionId: varchar("session_id", { length: 256 }).notNull(),
  fileName: varchar("file_name", { length: 256 }).notNull(),
  originalSize: integer("original_size").notNull(),
  compressedSize: integer("compressed_size"),
  compressionRatio: integer("compression_ratio"), // stored as percentage * 100 for precision
  compressionOptions: json("compression_options").$type<CompressionOptions>(),
  originalFormat: varchar("original_format", { length: 10 }),
  wasConverted: boolean("was_converted").default(false),
  status: varchar("status", { length: 20 }).notNull().default("pending"),
  error: text("error"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const userSettings = pgTable("user_settings", {
  id: serial("id").primaryKey(),
  sessionId: varchar("session_id", { length: 256 }).notNull(),
  defaultCompressionOptions: json("default_compression_options").$type<CompressionOptions>().notNull(),
  maxConcurrentJobs: integer("max_concurrent_jobs").default(4),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// Types for database operations
export type CompressionJob = typeof compressionJobs.$inferSelect;
export type InsertCompressionJob = typeof compressionJobs.$inferInsert;
export type UserSetting = typeof userSettings.$inferSelect;
export type InsertUserSetting = typeof userSettings.$inferInsert;

// Insert schemas for validation
export const insertCompressionJobSchema = createInsertSchema(compressionJobs).omit({ id: true, createdAt: true });
export const insertUserSettingSchema = createInsertSchema(userSettings).omit({ id: true, updatedAt: true });

export type InsertCompressionJobType = z.infer<typeof insertCompressionJobSchema>;
export type InsertUserSettingType = z.infer<typeof insertUserSettingSchema>;
