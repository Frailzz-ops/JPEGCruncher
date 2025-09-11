interface CompressionSettingsProps {
  quality: number;
  onQualityChange: (quality: number) => void;
}

export function CompressionSettings({ quality, onQualityChange }: CompressionSettingsProps) {
  const presets = [
    { label: 'Web', value: 60 },
    { label: 'Balanced', value: 80 },
    { label: 'High Quality', value: 95 },
  ];

  const handlePresetClick = (value: number) => {
    onQualityChange(value);
  };

  return (
    <div className="mb-8">
      <div className="bg-card rounded-lg border border-border p-6 shadow-sm">
        <h3 className="text-lg font-semibold text-foreground mb-4">Compression Settings</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-foreground mb-3">Quality Level</label>
            <div className="space-y-3">
              <input
                type="range"
                min="10"
                max="100"
                value={quality}
                onChange={(e) => onQualityChange(parseInt(e.target.value))}
                className="w-full h-2 bg-muted rounded-lg appearance-none cursor-pointer slider"
                data-testid="input-quality-slider"
              />
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Lower Quality (Smaller Files)</span>
                <span className="font-medium text-primary" data-testid="text-quality-value">
                  {quality}%
                </span>
                <span>Higher Quality (Larger Files)</span>
              </div>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-foreground mb-3">Quick Presets</label>
            <div className="grid grid-cols-3 gap-2">
              {presets.map((preset) => (
                <button
                  key={preset.value}
                  onClick={() => handlePresetClick(preset.value)}
                  className={`
                    px-3 py-2 text-sm border rounded-md transition-colors
                    ${quality === preset.value
                      ? 'bg-primary text-primary-foreground border-primary'
                      : 'border-border hover:border-primary hover:text-primary'
                    }
                  `}
                  data-testid={`button-preset-${preset.label.toLowerCase().replace(' ', '-')}`}
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
