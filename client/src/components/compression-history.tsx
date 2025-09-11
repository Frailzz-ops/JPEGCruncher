import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";
import { getSessionId } from "@/lib/session";
import type { CompressionJob } from "@shared/schema";
import { FileText, Download, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CompressionHistoryProps {
  className?: string;
}

export function CompressionHistory({ className }: CompressionHistoryProps) {
  const sessionId = getSessionId();

  const { data: jobs = [], isLoading } = useQuery<CompressionJob[]>({
    queryKey: ['/api/compression-jobs/session', sessionId],
    enabled: !!sessionId,
  });

  const { data: stats } = useQuery<{ totalFiles: number; spaceSaved: number; averageReduction: number }>({
    queryKey: ['/api/compression-stats', sessionId],
    enabled: !!sessionId,
  });

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatReduction = (compressionRatio: number | null) => {
    if (!compressionRatio) return 'N/A';
    return `${(compressionRatio / 100).toFixed(1)}%`;
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Compression History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            Loading history...
          </div>
        </CardContent>
      </Card>
    );
  }

  if (jobs.length === 0) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Compression History
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            No compression history yet. Start compressing images to see your history here.
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Compression History
        </CardTitle>
        {stats && (
          <div className="grid grid-cols-3 gap-4 mt-4 text-sm">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">{stats.totalFiles}</div>
              <div className="text-gray-500 dark:text-gray-400">Files Compressed</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600 dark:text-green-400">{formatFileSize(stats.spaceSaved)}</div>
              <div className="text-gray-500 dark:text-gray-400">Space Saved</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">{formatFileSize(stats.averageReduction)}</div>
              <div className="text-gray-500 dark:text-gray-400">Avg Reduction</div>
            </div>
          </div>
        )}
      </CardHeader>
      <CardContent>
        <div className="space-y-3 max-h-96 overflow-y-auto">
          {jobs.map((job) => (
            <div 
              key={job.id} 
              className="flex items-center justify-between p-3 border border-gray-200 dark:border-gray-700 rounded-lg"
              data-testid={`history-item-${job.id}`}
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h4 className="font-medium text-sm truncate" data-testid={`text-filename-${job.id}`}>
                    {job.fileName}
                  </h4>
                  <Badge 
                    variant={
                      job.status === 'completed' ? 'default' : 
                      job.status === 'error' ? 'destructive' : 
                      'secondary'
                    }
                    data-testid={`badge-status-${job.id}`}
                  >
                    {job.status}
                  </Badge>
                  {job.wasConverted && (
                    <Badge variant="outline" data-testid={`badge-converted-${job.id}`}>
                      Converted
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-4 mt-1 text-xs text-gray-500 dark:text-gray-400">
                  <span data-testid={`text-size-${job.id}`}>
                    {formatFileSize(job.originalSize)} → {job.compressedSize ? formatFileSize(job.compressedSize) : 'N/A'}
                  </span>
                  {job.compressionRatio && (
                    <span className="text-green-600 dark:text-green-400" data-testid={`text-reduction-${job.id}`}>
                      {formatReduction(job.compressionRatio)} smaller
                    </span>
                  )}
                  <span data-testid={`text-time-${job.id}`}>
                    {formatDistanceToNow(new Date(job.createdAt), { addSuffix: true })}
                  </span>
                </div>
                {job.error && (
                  <div className="text-xs text-red-600 dark:text-red-400 mt-1" data-testid={`text-error-${job.id}`}>
                    {job.error}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}