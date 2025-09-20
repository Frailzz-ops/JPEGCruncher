import { type CompressionOptions } from "@shared/schema";

// Dynamically import @jsquash/jpeg to handle loading errors gracefully
async function loadJpegEncoder() {
  try {
    // Try to load the encoder and test if it works
    const { encode } = await import('@jsquash/jpeg');
    
    // Test if WebAssembly is properly instantiated by trying a small operation
    const testCanvas = document.createElement('canvas');
    testCanvas.width = testCanvas.height = 1;
    const testCtx = testCanvas.getContext('2d');
    if (!testCtx) throw new Error('Canvas context not available');
    
    const testData = testCtx.createImageData(1, 1);
    testData.data.fill(255); // White pixel
    
    // Try to encode a tiny image to verify WebAssembly works
    await encode(testData, { quality: 80 });
    
    return encode;
  } catch (error) {
    console.warn('Failed to load or test advanced JPEG encoder:', error);
    return null;
  }
}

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

        // Try to use advanced JPEG encoder if available and needed
        const jpegEncode = await loadJpegEncoder();
        
        if (jpegEncode && (options.progressive || options.optimizeHuffman)) {
          try {
            // Use @jsquash/jpeg for advanced compression options
            const compressedData = await jpegEncode(imageData, {
              quality: options.quality,
              progressive: options.progressive,
              optimize_coding: options.optimizeHuffman,
            });

            resolve(new Blob([compressedData], { type: 'image/jpeg' }));
            return;
          } catch (jpegError) {
            console.warn('Advanced JPEG encoding failed, falling back to canvas:', jpegError);
          }
        }
        
        // Use canvas compression (more reliable, with improved settings)
        // For very small images, set a minimum quality to prevent over-compression
        const canvasQuality = Math.max(0.5, options.quality / 100);
        
        canvas.toBlob(
          (blob) => {
            if (blob) {
              resolve(blob);
            } else {
              reject(new Error('Failed to compress image'));
            }
          },
          'image/jpeg',
          canvasQuality
        );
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
