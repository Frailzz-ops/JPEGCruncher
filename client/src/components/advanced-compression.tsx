import { type CompressionOptions } from "@shared/schema";

interface AdvancedCompressionProps {
  options: Omit<CompressionOptions, 'quality'>;
  onOptionsChange: (options: Omit<CompressionOptions, 'quality'>) => void;
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function AdvancedCompression({ 
  options, 
  onOptionsChange,
  isCollapsed = true,
  onToggleCollapse 
}: AdvancedCompressionProps) {
  const handleOptionChange = (key: keyof typeof options, value: boolean) => {
    onOptionsChange({
      ...options,
      [key]: value,
    });
  };

  return (
    <div className="mb-8">
      <div className="bg-card rounded-lg border border-border shadow-sm">
        <div 
          className="p-4 cursor-pointer flex items-center justify-between"
          onClick={onToggleCollapse}
          data-testid="button-toggle-advanced"
        >
          <h3 className="text-lg font-semibold text-foreground flex items-center">
            <i className="fas fa-cog mr-2 text-primary"></i>
            Advanced Compression Options
          </h3>
          <i className={`fas fa-chevron-${isCollapsed ? 'down' : 'up'} text-muted-foreground transition-transform`}></i>
        </div>
        
        {!isCollapsed && (
          <div className="px-6 pb-6 border-t border-border">
            <div className="pt-4 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={options.progressive}
                      onChange={(e) => handleOptionChange('progressive', e.target.checked)}
                      className="rounded border-border"
                      data-testid="checkbox-progressive"
                    />
                    <div>
                      <span className="text-sm font-medium text-foreground">Progressive JPEG</span>
                      <p className="text-xs text-muted-foreground">
                        Images load progressively for better web experience
                      </p>
                    </div>
                  </label>
                </div>
                
                <div className="space-y-3">
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={options.removeMetadata}
                      onChange={(e) => handleOptionChange('removeMetadata', e.target.checked)}
                      className="rounded border-border"
                      data-testid="checkbox-remove-metadata"
                    />
                    <div>
                      <span className="text-sm font-medium text-foreground">Remove Metadata</span>
                      <p className="text-xs text-muted-foreground">
                        Strip EXIF data (location, camera info) for privacy
                      </p>
                    </div>
                  </label>
                </div>
                
                <div className="space-y-3">
                  <label className="flex items-center space-x-3">
                    <input
                      type="checkbox"
                      checked={options.optimizeHuffman}
                      onChange={(e) => handleOptionChange('optimizeHuffman', e.target.checked)}
                      className="rounded border-border"
                      data-testid="checkbox-optimize-huffman"
                    />
                    <div>
                      <span className="text-sm font-medium text-foreground">Huffman Optimization</span>
                      <p className="text-xs text-muted-foreground">
                        Better compression algorithm for smaller files
                      </p>
                    </div>
                  </label>
                </div>
              </div>
              
              <div className="bg-muted/50 rounded-lg p-4">
                <div className="flex items-start space-x-3">
                  <i className="fas fa-info-circle text-primary mt-0.5"></i>
                  <div className="text-sm text-muted-foreground">
                    <p className="font-medium text-foreground mb-1">Advanced Options Info:</p>
                    <ul className="space-y-1 text-xs">
                      <li>• Progressive JPEG: Images load progressively, better user experience on slow connections</li>
                      <li>• Metadata removal: Strips EXIF data including location, camera settings, and timestamps</li>
                      <li>• Huffman optimization: Advanced compression algorithm for better quality-to-size ratio</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}