import { type CompressedImage } from "@shared/schema";
import { FileItem } from "./file-item";

interface FileListProps {
  files: CompressedImage[];
  onCompressAll: () => void;
  onClearAll: () => void;
  onRemoveFile: (fileId: string) => void;
  onRetryFile: (fileId: string) => void;
  onDownloadFile: (fileId: string) => void;
  isProcessing: boolean;
  hasPendingFiles: boolean;
}

export function FileList({
  files,
  onCompressAll,
  onClearAll,
  onRemoveFile,
  onRetryFile,
  onDownloadFile,
  isProcessing,
  hasPendingFiles,
}: FileListProps) {
  return (
    <div className="mb-8">
      <div className="bg-card rounded-lg border border-border shadow-sm">
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-foreground">Uploaded Images</h3>
            <div className="flex items-center space-x-4">
              {hasPendingFiles && (
                <button
                  onClick={onCompressAll}
                  disabled={isProcessing}
                  className="bg-primary text-primary-foreground px-4 py-2 rounded-md font-medium hover:bg-primary/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  data-testid="button-compress-all"
                >
                  <i className="fas fa-compress-alt mr-2"></i>
                  {isProcessing ? 'Compressing...' : 'Compress All'}
                </button>
              )}
              <button
                onClick={onClearAll}
                className="text-muted-foreground hover:text-foreground transition-colors"
                data-testid="button-clear-all"
              >
                <i className="fas fa-trash mr-1"></i>
                Clear All
              </button>
            </div>
          </div>
        </div>
        
        <div className="p-6 space-y-4">
          {files.map((file) => (
            <FileItem
              key={file.id}
              file={file}
              onRemove={() => onRemoveFile(file.id)}
              onRetry={() => onRetryFile(file.id)}
              onDownload={() => onDownloadFile(file.id)}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
