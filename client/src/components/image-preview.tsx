import { useState, useEffect, useRef, useCallback } from "react";
import { type CompressedImage } from "@shared/schema";
import { formatFileSize } from "@/lib/file-utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ZoomIn, ZoomOut, RotateCw, Download, X, Info, TriangleAlert, Layers, Maximize2, SplitSquareHorizontal, Eye, BarChart3, Gauge, Monitor } from "lucide-react";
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

type ComparisonMode = 'side-by-side' | 'overlay' | 'split';

interface QualityMetrics {
  estimatedQuality: number;
  compressionEfficiency: 'excellent' | 'good' | 'fair' | 'poor';
  visualQualityScore: number;
  fileOptimization: number;
}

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
  const [comparisonMode, setComparisonMode] = useState<ComparisonMode>('side-by-side');
  const [splitPosition, setSplitPosition] = useState(50); // for split view
  const [showQualityMetrics, setShowQualityMetrics] = useState(true);
  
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
    } else if (file.status === 'completed') {
      // If compression is completed but no blob available, stop loading
      setCompressedLoading(false);
      setCompressedError("No compressed image available");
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
  }, [file.originalFile, file.compressedBlob, file.thumbnailUrl, file.status]);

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

  // Zoom to fit function
  const zoomToFit = useCallback(() => {
    if (!originalContainerRef.current || !originalImageRef.current) return;
    
    const container = originalContainerRef.current;
    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    
    if (originalDimensions) {
      const scaleX = containerWidth / originalDimensions.width;
      const scaleY = containerHeight / originalDimensions.height;
      const scale = Math.min(scaleX, scaleY, 1); // Don't zoom in beyond 100%
      
      setViewState({
        scale: Math.max(scale, MIN_ZOOM),
        offsetX: 0,
        offsetY: 0,
      });
    }
  }, [originalDimensions]);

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

  // Quality assessment functions
  const getQualityMetrics = useCallback((): QualityMetrics => {
    const quality = file.compressionOptions?.quality || 85;
    const compressionRatio = compressionPercentage;
    
    // Estimate visual quality based on JPEG quality setting
    let visualQualityScore = quality;
    if (compressionRatio > 70) visualQualityScore -= 10;
    if (compressionRatio > 80) visualQualityScore -= 10;
    
    // Determine compression efficiency
    let compressionEfficiency: QualityMetrics['compressionEfficiency'] = 'good';
    if (compressionRatio >= 60 && quality >= 70) compressionEfficiency = 'excellent';
    else if (compressionRatio >= 40 && quality >= 60) compressionEfficiency = 'good';
    else if (compressionRatio >= 20) compressionEfficiency = 'fair';
    else compressionEfficiency = 'poor';
    
    // File optimization score (balance between size reduction and quality)
    const fileOptimization = Math.round((compressionRatio * 0.6) + (quality * 0.4));
    
    return {
      estimatedQuality: quality,
      compressionEfficiency,
      visualQualityScore,
      fileOptimization
    };
  }, [file.compressionOptions?.quality, compressionPercentage]);

  // Get color coding for savings
  const getSavingsColor = (percentage: number) => {
    if (percentage >= 50) return 'text-green-600';
    if (percentage >= 25) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Get efficiency badge color
  const getEfficiencyColor = (efficiency: QualityMetrics['compressionEfficiency']) => {
    switch (efficiency) {
      case 'excellent': return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case 'good': return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'fair': return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case 'poor': return 'bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200';
    }
  };

  const qualityMetrics = getQualityMetrics();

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
                <Info className="h-4 w-4" />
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
          {/* Enhanced Controls */}
          <div className="flex flex-col space-y-3 p-4 border-b bg-muted/50">
            {/* Zoom Controls */}
            <div className="flex items-center justify-center space-x-2">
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
              <span className="text-sm font-medium min-w-16 text-center px-2 py-1 bg-background border rounded" data-testid={`text-zoom-level-${file.id}`}>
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
                onClick={zoomToFit}
                data-testid={`button-zoom-fit-${file.id}`}
                title="Zoom to fit"
              >
                <Maximize2 className="h-4 w-4" />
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
            
            {/* Comparison Mode Controls */}
            <div className="flex items-center justify-center space-x-2">
              <span className="text-xs font-medium text-muted-foreground">View:</span>
              <Button
                variant={comparisonMode === 'side-by-side' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setComparisonMode('side-by-side')}
                data-testid={`button-mode-side-by-side-${file.id}`}
                title="Side by side comparison"
              >
                <SplitSquareHorizontal className="h-4 w-4" />
              </Button>
              <Button
                variant={comparisonMode === 'overlay' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setComparisonMode('overlay')}
                data-testid={`button-mode-overlay-${file.id}`}
                title="Overlay comparison"
              >
                <Eye className="h-4 w-4" />
              </Button>
              <Button
                variant={comparisonMode === 'split' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setComparisonMode('split')}
                data-testid={`button-mode-split-${file.id}`}
                title="Split view comparison"
              >
                <Monitor className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowQualityMetrics(!showQualityMetrics)}
                data-testid={`button-toggle-quality-${file.id}`}
                title={showQualityMetrics ? "Hide quality metrics" : "Show quality metrics"}
              >
                <BarChart3 className="h-4 w-4" />
              </Button>
            </div>
          </div>

          {/* Quality Metrics Panel */}
          {showQualityMetrics && file.status === 'completed' && file.compressedSize && (
            <div className="p-4 bg-gradient-to-r from-muted/30 to-muted/50 border-b" data-testid={`quality-metrics-${file.id}`}>
              <div className="flex items-center gap-2 mb-3">
                <Gauge className="h-4 w-4 text-primary" />
                <span className="text-sm font-semibold">Quality Assessment</span>
                <span className={cn("px-2 py-1 rounded-full text-xs font-medium", getEfficiencyColor(qualityMetrics.compressionEfficiency))}>
                  {qualityMetrics.compressionEfficiency}
                </span>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-center">
                <div className="bg-background/50 p-2 rounded">
                  <div className="text-xs text-muted-foreground">Visual Quality</div>
                  <div className="font-semibold text-purple-600" data-testid={`text-visual-quality-${file.id}`}>
                    {Math.round(qualityMetrics.visualQualityScore)}%
                  </div>
                </div>
                <div className="bg-background/50 p-2 rounded">
                  <div className="text-xs text-muted-foreground">JPEG Quality</div>
                  <div className="font-semibold text-blue-600" data-testid={`text-jpeg-quality-${file.id}`}>
                    {qualityMetrics.estimatedQuality}%
                  </div>
                </div>
                <div className="bg-background/50 p-2 rounded">
                  <div className="text-xs text-muted-foreground">Optimization</div>
                  <div className="font-semibold text-indigo-600" data-testid={`text-optimization-score-${file.id}`}>
                    {qualityMetrics.fileOptimization}%
                  </div>
                </div>
                <div className="bg-background/50 p-2 rounded">
                  <div className="text-xs text-muted-foreground">Savings</div>
                  <div className={cn("font-semibold", getSavingsColor(compressionPercentage))} data-testid={`text-savings-colored-${file.id}`}>
                    {compressionPercentage}%
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Image Comparison */}
          {/* Split View Slider */}
          {comparisonMode === 'split' && (
            <div className="p-2 bg-muted/30 border-b flex items-center gap-3" data-testid={`split-view-controls-${file.id}`}>
              <span className="text-xs font-medium text-muted-foreground">Split:</span>
              <input
                type="range"
                min="10"
                max="90"
                value={splitPosition}
                onChange={(e) => setSplitPosition(Number(e.target.value))}
                className="flex-1 slider"
                data-testid={`slider-split-position-${file.id}`}
              />
              <span className="text-xs font-medium min-w-10 text-center" data-testid={`text-split-position-${file.id}`}>
                {splitPosition}%
              </span>
            </div>
          )}

          <div className={cn(
            comparisonMode === 'side-by-side' ? "grid grid-cols-1 lg:grid-cols-2" : "relative"
          )} data-testid={`image-comparison-${file.id}`}>
            {/* Original Image */}
            <div className={cn(
              "relative",
              comparisonMode === 'side-by-side' ? "border-r-0 lg:border-r border-border" : "absolute inset-0 z-10",
              comparisonMode === 'overlay' && "opacity-50 hover:opacity-100 transition-opacity",
              comparisonMode === 'split' && "overflow-hidden"
            )} 
            style={comparisonMode === 'split' ? { clipPath: `inset(0 ${100 - splitPosition}% 0 0)` } : {}}
            data-testid={`original-section-${file.id}`}>
              <div className={cn(
                "absolute top-2 left-2 z-10 bg-black/75 text-white px-2 py-1 rounded text-xs font-medium",
                comparisonMode === 'split' && splitPosition < 25 && "opacity-0"
              )}>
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
                    <TriangleAlert className="h-6 w-6 text-destructive mb-2" />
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

                {/* Enhanced info overlay for original */}
                {showInfoOverlay && originalDimensions && (
                  <div className={cn(
                    "absolute bottom-2 left-2 bg-black/80 backdrop-blur-sm text-white p-3 rounded-lg text-xs space-y-1",
                    comparisonMode === 'split' && splitPosition < 30 && "opacity-0 pointer-events-none"
                  )} data-testid={`original-info-${file.id}`}>
                    <div className="font-semibold text-blue-300">Original</div>
                    <div>Size: {formatFileSize(file.originalSize)}</div>
                    <div>Dimensions: {originalDimensions.width} × {originalDimensions.height}</div>
                    {file.originalFormat && (
                      <div>Format: {file.originalFormat.toUpperCase()}</div>
                    )}
                    <div>Color Depth: 24-bit</div>
                  </div>
                )}
              </div>
            </div>

            {/* Compressed Image */}
            <div className={cn(
              "relative",
              comparisonMode === 'overlay' ? "absolute inset-0 z-20" : "",
              comparisonMode === 'split' ? "absolute inset-0 z-20 overflow-hidden" : ""
            )}
            style={comparisonMode === 'split' ? { clipPath: `inset(0 0 0 ${splitPosition}%)` } : {}}
            data-testid={`compressed-section-${file.id}`}>
              <div className={cn(
                "absolute top-2 z-10 bg-black/75 text-white px-2 py-1 rounded text-xs font-medium",
                comparisonMode === 'split' ? "right-2" : "left-2",
                comparisonMode === 'split' && splitPosition > 75 && "opacity-0"
              )}>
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
                    <Layers className="h-6 w-6 text-muted-foreground mb-2" />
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
                    <TriangleAlert className="h-6 w-6 text-destructive mb-2" />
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

                {/* Enhanced info overlay for compressed */}
                {showInfoOverlay && compressedDimensions && file.compressedSize && (
                  <div className={cn(
                    "absolute bottom-2 bg-black/80 backdrop-blur-sm text-white p-3 rounded-lg text-xs space-y-1",
                    comparisonMode === 'split' ? "right-2" : "left-2",
                    comparisonMode === 'split' && splitPosition > 70 && "opacity-0 pointer-events-none"
                  )} data-testid={`compressed-info-${file.id}`}>
                    <div className="font-semibold text-green-300">Compressed</div>
                    <div>Size: {formatFileSize(file.compressedSize)}</div>
                    <div>Dimensions: {compressedDimensions.width} × {compressedDimensions.height}</div>
                    <div>Format: JPEG</div>
                    <div>Quality: {file.compressionOptions?.quality}%</div>
                    <div className="text-green-400 font-semibold">-{compressionPercentage}% smaller</div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Enhanced Compression Stats */}
          {file.status === 'completed' && file.compressedSize && (
            <div className="p-4 bg-muted/50 border-t" data-testid={`compression-stats-${file.id}`}>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-center">
                <div className="bg-background/50 p-3 rounded">
                  <div className="text-sm font-medium text-muted-foreground mb-1">Space Saved</div>
                  <div className={cn("text-lg font-semibold", getSavingsColor(compressionPercentage))} data-testid={`text-space-saved-${file.id}`}>
                    {formatFileSize(spaceSaved)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {formatFileSize(file.originalSize)} → {formatFileSize(file.compressedSize)}
                  </div>
                </div>
                <div className="bg-background/50 p-3 rounded">
                  <div className="text-sm font-medium text-muted-foreground mb-1">Compression</div>
                  <div className={cn("text-lg font-semibold", getSavingsColor(compressionPercentage))} data-testid={`text-compression-ratio-${file.id}`}>
                    {compressionPercentage}% smaller
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {(100 - compressionPercentage).toFixed(1)}% of original
                  </div>
                </div>
                <div className="bg-background/50 p-3 rounded">
                  <div className="text-sm font-medium text-muted-foreground mb-1">Format</div>
                  <div className="text-lg font-semibold text-purple-600" data-testid={`text-format-conversion-${file.id}`}>
                    {file.wasConverted ? `${file.originalFormat?.toUpperCase()} → JPEG` : 'JPEG'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {originalDimensions ? `${originalDimensions.width}×${originalDimensions.height}` : 'Loading...'}
                  </div>
                </div>
                <div className="bg-background/50 p-3 rounded">
                  <div className="text-sm font-medium text-muted-foreground mb-1">Settings</div>
                  <div className="text-lg font-semibold text-indigo-600" data-testid={`text-quality-settings-${file.id}`}>
                    Q{file.compressionOptions?.quality || 'N/A'}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {file.compressionOptions?.progressive ? 'Progressive' : 'Baseline'}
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
  const [open, setOpen] = useState(false);

  const handleClose = () => {
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild data-testid={`button-open-preview-modal-${file.id}`}>
        {children}
      </DialogTrigger>
      <DialogContent className="max-w-7xl w-full h-[90vh] overflow-y-auto" data-testid={`modal-image-preview-${file.id}`}>
        <DialogHeader>
          <DialogTitle>Image Preview: {file.name}</DialogTitle>
        </DialogHeader>
        <ImagePreview file={file} onDownload={onDownload} onClose={handleClose} />
      </DialogContent>
    </Dialog>
  );
}