import { type CompressionStats } from "@shared/schema";
import { formatFileSize } from "@/lib/file-utils";

interface DownloadSectionProps {
  stats: CompressionStats;
  onDownloadAll: () => void;
  onCompressMore: () => void;
}

export function DownloadSection({ stats, onDownloadAll, onCompressMore }: DownloadSectionProps) {
  return (
    <div className="mb-8">
      <div className="bg-card rounded-lg border border-border p-6 shadow-sm">
        <div className="text-center space-y-4">
          <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
            <i className="fas fa-check-circle text-green-600 text-2xl"></i>
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground mb-2">Compression Complete!</h3>
            <p className="text-muted-foreground mb-6">Your images have been successfully compressed</p>
          </div>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <button
              onClick={onDownloadAll}
              className="bg-primary text-primary-foreground px-6 py-3 rounded-lg font-medium hover:bg-primary/90 transition-colors"
              data-testid="button-download-all-zip"
            >
              <i className="fas fa-download mr-2"></i>
              Download All as ZIP
            </button>
            <button
              onClick={onCompressMore}
              className="border border-border text-foreground px-6 py-3 rounded-lg font-medium hover:bg-accent transition-colors"
              data-testid="button-compress-more"
            >
              <i className="fas fa-plus mr-2"></i>
              Compress More Images
            </button>
          </div>
          <div className="bg-muted rounded-lg p-4 mt-6">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-center">
              <div>
                <p className="text-2xl font-bold text-primary" data-testid="text-total-files">
                  {stats.totalFiles}
                </p>
                <p className="text-sm text-muted-foreground">Images Processed</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-green-600" data-testid="text-space-saved">
                  {formatFileSize(stats.spaceSaved)}
                </p>
                <p className="text-sm text-muted-foreground">Space Saved</p>
              </div>
              <div>
                <p className="text-2xl font-bold text-primary" data-testid="text-average-reduction">
                  {stats.averageReduction}%
                </p>
                <p className="text-sm text-muted-foreground">Average Reduction</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
