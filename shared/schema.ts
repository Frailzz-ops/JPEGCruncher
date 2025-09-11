import { z } from "zod";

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
});

export type CompressedImage = z.infer<typeof compressedImageSchema>;

export const compressionStatsSchema = z.object({
  totalFiles: z.number(),
  spaceSaved: z.number(),
  averageReduction: z.number(),
});

export type CompressionStats = z.infer<typeof compressionStatsSchema>;
