import { useState, useEffect } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Settings, Save, RotateCcw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { getSessionId } from "@/lib/session";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { UserSetting, CompressionOptions } from "@shared/schema";

interface SettingsPanelProps {
  className?: string;
  onSettingsChange?: (settings: CompressionOptions) => void;
}

export function SettingsPanel({ className, onSettingsChange }: SettingsPanelProps) {
  const { toast } = useToast();
  const sessionId = getSessionId();

  // Default compression options
  const defaultOptions: CompressionOptions = {
    quality: 80,
    progressive: false,
    removeMetadata: true,
    optimizeHuffman: true,
  };

  const [settings, setSettings] = useState<CompressionOptions>(defaultOptions);
  const [maxConcurrentJobs, setMaxConcurrentJobs] = useState(4);

  // Fetch user settings
  const { data: userSettings, isLoading } = useQuery<UserSetting>({
    queryKey: ['/api/settings', sessionId],
    enabled: !!sessionId,
    retry: false, // Don't retry on 404 for new users
  });

  // Update local state when settings are loaded
  useEffect(() => {
    if (userSettings) {
      setSettings(userSettings.defaultCompressionOptions);
      setMaxConcurrentJobs(userSettings.maxConcurrentJobs || 4);
    }
  }, [userSettings]);

  // Save settings mutation
  const saveSettingsMutation = useMutation({
    mutationFn: async (data: { defaultCompressionOptions: CompressionOptions; maxConcurrentJobs: number }) => {
      const settingsData = {
        sessionId,
        defaultCompressionOptions: data.defaultCompressionOptions,
        maxConcurrentJobs: data.maxConcurrentJobs,
      };

      if (userSettings) {
        // Update existing settings
        return apiRequest('PUT', `/api/settings/${sessionId}`, settingsData);
      } else {
        // Create new settings
        return apiRequest('POST', '/api/settings', settingsData);
      }
    },
    onSuccess: () => {
      toast({
        title: "Settings saved",
        description: "Your compression preferences have been saved.",
      });
      // Invalidate the settings query to refetch
      queryClient.invalidateQueries({ queryKey: ['/api/settings', sessionId] });
      // Notify parent about settings change
      onSettingsChange?.(settings);
    },
    onError: () => {
      toast({
        title: "Error saving settings",
        description: "Failed to save your preferences. Please try again.",
        variant: "destructive",
      });
    },
  });

  const handleSaveSettings = () => {
    saveSettingsMutation.mutate({
      defaultCompressionOptions: settings,
      maxConcurrentJobs,
    });
  };

  const handleResetSettings = () => {
    setSettings(defaultOptions);
    setMaxConcurrentJobs(4);
    onSettingsChange?.(defaultOptions);
  };

  const updateSetting = <K extends keyof CompressionOptions>(
    key: K,
    value: CompressionOptions[K]
  ) => {
    const newSettings = { ...settings, [key]: value };
    setSettings(newSettings);
    onSettingsChange?.(newSettings);
  };

  if (isLoading) {
    return (
      <Card className={className}>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Compression Settings
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-center py-8 text-gray-500 dark:text-gray-400">
            Loading settings...
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className={className}>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Settings className="h-5 w-5" />
          Compression Settings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Quality Setting */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <Label htmlFor="quality-slider">Quality</Label>
            <span className="text-sm font-medium" data-testid="text-quality-value">{settings.quality}%</span>
          </div>
          <Slider
            id="quality-slider"
            min={10}
            max={100}
            step={5}
            value={[settings.quality]}
            onValueChange={(value) => updateSetting('quality', value[0])}
            className="w-full"
            data-testid="slider-quality"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Higher quality = larger file size, lower quality = smaller file size
          </p>
        </div>

        {/* Progressive JPEG */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label htmlFor="progressive-switch">Progressive JPEG</Label>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Loads images progressively for better user experience
            </p>
          </div>
          <Switch
            id="progressive-switch"
            checked={settings.progressive}
            onCheckedChange={(checked) => updateSetting('progressive', checked)}
            data-testid="switch-progressive"
          />
        </div>

        {/* Remove Metadata */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label htmlFor="metadata-switch">Remove Metadata</Label>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Removes EXIF data to reduce file size
            </p>
          </div>
          <Switch
            id="metadata-switch"
            checked={settings.removeMetadata}
            onCheckedChange={(checked) => updateSetting('removeMetadata', checked)}
            data-testid="switch-metadata"
          />
        </div>

        {/* Optimize Huffman */}
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <Label htmlFor="huffman-switch">Optimize Huffman Tables</Label>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Further optimizes compression for smaller files
            </p>
          </div>
          <Switch
            id="huffman-switch"
            checked={settings.optimizeHuffman}
            onCheckedChange={(checked) => updateSetting('optimizeHuffman', checked)}
            data-testid="switch-huffman"
          />
        </div>

        {/* Max Concurrent Jobs */}
        <div className="space-y-3">
          <Label htmlFor="concurrent-jobs">Max Concurrent Compressions</Label>
          <Input
            id="concurrent-jobs"
            type="number"
            min={1}
            max={8}
            value={maxConcurrentJobs}
            onChange={(e) => setMaxConcurrentJobs(Math.max(1, Math.min(8, parseInt(e.target.value) || 1)))}
            className="w-full"
            data-testid="input-concurrent-jobs"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Number of images to compress simultaneously (1-8)
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2 pt-4">
          <Button
            onClick={handleSaveSettings}
            disabled={saveSettingsMutation.isPending}
            className="flex-1"
            data-testid="button-save-settings"
          >
            <Save className="h-4 w-4 mr-2" />
            {saveSettingsMutation.isPending ? 'Saving...' : 'Save Settings'}
          </Button>
          <Button
            onClick={handleResetSettings}
            variant="outline"
            data-testid="button-reset-settings"
          >
            <RotateCcw className="h-4 w-4 mr-2" />
            Reset
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}