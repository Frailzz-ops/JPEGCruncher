import { type CompressedImage } from "@shared/schema";
import { formatFileSize } from "@/lib/file-utils";
import { Progress } from "@/components/ui/progress";
import { ImagePreviewModal } from "@/components/image-preview";
import { Eye, X, Image, Loader2, Download, RotateCcw } from "lucide-react";

interface FileItemProps {
  file: CompressedImage;
  onRemove: () => void;
  onRetry: () => void;
  onDownload: () => void;
}

export function FileItem({ file, onRemove, onRetry, onDownload }: FileItemProps) {
  const getProgressValue = () => {
    switch (file.status) {
      case 'pending': return 0;
      case 'compressing': return 50;
      case 'completed': return 100;
      case 'error': return 100;
      default: return 0;
    }
  };

  const getProgressColor = () => {
    switch (file.status) {
      case 'completed': return 'bg-primary';
      case 'error': return 'bg-red-500';
      default: return 'bg-primary';
    }
  };

  const getStatusDisplay = () => {
    switch (file.status) {
      case 'pending':
        return <span className="text-xs text-muted-foreground">Ready to compress</span>;
      case 'compressing':
        return <span className="text-xs text-muted-foreground">Compressing...</span>;
      case 'completed':
        return (
          <div className="flex items-center space-x-4">
            <span className="text-xs text-muted-foreground">
              Compressed: <span className="font-medium text-green-600">{formatFileSize(file.compressedSize!)}</span>
            </span>
            <span className={`text-xs px-2 py-1 rounded-full ${
              (file.compressionRatio || 0) >= 0 
                ? 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200' 
                : 'bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200'
            }`}>
              {(file.compressionRatio || 0) >= 0 
                ? `${file.compressionRatio}% smaller` 
                : `${Math.abs(file.compressionRatio || 0)}% larger`
              }
            </span>
          </div>
        );
      case 'error':
        return <span className="text-xs text-red-500">{file.error || 'Error occurred'}</span>;
      default:
        return null;
    }
  };

  const getActionButton = () => {
    switch (file.status) {
      case 'compressing':
        return (
          <button
            disabled
            className="p-2 text-muted-foreground"
            title="Processing"
            data-testid={`button-processing-${file.id}`}
          >
            <Loader2 className="h-4 w-4 animate-spin" />
          </button>
        );
      case 'completed':
        return (
          <button
            onClick={onDownload}
            className="p-2 text-muted-foreground hover:text-primary transition-colors"
            title="Download"
            data-testid={`button-download-${file.id}`}
          >
            <Download className="h-4 w-4" />
          </button>
        );
      case 'error':
        return (
          <button
            onClick={onRetry}
            className="p-2 text-muted-foreground hover:text-primary transition-colors"
            title="Retry"
            data-testid={`button-retry-${file.id}`}
          >
            <RotateCcw className="h-4 w-4" />
          </button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="flex items-center space-x-4 p-4 border border-border rounded-lg" data-testid={`file-item-${file.id}`}>
      <div className="w-16 h-16 bg-muted rounded-md overflow-hidden flex-shrink-0">
        {file.thumbnailUrl ? (
          <img
            src={file.thumbnailUrl}
            alt={`${file.name} thumbnail`}
            className="w-full h-full object-cover"
            data-testid={`img-thumbnail-${file.id}`}
          />
        ) : (
          <div className="w-full h-full bg-muted flex items-center justify-center">
            <Image className="h-6 w-6 text-muted-foreground" />
          </div>
        )}
      </div>
      
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="text-sm font-medium text-foreground truncate" data-testid={`text-filename-${file.id}`}>
            {file.name}
          </h4>
          {file.wasConverted && (
            <span className="text-xs bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 px-2 py-0.5 rounded-full">
              {file.originalFormat?.toUpperCase()} → JPEG
            </span>
          )}
        </div>
        <div className="flex items-center space-x-4 mt-1">
          <span className="text-xs text-muted-foreground">
            Original: <span className="font-medium" data-testid={`text-original-size-${file.id}`}>
              {formatFileSize(file.originalSize)}
            </span>
          </span>
          {getStatusDisplay()}
        </div>
        <div className="mt-2">
          <Progress 
            value={getProgressValue()} 
            className="h-1"
            data-testid={`progress-${file.id}`}
          />
        </div>
      </div>
      
      <div className="flex items-center space-x-2">
        {/* Preview button - available for all files that have original image */}
        {(file.originalFile || file.thumbnailUrl) && (
          <ImagePreviewModal file={file} onDownload={onDownload}>
            <button
              className="p-2 text-muted-foreground hover:text-primary transition-colors"
              title="Preview image"
              data-testid={`button-preview-${file.id}`}
            >
              <Eye className="h-4 w-4" />
            </button>
          </ImagePreviewModal>
        )}
        {getActionButton()}
        <button
          onClick={onRemove}
          className="p-2 text-muted-foreground hover:text-red-500 transition-colors"
          title="Remove"
          data-testid={`button-remove-${file.id}`}
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
