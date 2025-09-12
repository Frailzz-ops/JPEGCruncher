import { useState, useEffect, useRef, useCallback } from "react";
import { type CompressedImage } from "@shared/schema";
import { formatFileSize } from "@/lib/file-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ZoomIn, ZoomOut, RotateCw, Download, X, Maximize2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface ImagePreviewProps {
  file: CompressedImage;
  onDownload?: () => void;
  onClose?: () => void;
  className?: string;
}

interface ImageDimensions {
  width: number;
  height: number;
}

interface ViewState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5;
const ZOOM_STEP = 0.2;

export function ImagePreview({ file, onDownload, onClose, className }: ImagePreviewProps) {
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
  const [compressedImageUrl, setCompressedImageUrl] = useState<string | null>(null);
  const [originalDimensions, setOriginalDimensions] = useState<ImageDimensions | null>(null);
  const [compressedDimensions, setCompressedDimensions] = useState<ImageDimensions | null>(null);
  const [originalLoading, setOriginalLoading] = useState(true);
  const [compressedLoading, setCompressedLoading] = useState(true);
  const [originalError, setOriginalError] = useState<string | null>(null);
  const [compressedError, setCompressedError] = useState<string | null>(null);
  
  // Synchronized view state for both images
  const [viewState, setViewState] = useState<ViewState>({
    scale: 1,
    offsetX: 0,
    offsetY: 0,
  });
  
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  const [showInfoOverlay, setShowInfoOverlay] = useState(true);
  
  const originalImageRef = useRef<HTMLImageElement>(null);
  const compressedImageRef = useRef<HTMLImageElement>(null);
  const originalContainerRef = useRef<HTMLDivElement>(null);
  const compressedContainerRef = useRef<HTMLDivElement>(null);

  // Create image URLs from file objects
  useEffect(() => {
    let originalUrl: string | null = null;
    let compressedUrl: string | null = null;

    // Create URL for original image
    if (file.originalFile) {
      originalUrl = URL.createObjectURL(file.originalFile);
      setOriginalImageUrl(originalUrl);
    } else if (file.thumbnailUrl) {
      setOriginalImageUrl(file.thumbnailUrl);
    }

    // Create URL for compressed image
    if (file.compressedBlob) {
      compressedUrl = URL.createObjectURL(file.compressedBlob);
      setCompressedImageUrl(compressedUrl);
    }

    // Cleanup function
    return () => {
      if (originalUrl && file.originalFile) {
        URL.revokeObjectURL(originalUrl);
      }
      if (compressedUrl) {
        URL.revokeObjectURL(compressedUrl);
      }
    };
  }, [file.originalFile, file.compressedBlob, file.thumbnailUrl]);

  // Load image dimensions
  const loadImageDimensions = useCallback((src: string, callback: (dimensions: ImageDimensions) => void) => {
    const img = new Image();
    img.onload = () => {
      callback({ width: img.naturalWidth, height: img.naturalHeight });
    };
    img.src = src;
  }, []);

  // Handle original image load
  const handleOriginalImageLoad = useCallback(() => {
    setOriginalLoading(false);
    if (originalImageUrl) {
      loadImageDimensions(originalImageUrl, setOriginalDimensions);
    }
  }, [originalImageUrl, loadImageDimensions]);

  // Handle compressed image load
  const handleCompressedImageLoad = useCallback(() => {
    setCompressedLoading(false);
    if (compressedImageUrl) {
      loadImageDimensions(compressedImageUrl, setCompressedDimensions);
    }
  }, [compressedImageUrl, loadImageDimensions]);

  // Handle image errors
  const handleOriginalImageError = useCallback(() => {
    setOriginalLoading(false);
    setOriginalError("Failed to load original image");
  }, []);

  const handleCompressedImageError = useCallback(() => {
    setCompressedLoading(false);
    setCompressedError("Failed to load compressed image");
  }, []);

  // Zoom functions
  const zoomIn = useCallback(() => {
    setViewState(prev => ({
      ...prev,
      scale: Math.min(prev.scale + ZOOM_STEP, MAX_ZOOM)
    }));
  }, []);

  const zoomOut = useCallback(() => {
    setViewState(prev => ({
      ...prev,
      scale: Math.max(prev.scale - ZOOM_STEP, MIN_ZOOM)
    }));
  }, []);

  const resetView = useCallback(() => {
    setViewState({
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    });
  }, []);

  // Mouse wheel zoom
  const handleWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -ZOOM_STEP : ZOOM_STEP;
    setViewState(prev => ({
      ...prev,
      scale: Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, prev.scale + delta))
    }));
  }, []);

  // Mouse drag functions
  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true);
    setDragStart({ x: e.clientX - viewState.offsetX, y: e.clientY - viewState.offsetY });
  }, [viewState.offsetX, viewState.offsetY]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging) return;
    setViewState(prev => ({
      ...prev,
      offsetX: e.clientX - dragStart.x,
      offsetY: e.clientY - dragStart.y,
    }));
  }, [isDragging, dragStart]);

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Touch events for mobile
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    if (e.touches.length === 1) {
      const touch = e.touches[0];
      setIsDragging(true);
      setDragStart({ x: touch.clientX - viewState.offsetX, y: touch.clientY - viewState.offsetY });
    }
  }, [viewState.offsetX, viewState.offsetY]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    const touch = e.touches[0];
    setViewState(prev => ({
      ...prev,
      offsetX: touch.clientX - dragStart.x,
      offsetY: touch.clientY - dragStart.y,
    }));
  }, [isDragging, dragStart]);

  const handleTouchEnd = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Image style with transform
  const getImageStyle = () => ({
    transform: `scale(${viewState.scale}) translate(${viewState.offsetX / viewState.scale}px, ${viewState.offsetY / viewState.scale}px)`,
    transformOrigin: 'center center',
    transition: isDragging ? 'none' : 'transform 0.2s ease-out',
    cursor: isDragging ? 'grabbing' : 'grab',
  });

  // Compression stats
  const compressionPercentage = file.compressionRatio || 0;
  const spaceSaved = file.originalSize - (file.compressedSize || 0);

  return (
    <div className={cn("w-full", className)} data-testid={`image-preview-${file.id}`}>
      <Card className="overflow-hidden">
        <CardHeader className="pb-4">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg font-semibold truncate" data-testid={`text-preview-title-${file.id}`}>
              {file.name}
            </CardTitle>
            <div className="flex items-center space-x-2">
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowInfoOverlay(!showInfoOverlay)}
                data-testid={`button-toggle-info-${file.id}`}
                title={showInfoOverlay ? "Hide info" : "Show info"}
              >
                <i className="fas fa-info-circle text-sm"></i>
              </Button>
              {file.status === 'completed' && onDownload && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onDownload}
                  data-testid={`button-download-preview-${file.id}`}
                  title="Download compressed image"
                >
                  <Download className="h-4 w-4" />
                </Button>
              )}
              {onClose && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={onClose}
                  data-testid={`button-close-preview-${file.id}`}
                  title="Close preview"
                >
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
          
          {/* Status and conversion info */}
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <span className={cn("px-2 py-1 rounded-full text-xs font-medium", {
              "bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200": file.status === 'pending',
              "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200": file.status === 'compressing',
              "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200": file.status === 'completed',
              "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200": file.status === 'error'
            })} data-testid={`status-${file.id}`}>
              {file.status.charAt(0).toUpperCase() + file.status.slice(1)}
            </span>
            {file.wasConverted && (
              <span className="bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200 px-2 py-1 rounded-full text-xs font-medium">
                {file.originalFormat?.toUpperCase()} → JPEG
              </span>
            )}
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {/* Zoom Controls */}
          <div className="flex items-center justify-center space-x-2 p-4 border-b bg-muted/50">
            <Button
              variant="outline"
              size="sm"
              onClick={zoomOut}
              disabled={viewState.scale <= MIN_ZOOM}
              data-testid={`button-zoom-out-${file.id}`}
              title="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </Button>
            <span className="text-sm font-medium min-w-16 text-center" data-testid={`text-zoom-level-${file.id}`}>
              {Math.round(viewState.scale * 100)}%
            </span>
            <Button
              variant="outline"
              size="sm"
              onClick={zoomIn}
              disabled={viewState.scale >= MAX_ZOOM}
              data-testid={`button-zoom-in-${file.id}`}
              title="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={resetView}
              data-testid={`button-reset-view-${file.id}`}
              title="Reset view"
            >
              <RotateCw className="h-4 w-4" />
            </Button>
          </div>

          {/* Image Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2" data-testid={`image-comparison-${file.id}`}>
            {/* Original Image */}
            <div className="relative border-r-0 lg:border-r border-border" data-testid={`original-section-${file.id}`}>
              <div className="absolute top-2 left-2 z-10 bg-black/75 text-white px-2 py-1 rounded text-xs font-medium">
                Original
              </div>
              
              <div 
                ref={originalContainerRef}
                className="relative h-64 md:h-80 lg:h-96 overflow-hidden bg-muted flex items-center justify-center"
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                data-testid={`original-image-container-${file.id}`}
              >
                {originalLoading && (
                  <Skeleton className="w-full h-full" data-testid={`original-loading-${file.id}`} />
                )}
                
                {originalError && (
                  <div className="text-center p-4" data-testid={`original-error-${file.id}`}>
                    <i className="fas fa-exclamation-triangle text-destructive text-2xl mb-2"></i>
                    <p className="text-sm text-muted-foreground">{originalError}</p>
                  </div>
                )}
                
                {originalImageUrl && !originalError && (
                  <img
                    ref={originalImageRef}
                    src={originalImageUrl}
                    alt={`${file.name} original`}
                    className="max-w-full max-h-full object-contain"
                    style={getImageStyle()}
                    onLoad={handleOriginalImageLoad}
                    onError={handleOriginalImageError}
                    data-testid={`img-original-${file.id}`}
                    draggable={false}
                  />
                )}

                {/* Info overlay for original */}
                {showInfoOverlay && originalDimensions && (
                  <div className="absolute bottom-2 left-2 bg-black/75 text-white p-2 rounded text-xs space-y-1" data-testid={`original-info-${file.id}`}>
                    <div>Size: {formatFileSize(file.originalSize)}</div>
                    <div>Dimensions: {originalDimensions.width} × {originalDimensions.height}</div>
                    {file.originalFormat && (
                      <div>Format: {file.originalFormat.toUpperCase()}</div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Compressed Image */}
            <div className="relative" data-testid={`compressed-section-${file.id}`}>
              <div className="absolute top-2 left-2 z-10 bg-black/75 text-white px-2 py-1 rounded text-xs font-medium">
                Compressed
              </div>
              
              <div 
                ref={compressedContainerRef}
                className="relative h-64 md:h-80 lg:h-96 overflow-hidden bg-muted flex items-center justify-center"
                onWheel={handleWheel}
                onMouseDown={handleMouseDown}
                onMouseMove={handleMouseMove}
                onMouseUp={handleMouseUp}
                onMouseLeave={handleMouseUp}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                data-testid={`compressed-image-container-${file.id}`}
              >
                {file.status !== 'completed' && (
                  <div className="text-center p-4" data-testid={`compressed-placeholder-${file.id}`}>
                    <i className="fas fa-compress-alt text-muted-foreground text-2xl mb-2"></i>
                    <p className="text-sm text-muted-foreground">
                      {file.status === 'pending' && 'Ready to compress'}
                      {file.status === 'compressing' && 'Compressing...'}
                      {file.status === 'error' && 'Compression failed'}
                    </p>
                  </div>
                )}

                {compressedLoading && file.status === 'completed' && (
                  <Skeleton className="w-full h-full" data-testid={`compressed-loading-${file.id}`} />
                )}
                
                {compressedError && (
                  <div className="text-center p-4" data-testid={`compressed-error-${file.id}`}>
                    <i className="fas fa-exclamation-triangle text-destructive text-2xl mb-2"></i>
                    <p className="text-sm text-muted-foreground">{compressedError}</p>
                  </div>
                )}
                
                {compressedImageUrl && !compressedError && file.status === 'completed' && (
                  <img
                    ref={compressedImageRef}
                    src={compressedImageUrl}
                    alt={`${file.name} compressed`}
                    className="max-w-full max-h-full object-contain"
                    style={getImageStyle()}
                    onLoad={handleCompressedImageLoad}
                    onError={handleCompressedImageError}
                    data-testid={`img-compressed-${file.id}`}
                    draggable={false}
                  />
                )}

                {/* Info overlay for compressed */}
                {showInfoOverlay && compressedDimensions && file.compressedSize && (
                  <div className="absolute bottom-2 left-2 bg-black/75 text-white p-2 rounded text-xs space-y-1" data-testid={`compressed-info-${file.id}`}>
                    <div>Size: {formatFileSize(file.compressedSize)}</div>
                    <div>Dimensions: {compressedDimensions.width} × {compressedDimensions.height}</div>
                    <div>Format: JPEG</div>
                    <div className="text-green-400">-{compressionPercentage}% smaller</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Compression Stats */}
          {file.status === 'completed' && file.compressedSize && (
            <div className="p-4 bg-muted/50 border-t" data-testid={`compression-stats-${file.id}`}>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-center">
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Space Saved</div>
                  <div className="text-lg font-semibold text-green-600" data-testid={`text-space-saved-${file.id}`}>
                    {formatFileSize(spaceSaved)}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Compression</div>
                  <div className="text-lg font-semibold text-blue-600" data-testid={`text-compression-ratio-${file.id}`}>
                    {compressionPercentage}% smaller
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium text-muted-foreground">Quality</div>
                  <div className="text-lg font-semibold text-purple-600" data-testid={`text-quality-${file.id}`}>
                    {file.compressionOptions?.quality || 'N/A'}%
                  </div>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

// Modal version for full-screen preview
export function ImagePreviewModal({ file, onDownload, children }: ImagePreviewProps & { children: React.ReactNode }) {
  return (
    <Dialog>
      <DialogTrigger asChild data-testid={`button-open-preview-modal-${file.id}`}>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-7xl w-full h-[90vh] overflow-y-auto" data-testid={`modal-image-preview-${file.id}`}>
        <DialogHeader>
          <DialogTitle>Image Preview: {file.name}</DialogTitle>
        </DialogHeader>
        <ImagePreview file={file} onDownload={onDownload} />
      </DialogContent>
    </Dialog>
  );
}