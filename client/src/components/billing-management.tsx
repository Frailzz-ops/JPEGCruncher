import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from "@/components/ui/dialog";
import { 
  Crown, 
  Calendar, 
  CreditCard, 
  BarChart3, 
  Settings, 
  ExternalLink,
  Zap,
  AlertTriangle 
} from "lucide-react";
import { useSubscription } from "@/hooks/useSubscription";
import { formatFileSize } from "@/lib/file-utils";
import { Link } from "wouter";

interface BillingManagementProps {
  compact?: boolean;
}

export function BillingManagement({ compact = false }: BillingManagementProps) {
  const {
    subscription,
    usageStats,
    planLimits,
    isPremium,
    isFreeTier,
    isOverLimit,
    isNearLimit,
    remainingImages,
    usagePercentage,
    startCheckout,
    openBillingPortal,
    syncSubscription,
    isStartingCheckout,
    isOpeningBillingPortal,
    isSyncingSubscription,
  } = useSubscription();

  if (compact) {
    return (
      <div className="flex items-center space-x-2">
        <Badge 
          variant={isPremium ? "default" : "secondary"}
          className={isPremium ? "bg-primary text-primary-foreground" : ""}
          data-testid={`badge-plan-${isPremium ? 'premium' : 'free'}`}
        >
          {isPremium && <Crown className="w-3 h-3 mr-1" />}
          {isPremium ? "Premium" : "Free"}
        </Badge>
        
        {isFreeTier && (
          <div className="text-sm text-muted-foreground" data-testid="text-usage-remaining">
            {remainingImages === Infinity ? "Unlimited" : `${remainingImages} remaining`}
          </div>
        )}
        
        <Dialog>
          <DialogTrigger asChild>
            <Button variant="outline" size="sm" data-testid="button-manage-billing">
              <Settings className="w-4 h-4 mr-1" />
              Billing
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Billing Management</DialogTitle>
              <DialogDescription>
                Manage your subscription and view usage statistics
              </DialogDescription>
            </DialogHeader>
            <BillingContent />
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return <BillingContent />;
}

function BillingContent() {
  const {
    subscription,
    usageStats,
    planLimits,
    isPremium,
    isFreeTier,
    isOverLimit,
    isNearLimit,
    remainingImages,
    usagePercentage,
    startCheckout,
    openBillingPortal,
    syncSubscription,
    isStartingCheckout,
    isOpeningBillingPortal,
    isSyncingSubscription,
  } = useSubscription();

  return (
    <div className="space-y-6">
      {/* Current Plan */}
      <Card data-testid="card-current-plan">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <CardTitle className="text-lg">Current Plan</CardTitle>
              {isPremium && <Crown className="w-5 h-5 text-primary" />}
            </div>
            <Badge 
              variant={isPremium ? "default" : "secondary"}
              className={isPremium ? "bg-primary text-primary-foreground" : ""}
            >
              {isPremium ? "Premium" : "Free"}
            </Badge>
          </div>
          <CardDescription>
            {isPremium 
              ? "Unlimited compression with advanced features"
              : "Basic compression with daily limits"
            }
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Subscription Details */}
          {subscription && isPremium && (
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="font-medium text-foreground">Status</div>
                <div className="text-muted-foreground capitalize">
                  {subscription.status}
                </div>
              </div>
              {subscription.currentPeriodEnd && (
                <div>
                  <div className="font-medium text-foreground">Next Billing</div>
                  <div className="text-muted-foreground">
                    {new Date(subscription.currentPeriodEnd).toLocaleDateString()}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Plan Features */}
          <div className="grid grid-cols-1 gap-2 text-sm">
            <div className="flex justify-between">
              <span>Images per day:</span>
              <span className="font-medium">
                {planLimits.maxImagesPerDay === Infinity ? "Unlimited" : planLimits.maxImagesPerDay}
              </span>
            </div>
            <div className="flex justify-between">
              <span>Max file size:</span>
              <span className="font-medium">{formatFileSize(planLimits.maxFileSize)}</span>
            </div>
            <div className="flex justify-between">
              <span>Batch size:</span>
              <span className="font-medium">{planLimits.maxBatchSize} files</span>
            </div>
            <div className="flex justify-between">
              <span>Concurrent jobs:</span>
              <span className="font-medium">{planLimits.maxConcurrentJobs}</span>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-2 pt-2">
            {isFreeTier ? (
              <>
                <Button 
                  onClick={startCheckout}
                  disabled={isStartingCheckout}
                  className="flex-1"
                  data-testid="button-upgrade-to-premium"
                >
                  {isStartingCheckout ? (
                    <>
                      <div className="animate-spin w-4 h-4 border-2 border-background border-t-transparent rounded-full mr-2" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4 mr-2" />
                      Upgrade to Premium
                    </>
                  )}
                </Button>
                <Button 
                  onClick={syncSubscription}
                  disabled={isSyncingSubscription}
                  variant="outline"
                  size="sm"
                  title="Sync subscription status"
                  data-testid="button-sync-subscription"
                >
                  {isSyncingSubscription ? (
                    <div className="animate-spin w-4 h-4 border-2 border-foreground border-t-transparent rounded-full" />
                  ) : (
                    "Sync"
                  )}
                </Button>
              </>
            ) : (
              <>
                <Button
                  onClick={openBillingPortal}
                  disabled={isOpeningBillingPortal}
                  variant="outline"
                  className="flex-1"
                  data-testid="button-manage-subscription"
                >
                  {isOpeningBillingPortal ? (
                    <>
                      <div className="animate-spin w-4 h-4 border-2 border-foreground border-t-transparent rounded-full mr-2" />
                      Opening...
                    </>
                  ) : (
                    <>
                      <ExternalLink className="w-4 h-4 mr-2" />
                      Manage Subscription
                    </>
                  )}
                </Button>
                <Button 
                  onClick={syncSubscription}
                  disabled={isSyncingSubscription}
                  variant="outline"
                  size="sm"
                  title="Sync subscription status"
                  data-testid="button-sync-subscription"
                >
                  {isSyncingSubscription ? (
                    <div className="animate-spin w-4 h-4 border-2 border-foreground border-t-transparent rounded-full" />
                  ) : (
                    "Sync"
                  )}
                </Button>
              </>
            )}
            <Link href="/pricing">
              <Button variant="outline" data-testid="button-view-plans">
                <ExternalLink className="w-4 h-4 mr-2" />
                View Plans
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>

      {/* Usage Statistics */}
      {usageStats && (
        <Card data-testid="card-usage-stats">
          <CardHeader className="pb-3">
            <CardTitle className="text-lg flex items-center">
              <BarChart3 className="w-5 h-5 mr-2" />
              Usage Statistics
            </CardTitle>
            <CardDescription>Your compression activity and limits</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Daily Usage Progress */}
            {isFreeTier && (
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Daily Usage</span>
                  <span className="font-medium">
                    {usageStats.imagesCompressedToday} / {planLimits.maxImagesPerDay}
                  </span>
                </div>
                <Progress 
                  value={usagePercentage} 
                  className={`h-2 ${isOverLimit ? 'bg-red-100' : isNearLimit ? 'bg-yellow-100' : ''}`}
                  data-testid="progress-daily-usage"
                />
                {isOverLimit && (
                  <div className="flex items-center text-sm text-destructive">
                    <AlertTriangle className="w-4 h-4 mr-1" />
                    Daily limit reached
                  </div>
                )}
                {isNearLimit && !isOverLimit && (
                  <div className="flex items-center text-sm text-yellow-600">
                    <AlertTriangle className="w-4 h-4 mr-1" />
                    Approaching daily limit
                  </div>
                )}
              </div>
            )}

            {/* Overall Statistics */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <div className="font-medium text-foreground">Total Images</div>
                <div className="text-2xl font-bold text-primary">
                  {usageStats.totalImagesCompressed}
                </div>
              </div>
              <div>
                <div className="font-medium text-foreground">Space Saved</div>
                <div className="text-2xl font-bold text-primary">
                  {formatFileSize(usageStats.totalSpaceSaved)}
                </div>
              </div>
            </div>

            {/* Upgrade Prompt for Free Users */}
            {isFreeTier && (isOverLimit || isNearLimit) && (
              <div className="p-3 bg-primary/10 border border-primary/20 rounded-md">
                <div className="text-sm font-medium text-primary mb-2">
                  {isOverLimit ? "Daily limit reached!" : "Approaching your daily limit"}
                </div>
                <div className="text-sm text-muted-foreground mb-3">
                  Upgrade to Premium for unlimited compression and advanced features.
                </div>
                <Button 
                  size="sm" 
                  onClick={startCheckout}
                  disabled={isStartingCheckout}
                  data-testid="button-upgrade-prompt"
                >
                  <Crown className="w-4 h-4 mr-2" />
                  Upgrade Now
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}