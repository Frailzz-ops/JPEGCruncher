export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  
  // Handle negative values (when compressed size is larger than original)
  const isNegative = bytes < 0;
  const absoluteBytes = Math.abs(bytes);
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(absoluteBytes) / Math.log(k));
  
  const formattedSize = parseFloat((absoluteBytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  return isNegative ? `-${formattedSize}` : formattedSize;
}

export function generateId(): string {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

export function calculateCompressionRatio(originalSize: number, compressedSize: number): number {
  if (originalSize <= 0) return 0;
  return Math.round((1 - compressedSize / originalSize) * 100);
}
