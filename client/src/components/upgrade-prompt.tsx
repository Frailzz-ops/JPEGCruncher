import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Crown, 
  Zap, 
  X, 
  AlertTriangle, 
  CheckCircle,
  Star,
  Infinity
} from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { formatFileSize } from "@/lib/file-utils";
import { Link } from "wouter";

interface UpgradePromptProps {
  reason?: string;
  onClose?: () => void;
  compact?: boolean;
  variant?: 'card' | 'alert' | 'inline';
}

export function UpgradePrompt({ 
  reason, 
  onClose, 
  compact = false,
  variant = 'card'
}: UpgradePromptProps) {
  const {
    usageStats,
    planLimits,
    isPremium,
    isOverLimit,
    isNearLimit,
    remainingImages,
    startCheckout,
    isStartingCheckout,
  } = useSubscription();

  // Don't show if user is already premium
  if (isPremium) return null;

  const features = [
    { name: "Unlimited daily compression", icon: Infinity, current: `${planLimits.maxImagesPerDay}/day`, premium: "Unlimited" },
    { name: "Larger file uploads", icon: Star, current: "10MB max", premium: "50MB max" },
    { name: "Batch processing", icon: CheckCircle, current: "10 files/batch", premium: "100 files/batch" },
    { name: "Priority processing", icon: Zap, current: "Standard", premium: "Priority" },
    { name: "Advanced settings", icon: Crown, current: "Basic", premium: "Advanced" },
  ];

  if (variant === 'alert') {
    return (
      <Alert className="border-primary/20 bg-primary/5" data-testid="alert-upgrade-prompt">
        <Crown className="h-4 w-4 text-primary" />
        <AlertDescription className="flex items-center justify-between">
          <div>
            <strong>Upgrade to Premium</strong>
            {reason && <div className="text-sm text-muted-foreground mt-1">{reason}</div>}
          </div>
          <div className="flex items-center space-x-2">
            <Button size="sm" onClick={startCheckout} disabled={isStartingCheckout} data-testid="button-upgrade-alert">
              <Zap className="w-3 h-3 mr-1" />
              Upgrade
            </Button>
            {onClose && (
              <Button variant="ghost" size="sm" onClick={onClose} data-testid="button-close-alert">
                <X className="w-3 h-3" />
              </Button>
            )}
          </div>
        </AlertDescription>
      </Alert>
    );
  }

  if (variant === 'inline') {
    return (
      <div className="flex items-center justify-between p-3 bg-primary/5 border border-primary/20 rounded-md" data-testid="inline-upgrade-prompt">
        <div className="flex items-center space-x-2">
          <Crown className="w-4 h-4 text-primary" />
          <div className="text-sm">
            <div className="font-medium">Upgrade to Premium</div>
            {reason && <div className="text-muted-foreground">{reason}</div>}
          </div>
        </div>
        <Button size="sm" onClick={startCheckout} disabled={isStartingCheckout} data-testid="button-upgrade-inline">
          {isStartingCheckout ? "Processing..." : "Upgrade"}
        </Button>
      </div>
    );
  }

  return (
    <Card className="border-primary/20 shadow-md" data-testid="card-upgrade-prompt">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Crown className="w-6 h-6 text-primary" />
            <div>
              <CardTitle className="text-xl">Upgrade to Premium</CardTitle>
              <CardDescription>Unlock unlimited compression and advanced features</CardDescription>
            </div>
          </div>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose} data-testid="button-close-card">
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Current Usage Alert */}
        {(isOverLimit || isNearLimit) && usageStats && (
          <Alert 
            className={`${isOverLimit ? 'border-destructive/20 bg-destructive/5' : 'border-yellow-200 bg-yellow-50'}`}
            data-testid="alert-usage-status"
          >
            <AlertTriangle className={`h-4 w-4 ${isOverLimit ? 'text-destructive' : 'text-yellow-600'}`} />
            <AlertDescription>
              {isOverLimit 
                ? `You've reached your daily limit of ${planLimits.maxImagesPerDay} images.`
                : `You've used ${usageStats.imagesCompressedToday} of ${planLimits.maxImagesPerDay} daily images.`
              }
              {remainingImages > 0 && !isOverLimit && (
                <> Only {remainingImages} remaining today.</>
              )}
            </AlertDescription>
          </Alert>
        )}

        {/* Reason for upgrade */}
        {reason && (
          <div className="p-3 bg-muted rounded-md">
            <div className="text-sm font-medium text-foreground mb-1">Why upgrade now?</div>
            <div className="text-sm text-muted-foreground">{reason}</div>
          </div>
        )}

        {/* Feature Comparison */}
        {!compact && (
          <div className="space-y-3">
            <div className="text-sm font-medium text-foreground">Premium Features:</div>
            <div className="space-y-2">
              {features.map((feature, index) => (
                <div key={index} className="flex items-center justify-between text-sm">
                  <div className="flex items-center space-x-2">
                    <feature.icon className="w-4 h-4 text-primary" />
                    <span>{feature.name}</span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant="outline" className="text-xs">{feature.current}</Badge>
                    <span className="text-muted-foreground">→</span>
                    <Badge className="text-xs bg-primary text-primary-foreground">{feature.premium}</Badge>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pricing */}
        <div className="p-3 bg-primary/5 rounded-md">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-lg font-bold text-primary">$9.99/month</div>
              <div className="text-sm text-muted-foreground">Cancel anytime</div>
            </div>
            <Badge className="bg-green-100 text-green-800 border-green-200">
              Save 80% vs per-image pricing
            </Badge>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-2 pt-2">
          <Button 
            className="flex-1" 
            onClick={startCheckout}
            disabled={isStartingCheckout}
            data-testid="button-upgrade-primary"
          >
            {isStartingCheckout ? (
              <>
                <div className="animate-spin w-4 h-4 border-2 border-background border-t-transparent rounded-full mr-2" />
                Processing...
              </>
            ) : (
              <>
                <Zap className="w-4 h-4 mr-2" />
                Upgrade Now
              </>
            )}
          </Button>
          <Link href="/pricing">
            <Button variant="outline" data-testid="button-compare-plans">
              Compare Plans
            </Button>
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}

// Specific upgrade prompts for different scenarios
export function LimitReachedPrompt({ onClose }: { onClose?: () => void }) {
  return (
    <UpgradePrompt 
      reason="You've reached your daily limit. Upgrade for unlimited compression."
      onClose={onClose}
      variant="alert"
    />
  );
}

export function FileSizeLimitPrompt({ fileSize }: { fileSize: number }) {
  return (
    <UpgradePrompt 
      reason={`File size ${formatFileSize(fileSize)} exceeds the 10MB limit. Premium users can upload files up to 50MB.`}
      variant="alert"
    />
  );
}

export function BatchSizeLimitPrompt({ batchSize }: { batchSize: number }) {
  return (
    <UpgradePrompt 
      reason={`You're trying to compress ${batchSize} files at once. Free users can compress up to 10 files per batch.`}
      variant="alert"
    />
  );
}

export function NearLimitPrompt() {
  const { isNearLimit, usageStats, planLimits } = useSubscription();
  
  if (!isNearLimit || !usageStats) return null;
  
  const remaining = planLimits.maxImagesPerDay - usageStats.imagesCompressedToday;
  
  return (
    <UpgradePrompt 
      reason={`You have only ${remaining} compressions left today. Upgrade for unlimited access.`}
      variant="inline"
    />
  );
}