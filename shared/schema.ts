import { z } from "zod";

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
