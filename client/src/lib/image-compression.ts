import { type CompressionOptions } from "@shared/schema";
import { encode as jpegEncode } from '@jsquash/jpeg';

export async function compressImage(file: File, options: CompressionOptions): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = async () => {
      try {
        // Set canvas dimensions to match image
        canvas.width = img.width;
        canvas.height = img.height;

        if (!ctx) {
          throw new Error('Could not get canvas context');
        }

        // Optimize canvas rendering for better quality
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        
        // Fill canvas with white background for transparency handling (PNG/WebP → JPEG)
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        
        // Draw image on canvas
        ctx.drawImage(img, 0, 0);

        // Get image data from canvas
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        try {
          // Use @jsquash/jpeg for advanced compression options
          const compressedData = await jpegEncode(imageData, {
            quality: options.quality,
            progressive: options.progressive,
            optimize_coding: options.optimizeHuffman,
          });

          resolve(new Blob([compressedData], { type: 'image/jpeg' }));
        } catch (jpegError) {
          console.warn('Advanced JPEG encoding failed, falling back to canvas:', jpegError);
          // Fallback to canvas compression
          canvas.toBlob(
            (blob) => {
              if (blob) {
                resolve(blob);
              } else {
                reject(new Error('Failed to compress image with fallback'));
              }
            },
            'image/jpeg',
            options.quality / 100
          );
        }
      } catch (error) {
        reject(error);
      }
    };

    img.onerror = () => {
      reject(new Error('Failed to load image'));
    };

    img.src = URL.createObjectURL(file);
  });
}

// Legacy function for backward compatibility
export async function compressImageLegacy(file: File, quality: number): Promise<Blob> {
  return compressImage(file, {
    quality,
    progressive: false,
    removeMetadata: true,
    optimizeHuffman: true,
  });
}
