import { formatFileSize } from "@/lib/file-utils";
import { type CompressedImage } from "@shared/schema";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { FileText, HardDrive, Package } from "lucide-react";

interface UploadProgressProps {
  files: CompressedImage[];
  maxFiles: number;
  maxFileSize: number;
  className?: string;
}

export function UploadProgress({ files, maxFiles, maxFileSize, className }: UploadProgressProps) {
  // Calculate totals
  const totalOriginalSize = files.reduce((sum, file) => sum + file.originalSize, 0);
  const totalCompressedSize = files
    .filter(file => file.compressedSize)
    .reduce((sum, file) => sum + (file.compressedSize || 0), 0);
  
  const completedFiles = files.filter(file => file.status === 'completed').length;
  const processingFiles = files.filter(file => file.status === 'compressing').length;
  const pendingFiles = files.filter(file => file.status === 'pending').length;
  const errorFiles = files.filter(file => file.status === 'error').length;

  const fileProgress = (files.length / maxFiles) * 100;
  const compressionProgress = files.length > 0 ? (completedFiles / files.length) * 100 : 0;

  if (files.length === 0) return null;

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Package className="h-4 w-4" />
          Upload Summary
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* File Count Progress */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium flex items-center gap-1">
              <FileText className="h-3 w-3" />
              Files
            </span>
            <span className="text-sm text-muted-foreground">
              {files.length} / {maxFiles}
            </span>
          </div>
          <Progress value={fileProgress} className="h-2" data-testid="progress-files" />
        </div>

        {/* Compression Progress */}
        {files.length > 0 && (
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">Compression</span>
              <span className="text-sm text-muted-foreground">
                {completedFiles} / {files.length}
              </span>
            </div>
            <Progress value={compressionProgress} className="h-2" data-testid="progress-compression" />
          </div>
        )}

        {/* File Status Summary */}
        <div className="grid grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            {completedFiles > 0 && (
              <div className="flex justify-between">
                <span className="text-green-600 dark:text-green-400">✓ Completed:</span>
                <span>{completedFiles}</span>
              </div>
            )}
            {processingFiles > 0 && (
              <div className="flex justify-between">
                <span className="text-blue-600 dark:text-blue-400">⟳ Processing:</span>
                <span>{processingFiles}</span>
              </div>
            )}
          </div>
          <div className="space-y-1">
            {pendingFiles > 0 && (
              <div className="flex justify-between">
                <span className="text-gray-600 dark:text-gray-400">○ Pending:</span>
                <span>{pendingFiles}</span>
              </div>
            )}
            {errorFiles > 0 && (
              <div className="flex justify-between">
                <span className="text-red-600 dark:text-red-400">✗ Error:</span>
                <span>{errorFiles}</span>
              </div>
            )}
          </div>
        </div>

        {/* Size Information */}
        <div className="border-t pt-3 space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-sm font-medium flex items-center gap-1">
              <HardDrive className="h-3 w-3" />
              Total Size
            </span>
          </div>
          
          <div className="space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Original:</span>
              <span className="font-medium" data-testid="text-original-total">
                {formatFileSize(totalOriginalSize)}
              </span>
            </div>
            
            {totalCompressedSize > 0 && (
              <>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Compressed:</span>
                  <span className="font-medium text-green-600 dark:text-green-400" data-testid="text-compressed-total">
                    {formatFileSize(totalCompressedSize)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Space Saved:</span>
                  <span className="font-medium" data-testid="text-saved-total">
                    {(() => {
                      const spaceSaved = totalOriginalSize - totalCompressedSize;
                      const savedPercentage = totalOriginalSize > 0 && totalCompressedSize > 0 
                        ? Math.round((1 - totalCompressedSize / totalOriginalSize) * 100)
                        : 0;
                      
                      if (spaceSaved >= 0) {
                        return (
                          <span className="text-blue-600 dark:text-blue-400">
                            {formatFileSize(spaceSaved)} ({savedPercentage}%)
                          </span>
                        );
                      } else {
                        return (
                          <span className="text-orange-600 dark:text-orange-400">
                            {formatFileSize(Math.abs(spaceSaved))} larger ({Math.abs(savedPercentage)}% increase)
                          </span>
                        );
                      }
                    })()}
                  </span>
                </div>
              </>
            )}
          </div>
          
          {/* Size Limit Warning */}
          {files.some(file => file.originalSize > maxFileSize * 0.8) && (
            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded p-2 mt-2">
              <p className="text-xs text-amber-800 dark:text-amber-200">
                ⚠️ Some files are close to the {formatFileSize(maxFileSize)} limit
              </p>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}