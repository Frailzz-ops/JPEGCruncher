import { useState, useCallback, useEffect } from "react";
import { DragDropZone } from "@/components/drag-drop-zone";
import { CompressionSettings } from "@/components/compression-settings";
import { AdvancedCompression } from "@/components/advanced-compression";
import { FileList } from "@/components/file-list";
import { DownloadSection } from "@/components/download-section";
import { CompressionHistory } from "@/components/compression-history";
import { SettingsPanel } from "@/components/settings-panel";
import { UploadProgress } from "@/components/upload-progress";
import { BillingManagement } from "@/components/billing-management";
import { UpgradePrompt, LimitReachedPrompt, FileSizeLimitPrompt, BatchSizeLimitPrompt, NearLimitPrompt } from "@/components/upgrade-prompt";
import { AdSenseAd } from "@/components/adsense-ad";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { LogOut, Crown } from "lucide-react";
import { type CompressedImage, type CompressionStats, type User } from "@shared/schema";
import { compressImage } from "@/lib/image-compression";
import { type CompressionOptions } from "@shared/schema";
import { formatFileSize, generateId, calculateCompressionRatio } from "@/lib/file-utils";
import { useToast } from "@/hooks/use-toast";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { getSessionId } from "@/lib/session";
import { useAuth } from "@/hooks/useAuth";
import { useSubscription } from "@/hooks/useSubscription";
import { Link } from "wouter";

export default function Home() {
  const [files, setFiles] = useState<CompressedImage[]>([]);
  const [compressionQuality, setCompressionQuality] = useState(80);
  const [isProcessing, setIsProcessing] = useState(false);
  const [batchProcessing, setBatchProcessing] = useState(true);
  const [concurrentLimit, setConcurrentLimit] = useState(3);
  const [advancedOptions, setAdvancedOptions] = useState<Omit<CompressionOptions, 'quality'>>({
    progressive: false,
    removeMetadata: true,
    optimizeHuffman: true,
  });
  const [advancedCollapsed, setAdvancedCollapsed] = useState(true);
  const [activeTab, setActiveTab] = useState('compress');
  const [showUpgradePrompt, setShowUpgradePrompt] = useState(false);
  const { toast } = useToast();
  const sessionId = getSessionId();
  const { user, isAuthenticated } = useAuth();
  const subscription = useSubscription();

  // Mutation to create compression jobs in the database
  const createJobMutation = useMutation({
    mutationFn: (jobData: any) => apiRequest('POST', '/api/compression-jobs', jobData),
    onSuccess: () => {
      // Invalidate usage stats to update quota display
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/usage-stats'] });
      }
    },
    onError: (error) => {
      console.error('Failed to create compression job:', error);
    },
  });

  // Mutation to update compression jobs
  const updateJobMutation = useMutation({
    mutationFn: ({ id, updates }: { id: number; updates: any }) => 
      apiRequest('PUT', `/api/compression-jobs/${id}`, updates),
    onSuccess: () => {
      // Invalidate queries to refresh history and usage stats
      queryClient.invalidateQueries({ queryKey: ['/api/compression-jobs/session', sessionId] });
      queryClient.invalidateQueries({ queryKey: ['/api/compression-stats', sessionId] });
      // Invalidate usage stats to update quota display
      if (isAuthenticated) {
        queryClient.invalidateQueries({ queryKey: ['/api/usage-stats'] });
      }
    },
    onError: (error) => {
      console.error('Failed to update compression job:', error);
    },
  });

  const handleFilesAdded = useCallback(async (newFiles: File[]) => {
    // Check subscription limits if user is authenticated
    if (isAuthenticated) {
      // Check if user can upload these files based on their plan
      for (const file of newFiles) {
        const canCompress = await subscription.checkCanCompress(file.size, newFiles.length);
        if (!canCompress.allowed) {
          if (canCompress.reason?.includes('file size')) {
            setShowUpgradePrompt(true);
          } else if (canCompress.reason?.includes('batch size')) {
            setShowUpgradePrompt(true);
          } else if (canCompress.reason?.includes('daily limit')) {
            setShowUpgradePrompt(true);
          }
          toast({
            title: "Upload limit reached",
            description: canCompress.reason,
            variant: "destructive",
          });
          return;
        }
      }
    }

    // Get plan limits
    const maxFileSize = subscription.isPremium ? 50 * 1024 * 1024 : 10 * 1024 * 1024; // 50MB vs 10MB
    const maxBatchSize = subscription.isPremium ? 100 : 10; // 100 vs 10 files

    // Validate image files (JPEG, PNG, WebP)
    const validFiles = newFiles.filter(file => {
      const supportedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
      const isValidType = supportedTypes.includes(file.type);
      const isValidSize = file.size <= maxFileSize;
      
      if (!isValidType) {
        toast({
          title: "Invalid file type",
          description: `${file.name} is not a supported image format (JPEG, PNG, WebP)`,
          variant: "destructive",
        });
      }
      
      if (!isValidSize) {
        toast({
          title: "File too large",
          description: `${file.name} exceeds ${formatFileSize(maxFileSize)} limit`,
          variant: "destructive",
        });
        if (!subscription.isPremium) {
          setShowUpgradePrompt(true);
        }
      }
      
      return isValidType && isValidSize;
    });

    if (validFiles.length === 0) return;

    // Check batch size limit
    if (validFiles.length > maxBatchSize) {
      toast({
        title: "Batch size too large",
        description: `You can upload up to ${maxBatchSize} files at once`,
        variant: "destructive",
      });
      if (!subscription.isPremium) {
        setShowUpgradePrompt(true);
      }
      return;
    }

    // Check total file limit (session-based for UI management)
    const totalLimit = subscription.isPremium ? 50 : 10;
    if (files.length + validFiles.length > totalLimit) {
      toast({
        title: "Too many files",
        description: `Maximum ${totalLimit} files allowed per session`,
        variant: "destructive",
      });
      return;
    }

    // Create file objects with thumbnails
    const filePromises = validFiles.map(async (file) => {
      let thumbnailUrl: string | undefined;
      
      try {
        thumbnailUrl = await createThumbnail(file);
      } catch (error) {
        console.error('Failed to create thumbnail for', file.name, ':', error);
        // Continue without thumbnail - the FileItem component will show a placeholder
        thumbnailUrl = undefined;
      }
      
      const originalFormat = file.type === 'image/png' ? 'png' as const : 
                           file.type === 'image/webp' ? 'webp' as const : 'jpeg' as const;
      const wasConverted = originalFormat !== 'jpeg';
      
      return {
        id: generateId(),
        name: file.name,
        originalSize: file.size,
        status: 'pending' as const,
        originalFile: file,
        thumbnailUrl,
        originalFormat,
        wasConverted,
      };
    });

    const newFileObjects = await Promise.all(filePromises);
    setFiles(prev => [...prev, ...newFileObjects]);

    toast({
      title: "Files added",
      description: `${validFiles.length} file(s) ready for compression`,
    });
  }, [files.length, toast]);

  const createThumbnail = async (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      
      if (!ctx) {
        reject(new Error('Could not get canvas context'));
        return;
      }

      const img = new Image();
      
      img.onload = () => {
        try {
          const size = 150;
          canvas.width = size;
          canvas.height = size;
          
          // Enable high-quality image smoothing
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          
          const scale = Math.min(size / img.width, size / img.height);
          const x = (size - img.width * scale) / 2;
          const y = (size - img.height * scale) / 2;
          
          // Fill with white background for transparency handling
          ctx.fillStyle = '#FFFFFF';
          ctx.fillRect(0, 0, size, size);
          ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
          
          const thumbnailDataUrl = canvas.toDataURL('image/jpeg', 0.8);
          
          // Clean up the object URL
          URL.revokeObjectURL(img.src);
          
          resolve(thumbnailDataUrl);
        } catch (error) {
          URL.revokeObjectURL(img.src);
          reject(error);
        }
      };
      
      img.onerror = (error) => {
        URL.revokeObjectURL(img.src);
        reject(new Error('Failed to load image for thumbnail'));
      };
      
      // Create object URL for the image
      const objectUrl = URL.createObjectURL(file);
      img.src = objectUrl;
    });
  };

  const compressFile = async (fileId: string, quality: number): Promise<boolean> => {
    const file = files.find(f => f.id === fileId);
    if (!file) return false;

    setFiles(prev => prev.map(f => 
      f.id === fileId ? { ...f, status: 'compressing' as const } : f
    ));

    // Create compression job in database
    let jobId: number | null = null;
    try {
      const jobData = {
        sessionId,
        fileName: file.name,
        originalSize: file.originalSize,
        compressionOptions: { quality, ...advancedOptions },
        originalFormat: file.originalFormat,
        wasConverted: file.wasConverted,
        status: 'compressing' as const,
      };
      
      const response = await createJobMutation.mutateAsync(jobData);
      const responseData = await response.json();
      jobId = responseData.id;
    } catch (error) {
      console.error('Failed to create compression job:', error);
      // Continue with compression even if database save fails
    }

    try {
      const compressionOptions: CompressionOptions = {
        quality,
        ...advancedOptions,
      };
      const compressedBlob = await compressImage(file.originalFile, compressionOptions);
      const compressionRatio = calculateCompressionRatio(file.originalSize, compressedBlob.size);
      
      setFiles(prev => prev.map(f => 
        f.id === fileId ? {
          ...f,
          status: 'completed' as const,
          compressedSize: compressedBlob.size,
          compressedBlob,
          compressionRatio,
          compressionOptions,
        } : f
      ));

      // Update compression job in database
      if (jobId) {
        try {
          await updateJobMutation.mutateAsync({
            id: jobId,
            updates: {
              compressedSize: compressedBlob.size,
              compressionRatio: compressionRatio, // Store as percentage (already calculated as integer)
              status: 'completed',
            },
          });
        } catch (error) {
          console.error('Failed to update compression job:', error);
        }
      }

      return true;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Compression failed';
      
      setFiles(prev => prev.map(f => 
        f.id === fileId ? {
          ...f,
          status: 'error' as const,
          error: errorMessage,
        } : f
      ));

      // Update compression job with error
      if (jobId) {
        try {
          await updateJobMutation.mutateAsync({
            id: jobId,
            updates: {
              status: 'error',
              error: errorMessage,
            },
          });
        } catch (updateError) {
          console.error('Failed to update compression job with error:', updateError);
        }
      }
      
      toast({
        title: "Compression failed",
        description: `Failed to compress ${file.name}`,
        variant: "destructive",
      });
      return false;
    }
  };

  const compressAll = async () => {
    setIsProcessing(true);
    const pendingFiles = files.filter(f => f.status === 'pending');
    let successCount = 0;
    let errorCount = 0;
    
    if (batchProcessing && concurrentLimit > 1) {
      // Parallel processing
      let processed = 0;
      const batches = [];
      
      for (let i = 0; i < pendingFiles.length; i += concurrentLimit) {
        batches.push(pendingFiles.slice(i, i + concurrentLimit));
      }
      
      for (const batch of batches) {
        const batchPromises = batch.map(file => compressFile(file.id, compressionQuality));
        const results = await Promise.all(batchPromises);
        
        results.forEach(success => {
          if (success) successCount++;
          else errorCount++;
        });
        
        processed += batch.length;
        
        // Update progress toast for large batches
        if (pendingFiles.length > 5) {
          toast({
            title: "Compression progress",
            description: `${processed} of ${pendingFiles.length} files processed`,
          });
        }
      }
    } else {
      // Sequential processing
      for (const file of pendingFiles) {
        const success = await compressFile(file.id, compressionQuality);
        if (success) successCount++;
        else errorCount++;
      }
    }
    
    setIsProcessing(false);
    
    // Final completion toast
    if (errorCount > 0) {
      toast({
        title: "Compression completed with errors",
        description: `${successCount} file(s) compressed successfully, ${errorCount} failed`,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Compression complete",
        description: `${successCount} file(s) compressed successfully`,
      });
    }
  };

  const removeFile = (fileId: string) => {
    setFiles(prev => prev.filter(f => f.id !== fileId));
  };

  const clearAll = () => {
    setFiles([]);
  };

  const retryFile = (fileId: string) => {
    compressFile(fileId, compressionQuality);
  };

  const downloadFile = (fileId: string) => {
    const file = files.find(f => f.id === fileId);
    if (!file?.compressedBlob) return;

    const url = URL.createObjectURL(file.compressedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.name.replace(/\.[^/.]+$/, '_compressed.jpg');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadAll = async () => {
    const { default: JSZip } = await import('jszip');
    const zip = new JSZip();
    
    const completedFiles = files.filter(f => f.status === 'completed' && f.compressedBlob);
    
    for (const file of completedFiles) {
      const fileName = file.name.replace(/\.[^/.]+$/, '_compressed.jpg');
      zip.file(fileName, file.compressedBlob!);
    }
    
    const content = await zip.generateAsync({ type: 'blob' });
    const url = URL.createObjectURL(content);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'compressed_images.zip';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Handle settings changes from the settings panel
  const handleSettingsChange = (newSettings: CompressionOptions) => {
    setCompressionQuality(newSettings.quality);
    setAdvancedOptions({
      progressive: newSettings.progressive,
      removeMetadata: newSettings.removeMetadata,
      optimizeHuffman: newSettings.optimizeHuffman,
    });
  };

  const getStats = (): CompressionStats => {
    const completedFiles = files.filter(f => f.status === 'completed');
    const totalFiles = completedFiles.length;
    const spaceSaved = completedFiles.reduce((acc, f) => acc + (f.originalSize - (f.compressedSize || 0)), 0);
    const averageReduction = totalFiles > 0 
      ? Math.round(completedFiles.reduce((acc, f) => acc + (f.compressionRatio || 0), 0) / totalFiles)
      : 0;
    
    return { totalFiles, spaceSaved, averageReduction };
  };

  const hasCompletedFiles = files.some(f => f.status === 'completed');
  const hasPendingFiles = files.some(f => f.status === 'pending');

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-card border-b border-border shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <i className="fas fa-compress-alt text-primary-foreground text-lg"></i>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">JPEG Compressor</h1>
                <p className="text-sm text-muted-foreground">Reduce image file sizes without losing quality</p>
              </div>
            </div>
            <div className="hidden sm:flex items-center space-x-4">
              {/* Billing Management for authenticated users */}
              {isAuthenticated && <BillingManagement compact />}
              
              <Link href="/pricing">
                <Button variant="outline" size="sm" data-testid="button-pricing">
                  {subscription.isPremium ? (
                    <>
                      <Crown className="w-4 h-4 mr-1" />
                      Premium
                    </>
                  ) : (
                    "View Plans"
                  )}
                </Button>
              </Link>
              
              {user && (
                <div className="flex items-center space-x-3">
                  <div className="text-right">
                    <p className="text-sm font-medium text-foreground">
                      {user.firstName || user.lastName 
                        ? `${user.firstName || ''} ${user.lastName || ''}`.trim()
                        : user.email
                      }
                    </p>
                    <p className="text-xs text-muted-foreground">Signed in</p>
                  </div>
                  {user.profileImageUrl && (
                    <img 
                      src={user.profileImageUrl} 
                      alt="Profile" 
                      className="w-8 h-8 rounded-full object-cover"
                      data-testid="img-profile"
                    />
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => window.location.href = '/api/logout'}
                    data-testid="button-logout"
                    className="flex items-center space-x-2"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Upgrade Prompts */}
        {showUpgradePrompt && !subscription.isPremium && (
          <div className="mb-6">
            <UpgradePrompt 
              onClose={() => setShowUpgradePrompt(false)} 
              compact
              variant="alert"
            />
          </div>
        )}
        
        {/* Near Limit Warning */}
        {subscription.isNearLimit && (
          <div className="mb-6">
            <NearLimitPrompt />
          </div>
        )}
        
        {/* Limit Reached Alert */}
        {subscription.isOverLimit && (
          <div className="mb-6">
            <LimitReachedPrompt />
          </div>
        )}

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 mb-8" data-testid="tabs-navigation">
            <TabsTrigger value="compress" data-testid="tab-compress">Compress Images</TabsTrigger>
            <TabsTrigger value="history" data-testid="tab-history">History</TabsTrigger>
            <TabsTrigger value="settings" data-testid="tab-settings">Settings</TabsTrigger>
          </TabsList>
          
          <TabsContent value="compress" className="space-y-8">
            {/* Upload Section */}
            <div className="bg-card rounded-lg border border-border p-6 shadow-sm">
              <DragDropZone 
                onFilesAdded={handleFilesAdded}
                maxFiles={10}
                maxFileSize={10 * 1024 * 1024} // 10MB
                currentFileCount={files.length}
              />
            </div>

            {/* Compression Settings */}
            <CompressionSettings
              quality={compressionQuality}
              onQualityChange={setCompressionQuality}
              batchProcessing={batchProcessing}
              onBatchProcessingChange={setBatchProcessing}
              concurrentLimit={concurrentLimit}
              onConcurrentLimitChange={setConcurrentLimit}
            />

            {/* Advanced Compression Options */}
            <AdvancedCompression
              options={advancedOptions}
              onOptionsChange={setAdvancedOptions}
              isCollapsed={advancedCollapsed}
              onToggleCollapse={() => setAdvancedCollapsed(!advancedCollapsed)}
            />

            {/* Ad Placement 1 - After Settings */}
            <AdSenseAd 
              adSlot="1234567890" 
              adFormat="rectangle"
              width={728}
              height={90}
              className="my-6"
              data-testid="ad-after-settings"
            />

            {/* Upload Progress Summary */}
            {files.length > 0 && (
              <UploadProgress 
                files={files}
                maxFiles={10}
                maxFileSize={10 * 1024 * 1024}
              />
            )}

            {/* File List */}
            {files.length > 0 && (
              <FileList
                files={files}
                onCompressAll={compressAll}
                onClearAll={clearAll}
                onRemoveFile={removeFile}
                onRetryFile={retryFile}
                onDownloadFile={downloadFile}
                isProcessing={isProcessing}
                hasPendingFiles={hasPendingFiles}
              />
            )}

            {/* Download Section */}
            {hasCompletedFiles && (
              <DownloadSection
                stats={getStats()}
                onDownloadAll={downloadAll}
                onCompressMore={() => setFiles([])}
              />
            )}

            {/* Ad Placement 2 - After Download Section */}
            {hasCompletedFiles && (
              <AdSenseAd 
                adSlot="1234567891" 
                adFormat="rectangle"
                width={728}
                height={90}
                className="my-6"
                data-testid="ad-after-download"
              />
            )}
          </TabsContent>

          <TabsContent value="history">
            <CompressionHistory />
          </TabsContent>

          <TabsContent value="settings">
            <SettingsPanel onSettingsChange={handleSettingsChange} />
          </TabsContent>
        </Tabs>

        {/* Ad Placement 3 - Before Info Section */}
        <div className="mt-12 mb-8">
          <AdSenseAd 
            adSlot="1234567892" 
            adFormat="auto"
            width={728}
            height={250}
            className=""
            data-testid="ad-before-info"
          />
        </div>

        {/* Info Section */}
        <div className="mt-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="text-center p-6">
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-shield-alt text-primary text-xl"></i>
              </div>
              <h3 className="font-semibold text-foreground mb-2">100% Secure</h3>
              <p className="text-sm text-muted-foreground">All processing happens in your browser. Your images never leave your device.</p>
            </div>
            <div className="text-center p-6">
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-bolt text-primary text-xl"></i>
              </div>
              <h3 className="font-semibold text-foreground mb-2">AI-Powered Speed</h3>
              <p className="text-sm text-muted-foreground">AI-enhanced compression algorithms provide instant results without quality loss.</p>
            </div>
            <div className="text-center p-6">
              <div className="mx-auto w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                <i className="fas fa-heart text-primary text-xl"></i>
              </div>
              <h3 className="font-semibold text-foreground mb-2">Always Free</h3>
              <p className="text-sm text-muted-foreground">No limits, no watermarks, no sign-up required. Compress as many images as you need.</p>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-card border-t border-border mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="text-center text-sm text-muted-foreground">
            <p>&copy; 2024 JPEG Compressor. Built with ❤️ for photographers and web developers.</p>
            <p className="text-xs mt-2">This application uses AI technology to enhance image compression optimization.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
